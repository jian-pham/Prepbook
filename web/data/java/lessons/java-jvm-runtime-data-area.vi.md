# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

`javac` không sinh mã máy. Nó sinh **class file**: một định dạng nhị phân độc lập với CPU và hệ điều hành, chứa bytecode của từng method cùng một bảng hằng số (constant pool). Phải có một chương trình đọc class file đó, kiểm tra nó an toàn, nối các class lại với nhau và biến bytecode thành lệnh CPU thật. Chương trình đó là **Java Virtual Machine**. Hiểu nó làm việc này thế nào là nền cho mọi chủ đề sau: lỗi `NoClassDefFoundError` lúc deploy, warm-up chậm sau mỗi lần rollout, metaspace leak, chọn GC.

JVM là một **đặc tả** (The Java Virtual Machine Specification, viết tắt JVMS), không phải một chương trình cụ thể. **HotSpot** là bản cài đặt trong OpenJDK, và là JVM bạn đang chạy trong Oracle JDK, Eclipse Temurin, Amazon Corretto... Bài này dùng thuật ngữ của JVMS, kèm tên tương ứng trong HotSpot khi hai bên khác nhau.

Thuật ngữ dùng suốt bài:

- **Class file**: kết quả của `javac`, định dạng mô tả ở JVMS chương 4. Mỗi class file có `major version` cho biết cần JVM tối thiểu bản nào (Java 17 là 61, Java 21 là 65).
- **Bytecode**: lệnh của máy ảo, ví dụ `getstatic`, `invokevirtual`, `ifle`. Bytecode làm việc trên một **operand stack**, không có thanh ghi.
- **Constant pool**: bảng các hằng và **symbolic reference** (tham chiếu bằng tên, ví dụ `java/io/PrintStream.println:(Ljava/lang/String;)V`) trong class file. Lúc chạy nó thành **run-time constant pool** của class.
- **Class loader**: object tìm và đọc định nghĩa của một class. Loader gọi `defineClass` cho class là **defining loader** của class đó.
- **Loading, linking, initialization**: ba giai đoạn để một class dùng được (JVMS chương 5). Linking gồm **verification**, **preparation** và **resolution**.
- **Execution engine**: phần chạy bytecode. HotSpot có **interpreter** và hai **JIT compiler** (C1, C2) chạy theo **tiered compilation**.
- **Run-time data areas**: các vùng nhớ JVMS định nghĩa (JVMS 2.5): pc register, JVM stack, native method stack cho **từng thread**; heap, method area, run-time constant pool **dùng chung**. Bài sau (Heap, thread stack, PC register và native memory) đi sâu vào từng vùng; bài này chỉ cần bức tranh tổng thể.

**Danh tính của một class.** Lúc chạy, một class được xác định bởi cặp **(binary name, defining loader)** (JVMS 5.3), không phải chỉ bởi tên. Hai loader cùng nạp `com.acme.Plugin` thì JVM có hai class khác nhau. Mọi lỗi "class X cannot be cast to class X" đều bắt nguồn từ đây.

## Cơ chế hoạt động {#mechanism}

```text
Hello.java --javac--> Hello.class --+
                                    |  1. Loading       class loader đọc bytes, tạo class trong method area
                                    |  2. Linking
                                    |       verification  kiểm tra bytecode an toàn về kiểu
                                    |       preparation   cấp chỗ cho static field, gán giá trị mặc định
                                    |       resolution    symbolic reference -> tham chiếu trực tiếp (lười)
                                    |  3. Initialization  chạy <clinit>: static initializer, khối static {}
                                    v
                         Execution engine: interpreter -> C1 (tier 3) -> C2 (tier 4)
                                    |
                                    v
     +--------------------------- JVM process ----------------------------+
     |  dùng chung:  heap | method area (HotSpot: Metaspace) | code cache |
     |  mỗi thread:  pc register | JVM stack | native method stack        |
     +--------------------------------------------------------------------+
```

### Class file: đọc bằng `javap`

Chương trình mẫu:

```java
public class Hello {
    static int counter = 42;

    public static void main(String[] args) {
        String name = args.length > 0 ? args[0] : "JVM";
        System.out.println("Hello, " + name + " " + counter);
    }
}
```

`javac Hello.java` rồi `javap -c -v Hello` (JDK 21.0.12, Temurin), rút gọn:

```text
public class Hello
  major version: 65
Constant pool:
   #9 = Fieldref    #10.#11   // java/lang/System.out:Ljava/io/PrintStream;
  #15 = Fieldref    #16.#17   // Hello.counter:I
  #21 = InvokeDynamic #0:#22  // #0:makeConcatWithConstants:(Ljava/lang/String;I)Ljava/lang/String;
  #25 = Methodref   #26.#27   // java/io/PrintStream.println:(Ljava/lang/String;)V

  public static void main(java.lang.String[]);
    Code:
      stack=3, locals=2, args_size=1
         0: aload_0
         1: arraylength
         2: ifle          11
         ...
        14: getstatic     #9      // Field java/lang/System.out
        17: aload_1
        18: getstatic     #15     // Field counter:I
        21: invokedynamic #21,  0 // InvokeDynamic makeConcatWithConstants
        26: invokevirtual #25     // Method java/io/PrintStream.println
        29: return
      StackMapTable: number_of_entries = 2

  static {};
    Code:
         0: bipush        42
         2: putstatic     #15     // Field counter:I
         5: return
```

Đọc từng phần:

- `major version: 65`: class file của Java 21. Chạy class này trên JDK 17 cho `UnsupportedClassVersionError` (xem Lỗi thường gặp).
- `stack=3, locals=2`: `javac` đã tính sẵn kích thước tối đa của operand stack và số slot local variable cho mỗi method. JVM dùng hai số này để cấp **frame** khi method được gọi. Slot 0 là `args`, slot 1 là `name`.
- `getstatic #9`: lệnh không chứa địa chỉ của `System.out`, chỉ chứa index vào constant pool, nơi có symbolic reference. Biến tên thành địa chỉ là việc của resolution.
- `invokedynamic`: từ JDK 9 (JEP 280), phép nối string không còn là `StringBuilder` mà là một call site được **bootstrap** lúc chạy lần đầu.
- `static {}` chính là method `<clinit>`: `javac` gom mọi phép gán static và khối `static {}` vào đây, theo thứ tự trong source.
- `StackMapTable`: thông tin kiểu tại các điểm rẽ nhánh, để verifier kiểm tra trong một lượt (type-checking verifier, JVMS 4.10.1).

### Loading: class loader và parent delegation

Từ JDK 9 có ba built-in loader:

| Loader | Nạp gì | Trong code |
| --- | --- | --- |
| Bootstrap | Module lõi: `java.base` (`java.lang.String`...) | Viết bằng C++ trong HotSpot, API trả về `null` |
| Platform | Các module Java SE khác: `java.sql`, `java.xml`... | `ClassLoader.getPlatformClassLoader()` |
| Application (system) | Class path và module path của ứng dụng | `ClassLoader.getSystemClassLoader()` |

Chạy thử (JDK 21.0.12):

```java
System.out.println("String       -> " + String.class.getClassLoader());
System.out.println("java.sql.Date-> " + java.sql.Date.class.getClassLoader());
System.out.println("Loaders      -> " + Loaders.class.getClassLoader());
System.out.println("app parent   -> " + Loaders.class.getClassLoader().getParent());
System.out.println("code source  -> " + Loaders.class.getProtectionDomain().getCodeSource().getLocation());
```

```text
String       -> null
java.sql.Date-> jdk.internal.loader.ClassLoaders$PlatformClassLoader@65b54208
Loaders      -> jdk.internal.loader.ClassLoaders$AppClassLoader@70dea4e
app parent   -> jdk.internal.loader.ClassLoaders$PlatformClassLoader@65b54208
code source  -> file:/C:/Users/.../lessons-java-2/l1/
```

**Parent delegation.** `ClassLoader.loadClass` mặc định làm ba bước: (1) `findLoadedClass`: đã nạp rồi thì trả luôn; (2) hỏi loader cha; (3) cha không có mới tự tìm bằng `findClass`. Nhờ vậy `java.lang.String` luôn đến từ bootstrap loader, ứng dụng không thể thay nó bằng một bản giả trên class path. Từ JDK 9, built-in loader còn biết package nào thuộc module nào và giao thẳng cho loader của module đó.

Có những chỗ cố ý **không** theo parent delegation:

- **Servlet container** (Tomcat): web app loader tìm trong `WEB-INF/classes` và `WEB-INF/lib` **trước** (child-first), để mỗi web app dùng version thư viện riêng; class của `java.*` vẫn luôn giao cho cha.
- **Thread context class loader**: API lõi (do bootstrap nạp, như `ServiceLoader`, JDBC `DriverManager`) cần nạp class của ứng dụng, nên dùng `Thread.currentThread().getContextClassLoader()` thay vì loader của chính nó.
- **Spring Boot fat jar**: launcher của Spring Boot tạo một class loader riêng để đọc các jar lồng trong `BOOT-INF/lib`, vì built-in loader không đọc được jar nằm trong jar.

**Thấy class được nạp từ đâu.** `java -Xlog:class+load=info -cp . Hello`:

```text
[0.046s][info][class,load] Hello source: file:/C:/Users/.../l1/
[0.049s][info][class,load] java.lang.invoke.LambdaForm$MH/0x0000023653000400 source: __JVM_LookupDefineClass__
...
[0.055s][info][class,load] java.lang.Shutdown source: shared objects file
```

Chương trình in một dòng này nạp **598 class**, trong đó **581** đến từ `shared objects file`: đó là **CDS archive** (Class Data Sharing) có sẵn trong JDK từ JDK 12 (JEP 341). Class trong archive đã được parse và verify sẵn, chỉ cần map vào bộ nhớ, nên startup nhanh hơn và nhiều JVM trên cùng máy chia sẻ được trang nhớ đó. Các dòng `LambdaForm$MH/0x...` là hidden class do bootstrap của `invokedynamic` sinh ra lúc chạy: chi phí của lần nối string đầu tiên.

### Linking: verification, preparation, resolution

- **Verification** (JVMS 4.10): kiểm tra bytecode không phá an toàn kiểu: không pop operand stack rỗng, không dùng `int` như reference, không nhảy ra ngoài method, gọi đúng kiểu tham số. Class file của JDK 7 trở đi phải có `StackMapTable`. Class đến từ CDS archive đã verify từ trước.
- **Preparation**: cấp chỗ cho static field và gán **giá trị mặc định** (`0`, `null`, `false`). Ở bước này `Hello.counter` là `0`, chưa phải `42`: phép gán `42` nằm trong `<clinit>`, chạy ở bước initialization.
- **Resolution** (JVMS 5.4.3): biến symbolic reference thành tham chiếu trực tiếp (địa chỉ field, entry của method). JVMS cho phép resolve sớm hoặc muộn, nhưng lỗi phải được ném ra **tại chỗ chương trình dùng tham chiếu đó**. HotSpot resolve **lười**: lần đầu một lệnh `invokevirtual`, `getstatic`... chạy. Hệ quả thực tế: một method bị thiếu chỉ gây `NoSuchMethodError` khi dòng gọi nó chạy lần đầu, có thể vài giờ sau khi service khởi động (xem Ví dụ thực tế).

