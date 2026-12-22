# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Một service gọi đồng bộ sang hệ thống khác (payment gateway, SMS provider, service nội bộ) thừa hưởng mọi sự cố của hệ thống đó. Downstream **chết hẳn** thường ít nguy hiểm hơn downstream **chậm**: lỗi nhanh trả thread về ngay, còn lời gọi treo giữ thread, connection và bộ nhớ cho tới khi hết timeout.

**Little's law.** Số request đang xử lý đồng thời = throughput × latency. Service nhận 200 request/s, mỗi request gọi downstream mất 50 ms thì cần khoảng 10 thread. Downstream chậm lên 5 s thì cần 1.000 thread: pool 200 thread của Tomcat cạn, và **mọi** endpoint của service (kể cả endpoint không gọi downstream đó) bắt đầu timeout. Đây là **cascading failure**: sự cố lan ngược lên từng tầng caller.

Mục tiêu của resilience pattern: giới hạn thiệt hại khi downstream hỏng (không để nó lấy hết tài nguyên), thất bại nhanh và rõ ràng, và **tự hồi phục** khi downstream ổn lại mà không cần người can thiệp.

### Thuật ngữ dùng suốt bài

| Thuật ngữ | Nghĩa |
| --- | --- |
| transient failure | Lỗi tạm thời, thử lại có thể thành công: timeout, connection reset, HTTP 503, 429 |
| permanent failure | Lỗi thử lại bao nhiêu lần cũng vậy: 400, validation, 404 nghiệp vụ, bug |
| timeout | Thời gian tối đa chờ một lời gọi; hết giờ thì caller bỏ cuộc (server có thể vẫn đang làm) |
| retry | Gọi lại sau một lỗi transient, có giới hạn số lần |
| backoff | Khoảng chờ giữa hai lần retry; exponential backoff tăng khoảng chờ theo cấp số nhân |
| jitter | Phần ngẫu nhiên cộng vào backoff để các instance không retry cùng một nhịp |
| circuit breaker | State machine đếm kết quả các lời gọi gần đây; tỉ lệ lỗi cao thì **từ chối ngay** (fail fast) một thời gian |
| bulkhead | Giới hạn số lời gọi đồng thời tới một downstream, để nó không chiếm hết thread |
| rate limiter | Giới hạn số lời gọi trong mỗi chu kỳ (quota của đối tác) |
| time limiter | Timeout cho lời gọi async (`CompletableFuture`, kiểu reactive) |
| fallback | Câu trả lời thay thế khi lời gọi thất bại: giá trong cache, provider dự phòng |
| retry storm | Retry ở nhiều tầng nhân số lời gọi dội vào một downstream đang quá tải |
| timeout budget | Tổng thời gian một request được phép tiêu, chia cho các lời gọi bên dưới |

Resilience4j là thư viện Java hiện thực các pattern trên thành các **decorator** độc lập (`CircuitBreaker`, `Retry`, `Bulkhead`, `RateLimiter`, `TimeLimiter`), mỗi cái một registry và một bộ cấu hình theo tên (instance). Trong Spring Boot, các annotation `@CircuitBreaker`, `@Retry`, `@Bulkhead`... được áp dụng bằng AOP proxy, nên mọi giới hạn của proxy (self-invocation, method `private`) áp dụng nguyên vẹn.

| Pattern | Bảo vệ cái gì | Không giải quyết |
| --- | --- | --- |
| Timeout | Thread của caller khỏi bị giữ vô hạn | Downstream vẫn bị gọi liên tục khi đang hỏng |
| Retry | Tỉ lệ thành công trước lỗi transient ngắn | Lỗi kéo dài; còn làm tải tăng thêm |
| Circuit breaker | Downstream đang hỏng khỏi bị dội thêm; caller fail fast | Downstream chậm nhưng chưa đủ ngưỡng lỗi |
| Bulkhead | Phần còn lại của service khỏi một downstream chậm | Tổng tải lên downstream theo thời gian |
| Rate limiter | Quota của đối tác, chi phí theo lời gọi | Lời gọi treo lâu |

## Cơ chế hoạt động {#mechanism}

### Circuit breaker: state machine

```text
              failure or slow-call rate >= threshold
              (only once minimumNumberOfCalls are recorded)
   +--------+ -------------------------------------------> +------+
   | CLOSED |                                              | OPEN |  every call rejected with
   +--------+                                              +------+  CallNotPermittedException
       ^                                                    ^    |
       | trial calls below          trial calls at or above |    | waitDurationInOpenState elapsed
       | both thresholds            a threshold             |    | (next call, or a timer when
       |                                                    |    |  automatic transition is on)
       |                 +-----------+                      |    |
       +---------------- | HALF_OPEN | ---------------------+    |
                         +-----------+ <-------------------------+
              only permittedNumberOfCallsInHalfOpenState calls pass
```

- **CLOSED**: mọi lời gọi đi qua; kết quả từng lời gọi (thành công, lỗi, chậm) được ghi vào một sliding window.
- **OPEN**: lời gọi bị từ chối ngay bằng `CallNotPermittedException`, không chạm tới downstream. Downstream có thời gian hồi phục, caller không mất thread để chờ.
- **HALF_OPEN**: sau `waitDurationInOpenState`, breaker cho đúng `permittedNumberOfCallsInHalfOpenState` lời gọi thử; các lời gọi khác bị từ chối cho tới khi các lời gọi thử xong. Tỉ lệ lỗi và tỉ lệ chậm của các lời gọi thử dưới cả hai ngưỡng thì về CLOSED (window mới, trống), ngược lại về OPEN.
- Mặc định (`automaticTransitionFromOpenToHalfOpenEnabled = false`), OPEN chỉ chuyển sang HALF_OPEN khi **có lời gọi tới** sau khi hết thời gian chờ; bật `true` thì một timer tự chuyển.
- Ba trạng thái đặc biệt: `DISABLED` (luôn cho qua), `FORCED_OPEN` (luôn từ chối), `METRICS_ONLY` (chỉ đo, không bao giờ mở). Hai trạng thái đầu không ghi metrics; dùng để tắt hay ép mở bằng tay khi có sự cố.

### Sliding window: đếm theo số lời gọi hay theo thời gian

**COUNT_BASED.** Một circular array `N` phần tử lưu kết quả `N` lời gọi gần nhất, kèm một tổng cộng dồn. Lời gọi mới ghi đè phần tử cũ nhất: trừ phần tử cũ khỏi tổng rồi cộng phần tử mới ("subtract on evict"). Đọc tỉ lệ lỗi là O(1), bộ nhớ O(N).

