# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Kiểu viết **thread-per-request** (mỗi request một thread, code tuần tự, gọi database rồi chờ kết quả) dễ đọc, dễ debug, stack trace có nghĩa. Giới hạn của nó là số thread. JEP 444 nêu bằng **Little's law**: số request xử lý đồng thời bằng throughput nhân latency. Một ứng dụng có latency trung bình 50 ms, muốn đạt 2 000 request/giây, phải giữ 100 request đồng thời; mỗi request chờ I/O phần lớn thời gian thì cần 100 thread chỉ để chờ. Platform thread đắt (một OS thread, một stack riêng), nên số thread chạm trần trước khi CPU hay mạng chạm trần.

Lối thoát cũ là lập trình bất đồng bộ (`CompletableFuture`, reactive như WebFlux): không chặn thread khi chờ, nên vài thread phục vụ được hàng nghìn request. Cái giá: code bị cắt thành chuỗi callback, stack trace không còn cho biết ai gọi ai, debugger và profiler khó dùng, `ThreadLocal` không theo kịp.

**Virtual thread** (JEP 444, chính thức từ JDK 21) giữ kiểu thread-per-request mà bỏ giới hạn số thread: JDK cài đặt thread rẻ đến mức tạo được hàng triệu cái.

**Thuật ngữ dùng suốt bài.**

- **Platform thread**: `java.lang.Thread` kiểu cũ, bọc một OS thread suốt đời, được scheduler của hệ điều hành lập lịch.
- **Virtual thread**: một `java.lang.Thread` **không** gắn cố định với OS thread nào. JDK có scheduler riêng, đặt nó lên một platform thread để chạy, rồi gỡ ra khi nó chờ.
- **Carrier thread**: platform thread đang chạy một virtual thread. Các carrier là worker của một `ForkJoinPool` riêng của scheduler.
- **Mount / unmount**: đặt virtual thread lên carrier để chạy / gỡ nó ra để carrier rảnh cho virtual thread khác. Khi unmount, các stack frame của virtual thread được giữ trên heap (stack chunk object) để chạy tiếp sau, có thể trên carrier khác. Phần cài đặt bên dưới gọi là **continuation**.
- **Pinning**: tình trạng virtual thread **không** unmount được khi chờ, nên chiếm luôn carrier (và OS thread) trong suốt thời gian chờ.
- **Parallelism** của scheduler: số carrier dùng để chạy virtual thread; mặc định bằng số core.

JEP 444 nhấn mạnh: "Virtual threads are not faster threads — they do not run code any faster than platform threads. They exist to provide scale (higher throughput), not speed (lower latency)."

## Cơ chế hoạt động {#mechanism}

### Mount, unmount và carrier

```text
heap: virtual thread đang chờ (stack frame lưu trong stack chunk object)
  VT-7 (chờ socket)   VT-9 (sleep)   VT-12 (chờ ReentrantLock)   ... hàng nghìn

scheduler: ForkJoinPool riêng, FIFO, parallelism = số core
  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
  │ carrier 1    │  │ carrier 2    │  │ carrier N    │   mỗi carrier là 1 OS thread
  │ đang chạy    │  │ đang chạy    │  │ đang chạy    │
  │ VT-3         │  │ VT-15        │  │ VT-1         │
  └──────────────┘  └──────────────┘  └──────────────┘

VT-3 gọi socket.read(), chưa có dữ liệu
  → unmount: frame của VT-3 nằm lại trên heap, carrier 1 nhận VT khác từ hàng đợi
dữ liệu tới
  → VT-3 được nộp lại vào scheduler, mount lên carrier nào đang rảnh, chạy tiếp
```

Chạy thật trên JDK 21: một virtual thread in chính nó trước và sau khi `sleep(50)`, trong lúc 64 virtual thread khác giữ các carrier bận. `toString()` của virtual thread có dạng `VirtualThread[#id,tên]/trạng thái@carrier`:

```text
before sleep: VirtualThread[#32,invoice-0]/runnable@ForkJoinPool-1-worker-1
after sleep:  VirtualThread[#32,invoice-0]/runnable@ForkJoinPool-1-worker-4
isVirtual=true isDaemon=true
```

Cùng một virtual thread, trước khi chờ chạy trên `worker-1`, sau khi chờ chạy trên `worker-4` (hai lần chạy khác cho `worker-9` và `worker-28`). Code bên trong không thấy carrier: `Thread.currentThread()` luôn trả chính virtual thread, `ThreadLocal` của carrier và của virtual thread tách biệt.

### Scheduler

Theo JEP 444 và mã nguồn JDK 21 (`VirtualThread.createDefaultScheduler`):