### Initialization: khi nào `<clinit>` chạy

JVMS 5.5 (và JLS 12.4.1) liệt kê các thao tác **kích hoạt** initialization của class `C`: lệnh `new C`, `getstatic` / `putstatic` / `invokestatic` trên `C`, một số method reflection (`Class.forName(name)`, `newInstance`...), initialize một subclass của `C`, và `C` là class chứa `main`. Các thao tác khác **không** kích hoạt. Chạy thử (JDK 21.0.12):

```java
public class InitOrder {
    static class Config {
        static final int LIMIT = 10;                    // compile-time constant
        static final Integer BOXED = 20;                // not a constant: needs <clinit>
        static { System.out.println("  Config.<clinit> runs"); }
        static void load() { System.out.println("  Config.load()"); }
    }

    public static void main(String[] args) throws Exception {
        System.out.println("1. read LIMIT = " + Config.LIMIT);
        System.out.println("2. Config.class = " + Config.class.getSimpleName());
        Config[] array = new Config[3];
        System.out.println("3. new Config[3], length " + array.length);
        Class.forName("InitOrder$Config", false, InitOrder.class.getClassLoader());
        System.out.println("4. Class.forName(name, false, loader) done");
        System.out.println("5. read BOXED:");
        System.out.println("  BOXED = " + Config.BOXED);
        System.out.println("6. call load():");
        Config.load();
    }
}
```

```text
1. read LIMIT = 10
2. Config.class = Config
3. new Config[3], length 3
4. Class.forName(name, false, loader) done
5. read BOXED:
  Config.<clinit> runs
  BOXED = 20
6. call load():
  Config.load()
```

- Bước 1: `LIMIT` là **constant variable** (`static final` kiểu primitive hay `String`, khởi tạo bằng biểu thức hằng). `javac` chép thẳng số `10` vào class gọi, nên không có `getstatic` nào chạm tới `Config`. Hệ quả phụ: đổi `LIMIT` mà không biên dịch lại class gọi thì class gọi vẫn dùng số cũ.
- Bước 2, 3, 4: class literal, tạo array và `Class.forName(name, false, loader)` có thể **nạp** class nhưng không initialize.
- Bước 5: `BOXED` là `Integer`, không phải constant variable, nên đọc nó là một `getstatic` thật: `<clinit>` chạy đúng lúc này, đúng một lần.

**`<clinit>` an toàn với nhiều thread.** JVM giữ một **initialization lock** cho mỗi class (JVMS 5.5): thread đầu tiên chạy `<clinit>`, các thread khác cần class đó phải chờ tới khi xong. Đây là lý do idiom "holder class" (`private static class Holder { static final X INSTANCE = new X(); }`) cho singleton lười, thread-safe mà không cần `synchronized`. Mặt trái: hai class có `<clinit>` cần nhau, được hai thread initialize cùng lúc theo hai thứ tự ngược nhau, thì hai thread chờ nhau mãi (deadlock lúc initialization).

**`<clinit>` ném exception.** Class bị đánh dấu **erroneous** vĩnh viễn trong class loader đó. Lần đầu: `ExceptionInInitializerError`. Mọi lần sau: `NoClassDefFoundError`. Chạy thử với một config đọc biến môi trường trong static initializer:

```java
static class PaymentConfig {
    static final String URL = requireEnv("PAYMENT_URL");    // throws if the variable is missing
    ...
}
```

```text
attempt 1: java.lang.ExceptionInInitializerError
  cause: java.lang.IllegalStateException: PAYMENT_URL is not set
attempt 2: java.lang.NoClassDefFoundError: Could not initialize class InitFailure$PaymentConfig
  cause: java.lang.ExceptionInInitializerError: Exception java.lang.IllegalStateException: PAYMENT_URL is not set [in thread "main"]
```

JDK 17.0.12 và 21.0.12 (đã chạy thử cả hai) gắn exception gốc làm `cause` của `NoClassDefFoundError`, kèm tên thread đã gặp lỗi. Trên bản JDK cũ hơn, `cause` này có thể không có, nên phải lục log tìm `ExceptionInInitializerError` đầu tiên.

### Execution: interpreter, C1, C2

HotSpot bắt đầu bằng **interpreter**: đọc từng bytecode và thực thi. Interpreter có sẵn ngay nhưng chậm. Trong lúc chạy, nó đếm số lần gọi mỗi method và số vòng lặp quay lại (back-edge); method nào vượt ngưỡng được **JIT compiler** biên dịch thành mã máy, đặt trong **code cache**. **Tiered compilation** (mặc định) có 5 mức:

| Mức | Ai chạy | Ghi chú |
| --- | --- | --- |
| 0 | Interpreter | Thu thập số đếm |
| 1 | C1, không profiling | Method tầm thường (getter) |
| 2 | C1, profiling giới hạn | Khi hàng đợi C2 quá dài |
| 3 | C1, profiling đầy đủ | Mức trung gian thường gặp: biên dịch nhanh, ghi nhận kiểu và nhánh thực tế |
| 4 | C2 | Tối ưu mạnh dựa trên profile: inline, escape analysis, loop unrolling |

Ngưỡng mặc định trên JDK 21: `Tier3InvocationThreshold=200`, `Tier4InvocationThreshold=5000`, `Tier4BackEdgeThreshold=40000` (in bằng `java -XX:+PrintFlagsFinal -version`).

Đo một method nóng, mỗi vòng 2 000 lần gọi (JDK 21.0.12, 32 CPU):