**TIME_BASED.** Một circular array `N` bucket, mỗi bucket là **một giây** (epoch second), chỉ lưu tổng hợp: số lời gọi lỗi, số lời gọi chậm, tổng số lời gọi và tổng thời gian. Không lưu từng lời gọi, nên bộ nhớ gần như không đổi dù traffic lớn. Bucket hết hạn bị trừ khỏi tổng.

**Ngưỡng.** Breaker chỉ tính tỉ lệ khi window đã có ít nhất `minimumNumberOfCalls` lời gọi. Tài liệu ví dụ: `minimumNumberOfCalls = 10`, mới có 9 lời gọi thì dù cả 9 lỗi breaker vẫn không mở. Khi đủ, breaker mở nếu failure rate **lớn hơn hoặc bằng** `failureRateThreshold`, hoặc slow-call rate lớn hơn hoặc bằng `slowCallRateThreshold`. Một lời gọi là "chậm" khi kéo dài hơn `slowCallDurationThreshold`, kể cả khi nó thành công.

**Cái gì được tính là lỗi.**

- Không cấu hình gì: **mọi** exception là lỗi (`recordFailurePredicate` mặc định `throwable -> true`).
- `recordExceptions`: chỉ các exception trong danh sách (và lớp con) là lỗi. Theo tài liệu, khi đã khai báo danh sách này thì **mọi exception khác được tính là thành công**.
- `ignoreExceptions`: không tính là lỗi, cũng không tính là thành công; ưu tiên hơn `recordExceptions`. Dùng cho lỗi nghiệp vụ (404 nghiệp vụ, validation): chúng không nói gì về sức khoẻ của downstream.

| Thuộc tính | Mặc định | Ghi chú |
| --- | --- | --- |
| `slidingWindowType` | `COUNT_BASED` | |
| `slidingWindowSize` | 100 | số lời gọi, hoặc số giây với `TIME_BASED` |
| `minimumNumberOfCalls` | 100 | quá lớn so với traffic thật thì breaker không bao giờ mở |
| `failureRateThreshold` | 50 (%) | |
| `slowCallRateThreshold` | 100 (%) | mặc định gần như tắt phát hiện chậm |
| `slowCallDurationThreshold` | 60000 ms | phải hạ xuống, thường dưới read timeout |
| `waitDurationInOpenState` | 60000 ms | |
| `permittedNumberOfCallsInHalfOpenState` | 10 | |
| `maxWaitDurationInHalfOpenState` | 0 | 0: chờ vô hạn tới khi các lời gọi thử xong |
| `automaticTransitionFromOpenToHalfOpenEnabled` | `false` | |

**Thread safety.** State giữ trong một `AtomicReference`; việc ghi kết quả và đọc snapshot của window được `synchronized`. Bản thân lời gọi **không** nằm trong critical section: lúc CLOSED, 20 thread có thể cùng gọi downstream. Breaker không giới hạn concurrency; việc đó là của bulkhead.

### Retry: số lần, backoff và jitter

- `maxAttempts` (mặc định 3) **tính cả lần gọi đầu**: 3 nghĩa là 1 lần gọi + 2 lần retry.
- `waitDuration` (mặc định 500 ms) là khoảng chờ cố định; `intervalFunction` tính khoảng chờ theo số thứ tự lần thử.
- Mặc định mọi exception đều được retry (`retryExceptionPredicate` là `throwable -> true`); thu hẹp bằng `retryExceptions` và `ignoreExceptions`.
- `IntervalFunction.ofExponentialBackoff(initial, multiplier)` cho `initial`, `initial × m`, `initial × m²`... `ofExponentialRandomBackoff(initial, multiplier, factor)` lấy giá trị đó rồi chọn ngẫu nhiên trong khoảng `[x × (1 − factor), x × (1 + factor)]`. Với Spring Boot: `enable-exponential-backoff`, `exponential-backoff-multiplier`, `exponential-max-wait-duration`, `enable-randomized-wait`, `randomized-wait-factor` (khoảng `[0, 1)`); bật cả hai thì dùng exponential random backoff.

**Vì sao cần jitter.** Downstream chớp lỗi một giây, cả trăm instance cùng thất bại một lúc. Không có jitter, tất cả retry đúng sau 200 ms, rồi đúng sau 400 ms: tải dội tới thành từng đợt đồng bộ (thundering herd). Chương trình dưới đây (`RetryBudget.java`, chạy bằng JDK 17) tính khoảng chờ trước lần retry 1, 2, 3 của bốn instance, `initial = 200 ms`, `multiplier = 2`:

```text
  randomization factor 0.0
    instance 1:  200  400  800
    instance 2:  200  400  800
    instance 3:  200  400  800
    instance 4:  200  400  800
  randomization factor 0.5
    instance 1:  246  473  647
    instance 2:  155  466 1123
    instance 3:  174  310  771
    instance 4:  257  568  749
```

Đổi lại, jitter làm thời gian xấu nhất dài ra: cận trên của mỗi lần chờ là `x × (1 + factor)`. Phần timeout budget phía dưới phải tính theo cận trên này.

### Bulkhead và rate limiter

| | `SemaphoreBulkhead` | `FixedThreadPoolBulkhead` |
| --- | --- | --- |
| Cách giới hạn | Semaphore, lời gọi chạy trên thread của caller | Thread pool cố định + queue có giới hạn |
| Cấu hình chính (mặc định) | `maxConcurrentCalls` 25, `maxWaitDuration` 0 | `maxThreadPoolSize` = số CPU, `coreThreadPoolSize` = số CPU − 1, `queueCapacity` 100 |
| Khi đầy | `BulkheadFullException` ngay (hoặc sau `maxWaitDuration`) | `BulkheadFullException` khi queue đầy |
| Kiểu trả về | đồng bộ, async, reactive | `CompletionStage` |
| Hợp với | code blocking trên thread pool có sẵn, virtual threads | tách hẳn thread của downstream chậm, kèm `TimeLimiter` |

**Định cỡ bằng Little's law.** Downstream nhận lúc cao điểm 50 lời gọi/s, p99 latency 400 ms: cần khoảng 50 × 0,4 = 20 lời gọi đồng thời. Đặt `maxConcurrentCalls` 25: đủ cho tải bình thường, và khi downstream chậm lên 5 s thì chỉ 25 thread bị giữ thay vì cả pool.