| Thuộc tính | Mặc định | Chỉnh bằng system property |
| --- | --- | --- |
| Loại pool | `ForkJoinPool` work-stealing, chế độ FIFO, tách biệt khỏi common pool | |
| `parallelism` (số carrier bình thường) | `availableProcessors()` | `jdk.virtualThreadScheduler.parallelism` |
| `maxPoolSize` (trần khi phải bù) | `max(parallelism, 256)` | `jdk.virtualThreadScheduler.maxPoolSize` |
| Time sharing (cắt lượt virtual thread chạy CPU lâu) | **Không có** | |

Virtual thread không bị cắt lượt: một virtual thread chạy vòng lặp CPU giữ carrier tới khi nó tự chờ hay kết thúc.

### Thao tác chặn: phần lớn unmount, một số chiếm carrier

- **Unmount** (carrier được giải phóng): I/O mạng qua socket, `Thread.sleep`, `BlockingQueue.take`, `Future.get`, `ReentrantLock.lock`, `Semaphore.acquire`, `CountDownLatch.await`, nói chung mọi thứ trong `java.util.concurrent`.
- **Chiếm carrier nhưng được bù**: JEP 444: một số thao tác không unmount được vì giới hạn của hệ điều hành ("many filesystem operations") hay của JDK (`Object.wait()` ở JDK 21). "The implementations of these blocking operations compensate for the capture of the OS thread by temporarily expanding the parallelism of the scheduler", tối đa tới `maxPoolSize`.
- **Pinning, không được bù**: JDK 21 có hai trường hợp: "When it executes code inside a synchronized block or method, or When it executes a native method or a foreign function." Và: "The scheduler does not compensate for pinning by expanding its parallelism."

### Vì sao `synchronized` pin (JDK 21–23)

JEP 491 giải thích: JVM ghi nhận **platform thread** (carrier) là chủ của monitor, không phải virtual thread. Nếu virtual thread unmount khi đang giữ monitor, một virtual thread khác mount lên cùng carrier sẽ được JVM coi là đang giữ monitor đó: mutual exclusion bị phá. Nên JVM cấm unmount khi trong `synchronized`. Thêm nữa, virtual thread chờ **vào** một monitor đang bị giữ, hay `Object.wait()` bên trong `synchronized`, cũng chặn luôn carrier.

**Công cụ chẩn đoán trên JDK 21.** Chạy với `-Djdk.tracePinnedThreads=short` (hoặc `full`) thì JVM in stack trace khi một virtual thread chặn trong lúc bị pin; JFR ghi event `jdk.VirtualThreadPinned` (bật mặc định, ngưỡng 20 ms). Kết quả thật ở ví dụ thực tế:

```text
VirtualThread[#34]/runnable@ForkJoinPool-1-worker-2 reason:MONITOR
    Pinning$LegacyConnection.query(Pinning.java:8) <== monitors:1
```

### JDK 24: JEP 491 bỏ pinning của `synchronized`

JEP 491 (JDK 24) đổi cài đặt của `synchronized` "so that virtual threads can acquire, hold, and release monitors, independently of their carriers":

| Tình huống | JDK 21–23 | JDK 24+ (JEP 491) |
| --- | --- | --- |
| Chặn I/O bên trong `synchronized` | Pin carrier | Unmount |
| Chờ vào một monitor đang bị giữ | Chặn carrier | Unmount, được nộp lại scheduler khi monitor rảnh |
| `Object.wait()` | Chặn carrier (được bù) | Unmount |
| Native method / Foreign Function gọi ngược vào Java rồi chặn | Pin | **Vẫn pin** |
| Chặn khi đang load class (resolve symbolic reference), trong class initializer, hay chờ thread khác khởi tạo class | Pin | **Vẫn pin** (JEP 491, mục "Future Work") |
| `-Djdk.tracePinnedThreads` | Có tác dụng | Bị bỏ, đặt vào không có tác dụng |
| JFR `jdk.VirtualThreadPinned` | Có | Vẫn có, cho các trường hợp còn lại, kèm lý do pin và carrier |

Hệ quả cho lời khuyên: JEP 444 khuyên đổi `synchronized` quanh I/O chạy thường xuyên sang `ReentrantLock`. JEP 491 nói từ JDK 24 việc đó "will no longer be necessary", code đã đổi thì không cần đổi lại, và với code mới thì quay về khuyến nghị của _Java Concurrency in Practice_ §13.4: dùng `synchronized` khi đủ. Bài này chạy thử trên JDK 21; hành vi của JDK 24 nêu theo JEP 491, chưa chạy lại trên máy này.

### API

