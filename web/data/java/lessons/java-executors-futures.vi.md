# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Một service nhận việc liên tục: request HTTP, message Kafka, job xuất hóa đơn. Có hai cách ngây thơ để chạy chúng. **Tuần tự** trên một thread thì một việc chậm chặn mọi việc sau. **Một thread mới cho mỗi việc** thì không có giới hạn: mỗi platform thread tốn một OS thread và một stack, tạo và hủy tốn thời gian, và khi tải tăng vọt, JVM chết với `OutOfMemoryError: unable to create native thread` hoặc máy dành hết thời gian cho context switch. **Executor framework** tách hai việc: **nộp** một task và **chính sách chạy** task đó (bao nhiêu thread, xếp hàng thế nào, quá tải thì làm gì). _Java Concurrency in Practice_ chương 6 gọi đó là execution policy.

**Thuật ngữ dùng suốt bài.**

- **Task**: một đơn vị công việc độc lập: `Runnable` (không trả kết quả, không ném checked exception) hoặc `Callable<V>` (trả `V`, được ném exception).
- **`Executor`**: interface một method `execute(Runnable)`. **`ExecutorService`**: thêm vòng đời (`shutdown`, `shutdownNow`, `awaitTermination`, `close` từ JDK 19) và `submit`, trả về một `Future`.
- **Thread pool**: một tập **worker thread** sống lâu, lần lượt lấy task từ một **work queue** (`BlockingQueue`) để chạy. Cài đặt chính: `ThreadPoolExecutor`.
- **Saturation**: pool đã đủ thread tối đa và queue đã đầy. Lúc đó **`RejectedExecutionHandler`** (rejection policy) quyết định số phận task mới.
- **`Future<V>`**: tay cầm tới kết quả của một tính toán bất đồng bộ: `get()` (chờ), `get(timeout)`, `cancel(mayInterrupt)`, `isDone()`. Cài đặt chuẩn: `FutureTask`.
- **`CompletableFuture<V>`**: một `Future` mà **bất kỳ code nào** cũng hoàn thành được (`complete`, `completeExceptionally`), đồng thời là một `CompletionStage`: gắn tiếp các bước (`thenApply`, `thenCompose`, `thenCombine`) mà không phải chặn thread để chờ.
- **`ForkJoinPool`**: pool dùng **work stealing**, mỗi worker có một deque riêng; dành cho việc chia để trị tính toán. `ForkJoinPool.commonPool()` là pool dùng chung của cả JVM.
- **Backpressure**: cơ chế để bên nộp việc chậm lại khi bên xử lý không theo kịp, thay vì việc dồn vô hạn vào bộ nhớ.

**Bảo đảm về bộ nhớ.** Javadoc của `java.util.concurrent` ("Memory Consistency Properties") ghi: "Actions in a thread prior to the submission of a Runnable to an Executor happen-before its execution begins. Similarly for Callables submitted to an ExecutorService." và "Actions taken by the asynchronous computation represented by a Future happen-before actions subsequent to the retrieval of the result via Future.get() in another thread." Vì vậy truyền object vào task qua `submit` và lấy kết quả qua `get` không cần thêm `volatile` hay lock.

## Cơ chế hoạt động {#mechanism}

### Bên trong `ThreadPoolExecutor`

```text
ThreadPoolExecutor
  ctl: AtomicInteger      3 bit đầu: runState   29 bit sau: workerCount
        runState: RUNNING → SHUTDOWN → (STOP) → TIDYING → TERMINATED
  workers: HashSet<Worker>    (sửa dưới mainLock)
  workQueue: BlockingQueue<Runnable>
  corePoolSize, maximumPoolSize, keepAliveTime, threadFactory, handler

Worker extends AbstractQueuedSynchronizer implements Runnable
  một thread + task đầu tiên; tự lock khi đang chạy task, để pool phân biệt
  worker rảnh (được interrupt khi shutdown) với worker đang bận
```

Gói `runState` và `workerCount` vào **một** `int` để kiểm tra và đổi cả hai bằng một CAS: "đang RUNNING và còn dưới `corePoolSize`" là một điều kiện atomic.

### `execute()` quyết định thế nào

Mã nguồn JDK 21 (`ThreadPoolExecutor.execute`) mô tả đúng ba bước:

```java
int c = ctl.get();
if (workerCountOf(c) < corePoolSize) {               // 1. under core: new thread, this task first
    if (addWorker(command, true))
        return;
    c = ctl.get();
}
if (isRunning(c) && workQueue.offer(command)) {      // 2. otherwise: try to queue
    int recheck = ctl.get();
    if (! isRunning(recheck) && remove(command))
        reject(command);
    else if (workerCountOf(recheck) == 0)
        addWorker(null, false);
}
else if (!addWorker(command, false))                 // 3. queue full: new thread up to max
    reject(command);                                 //    at max: rejection policy
```