**Rate limiter** cho tối đa `limitForPeriod` lời gọi mỗi `limitRefreshPeriod`; lời gọi vượt quota chờ tối đa `timeoutDuration` rồi nhận `RequestNotPermitted`. Dùng khi đối tác cấp quota (SMS provider 100 request/s) hoặc tính tiền theo lời gọi. Rate limiter của Resilience4j là **cục bộ theo instance**: 4 pod mỗi pod 25/s mới bằng quota 100/s chung.

### Timeout và TimeLimiter

- `TimeLimiter` (`timeoutDuration`, `cancelRunningFuture`) hoạt động trên `Future` và `CompletionStage`: annotation `@TimeLimiter` dùng cho method trả về `CompletableFuture` hoặc kiểu reactive, không chặn được một method đồng bộ đang block.
- Với lời gọi HTTP đồng bộ, timeout thật nằm ở HTTP client: connect timeout ngắn (vài trăm ms tới 1–2 s), read timeout theo p99 của downstream, và timeout lấy connection từ pool nếu client có pool. Không đặt thì `HttpURLConnection` chờ vô hạn.
- Timeout chỉ giải phóng **phía caller**. Server có thể vẫn xử lý xong: thao tác ghi bị timeout là trạng thái "không biết". Retry một thao tác như vậy chỉ an toàn khi nó idempotent, thường nhờ một **idempotency key** gửi kèm.
- Breaker chỉ ghi nhận một lời gọi **khi nó kết thúc**. Không có timeout, lời gọi treo không bao giờ được đếm, và breaker không bao giờ mở vì downstream treo.

### Thứ tự các lớp

Khi một method có nhiều annotation, Resilience4j áp dụng theo thứ tự mặc định:

```text
Retry ( CircuitBreaker ( RateLimiter ( TimeLimiter ( Bulkhead ( Function ) ) ) ) )
```

Đọc từ ngoài vào trong:

1. **Retry ngoài cùng**: mỗi lần thử đi qua circuit breaker, nên 3 lần thử thất bại là 3 lỗi trong window. Khi mạch mở, lần thử nhận `CallNotPermittedException` ngay; exception này phải nằm trong `ignoreExceptions` của retry (hoặc ngoài `retryExceptions`), nếu không retry sẽ chờ backoff để rồi bị từ chối tiếp.
2. **TimeLimiter trong CircuitBreaker**: timeout biến thành `TimeoutException`, breaker đếm nó là lỗi.
3. **Bulkhead trong cùng**: slot của bulkhead chỉ bị giữ trong lúc gọi thật, không bị giữ trong lúc retry đang chờ backoff. `BulkheadFullException` cũng không nên được retry.

Đổi thứ tự bằng `resilience4j.retry.retryAspectOrder`, `resilience4j.circuitbreaker.circuitBreakerAspectOrder`... (giá trị lớn hơn thì ưu tiên hơn, tức bọc ngoài hơn), hoặc tự ghép decorator bằng API hàm. **Fallback** gắn trên annotation nào thì chạy ở lớp đó: fallback trên `@CircuitBreaker` bắt lỗi của **từng lần thử**, trả kết quả "thành công" cho `@Retry` bên ngoài, nên retry không bao giờ chạy với các exception mà fallback đó khớp. Fallback được chọn như khối `catch`: method fallback cùng class, cùng tham số cộng thêm một tham số exception, khớp exception gần nhất; không khớp cái nào thì exception đi tiếp ra ngoài.

### Timeout budget: các con số phải lồng nhau

```text
API gateway timeout ............................................ 5.0 s
 └─ endpoint deadline (answer or fail) ......................... 4.0 s
     └─ Retry: 3 attempts x 800 ms read timeout
               + waits 200 ms and 400 ms (x 1.5 with jitter 0.5)  3.3 s worst case
         └─ one attempt: connect 300 ms, read 800 ms
             └─ downstream p99 ......................................... 0.3 s
```

Quy tắc: timeout bên trong nhỏ hơn timeout bên ngoài, và `số lần thử × timeout mỗi lần + tổng backoff (theo cận trên)` nhỏ hơn deadline của tầng trên. Vi phạm thì caller đã bỏ cuộc trong khi service vẫn đang retry: tải tăng mà không ai nhận kết quả. `RetryBudget.java` tính đúng các con số trên:

```text
3 attempts, no jitter         : 3000 ms
3 attempts, jitter factor 0.5 : 3300 ms
2 attempts + 1 fallback call  : 2700 ms
```

### Retry trong core của Spring Framework 7

Spring Framework 7 có `@Retryable` và `@ConcurrencyLimit` trong core, bật bằng `@EnableResilientMethods`, cùng `RetryTemplate`/`RetryPolicy` cho code lập trình. Mặc định: retry mọi exception, **tối đa 3 lần retry sau lần đầu** (`maxRetries = 3`, tức tổng 4 lần gọi), chờ 1 s; có `delay`, `multiplier`, `maxDelay`, `jitter`, `includes`, `excludes`. Retry luôn bọc **ngoài** `@Transactional` (mỗi lần thử một transaction mới). Core không có circuit breaker: khi cần breaker, metrics theo instance và bulkhead, Resilience4j vẫn là bộ đầy đủ.

**Ba cách đếm khác nhau.** Resilience4j `maxAttempts = 3` là 3 lần gọi; Spring `maxRetries = 3` là 4 lần gọi; Spring Kafka `FixedBackOff(0, 9)` là 9 lần retry, 10 lần giao. Ghi rõ "tổng số lần gọi" trong design doc để không ai nhầm.

## Khi nào dùng, khi nào không {#when}

| Tình huống | Dùng | Không dùng |
| --- | --- | --- |
| Lời gọi đồng bộ sang hệ thống khác trên đường xử lý request | Timeout + circuit breaker; retry nếu thao tác idempotent | Gọi trần không timeout |
| Thao tác ghi không idempotent (`POST` tạo đơn, trừ tiền) | Retry chỉ khi có idempotency key mà downstream hiểu | Retry mù |
| Downstream có quota | Rate limiter phía client, tôn trọng `Retry-After` của 429 | Retry dồn dập khi bị 429 |
| Một downstream chậm có thể kéo cả service | Bulkhead riêng cho downstream đó | Dùng chung một thread pool cho mọi downstream |
| Có câu trả lời thay thế đúng nghĩa (giá cache, provider dự phòng) | Fallback | Fallback trả giá trị mặc định cho dữ liệu tiền bạc |
| Consumer Kafka gọi downstream | Breaker để phát hiện; khi mạch mở thì **pause** container | Đẩy hàng nghìn record vào DLT chỉ vì downstream đang sập |
| Truy vấn DB của chính service | Timeout của query và pool (HikariCP `connectionTimeout`) | Circuit breaker bọc mọi query: pool đã là bulkhead |