```java
Thread t = Thread.ofVirtual().name("invoice-", 0).start(task);    // builder, names invoice-0, invoice-1...
Thread.startVirtualThread(task);                                  // shortcut
ThreadFactory f = Thread.ofVirtual().name("export-", 0).factory();
try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {   // one new VT per task
    ex.submit(task);
}                                                                 // close() waits for all tasks
```

- Virtual thread luôn là **daemon**, priority cố định `NORM_PRIORITY` (`setPriority` không có tác dụng), không thuộc thread group thật.
- `newVirtualThreadPerTaskExecutor()` **không phải pool**: mỗi task một virtual thread mới; `close()` chờ mọi task xong.
- Thread dump kiểu cũ (`jstack`, `jcmd <pid> Thread.print`) không liệt kê virtual thread: JEP 444 chọn không mở rộng nó cho hàng triệu thread, mà thêm một loại dump mới liệt kê virtual thread cùng platform thread, có nhóm lại, và không dừng ứng dụng khi tạo: `jcmd <pid> Thread.dump_to_file -format=json <file>`.

## Khi nào dùng, khi nào không {#when}

| Workload | Chọn | Vì sao |
| --- | --- | --- |
| Nhiều request đồng thời, phần lớn thời gian chờ database, HTTP, Kafka | Virtual thread mỗi task | Chờ không tốn carrier, viết code tuần tự |
| Tính toán thuần (CPU-bound) | Pool platform thread cỡ số core, hoặc parallel stream | Virtual thread không thêm core; đo được: 64 task CPU mất 606 ms với pool 32 platform thread và 625 ms với virtual thread |
| Giới hạn số lời gọi tới một tài nguyên (DB, API đối tác) | `Semaphore`, connection pool | JEP 444: "do not be tempted to pool virtual threads in order to limit concurrency" |
| Code nhiều `synchronized` bao quanh I/O, chạy JDK 21–23 | Nâng lên JDK 24+, hoặc đổi sang `ReentrantLock` trước khi bật virtual thread | Pinning làm mất lợi ích, có khi treo |
| Stack đã reactive (WebFlux) và chạy tốt | Giữ nguyên | Virtual thread không làm reactive nhanh hơn |
| Vòng lặp CPU dài trong cùng ứng dụng với request I/O | Tách vòng lặp đó ra pool platform thread | Không có time sharing: vòng lặp giữ carrier |

| Tiêu chí | Pool platform thread | Virtual thread | Reactive / `CompletableFuture` |
| --- | --- | --- | --- |
| Kiểu code | Tuần tự | Tuần tự | Chuỗi callback / operator |
| Số tác vụ chờ đồng thời | Vài trăm đến vài nghìn | Hàng triệu | Hàng triệu |
| Stack trace, debugger | Tốt | Tốt | Khó |
| Giới hạn tải tự nhiên | Kích thước pool và queue | **Không có**, phải tự đặt | Backpressure của thư viện |
| `ThreadLocal` | Dùng lại theo thread | Mỗi task một bản | Không theo được qua các stage |

Spring Boot 3.2+ bật bằng `spring.threads.virtual.enabled=true`: Tomcat xử lý request trên virtual thread, và các executor do Boot tự cấu hình cũng dùng virtual thread.

## Đánh đổi và giới hạn {#tradeoffs}

**Số đo trên máy 32 core, JDK 21** (task chỉ `sleep`, nên đây là trần lý thuyết; I/O thật còn tốn CPU):

```text
10_000 tasks x 100 ms, fixed pool of 200 platform threads: 5472 ms
10_000 tasks x 100 ms, one virtual thread per task:        152 ms
10_000 virtual threads x sleep 1 s: all done in 1051 ms, 1311 ms, 1406 ms (3 lần)
64 CPU-bound tasks, pool of #cores platform threads:       606 ms
64 CPU-bound tasks, one virtual thread per task:           625 ms
```

Pool 200 thread xử lý 10 000 task theo từng đợt 200 (50 đợt × khoảng 100 ms); virtual thread chạy cả 10 000 cùng lúc. Với việc tính toán, hai cách như nhau.