```text
task mới
  │
  ├─ số thread < corePoolSize ? ──có──► tạo thread mới, task này chạy ngay
  │
  ├─ queue.offer(task) thành công ? ──có──► task chờ trong queue
  │
  ├─ số thread < maximumPoolSize ? ──có──► tạo thread mới (non-core), task này chạy ngay
  │
  └─ không ──► RejectedExecutionHandler
```

Điểm hay bị hiểu sai: pool **lấp đầy queue trước** rồi mới tạo thread vượt `corePoolSize`. Chạy thật với `core = 2`, `max = 4`, `ArrayBlockingQueue(2)`, mỗi task chặn tới khi được thả:

```text
task 1 -> poolSize=1 queue=0
task 2 -> poolSize=2 queue=0
task 3 -> poolSize=2 queue=1
task 4 -> poolSize=2 queue=2
task 5 -> poolSize=3 queue=2
task 6 -> poolSize=4 queue=2
task 7 -> REJECTED (RejectedExecutionException)
largestPoolSize=4 completed=6
```

Hai hệ quả:

- Task 5 và 6 **chạy trước** task 3 và 4 dù tới sau: pool không bảo đảm FIFO khi đã vượt core.
- Với queue **không giới hạn** (`LinkedBlockingQueue()`), bước 2 luôn thành công nên `maximumPoolSize` **không bao giờ được dùng**. Chạy thử `core = 2`, `max = 50`, queue không giới hạn, 1 000 task chặn: `max=50 but poolSize=2 queue=998`.

### Worker sống và chết thế nào

Mỗi worker chạy vòng `runWorker`: chạy task đầu tiên, rồi gọi `getTask()` lấy task kế tiếp. Trong `getTask()`, worker được phép chết nếu `allowCoreThreadTimeOut` bật hoặc số thread đang lớn hơn `corePoolSize`; worker đó chờ bằng `workQueue.poll(keepAliveTime)`, hết giờ mà không có việc thì trả `null` và thread kết thúc. Các worker khác chờ bằng `workQueue.take()`, tức chờ mãi. Vậy `keepAliveTime` chỉ thu hồi thread **vượt core** (trừ khi bật `allowCoreThreadTimeOut(true)`).

Task ném exception qua `execute()` làm **worker đó chết** (exception đi tới `UncaughtExceptionHandler` và in ra stderr), và pool tạo worker mới thay thế. `beforeExecute` và `afterExecute` là hai hook để đo thời gian, gắn context, log lỗi.

### Chọn queue

| Queue | Hành vi | Dùng khi |
| --- | --- | --- |
| `SynchronousQueue` | Không chứa gì: `offer` chỉ thành công khi có worker đang chờ nhận (direct handoff) | Muốn tạo thread thay vì xếp hàng; phải có `max` hữu hạn |
| `ArrayBlockingQueue(n)` | Bounded, một lock cho cả queue | Mặc định nên chọn: giới hạn bộ nhớ và độ trễ |
| `LinkedBlockingQueue()` | Không giới hạn (sức chứa `Integer.MAX_VALUE`) nếu không truyền `n` | Chỉ khi chắc chắn tốc độ nộp bị chặn ở chỗ khác |
| `PriorityBlockingQueue` | Không giới hạn, lấy theo thứ tự ưu tiên | Task có độ ưu tiên; cẩn thận starvation |
| `DelayedWorkQueue` (nội bộ) | Không giới hạn, lấy theo thời điểm đến hạn | `ScheduledThreadPoolExecutor` |

### Các factory của `Executors`

| Factory | Cấu hình thật (JDK 21) | Rủi ro |
| --- | --- | --- |
| `newFixedThreadPool(n)` | `core = max = n`, `LinkedBlockingQueue` không giới hạn | Queue phình vô hạn khi quá tải |
| `newCachedThreadPool()` | `core = 0`, `max = Integer.MAX_VALUE`, `SynchronousQueue`, keep-alive 60 s | Số thread không giới hạn khi tải tăng vọt |
| `newSingleThreadExecutor()` | Một thread, queue không giới hạn | Như fixed; hợp cho việc cần tuần tự |
| `newScheduledThreadPool(n)` | `ScheduledThreadPoolExecutor`, queue không giới hạn | Task chạy lâu làm trễ các task sau |
| `newWorkStealingPool()` | Một `ForkJoinPool` mới | Không hợp với I/O chặn |
| `newVirtualThreadPerTaskExecutor()` (JDK 21) | Mỗi task một virtual thread, không pool | Phải tự giới hạn concurrency (`Semaphore`) |

Trong production, tự tạo `ThreadPoolExecutor` (hay `ThreadPoolTaskExecutor` của Spring) để thấy và chọn **cả bốn** tham số: số thread, queue, `ThreadFactory` đặt tên thread, rejection policy.

### Rejection policy