```text
default (tiered)        -Xint (chỉ interpreter)
round 1:  4,193 us      round 1: 22,257 us
round 2:  1,195 us      round 2: 28,262 us
round 3:  1,336 us      round 3: 28,246 us
round 8:  1,175 us      round 8: 26,715 us
```

Vòng đầu chậm gấp khoảng 3.5 lần các vòng sau (đang thông dịch và đang biên dịch); khi đã ổn định, mã JIT nhanh hơn interpreter khoảng 22 lần. `-XX:+PrintCompilation` cho thấy đường đi của method:

```text
29   77 %     3       Warmup::work @ 4 (30 bytes)
29   78       3       Warmup::work (30 bytes)
29   79 %     4       Warmup::work @ 4 (30 bytes)
30   77 %     3       Warmup::work @ 4 (30 bytes)   made not entrant
30   80       4       Warmup::work (30 bytes)
32   78       3       Warmup::work (30 bytes)   made not entrant
```

Cột thứ hai là id biên dịch, `%` là **OSR** (on-stack replacement: thay vòng lặp đang chạy dở bằng bản đã biên dịch, `@ 4` là bytecode index của vòng lặp), cột số tiếp theo là tier. Bản tier 3 bị `made not entrant` khi bản tier 4 sẵn sàng: lời gọi mới không vào bản cũ nữa.

C2 tối ưu dựa trên **giả định** rút ra từ profile ("chỗ này chỉ gặp `ArrayList`", "nhánh này chưa bao giờ chạy"). Giả định sai thì mã máy gặp một **uncommon trap**, JVM **deoptimize**: quay về interpreter cho method đó và biên dịch lại sau. Deoptimization hàng loạt (ví dụ lần đầu một implementation thứ ba của interface xuất hiện) là một nguyên nhân của latency spike sau khi service đã chạy ổn.

**Code cache** nằm ngoài heap. `jcmd <pid> Compiler.codecache` trên JDK 21 (32 CPU):

```text
CodeHeap 'non-profiled nmethods': size=118848Kb used=61Kb max_used=61Kb free=118786Kb
CodeHeap 'profiled nmethods': size=118848Kb used=190Kb max_used=190Kb free=118657Kb
CodeHeap 'non-nmethods': size=8064Kb used=1871Kb max_used=2448Kb free=6192Kb
CodeCache: size=245760Kb, used=2122Kb, max_used=2699Kb, free=243635Kb
```

Mặc định `ReservedCodeCacheSize` là 240 MB khi bật tiered compilation, chia ba segment: code của chính JVM (non-nmethods), code tier 2–3 có profiling, code tier 1 và 4.

### Run-time data areas: bức tranh tổng thể

| Vùng (JVMS 2.5) | Phạm vi | Chứa gì | Trong HotSpot | Lỗi theo JVMS |
| --- | --- | --- | --- | --- |
| pc register | Mỗi thread | Địa chỉ bytecode đang chạy (không xác định khi chạy native method) | Trạng thái của interpreter / frame | Không có |
| JVM stack | Mỗi thread | Frame của mỗi lời gọi: local variables, operand stack | Native stack của thread OS, kích thước `-Xss` | `StackOverflowError`, `OutOfMemoryError` |
| Native method stack | Mỗi thread | Frame của code native (JNI) | Chung một stack với JVM stack | Như trên |
| Heap | Dùng chung | Mọi object và array | Java heap, GC quản lý, `-Xmx` | `OutOfMemoryError` |
| Method area | Dùng chung | Cấu trúc của class: field, method, bytecode | **Metaspace** (native memory, từ JDK 8, JEP 122) | `OutOfMemoryError` |
| Run-time constant pool | Mỗi class | Hằng và symbolic reference đã/chưa resolve | Một phần class metadata trong Metaspace | `OutOfMemoryError` |

Code cache, GC data structure, direct buffer không có trong JVMS: đó là native memory riêng của HotSpot. Bài sau đo từng vùng bằng Native Memory Tracking.

## Khi nào dùng, khi nào không {#when}

Mô hình loading/linking/initialization và JIT là công cụ để **đọc** lỗi và hành vi lúc chạy. Dùng nó khi:

| Triệu chứng | Giai đoạn liên quan | Công cụ đầu tiên |
| --- | --- | --- |
| `ClassNotFoundException` | Loading (code gọi `Class.forName`, `loadClass`) | `-Xlog:class+load=info`, kiểm tra class path, `jar tf` |
| `NoClassDefFoundError: Could not initialize class X` | Initialization thất bại trước đó | Tìm `ExceptionInInitializerError` đầu tiên trong log |
| `NoSuchMethodError`, `NoSuchFieldError`, `AbstractMethodError`, `IncompatibleClassChangeError` | Resolution: class lúc chạy khác class lúc biên dịch | `-Xlog:class+load` để biết jar nào, `javap` để so chữ ký |
| `ClassCastException: class X cannot be cast to class X` | Hai defining loader | Đọc tên loader trong message, `jcmd <pid> VM.classloaders` |
| `UnsupportedClassVersionError` | Loading: class file mới hơn JVM | So `major version` với JDK của image |
| Request đầu sau deploy chậm, p99 cao vài phút đầu | Interpreter, JIT chưa xong | `-XX:+PrintCompilation`, JFR, warm-up |
| Latency spike bất chợt khi đã ổn định | Deoptimization, code cache đầy | Log `deoptimization`, `jcmd <pid> Compiler.codecache` |

Các lựa chọn khi startup và warm-up là vấn đề (ví dụ autoscaling cần pod sẵn sàng nhanh):