- **Nút cổ chai dời xuống dưới**: trước đây pool 200 thread vô tình giới hạn số query đồng thời ở 200. Với virtual thread, 10 000 request cùng gọi database thì HikariCP (mặc định `maximumPoolSize = 10`) bắt 9 990 request chờ connection, quá `connectionTimeout` (mặc định 30 s) thì lỗi. Giới hạn phải được đặt **tường minh** (`Semaphore`, kích thước connection pool, rate limiter) và có timeout.
- **`ThreadLocal`**: mỗi virtual thread một bản. Chạy thử 10 000 task dùng `ThreadLocal<SimpleDateFormat>` làm cache: pool 8 thread tạo 8 object, virtual thread tạo 10 000. `ThreadLocal` dùng để cache object đắt mất tác dụng và tốn bộ nhớ; `ThreadLocal` mang context theo request (MDC, transaction) vẫn đúng.
- **Pinning** trên JDK 21–23: chặn trong `synchronized` hay native code giữ carrier; nhiều virtual thread làm vậy cùng lúc thì throughput rơi về số carrier (ví dụ thực tế: chậm hơn khoảng 25 lần), tệ nhất là treo.
- **Stack trên heap**: frame của virtual thread đang chờ nằm trên heap, nên GC thấy chúng; stack sâu và nhiều thread đang chờ là thêm việc cho GC. JEP 444 ghi một giới hạn của G1: stack chunk quá lớn (tới nửa region) có thể gây `StackOverflowError`.
- **Không có time sharing, không có priority**: không dùng virtual thread để ưu tiên việc này hơn việc kia.

## Lỗi thường gặp {#pitfalls}

**Pool hóa virtual thread để giới hạn concurrency.** Triệu chứng: `Executors.newFixedThreadPool(50, Thread.ofVirtual().factory())`, lợi ích biến mất, task xếp hàng như pool cũ. Nguyên nhân: dùng pool như một semaphore. Cách sửa: `newVirtualThreadPerTaskExecutor()` + `Semaphore(50)` quanh đúng đoạn gọi tài nguyên bị giới hạn.

**Fan-out không giới hạn.** Triệu chứng: sau khi bật virtual thread, database báo hết connection, đối tác trả 429, latency tăng thay vì giảm. Nguyên nhân: không còn pool vô tình giới hạn số lời gọi. Cách sửa: giới hạn tường minh theo từng downstream, timeout cho mọi lời gọi, metric số lời gọi đang chạy.

**Pinning do `synchronized` quanh I/O (JDK 21–23).** Triệu chứng: throughput thấp hơn hẳn mong đợi, JFR có nhiều `jdk.VirtualThreadPinned`; trường hợp xấu, ứng dụng treo dù CPU rảnh. Nguyên nhân: driver hay thư viện cũ dùng `synchronized` bao quanh socket I/O. Cách sửa: nâng lên JDK 24+ (JEP 491), nâng phiên bản thư viện đã đổi sang `ReentrantLock`, hoặc tự đổi code của mình. Xem ví dụ thực tế.

**`ThreadLocal` làm cache.** Triệu chứng: bộ nhớ tăng và object đắt bị tạo lại liên tục sau khi chuyển sang virtual thread. Nguyên nhân: idiom "mỗi thread một object, dùng lại qua nhiều task" chỉ đúng khi thread được dùng lại. Cách sửa: object thread-safe dùng chung (`DateTimeFormatter` thay `SimpleDateFormat`), hoặc pool object riêng.

**Kỳ vọng tăng tốc việc tính toán.** Triệu chứng: chuyển batch tính hóa đơn sang virtual thread mà thời gian không đổi. Nguyên nhân: việc CPU-bound bị giới hạn bởi số core, không phải số thread. Cách sửa: pool cỡ số core; virtual thread chỉ cho việc chờ.

**Vòng lặp CPU dài trên carrier.** Triệu chứng: request I/O thỉnh thoảng chậm bất thường khi có một job tính toán lớn chạy cùng. Nguyên nhân: không có time sharing; job chiếm hết carrier thì virtual thread khác (dù dữ liệu đã về) không được mount. Cách sửa: chạy job tính toán trên pool platform thread riêng.

**Đọc sai metric và thread dump.** Triệu chứng: dashboard "active threads của Tomcat" không còn ý nghĩa, `jstack` không thấy request đang xử lý. Nguyên nhân: virtual thread không nằm trong pool, và dump kiểu cũ không liệt kê virtual thread. Cách sửa: đo số request đang xử lý và latency thay vì số thread; dùng `jcmd <pid> Thread.dump_to_file -format=json`.

## Câu hỏi phỏng vấn {#interview}

### 1. Virtual thread khác platform thread thế nào?