| Policy | Khi saturation |
| --- | --- |
| `AbortPolicy` (mặc định) | Ném `RejectedExecutionException` cho bên nộp |
| `CallerRunsPolicy` | Chạy task **trên thread của bên nộp**: bên nộp bận nên tự chậm lại, là một dạng backpressure |
| `DiscardPolicy` | Bỏ task mới, không báo gì |
| `DiscardOldestPolicy` | Bỏ task cũ nhất trong queue rồi nộp lại task mới |

Chạy lại ví dụ trên với `CallerRunsPolicy`: task 7 in `runs on caller thread: main`, và `completed=6` vì task chạy trên thread của bên nộp không được pool đếm.

### Vòng đời và shutdown

- `shutdown()`: không nhận task mới (task mới bị reject), các task đã nhận vẫn chạy hết, kể cả task trong queue.
- `shutdownNow()`: interrupt mọi worker, bỏ các task chưa chạy và **trả về** danh sách của chúng. Task không kiểm tra interrupt thì vẫn chạy tiếp.
- `awaitTermination(timeout)`: chờ tới khi pool TERMINATED hoặc hết giờ.
- `close()` (JDK 19+, `ExecutorService` là `AutoCloseable`): gọi `shutdown()` rồi chờ tất cả xong; dùng được trong try-with-resources.
- Worker mặc định là thread **non-daemon**: quên shutdown thì JVM không tự thoát sau khi `main` kết thúc.

### `Future` và `FutureTask`

`submit(callable)` bọc task thành một `FutureTask` rồi gọi `execute`. `FutureTask` giữ một `volatile int state` với các chuyển trạng thái (comment trong mã nguồn JDK 21):

```text
NEW -> COMPLETING -> NORMAL         chạy xong, có kết quả
NEW -> COMPLETING -> EXCEPTIONAL    task ném exception, giữ lại exception
NEW -> CANCELLED                    cancel(false)
NEW -> INTERRUPTING -> INTERRUPTED  cancel(true): interrupt thread đang chạy task
```

`get()` khi state còn `NEW`/`COMPLETING` thì đưa thread vào danh sách chờ và park (WAITING); task xong thì unpark tất cả. Vì `FutureTask` **bắt** mọi exception để lưu vào state, task nộp bằng `submit` mà ném exception thì **không in gì**: lỗi chỉ lộ ra khi ai đó gọi `get()`. Chạy thử:

```text
Exception in thread "pool-1-thread-1" java.lang.IllegalStateException: from execute
    at SwallowedException.lambda$main$0(SwallowedException.java:6)
    ...
submit: nothing printed so far, isDone=true
submit: get() -> java.lang.IllegalStateException: from submit
```

### `CompletableFuture`: ai chạy callback?

`CompletableFuture` không gắn với một thread: nó được hoàn thành bởi bất kỳ ai gọi `complete`. Các bước phụ thuộc chạy ở đâu tùy cách gắn:

- `thenApply(fn)` (không `Async`): nếu stage **chưa xong** khi gắn, `fn` chạy trên thread **hoàn thành** stage; nếu **đã xong**, `fn` chạy ngay trên thread **gọi** `thenApply`.
- `thenApplyAsync(fn)` không truyền executor: chạy trên executor mặc định, là `ForkJoinPool.commonPool()` (nếu parallelism của common pool nhỏ hơn 2 thì mỗi task một thread mới). Common pool có parallelism bằng số core trừ 1.
- `thenApplyAsync(fn, executor)`: chạy trên executor bạn chọn. Trong code backend, **luôn** truyền executor cho bước có I/O.

Chạy thật trên máy 32 core:

```text
commonPool parallelism=31 availableProcessors=32
1. thenApply (stage pending)   on io
2. thenApply (stage complete)  on main
3. thenApplyAsync             on ForkJoinPool.commonPool-worker-1
4. fallback after TimeoutException
5. join -> CompletionException cause java.lang.IllegalStateException: boom
5. get  -> ExecutionException cause java.lang.IllegalStateException: boom
```

- Dòng 4: `orTimeout(200, MILLISECONDS)` (JDK 9) hoàn thành future bằng `TimeoutException`, `exceptionally` đổi thành giá trị dự phòng. Task gốc **vẫn chạy tiếp** trên thread `io`: timeout chỉ hoàn thành future, không dừng công việc.
- `cancel(true)` của `CompletableFuture` **không interrupt** thread nào; Javadoc ghi tham số `mayInterruptIfRunning` "has no effect in this implementation".
- `join()` bọc lỗi trong `CompletionException` (unchecked), `get()` bọc trong `ExecutionException` (checked).
- Kết hợp nhiều stage, xử lý lỗi và timeout có bài riêng "CompletableFuture".

### `ForkJoinPool` và work stealing

