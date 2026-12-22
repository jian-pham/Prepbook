# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Một service đặt `-Xmx512m`, nhưng container báo dùng 900 MB rồi bị kill. Một service khác heap còn trống mà vẫn ném `OutOfMemoryError`. Cả hai chỉ khó hiểu khi nghĩ "bộ nhớ của Java = heap". Process JVM có nhiều vùng nhớ, mỗi vùng có kích thước, vòng đời và loại lỗi riêng; chẩn đoán đúng bắt đầu bằng việc biết lỗi thuộc vùng nào.

**Run-time data areas** là các vùng nhớ JVMS (mục 2.5) định nghĩa cho mọi JVM. Một số tạo khi JVM khởi động và sống tới khi JVM tắt; số khác tạo theo từng thread.

| Vùng | Phạm vi | Định nghĩa theo JVMS |
| --- | --- | --- |
| **pc register** | Mỗi thread | Địa chỉ lệnh bytecode đang chạy; **không xác định** khi thread đang chạy native method |
| **JVM stack** | Mỗi thread | Chứa các **frame**; tạo cùng lúc với thread |
| **Native method stack** | Mỗi thread | Stack cho code native (C, JNI) |
| **Heap** | Dùng chung | Nơi cấp phát mọi object và array; được thu hồi bởi GC, không bao giờ giải phóng tường minh |
| **Method area** | Dùng chung | Cấu trúc của từng class: run-time constant pool, field, method, bytecode của method và constructor |
| **Run-time constant pool** | Mỗi class | Bản lúc chạy của bảng `constant_pool` trong class file |

**Frame** (JVMS 2.6) được tạo mỗi lần gọi method và hủy khi method kết thúc, dù trả về bình thường hay ném exception. Một frame gồm:

- **Local variable array**: tham số và biến local. Mỗi slot chứa một `int`, `float` hay reference; `long` và `double` chiếm **hai** slot. Với method instance, slot 0 là `this`.
- **Operand stack**: nơi bytecode đẩy và lấy toán hạng (`iload`, `iadd`...).
- Tham chiếu tới run-time constant pool của class, để resolve các lời gọi và field (dynamic linking).

**Native memory** là mọi bộ nhớ process dùng ngoài Java heap. JVMS không nói tới phần lớn nó vì đó là chi tiết cài đặt của HotSpot: Metaspace (bản cài của method area), code cache của JIT, cấu trúc dữ liệu của GC, stack của thread, direct buffer, bộ nhớ của thư viện native.

Thuật ngữ đo lường dùng suốt bài:

- **Reserved**: dải địa chỉ ảo đã giữ chỗ, chưa có RAM thật phía sau.
- **Committed**: đã yêu cầu hệ điều hành cấp bộ nhớ thật cho dải đó (có thể chưa chạm tới trang nào).
- **Resident (RSS)**: trang thật sự đang nằm trong RAM. Kubernetes và cgroup đếm theo bộ nhớ resident của container (`container_memory_working_set_bytes`), không theo reserved.

## Cơ chế hoạt động {#mechanism}

### Bản đồ một process JVM (HotSpot)

```text
+------------------------------- JVM process (RSS) -------------------------------+
| Java heap                  -Xmx / MaxRAMPercentage      object, array            |
|   (G1: các region Eden / Survivor / Old / Humongous)                             |
+----------------------------------------------------------------------------------+
| Metaspace + Class space    MaxMetaspaceSize (mặc định không giới hạn)            |
|                            CompressedClassSpaceSize = 1 GB reserved              |
| Code cache                 ReservedCodeCacheSize = 240 MB reserved               |
| Thread stacks              số thread x -Xss (mặc định 1 MB trên Linux x64)       |
| GC data structures         card table, remembered set, mark bitmap, GC thread    |
| Direct buffers (NIO)       MaxDirectMemorySize (mặc định = max heap)             |
| Symbol, Internal, Arena    tên class/method, bộ nhớ tạm của compiler            |
| Shared class space (CDS)   archive class của JDK, map từ file                     |
| Thư viện native, malloc    JNI, zlib, SSL engine, glibc arena                     |
+----------------------------------------------------------------------------------+
```

`-Xmx` chỉ giới hạn ô đầu tiên. Mọi ô còn lại cộng thêm vào bộ nhớ của process.

### Frame và JVM stack

`javap -v` cho biết kích thước frame mà `javac` đã tính. Với `Hello.main` (bài trước): `stack=3, locals=2`, tức operand stack sâu tối đa 3 phần tử, 2 slot local (`args`, `name`). Đoạn code sau cho thấy cái gì nằm trong frame và cái gì nằm trên heap:

```java
void handle() {
    int count = 3;                    // value in a local variable slot of handle's frame
    Person p = new Person("An");      // slot holds a reference; the Person object is on the heap
    long total = 10L;                 // takes two slots
}
```