### So với các lựa chọn khác

| Lựa chọn | Ưu | Nhược |
| --- | --- | --- |
| Resilience4j | Đủ pattern, cấu hình theo instance, metrics Micrometer, event | Trạng thái theo từng instance JVM; thêm AOP |
| Spring Framework 7 core (`@Retryable`, `@ConcurrencyLimit`) | Không thêm dependency, thứ tự với `@Transactional` rõ ràng | Không có circuit breaker, rate limiter |
| Spring Cloud CircuitBreaker | Một API trừu tượng, đổi implementation | Ít tính năng hơn dùng thẳng Resilience4j |
| Service mesh (retry, outlier detection ở sidecar) | Không sửa code, đồng nhất mọi ngôn ngữ | Không biết ngữ nghĩa nghiệp vụ (idempotent hay không), khó fallback |

Trang Getting Started của Resilience4j mô tả starter `resilience4j-spring-boot3` (cần AOP và Actuator lúc chạy). Với Spring Boot 4, kiểm tra starter tương ứng trong release notes của Resilience4j hoặc dùng qua Spring Cloud CircuitBreaker trước khi chọn.

## Đánh đổi và giới hạn {#tradeoffs}

- **Trạng thái theo instance.** Mỗi pod có breaker riêng. 20 pod, mỗi pod cần `minimumNumberOfCalls = 20` lời gọi: lúc traffic thấp mỗi pod phát hiện sự cố chậm hơn nhiều so với một breaker chung. Breaker chung (lưu state ở Redis) thêm một lời gọi mạng vào mọi lời gọi và một điểm hỏng mới; hầu hết hệ thống chấp nhận breaker cục bộ.
- **COUNT_BASED hay TIME_BASED.** Count-based phản ứng theo số lời gọi: traffic thấp thì window lâu đầy, kết quả cũ hàng chục phút vẫn còn trong window. Time-based có nghĩa theo thời gian ("tỉ lệ lỗi trong 30 s qua") nhưng lúc traffic thấp có thể không đủ `minimumNumberOfCalls` trong window.
- **`waitDurationInOpenState`.** Ngắn: dội lời gọi thử vào downstream còn yếu. Dài: tiếp tục từ chối sau khi downstream đã hồi phục. Mô phỏng ở phần Ví dụ thực tế: downstream hồi phục lúc 8,0 s nhưng 6 lời gọi (600 ms) vẫn bị từ chối.
- **Khuếch đại tải của retry.** Mỗi tầng retry `k` lần nhân tải lên `k`: ba tầng mỗi tầng 3 lần là 27 lời gọi cho một request gốc. Chỉ retry ở **một** tầng, thường là tầng gần downstream nhất có hiểu ngữ nghĩa idempotent.
- **Latency.** Retry đổi tỉ lệ thành công lấy latency đuôi: p99 của endpoint có retry gần bằng `số lần thử × timeout`.
- **Fallback.** Dữ liệu cũ (stale) là một quyết định nghiệp vụ: giá trong cache 10 phút trước có thể chấp nhận cho trang sản phẩm, không chấp nhận cho thanh toán.
- **Chi phí CPU nhỏ nhưng có.** Ghi kết quả là O(1) nhưng `synchronized`; ở hàng chục nghìn lời gọi/s trên một instance breaker, contention có thể thấy trên profiler.
- **Thread pool bulkhead** đổi thread: `ThreadLocal` (MDC, `SecurityContext`, transaction) không tự đi theo; thêm context switch.

## Lỗi thường gặp {#pitfalls}

- **Breaker không bao giờ mở.** Triệu chứng: provider sập 10 phút, dashboard vẫn CLOSED. Nguyên nhân: `minimumNumberOfCalls` mặc định 100 lớn hơn số lời gọi thật trong window; hoặc không có timeout nên lời gọi treo chưa bao giờ kết thúc để được đếm. Sửa: chỉnh `minimumNumberOfCalls` theo traffic thật, đặt read timeout, hạ `slowCallDurationThreshold`.
- **Breaker mở vì lỗi của người dùng.** Triệu chứng: một client gửi toàn số điện thoại sai, mạch mở cho mọi người dùng. Nguyên nhân: 4xx nghiệp vụ được tính là lỗi (mặc định mọi exception là lỗi). Sửa: đưa exception nghiệp vụ vào `ignoreExceptions`.
- **Bug bị tính là thành công.** Triệu chứng: `NullPointerException` tăng vọt mà breaker vẫn CLOSED. Nguyên nhân: đã khai báo `recordExceptions`, nên mọi exception khác được tính là thành công. Sửa: biết rõ quy tắc này; hoặc dùng `ignoreExceptions` cho lỗi nghiệp vụ thay vì liệt kê lỗi kỹ thuật.
- **Retry storm.** Triệu chứng: downstream vừa chớp lỗi đã nhận gấp 9–27 lần tải bình thường và không hồi phục được. Nguyên nhân: retry ở client, gateway, service và SDK cùng lúc; không jitter. Sửa: retry ở một tầng, exponential backoff có jitter, circuit breaker bọc retry của tầng đó.
- **Retry lỗi của chính breaker và bulkhead.** Triệu chứng: khi mạch mở, latency vẫn bằng tổng backoff. Nguyên nhân: `CallNotPermittedException`, `BulkheadFullException` nằm trong danh sách retry (mặc định retry mọi exception). Sửa: cho chúng vào `ignoreExceptions` của retry.
- **Fallback đặt sai lớp.** Triệu chứng: retry không bao giờ chạy. Nguyên nhân: fallback trên `@CircuitBreaker` khớp `Exception`, nên lỗi đầu tiên đã được "chữa" trước khi tới `@Retry`. Sửa: fallback cho lỗi cuối cùng đặt ở lớp ngoài cùng (`@Retry`); fallback trên breaker chỉ khớp `CallNotPermittedException`.
- **Fallback nuốt bug.** Triệu chứng: dữ liệu sai lặng lẽ, log không có lỗi. Nguyên nhân: fallback nhận `Throwable` và trả giá trị mặc định. Sửa: fallback chỉ cho exception kỹ thuật cụ thể; lỗi khác để ném ra, có metrics đếm số lần fallback.
- **Annotation không có tác dụng.** Triệu chứng: không có metrics nào của instance. Nguyên nhân: self-invocation hoặc method `private`, proxy không chặn được. Sửa: gọi qua bean khác.
- **`@TimeLimiter` trên method đồng bộ.** Triệu chứng: lỗi lúc chạy, hoặc timeout không có tác dụng. Nguyên nhân: TimeLimiter cần `CompletableFuture`/kiểu reactive. Sửa: đặt timeout ở HTTP client cho code đồng bộ.
- **Một mạch mở làm pod bị rút khỏi load balancer.** Triệu chứng: provider SMS sập, Kubernetes rút **mọi** pod khỏi Service, cả hệ thống ngừng. Nguyên nhân: bật health indicator của breaker (mạch mở là `DOWN`) và để nó nằm trong readiness probe. Sửa: không đưa breaker của dependency không thiết yếu vào readiness; theo dõi bằng metrics và alert.
- **Retry và `@Transactional` trên cùng method.** Triệu chứng: lần thử thứ hai báo transaction đã bị đánh dấu rollback, hoặc lặp lại ghi DB. Nguyên nhân: retry chạy **bên trong** transaction đang có. Sửa: retry ở bean ngoài, mỗi lần thử gọi một method `@Transactional` mới (Spring 7 `@Retryable` tự đặt retry bên ngoài).

