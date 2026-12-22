# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Thread A ghi `x = 1`. Thread B đọc `x` sau đó "theo đồng hồ". B có chắc thấy 1 không? Không có câu trả lời nếu không có một **memory model**. JIT compiler giữ biến trong register, dời lệnh đọc ra khỏi vòng lặp, đổi thứ tự hai lệnh ghi độc lập; CPU ghi qua store buffer, thực thi lệnh không theo thứ tự (out-of-order). Mỗi tối ưu đều đúng **trong một thread**, nhưng thread khác có thể quan sát thấy kết quả "không thể xảy ra" nếu chỉ đọc code.

**Java Memory Model** (JMM) là chương 17.4 của JLS (viết lại bởi JSR 133, có hiệu lực từ Java 5). JLS nói rõ nó **không** mô tả cách chạy: "These semantics do not prescribe how a multithreaded program should be executed. Rather, they describe the behaviors that multithreaded programs are allowed to exhibit." Với mỗi lần đọc một biến, JMM trả lời: lần đọc đó **được phép** thấy những lần ghi nào.

JMM xử lý ba vấn đề:

- **Atomicity**: thao tác nào không bị chia cắt. Đọc và ghi một biến `int` hay tham chiếu là atomic; `count++` thì không; `long`/`double` không `volatile` thậm chí có thể bị chia làm hai nửa 32 bit (§17.7).
- **Visibility**: khi nào ghi của thread này **chắc chắn** được thread khác thấy.
- **Ordering**: thread khác thấy các thao tác của một thread theo thứ tự nào.

**Thuật ngữ dùng suốt bài** (theo JLS §17.4).

- **Shared variable** (§17.4.1): "All instance fields, static fields, and array elements are stored in heap memory." Biến local, tham số method và tham số của `catch` "are never shared between threads and are unaffected by the memory model".
- **Conflicting** (§17.4.1): hai truy cập vào cùng một biến, ít nhất một là ghi.
- **Program order** (§17.4.3): thứ tự các thao tác của một thread theo ngữ nghĩa tuần tự của code của thread đó.
- **Synchronization action** (§17.4.2): đọc `volatile`, ghi `volatile`, lock, unlock, thao tác đầu và cuối (tổng hợp) của một thread, thao tác start một thread hay phát hiện một thread đã kết thúc.
- **Synchronization order** (§17.4.4): một **thứ tự toàn phần** trên mọi synchronization action của một lần chạy, nhất quán với program order của từng thread.
- **Synchronizes-with** và **happens-before** (`hb(x, y)`): định nghĩa ở mục sau. Nguồn của một cạnh synchronizes-with gọi là **release**, đích gọi là **acquire**.
- **Data race** (§17.4.5): "When a program contains two conflicting accesses (§17.4.1) that are not ordered by a happens-before relationship, it is said to contain a data race."
- **Sequential consistency** (§17.4.3): mọi thao tác xếp được thành một thứ tự toàn phần nhất quán với program order, và mỗi lần đọc thấy lần ghi gần nhất trước nó trong thứ tự đó. Nói cách khác: kết quả như thể các thread chạy xen kẽ trên một CPU, không có reordering.
- **Correctly synchronized** (§17.4.5): "A program is correctly synchronized if and only if all sequentially consistent executions are free of data races."

**Bảo đảm trung tâm (DRF-SC).** JLS §17.4.5: "If a program is correctly synchronized, then all executions of the program will appear to be sequentially consistent." Vậy người viết ứng dụng chỉ cần một việc: **loại hết data race**, bằng cách sắp mọi cặp truy cập conflicting theo happens-before. Làm được thì không phải nghĩ về reordering nữa. Không làm được thì, như JLS viết, "very strange, confusing and counterintuitive behaviors are possible".

## Cơ chế hoạt động {#mechanism}

### Reordering đến từ đâu

```text
          Thread A trên core 0                 Thread B trên core 1
          ┌────────────────────┐               ┌────────────────────┐
 JIT:     │ register, dời lệnh │               │ register, dời lệnh │
          └─────────┬──────────┘               └─────────┬──────────┘
 CPU:     ┌─────────▼──────────┐               ┌─────────▼──────────┐
          │ store buffer (FIFO)│               │ store buffer (FIFO)│
          └─────────┬──────────┘               └─────────┬──────────┘
          ┌─────────▼──────────┐               ┌─────────▼──────────┐
          │ L1 cache           │◄──coherence──►│ L1 cache           │
          └────────────────────┘               └────────────────────┘
```