| Lựa chọn | Lợi | Giá | Hợp khi |
| --- | --- | --- | --- |
| Mặc định: tiered C1 + C2 | Peak performance tốt nhất về lâu dài | Vài giây đến vài phút đầu chậm, JIT tốn CPU | Service chạy lâu |
| `-XX:TieredStopAtLevel=1` (chỉ C1) | Biên dịch rẻ, warm-up nhanh | Peak performance thấp hơn rõ | CLI tool, job ngắn |
| AppCDS: `-XX:ArchiveClassesAtExit` (JEP 350, JDK 13) rồi `-XX:SharedArchiveFile` | Bỏ phần parse và verify class của ứng dụng lúc startup | Archive phải tạo lại khi đổi JDK hay class path | Service có hàng chục nghìn class (Spring Boot) |
| GraalVM Native Image (AOT) | Startup cỡ mili giây, footprint nhỏ | Không có JIT lúc chạy, closed-world: reflection và proxy phải khai báo trước, build lâu | Function, CLI, scale-to-zero |

**Khi không cần đi sâu:** lỗi nghiệp vụ, `NullPointerException` thường, hay đoán hiệu năng từ bytecode. Bytecode dài hơn không có nghĩa là chậm hơn: C2 inline và tối ưu lại hết. Đo bằng JMH, đừng suy từ `javap`.

## Đánh đổi và giới hạn {#tradeoffs}

- **Lười vs sớm.** Loading, resolution và initialization lười giúp startup nhanh: chương trình một dòng chỉ cần 598 class. Giá phải trả: lỗi xuất hiện muộn, ở đúng đường code đầu tiên chạm tới nó. Một service khởi động "xanh" vẫn có thể ném `NoSuchMethodError` khi endpoint ít dùng được gọi lần đầu.
- **Interpreter vs JIT.** Mã JIT nhanh hơn interpreter khoảng 22 lần trong phép đo trên, nhưng JIT tốn CPU: trên máy 32 CPU, HotSpot chọn `CICompilerCount=15` thread biên dịch. Trong pod giới hạn 1–2 CPU, thread JIT tranh CPU với request lúc warm-up, nên vài phút đầu p99 xấu hơn hẳn.
- **Giả định của C2.** Tối ưu theo profile cho mã rất nhanh với workload đã thấy, nhưng đổi workload (traffic khác hẳn lúc warm-up, class mới được nạp) có thể gây deoptimization. Benchmark phải warm-up đủ và giống production.
- **Code cache có trần.** Mặc định 240 MB. Đầy thì JVM in cảnh báo `CodeCache is full. Compiler has been disabled.` và method mới chỉ chạy bằng interpreter. Ứng dụng rất lớn, hay sinh class động liên tục, có thể chạm trần này.
- **Class loader riêng.** Cho phép cô lập version thư viện và nạp lại plugin, nhưng mỗi loader có metaspace riêng, danh tính class riêng, và loader cũ chỉ được thu hồi khi không còn gì tham chiếu tới nó hay tới bất kỳ class, object nào của nó.

## Lỗi thường gặp {#pitfalls}

- **`NoClassDefFoundError: Could not initialize class X` dù class có trong jar.** Nguyên nhân: `<clinit>` của X đã ném exception một lần (thiếu biến môi trường, file config, kết nối trong static block); class bị đánh dấu erroneous cho tới khi JVM tắt. Sửa: tìm `ExceptionInInitializerError` đầu tiên (hoặc `cause` trên JDK 17+); đưa logic có thể thất bại ra khỏi static initializer, vào bean có lifecycle (Spring `@ConfigurationProperties` có validation lúc startup).
- **`NoSuchMethodError` sau khi nâng version thư viện.** Nguyên nhân: biên dịch với version mới, lúc chạy class path có version cũ đứng trước (hai artifact khác tọa độ cùng chứa một package, shading, jar copy tay vào image). Sửa: `-Xlog:class+load` để biết jar thật, loại bản cũ, thêm rule cấm class trùng trong build.
- **`ClassCastException: class X cannot be cast to class X`.** Nguyên nhân: object được tạo bởi class do loader A định nghĩa, ép sang class cùng tên do loader B định nghĩa; hay gặp với plugin, hot reload (restart class loader của Spring Boot DevTools), app server. Sửa: để kiểu dùng chung (interface, DTO) do loader cha nạp; không cache object qua các lần reload.
- **`UnsupportedClassVersionError`.** Chạy thật trên JDK 17.0.12 một class biên dịch bởi JDK 21: `InitFailure has been compiled by a more recent version of the Java Runtime (class file version 65.0), this version of the Java Runtime only recognizes class file versions up to 61.0`. Nguyên nhân: image chạy JDK cũ hơn JDK build. Sửa: dùng `--release` khớp với JDK của image, kiểm tra base image trong CI.
- **Đổi hằng mà class khác không thấy.** Nguyên nhân: `static final int LIMIT = 10` được inline vào class gọi lúc biên dịch. Sửa: build lại mọi module dùng nó, hoặc dùng giá trị không phải constant variable cho thứ có thể đổi.
- **Kết luận hiệu năng từ một lần chạy.** Nguyên nhân: lần đầu chạy bằng interpreter và đang biên dịch (vòng 1 chậm gấp 3.5 lần ở trên). Sửa: JMH, warm-up nhiều vòng, đo phân phối thay vì một số.
- **Deadlock lúc khởi động.** Nguyên nhân: hai class có static initializer cần nhau, hai thread initialize theo hai thứ tự ngược nhau. Thread dump cho thấy các thread kẹt trong `<clinit>`. Sửa: bỏ vòng phụ thuộc giữa các static initializer.

## Câu hỏi phỏng vấn {#interview}

### 1. Từ `java -jar app.jar` tới lúc method `main` chạy, JVM làm những gì?