Mỗi worker của `ForkJoinPool` có một deque: task con do worker tự `fork()` được đẩy vào deque của nó; worker rảnh **đánh cắp** task từ deque của worker khác. Thiết kế này tối ưu cho task **tính toán**, chia nhỏ đệ quy, không chặn. `commonPool()` được dùng chung bởi parallel stream và mọi `CompletableFuture.*Async` không truyền executor; một task chặn I/O trong đó chiếm một trong số ít worker của **cả JVM**.

## Khi nào dùng, khi nào không {#when}

| Loại việc | Cấu hình hợp | Không nên |
| --- | --- | --- |
| Tính toán thuần (CPU-bound) | Pool cố định cỡ số core (hoặc `ForkJoinPool` cho chia để trị) | Thêm thread: chỉ thêm context switch |
| I/O chặn (gọi database, HTTP), JDK < 21 | `ThreadPoolExecutor` với số thread tính theo thời gian chờ, queue bounded | Common pool, cached pool không giới hạn |
| I/O chặn, JDK 21+ | Virtual thread mỗi task, giới hạn tài nguyên bằng `Semaphore` hay connection pool | Pool hóa virtual thread |
| Xử lý request có SLA | Queue bounded + reject sớm (HTTP 429/503) | Queue dài: request chờ quá timeout của client thì việc làm ra là bỏ đi |
| Gọi nhiều downstream | Mỗi downstream một pool riêng (bulkhead) | Một pool chung: một downstream chậm kéo chậm tất cả |
| Pipeline bất đồng bộ nhiều bước | `CompletableFuture` với executor tường minh, có timeout | `Future.get()` lồng nhau trong pool |
| Việc định kỳ | `ScheduledThreadPoolExecutor` hoặc scheduler của framework, kèm lock phân tán nếu nhiều instance | `Timer` (một thread, một exception giết cả timer) |

## Đánh đổi và giới hạn {#tradeoffs}

**Kích thước pool.** _Java Concurrency in Practice_ §8.2 cho công thức: `N_threads = N_cpu × U_cpu × (1 + W/C)`, với `U_cpu` là mức dùng CPU mong muốn (0..1), `W/C` là tỷ lệ thời gian chờ trên thời gian tính. Ví dụ 8 core, muốn dùng hết CPU, mỗi request tính 10 ms và chờ database 90 ms: `8 × 1 × (1 + 90/10) = 80` thread. Kiểm tra lại bằng **Little's law** `L = λ × W` (số việc đồng thời = tốc độ đến × thời gian mỗi việc): cần phục vụ 200 request/giây, mỗi request 100 ms thì cần 20 việc chạy cùng lúc. Lấy số nhỏ hơn trong hai cách tính, rồi chỉnh theo số đo thật; và số thread không được vượt số connection mà database hay downstream cho phép.

**Queue dài là latency ẩn.** Queue 1 000 task, 4 thread, mỗi task 50 ms: task cuối chờ `1000 / 4 × 50 ms = 12.5 s` trước khi chạy. Nếu client timeout sau 3 s, phần lớn việc trong queue là việc thừa. Queue nên đủ để hấp thụ một đợt tăng ngắn, không hơn.

**Rejection là thiết kế, không phải lỗi.** `AbortPolicy` đẩy quyết định về bên gọi (trả 503, nack message). `CallerRunsPolicy` tạo backpressure nhưng làm thread nộp việc bận: nếu đó là thread của Kafka consumer, consumer ngừng `poll()` trong lúc chạy task, và vượt `max.poll.interval.ms` thì bị đá khỏi consumer group. Không bao giờ để event loop (Netty) chạy task theo kiểu caller-runs.

**Bất đồng bộ có giá.** Stack trace của `CompletableFuture` không cho thấy ai đã nộp task; `ThreadLocal` (MDC chứa traceId, `SecurityContext`, transaction của Spring) **không** tự đi theo task sang thread của pool. Phải truyền context tường minh hoặc bọc task (`TaskDecorator` của Spring).

**Mỗi platform thread** có một stack riêng (`-Xss`) và một OS thread; vài trăm thread chờ I/O là bình thường, vài chục nghìn thì không. Đây là chỗ virtual thread thay đổi bài toán.

## Lỗi thường gặp {#pitfalls}

**Queue không giới hạn.** Triệu chứng: heap tăng dần dưới tải cao rồi `OutOfMemoryError`, hoặc latency tăng hàng chục giây trong khi CPU không bận; `maximumPoolSize` cấu hình 50 nhưng chỉ thấy `core` thread. Nguyên nhân: `newFixedThreadPool` hay `LinkedBlockingQueue()` không giới hạn; pool không bao giờ vượt core. Cách sửa: queue bounded + rejection policy rõ ràng + metric về độ dài queue và số task bị reject.

**Cached pool khi tải tăng vọt.** Triệu chứng: `OutOfMemoryError: unable to create native thread`, máy treo vì context switch. Nguyên nhân: `newCachedThreadPool` có `max = Integer.MAX_VALUE`, mỗi task đến khi không có thread rảnh là một thread mới. Cách sửa: `max` hữu hạn; với I/O trên JDK 21, virtual thread kèm `Semaphore`.