- **JIT**: biến không thay đổi trong vòng lặp (theo góc nhìn của một thread) được đọc một lần rồi giữ trong register; hai lệnh ghi độc lập được đổi chỗ; lệnh đọc thừa bị bỏ. JLS §17.3 nêu đúng ví dụ này: với `while (!this.done) Thread.sleep(1000);` và `done` không `volatile`, "The compiler is free to read the field this.done just once, and reuse the cached value in each execution of the loop."
- **CPU**: lệnh ghi vào store buffer trước, tới cache sau; lệnh đọc sau đó của **cùng** core có thể chạy xong trước khi lệnh ghi rời store buffer. Trên x86 (mô hình TSO), đây là reordering duy nhất phần cứng cho phép (store rồi load khác địa chỉ); ARM và POWER cho phép nhiều loại hơn. Cache coherence bảo đảm các core thống nhất về giá trị của **một** ô nhớ, không bảo đảm thứ tự giữa **nhiều** ô nhớ.

**Thí nghiệm: store buffer.** Hai thread, hai biến bắt đầu bằng 0: thread 1 làm `x = 1; r1 = y;`, thread 2 làm `y = 1; r2 = x;`. Theo sequential consistency, ít nhất một lệnh ghi xảy ra trước cả hai lệnh đọc, nên `(r1, r2) = (0, 0)` là không thể. Chạy 5 000 000 lần (mỗi lần một cặp ô trong array, hai thread đồng bộ giữa các lần bằng hai biến `volatile` đếm bước), JDK 17, x86:

```java
// thread 1                              // thread 2
x[i] = 1;     r1[i] = y[i];              y[i] = 1;     r2[i] = x[i];
// volatile version (AtomicIntegerArray)
vx.set(i, 1); r1[i] = vy.get(i);         vy.set(i, 1); r2[i] = vx.get(i);
```

```text
plain   : (r1,r2)=(0,0): 631  (0,1): 2495647  (1,0): 2493939  (1,1): 9783
plain   : (r1,r2)=(0,0): 311  (0,1): 2498193  (1,0): 2497719  (1,1): 3777
plain   : (r1,r2)=(0,0): 332  (0,1): 2497903  (1,0): 2498109  (1,1): 3656
volatile: (r1,r2)=(0,0): 0    (0,1): 2364287  (1,0): 2361358  (1,1): 274355
volatile: (r1,r2)=(0,0): 0    (0,1): 2348204  (1,0): 2342133  (1,1): 309663
volatile: (r1,r2)=(0,0): 0    (0,1): 2322376  (1,0): 2314318  (1,1): 363306
```

Kết quả `(0, 0)` **có xảy ra** với biến thường (311–631 lần trên 5 triệu, số lần thay đổi mỗi lần chạy: nondeterministic) và **không lần nào** với `volatile`. Với biến thường chương trình có data race, nên JMM cho phép kết quả này; với `volatile`, bốn thao tác đều là synchronization action nằm trong một thứ tự toàn phần, nên `(0, 0)` bị cấm.

### Synchronizes-with: sáu quy tắc

JLS §17.4.4 (trích nguyên văn), "subsequent" tính theo synchronization order:

1. "An unlock action on monitor m synchronizes-with all subsequent lock actions on m."
2. "A write to a volatile variable v synchronizes-with all subsequent reads of v by any thread."
3. "An action that starts a thread synchronizes-with the first action in the thread it starts."
4. "The write of the default value (zero, false, or null) to each variable synchronizes-with the first action in every thread."
5. "The final action in a thread T1 synchronizes-with any action in another thread T2 that detects that T1 has terminated." (bằng `T1.isAlive()` hay `T1.join()`)
6. "If thread T1 interrupts thread T2, the interrupt by T1 synchronizes-with any point where any other thread (including T2) determines that T2 has been interrupted."

### Happens-before: bốn quy tắc

JLS §17.4.5:

1. "If x and y are actions of the same thread and x comes before y in program order, then hb(x, y)."
2. "There is a happens-before edge from the end of a constructor of an object to the start of a finalizer (§12.6) for that object."
3. "If an action x synchronizes-with a following action y, then we also have hb(x, y)."
4. "If hb(x, y) and hb(y, z), then hb(x, z)."

Hệ quả JLS liệt kê ngay sau: unlock một monitor happens-before mọi lần lock sau đó trên monitor đó; ghi `volatile` happens-before mọi lần đọc sau đó của field đó; `start()` happens-before mọi thao tác trong thread được start; mọi thao tác của một thread happens-before lúc thread khác `join()` xong thread đó; khởi tạo mặc định happens-before mọi thao tác khác.

```text
Thread A                                   Thread B
(1) invoice.total = 120   ─┐
(2) ready = true  ─────────┼──sw──►  (3) if (ready)          // volatile read sees true
    (volatile write)       │         (4)   use(invoice.total) // must see 120
                           │
hb(1,2): program order     hb(2,3): synchronizes-with     hb(3,4): program order
→ hb(1,4) theo tính bắc cầu: (4) không được thấy giá trị cũ của total
```

Cạnh `(2) → (3)` chỉ tồn tại **khi (3) đọc được đúng giá trị (2) ghi**. B đọc `ready` thấy `false` thì không có cạnh nào, và B không được kết luận gì về `total`.

