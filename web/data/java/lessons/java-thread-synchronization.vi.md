# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Một backend Java chạy nhiều thread cùng lúc: mỗi request một thread của Tomcat, các thread của Kafka consumer, thread của scheduler. Các thread này **chia sẻ heap**: cùng một object `Invoice`, cùng một cache, cùng một counter. Khi hai thread cùng đọc và ghi một biến mà không phối hợp, kết quả phụ thuộc vào thứ tự xen kẽ (interleaving) của các lệnh, và thứ tự đó thay đổi mỗi lần chạy. Bài này định nghĩa vấn đề cho chính xác, rồi đi vào hai công cụ phối hợp cơ bản của Java: `synchronized` (monitor) và `java.util.concurrent.locks.Lock`.

**Thuật ngữ dùng suốt bài.**

- **Thread**: một luồng thực thi, có **stack** và program counter riêng, dùng chung heap với mọi thread khác của JVM. Trong bài này "thread" là **platform thread**: mỗi `java.lang.Thread` bọc một thread của hệ điều hành (OS thread). Virtual thread có bài riêng.
- **Shared mutable state**: biến nằm trên heap (field của object, phần tử array) mà nhiều thread truy cập và ít nhất một thread ghi. Biến local và tham số nằm trên stack của từng thread, không bị chia sẻ.
- **Race condition**: tính đúng của chương trình phụ thuộc vào thứ tự xen kẽ của các thread. Hai dạng hay gặp: **read-modify-write** (`count++`, `balance -= x`) và **check-then-act** (`if (!map.containsKey(k)) map.put(k, v)`).
- **Data race**: định nghĩa hình thức trong JLS §17.4.5: hai truy cập **conflicting** (cùng một biến, ít nhất một là ghi) mà không được sắp thứ tự bởi quan hệ **happens-before**. Data race và race condition khác nhau: code có thể hết data race mà vẫn có race condition ở mức nghiệp vụ (đọc và ghi đều trong lock, nhưng ở hai lần lock khác nhau).
- **Critical section**: đoạn code truy cập shared mutable state, phải chạy như **một khối không chia cắt** (atomic) đối với các thread khác.
- **Mutual exclusion**: tại mỗi thời điểm, nhiều nhất một thread ở trong critical section.
- **Monitor**: JLS §17.1: "Each object in Java is associated with a monitor, which a thread can lock or unlock. Only one thread at a time may hold a lock on a monitor." Monitor là **reentrant**: "A thread t may lock a particular monitor multiple times; each unlock reverses the effect of one lock operation."
- **Liveness**: chương trình cuối cùng vẫn tiến lên. Ba cách hỏng: **deadlock** (các thread chờ nhau vĩnh viễn), **livelock** (các thread vẫn chạy nhưng liên tục nhường nhau, không ai xong), **starvation** (một thread không bao giờ được chạy hay được lock).

**Vì sao `count++` không an toàn.** Câu lệnh này là ba bước: đọc `count` vào register, cộng 1, ghi lại. Hai thread xen kẽ như sau thì mất một lần tăng (lost update):

```text
thời điểm   thread A                 thread B                 count trên heap
t1          đọc count = 5                                     5
t2                                   đọc count = 5            5
t3          ghi 5 + 1 = 6                                     6
t4                                   ghi 5 + 1 = 6            6   (mất 1 lần tăng)
```

Chạy thật: 4 thread, mỗi thread tăng 1 000 000 lần một field `long`, không đồng bộ, rồi cùng việc đó trong `synchronized` và trong `ReentrantLock` (JDK 17, máy 32 core, 5 lần chạy):

```java
run(() -> { for (int i = 0; i < PER_THREAD; i++) plain++; });
run(() -> { for (int i = 0; i < PER_THREAD; i++) synchronized (LOCK) { guarded++; } });
run(() -> {
    for (int i = 0; i < PER_THREAD; i++) {
        RLOCK.lock();
        try { locked++; } finally { RLOCK.unlock(); }
    }
});
```

```text
lần   expected    plain      synchronized   ReentrantLock
1     4000000     2407403    4000000        4000000
2     4000000     2071068    4000000        4000000
3     4000000     2690985    4000000        4000000
4     4000000     2803146    4000000        4000000
5     4000000     2750819    4000000        4000000
```

Cột `plain` là **nondeterministic**: mỗi lần một số khác, đều mất khoảng 30–50% lần tăng trong các lần chạy này. Hai cột có lock luôn đúng.

Đồng bộ hóa giải quyết **ba** vấn đề, không phải một: **atomicity** (critical section không bị chen ngang), **visibility** (ghi của thread này được thread kia thấy), **ordering** (thứ tự các lệnh mà thread khác quan sát được). Bài này tập trung vào atomicity và liveness; visibility và ordering được định nghĩa chặt ở bài Java Memory Model.

## Cơ chế hoạt động {#mechanism}

### Vòng đời của một thread

`Thread.getState()` trả một trong sáu giá trị của `Thread.State`. Chương trình dưới đặt mỗi thread vào một trạng thái rồi in ra (đã chạy, kết quả đúng như cột phải):