```text
thread "http-nio-8080-exec-1"
+-- JVM stack ---------------------+          Java heap
| frame handle()                   |        +----------------------+
|   locals: [this][count=3][p]---------+--->| Person {name -> ...} |
|           [total (2 slot)]       |   |    +----------------------+
|   operand stack: []              |   |
+----------------------------------+   |
| frame service() (caller)         |   +-- p là reference, object ở heap
| frame run() ...                  |
+----------------------------------+
```

Trong HotSpot, mỗi platform thread của Java là một thread của hệ điều hành (1:1), và JVM stack với native method stack là **cùng một** stack của thread đó: frame Java (interpreted hay compiled) và frame C nằm xen kẽ. Kích thước đặt bằng `-Xss` (hay tham số `stackSize` của constructor `Thread`); mặc định trên Linux x64 là 1 MB. Cuối stack có các **guard page** (yellow, red, reserved): chạm vào chúng thì JVM ném `StackOverflowError` thay vì để process crash. Trên máy chạy thử (Windows, JDK 21.0.12): `StackYellowPages=3`, `StackRedPages=1`, `StackShadowPages=8`.

Độ sâu đệ quy tối đa không chỉ phụ thuộc `-Xss`. Đo một method đệ quy không tham số (JDK 21.0.12):

```text
stack size    depth (mặc định, có JIT)    depth (-Xint, chỉ interpreter)
   256 KB              3,664                        2,383
   512 KB             11,816                        5,371
  1024 KB             24,914                       11,320
  4096 KB            103,528                       47,061
```

Frame của method đã biên dịch bởi C2 nhỏ hơn frame interpreter, nên cùng một stack chứa được gấp đôi số lời gọi. Ở 256 KB, phần guard page và shadow page chiếm tỷ lệ lớn nên độ sâu giảm nhiều hơn tỷ lệ. Kết luận thực tế: độ sâu là con số thay đổi theo JIT, theo số biến local, theo JDK; không thiết kế code dựa vào "1 MB thì sâu được N tầng".

**Virtual thread** (JDK 21, JEP 444) khác: khi virtual thread bị unmount (đang chờ I/O), các frame của nó được chép vào heap dưới dạng object stack chunk; khi chạy, nó mượn stack của một carrier thread. Vì vậy một triệu virtual thread không cần một triệu stack 1 MB.

### Heap: nơi mọi `new` đi tới (về mặt ngữ nghĩa)

Heap được tạo lúc JVM khởi động, chia sẻ giữa mọi thread, thu hồi bởi GC (bài "Object trên heap, reachability và Garbage Collection" đi sâu). Mỗi thread cấp phát trong **TLAB** (thread-local allocation buffer) riêng, một vùng nhỏ trong Eden, nên phần lớn lệnh `new` chỉ là tăng một con trỏ, không cần lock.

Ngữ nghĩa nói object nằm trên heap, nhưng C2 được phép làm khác nếu không ai quan sát được sự khác biệt. **Escape analysis** xác định object không thoát khỏi method (không được trả về, không gán vào field, không truyền sang method không inline được); khi đó C2 có thể **scalar replace**: thay object bằng các biến local trong thanh ghi, không cấp phát gì. Chạy thử (JDK 21.0.12, `-Xmx256m -Xlog:gc`):

```java
record Point(long x, long y) {}

static long distanceSum(int n) {
    long sum = 0;
    for (int i = 0; i < n; i++) {
        Point p = new Point(i, i + 1);       // never escapes this method
        sum += p.x() * p.x() + p.y() * p.y();
    }
    return sum;
}
// main: 50 rounds of distanceSum(10_000_000), i.e. 500 million Point
```

```text
mặc định (escape analysis bật)      0 lần Pause Young
-XX:-DoEscapeAnalysis             101 lần Pause Young
```

500 triệu object `Point` (32 byte mỗi object) không gây một lần GC nào vì chúng không bao giờ được cấp phát thật. Đây là lý do không thể suy lượng heap dùng từ việc đếm `new` trong source.

### Method area và run-time constant pool trong HotSpot

JVMS nói method area "về logic là một phần của heap" nhưng để cài đặt tự quyết. Từ JDK 8 (JEP 122, bỏ PermGen), HotSpot đặt class metadata trong **Metaspace**: native memory, cấp phát theo từng class loader, không có trần mặc định (`MaxMetaspaceSize` không đặt là không giới hạn). Khi bật compressed class pointers (mặc định), phần cấu trúc `Klass` nằm trong **Compressed Class Space** riêng, reserved 1 GB. Object `java.lang.Class` và các static field của class thì nằm trên **heap**. Bài "Metaspace, class metadata và class unloading" đi sâu vào vùng này.