**Task chờ task trong cùng pool (thread starvation deadlock).** Triệu chứng: pool đứng yên, mọi worker `WAITING` ở `FutureTask.get`, queue có task nhưng không chạy. Nguyên nhân: task cha chiếm worker rồi chờ task con nằm trong queue của chính pool đó. Cách sửa: tách pool, hoặc kết hợp bằng `CompletableFuture` mà không chặn. Xem ví dụ thực tế.

**Chặn trong common pool.** Triệu chứng: mọi `CompletableFuture` và parallel stream trong JVM cùng chậm khi một downstream chậm. Nguyên nhân: `supplyAsync(() -> httpCall())` không truyền executor, hoặc parallel stream gọi I/O; common pool chỉ có `số core − 1` worker. Cách sửa: luôn truyền executor riêng cho việc có I/O.

**Exception biến mất.** Triệu chứng: job "chạy" nhưng không làm gì, log không có lỗi. Nguyên nhân: `submit()` lưu exception vào `Future` mà không ai gọi `get()`. Cách sửa: dùng `execute()` khi không cần kết quả, hoặc luôn xử lý `Future`, hoặc override `afterExecute` để log (Javadoc của `ThreadPoolExecutor` có ví dụ lấy exception ra khỏi `Future`).

**Không shutdown, hoặc shutdown sai.** Triệu chứng: ứng dụng không thoát; deploy lại trong cùng JVM làm số thread tăng mãi; task bị cắt giữa chừng khi tắt. Nguyên nhân: tạo pool trong code mà không gắn vào vòng đời ứng dụng. Cách sửa: khai báo pool là bean (Spring gọi `shutdown` khi đóng context), shutdown theo hai pha `shutdown` → `awaitTermination` → `shutdownNow`, và task phải phản ứng với interrupt.

**`get()` không timeout.** Triệu chứng: thread của request treo vô hạn khi downstream treo. Nguyên nhân: `future.get()` chờ mãi. Cách sửa: `get(timeout, unit)` hoặc `orTimeout`, và hủy hay bỏ qua kết quả muộn.

**Context mất hoặc rò rỉ qua thread của pool.** Triệu chứng: log của task không có traceId; tệ hơn, task thấy `SecurityContext` hay tenant của **request trước**. Nguyên nhân: `ThreadLocal` không được truyền sang, hoặc được set mà không xóa trên một thread sống lâu. Cách sửa: `TaskDecorator` sao chép context lúc nộp và xóa trong `finally` sau khi chạy.

## Câu hỏi phỏng vấn {#interview}

### 1. `ThreadPoolExecutor` xử lý một task mới thế nào?

**Ý chính:** dưới core thì tạo thread mới; đủ core thì `offer` vào queue; queue đầy thì tạo thread tới `max`; tới `max` thì gọi rejection policy. Queue không giới hạn làm `max` vô nghĩa. Sau khi vào queue còn kiểm tra lại: pool vừa shutdown thì gỡ task và reject; không còn worker nào thì tạo một worker.

**Hỏi nối tiếp:** Muốn pool tăng thread **trước** khi xếp hàng thì làm sao? (`SynchronousQueue` với `max` hữu hạn; hoặc một queue có `offer` trả `false` khi pool còn dưới `max`, như `TaskQueue` của Tomcat.) `prestartAllCoreThreads()` dùng để làm gì?

### 2. Bạn chọn kích thước pool thế nào?

**Ý chính:** CPU-bound: cỡ số core. Có chờ I/O: `N_cpu × U_cpu × (1 + W/C)` (_JCIP_ §8.2), đối chiếu với Little's law và giới hạn của tài nguyên phía sau (connection pool, rate limit của đối tác). Sau đó đo: CPU, độ dài queue, thời gian chờ trong queue, p99.

**Hỏi nối tiếp:** Pool gọi API đối tác giới hạn 50 request đồng thời thì sao? (Pool hay `Semaphore` không vượt 50, nếu không đối tác trả 429 và retry làm tệ hơn.) Có nên dùng một pool chung cho mọi downstream không? (Không: bulkhead.)

### 3. `execute` và `submit` khác nhau thế nào khi task ném exception?

**Ý chính:** `execute`: exception đi tới `UncaughtExceptionHandler` của worker, worker chết và được thay. `submit`: `FutureTask` bắt exception và lưu lại, chỉ lộ ra khi `get()` (bọc trong `ExecutionException`); không ai gọi `get()` thì lỗi mất.

**Hỏi nối tiếp:** Log mọi lỗi của pool ở một chỗ thế nào? (`afterExecute`, đọc exception từ `Future` nếu task là `Future`; hoặc `ThreadFactory` đặt `UncaughtExceptionHandler`.)