Hai câu hay bị bỏ sót trong §17.4.5:

- Happens-before **không** có nghĩa là chạy theo thứ tự đó: "the presence of a happens-before relationship between two actions does not necessarily imply that they have to take place in that order in an implementation. If the reordering produces results consistent with a legal execution, it is not illegal."
- Ngược lại, khi có data race: "Writes in one thread that are in a data race with reads in another thread may, for example, appear to occur out of order to those reads."

### Thư viện mở rộng happens-before

Javadoc của `java.util.concurrent` ("Memory Consistency Properties") nối thêm các cạnh, tất cả dựa trên `volatile`, CAS và lock bên trong:

| Thao tác "release" ở thread A | happens-before | Thao tác "acquire" ở thread B |
| --- | --- | --- |
| Đặt object vào một concurrent collection | → | Truy cập hay lấy object đó ra |
| Nộp `Runnable` / `Callable` vào executor | → | Task bắt đầu chạy |
| Công việc của một `Future` | → | `Future.get()` trả về |
| `Lock.unlock`, `Semaphore.release`, `CountDownLatch.countDown` | → | `Lock.lock`, `Semaphore.acquire`, `Condition.await`, `CountDownLatch.await` thành công trên cùng object |

### `volatile` bảo đảm gì, không bảo đảm gì

| Bảo đảm | Không bảo đảm |
| --- | --- |
| Mọi đọc / ghi `volatile` nằm trong một thứ tự toàn phần; đọc luôn thấy lần ghi gần nhất theo thứ tự đó | Read-modify-write atomic: `v++` vẫn là đọc, cộng, ghi riêng rẽ |
| Ghi `volatile` là release: mọi ghi trước nó (kể cả biến thường) được thấy bởi thread đọc thấy giá trị đó | Bất biến trên **nhiều** biến (`min <= max`) |
| Đọc và ghi `volatile long` / `double` là atomic (§17.7) | Phần tử của array `volatile` không volatile; chỉ tham chiếu tới array là volatile |
| JIT không được dời lần đọc ra khỏi vòng lặp | Object được trỏ tới thành thread-safe khi bị sửa **sau** lúc publish |

Cài đặt trên HotSpot / x86 (chi tiết cài đặt, không phải đặc tả): sau mỗi ghi `volatile`, JIT sinh một lệnh có prefix `lock` đóng vai StoreLoad barrier, chặn đúng loại reordering mà thí nghiệm store buffer ở trên bắt được; đọc `volatile` không cần lệnh rào thêm trên x86 nhưng vẫn cấm JIT gộp, dời hay bỏ lần đọc.

Chạy thử `volatile long count` tăng bằng `count++` từ 4 thread, mỗi thread 1 000 000 lần: 3 434 747, 3 434 625 và 3 180 034 (thay vì 4 000 000; nondeterministic). `AtomicLong.incrementAndGet()` và `LongAdder.increment()` trong cùng vòng lặp luôn ra 4 000 000.

### `final` field

JLS §17.5: "An object is considered to be completely initialized when its constructor finishes. A thread that can only see a reference to an object after that object has been completely initialized is guaranteed to see the correctly initialized values for that object's final fields." Bảo đảm này đúng **cả khi tham chiếu được truyền qua data race**: object immutable (mọi field `final`, nội dung cũng không đổi) an toàn để chia sẻ mà không cần đồng bộ. Điều kiện: không để `this` lọt ra ngoài trong lúc constructor đang chạy (đăng ký listener, start thread, gán vào field static bên trong constructor).

### Safe publication

Một object được **publish an toàn** khi tham chiếu và trạng thái của nó cùng được thread khác thấy. Các cách (theo _Java Concurrency in Practice_ §3.5.3), mỗi cách là một nguồn happens-before đã nêu:

- Khởi tạo trong static initializer (JVM khởi tạo class dưới một lock, JLS §12.4.2).
- Lưu tham chiếu vào field `volatile` hoặc `AtomicReference`.
- Lưu vào field `final` của một object được dựng đúng cách.
- Lưu vào field được bảo vệ bởi lock.
- Đặt vào concurrent collection, `BlockingQueue`, hoặc truyền qua executor.

### Access mode của `VarHandle` (JDK 9+)

Giữa "biến thường" và `volatile` có các mức trung gian, dùng qua `VarHandle`. Code ứng dụng hầu như không cần; thư viện như `java.util.concurrent` dùng chúng:

| Mode | Bảo đảm thêm so với mode trước |
| --- | --- |
| Plain (`get` / `set`) | Không gì; như field thường |
| Opaque (`getOpaque` / `setOpaque`) | Truy cập thật sự xảy ra, không bị gộp hay bỏ; thứ tự nhất quán theo từng biến |
| Release / Acquire (`setRelease` / `getAcquire`) | Ghi release và đọc acquire tạo quan hệ thứ tự kiểu happens-before giữa hai thread, nhưng không có thứ tự toàn phần |
| Volatile (`getVolatile` / `setVolatile`) | Thứ tự toàn phần như field `volatile` |