## Câu hỏi phỏng vấn {#interview}

### 1. Vẽ state machine của circuit breaker và giải thích cách bạn chọn ngưỡng

**Ý chính.** Ba trạng thái và điều kiện chuyển (phần Cơ chế). Ngưỡng chọn từ dữ liệu: traffic mỗi giây của từng instance, tỉ lệ lỗi nền bình thường (ví dụ 1%), p99 latency. `failureRateThreshold` cao hơn tỉ lệ lỗi nền nhiều lần; `minimumNumberOfCalls` đủ lớn để 2 lỗi lúc ít traffic không mở mạch, đủ nhỏ để window đầy trong vài giây lúc cao điểm; `slowCallDurationThreshold` dưới read timeout; `waitDurationInOpenState` theo thời gian hồi phục điển hình của downstream.

**Hỏi tiếp.** Count-based hay time-based, vì sao? Half-open cho bao nhiêu lời gọi thử, nếu chúng chậm thì sao (`maxWaitDurationInHalfOpenState`)?

### 2. Kết hợp retry, circuit breaker và timeout thế nào? Thứ tự nào?

**Ý chính.** Thứ tự mặc định `Retry(CircuitBreaker(RateLimiter(TimeLimiter(Bulkhead(fn)))))`: timeout trong cùng để breaker đếm được lời gọi treo; breaker trong retry để mỗi lần thử đều được đếm và mạch mở thì retry dừng ngay; `CallNotPermittedException` không được retry. Tổng thời gian retry nằm trong deadline của caller, tính theo cận trên của jitter.

**Hỏi tiếp.** Nếu đặt breaker ngoài retry thì sao? (breaker chỉ thấy một lỗi cho cả chuỗi 3 lần thử, phát hiện chậm hơn, nhưng mỗi lời gọi gốc chỉ tốn một suất trong window.) Fallback đặt ở đâu?

### 3. Retry storm là gì và bạn chặn nó thế nào?

**Ý chính.** Retry ở nhiều tầng nhân tải theo cấp số nhân đúng lúc downstream yếu nhất. Chặn: retry ở một tầng; exponential backoff có jitter; giới hạn số lần; circuit breaker để dừng hẳn; tôn trọng tín hiệu từ server (429, `Retry-After`); với hệ thống lớn, "retry budget": retry không được vượt một tỉ lệ nhỏ của tổng request.

**Hỏi tiếp.** Sau khi downstream hồi phục, làm sao tránh tất cả client cùng dội vào một lúc? (jitter, half-open chỉ cho vài lời gọi thử, tăng tải dần.)

### 4. Timeout đặt bao nhiêu là đúng?

**Ý chính.** Bắt đầu từ p99 hoặc p99.9 latency đo được của downstream cộng biên an toàn, không phải số tròn đoán. Connect timeout ngắn hơn hẳn read timeout. Timeout lồng nhau theo budget từ gateway xuống. Truyền deadline còn lại xuống tầng dưới khi có thể, để tầng dưới không làm việc mà tầng trên đã bỏ.

**Hỏi tiếp.** Request timeout nhưng server đã xử lý xong (đã trừ tiền): xử lý thế nào? (idempotency key, truy vấn lại trạng thái trước khi retry.)

### 5. Bulkhead semaphore và thread pool khác nhau thế nào? Với virtual threads thì sao?

**Ý chính.** Semaphore giới hạn số lời gọi đồng thời trên thread của caller, rẻ; thread pool tách hẳn thread, cho phép timeout cắt ngang và hàng đợi có giới hạn, đổi lại mất context của `ThreadLocal` và thêm context switch. Với virtual threads, thread rẻ nên thread pool không còn là giới hạn tự nhiên: phải giới hạn bằng semaphore (`SemaphoreBulkhead`, `@ConcurrencyLimit` của Spring 7). Định cỡ theo Little's law.

**Hỏi tiếp.** Bulkhead đầy thì trả gì cho client? (503 nhanh kèm `Retry-After`, không xếp hàng vô hạn.)

### 6. Khi nào fallback là đúng, khi nào là sai?

**Ý chính.** Đúng khi có câu trả lời thay thế mà nghiệp vụ chấp nhận: dữ liệu cache có tuổi rõ ràng, provider dự phòng, tính năng phụ tắt đi (graceful degradation). Sai khi che lỗi dữ liệu quan trọng (số dư, giá thanh toán) hoặc bắt cả bug. Fallback phải có metrics riêng: tỉ lệ fallback tăng là một sự cố.

**Hỏi tiếp.** Fallback sang provider dự phòng tốn thêm thời gian: nó nằm trong budget nào?

### 7. Circuit breaker là cục bộ theo instance. Có vấn đề gì không?

**Ý chính.** Mỗi pod tự phát hiện, nên thời gian phát hiện phụ thuộc traffic của từng pod, và các pod có thể ở trạng thái khác nhau. Thường chấp nhận được: breaker là cơ chế tự bảo vệ của caller. Breaker chung qua Redis thêm latency và một điểm hỏng mới. Sự cố cần quyết định toàn hệ thống (tắt hẳn một provider) thì dùng feature flag hoặc `FORCED_OPEN`.