### 4. Thread starvation deadlock là gì? Bạn đã gặp hay phòng nó thế nào?

**Ý chính:** task trong pool chờ (chặn) kết quả của task khác trong **cùng** pool; khi mọi worker là task cha đang chờ, task con nằm mãi trong queue. Không có chu trình lock nên `findDeadlockedThreads()` không thấy. Phòng: không chặn chờ task cùng pool; tách pool theo tầng; dùng `CompletableFuture` kết hợp không chặn.

**Hỏi nối tiếp:** `ForkJoinPool` có bị không? (`join()` trong `ForkJoinTask` có cơ chế bù: worker đang chờ có thể chạy task khác, hoặc pool tạo worker bù; nhưng chặn bằng I/O hay `Future.get()` thông thường thì vẫn kẹt, cần `ManagedBlocker`.)

### 5. Bạn tắt một service có executor và Kafka consumer thế nào cho an toàn?

**Ý chính:** ngừng nhận việc mới trước (dừng consumer, `server.shutdown=graceful` cho HTTP), rồi `shutdown()` pool, `awaitTermination` có hạn, quá hạn thì `shutdownNow()`; task phải phản ứng với interrupt và giữ cờ interrupt. Việc chưa xong vẫn có thể mất khi bị `SIGKILL`, nên xử lý phải idempotent và offset chỉ commit sau khi xử lý xong.

**Hỏi nối tiếp:** `shutdownNow()` trả về gì và bạn làm gì với nó? (Danh sách task chưa chạy: log, hoặc lưu lại để chạy sau.) Task không bao giờ kiểm tra interrupt thì sao?

### 6. `thenApply` chạy trên thread nào? Vì sao nên truyền executor?

**Ý chính:** chưa xong thì chạy trên thread hoàn thành stage, đã xong thì chạy ngay trên thread gọi; bản `Async` không truyền executor thì chạy trên common pool. Truyền executor để việc I/O không chiếm common pool và để kiểm soát số thread, tên thread, context.

**Hỏi nối tiếp:** `orTimeout` có dừng task đang chạy không? (Không, chỉ hoàn thành future.) `cancel(true)` có interrupt không? (Không với `CompletableFuture`.)

### 7. Spring Boot `@Async` mặc định chạy trên pool nào, và có vấn đề gì?

**Ý chính:** Spring Boot tự cấu hình một `ThreadPoolTaskExecutor` với 8 core thread và queue không giới hạn (chỉnh bằng `spring.task.execution.pool.*`), nên dưới tải nặng nó không vượt 8 thread mà để queue phình ra. Cần đặt `queue-capacity` hữu hạn, `max-size`, và quyết định rejection. Bật `spring.threads.virtual.enabled` (Boot 3.2+) thì `@Async` chạy trên virtual thread.

**Hỏi nối tiếp:** `@Async` trong cùng class có chạy bất đồng bộ không? (Không: gọi nội bộ không qua proxy.) Exception của method `@Async` trả `void` đi đâu? (`AsyncUncaughtExceptionHandler`.)

## Tự kiểm tra {#self-check}

```quiz
q: Pool có `core = 2`, `max = 10`, `LinkedBlockingQueue()` không giới hạn. Nộp 500 task chặn lâu. Có bao nhiêu thread?
- 10
- 2 *
- 500
why: Bước 2 của `execute` (`offer` vào queue) luôn thành công với queue không giới hạn, nên pool không bao giờ tới bước tạo thread vượt core.
q: Task nộp bằng `submit()` ném `IllegalStateException`, không ai gọi `get()`. Điều gì xảy ra?
- Stack trace in ra stderr
- Worker thread chết và pool tạo thread mới
- Exception được lưu trong `Future` và không lộ ra đâu cả *
why: `FutureTask` bắt mọi exception để lưu vào state `EXCEPTIONAL`; chỉ `get()` mới ném lại nó (bọc trong `ExecutionException`).
q: Fixed pool 4 thread. Mỗi request nộp một task cha, task cha nộp 2 task con vào cùng pool rồi `get()` cả hai. Khi nào hệ thống kẹt hẳn?
- Khi có ít nhất 4 task cha cùng chạy *
- Khi có hơn 8 task con
- Không bao giờ, vì task con sẽ được chạy
why: 4 task cha chiếm cả 4 worker và cùng chờ; task con nằm trong queue mà không còn worker nào để chạy chúng. Chạy thử: 3 request xong trong 314 ms, 4 request kẹt.
q: `CompletableFuture.supplyAsync(() -> callPartnerApi())` không truyền executor. Vấn đề là gì?
- Không có vấn đề, `supplyAsync` tự tạo thread mới cho mỗi task
- Lời gọi I/O chiếm worker của `ForkJoinPool.commonPool()`, pool dùng chung của cả JVM *
- Nó chạy đồng bộ trên thread gọi
why: Executor mặc định là common pool (parallelism bằng số core trừ 1). Việc chặn trong đó làm chậm mọi parallel stream và mọi bước `Async` khác.
q: Rejection policy nào làm bên nộp việc tự chậm lại?
- `AbortPolicy`
- `DiscardOldestPolicy`
- `CallerRunsPolicy` *
why: Task bị từ chối chạy trên chính thread nộp việc, nên thread đó không nộp thêm được cho tới khi chạy xong: một dạng backpressure.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Tình huống.** Service xuất PDF hóa đơn có một pool `renderPool` 4 thread. Mỗi lần render, task tải thông tin khách hàng và tỷ giá **song song** bằng cách nộp hai task con vào cùng pool rồi chờ cả hai. Môi trường test ổn. Ngày chốt sổ cuối tháng, hàng loạt request xuất PDF đến cùng lúc, service ngừng trả lời; CPU gần 0, không có exception nào.

**Tái hiện.** Hai lời gọi "I/O" mỗi lời gọi 50 ms:

```java
static String loadCustomer(int id) { sleep(50); return "customer-" + id; }
static String loadFxRate(int id)   { sleep(50); return "fx-" + id; }