`ConcurrentHashMap` của JDK 21 đọc phần tử table bằng `getReferenceAcquire` và ghi bằng `putReferenceRelease`: đúng mức release / acquire.

## Khi nào dùng, khi nào không {#when}

| Tình huống | Dùng | Không dùng, vì |
| --- | --- | --- |
| Cờ trạng thái một thread ghi, nhiều thread đọc (`running`, `shutdownRequested`) | `volatile boolean` (hoặc interrupt) | Lock: thừa |
| Tham chiếu tới cấu hình được thay nguyên khối (hot reload) | Object immutable + field `volatile` / `AtomicReference` | Sửa từng field của object đang được đọc |
| Counter, sequence | `AtomicLong`, `LongAdder` | `volatile long` với `++` |
| Bất biến trên nhiều biến (`balance` và `version`) | Lock, hoặc gộp thành một object immutable rồi CAS tham chiếu | Nhiều biến `volatile` riêng lẻ |
| Lazy init một singleton | Holder idiom; hoặc double-checked locking với `volatile` | DCL không `volatile` |
| Giao dữ liệu cho worker, nhận kết quả về | `ExecutorService.submit` / `Future.get`, `BlockingQueue`, `CompletableFuture` | Field static dùng chung không đồng bộ |
| Báo một lần "đã xong" | `CountDownLatch`, `CompletableFuture` | Vòng `while (!done) sleep()` |
| Viết thư viện lock-free | `VarHandle` với mode thấp nhất đủ dùng, kiểm bằng jcstress | Đoán mò rồi test trên x86 |

## Đánh đổi và giới hạn {#tradeoffs}

- **Chi phí**: đọc `volatile` trên x86 gần như đọc thường ở mức CPU, cái giá chính là JIT không được giữ giá trị trong register hay dời lệnh. Ghi `volatile` tốn một barrier. Lock không tranh chấp tốn một CAS lúc vào và lúc ra. Một lần đo (JDK 17, chỉ để thấy bậc): vòng lặp tăng biến local và kiểm tra cờ `volatile` chạy khoảng 2.3–2.4·10⁹ vòng trong 500 ms; cùng vòng lặp thêm một `synchronized` rỗng trên một lock không tranh chấp chỉ được 1.2·10⁸ vòng, ít hơn khoảng 19 lần.
- **Test không chứng minh được không có bug**: x86 chỉ cho phép store-load reordering, nên nhiều bug về ordering không bao giờ lộ trên laptop x86 nhưng lộ trên ARM (AWS Graviton, Apple Silicon). Muốn kiểm tra thật thì dùng **jcstress** (OpenJDK), không dùng vòng lặp trong `main`.
- **Lý luận tốn công**: mỗi biến dùng chung cần một câu trả lời "cạnh happens-before nào sắp xếp lần ghi này với lần đọc kia?". Cách giảm công: ít state dùng chung, dữ liệu immutable, dùng `java.util.concurrent` thay vì tự ghép `volatile`.
- **`final` không phải phép màu cho object mutable**: `final List<X> items` chỉ bảo đảm tham chiếu và trạng thái **lúc constructor xong**; ghi vào list sau đó lại cần đồng bộ.
- **Causality** (§17.4.8): JMM còn có các luật cấm giá trị "out of thin air" trong chương trình có data race. Phần này quan trọng với người viết compiler; với người viết ứng dụng, câu trả lời vẫn là "đừng có data race".

## Lỗi thường gặp {#pitfalls}

**Cờ dừng không `volatile`.** Triệu chứng: worker không dừng khi shutdown, pod bị kill sau thời gian chờ. Nguyên nhân: JIT đọc cờ một lần và giữ trong register (JLS §17.3 nêu đúng trường hợp này). Cách sửa: `volatile`, `AtomicBoolean`, hoặc dùng interrupt. Xem ví dụ thực tế.

**Coi `volatile` là atomic.** Triệu chứng: `volatile` counter đếm thiếu. Nguyên nhân: `count++` là ba thao tác; `volatile` chỉ cho visibility và ordering. Chạy thử: mất 14–21% số lần tăng. Cách sửa: `AtomicLong`, `LongAdder`, hoặc lock.

**Double-checked locking không `volatile`.** Triệu chứng: hiếm khi, một thread thấy singleton với field còn giá trị mặc định (`null`, 0). Nguyên nhân: không có happens-before giữa các ghi trong constructor và lần đọc tham chiếu ở nhánh "nhanh" (không lock) của thread khác; tham chiếu có thể được thấy trước nội dung. Cách sửa: `volatile` cho field, hoặc holder idiom.

**`this` lọt ra trong constructor.** Triệu chứng: listener hay thread nhận được object có field `final` chưa được gán. Nguyên nhân: đăng ký `this` với event bus hay start thread **trong** constructor; bảo đảm của §17.5 chỉ có khi object được thấy **sau** khi constructor xong. Cách sửa: factory method: dựng xong rồi mới đăng ký.