**Hỏi tiếp.** Làm sao biết nhanh là breaker đang mở ở bao nhiêu pod? (metric trạng thái của Micrometer gom theo instance, alert khi mạch mở.)

### 8. Consumer Kafka gọi một provider chậm: bạn áp dụng các pattern này thế nào?

**Ý chính.** Consumer không có caller đang chờ, nên mục tiêu khác: không làm mất message, không spam DLT, không rebalance. Breaker phát hiện provider hỏng; khi mạch mở thì pause listener container, resume khi breaker sang HALF_OPEN, thay vì để mọi record chạy hết retry rồi vào DLT. Timeout của lời gọi provider cộng retry phải nằm trong `max.poll.interval.ms` cho cả một lần poll. Gửi kèm idempotency key để retry sau timeout không gửi trùng.

**Hỏi tiếp.** Rate limit của provider là 100/s cho cả cluster: phân cho các consumer thế nào? (chia theo số instance, hoặc giới hạn bằng số partition × tốc độ mỗi thread.)

## Tự kiểm tra {#self-check}

```quiz
q: Breaker có `slidingWindowSize = 10`, `minimumNumberOfCalls = 10`, `failureRateThreshold = 50`. Mới có 9 lời gọi, cả 9 đều lỗi. Trạng thái là gì?
- OPEN, vì tỉ lệ lỗi 100%
- CLOSED, vì chưa đủ `minimumNumberOfCalls` nên chưa tính tỉ lệ *
- HALF_OPEN
- FORCED_OPEN
why: Tỉ lệ lỗi chỉ được tính khi đã có ít nhất `minimumNumberOfCalls` lời gọi; đây đúng là ví dụ trong tài liệu Resilience4j.
q: Instance retry khai báo `maxAttempts: 3`, mọi lần đều lỗi transient. Downstream nhận bao nhiêu lời gọi?
- 2
- 3 *
- 4
- 6
why: `maxAttempts` của Resilience4j tính cả lần gọi đầu. Spring Framework 7 `maxRetries = 3` thì khác: 4 lời gọi.
q: Với thứ tự mặc định, mạch đang OPEN và retry để mặc định (retry mọi exception). Điều gì xảy ra?
- Retry gọi thẳng downstream, bỏ qua breaker
- Mỗi lần thử nhận `CallNotPermittedException`, retry vẫn chờ backoff rồi thử lại vô ích *
- Breaker tự đóng lại vì có retry
- Retry bị tắt tự động khi mạch mở
why: Retry bọc ngoài breaker; mỗi lần thử đi qua breaker và bị từ chối. Phải đưa `CallNotPermittedException` vào `ignoreExceptions` của retry.
q: Đã khai báo `recordExceptions: [java.io.IOException]`. Code ném `NullPointerException`. Breaker ghi nhận gì?
- Một lỗi
- Bỏ qua, không tính gì
- Một lời gọi thành công *
- Mở mạch ngay
why: Theo tài liệu, khi đã khai báo `recordExceptions`, mọi exception khác được tính là thành công (trừ khi nằm trong `ignoreExceptions`).
q: Gateway timeout 5 s. Bạn retry 3 lần, read timeout 2 s, backoff 500 ms rồi 1000 ms. Vấn đề là gì?
- Không có vấn đề, 3 lần là chuẩn
- Trường hợp xấu nhất 7,5 s vượt timeout của gateway: retry tiếp sau khi caller đã bỏ cuộc *
- Backoff quá ngắn nên vô dụng
- Read timeout phải lớn hơn timeout của gateway
why: 3 × 2 s + 0,5 s + 1 s = 7,5 s > 5 s. Tổng thời gian retry phải nằm trong deadline của tầng trên.
q: Vì sao lời gọi treo không có timeout làm circuit breaker vô dụng?
- Vì breaker chỉ đếm exception kiểu `TimeoutException`
- Vì breaker chỉ ghi nhận lời gọi khi nó kết thúc; lời gọi treo không bao giờ được đếm *
- Vì breaker tự đặt timeout 60 s
- Vì bulkhead chặn breaker
why: Kết quả được ghi vào sliding window lúc lời gọi trả về hoặc ném lỗi. Treo vô hạn thì không có gì để ghi, trong khi thread vẫn bị giữ.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

### Đề bài

Endpoint `POST /otp` gửi mã OTP qua SMS. Provider chính có p99 latency 300 ms nhưng mỗi tháng vài lần chậm lên 5–10 s hoặc trả 503 hàng loạt; provider dự phòng đắt hơn. Provider nhận header idempotency key và bỏ qua yêu cầu trùng key. API gateway cắt request sau 5 s; endpoint phải trả lời trong 4 s. Số điện thoại sai trả 400 và không được làm mở mạch.

### Bước 1: phân loại lỗi

| Lỗi | Loại | Retry | Breaker |
| --- | --- | --- | --- |
| `IOException` (connect refused, read timeout) | transient | có | lỗi |
| 503, 502 từ provider → `ProviderUnavailableException` | transient | có | lỗi |
| 400 số điện thoại sai → `InvalidRecipientException` | permanent, lỗi của người dùng | không | bỏ qua |
| `CallNotPermittedException`, `BulkheadFullException` | do chính các lớp bảo vệ | không | không liên quan |

### Bước 2: chia timeout budget

Ba lần thử trên provider chính tốn tới 3,3 s theo cận trên của jitter (bảng ở phần Cơ chế), không còn chỗ cho provider dự phòng trong 4 s. Chọn: provider chính **2 lần thử** (1 retry), read timeout 800 ms, chờ 200 ms ± 50%; hết lượt thì gọi provider dự phòng một lần, 800 ms. Tính theo read timeout, trường hợp xấu nhất là 2,7 s (`RetryBudget.java` in `2 attempts + 1 fallback call  : 2700 ms`). Read timeout chỉ đếm thời gian chờ dữ liệu; lần thử phải mở connection mới còn cộng thêm connect timeout 300 ms, nên cận trên thật là 2 × 1,1 + 0,3 + 1,1 = 3,6 s, vẫn dưới 4 s.

### Bước 3: cấu hình

```yaml
resilience4j:
  circuitbreaker:
    instances:
      sms-primary:
        sliding-window-type: TIME_BASED
        sliding-window-size: 30                 # thirty one-second buckets
        minimum-number-of-calls: 20
        failure-rate-threshold: 50
        slow-call-duration-threshold: 600ms     # below the 800 ms read timeout
        slow-call-rate-threshold: 80
        wait-duration-in-open-state: 10s
        permitted-number-of-calls-in-half-open-state: 5
        ignore-exceptions:
          - com.example.sms.InvalidRecipientException
  retry:
    instances:
      sms-primary:
        max-attempts: 2                         # the first call plus one retry
        wait-duration: 200ms
        enable-randomized-wait: true
        randomized-wait-factor: 0.5
        retry-exceptions:
          - java.io.IOException
          - com.example.sms.ProviderUnavailableException
        ignore-exceptions:
          - io.github.resilience4j.circuitbreaker.CallNotPermittedException
          - io.github.resilience4j.bulkhead.BulkheadFullException
          - com.example.sms.InvalidRecipientException
  bulkhead:
    instances:
      sms-primary:
        max-concurrent-calls: 25                # 50 calls/s x 0.4 s = 20, plus headroom
        max-wait-duration: 0