**Ý chính:** launcher tạo JVM (heap, GC, thread hệ thống), nạp class nền tảng (phần lớn từ CDS archive), application loader nạp class chứa `main`; class đó được link (verify, prepare; resolve lười) và initialize (`<clinit>`), rồi `main` chạy trong interpreter. Method nóng lên tier 3 (C1) rồi tier 4 (C2). Các class khác được nạp **lúc lần đầu cần**, không phải lúc startup.

**Hỏi nối tiếp:** Verification có thể tắt không, có nên không? (`-XX:-BytecodeVerificationRemote` đã deprecated; không nên, nó là hàng rào an toàn kiểu.) Class trong CDS archive có verify lại không? (Không, đã verify lúc tạo archive.)

### 2. Parent delegation là gì? Khi nào người ta cố ý phá nó?

**Ý chính:** loader hỏi cha trước, cha không có mới tự tìm; bảo đảm class lõi chỉ có một bản và không bị giả mạo. Phá có chủ đích ở servlet container (child-first để mỗi web app có version thư viện riêng), plugin system (OSGi, loader riêng mỗi plugin), và thread context class loader cho SPI (`ServiceLoader`, JDBC driver).

**Hỏi nối tiếp:** Hai class cùng tên do hai loader nạp có `==` không? (Không: danh tính là tên + defining loader; ép kiểu giữa chúng ném `ClassCastException`.) Spring Boot fat jar nạp `BOOT-INF/lib` thế nào? (Launcher tạo class loader riêng đọc jar lồng trong jar.)

### 3. Phân biệt `ClassNotFoundException`, `NoClassDefFoundError`, `NoSuchMethodError`.

**Ý chính:** `ClassNotFoundException` là checked exception khi **code** chủ động tìm class theo tên (`Class.forName`, `loadClass`) mà không thấy. `NoClassDefFoundError` là `LinkageError` khi **JVM** cần một class mà lúc biên dịch đã có: hoặc không tìm thấy nữa, hoặc `<clinit>` của nó đã thất bại ("Could not initialize class"). `NoSuchMethodError` là class có, nhưng không có method với đúng chữ ký đã biên dịch: class path lúc chạy khác lúc build.

**Hỏi nối tiếp:** Vì sao `NoSuchMethodError` có thể xuất hiện sau nhiều giờ chạy? (Resolution lười: chỉ khi dòng gọi chạy lần đầu.) Bắt `Error` để retry được không? (Không: class erroneous không initialize lại được trong loader đó.)

### 4. Khi nào một class được initialize? Đọc `static final` có kích hoạt không?

**Ý chính:** khi `new`, đọc/ghi static field, gọi static method, reflection như `Class.forName(name)`, initialize subclass, hoặc là class chứa `main`. Đọc một **constant variable** (`static final` primitive/`String` với giá trị hằng) không kích hoạt vì `javac` đã inline giá trị; `static final Integer` thì có. Class literal, tạo array, `Class.forName(name, false, loader)` không kích hoạt.

**Hỏi nối tiếp:** Vì sao holder idiom thread-safe? (Initialization lock của JVMS 5.5: `<clinit>` chạy đúng một lần, thread khác chờ.) Static initializer ném exception thì sao? (Lần đầu `ExceptionInInitializerError`, các lần sau `NoClassDefFoundError`.)

### 5. Tiered compilation hoạt động thế nào và ảnh hưởng gì tới service trên Kubernetes?

**Ý chính:** tier 0 interpreter đếm lời gọi và back-edge; vượt ngưỡng thì C1 biên dịch có profiling (tier 3); đủ nóng thì C2 (tier 4) biên dịch tối ưu dựa trên profile. Hệ quả: pod mới chậm vài phút đầu, JIT tốn CPU đúng lúc pod nhận traffic; giới hạn CPU thấp kéo dài warm-up. Biện pháp: readiness chỉ bật sau warm-up (gọi các endpoint chính), đủ CPU lúc khởi động, AppCDS cho phần startup.

**Hỏi nối tiếp:** Deoptimization là gì, khi nào xảy ra? (Giả định của C2 sai, ví dụ một kiểu mới xuất hiện ở call site trước đó chỉ có một kiểu: quay về interpreter rồi biên dịch lại.) OSR là gì? (Thay một vòng lặp đang chạy dở bằng bản đã biên dịch.)

### 6. Vùng nhớ nào là của riêng từng thread, vùng nào dùng chung? Vùng nào ném lỗi gì?

**Ý chính:** riêng: pc register, JVM stack, native method stack (`StackOverflowError` khi sâu quá, `OutOfMemoryError` khi không cấp được stack cho thread mới). Chung: heap (`OutOfMemoryError: Java heap space`), method area mà HotSpot cài bằng Metaspace (`OutOfMemoryError: Metaspace`), run-time constant pool thuộc từng class. Code cache, direct buffer là native memory của HotSpot, ngoài JVMS.

**Hỏi nối tiếp:** PermGen đâu rồi? (Bỏ từ JDK 8, JEP 122: class metadata chuyển sang native memory, string interned và static field sang heap.) Static field nằm ở đâu? (Trong HotSpot hiện đại: trong object `java.lang.Class` trên heap.)

### 7. Service đổi version thư viện, chạy tốt ở local nhưng production ném `NoSuchMethodError`. Bạn điều tra thế nào?

**Ý chính:** đọc chữ ký trong message; tìm jar thật cung cấp class bằng `-Xlog:class+load=info` (hoặc `getProtectionDomain().getCodeSource()`); `javap` jar đó để xác nhận thiếu method; tìm mọi jar chứa class đó trong image; sửa dependency (exclude, đồng bộ BOM) và thêm rule cấm class trùng trong build để lỗi bị chặn lúc CI.