```text
trạng thái      vào trạng thái này khi                                       kết quả in ra
NEW             đã tạo, chưa gọi start()                                     new      -> NEW
RUNNABLE        đang chạy hoặc sẵn sàng chạy (kể cả đang chờ I/O native)      spinning -> RUNNABLE
BLOCKED         chờ vào một monitor (synchronized) đang bị thread khác giữ    monitor  -> BLOCKED
WAITING         Object.wait(), Thread.join(), LockSupport.park() không hạn   wait     -> WAITING
TIMED_WAITING   sleep(ms), wait(ms), join(ms), parkNanos                     sleep    -> TIMED_WAITING
TERMINATED      run() đã kết thúc                                            finished -> TERMINATED
```

Hai điểm hay bị hỏi khi đọc thread dump:

- Thread chờ `ReentrantLock.lock()` ở trạng thái **WAITING** (`parking`), không phải BLOCKED: `java.util.concurrent` lock dùng `LockSupport.park`, còn BLOCKED chỉ dành cho monitor. Chạy thử: thread chờ `ReentrantLock` in `WAITING`, thread chờ `synchronized` in `BLOCKED`.
- Thread đang đọc socket (chờ database trả lời) vẫn là **RUNNABLE** ở mức Java. Thread dump có 200 thread RUNNABLE chưa chắc là CPU đang bận.

**Context switch.** Khi số thread sẵn sàng chạy nhiều hơn số core, scheduler của hệ điều hành cắt lượt: lưu register của thread đang chạy, nạp của thread khác. Mỗi lần tốn cỡ micro giây, cộng với cache CPU bị nguội vì thread mới dùng dữ liệu khác. Một thread bị BLOCKED hay WAITING bị đưa khỏi CPU, nên lock bị tranh chấp nhiều thì chi phí chính là context switch, không phải lệnh lock.

### `synchronized`: monitor ở mức bytecode

JLS §17.1 định nghĩa hai dạng. **Câu lệnh** `synchronized (expr) { ... }` lock monitor của object `expr`, chạy thân, rồi unlock "either normally or abruptly", tức cả khi thân ném exception. **Method** `synchronized` lock monitor của `this` (method instance) hoặc của object `Class` (method static).

Biên dịch đoạn sau rồi xem bằng `javap -c -v`:

```java
void addBlock(long x) {
    synchronized (lock) {
        total += x;
    }
}

synchronized void addMethod(long x) {
    total += x;
}
```

```text
void addBlock(long);
   4: dup
   5: astore_3                 // giữ tham chiếu tới object đã lock
   6: monitorenter
   7..14:                     // total += x
  17: aload_3
  18: monitorexit              // đường ra bình thường
  19: goto 29
  22: astore 4                 // handler cho mọi exception
  24: aload_3
  25: monitorexit              // đường ra khi có exception
  26: aload 4
  28: athrow
Exception table:
   from  to  target  type
      7  19      22  any
     22  26      22  any

synchronized void addMethod(long);
  flags: (0x0020) ACC_SYNCHRONIZED
```

- Khối `synchronized` thành cặp `monitorenter` / `monitorexit`, compiler sinh thêm một handler `any` để `monitorexit` chạy cả khi có exception. Đây là lý do `synchronized` không bao giờ "quên unlock".
- Method `synchronized` không có lệnh nào trong thân: chỉ có cờ `ACC_SYNCHRONIZED`, JVM tự lock khi gọi và unlock khi method kết thúc.
- `monitorenter` (JVMS §6.5): nếu entry count của monitor bằng 0, thread vào và đặt count = 1; nếu thread đã sở hữu monitor, count tăng thêm 1 (reentrant); nếu thread khác đang giữ, thread này BLOCKED tới khi count về 0.

### Monitor bên trong HotSpot

Phần này là chi tiết cài đặt của HotSpot, không phải đặc tả: JVM khác có thể làm khác.

```text
ObjectMonitor của một object (sau khi inflate)

  entry set                owner                 wait set
  thread BLOCKED   --->    đúng 1 thread  --->    thread WAITING
  chờ vào monitor          đang giữ lock   wait()  đã nhả lock

  wait set --notify()/notifyAll()--> quay lại entry set, phải giành lại lock
```

- Mỗi object có một **header**; một phần của nó (mark word) dùng cho lock. Khi chưa có tranh chấp, HotSpot lock bằng một lệnh **CAS** lên header (lightweight hay thin lock), không cần hệ điều hành.
- Khi có thread thứ hai phải chờ, hoặc có thread gọi `wait()`, lock được **inflate** thành một `ObjectMonitor`: có owner, entry set (các thread BLOCKED) và wait set. Thread chờ bị park ở mức hệ điều hành, tức context switch.
- **Biased locking** (lock "thiên vị" một thread để khỏi cả CAS) bị tắt mặc định từ JDK 15 bởi JEP 374. Câu trả lời phỏng vấn còn nhắc biased locking như hành vi mặc định là đã cũ.
- Về memory: JLS §17.4.5: "An unlock on a monitor happens-before every subsequent lock on that monitor." Mọi thứ thread A ghi trước khi rời `synchronized (m)` được thread B thấy sau khi vào `synchronized (m)`. Lock **cùng một** monitor mới có bảo đảm này.

### `wait`, `notify` và wait set

JLS §17.2: mỗi object ngoài monitor còn có một **wait set**. `obj.wait()` chỉ gọi được khi đang giữ monitor của `obj` (không thì `IllegalMonitorStateException`). Nó **nhả monitor**, đưa thread vào wait set; khi được `notify` / `notifyAll`, thread phải **giành lại monitor** rồi mới chạy tiếp. JLS cho phép **spurious wake-up** (thức dậy không có ai notify), và giữa lúc được notify và lúc giành lại monitor, thread khác có thể đã đổi state. Vì vậy điều kiện luôn kiểm tra trong vòng `while`:

```java
synchronized (lock) {
    while (!condition) lock.wait();   // never "if"
    // condition holds here, while holding the lock
}
```

`notify()` đánh thức **một** thread bất kỳ trong wait set; nếu các thread trong wait set chờ những điều kiện khác nhau (buffer đầy và buffer rỗng), `notify()` có thể đánh thức nhầm thread và tín hiệu bị mất. `notifyAll()` an toàn hơn; `Condition` (dưới đây) cho mỗi điều kiện một wait set riêng.

### `Lock` và `ReentrantLock`

`java.util.concurrent.locks.Lock` là lock dạng thư viện, có những thứ `synchronized` không có:

| Method | Ý nghĩa |
| --- | --- |
| `lock()` | Chờ tới khi có lock; **không** phản ứng với interrupt |
| `lockInterruptibly()` | Chờ, nhưng ném `InterruptedException` nếu bị interrupt |
| `tryLock()` | Thử một lần, trả `false` ngay nếu không được |
| `tryLock(time, unit)` | Chờ tối đa một khoảng thời gian |
| `unlock()` | Nhả lock; **phải** gọi trong `finally` |
| `newCondition()` | Tạo một wait set riêng gắn với lock này |

`ReentrantLock` cài đặt trên **`AbstractQueuedSynchronizer`** (AQS):

```text
ReentrantLock
  └─ Sync extends AbstractQueuedSynchronizer
        state: int            0 = tự do, n = số lần owner đã lock (reentrant)
        exclusiveOwnerThread  thread đang giữ
        hàng đợi FIFO         các thread chờ, mỗi thread bị LockSupport.park()

lock():   CAS state 0 → 1 thành công     → giữ lock, không park
          owner là chính mình             → state + 1
          ngược lại                       → vào hàng đợi, park (WAITING)
unlock(): state − 1; về 0 thì xóa owner và unpark thread đầu hàng
```

- **Non-fair** (mặc định): thread mới tới có thể CAS giành lock trước các thread đang xếp hàng (barging). Throughput cao hơn vì thread vừa được unpark thường chưa kịp chạy.
- **Fair** (`new ReentrantLock(true)`): thread mới tới phải xếp sau hàng đợi. Javadoc ghi rõ chương trình dùng fair lock với nhiều thread "may display lower overall throughput (i.e., are slower; often much slower)", và `tryLock()` không có tham số **không** tôn trọng fairness.
- **`Condition`**: `await()` / `signal()` / `signalAll()` tương ứng `wait` / `notify` / `notifyAll`, nhưng một lock có thể có nhiều condition (`notFull`, `notEmpty`), nên `signal()` đánh thức đúng loại thread cần đánh thức. `await()` cũng phải gọi trong vòng `while`.

### `ReadWriteLock` và `StampedLock`

- **`ReentrantReadWriteLock`**: nhiều thread đọc cùng lúc hoặc một thread ghi. Hạ cấp (giữ write lock, lấy read lock, nhả write lock) được phép; **nâng cấp read lên write thì không**: thread giữ read lock rồi gọi `writeLock().lock()` sẽ chờ chính nó mãi mãi.
- **`StampedLock`** (JDK 8): thêm **optimistic read**: `tryOptimisticRead()` trả một stamp mà không lock gì, đọc các field, rồi `validate(stamp)`; nếu có thread ghi chen vào thì đọc lại dưới read lock. Không reentrant, không có `Condition`.
- Chỉ đáng dùng khi phần đọc **dài** và đọc nhiều hơn ghi rất nhiều; với critical section ngắn, chi phí quản lý read lock thường lớn hơn lợi ích. Bài "Lock ngoài synchronized" đi sâu vào AQS và hai lock này.

### So sánh `synchronized` và `ReentrantLock`

| Tiêu chí | `synchronized` | `ReentrantLock` |
| --- | --- | --- |
| Reentrant | Có | Có |
| Tự unlock khi có exception | Có (compiler sinh handler) | Không: phải `finally` |
| Chờ có thời hạn, thử lock | Không | `tryLock()`, `tryLock(time)` |
| Bị interrupt khi đang chờ | Không | `lockInterruptibly()` |
| Fairness | Không bảo đảm | Chọn được |
| Số wait set | Một (của object) | Nhiều `Condition` |
| Trạng thái khi chờ | BLOCKED | WAITING (parking) |
| Phát hiện deadlock bằng `ThreadMXBean.findDeadlockedThreads()` | Có | Có |
| Virtual thread chặn bên trong (JDK 21–23) | **Pin** carrier | Không pin |

JEP 491 nhắc lại khuyến nghị của _Java Concurrency in Practice_ §13.4: dùng `synchronized` khi đủ, vì gọn và khó dùng sai hơn; dùng `ReentrantLock` khi cần một tính năng ở bảng trên.

## Khi nào dùng, khi nào không {#when}

Đầu tiên hỏi: **có cần chia sẻ state không?** Cách an toàn nhất là không chia sẻ (biến local, object riêng cho mỗi request) hoặc chia sẻ object **immutable** (`record` với field `final`, `List.copyOf`). Chỉ khi buộc phải chia sẻ state thay đổi được mới chọn công cụ:

| Nhu cầu | Chọn | Không chọn, vì |
| --- | --- | --- |
| Bảo vệ vài field trong bộ nhớ, critical section ngắn | `synchronized` | `ReentrantLock` thêm `finally` mà không thêm gì |
| Chờ có timeout, thử lock, hủy được khi shutdown | `ReentrantLock.tryLock(time)` / `lockInterruptibly()` | `synchronized` chờ vô hạn, không interrupt được |
| Nhiều điều kiện chờ trên cùng state | `Lock` + nhiều `Condition` | `wait`/`notify` chỉ có một wait set |
| Một counter, một tham chiếu | `AtomicLong`, `LongAdder`, `AtomicReference` | Lock cho một biến là thừa |
| Map dùng chung | `ConcurrentHashMap` và các method atomic của nó | `synchronized` bọc `HashMap` khóa cả map |
| Producer / consumer | `BlockingQueue` | Tự viết `wait`/`notify` dễ sai |
| Đọc rất nhiều, ghi hiếm | Snapshot immutable + `volatile` / `AtomicReference` (copy-on-write) | `ReadWriteLock` chỉ hơn khi phần đọc dài |
| Bất biến trải qua **nhiều instance** (3 pod cùng chạy) | Lock ở database (`SELECT ... FOR UPDATE`, optimistic locking bằng cột `version`), ShedLock cho scheduler | Mọi lock của JVM chỉ có hiệu lực **trong một process** |

Dòng cuối là chỗ người có kinh nghiệm hay bị hỏi xoáy: scheduler "không được chạy hai lần" hay hai người cùng sửa một hóa đơn là bài toán **phân tán**. `synchronized` trong một Spring bean singleton chỉ chặn được hai thread của **cùng một** JVM; pod thứ hai có monitor riêng của nó.

## Đánh đổi và giới hạn {#tradeoffs}

- **Chi phí khi không tranh chấp** nhỏ: một CAS (cỡ chục nano giây). **Khi tranh chấp**, thread chờ bị park và unpark qua hệ điều hành: mỗi lần một context switch (cỡ micro giây), cộng cache bị nguội. Lock có tranh chấp cao biến code song song thành tuần tự.
- **Amdahl's law**: nếu một phần `s` của công việc phải chạy tuần tự (trong lock), tốc độ tăng tối đa với `N` core là `1 / (s + (1 − s) / N)`. Với `s = 10%`, 32 core chỉ cho tối đa khoảng 7.8 lần, và không bao giờ quá 10 lần dù thêm bao nhiêu core.
- **Granularity**: một lock cho cả object (coarse-grained) thì đơn giản nhưng tranh chấp nhiều; mỗi phần một lock (fine-grained, lock striping như `ConcurrentHashMap`) thì song song hơn nhưng phải giữ **thứ tự lock** để tránh deadlock.
- **Phòng deadlock có giá**: trong ví dụ thực tế của bài, 2 triệu lần chuyển credit giữa hai hóa đơn mất 49–65 ms khi lock theo thứ tự `id`, và 163 ms khi dùng `tryLock` có timeout và backoff ngẫu nhiên: cách `tryLock` chậm hơn khoảng 2.5–3 lần trong lần đo này, đổi lại không cần một thứ tự toàn cục.
- **Fair lock** chậm hơn nhiều dưới tải (Javadoc: "often much slower"); chỉ dùng khi starvation là vấn đề thật.
- **Giữ lock trong lúc I/O** (gọi HTTP, query database, ghi file): mọi thread khác phải chờ đúng bằng latency của I/O đó. Với virtual thread trên JDK 21–23, chặn bên trong `synchronized` còn **pin** carrier thread (JEP 444); JDK 24 bỏ hạn chế này (JEP 491).
- **Platform thread đắt**: mỗi thread có một stack riêng (kích thước đặt bằng `-Xss`) và một OS thread; vài nghìn thread là giới hạn thực tế của nhiều máy. Đây là lý do có thread pool, và sau này virtual thread.

## Lỗi thường gặp {#pitfalls}

**Deadlock do lock ngược thứ tự.** Triệu chứng: vài request treo vĩnh viễn, CPU thấp, thread dump có `Found one Java-level deadlock`. Nguyên nhân: thread 1 giữ A chờ B, thread 2 giữ B chờ A (thứ tự lock phụ thuộc tham số). Cách sửa: một thứ tự lock toàn cục (theo `id`), hoặc `tryLock` có timeout rồi lùi lại. Xem ví dụ thực tế.

**Lock không được nhả.** Triệu chứng: sau một exception, mọi thread vào đoạn code đó đứng ở `WAITING (parking)` mãi. Nguyên nhân: `lock.lock(); doWork(); lock.unlock();` mà `doWork()` ném exception. Cách sửa: luôn viết `lock.lock(); try { ... } finally { lock.unlock(); }`, và `lock()` đặt **trước** `try` (nếu `lock()` thất bại thì không được `unlock()`).

**Lock nhầm monitor.** Triệu chứng: đã có `synchronized` mà vẫn mất cập nhật. Nguyên nhân: method instance `synchronized` (lock `this`) nhưng bảo vệ field `static`; hai instance lock hai monitor khác nhau. Chạy thử với hai instance, mỗi instance 1 000 000 lần tăng: kết quả 1 677 511, 1 539 375 và 1 833 828 thay vì 2 000 000. Cách sửa: lock cùng một object cho cùng một state (`static final Object LOCK`, hoặc `synchronized static`, hoặc `AtomicLong`).