**Publish không an toàn.** Triệu chứng: thread khác thấy `config` là `null` mãi, hoặc thấy một map dở dang. Nguyên nhân: gán object vào field thường (không `volatile`, không `final`, không lock) rồi để thread khác đọc. Cách sửa: một trong các cách safe publication ở trên.

**"Sửa" bằng `println`, `sleep` hay một lock khác.** Triệu chứng: thêm dòng log thì bug biến mất. Nguyên nhân: `println` có `synchronized` bên trong, và HotSpot không dời lần đọc qua một lần lấy monitor; đó là chi tiết cài đặt, không phải bảo đảm của JMM (bên ghi không lấy lock đó, nên không có cạnh happens-before). JLS §17.3 nói rõ `sleep` và `yield` "do not have any synchronization semantics". Cách sửa: tạo cạnh happens-before đúng nghĩa.

**Sửa object sau khi publish bằng `volatile`.** Triệu chứng: thread đọc thấy object "mới một nửa". Nguyên nhân: `volatile` chỉ bao các ghi xảy ra **trước** lần ghi tham chiếu; sửa field sau đó là data race mới. Cách sửa: object immutable, mỗi lần đổi tạo object mới rồi ghi tham chiếu (copy-on-write).

## Câu hỏi phỏng vấn {#interview}

### 1. Java Memory Model là gì và vì sao cần nó?

**Ý chính:** một đặc tả (JLS §17.4) nói mỗi lần đọc được phép thấy những lần ghi nào, để compiler và CPU vẫn được tối ưu mà lập trình viên vẫn có bảo đảm. Bảo đảm trung tâm là DRF-SC: chương trình không có data race (correctly synchronized) thì mọi lần chạy trông như sequentially consistent.

**Hỏi nối tiếp:** Vì sao không bắt mọi chương trình phải sequentially consistent? (Cấm mọi reordering của compiler và CPU, mất phần lớn hiệu năng.) "Correctly synchronized" định nghĩa chính xác thế nào? (Mọi lần chạy sequentially consistent đều không có data race.)

### 2. Happens-before là gì, gồm những quy tắc nào?

**Ý chính:** quan hệ thứ tự từng phần: program order trong một thread, cộng các cạnh synchronizes-with (unlock → lock sau đó cùng monitor; ghi `volatile` → đọc sau đó; `start` → thao tác đầu của thread; thao tác cuối → `join` / `isAlive`; interrupt → phát hiện interrupt; giá trị mặc định → mọi thread), lấy bao đóng bắc cầu. Data race là hai truy cập conflicting không có happens-before.

**Hỏi nối tiếp:** `hb(x, y)` có nghĩa là x chạy trước y không? (Không bắt buộc, chỉ là kết quả phải nhất quán với điều đó, §17.4.5.) Thread B đọc `volatile ready` thấy `false` thì có cạnh nào không?

### 3. `volatile` bảo đảm và không bảo đảm gì?

**Ý chính:** visibility và ordering (release / acquire, thứ tự toàn phần giữa các truy cập `volatile`), atomic cho `long` / `double`. Không cho read-modify-write atomic, không bảo vệ bất biến nhiều biến, không làm phần tử array hay object được trỏ tới thành volatile.

**Hỏi nối tiếp:** Muốn phần tử array có ngữ nghĩa `volatile` thì làm sao? (`AtomicIntegerArray`, `AtomicReferenceArray`, hoặc `VarHandle` cho array.) Trên x86, `volatile` write tốn gì? (Một barrier StoreLoad.)

### 4. Double-checked locking hỏng ở đâu nếu thiếu `volatile`? Sửa thế nào?

**Ý chính:** nhánh nhanh đọc tham chiếu không qua lock, nên không có happens-before với các ghi trong constructor; thread có thể thấy tham chiếu khác `null` trước khi thấy nội dung. `volatile` biến lần ghi tham chiếu thành release và lần đọc thành acquire. Holder idiom dùng khóa khởi tạo class của JVM (JLS §12.4.2), đơn giản hơn và lười như nhau.

**Hỏi nối tiếp:** Nếu mọi field của singleton là `final` thì DCL không `volatile` có ổn không? (Nội dung `final` thì thấy đúng nhờ §17.5, nhưng đó là lý luận mong manh; vẫn nên `volatile` hoặc holder.) Vì sao copy field vào biến local trong DCL? (Chỉ một lần đọc `volatile` trên đường nhanh.)

### 5. `final` field đặc biệt ở đâu trong JMM?

**Ý chính:** thread chỉ thấy tham chiếu sau khi constructor xong thì thấy đúng giá trị của các field `final`, kể cả khi tham chiếu đi qua data race. Vì vậy object immutable thread-safe mà không cần đồng bộ. Điều kiện: không để `this` lọt ra trong constructor.