**Hỏi nối tiếp:** Vì sao local chạy được? (Thứ tự class path khác: IDE, layered jar, thư mục `lib` trong image.) Maven chọn version thế nào khi xung đột? ("Nearest wins" theo độ sâu trong cây dependency, nhưng chỉ khi trùng `groupId:artifactId`; hai artifact khác tên cùng chứa một package thì cả hai đều lên class path.)

## Tự kiểm tra {#self-check}

```quiz
q: Class `A` đọc `Config.LIMIT`, với `static final int LIMIT = 10;`. `Config` có `static {}` in ra một dòng. Dòng đó có được in không?
- Có, mọi truy cập static field đều initialize class
- Không, vì `javac` đã chép hằng `10` vào `A`, không có `getstatic` nào tới `Config` *
- Có, nhưng chỉ khi chạy bằng interpreter
- Không, vì `static final` không bao giờ cần `<clinit>`
why: `LIMIT` là constant variable nên được inline lúc biên dịch. Nếu là `static final Integer LIMIT = 10` thì đọc nó là một `getstatic` thật và `<clinit>` chạy.
q: Log có `NoClassDefFoundError: Could not initialize class PaymentConfig`. Việc đầu tiên nên làm là gì?
- Kiểm tra class path, có thể thiếu jar
- Tăng `-Xss`
- Tìm `ExceptionInInitializerError` (hoặc `cause`) đầu tiên: static initializer của `PaymentConfig` đã thất bại trước đó *
- Restart pod, lỗi sẽ tự hết
why: Thông điệp "Could not initialize class" nghĩa là class đã được tìm thấy nhưng `<clinit>` từng ném exception; class bị đánh dấu erroneous và mọi lần dùng sau đều ném lỗi này.
q: `isolated.loadClass("Plugin") == Plugin.class` trả về `false` dù cùng một file `.class`. Vì sao?
- Vì file `.class` được đọc hai lần
- Vì danh tính class lúc chạy là tên cộng defining loader, và hai class do hai loader khác nhau định nghĩa *
- Vì `==` so sánh `Class` không đúng, phải dùng `equals`
- Vì loader `isolated` chưa initialize class
why: JVMS 5.3: run-time class được xác định bởi binary name và defining loader. Ép kiểu giữa hai class này ném `ClassCastException` có ghi rõ tên hai loader.
q: Dòng `29   79 %     4       Warmup::work @ 4 (30 bytes)` của `-XX:+PrintCompilation` nghĩa là gì?
- Method `work` bị deoptimize ở dòng 4
- C1 biên dịch method `work` lần thứ 4
- C2 (tier 4) biên dịch OSR cho vòng lặp tại bytecode index 4 của `work` *
- Method `work` đã chạy 79 lần
why: `%` đánh dấu on-stack replacement, cột `4` là tier (C2), `@ 4` là bytecode index của vòng lặp. 79 là id biên dịch.
q: Service vừa nâng thư viện, chạy được vài giờ rồi ném `NoSuchMethodError` ở một endpoint ít dùng. Điều nào giải thích được vì sao lỗi xuất hiện muộn?
- HotSpot resolve symbolic reference lười: lần đầu lệnh gọi đó chạy mới phát hiện method không tồn tại *
- JIT biên dịch sai method
- GC đã thu hồi method
- Class loader nạp lại class sau vài giờ
why: JVMS cho phép resolve muộn nhưng bắt buộc ném lỗi tại chỗ dùng tham chiếu. HotSpot resolve ở lần thực thi đầu tiên của từng call site.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Tình huống.** Service checkout biên dịch với thư viện `money` bản 2.1 (thêm `Codec.encode(String, boolean)`). Image production còn kèm bản 1.4 đến từ một dependency khác, dưới một tọa độ Maven khác nên không bị loại. Service khởi động bình thường, request đầu tiên gọi API mới thì lỗi. Mô phỏng bằng ba jar (JDK 21.0.12):

```java
package com.shop;

import com.acme.money.Codec;

public class CheckoutApp {
    public static void main(String[] args) {
        System.out.println("checkout started, v1 API works: " + Codec.encode("1.00 EUR"));
        System.out.println(Codec.encode("12.50 EUR", true));
    }
}
```

**Bước 1: đọc lỗi.** `java -cp "checkout.jar;money-1.4.jar;money-2.1.jar" com.shop.CheckoutApp` (trên Linux dùng `:` thay `;`):

```text
checkout started, v1 API works: v1:1.00 EUR
Exception in thread "main" java.lang.NoSuchMethodError: 'java.lang.String com.acme.money.Codec.encode(java.lang.String, boolean)'
	at com.shop.CheckoutApp.main(CheckoutApp.java:8)