### Native memory: đo bằng Native Memory Tracking

NMT phải bật **lúc khởi động** (`-XX:NativeMemoryTracking=summary` hoặc `detail`), rồi hỏi bằng `jcmd`. Theo tài liệu của Oracle, bật NMT tốn 5–10% hiệu năng. Một JVM đang `sleep`, heap cố định 256 MB (JDK 21.0.12, máy 32 CPU), `jcmd <pid> VM.native_memory summary scale=MB`:

```text
Total: reserved=1711MB, committed=366MB
       malloc: 52MB #13658
       mmap:   reserved=1659MB, committed=314MB

-                 Java Heap (reserved=256MB, committed=256MB)
-                     Class (reserved=1024MB, committed=0MB)
                            (classes #755)
-                    Thread (reserved=20MB, committed=1MB)
                            (threads #20)
-                      Code (reserved=242MB, committed=7MB)
-                        GC (reserved=84MB, committed=84MB)
-        Shared class space (reserved=16MB, committed=13MB, readonly=0MB)
-                 Metaspace (reserved=64MB, committed=0MB)
```

Đọc bảng này:

- Chương trình không làm gì vẫn commit 366 MB, trong đó chỉ 256 MB là heap.
- **GC** commit 84 MB cho heap 256 MB: card table, mark bitmap, remembered set của G1, cộng cấu trúc cho 23 GC worker thread mà G1 chọn theo 32 CPU. Cùng heap đó với `-XX:ActiveProcessorCount=2`: GC chỉ còn GC_TWO_CPU_MB MB. Số CPU mà JVM nhìn thấy ảnh hưởng trực tiếp tới footprint.
- **Class** reserved 1 GB nhưng committed gần 0: chỉ là dải địa chỉ giữ chỗ cho compressed class space. Reserved không tốn RAM.
- **Thread**: 20 thread của chính JVM (GC, JIT, Signal Dispatcher...), mỗi thread reserved khoảng 1 MB, committed rất ít vì stack chỉ chạm tới vài trang đầu.

**Committed không phải RSS.** Ở ví dụ thực tế cuối bài, NMT báo committed 529 MB nhưng working set của process (Windows) là 210 MB: heap 256 MB đã commit nhưng chương trình mới dùng 14 MB, các trang chưa chạm chưa thành RAM thật. Trên production chạy lâu, GC lần lượt đi qua mọi region nên heap committed dần trở thành resident; đừng dựa vào khoảng chênh này để tiết kiệm.

### Direct buffer

`ByteBuffer.allocateDirect` cấp bộ nhớ native ngoài heap, dùng cho I/O không phải chép (NIO, Netty, driver database). Trên heap chỉ có một object `DirectByteBuffer` nhỏ trỏ tới vùng đó; vùng native được giải phóng khi object này không còn reachable **và GC đã xử lý nó** (qua `Cleaner`). Giới hạn tổng là `-XX:MaxDirectMemorySize`, mặc định bằng `Runtime.maxMemory()`. Đo thật (JDK 21.0.12):

```text
-Xmx128m (G1)                -> limit: 134217728   (= 128 MB)
-Xmx128m -XX:+UseParallelGC  -> limit: 128974848   (Parallel trừ một survivor space khỏi maxMemory)
-Xmx256m -XX:MaxDirectMemorySize=64m:
java.lang.OutOfMemoryError: Cannot reserve 1048576 bytes of direct buffer memory (allocated: 67108864, limit: 67108864)
	at java.base/java.nio.Bits.reserveMemory(Bits.java:178)
```

Khi chạm giới hạn, `Bits.reserveMemory` gọi `System.gc()` để GC dọn các `DirectByteBuffer` đã chết rồi thử lại; chỉ khi vẫn thiếu mới ném lỗi trên. NMT xếp direct buffer vào nhóm **Other**.

## Khi nào dùng, khi nào không {#when}

Bản đồ vùng nhớ dùng để chọn đúng công cụ trước khi sửa bất cứ thứ gì:

| Triệu chứng | Vùng nghi ngờ | Bằng chứng cần lấy |
| --- | --- | --- |
| `StackOverflowError` | JVM stack của một thread | Stack trace: đoạn lặp lại cho biết vòng đệ quy |
| `OutOfMemoryError: Java heap space` | Heap | GC log (heap sau GC), heap dump |
| `OutOfMemoryError: Metaspace` / `Compressed class space` | Method area (Metaspace) | `jcmd <pid> VM.metaspace`, `VM.classloader_stats` |
| `OutOfMemoryError: Cannot reserve ... direct buffer memory` | Direct buffer | NMT nhóm Other, metric buffer pool `direct` |
| `OutOfMemoryError: unable to create native thread` | Thread stack, giới hạn của OS (pids, ulimit) | Số thread: `jcmd <pid> Thread.print`, `/proc/<pid>/status` |
| Container bị kill (exit 137), heap trên Grafana phẳng | Native memory | NMT `baseline` rồi `summary.diff` |
| RSS lớn hơn `-Xmx` vài trăm MB nhưng ổn định | Bình thường | Lập ngân sách memory theo NMT |