**Lock trên object có thể bị đổi hoặc bị chia sẻ ngầm.** Triệu chứng: lock "lúc được lúc không". Nguyên nhân: `synchronized (this.config)` rồi gán lại `config` (mỗi thread lock một object khác nhau); hoặc lock trên `Integer`, `Boolean`, string literal: các giá trị này được cache và intern, nên một thư viện khác có thể lock đúng object đó. Cách sửa: lock trên một `private final Object lock = new Object()`.

**Gọi code lạ hoặc I/O khi đang giữ lock.** Triệu chứng: p99 latency tăng vọt, đôi khi deadlock khó tái hiện. Nguyên nhân: gọi listener, callback, HTTP client hay repository bên trong `synchronized`; code đó có thể chậm, hoặc tự lấy một lock khác theo thứ tự ngược. Cách sửa: chép dữ liệu cần thiết ra trong lock, gọi ra ngoài **sau khi** nhả lock (open call, _Java Concurrency in Practice_ §10.1.4).

**`wait()` trong `if`, hoặc `notify()` thay vì `notifyAll()`.** Triệu chứng: consumer thỉnh thoảng lấy từ queue rỗng, hoặc producer và consumer cùng chờ mãi. Nguyên nhân: spurious wake-up, hoặc `notify()` đánh thức nhầm loại thread. Cách sửa: `while (!condition) wait();`; dùng `Condition` riêng cho mỗi điều kiện, hoặc dùng luôn `BlockingQueue`.

**Nuốt `InterruptedException`.** Triệu chứng: shutdown của ứng dụng treo, `shutdownNow()` không dừng được task. Nguyên nhân: `catch (InterruptedException e) {}` xóa cờ interrupt. Cách sửa: ném tiếp, hoặc `Thread.currentThread().interrupt()` rồi thoát.

**Dùng lock của JVM cho bất biến nhiều instance.** Triệu chứng: job tính lãi chạy hai lần sau khi scale lên 2 pod, dù method có `synchronized`. Nguyên nhân: mỗi pod có heap và monitor riêng. Cách sửa: lock ở tầng chia sẻ chung (row lock, advisory lock, ShedLock), và làm job **idempotent**.

## Câu hỏi phỏng vấn {#interview}

### 1. `synchronized` hoạt động thế nào?

**Ý chính:** mỗi object có một monitor (JLS §17.1), reentrant theo entry count. Khối `synchronized` biên dịch thành `monitorenter` / `monitorexit` kèm handler `any` để luôn unlock; method có cờ `ACC_SYNCHRONIZED`. Ngoài mutual exclusion còn có visibility: unlock happens-before lần lock sau trên **cùng** monitor. HotSpot: lightweight lock bằng CAS khi không tranh chấp, inflate thành `ObjectMonitor` (entry set, wait set) khi tranh chấp hay `wait()`.

**Hỏi nối tiếp:** Biased locking giờ ra sao? (Tắt mặc định từ JDK 15, JEP 374.) Method `static synchronized` và method instance `synchronized` của cùng class có loại trừ nhau không? (Không: một lock object `Class`, một lock `this`.)

### 2. Khi nào chọn `ReentrantLock` thay `synchronized`?

**Ý chính:** khi cần `tryLock` có timeout, `lockInterruptibly`, nhiều `Condition`, hay fairness. Còn lại `synchronized` gọn và không quên unlock được. Thread chờ `ReentrantLock` hiện WAITING (parking) trong thread dump, không phải BLOCKED. Với virtual thread trên JDK 21–23, `ReentrantLock` không pin carrier; từ JDK 24 (JEP 491) `synchronized` cũng không pin nữa.

**Hỏi nối tiếp:** Fair lock đắt ở đâu? (Mỗi lần nhả lock phải chuyển cho thread đầu hàng, thread đó cần được unpark và lên CPU; không còn barging.) `tryLock()` có tôn trọng fairness không? (Không, theo Javadoc.)

### 3. Bốn điều kiện của deadlock, và bạn phòng, phát hiện nó thế nào trên production?

**Ý chính:** bốn điều kiện Coffman: mutual exclusion, hold and wait, no preemption, circular wait; phá một điều kiện là hết deadlock. Thực tế phá **circular wait** bằng thứ tự lock toàn cục, hoặc phá **no preemption** bằng `tryLock` có timeout. Phát hiện: `jstack <pid>` / `jcmd <pid> Thread.print` in `Found one Java-level deadlock`; trong code: `ThreadMXBean.findDeadlockedThreads()` gắn vào health check.

**Hỏi nối tiếp:** JVM có tự phá deadlock không? (Không: JLS §17.1 "neither prevents nor requires detection of deadlock conditions".) Deadlock ở database khác gì? (Database phát hiện và hủy một transaction; ứng dụng phải retry.)

### 4. Vì sao `wait()` phải nằm trong `synchronized` và trong vòng `while`?

**Ý chính:** `wait` nhả monitor và đưa thread vào wait set của object, nên phải đang giữ monitor đó (không thì `IllegalMonitorStateException`); kiểm tra điều kiện và chờ phải nằm trong cùng một critical section để không lỡ `notify`. `while` vì spurious wake-up và vì thread khác có thể đổi state giữa lúc notify và lúc giành lại monitor.