```

Không dùng `recordExceptions`: để mặc định mọi exception là lỗi, chỉ loại lỗi nghiệp vụ bằng `ignoreExceptions`, nên một bug bất ngờ vẫn được đếm.

### Bước 4: code

Đoạn dưới dùng annotation của `resilience4j-spring-boot3` và `SmsClient` là một HTTP interface trên `RestClient` đã đặt connect timeout 300 ms, read timeout 800 ms (xem mục HTTP client). Nó cần Spring và Resilience4j để biên dịch nên không chạy trong bài này; hành vi mô tả theo tài liệu Getting Started.

```java
@Service
class OtpSender {
    private final SmsClient primary;
    private final SmsClient secondary;

    OtpSender(@Qualifier("primarySms") SmsClient primary, @Qualifier("secondarySms") SmsClient secondary) {
        this.primary = primary;
        this.secondary = secondary;
    }

    // Order: Retry( CircuitBreaker( Bulkhead( call ) ) ). The fallback sits on the outermost layer,
    // so it runs only after retries are exhausted or when a protection layer rejects the call.
    @Retry(name = "sms-primary", fallbackMethod = "viaSecondary")
    @CircuitBreaker(name = "sms-primary")
    @Bulkhead(name = "sms-primary")
    public SendResult send(OtpMessage msg) {
        return primary.send(msg.idempotencyKey(), msg.toRequest());   // same key on every attempt
    }

    // Chosen like a catch block. InvalidRecipientException has no fallback: it reaches the caller (400).
    private SendResult viaSecondary(OtpMessage msg, CallNotPermittedException e) {
        return secondary.send(msg.idempotencyKey(), msg.toRequest());
    }

    private SendResult viaSecondary(OtpMessage msg, BulkheadFullException e) {
        return secondary.send(msg.idempotencyKey(), msg.toRequest());
    }

    private SendResult viaSecondary(OtpMessage msg, IOException e) {
        return secondary.send(msg.idempotencyKey(), msg.toRequest());
    }

    private SendResult viaSecondary(OtpMessage msg, ProviderUnavailableException e) {
        return secondary.send(msg.idempotencyKey(), msg.toRequest());
    }
}
```

Controller gọi `otpSender.send(...)` từ một bean khác (không self-invocation). Idempotency key sinh một lần cho mỗi yêu cầu OTP và dùng lại ở mọi lần thử, nên read timeout lúc provider đã gửi xong không sinh SMS thứ hai.

### Bước 5: xem breaker phản ứng thế nào

`CircuitBreakerSim.java` là mô hình thu nhỏ (plain Java, đồng hồ ảo) theo đúng state machine của tài liệu: COUNT_BASED, window 10, `minimumNumberOfCalls` 5, ngưỡng 50%, chờ 3 s, half-open cho 3 lời gọi thử. Mỗi 100 ms có một lời gọi; provider lỗi từ 2,0 s tới 8,0 s. Phần lõi:

```java
void record(long now, boolean failed) {
    if (state == State.HALF_OPEN) {
        halfOpenCalls++;
        if (failed) halfOpenFailures++;
        if (halfOpenCalls == HALF_OPEN_CALLS) {
            double rate = 100.0 * halfOpenFailures / halfOpenCalls;
            String why = String.format("(failure rate %.1f%% over %d trial calls)", rate, halfOpenCalls);
            moveTo(rate >= FAILURE_THRESHOLD ? State.OPEN : State.CLOSED, now, why);
        }
        return;
    }
    if (size == WINDOW_SIZE && ring[head]) failures--;          // subtract on evict
    ring[head] = failed;
    if (failed) failures++;
    head = (head + 1) % WINDOW_SIZE;
    size = Math.min(size + 1, WINDOW_SIZE);
    if (size >= MIN_CALLS) {
        double rate = 100.0 * failures / size;
        if (rate >= FAILURE_THRESHOLD)
            moveTo(State.OPEN, now, String.format("(failure rate %.1f%% over %d calls)", rate, size));
    }
}
```

Kết quả chạy:

```text
t= 2400 ms  CLOSED    -> OPEN      (failure rate 50.0% over 10 calls)
t= 5400 ms  OPEN      -> HALF_OPEN
t= 5600 ms  HALF_OPEN -> OPEN      (failure rate 100.0% over 3 trial calls)
t= 8600 ms  OPEN      -> HALF_OPEN
t= 8800 ms  HALF_OPEN -> CLOSED    (failure rate 0.0% over 3 trial calls)
calls offered               : 150
calls sent to the provider  : 92
sent during the outage      : 8 (60 without a breaker)
rejected by the breaker     : 58
rejected after it recovered : 6
```

Đọc kết quả:

- Lúc 2,4 s window có 5 thành công cũ và 5 lỗi mới: 50% bằng ngưỡng, mạch mở (điều kiện là "lớn hơn hoặc bằng").
- Trong 6 s sự cố, provider chỉ nhận 8 lời gọi thay vì 60; caller nhận từ chối ngay thay vì chờ timeout.
- Lần half-open đầu (5,4 s) provider vẫn lỗi nên mạch mở lại; lần thứ hai (8,6 s) thành công và mạch đóng.
- Cái giá: provider đã ổn từ 8,0 s nhưng 6 lời gọi vẫn bị từ chối. Đó là đánh đổi của `waitDurationInOpenState`; ở endpoint OTP, các lời gọi này đi sang provider dự phòng nên người dùng không thấy lỗi.

### Bước 6: vận hành

- Alert khi `sms-primary` chuyển sang OPEN (event của breaker hoặc metric trạng thái qua Micrometer), và khi tỉ lệ fallback vượt ngưỡng: provider dự phòng đắt hơn.
- Không đưa breaker này vào readiness probe: provider SMS sập không phải lý do rút pod khỏi load balancer.
- Bulkhead đầy thường là dấu hiệu provider chậm trước khi breaker kịp mở: theo dõi số lần `BulkheadFullException`.

## Bài tập {#exercises}

### Bài 1: sliding window theo thời gian

Sửa `CircuitBreakerSim.java` thành TIME_BASED: 10 bucket, mỗi bucket 1 giây, mỗi bucket lưu số lời gọi và số lỗi; thêm slow-call rate với `slowCallDurationThreshold` 600 ms và cho provider "chậm 900 ms nhưng thành công" từ 2 s tới 8 s.

**Làm đúng.** Bucket hết hạn bị trừ khỏi tổng (không duyệt lại cả mảng mỗi lần ghi); mạch mở vì slow-call rate dù không có lời gọi nào lỗi; chương trình in thời điểm mở và giải thích được vì sao khác bản COUNT_BASED.

### Bài 2: kiểm tra một timeout budget

Cấu hình hiện tại: gateway 3 s; service A gọi B với retry 4 lần (`max-attempts: 4`), read timeout 1 s, exponential backoff 300 ms × 2, randomized factor 0,5; B lại retry 3 lần sang C.

**Làm đúng.** Tính được trường hợp xấu nhất của A (4 s cộng ba lần chờ theo cận trên: 450 + 900 + 1.800 ms, tổng 7,15 s), chỉ ra hai vấn đề: vượt 3 s của gateway, và retry hai tầng nhân tải lên C tới 12 lần. Đề xuất cấu hình mới có tổng nhỏ hơn 3 s và chỉ một tầng retry.

### Bài 3: tìm lỗi

```java
@Service
public class PriceService {
    @CircuitBreaker(name = "pricing", fallbackMethod = "fallback")
    @Retry(name = "pricing")
    public Price price(String sku) {
        return loadWithCache(sku);
    }