So sánh các cách nhìn bộ nhớ:

| Công cụ | Thấy gì | Không thấy gì | Chi phí |
| --- | --- | --- | --- |
| `jcmd <pid> GC.heap_info` | Heap: used, committed, region; Metaspace used/committed | Native khác | Gần như không |
| Micrometer `jvm_memory_used_bytes` | Heap và non-heap theo memory pool, buffer pool `direct`, `mapped` | Thread stack, GC structure, malloc của thư viện | Gần như không |
| NMT `summary` | Mọi vùng HotSpot tự cấp phát | Malloc của thư viện native ngoài JVM; RSS thật | 5–10%, phải bật từ đầu |
| RSS / working set của OS | Tổng thật mà cgroup tính | Không chia theo vùng | Không |
| Heap dump | Từng object và ai giữ nó | Native memory | Dừng ứng dụng, file cỡ heap |

**Khi không cần:** service chạy ổn định, RSS phẳng và còn dư so với limit: không cần bật NMT thường trực (tốn 5–10%). Bật nó trên một pod khi điều tra.

## Đánh đổi và giới hạn {#tradeoffs}

- **`-Xss` nhỏ hay lớn.** Stack nhỏ (256 KB) cho phép nhiều thread hơn trong cùng dải địa chỉ, nhưng độ sâu chỉ còn 3–4 nghìn frame (đo ở trên): thư viện đệ quy sâu (parser, serializer JSON trên graph sâu) sẽ ném `StackOverflowError`. Stack lớn chỉ tốn **reserved**, phần committed là phần thật sự dùng; vì vậy giảm `-Xss` hiếm khi tiết kiệm RAM thật đáng kể.
- **Heap so với phần còn lại trong container.** Heap càng lớn thì GC càng thưa, nhưng phần native (metaspace, code cache, thread, GC structure, direct buffer) không co lại. Với service Spring Boot cỡ trung bình, phần ngoài heap thường vài trăm MB; vì thế `-XX:MaxRAMPercentage=75` là trần hợp lý, không phải 100.
- **Số CPU nhìn thấy.** Nhiều CPU thì GC và JIT chạy nhiều thread hơn và cấu trúc GC lớn hơn (84 MB với 32 CPU so với GC_TWO_CPU_MB MB với 2 CPU, cùng heap 256 MB).
- **Direct buffer.** Không bị GC copy, I/O không phải chép qua heap; đổi lại vòng đời phụ thuộc vào GC của heap: heap ít rác thì GC hiếm khi chạy, direct buffer đã bỏ vẫn chưa được trả.
- **Escape analysis.** Miễn phí khi có tác dụng, nhưng không đảm bảo: method quá lớn để inline, object truyền qua call site không inline được, hay chạy bằng interpreter thì object vẫn được cấp phát.

## Lỗi thường gặp {#pitfalls}

- **"Container 1 GB, đặt `-Xmx1g`".** Triệu chứng: pod bị OOMKilled (exit code 137), không có `OutOfMemoryError`, không có heap dump. Nguyên nhân: heap chiếm hết limit, phần native đẩy process vượt cgroup limit và kernel kill. Sửa: `-XX:MaxRAMPercentage=70..75` (hoặc `-Xmx` cỡ 70–75% limit), đo phần native bằng NMT rồi chỉnh.
- **`StackOverflowError` khi serialize entity.** Triệu chứng: stack trace lặp lại `serialize` của Jackson trên hai entity JPA trỏ qua lại (`Order` → `Customer` → `orders`...). Nguyên nhân: graph có vòng, đệ quy vô hạn; tăng `-Xss` chỉ làm lỗi đến muộn hơn. Sửa: trả DTO thay vì entity, hoặc `@JsonManagedReference` / `@JsonBackReference`, `@JsonIgnore` một chiều.
- **`unable to create native thread`.** Triệu chứng: `java.lang.OutOfMemoryError: unable to create native thread: possibly out of memory or process/resource limits reached` (thông điệp của JDK 11 trở lên; bài này không tái hiện được trên máy chạy thử). Nguyên nhân: thread leak (executor tạo mỗi request), hoặc chạm `pids.max` của container, `ulimit -u`. Sửa: đếm thread theo tên trong thread dump, dùng executor dùng chung và đóng nó đúng lifecycle; với tác vụ I/O cân nhắc virtual thread.
- **Direct buffer OOM khi bật `-XX:+DisableExplicitGC`.** Nguyên nhân: cơ chế cứu cuối cùng của `Bits.reserveMemory` là `System.gc()`; tắt nó thì các `DirectByteBuffer` đã chết không được dọn kịp. Sửa: không bật `DisableExplicitGC` với ứng dụng dùng nhiều NIO/Netty, hoặc dùng `-XX:+ExplicitGCInvokesConcurrent` với G1.
- **RSS tăng dần trên Linux dù NMT phẳng.** Nguyên nhân hay gặp: malloc arena của glibc (mỗi thread gọi malloc nhiều có thể có arena riêng, tối đa 8 × số core trên 64-bit), hoặc thư viện native (zlib của `GZIPInputStream` không `close`, SSL engine). NMT không thấy malloc của thư viện ngoài JVM. Sửa: `close()` tài nguyên native, đặt biến môi trường `MALLOC_ARENA_MAX=2` hoặc dùng jemalloc, đo lại.
- **Nghĩ biến local hết scope là object được giải phóng.** Nguyên nhân: frame mất đi chỉ xóa reference trong frame; object còn sống nếu nơi khác (static list, cache) còn giữ nó. GC thu hồi theo reachability, vào lúc GC chạy.