**Ý chính:** cả hai là `java.lang.Thread`; platform thread bọc một OS thread suốt đời, virtual thread được JDK lập lịch lên các carrier và gỡ ra khi chờ, stack lưu trên heap dưới dạng stack chunk lớn nhỏ theo nhu cầu. Rẻ nên tạo được hàng triệu, không cần pool. Không nhanh hơn: tăng throughput cho việc chờ (Little's law), không giảm latency.

**Hỏi nối tiếp:** Scheduler của virtual thread là gì? (`ForkJoinPool` riêng, FIFO, parallelism bằng số core, không phải common pool.) Virtual thread có bị cắt lượt khi chạy CPU lâu không? (Không, không có time sharing.)

### 2. Điều gì xảy ra khi một virtual thread gọi JDBC query?

**Ý chính:** driver ghi request ra socket rồi đọc; khi chưa có dữ liệu, thao tác đọc socket unmount virtual thread, carrier chạy virtual thread khác; dữ liệu về thì virtual thread được nộp lại và mount tiếp, có thể trên carrier khác. Với điều kiện driver không chặn trong `synchronized` (JDK 21–23) hay native code.

**Hỏi nối tiếp:** Nếu driver bọc I/O trong `synchronized` thì trên JDK 21 và JDK 24 khác nhau thế nào? (21: pin carrier suốt thời gian chờ; 24: unmount bình thường nhờ JEP 491.) Lấy connection từ HikariCP khi pool hết thì sao? (Chờ trên một synchronizer của `java.util.concurrent`, nên unmount, nhưng vẫn chờ tới `connectionTimeout`.)

### 3. Pinning là gì, phát hiện thế nào, JDK 24 thay đổi gì?

**Ý chính:** virtual thread không unmount được khi chờ nên giữ luôn carrier; JDK 21: trong `synchronized` hoặc native / foreign function; scheduler không bù. Phát hiện: JFR `jdk.VirtualThreadPinned`, `-Djdk.tracePinnedThreads`. JEP 491 (JDK 24) cho virtual thread giữ monitor độc lập với carrier, nên `synchronized`, chờ monitor và `Object.wait()` đều unmount; còn pin với native frame và vài trường hợp load hay khởi tạo class.

**Hỏi nối tiếp:** Vì sao JDK 21 không cho unmount trong `synchronized`? (JVM ghi carrier là chủ monitor; unmount thì virtual thread khác trên cùng carrier "giữ" monitor đó.) Sao không bù bằng cách tăng parallelism? (JEP 491, mục Alternatives: không scale, trần mặc định 256 thread.)

### 4. Vì sao không nên pool virtual thread? Giới hạn concurrency bằng gì?

**Ý chính:** pool tồn tại vì thread đắt; virtual thread rẻ, mỗi task một cái (JEP 444: "should never be pooled"). Pool dùng để giới hạn concurrency là lạm dụng; dùng `Semaphore` quanh đúng tài nguyên bị giới hạn, kèm timeout.

**Hỏi nối tiếp:** `Semaphore.acquire()` có pin không? (Không, nó thuộc `java.util.concurrent` nên unmount.) Kích thước HikariCP có cần đổi khi chuyển sang virtual thread không? (Không tự động tăng; giữ theo năng lực database, và lúc này nó thành giới hạn chính.)

### 5. Bạn có bật virtual thread cho một service Spring Boot hiện có không? Kiểm tra gì trước?

**Ý chính:** đáng bật nếu service chủ yếu chờ I/O chặn. Kiểm tra: phiên bản JDK (21–23 thì lo pinning), thư viện có `synchronized` quanh I/O (chạy tải thử với JFR, đếm `jdk.VirtualThreadPinned`), `ThreadLocal` dùng làm cache, phần CPU-bound, các giới hạn downstream (connection pool, rate limit) và timeout. Đo trước và sau bằng throughput, latency p99 và lỗi, không bằng số thread.

**Hỏi nối tiếp:** Backpressure trước đây đến từ đâu, giờ đến từ đâu? (Trước: pool Tomcat và queue; giờ: phải đặt tường minh.) Metric nào trên dashboard hết ý nghĩa?

### 6. Virtual thread hay reactive (WebFlux)?

**Ý chính:** cùng mục tiêu (không giữ thread khi chờ). Virtual thread giữ code tuần tự, stack trace và debugger, dùng lại thư viện blocking. Reactive có sẵn backpressure và operator cho stream, hợp với streaming hay khi cả stack đã non-blocking. Service CRUD gọi database và vài API: virtual thread thường đơn giản hơn.

**Hỏi nối tiếp:** Virtual thread có thay được backpressure của reactive stream không? (Không trực tiếp: phải tự giới hạn bằng semaphore, queue bounded.) Gọi một API blocking bên trong WebFlux thì sao?

### 7. Áp Little's law: latency 50 ms, mục tiêu 2 000 request/giây. Cần bao nhiêu thread, và với virtual thread thì cái gì giới hạn?

**Ý chính:** `2000 × 0.05 = 100` request đồng thời. Với platform thread cần pool ít nhất 100 (cộng dư cho đỉnh); với virtual thread số thread không còn là giới hạn, mà là connection pool, CPU cho phần tính toán, và năng lực của downstream: mỗi cái phải chịu được 100 lời gọi đồng thời hoặc phải có giới hạn và timeout.

**Hỏi nối tiếp:** Latency downstream tăng lên 500 ms thì sao? (Concurrency cần tăng 10 lần lên 1 000; virtual thread chịu được, connection pool 10 thì không: request xếp hàng và timeout.)

## Tự kiểm tra {#self-check}

```quiz
q: 64 task tính toán thuần chạy trên máy 32 core. Đổi từ pool 32 platform thread sang mỗi task một virtual thread thì sao?
- Nhanh hơn khoảng 2 lần vì có 64 thread
- Gần như không đổi *
- Chậm hơn hẳn vì phải copy stack
why: Việc CPU-bound bị giới hạn bởi số core; scheduler chỉ có 32 carrier. Đo được 606 ms và 625 ms.
q: Trên JDK 21, virtual thread gọi `Thread.sleep(50)` bên trong một method `synchronized`. Carrier của nó làm gì trong 50 ms đó?
- Chạy virtual thread khác
- Bị chặn theo, vì virtual thread bị pin *
- Scheduler tạo thêm carrier để bù
why: JDK 21 pin virtual thread trong `synchronized`; JEP 444: "The scheduler does not compensate for pinning by expanding its parallelism."
q: Service gọi một API đối tác chỉ cho 20 lời gọi đồng thời. Cách đúng khi dùng virtual thread?
- `Executors.newFixedThreadPool(20, Thread.ofVirtual().factory())`
- `newVirtualThreadPerTaskExecutor()` và một `Semaphore(20)` quanh lời gọi *
- Không cần giới hạn vì virtual thread rẻ
why: JEP 444 khuyên không pool virtual thread để giới hạn concurrency mà dùng construct dành cho việc đó như semaphore. Chạy thử 1 000 lời gọi: tối đa 20 lời gọi đồng thời.
q: JEP 491 (JDK 24) còn để lại trường hợp pinning nào?
- Chặn trong `synchronized`
- Chờ trong `Object.wait()`
- Native method hay foreign function gọi ngược vào Java rồi chặn *
why: JEP 491 làm `synchronized`, chờ monitor và `Object.wait()` unmount được; native frame trên stack (kể cả khi load hay khởi tạo class) vẫn pin.
q: Sau khi chuyển sang virtual thread, `ThreadLocal<SimpleDateFormat>` dùng làm cache tạo bao nhiêu object cho 10 000 task?
- Bằng số carrier
- 1
- 10 000 *
why: Mỗi task một virtual thread mới, mỗi virtual thread một bản `ThreadLocal`. Đo được: pool 8 thread tạo 8 object, virtual thread tạo 10 000.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Tình huống.** Service đối soát hóa đơn chạy JDK 21, vừa bật virtual thread để gọi một hệ thống cũ qua một client nội bộ. Client này mở một connection riêng cho mỗi request, và mọi lời gọi được bọc trong method `synchronized` của connection (viết từ thời mỗi connection có thể bị nhiều thread dùng chung). Trên môi trường thử, 100 request đồng thời mất khoảng 1.5 s thay vì khoảng 50 ms như tính toán. Không có lock nào bị tranh chấp: mỗi request một connection, nên một monitor riêng.

**Tái hiện.** `Thread.sleep(50)` đóng vai lời gọi I/O. Đặt `-Djdk.virtualThreadScheduler.parallelism=4` để mô phỏng một container 4 core:

```java
// A legacy client: one object per connection, every call guarded by its monitor
static final class LegacyConnection {
    synchronized String query(String sql) throws InterruptedException {
        Thread.sleep(50);                        // stands in for blocking socket I/O
        return "row";
    }
}

try (ExecutorService ex = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 100; i++) {
        Conn c = factory.get();                  // each request has its own connection: no lock contention
        ex.submit(() -> c.query("select ..."));
    }
}
```

**Đo và chẩn đoán.** Ba lần chạy (JDK 21):

```text
parallelism=4
synchronized (pinned)          100 requests x 50 ms: 1569 ms
synchronized (pinned)          100 requests x 50 ms: 1564 ms
synchronized (pinned)          100 requests x 50 ms: 1554 ms
```

Chạy lại với `-Djdk.tracePinnedThreads=short`, JVM chỉ ra đúng frame đang giữ monitor:

```text
VirtualThread[#34]/runnable@ForkJoinPool-1-worker-2 reason:MONITOR
    Pinning$LegacyConnection.query(Pinning.java:8) <== monitors:1
```

Và với JFR (`-XX:StartFlightRecording=filename=pin.jfr,settings=default`, rồi `jfr summary` và `jfr print --events jdk.VirtualThreadPinned pin.jfr`): 100 event `jdk.VirtualThreadPinned`, mỗi request một event, mỗi event kéo dài từ 46.4 ms tới 63.0 ms (thời gian của `sleep(50)` bị pin). Một event:

```text
jdk.VirtualThreadPinned {
  duration = 46.4 ms
  eventThread = "" (javaThreadId = 47, virtual)
  stackTrace = [
    java.lang.VirtualThread.parkOnCarrierThread(boolean, long) line: 689
    java.lang.VirtualThread.parkNanos(long) line: 648
    java.lang.VirtualThread.sleepNanos(long) line: 807
    java.lang.Thread.sleep(long) line: 507
    Pinning$LegacyConnection.query(String) line: 8
    ...
  ]
}
```

**Phân tích.** Mỗi virtual thread vào `synchronized`, rồi chờ: trên JDK 21 nó bị pin, `parkOnCarrierThread` chặn luôn carrier. 4 carrier chạy 100 lời gọi theo đợt 4: khoảng 25 đợt, mỗi đợt một lần chờ. Thực tế virtual thread chỉ còn là một pool 4 thread. Scheduler không bù cho pinning, nên tăng `maxPoolSize` không giúp gì.

**Trường hợp xấu nhất: treo.** Pinning còn có thể làm ứng dụng treo hẳn, như JEP 491 cảnh báo ("starvation or even deadlock"). Hai carrier, hai virtual thread vào `synchronized` rồi chờ một `CountDownLatch`; thread sẽ `countDown()` là một virtual thread thứ ba:

```java
waiters[i] = Thread.ofVirtual().start(() -> {
    synchronized (monitor) { ready.await(); }        // parks while holding a monitor
});
Thread releaser = Thread.ofVirtual().start(ready::countDown);   // needs a free carrier to run
```

```text
await inside synchronized, 2 carriers: STUCK: releaser never got a carrier (state RUNNABLE)
await without monitor, 2 carriers: released
await inside synchronized, 2 carriers: STUCK: releaser never got a carrier (state RUNNABLE)
```

Thread `releaser` sẵn sàng chạy (`RUNNABLE`) nhưng không có carrier nào rảnh: cả hai đang bị pin bởi các virtual thread chờ chính nó. Bỏ `synchronized` thì xong ngay. Không có chu trình lock nào, nên công cụ phát hiện deadlock không thấy.

**Cách sửa 1: đổi sang `ReentrantLock`** (vẫn giữ mutual exclusion trên mỗi connection):

```java
static final class MigratedConnection {
    private final ReentrantLock lock = new ReentrantLock();
    String query(String sql) throws InterruptedException {
        lock.lock();
        try {
            Thread.sleep(50);
            return "row";
        } finally {
            lock.unlock();
        }
    }
}
```

```text
ReentrantLock (unmounts)       100 requests x 50 ms: 53 ms
ReentrantLock (unmounts)       100 requests x 50 ms: 67 ms
ReentrantLock (unmounts)       100 requests x 50 ms: 52 ms
```

Từ khoảng 1 560 ms xuống khoảng 50–70 ms: cả 100 lời gọi chờ cùng lúc, vì chờ trong `ReentrantLock` không pin.

**Cách sửa 2: nâng lên JDK 24+.** Với JEP 491, chính code `synchronized` ban đầu không còn pin khi `sleep` hay chờ I/O bên trong, nên không cần sửa client. Máy chạy thử chỉ có JDK 17 và JDK 21, nên kết quả này lấy theo JEP 491, chưa đo lại. Dù nâng JDK hay không, vẫn nên đặt giới hạn số lời gọi đồng thời tới hệ thống cũ (`Semaphore`) và timeout cho mỗi lời gọi: hệ thống cũ không tự nhiên chịu được 100 lời gọi cùng lúc chỉ vì phía bạn đã rẻ đi.

## Bài tập {#exercises}

**Bài 1: đo trần của virtual thread.** Viết chương trình chạy 10 000 task `sleep(100)` trên `newFixedThreadPool(200)` và trên `newVirtualThreadPerTaskExecutor()`, rồi 64 task tính toán (vòng lặp vài trăm triệu phép tính) trên pool cỡ số core và trên virtual thread. Ghi JDK, số core.

**Làm đúng là:** việc `sleep` nhanh hơn vài chục lần với virtual thread (bản tham khảo: 5 472 ms và 152 ms trên 32 core), việc tính toán gần như bằng nhau (606 ms và 625 ms); bạn giải thích được cả hai kết quả bằng Little's law và số carrier.

**Bài 2: fan-out có giới hạn.** Gửi 1 000 hóa đơn sang một đối tác chỉ cho 20 lời gọi đồng thời, mỗi task một virtual thread.

```parsons
title: Bounded fan-out on virtual threads
---
try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {   // @key
    List<Future<String>> futures = new ArrayList<>();
    for (int id : invoiceIds) {
        futures.add(executor.submit(() -> {
            PARTNER_PERMITS.acquire();                                        // @key
            try {
                return callPartner(id);
            } finally {
                PARTNER_PERMITS.release();                                    // @key
            }
        }));
    }
    List<String> acks = new ArrayList<>();
    for (Future<String> f : futures) acks.add(f.get());
    return acks;
}
```

**Làm đúng là:** đếm số lời gọi đang chạy bằng một `AtomicInteger` và giữ giá trị lớn nhất: luôn bằng 20 (bản tham khảo: `acks=1000 maxInFlight=20`, 1 584 ms với lời gọi 20 ms); `release()` nằm trong `finally`; không có pool nào cỡ 20.

**Bài 3: tìm pinning trong service của bạn.** Chạy một service (hoặc một bài test tải) trên JDK 21 với virtual thread bật, ghi JFR, rồi `jfr print --events jdk.VirtualThreadPinned`. Gom các event theo frame đầu tiên thuộc code ứng dụng hay thư viện.

**Làm đúng là:** bạn có một danh sách "frame → số event → tổng thời gian pin", và với mỗi dòng một quyết định: nâng thư viện, đổi sang `ReentrantLock`, bỏ qua (pin ngắn hay hiếm), hoặc nâng JDK lên 24+.

**Bài 4: tái hiện treo do pinning.** Với `-Djdk.virtualThreadScheduler.parallelism=2`, cho 2 virtual thread vào `synchronized` rồi `await()` một `CountDownLatch` mà một virtual thread thứ ba sẽ `countDown()`. Rồi bỏ `synchronized`.

**Làm đúng là:** bản có `synchronized` treo trên JDK 21 (phát hiện bằng `await` có timeout), thread thứ ba ở `RUNNABLE` mà không chạy; bản không có `synchronized` xong ngay; bạn giải thích được vì sao `findDeadlockedThreads()` không thấy gì, và vì sao trên JDK 24 bản đầu không còn treo (JEP 491).

**Bài 5: kế hoạch bật virtual thread cho một API hóa đơn.** Service Spring Boot 3, JDK 21, HikariCP `maximumPoolSize = 20`, gọi thêm hai API ngoài. Viết kế hoạch một trang: cấu hình bật, các giới hạn cần thêm, metric theo dõi, cách quay lại.

**Làm đúng là:** có `spring.threads.virtual.enabled=true`; có giới hạn và timeout tường minh cho database và cho từng API ngoài; có bước đo pinning bằng JFR dưới tải; metric là throughput, latency p99, lỗi và thời gian chờ connection (không phải số thread); có điều kiện dừng và cách tắt lại bằng một dòng cấu hình.

## Tài liệu tham khảo {#references}

- [JEP 444: Virtual Threads](https://openjdk.org/jeps/444): Little's law, "Do not pool virtual threads", scheduler, mount / unmount, pinning và chẩn đoán (`jdk.tracePinnedThreads`, JFR `jdk.VirtualThreadPinned`), thread dump JSON.
- [JEP 491: Synchronize Virtual Threads without Pinning](https://openjdk.org/jeps/491): vì sao `synchronized` pin, cài đặt mới của JDK 24, các trường hợp pinning còn lại, chọn giữa `synchronized` và `java.util.concurrent.locks`.
- [Virtual Threads (Java SE 21 Core Libraries guide)](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html): hướng dẫn chính thức, gồm phần dùng `Semaphore` và xử lý pinning.
- [Javadoc `Thread` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html): `Thread.Builder`, `ofVirtual()`, `isVirtual()`.
- [Javadoc `Executors` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executors.html): `newVirtualThreadPerTaskExecutor()`.
- [Javadoc `Semaphore` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Semaphore.html)
- Mã nguồn JDK 21, `java/lang/VirtualThread.java` (trong `lib/src.zip` của JDK): `createDefaultScheduler` (parallelism, `maxPoolSize`), các trạng thái `PINNED` / `TIMED_PINNED`.
- Brian Goetz và cộng sự, _Java Concurrency in Practice_: chương 8 "Applying Thread Pools" (vì sao pool tồn tại và cách chọn kích thước, để so với virtual thread), §13.4 chọn giữa `synchronized` và `ReentrantLock` (JEP 491 dẫn lại).