**Hỏi nối tiếp:** `final List` có làm list thread-safe không? (Không; chỉ trạng thái lúc constructor xong.) Record có được bảo đảm này không? (Có: field của record là `private final`.)

### 6. Bạn giải thích thế nào kết quả `r1 == r2 == 0` của thí nghiệm store buffer?

**Ý chính:** mỗi core đặt lệnh ghi vào store buffer rồi đọc ô kia từ cache trước khi ghi của mình tới cache; cả hai đọc được 0. x86 cho phép đúng loại reordering này (store rồi load khác địa chỉ). Về JMM: các truy cập thường có data race nên kết quả được phép; khai báo `volatile` thì cấm.

**Hỏi nối tiếp:** Muốn kiểm tra một cấu trúc lock-free đúng hay không bạn dùng gì? (jcstress, chạy trên cả x86 và ARM.) Vì sao một test pass trên laptop vẫn có thể fail trên Graviton?

### 7. Một worker không dừng dù cờ `running` đã được đặt `false`. Bạn chẩn đoán thế nào?

**Ý chính:** cờ không `volatile` và vòng lặp không có thao tác đồng bộ nào, nên JIT đọc cờ một lần. Dấu hiệu: thread ở RUNNABLE, CPU 100% một core; chạy với `-Xint` (chỉ interpreter) thì dừng được. Sửa: `volatile` hoặc interrupt.

**Hỏi nối tiếp:** Thêm `Thread.sleep(10)` vào vòng lặp có sửa được không? (Có thể chạy được trên một JVM cụ thể, nhưng JLS §17.3 nói rõ không có bảo đảm.) Vì sao interrupt thường tốt hơn một cờ riêng? (Nó cũng đánh thức thread đang `sleep`, `wait`, chờ queue.)

## Tự kiểm tra {#self-check}

```quiz
q: Thread A ghi `data = 42` rồi ghi `volatile ready = true`. Thread B đọc `ready` thấy `true` rồi đọc `data`. B chắc chắn thấy gì?
- 42 *
- 0 hoặc 42
- Không xác định vì `data` không `volatile`
why: hb(ghi data, ghi ready) theo program order; ghi `volatile` synchronizes-with lần đọc thấy giá trị đó; bắc cầu cho hb(ghi data, đọc data).
q: `volatile long count` được 4 thread tăng bằng `count++`. Kết quả?
- Luôn đúng, vì `volatile long` là atomic
- Có thể thiếu, vì `count++` là đọc, cộng, ghi riêng rẽ *
- Luôn đúng trên x86
why: `volatile` cho visibility và làm từng lần đọc hay ghi atomic, không làm cả chuỗi read-modify-write atomic. Chạy thử 4 × 10⁶ lần ra khoảng 3.2–3.4 triệu.
q: Chương trình nào sau đây có data race theo JLS?
- Hai thread cùng đọc một field thường, không ai ghi
- Một thread ghi field thường, thread khác đọc, không có lock hay `volatile` chung *
- Hai thread ghi field trong `synchronized` trên cùng một object
why: Data race là hai truy cập conflicting (ít nhất một là ghi) không được sắp bởi happens-before. Hai lần đọc không conflicting; cùng monitor thì có cạnh unlock → lock.
q: Vòng `while (!stop) { }` với `stop` không `volatile` không dừng, nhưng chạy với `-Xint` thì dừng. Vì sao?
- `-Xint` làm mọi field thành `volatile`
- JIT đọc `stop` một lần rồi giữ trong register; interpreter đọc lại field mỗi vòng *
- `-Xint` tắt store buffer của CPU
why: JIT được phép làm vậy vì không có cạnh happens-before nào buộc đọc lại (JLS §17.3). Interpreter tình cờ đọc lại mỗi lần, đó không phải bảo đảm.
q: Object có mọi field `final`, được truyền sang thread khác qua một field thường (có data race). Thread kia thấy gì?
- Có thể thấy field `final` còn giá trị mặc định
- Thấy đúng giá trị của các field `final`, nếu `this` không lọt ra trong constructor *
- Ném `IllegalStateException`
why: JLS §17.5 bảo đảm field `final` được thấy đúng bởi thread chỉ thấy tham chiếu sau khi constructor xong, kể cả qua data race.
q: Kết quả `(r1, r2) = (0, 0)` của thí nghiệm store buffer với biến `volatile` thì sao?
- Vẫn xuất hiện, chỉ ít hơn
- Bị cấm, và không xuất hiện lần nào trong 15 triệu lần chạy thử *
- Chỉ bị cấm trên ARM
why: Các truy cập `volatile` nằm trong một synchronization order toàn phần nhất quán với program order; trong mọi thứ tự như vậy, ít nhất một lần đọc đứng sau lần ghi của thread kia.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Tình huống.** Một worker đối soát (reconciliation) chạy trong service hóa đơn: một vòng lặp tính checksum trên dữ liệu trong bộ nhớ cho tới khi được yêu cầu dừng. Khi Kubernetes gửi `SIGTERM`, shutdown hook đặt `stopRequested = true` rồi `join` worker. Trên production, pod không bao giờ tự dừng: hết `terminationGracePeriodSeconds` (mặc định 30 giây) thì bị `SIGKILL`, đôi khi giữa một batch. Trên máy dev, debug từng bước thì chạy đúng.

**Tái hiện.** Worker chạy 500 ms, rồi thread chính đặt cờ và `join` tối đa 3 giây:

```java
static boolean stopPlain;                 // BUG: plain field written by another thread
static volatile boolean stopVolatile;     // FIX