## Câu hỏi phỏng vấn {#interview}

### 1. Kể các run-time data area của JVM. Vùng nào riêng cho từng thread?

**Ý chính:** riêng: pc register, JVM stack, native method stack. Chung: heap, method area; run-time constant pool thuộc từng class, nằm trong method area. Mỗi lời gọi method tạo một frame gồm local variable array, operand stack, tham chiếu tới run-time constant pool. HotSpot cài method area bằng Metaspace (native), gộp JVM stack và native stack thành stack của thread OS.

**Hỏi nối tiếp:** pc register có giá trị gì khi thread chạy native method? (Không xác định, theo JVMS 2.5.1.) `long` chiếm mấy slot? (Hai.)

### 2. `-Xmx512m` nhưng process dùng 900 MB. Phần còn lại ở đâu?

**Ý chính:** Metaspace và class space, code cache (tới 240 MB reserved), stack của mỗi thread (Tomcat 200 thread × tới 1 MB), cấu trúc dữ liệu của GC (phụ thuộc số CPU và loại GC), direct buffer (mặc định tới bằng max heap), symbol, arena của JIT, thư viện native và malloc arena của glibc. Đo bằng NMT; so tổng committed của NMT với RSS để biết phần nằm ngoài tầm NMT.

**Hỏi nối tiếp:** Bật NMT trên production được không? (Được, `summary` tốn 5–10% theo Oracle, phải bật lúc khởi động; bật trên một pod để điều tra.) Reserved với committed khác nhau thế nào? (Giữ chỗ địa chỉ so với yêu cầu bộ nhớ thật; chỉ trang đã chạm mới thành RSS.)

### 3. Object luôn nằm trên heap đúng không?

**Ý chính:** đúng về ngữ nghĩa, nhưng C2 có escape analysis: object không thoát khỏi method có thể bị scalar replace thành biến trong thanh ghi, không cấp phát. Ví dụ đo được: 500 triệu `Point` tạm thời không gây GC nào khi bật escape analysis, 101 lần young GC khi tắt. Virtual thread thì ngược lại: frame của nó được chép lên heap khi unmount.

**Hỏi nối tiếp:** Khi nào escape analysis thất bại? (Object được trả về, gán vào field, truyền vào method không inline được, method quá lớn, code chưa được C2 biên dịch.) Static field nằm đâu? (Trong object `Class` trên heap.)

### 4. `StackOverflowError` và `OutOfMemoryError: unable to create native thread` khác nhau thế nào?

**Ý chính:** cái đầu: một thread dùng hết stack của nó (đệ quy quá sâu, thường là vô hạn); JVM phát hiện nhờ guard page và ném lỗi trong thread đó, các thread khác không sao. Cái sau: không tạo được thread mới vì OS từ chối (hết bộ nhớ cho stack, chạm giới hạn số process/thread của container). Sửa cái đầu bằng code (bỏ vòng, đổi sang vòng lặp); sửa cái sau bằng cách tìm thread leak hoặc tăng giới hạn có chủ đích.

**Hỏi nối tiếp:** Bắt `StackOverflowError` rồi chạy tiếp có an toàn không? (Hầu như không: lỗi có thể xảy ra giữa chừng trong code thư viện, để lại lock hay state dở dang.) Tăng `-Xss` có tốn RAM không? (Chủ yếu tốn reserved; committed theo phần stack thật sự dùng.)

### 5. Direct buffer khác heap buffer thế nào, và vì sao chúng gây OOM khó hiểu?