ThreadPoolExecutor renderPool = (ThreadPoolExecutor) Executors.newFixedThreadPool(4);

results.add(renderPool.submit(() -> {
    // parent blocks a renderPool thread waiting for children queued on the SAME pool
    Future<String> c = renderPool.submit(() -> loadCustomer(id));
    Future<String> fx = renderPool.submit(() -> loadFxRate(id));
    return render(c.get(), fx.get());
}));
```

Thread chính chờ mỗi kết quả tối đa 3 giây, kẹt thì in thống kê của pool và stack của một worker:

```text
same, 3 requests: all done in 314 ms
same, 4 requests: STUCK after 3 s, done=0 active=4 queued=8 completedTasks=0
  pool-1-thread-1 WAITING at java.base@17.0.12/java.util.concurrent.FutureTask.get(FutureTask.java:190) <- app//StarvationDeadlock.lambda$main$2(StarvationDeadlock.java:24)
same, 20 requests: STUCK after 3 s, done=0 active=4 queued=24 completedTasks=0
```

**Phân tích.**

- 3 request: 3 worker là task cha đang chờ, chỉ còn **một** worker chạy lần lượt 6 task con: `6 × 50 ms ≈ 300 ms` (đo được 314 ms). Hệ thống đã chậm hơn 6 lần so với thiết kế, nhưng chưa kẹt: dấu hiệu sớm bị bỏ qua.
- 4 request: cả 4 worker là task cha `WAITING` trong `FutureTask.get`; 8 task con trong queue không bao giờ có worker. `active=4 queued=8 completedTasks=0` và đứng yên mãi.
- Không có lock nào bị giữ theo chu trình, nên `findDeadlockedThreads()` và dòng "Found one Java-level deadlock" của `jstack` **không** báo gì. Chẩn đoán dựa vào thread dump: mọi thread của một pool cùng chờ `Future.get` của task thuộc chính pool đó.

**Cách sửa 1: tách pool theo tầng (bulkhead).** Task con chạy trên `ioPool` 16 thread riêng; task cha chờ trên `renderPool` không còn chặn việc của chính nó:

```java
Future<String> c = ioPool.submit(() -> loadCustomer(id));
Future<String> fx = ioPool.submit(() -> loadFxRate(id));
return render(c.get(), fx.get());
```

**Cách sửa 2: kết hợp mà không chặn.** Không thread nào phải ngồi chờ: `thenCombine` chạy `render` khi cả hai kết quả có:

```java
results.add(
    CompletableFuture.supplyAsync(() -> loadCustomer(id), ioPool)
        .thenCombine(CompletableFuture.supplyAsync(() -> loadFxRate(id), ioPool),
                     StarvationDeadlock::render));