    @Retry(name = "pricing")
    private Price loadWithCache(String sku) {
        return pricingClient.get(sku);           // RestClient without any timeout
    }

    private Price fallback(String sku, Throwable t) {
        return Price.ZERO;
    }
}
```

**Làm đúng.** Tìm được ít nhất năm lỗi: `@Retry` trên method `private` gọi nội bộ không có tác dụng; fallback nhận `Throwable` trên `@CircuitBreaker` nên chặn mọi lỗi trước khi tới retry; trả `Price.ZERO` là dữ liệu sai cho nghiệp vụ tiền; client không có timeout nên breaker không đếm được lời gọi treo; retry mặc định retry mọi exception, kể cả `CallNotPermittedException`. Viết lại có timeout, fallback chỉ cho `CallNotPermittedException` trả giá cache có tuổi, và danh sách retry rõ ràng.

### Bài 4: cấu hình cho API đối tác ít traffic

API tra cứu thuế của đối tác: 5 lời gọi/phút mỗi instance, 3 instance, p99 2 s, thỉnh thoảng sập cả giờ.

**Làm đúng.** Giải thích vì sao mặc định (`COUNT_BASED`, window 100, minimum 100) không bao giờ mở mạch ở mức traffic này; chọn window và `minimumNumberOfCalls` có lập luận (ví dụ COUNT_BASED 10, minimum 5, chấp nhận kết quả cũ vài phút); chọn `wait-duration-in-open-state` theo thời gian sập điển hình; nêu cái giá của lựa chọn.

### Bài 5: consumer Kafka và breaker

Listener Kafka gọi provider qua `@CircuitBreaker`. Hiện tại khi provider sập, mọi record chạy hết retry của error handler rồi vào DLT, mỗi đêm hàng nghìn record.

**Làm đúng.** Thiết kế: đăng ký `onStateTransition` của breaker; sang OPEN thì `pause()` listener container qua `KafkaListenerEndpointRegistry`, sang HALF_OPEN (bật automatic transition) thì `resume()`; record bị `CallNotPermittedException` không được đưa vào DLT. Giải thích vì sao pause không gây rebalance (container vẫn `poll()` nhưng không nhận record) và lag sẽ tăng trong lúc chờ.

## Tài liệu tham khảo {#references}

- [CircuitBreaker (Resilience4j)](https://resilience4j.readme.io/docs/circuitbreaker): state machine, hai loại sliding window, bảng cấu hình và giá trị mặc định, `recordExceptions` / `ignoreExceptions`, thread safety.
- [Retry (Resilience4j)](https://resilience4j.readme.io/docs/retry): `maxAttempts` tính cả lần đầu, `IntervalFunction`, `retryExceptions` / `ignoreExceptions`.
- [Bulkhead (Resilience4j)](https://resilience4j.readme.io/docs/bulkhead): `SemaphoreBulkhead` và `FixedThreadPoolBulkhead`, giá trị mặc định.
- [RateLimiter (Resilience4j)](https://resilience4j.readme.io/docs/ratelimiter) và [TimeLimiter (Resilience4j)](https://resilience4j.readme.io/docs/timeout).
- [Getting Started with Spring Boot 3 (Resilience4j)](https://resilience4j.readme.io/docs/getting-started-3): annotation, thứ tự aspect mặc định và cách đổi, quy tắc chọn fallback, health indicator và metrics.
- [Resilience Features (Spring Framework)](https://docs.spring.io/spring-framework/reference/core/resilience.html): `@Retryable`, `@ConcurrencyLimit`, `@EnableResilientMethods`, `RetryTemplate`, thứ tự với `@Transactional`.
- [Spring Cloud Circuit Breaker](https://docs.spring.io/spring-cloud-circuitbreaker/reference/): lớp trừu tượng trên Resilience4j.
- [Exponential Backoff And Jitter (AWS Architecture Blog)](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/): so sánh các kiểu jitter bằng mô phỏng.
- [Addressing Cascading Failures (Google SRE Book)](https://sre.google/sre-book/addressing-cascading-failures/): retry amplification, deadline propagation, giới hạn tải.
- [CircuitBreaker (Martin Fowler)](https://martinfowler.com/bliki/CircuitBreaker.html): mô tả gốc của pattern.
- Michael T. Nygard, _Release It!_ (2nd ed.), chương "Stability Patterns": Timeouts, Circuit Breaker, Bulkheads, Fail Fast.