**Ý chính:** direct buffer nằm ngoài heap, I/O không phải chép, GC không di chuyển nó; đổi lại cấp phát đắt, và bộ nhớ chỉ được trả khi object `DirectByteBuffer` trên heap bị GC thu hồi. Giới hạn `MaxDirectMemorySize` mặc định bằng max heap, nên tổng có thể gấp đôi `-Xmx`. Lỗi `Cannot reserve N bytes of direct buffer memory` thuộc nhóm này; Micrometer có metric buffer pool `direct` để theo dõi.

**Hỏi nối tiếp:** Netty quản lý direct memory thế nào? (Pool riêng, có cơ chế giới hạn và phát hiện leak riêng; vẫn nên đặt `MaxDirectMemorySize` để lỗi thành exception thay vì bị kernel kill.) `DisableExplicitGC` ảnh hưởng gì? (Chặn `System.gc()` mà `Bits.reserveMemory` dùng làm cứu cánh.)

### 6. Bạn lập ngân sách bộ nhớ cho một pod Spring Boot thế nào?

**Ý chính:** đo, không đoán: chạy dưới tải đại diện với NMT, lấy committed của từng nhóm (heap, class, thread, code, GC, other), cộng thêm phần ngoài NMT (so với RSS). Đặt heap theo phần trăm (`MaxRAMPercentage`), chừa 25–30% cho phần còn lại, đặt trần cho thứ có thể tăng không giới hạn (`MaxMetaspaceSize`, `MaxDirectMemorySize`, số thread của pool) để chúng hỏng thành exception có stack trace thay vì OOMKilled.

**Hỏi nối tiếp:** Vì sao đặt trần metaspace lại tốt cho chẩn đoán? (OOM có thông điệp và heap dump, còn OOMKilled không để lại gì trong JVM.) `-Xms` bằng `-Xmx` có lợi gì? (Heap không co giãn, tránh commit/uncommit lúc chạy; nhưng heap commit hết ngay nên footprint lớn từ đầu.)

## Tự kiểm tra {#self-check}

```quiz
q: Trong `void run() { int count = 3; Person p = new Person(); }`, cái gì nằm trong frame của `run`?
- Cả `count` và object `Person`
- `count` và reference `p`; object `Person` ở heap (trừ khi bị scalar replace) *
- Chỉ `count`; `p` nằm ở heap
- Không có gì, mọi biến đều nằm ở heap
why: Frame chứa local variable array: giá trị primitive và reference. Object được cấp phát trên heap; escape analysis của C2 có thể bỏ hẳn việc cấp phát nếu object không thoát khỏi method.
q: NMT báo `Class (reserved=1024MB, committed=0MB)`. Điều này nghĩa là gì?
- Class metadata đang chiếm 1 GB RAM
- Metaspace sắp đầy
- Đó là dải địa chỉ giữ chỗ cho compressed class space; RAM thật gần như chưa dùng *
- JVM bị leak class
why: Reserved chỉ là địa chỉ ảo. Bộ nhớ thật tương ứng với committed, và RSS còn nhỏ hơn committed nếu trang chưa được chạm tới.
q: Cùng một method đệ quy, stack 1 MB, chạy mặc định sâu được khoảng 25 nghìn tầng nhưng với `-Xint` chỉ khoảng 11 nghìn. Vì sao?
- `-Xint` dùng stack nhỏ hơn
- Frame của method đã biên dịch bởi C2 nhỏ hơn frame của interpreter *
- `-Xint` tắt guard page
- JIT tự tăng `-Xss`
why: Interpreter dùng frame có bố cục cố định và lớn hơn; C2 chỉ giữ những gì cần thiết trong frame. Độ sâu tối đa vì vậy phụ thuộc cả việc method đã được biên dịch hay chưa.
q: Service dùng `-Xmx512m`, không đặt `MaxDirectMemorySize`. Direct buffer tối đa được bao nhiêu với G1?
- 64 MB
- Không giới hạn
- Khoảng 512 MB, bằng `Runtime.maxMemory()` *
- 25% RAM của container
why: Mặc định giới hạn direct memory bằng max heap (đo được: `-Xmx128m` cho limit 134217728 byte với G1). Nên tổng heap cộng direct có thể gấp đôi `-Xmx`.
q: Pod bị OOMKilled (exit 137), heap trên Grafana phẳng ở 40%. Bước tiếp theo hợp lý nhất?
- Tăng `-Xmx`
- Đổi sang ZGC
- Bật NMT trên một pod, lấy `baseline` rồi `summary.diff` sau một thời gian để thấy nhóm native nào tăng *
- Gọi `System.gc()` định kỳ
why: Heap không phải nguyên nhân; thứ tăng là native memory (thread, direct buffer, metaspace, malloc). NMT diff chỉ ra nhóm nào tăng; tăng heap chỉ làm process bị kill sớm hơn.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Tình huống.** Service xuất báo cáo PDF chạy trên Kubernetes, heap 256 MB. Grafana: `jvm_memory_used_bytes{area="heap"}` dao động quanh vài chục MB, nhưng bộ nhớ container tăng đều tới khi pod bị OOMKilled sau vài giờ. Mô phỏng hai lỗi có thật trong code dạng này (JDK 21.0.12):

```java
public class ReportService {
    static final List<ByteBuffer> BUFFER_POOL = new ArrayList<>();