**Hỏi nối tiếp:** `notify` hay `notifyAll`? (`notifyAll` trừ khi mọi thread chờ cùng một điều kiện và mỗi lần chỉ một thread đi tiếp được.) `Condition` hơn gì? (Mỗi điều kiện một wait set.)

### 5. Thread dump có 150 thread BLOCKED ở cùng một dòng. Bạn đọc thế nào?

**Ý chính:** tất cả chờ một monitor; tìm thread đang **giữ** monitor đó (dòng `- locked <0x...>`) và xem nó đang làm gì: thường là I/O hay một call chậm trong `synchronized`. Sửa bằng cách đưa I/O ra ngoài lock, thu nhỏ critical section, hoặc tách lock. Lấy 3 dump cách nhau vài giây để phân biệt "kẹt" với "chậm".

**Hỏi nối tiếp:** Nếu là `WAITING (parking)` trên `ReentrantLock` thì tìm owner ở đâu? (Phần "Locked ownable synchronizers" của thread dump, có khi in bằng `jstack -l`.)

### 6. Scheduler phải chạy đúng một lần trên 3 instance. `synchronized` có đủ không?

**Ý chính:** không, lock của JVM chỉ có hiệu lực trong một process. Cần lock ở chỗ chung: row lock hay advisory lock của database, ShedLock (`lockAtMostFor` để lock tự hết hạn khi instance chết), hoặc leader election. Và job phải idempotent, vì lock có thời hạn có thể hết giữa chừng.

**Hỏi nối tiếp:** Job chạy lâu hơn `lockAtMostFor` thì sao? (Instance khác có thể chạy song song; cần fencing token hay ràng buộc unique ở database.) Optimistic locking (`@Version`) khác pessimistic thế nào khi hai người cùng sửa một hóa đơn?

### 7. `ReadWriteLock` có luôn nhanh hơn một lock thường khi đọc nhiều không?

**Ý chính:** không. Read lock vẫn phải cập nhật state dùng chung (một CAS mỗi lần lock và unlock), nên với critical section ngắn nó có thể chậm hơn. Có rủi ro nâng cấp read lên write (tự deadlock). Phương án thường tốt hơn cho dữ liệu đọc nhiều: snapshot immutable thay bằng một lần ghi `volatile` (copy-on-write), hoặc `StampedLock` optimistic read.

**Hỏi nối tiếp:** Optimistic read của `StampedLock` đọc được giá trị "rách" thì sao? (Phải `validate(stamp)` trước khi **dùng** giá trị; đọc vào biến local, validate, rồi mới tính toán.)

## Tự kiểm tra {#self-check}

```quiz
q: Thread chờ `ReentrantLock.lock()` hiện trạng thái nào trong thread dump?
- BLOCKED
- WAITING (parking) *
- RUNNABLE
why: `java.util.concurrent` lock park thread bằng `LockSupport.park`, nên thread ở WAITING. BLOCKED chỉ dành cho thread chờ vào một monitor (`synchronized`).
q: Một method instance `synchronized` tăng một field `static`. Hai thread gọi trên hai instance khác nhau. Điều gì xảy ra?
- An toàn, vì method đã `synchronized`
- Vẫn mất cập nhật, vì hai thread lock hai monitor khác nhau *
- Deadlock
why: Method instance lock `this`. Hai instance là hai monitor, nên hai thread vào critical section cùng lúc; chạy thử mất 8–23% số lần tăng.
q: Vì sao điều kiện trước `wait()` phải kiểm tra bằng `while`?
- Vì `wait()` không nhả monitor
- Vì có spurious wake-up và state có thể đổi trước khi thread giành lại monitor *
- Vì `if` chậm hơn `while`
why: JLS §17.2 cho phép thức dậy không có `notify`; và sau khi được notify, thread khác có thể vào monitor trước và làm điều kiện sai lại.
q: Cách nào phá được điều kiện circular wait của deadlock?
- Dùng fair lock
- Lock theo một thứ tự toàn cục, ví dụ theo `id` tăng dần *
- Tăng số thread
why: Nếu mọi thread lấy các lock theo cùng một thứ tự, không thể có chu trình "A chờ B, B chờ A". Fair lock không đổi thứ tự lấy lock.
q: Đoạn `lock.lock(); try { work(); } finally { lock.unlock(); }` đặt `lock()` trước `try` vì sao?
- Vì `lock()` nhanh hơn khi ở ngoài `try`
- Để nếu `lock()` thất bại thì `finally` không gọi `unlock()` trên lock chưa giữ *
- Vì Java không cho gọi `lock()` trong `try`
why: Nếu `lock()` nằm trong `try` và ném exception, `finally` gọi `unlock()` khi không giữ lock: `IllegalMonitorStateException` che mất lỗi gốc.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Tình huống.** Dịch vụ hóa đơn cho phép chuyển credit giữa hai hóa đơn (credit note của hóa đơn này bù cho hóa đơn kia). Mỗi `Invoice` được dùng làm lock của chính nó. Hai request đồng thời: một chuyển từ `INV-1` sang `INV-2`, một chuyển ngược lại. Thỉnh thoảng hai request này treo vĩnh viễn và giữ luôn thread của Tomcat.

**Tái hiện.** Hai thread, mỗi thread chuyển 1 đơn vị 1 000 000 lần, ngược chiều nhau:

```java
static final class Invoice {
    final long id;
    long credit;                                   // guarded by this
    final ReentrantLock lock = new ReentrantLock();
    Invoice(long id, long credit) { this.id = id; this.credit = credit; }
}