```

**Kết quả** (20 request đồng thời, JDK 17):

```text
same, 20 requests: STUCK after 3 s, done=0 active=4 queued=24 completedTasks=0
split, 20 requests: all done in 329 ms
async, 20 requests: all done in 194 ms
```

- `split`: mỗi task cha giờ tốn khoảng 50 ms (hai task con chạy song song), 20 task cha trên 4 worker là 5 lượt, khoảng 250 ms cộng overhead.
- `async`: 40 lời gọi trên 16 thread `io` là 3 lượt 50 ms, khoảng 150 ms cộng overhead; `renderPool` không còn cần.
- Trong một service thật, thêm vào đó: timeout cho mỗi lời gọi (`orTimeout`), metric `active` và độ dài queue của từng pool, cảnh báo khi `active == max` kéo dài.

## Bài tập {#exercises}

**Bài 1: đoán trước khi chạy.** Pool `core = 3`, `max = 5`, `ArrayBlockingQueue(4)`, `AbortPolicy`. Nộp liên tiếp 10 task chặn lâu. Ghi ra giấy `poolSize` và `queue.size()` sau mỗi lần nộp, task nào bị reject, rồi viết chương trình kiểm tra.

**Làm đúng là:** bảng của bạn khớp chương trình: task 1–3 tạo thread, 4–7 vào queue, 8–9 tạo thread thứ 4 và 5, task 10 bị `RejectedExecutionException`; bạn giải thích được vì sao task 8 chạy trước task 4.

**Bài 2: tắt pool đúng cách.** Viết lại method shutdown hai pha theo mẫu trong Javadoc của `ExecutorService`.

```parsons
title: Two-phase shutdown
---
static void shutdownAndAwait(ExecutorService pool, long timeoutSeconds) {
    pool.shutdown();                                            // @key
    try {
        if (!pool.awaitTermination(timeoutSeconds, TimeUnit.SECONDS)) { // @key
            pool.shutdownNow();                                 // @key
            if (!pool.awaitTermination(timeoutSeconds, TimeUnit.SECONDS))
                System.err.println("pool did not terminate");
        }
    } catch (InterruptedException e) {
        pool.shutdownNow();
        Thread.currentThread().interrupt();                     // @key
    }
}
```

**Làm đúng là:** chạy với 10 task ngủ 100 ms và một task lặp tới khi bị interrupt, timeout 1 giây: pool kết thúc khoảng 1 giây sau (bản tham khảo in `long task saw interrupt` rồi `terminated=true after 1007 ms`); bạn giải thích được vì sao phải gọi lại `interrupt()` trong `catch`.

**Bài 3: không để exception biến mất.** Viết một subclass của `ThreadPoolExecutor` override `afterExecute(Runnable r, Throwable t)`: nếu `t == null` và `r` là một `Future` đã xong, lấy exception bằng `get()` (bắt `ExecutionException`, `CancellationException`, giữ cờ interrupt) rồi log.

**Làm đúng là:** task nộp bằng `submit()` mà ném exception được log đúng một lần, kèm tên thread; task chạy bình thường không bị chậm hay bị log.

**Bài 4: tính kích thước pool.** Máy 8 core. Mỗi lần gửi hóa đơn sang hệ thống thuế tốn 120 ms, trong đó 5 ms là CPU. Cần đạt 400 hóa đơn/giây; bên thuế cho tối đa 60 kết nối đồng thời. Tính số thread theo Little's law và theo công thức của _JCIP_, rồi chọn cấu hình (thread, queue, rejection).

**Làm đúng là:** Little's law cho `400 × 0.12 = 48` việc đồng thời; công thức cho `8 × (1 + 115/5) = 192` nếu muốn dùng hết CPU, nhưng không cần vì 48 thread đã đạt mục tiêu; chọn khoảng 48–60 thread (không vượt 60 kết nối), queue nhỏ có giới hạn theo SLA, và giải thích rejection policy bạn chọn.

**Bài 5: đo thread starvation deadlock.** Chạy lại ví dụ thực tế với pool 8 thread, 7 và 8 request. Thêm một `ScheduledExecutorService` in mỗi giây `getActiveCount()`, `getQueue().size()`, `getCompletedTaskCount()` của `renderPool`.

**Làm đúng là:** bạn thấy 7 request vẫn xong (chậm), 8 request kẹt với `active=8` và queue không giảm; bạn viết được một luật cảnh báo dựa trên các số này (ví dụ `active == max` và `completed` không đổi trong 30 giây).

## Tài liệu tham khảo {#references}

- [Javadoc `ThreadPoolExecutor` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html): core và maximum pool size, keep-alive, queuing, rejected tasks, hook `afterExecute`.
- [Javadoc `ExecutorService` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ExecutorService.html): vòng đời, `close()`, mẫu shutdown hai pha.
- [Javadoc `Executors` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executors.html): cấu hình của từng factory.
- [Javadoc `CompletableFuture` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html): executor mặc định của các method `Async`, `orTimeout`, `cancel`.
- [Javadoc `ForkJoinPool` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ForkJoinPool.html): work stealing, common pool, `ManagedBlocker`.
- [Package `java.util.concurrent` (Java SE 21), mục "Memory Consistency Properties"](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html#MemoryVisibility)
- Brian Goetz và cộng sự, _Java Concurrency in Practice_: chương 6 "Task Execution", chương 7 "Cancellation and Shutdown", chương 8 "Applying Thread Pools" (§8.1.1 thread starvation deadlock, §8.2 sizing thread pools, §8.3 cấu hình `ThreadPoolExecutor` và saturation policy).
- Mã nguồn JDK 21 của `ThreadPoolExecutor.java` và `FutureTask.java` (thư mục `java.base/java/util/concurrent` trong `lib/src.zip` của JDK): comment ba bước của `execute()` và các chuyển trạng thái của `FutureTask`.