```

Hai điều đọc được ngay. Một: class `Codec` **có** (dòng đầu chạy được), chỉ thiếu method có chữ ký `(String, boolean)`: class lúc chạy khác class lúc biên dịch. Hai: lỗi xảy ra ở dòng 8, không phải lúc nạp class: đúng hành vi resolution lười.

**Bước 2: class thật đến từ jar nào.** Thêm `-Xlog:class+load=info` vào lần chạy (ở staging, hoặc tạm thời trên một pod):

```text
[0.043s][info][class,load] com.shop.CheckoutApp source: file:/C:/Users/.../conflict/checkout.jar
[0.044s][info][class,load] com.acme.money.Codec source: file:/C:/Users/.../conflict/money-1.4.jar
java.lang.NoSuchMethodError: 'java.lang.String com.acme.money.Codec.encode(java.lang.String, boolean)'
```

Không restart được thì một dòng log trong code cũng trả lời câu này: `Codec.class.getProtectionDomain().getCodeSource().getLocation()`.

**Bước 3: xác nhận chữ ký.** `javap -cp money-1.4.jar com.acme.money.Codec` rồi tương tự với bản 2.1:

```text
public class com.acme.money.Codec {                       (money-1.4.jar)
  public com.acme.money.Codec();
  public static java.lang.String encode(java.lang.String);
}
public class com.acme.money.Codec {                       (money-2.1.jar)
  public com.acme.money.Codec();
  public static java.lang.String encode(java.lang.String);
  public static java.lang.String encode(java.lang.String, boolean);
}
```

**Bước 4: tìm mọi jar chứa class.** `for f in *.jar; do jar tf "$f" | grep -q "com/acme/money/Codec.class" && echo "$f"; done`:

```text
money-1.4.jar
money-2.1.jar
```

Hai jar cùng định nghĩa một class: application loader lấy bản nằm trước trong class path, bản sau bị bỏ qua hoàn toàn.

**Bước 5: sửa và chặn tái phát.** Loại artifact cũ khỏi dependency (exclusion trong build), rồi kiểm tra lại:

```text
[0.042s][info][class,load] com.acme.money.Codec source: file:/C:/Users/.../conflict/money-2.1.jar
checkout started, v1 API works: v2:1.00 EUR
v2* 12.50 EUR
```

Để lỗi bị chặn ở CI thay vì production: một rule kiểm tra class trùng giữa các jar (ví dụ `banDuplicateClasses` của Maven Enforcer extra rules) và `dependencyConvergence`. Các bước build này không chạy trong ví dụ; phần JVM ở trên đã chạy thật.

**Rút ra.** `NoSuchMethodError`, `NoSuchFieldError`, `AbstractMethodError` gần như luôn là "class path lúc chạy khác lúc biên dịch". Trả lời theo thứ tự: chữ ký nào thiếu → class đến từ jar nào → jar nào khác cũng chứa class đó → vì sao build để cả hai vào.

## Bài tập {#exercises}

1. **Đếm class lúc startup.** Chạy `Hello` với `-Xlog:class+load=info`, đếm tổng số dòng `class,load` và số dòng `shared objects file`. Chạy lại với `-Xshare:off` và so thời gian startup (`Measure-Command` hay `time`). **Làm đúng là:** giải thích được vì sao phần lớn class đến từ CDS archive và CDS rút ngắn bước nào (parse, verify).
2. **Đoán trước rồi chạy.** Viết lại `InitOrder` thêm hai trường hợp: `class Sub extends Parent`, đọc `Sub.parentField` (field khai báo trong `Parent`); và gọi `Class.forName("InitOrder$Config")` (một tham số). Ghi dự đoán dòng nào in ra trước khi chạy. **Làm đúng là:** dự đoán khớp kết quả và trích được điều khoản JVMS 5.5 cho từng dòng (đọc `Sub.parentField` chỉ initialize `Parent`).
3. **Static initializer thất bại.** Tái hiện `ExceptionInInitializerError` rồi `NoClassDefFoundError` như mục Cơ chế, chạy trên JDK 17 và 21. Viết lại `PaymentConfig` để lỗi thiếu biến môi trường làm service **dừng ngay lúc startup** với thông điệp rõ ràng. **Làm đúng là:** không còn logic có thể thất bại trong static initializer, và service không bao giờ ở trạng thái "chạy nhưng class hỏng".
4. **Warm-up.** Chạy `Warmup` với mặc định, `-XX:TieredStopAtLevel=1` và `-Xint`; thêm `-XX:+PrintCompilation`. **Làm đúng là:** bảng ba cột thời gian theo vòng, giải thích được vì sao chỉ C1 warm-up nhanh nhưng vòng ổn định chậm hơn mặc định.
5. **Hai loader.** Chạy `TwoLoaders` (nạp `Plugin` bằng một `URLClassLoader` không có cha rồi ép sang `Plugin` của application loader). **Làm đúng là:** giải thích từng phần của thông điệp `class Plugin cannot be cast to class Plugin (Plugin is in unnamed module of loader 'plugin-loader' @...; Plugin is in unnamed module of loader 'app')`, và nêu cách sửa bằng một interface do loader cha nạp.

## Tài liệu tham khảo {#references}

- [Java Virtual Machine Specification, Java SE 21](https://docs.oracle.com/javase/specs/jvms/se21/html/index.html): chương 2 "The Structure of the Java Virtual Machine", mục 2.5 "Run-Time Data Areas" và 2.6 "Frames".
- [JVMS chương 4 "The class File Format"](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-4.html): mục 4.10 "Verification of class Files".
- [JVMS chương 5 "Loading, Linking, and Initializing"](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html): 5.3 (class loader, defining loader), 5.4.3 (resolution), 5.5 (initialization).
- [Java Language Specification SE 21, chương 12 "Execution"](https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html): mục 12.4.1 "When Initialization Occurs".
- [`ClassLoader` (Java SE 21 API)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ClassLoader.html): mô hình delegation, built-in loader.
- [Java HotSpot VM Performance Enhancements (Java SE 21)](https://docs.oracle.com/en/java/javase/21/vm/java-hotspot-virtual-machine-performance-enhancements.html): tiered compilation, compressed oops, escape analysis.
- [JEP 341: Default CDS Archives](https://openjdk.org/jeps/341) và [JEP 350: Dynamic CDS Archives](https://openjdk.org/jeps/350).
- [JEP 122: Remove the Permanent Generation](https://openjdk.org/jeps/122).
- [`java` command (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html): `-Xlog`, `-Xshare`, `-XX:TieredStopAtLevel`.
- Scott Oaks, _Java Performance_ (2nd ed., O'Reilly 2020): chương 4 "Working with the JIT Compiler".