// Bug: lock order depends on argument order
static void transferNaive(Invoice from, Invoice to, long amount) {
    synchronized (from) {
        synchronized (to) {
            from.credit -= amount;
            to.credit += amount;
        }
    }
}
```

Thread chính chờ hai thread kết thúc (tối đa 5 giây mỗi thread, nên tổng cộng khoảng 10 giây) rồi hỏi `ThreadMXBean.findDeadlockedThreads()`. Cả ba lần chạy đều kẹt, credit đứng yên giữa chừng (`INV-1` còn 999 530, 999 780 và 999 437 thay vì chạy hết). Một lần chạy:

```text
DEADLOCK after 10016 ms
  req-A-to-B BLOCKED on CreditTransfer$Invoice@70177ecd owned by req-B-to-A
  req-B-to-A BLOCKED on CreditTransfer$Invoice@378fd1ac owned by req-A-to-B
  credit: INV-1=999530 INV-2=1000470
```

Trên production không có đoạn code tự kiểm tra như vậy; công cụ là thread dump. `jstack <pid>` lúc chương trình đang kẹt in:

```text
Found one Java-level deadlock:
=============================
"req-A-to-B":
  waiting to lock monitor 0x000001aae02dd150 (object 0x00000004516244f8, a CreditTransfer$Invoice),
  which is held by "req-B-to-A"

"req-B-to-A":
  waiting to lock monitor 0x000001aae02dc270 (object 0x00000004516240d0, a CreditTransfer$Invoice),
  which is held by "req-A-to-B"

Java stack information for the threads listed above:
"req-A-to-B":
    at CreditTransfer.transferNaive(CreditTransfer.java:21)
    - waiting to lock <0x00000004516244f8> (a CreditTransfer$Invoice)
    - locked <0x00000004516240d0> (a CreditTransfer$Invoice)
```

**Phân tích.** Đủ bốn điều kiện Coffman: monitor là độc quyền; mỗi thread giữ một lock trong khi chờ lock thứ hai; không ai bị tước lock; và có **chu trình** `A-to-B` chờ `B-to-A` chờ `A-to-B`. Chu trình xuất hiện vì thứ tự lock là thứ tự **tham số**, mà hai request truyền tham số ngược nhau. Bug chỉ hiện khi hai request rơi vào đúng khoảng giữa hai lần lock của nhau, nên test đơn luồng và phần lớn lần chạy thử không thấy.

**Cách sửa 1: thứ tự lock toàn cục.** Luôn lock hóa đơn có `id` nhỏ trước, bất kể chiều chuyển:

```java
static void transferOrdered(Invoice from, Invoice to, long amount) {
    Invoice first = from.id < to.id ? from : to;
    Invoice second = first == from ? to : from;
    synchronized (first) {
        synchronized (second) {
            from.credit -= amount;
            to.credit += amount;
        }
    }
}
```

**Cách sửa 2: `tryLock` có timeout và backoff.** Khi không thể có thứ tự toàn cục (ví dụ lock do hai module khác nhau lấy), phá điều kiện "no preemption": không lấy được lock thứ hai thì nhả lock thứ nhất, chờ một khoảng ngẫu nhiên rồi thử lại. Khoảng chờ ngẫu nhiên để hai thread không lặp lại đúng nhịp của nhau mãi (livelock).

```java
static void transferTryLock(Invoice from, Invoice to, long amount) throws InterruptedException {
    while (true) {
        if (from.lock.tryLock(10, TimeUnit.MILLISECONDS)) {
            try {
                if (to.lock.tryLock(10, TimeUnit.MILLISECONDS)) {
                    try {
                        from.credit -= amount;
                        to.credit += amount;
                        return;
                    } finally { to.lock.unlock(); }
                }
            } finally { from.lock.unlock(); }
        }
        Thread.sleep(ThreadLocalRandom.current().nextInt(1, 5));   // random backoff against livelock
    }
}
```

**Kết quả** (cùng tải: 2 × 1 000 000 lần chuyển ngược chiều, JDK 17):

```text
cách       số lần chạy   kết quả
naive      3             deadlock cả 3 lần
ordered    2             xong trong 65 ms và 49 ms, tổng credit = 2000000
tryLock    1             xong trong 163 ms, tổng credit = 2000000
```

Hai bản sửa giữ tổng credit đúng 2 000 000: không mất cập nhật, không deadlock.

**Ngoài một JVM.** Trên hệ thống thật, credit nằm trong database, và hai pod cùng xử lý request. Lock của JVM không còn tác dụng; quy tắc thì vẫn vậy: khi một transaction cần lock nhiều row (`SELECT ... FOR UPDATE`), lock chúng theo thứ tự `id` (`ORDER BY id`). Database tự phát hiện deadlock và hủy một transaction, nên ứng dụng còn phải retry transaction bị hủy.

## Bài tập {#exercises}

**Bài 1: sửa lock nhầm monitor.** Viết lại class dưới đây theo hai cách: `static final Object LOCK`, và `AtomicLong`. Chạy với hai instance, hai thread, mỗi thread 1 000 000 lần.

```java
public class WrongMonitor {
    static long issued;                                  // static: shared by all instances
    synchronized void next() { issued++; }               // locks 'this', not the class
}
```

**Làm đúng là:** cả hai cách đều in đúng 2 000 000 qua nhiều lần chạy; bạn giải thích được vì sao bản gốc sai bằng câu "hai instance là hai monitor".

**Bài 2: bounded buffer bằng `Condition`.** Viết lại `put` và `take` của một buffer có sức chứa cố định, dùng một `ReentrantLock` và hai `Condition`. Sau khi sắp xếp được, tự chạy với 3 producer và 1 consumer, mỗi producer đưa vào 1..100 000.

```parsons
title: Bounded buffer with two conditions
---
public void put(T item) throws InterruptedException {
    lock.lock();                                        // @key
    try {
        while (items.size() == capacity) notFull.await(); // @key
        items.addLast(item);
        notEmpty.signal();                              // @key
    } finally {
        lock.unlock();                                  // @key
    }
}
```

**Làm đúng là:** tổng consumer nhận được bằng `3 × 100000 × 100001 / 2 = 15000150000` (bản tham khảo in đúng số này); `await` nằm trong `while`; `unlock` trong `finally`; `take` dùng `notEmpty.await()` và `notFull.signal()`.

**Bài 3: benchmark `synchronized` và `ReentrantLock` bằng JMH.** Viết benchmark tăng một counter dưới hai loại lock, chạy với `@Threads(1)` và `@Threads(8)`.

**Làm đúng là:** dùng JMH (không đo bằng `System.nanoTime()` trong `main`), có warm-up, kết quả ghi kèm phiên bản JDK và số core; bạn giải thích được vì sao khoảng cách giữa hai lock ở 1 thread khác ở 8 thread, và không kết luận "cái này luôn nhanh hơn".

**Bài 4: watchdog phát hiện deadlock.** Viết một `HealthIndicator` của Spring Boot Actuator (hoặc một scheduled task) gọi `ThreadMXBean.findDeadlockedThreads()` mỗi 30 giây và log tên thread, lock đang chờ, owner của lock.

**Làm đúng là:** chạy lại `transferNaive` trong ứng dụng thì health chuyển sang `DOWN` và log có đủ ba thông tin trên; không có deadlock thì không tốn gì đáng kể (một lần gọi mỗi 30 giây).

**Bài 5: tìm lỗi.** Đoạn sau có ba lỗi về đồng bộ. Tìm và sửa.

```java
public class RateCache {
    private Map<String, BigDecimal> rates = new HashMap<>();