    static void handleRequest(int id) {
        ExecutorService workers = Executors.newFixedThreadPool(4);   // bug: never shut down
        for (int i = 0; i < 4; i++) workers.submit(() -> { /* render one page */ });
        BUFFER_POOL.add(ByteBuffer.allocateDirect(1024 * 1024));    // bug: never released
    }

    public static void main(String[] args) throws Exception {
        System.out.println("pid " + ProcessHandle.current().pid());
        Thread.sleep(3_000);                    // time to take an NMT baseline
        for (int id = 0; ; id++) {
            handleRequest(id);
            Thread.sleep(100);
        }
    }
}
```

**Bước 1: loại trừ heap.** `jcmd <pid> GC.heap_info`:

```text
 garbage-first heap   total 262144K, used 14078K [0x00000000f0000000, 0x0000000100000000)
  region size 1024K, 15 young (15360K), 2 survivors (2048K)
 Metaspace       used 594K, committed 768K, reserved 1114112K
  class space    used 34K, committed 128K, reserved 1048576K
```

Heap dùng 14 MB trên 256 MB, metaspace dưới 1 MB. Tăng heap hay chỉnh GC đều vô ích.

**Bước 2: bật NMT trên một pod và lấy baseline.** NMT không bật hồi tố được, nên thêm `-XX:NativeMemoryTracking=summary` vào một pod (qua `JAVA_TOOL_OPTIONS` hay args của container), rồi ngay sau khi nó khởi động: `jcmd <pid> VM.native_memory baseline` → `Baseline taken`.

**Bước 3: so sánh sau một khoảng thời gian.** 15 giây sau (trên production: vài chục phút), `jcmd <pid> VM.native_memory summary.diff scale=MB`:

```text
Total: reserved=2369MB +658MB, committed=529MB +162MB