Thread worker = new Thread(() -> {
    long checksum = 0;
    while (!stopPlain) checksum++;        // or: while (!stopVolatile) checksum++;
    System.out.println("  worker stopped, checksum=" + checksum);
}, "reconcile-worker");
worker.start();
Thread.sleep(500);
stopPlain = true;
worker.join(3_000);
```

```text
JDK 17
plain   : worker still running 3 s after the stop request (state RUNNABLE)
plain   : worker still running 3 s after the stop request (state RUNNABLE)
plain   : worker still running 3 s after the stop request (state RUNNABLE)
volatile: stopped 4 ms after the stop request
volatile: stopped 4 ms after the stop request

JDK 21
plain   : worker still running 3 s after the stop request (state RUNNABLE)
volatile: stopped 11 ms after the stop request

JDK 17, -Xint (interpreter only)
plain   : stopped 4 ms after the stop request
```

**Phân tích.**

- Không có cạnh happens-before nào giữa `stopPlain = true` của thread chính và lần đọc `stopPlain` của worker: chương trình có data race, và JMM cho phép worker không bao giờ thấy giá trị mới.
- Cụ thể, sau khi vòng lặp chạy đủ nóng, JIT biên dịch nó (on-stack replacement) và đọc `stopPlain` **một lần**, đúng như JLS §17.3 mô tả. Thread ở `RUNNABLE`, ăn 100% một core.
- `-Xint` (tắt JIT) làm chương trình "đúng", và khi debug từng bước JVM cũng không tối ưu kiểu đó: đây là lý do bug không tái hiện được trên máy dev.
- Thời gian 4–11 ms của bản `volatile` gồm cả lúc in và `join` thức dậy; bản thân việc thấy giá trị mới gần như tức thì.

**Một "bản sửa" sai.** Thêm một khối `synchronized` rỗng trên một lock không liên quan vào thân vòng lặp:

```java
while (!stopPlain) { checksum++; synchronized (LOCK) { } }   // unrelated lock
```

```text
sync    : stopped 4 ms after the stop request
```

Nó dừng, nhưng **không phải nhờ JMM**: thread chính không lấy `LOCK`, nên không có cạnh unlock → lock nào nối hai thread. HotSpot chỉ tình cờ không giữ field qua một lần lấy monitor. Một JIT khác, hoặc một phiên bản HotSpot tối ưu mạnh hơn, được JMM cho phép làm vòng lặp treo lại. Đây cũng là cơ chế khiến "thêm `println` thì hết bug".

**Bản sửa đúng.** Một trong ba cách, mỗi cách là một cạnh happens-before thật:

- `volatile boolean stopRequested` (đã chạy ở trên).
- `AtomicBoolean` (bên trong là `volatile`).
- Dùng interrupt: `worker.interrupt()` và `while (!Thread.currentThread().isInterrupted())`. Interrupt synchronizes-with lần phát hiện interrupt (§17.4.4), và nó còn đánh thức worker nếu worker đang `sleep`, `wait` hay chờ một `BlockingQueue`. Executor dùng đúng cơ chế này trong `shutdownNow()`.

## Bài tập {#exercises}

**Bài 1: chạy thí nghiệm store buffer.** Viết lại thí nghiệm `x = 1; r1 = y` / `y = 1; r2 = x` với 5 000 000 cặp ô trong array và hai biến `volatile` đếm bước để hai thread chạy cùng nhịp. Chạy bản biến thường và bản `AtomicIntegerArray` mỗi bản 3 lần.

**Làm đúng là:** bản thường có `(0, 0)` với số lần thay đổi giữa các lần chạy (bản tham khảo: 311–631 trên x86); bản `volatile` không có lần nào; bạn giải thích được bằng store buffer **và** bằng JMM (có hay không có data race), và nói vì sao `(1, 1)` hiếm ở bản thường mà nhiều hơn hẳn ở bản `volatile` (với `volatile`, mỗi thread phải đợi lệnh ghi của mình rời store buffer rồi mới đọc, nên khi hai thread chạy sát nhau, cả hai cùng thấy 1).

**Bài 2: viết lại bằng jcstress.** Tạo project jcstress (theo README của repository `openjdk/jcstress`), viết một `@JCStressTest` cho cùng thí nghiệm với `@Outcome` cho bốn kết quả.

**Làm đúng là:** jcstress báo `(0, 0)` là `ACCEPTABLE_INTERESTING` với biến thường và không bao giờ thấy nó khi biến là `volatile`; bạn nêu được vì sao jcstress đáng tin hơn vòng lặp trong `main` (nhiều cách lập lịch, kiểm soát JIT, thống kê).

**Bài 3: lazy init đúng.** Viết lại getter lazy init bằng double-checked locking.

```parsons
title: Double-checked locking with volatile
---
private static volatile TaxConfig instance;                 // @key