    public BigDecimal rate(String pair) {
        synchronized (rates) {
            BigDecimal r = rates.get(pair);
            if (r == null) {
                r = fxClient.fetch(pair);         // HTTP call, ~200 ms
                rates.put(pair, r);
            }
            return r;
        }
    }

    public void reload(Map<String, BigDecimal> fresh) {
        rates = new HashMap<>(fresh);
    }
}
```

**Làm đúng là:** chỉ ra (1) lock trên field bị gán lại trong `reload`, nên sau reload hai thread có thể lock hai object khác nhau; (2) gọi HTTP khi giữ lock, mọi cặp tiền tệ phải chờ nhau; (3) `reload` ghi `rates` không đồng bộ, thread khác có thể không thấy map mới. Bản sửa hợp lý: `ConcurrentHashMap` với giá trị là future (xem bài ConcurrentHashMap), hoặc một snapshot immutable trong field `volatile`.

## Tài liệu tham khảo {#references}

- [JLS (Java SE 21), chương 17 "Threads and Locks"](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html): §17.1 Synchronization (monitor, reentrant, không bắt buộc phát hiện deadlock), §17.2 Wait Sets and Notification, §17.4.5 Happens-before Order.
- [JVMS (Java SE 21), chương 6 "The Java Virtual Machine Instruction Set"](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-6.html): lệnh `monitorenter` và `monitorexit`.
- Brian Goetz và cộng sự, _Java Concurrency in Practice_: chương 2 "Thread Safety", chương 10 "Avoiding Liveness Hazards" (§10.1.2 dynamic lock order deadlock, đúng ví dụ chuyển tiền; §10.1.4 open calls), chương 13 "Explicit Locks" (§13.4 chọn giữa `synchronized` và `ReentrantLock`), chương 14 "Building Custom Synchronizers" (condition queue, `wait` trong vòng lặp).
- [Javadoc `Thread` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html): `Thread.State` và ý nghĩa từng trạng thái.
- [Javadoc `ReentrantLock` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html): fairness, `tryLock`, idiom `lock` / `try` / `finally`.
- [Javadoc `Condition` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/Condition.html): ví dụ `BoundedBuffer` với `notFull` và `notEmpty`, spurious wake-up.
- [Javadoc `ThreadMXBean` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/management/ThreadMXBean.html): `findDeadlockedThreads()`.
- [Java Concurrency Utilities (package `java.util.concurrent`, Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html)
- [Synchronization (Java Tutorials)](https://docs.oracle.com/javase/tutorial/essential/concurrency/sync.html)
- [JEP 374: Deprecate and Disable Biased Locking](https://openjdk.org/jeps/374)
- [JEP 491: Synchronize Virtual Threads without Pinning](https://openjdk.org/jeps/491): mục "Choosing between synchronized and java.util.concurrent.locks".