-                 Java Heap (reserved=256MB, committed=256MB)
-                    Thread (reserved=551MB +531MB, committed=36MB +35MB)
                            (thread #549 +529)
                            (stack: reserved=549MB +529MB, committed=34MB +33MB)
-                     Other (reserved=127MB +127MB, committed=127MB +127MB)
                            (malloc=127MB +127MB #127 +127)
-                        GC (reserved=84MB, committed=84MB)
```

Hai nhóm tăng: **Thread** thêm 529 thread trong 15 giây, và **Other** thêm đúng 127 lần cấp phát, mỗi lần 1 MB (dấu hiệu của direct buffer). Heap không đổi. Working set của process lúc đó là 210 MB và còn tăng.

**Bước 4: thread của ai.** `jcmd <pid> Thread.print`, đếm theo tiền tố tên:

```text
    516 "pool-
     23 "GC Thread
      1 "main
```

```text
"pool-1-thread-1" #32 [42548] prio=5 os_prio=0 cpu=0.00ms elapsed=14.00s ... waiting on condition
   java.lang.Thread.State: WAITING (parking)
	at jdk.internal.misc.Unsafe.park(java.base@21.0.12.1/Native Method)
	...
	at java.util.concurrent.LinkedBlockingQueue.take(java.base@21.0.12.1/LinkedBlockingQueue.java:435)
```

Tên `pool-N-thread-M` là tên mặc định của `Executors.newFixedThreadPool`; N tăng tới hàng trăm nghĩa là **mỗi request tạo một pool mới**. Mỗi thread đang chờ việc trong `LinkedBlockingQueue.take`: pool không bao giờ được `shutdown`, thread sống mãi, mỗi thread giữ một stack. Tìm `newFixedThreadPool` trong code là ra `handleRequest`.

**Bước 5: direct buffer của ai.** 127 khối 1 MB trùng với số request đã xử lý: mỗi request giữ lại một direct buffer. Trên production, metric `jvm_buffer_memory_used_bytes{id="direct"}` của Micrometer tăng cùng nhịp. Heap dump (bài "Đọc lỗi bộ nhớ và chẩn đoán bằng jcmd") cho thấy các `DirectByteBuffer` được giữ bởi `ReportService.BUFFER_POOL`.

**Bước 6: sửa.**

```java
// one executor for the whole service, closed with the application
private final ExecutorService workers = Executors.newFixedThreadPool(4);

void handleRequest(int id) {
    ByteBuffer buffer = ByteBuffer.allocate(1024 * 1024);   // heap buffer, dies with the request
    for (int i = 0; i < 4; i++) workers.submit(() -> render(buffer));
}

@PreDestroy
void stop() { workers.close(); }   // ExecutorService is AutoCloseable since JDK 19
```

Thêm `-XX:MaxDirectMemorySize` hợp lý để nếu còn chỗ nào giữ direct buffer, lỗi sẽ là `OutOfMemoryError` có stack trace thay vì OOMKilled.

**Bước 7: kiểm chứng.** Chạy lại bản đã sửa với NMT, lấy baseline rồi diff sau cùng khoảng thời gian:

```text
FIXED_DIFF_PLACEHOLDER
```

**Rút ra.** Khi container memory tăng mà heap phẳng: (1) xác nhận heap bằng `GC.heap_info`; (2) NMT `baseline` rồi `summary.diff` để biết nhóm native nào tăng; (3) đọc nhóm đó bằng công cụ chuyên biệt (thread dump cho Thread, metric buffer pool và heap dump cho Other, `VM.metaspace` cho Class); (4) sửa vòng đời của tài nguyên, rồi đặt trần để lần sau lỗi lộ ra sớm.

## Bài tập {#exercises}

1. **Đọc frame.** Viết một method có tham số `long`, một biến `double`, một biến `String` và là method instance. Đoán `locals=` trước khi chạy `javap -v`. **Làm đúng là:** dự đoán khớp (this 1 slot, `long` và `double` mỗi cái 2 slot, reference 1 slot) và giải thích được `stack=`.
2. **Đo độ sâu stack.** Chạy `StackDepth` (tạo `Thread` với `stackSize` 256 KB, 512 KB, 1 MB, 4 MB) một lần mặc định, một lần `-Xint`, rồi thêm 5 biến `long` local vào method đệ quy. **Làm đúng là:** bảng ba cột và giải thích vì sao độ sâu đổi theo JIT và theo kích thước frame.
3. **Ngân sách bộ nhớ.** Chạy một ứng dụng Spring Boot của bạn với `-XX:NativeMemoryTracking=summary`, gửi tải trong 5 phút, lấy `VM.native_memory summary scale=MB` và RSS (`ps -o rss= -p <pid>` trên Linux). **Làm đúng là:** bảng từng nhóm (heap, class, thread, code, GC, other, phần chênh với RSS) và một đề xuất `MaxRAMPercentage` có lý do.
4. **Escape analysis.** Chạy `Escape` với và không có `-XX:-DoEscapeAnalysis`, rồi sửa method để `Point` thoát ra (gán vào một field static). **Làm đúng là:** đếm số `Pause Young` trong ba trường hợp và giải thích trường hợp thứ ba.
5. **Direct buffer.** Chạy `DirectOom` với `-Xmx256m` không đặt và có đặt `-XX:MaxDirectMemorySize=64m`, rồi thêm `-XX:+DisableExplicitGC` vào một chương trình cấp phát rồi bỏ direct buffer liên tục. **Làm đúng là:** đọc được hai số `allocated` / `limit` trong thông điệp và giải thích vai trò của `System.gc()` bên trong `Bits.reserveMemory`.

## Tài liệu tham khảo {#references}

- [JVMS SE 21, chương 2](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html): mục 2.5 "Run-Time Data Areas" (2.5.1 pc register đến 2.5.6 native method stacks) và 2.6 "Frames".
- [Native Memory Tracking (Java SE 21, Java Virtual Machine Guide)](https://docs.oracle.com/en/java/javase/21/vm/native-memory-tracking.html): bật NMT, `baseline`, `summary.diff`, overhead.
- [jcmd (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/specs/man/jcmd.html): `GC.heap_info`, `VM.native_memory`, `Thread.print`.
- [`java` command (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html): `-Xss`, `-XX:MaxDirectMemorySize`, `-XX:NativeMemoryTracking`.
- [`Thread` (Java SE 21 API)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html): constructor có `stackSize`, virtual thread.
- [Java HotSpot VM Performance Enhancements (Java SE 21)](https://docs.oracle.com/en/java/javase/21/vm/java-hotspot-virtual-machine-performance-enhancements.html): escape analysis, compressed oops.
- [JEP 444: Virtual Threads](https://openjdk.org/jeps/444).
- [JEP 122: Remove the Permanent Generation](https://openjdk.org/jeps/122).
- Aleksey Shipilëv, JVM Anatomy Quarks: [#12 Native Memory Tracking](https://shipilev.net/jvm/anatomy-quarks/12-native-memory-tracking/), [#18 Scalar Replacement](https://shipilev.net/jvm/anatomy-quarks/18-scalar-replacement/).
- Scott Oaks, _Java Performance_ (2nd ed., O'Reilly 2020): chương 8 "Native Memory Best Practices".