static TaxConfig get() {
    TaxConfig local = instance;                             // @key
    if (local == null) {
        synchronized (LazyConfig.class) {
            local = instance;
            if (local == null) {                            // @key
                local = load();
                instance = local;                           // @key
            }
        }
    }
    return local;
}
```

**Làm đúng là:** 64 thread gọi cùng lúc thì `load()` chạy đúng một lần (bản tham khảo, chạy cùng holder idiom, in `load() called 2 times (once per idiom)`); bạn chỉ ra được dòng nào là release và dòng nào là acquire, và viết được bản holder idiom `static final class Holder { static final TaxConfig CONFIG = load(); }`.

**Bài 4: tìm lỗi publish.** Đoạn sau có hai lỗi về JMM. Tìm, giải thích bằng happens-before, và sửa.

```java
public class PricingEngine {
    private static Map<String, BigDecimal> prices;          // reloaded every minute

    public PricingEngine(EventBus bus) {
        bus.register(this);                                 // receives PriceReloaded events
        this.discounts = loadDiscounts();
    }
    private final Map<String, BigDecimal> discounts;

    @Subscribe void on(PriceReloaded e) { prices = new HashMap<>(e.prices()); }
    BigDecimal price(String sku) { return prices.get(sku).multiply(discounts.get(sku)); }
}
```

**Làm đúng là:** (1) `prices` được gán bởi thread của event bus và đọc bởi thread request mà không có cạnh happens-before: thread request có thể thấy `null` hay một map dở dang; sửa bằng `volatile` + `Map.copyOf` (immutable); (2) `this` lọt ra ở `bus.register(this)` trước khi `discounts` được gán: event đến sớm thấy `discounts == null`, và bảo đảm `final` của §17.5 không áp dụng; sửa bằng factory method đăng ký sau khi dựng xong.

**Bài 5: vẽ cạnh happens-before.** Thread chính tạo `Invoice inv` (field thường), `start()` thread T; T sửa `inv.total` rồi kết thúc; thread chính `join()` T rồi in `inv.total`. Sau đó thread chính ghi `inv.note` (field thường) và đặt `volatile published = true`; thread U chờ `published == true` rồi đọc `inv.note` và `inv.total`.

**Làm đúng là:** bạn liệt kê đủ các cạnh (start → T, T kết thúc → `join`, ghi `volatile` → đọc `volatile`, cùng program order) và kết luận U thấy đúng cả `note` và `total` nhờ tính bắc cầu; rồi nêu một thay đổi nhỏ làm mất bảo đảm (ví dụ U không kiểm tra `published` trước khi đọc).

## Tài liệu tham khảo {#references}

- [JLS (Java SE 21), chương 17 "Threads and Locks"](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html): §17.3 Sleep and Yield, §17.4.1–17.4.5 (shared variables, actions, program order, synchronization order, happens-before order), §17.4.8 causality, §17.5 `final` field semantics, §17.7 non-atomic treatment of `double` and `long`.
- [JSR 133 (Java Memory Model) FAQ](https://www.cs.umd.edu/~pugh/java/memoryModel/jsr-133-faq.html): Jeremy Manson và Brian Goetz; vì sao JMM cũ hỏng, `volatile` và `final` mới, double-checked locking.
- [Aleksey Shipilëv: Java Memory Model Pragmatics](https://shipilev.net/blog/2014/jmm-pragmatics/): JMM từ góc nhìn người viết JVM, kèm các ví dụ jcstress.
- [Doug Lea: Using JDK 9 Memory Order Modes](https://gee.cs.oswego.edu/dl/html/j9mm.html): các mode Plain, Opaque, Release/Acquire, Volatile của `VarHandle`.
- [Javadoc `VarHandle` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/invoke/VarHandle.html): danh sách access mode.
- [Package `java.util.concurrent` (Java SE 21), mục "Memory Consistency Properties"](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html#MemoryVisibility)
- [jcstress (OpenJDK)](https://github.com/openjdk/jcstress): công cụ kiểm thử concurrency, có thư mục samples về JMM.
- Brian Goetz và cộng sự, _Java Concurrency in Practice_: chương 3 "Sharing Objects" (visibility, `volatile`, safe publication §3.5), chương 16 "The Java Memory Model" (happens-before, double-checked locking, initialization safety).
