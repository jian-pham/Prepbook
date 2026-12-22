# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Một method không phải lúc nào cũng hoàn thành được việc của nó: file không có, database chọn transaction này làm deadlock victim, tham số sai. Exception tách **đường lỗi** khỏi đường bình thường và mang thông tin về lỗi (kiểu, message, nguyên nhân, stack trace) đi ngược call stack tới chỗ đủ ngữ cảnh để xử lý. Câu hỏi của vòng Senior không còn là cú pháp `try`/`catch`, mà là: lỗi nào ném, lỗi nào trả về như kết quả, dịch exception ở ranh giới nào, log ở đâu, retry cái gì, và exception tương tác thế nào với transaction, thread pool, Kafka.

**Thuật ngữ dùng suốt bài.**

- **Throw site** là chỗ ném; **handler** là khối `catch` nhận exception.
- **Propagation** (stack unwinding): exception không được bắt trong method hiện tại thì frame bị bỏ và exception đi tiếp lên caller.
- **Exception translation**: bắt exception của tầng dưới, ném exception của tầng mình. **Chaining**: exception mới giữ exception cũ làm `cause`.
- **Suppressed exception**: exception phụ (thường từ `close()`) được gắn vào exception chính thay vì thay thế nó.
- **Transient** (thử lại có thể thành công: timeout, deadlock victim) và **permanent** (thử lại vẫn hỏng: validation, vi phạm unique key).

### Hierarchy và định nghĩa checked (JLS §11.1.1)

```text
Throwable
 +-- Error                    unchecked   OutOfMemoryError, StackOverflowError,
 |                                        ExceptionInInitializerError, NoClassDefFoundError
 +-- Exception                checked     IOException, SQLException, InterruptedException,
      |                                   TimeoutException, ...
      +-- RuntimeException    unchecked   IllegalArgumentException, IllegalStateException,
                                          NullPointerException, ArithmeticException, ...
```

JLS định nghĩa: **unchecked exception class** là `RuntimeException`, `Error` và mọi subclass của chúng; **checked exception class** là mọi exception class còn lại. JLS §11.2 bắt compiler kiểm tra: nếu thân method hay constructor có thể ném một checked exception, method đó phải bắt nó hoặc khai báo trong `throws`.

Checked là khái niệm **chỉ có ở compiler Java**. Bytecode và JVM không phân biệt: Kotlin, Lombok `@SneakyThrows`, hay mẹo generic dưới đây ném được checked exception mà không khai báo. Chạy thử: `Async.<RuntimeException>sneakyThrow(new IOException(...))` ném ra `java.io.IOException` từ một method không có `throws IOException`.

```java
@SuppressWarnings("unchecked")
static <E extends Throwable> void sneakyThrow(Throwable t) throws E { throw (E) t; }
```

### Bốn thứ một `Throwable` mang theo

| Thành phần | Đặt bằng | Đọc bằng | Ghi chú |
| --- | --- | --- | --- |
| Message | constructor | `getMessage()` | Viết cho người vận hành đọc: có id nghiệp vụ, không có dữ liệu nhạy cảm |
| Cause | constructor `(message, cause)` hoặc `initCause` | `getCause()` | In ra thành `Caused by:` |
| Stack trace | `fillInStackTrace()`, gọi tự động trong constructor | `getStackTrace()` | Phần đắt nhất của một exception |
| Suppressed | `addSuppressed(t)` | `getSuppressed()` | In ra thành `Suppressed:`; try-with-resources tự gọi |

Constructor `protected Throwable(String message, Throwable cause, boolean enableSuppression, boolean writableStackTrace)` cho phép tắt cả suppression lẫn stack trace.

## Cơ chế hoạt động {#mechanism}

### Bytecode: `athrow` và exception table

`try` không thêm lệnh nào vào đường chạy bình thường. Mỗi method có một **exception table**; khi có exception, JVM (JVMS §2.10) tìm dòng đầu tiên trong bảng có khoảng `[from, to)` chứa vị trí đang chạy và `type` khớp; không có thì bỏ frame và lặp lại ở caller. Biên dịch đoạn sau rồi `javap -c` (output rút gọn: bỏ chỉ số constant pool và lệnh `ldc`):

```java
static int parse(String s) {
    try {
        return Integer.parseInt(s);
    } catch (NumberFormatException e) {
        return -1;
    } finally {
        System.out.println("done");
    }
}
```

```text
 0: aload_0
 1: invokestatic  Integer.parseInt
 4: istore_1
 5: getstatic     System.out          <- finally, copy 1 (normal path)
10: invokevirtual println
13: iload_1
14: ireturn
15: astore_1                          <- catch NumberFormatException
16: iconst_m1
17: istore_2
18: getstatic     System.out          <- finally, copy 2 (after catch)
23: invokevirtual println
26: iload_2
27: ireturn
28: astore_3                          <- any other Throwable
29: getstatic     System.out          <- finally, copy 3
34: invokevirtual println
37: aload_3
38: athrow                            <- rethrow
Exception table:
   from    to  target type
       0     5    15   Class java/lang/NumberFormatException
       0     5    28   any
      15    18    28   any
```

Hai điều đọc được: khối `finally` bị **chép** vào cả ba đường ra (nên `finally` dài làm method to ra), và đường lỗi chỉ tốn chi phí khi có exception thật.

### Tạo exception tốn ở đâu

Constructor của `Throwable` gọi `fillInStackTrace()`, đi qua toàn bộ stack của thread hiện tại. Chi phí tỉ lệ với **độ sâu stack**, không phải với `throw`. Đo thô bằng `System.nanoTime()` (không phải JMH, chỉ tin bậc độ lớn) trên JDK 21, tạo exception ở đáy một chuỗi gọi đệ quy:

| Độ sâu stack | `new RuntimeException()` | `writableStackTrace = false` | Không tạo exception (gốc) | `throw` + `catch` qua cả stack |
| --- | --- | --- | --- | --- |
| 10 | 448 ns | 13 ns | 8 ns | 788 ns |
| 100 | 2 554 ns | 85 ns | 77 ns | 5 625 ns |
| 500 | 15 389 ns | 652 ns | 377 ns | 31 054 ns |

Stack trong một request Spring Boot (filter, proxy, AOP) dễ sâu hơn 100 frame. Ném exception cho mỗi dòng sai trong file import 100 000 dòng là thêm hàng trăm millisecond chỉ để chụp stack, chưa kể log.

### Fast throw: exception mất stack trace

HotSpot có tối ưu `OmitStackTraceInFastThrow` (bật mặc định): khi một exception **ngầm** (`NullPointerException`, `ArithmeticException`, `ArrayIndexOutOfBoundsException`, `ClassCastException`, `ArrayStoreException`) bị ném lặp lại từ cùng một chỗ đã được JIT biên dịch, C2 thay nó bằng một exception dựng sẵn, không stack trace, không message. Chạy thử một vòng gọi `s.length()` với `s = null`:

```text
default:
call 1: stack trace length 2, message = Cannot invoke "String.length()" because "<parameter1>" is null
from call 5638: stack trace length 0, message = null

-XX:-OmitStackTraceInFastThrow:
call 1: stack trace length 2, message = Cannot invoke "String.length()" because "<parameter1>" is null
stack trace kept for all 200000 calls
```

Trên production, log đầy `java.lang.NullPointerException` trơn, không một dòng `at ...`: stack trace thật chỉ có ở **lần đầu** lỗi xảy ra sau khi khởi động. Tìm lần đầu đó trong log, hoặc chạy với `-XX:-OmitStackTraceInFastThrow`. Message dài ở dòng đầu là Helpful NullPointerException (JEP 358, bật mặc định từ JDK 15); tên tham số hiện là `<parameter1>` vì chương trình thử biên dịch không có `-g`.

### `finally` và hoàn thành đột ngột (JLS §14.20.2)

`finally` luôn chạy. Nếu chính `finally` kết thúc đột ngột (`return`, `throw`, `break`), kết quả đó **thay thế** kết quả của `try`, kể cả exception đang bay:

```java
static int returnInFinally() {
    try {
        throw new IllegalStateException("lost");
    } finally {
        return 42;           // the exception above disappears
    }
}
```

Chạy thử in `return in finally = 42`; không còn dấu vết nào của `IllegalStateException`.

### try-with-resources (JLS §14.20.3)

JLS định nghĩa try-with-resources một resource bằng phép dịch sang `try`/`catch`/`finally` (rút gọn từ §14.20.3.1):

```java
{
    final R r = expression;
    Throwable primaryExc = null;
    try {
        block
    } catch (Throwable t) {
        primaryExc = t;
        throw t;
    } finally {
        if (r != null) {
            if (primaryExc != null) {
                try { r.close(); }
                catch (Throwable suppressedExc) { primaryExc.addSuppressed(suppressedExc); }
            } else {
                r.close();
            }
        }
    }
}
```

Đọc từ phép dịch:

- Resource `null` là hợp lệ: `close()` bị bỏ qua.
- Body ném E1 và `close()` ném E2: E1 đi ra, E2 nằm trong `E1.getSuppressed()`. Body chạy xong mà `close()` ném: exception của `close()` đi ra.
- Nhiều resource thì lồng nhau: resource mở sau đóng trước.
- Có `catch` hoặc `finally` (extended try-with-resources, §14.20.3.2) thì chúng nằm **ngoài** phép dịch trên: resource đã đóng xong khi `catch` chạy.

Chạy thử hai resource `A`, `B` mà `close()` nào cũng ném, body ném `IOException`:

```text
open A
open B
body
close B
close A
catch: body failed
suppressed: close B failed
suppressed: close A failed
finally
```

Từ Java 9, resource có thể là biến effectively final đã khai báo trước: `try (conn) { ... }`. `ExecutorService` là `AutoCloseable` từ Java 19: `close()` chờ các task xong.

### Đọc một stack trace có cause và suppressed

```java
static void query() throws IOException {
    try (Conn c = new Conn()) {                    // Conn.close() throws "socket reset on close"
        throw new IOException("read timed out");
    }
}
static void loadInvoice(long id) {
    try {
        query();
    } catch (IOException e) {
        throw new IllegalStateException("load invoice " + id, e);
    }
}
```

Output thật của JDK 21:

```text
Exception in thread "main" java.lang.IllegalStateException: load invoice 42
	at Trace.loadInvoice(Trace.java:15)
	at Trace.main(Trace.java:19)
Caused by: java.io.IOException: read timed out
	at Trace.query(Trace.java:8)
	at Trace.loadInvoice(Trace.java:13)
	... 1 more
	Suppressed: java.io.IOException: socket reset on close
		at Trace$Conn.close(Trace.java:4)
		at Trace.query(Trace.java:7)
		... 2 more
```

Nguyên nhân gốc nằm ở `Caused by:` **cuối cùng**, không phải dòng đầu. `... 1 more` nghĩa là các frame còn lại giống frame của exception bao ngoài, JDK lược đi.

### Precise rethrow (JLS §11.2.2)

```java
static void load(boolean fail) throws IOException {   // not "throws Exception"
    try {
        read(fail);                                    // declares IOException only
    } catch (Exception e) {
        log.warn("load failed", e);
        throw e;                                       // compiler knows e can only be IOException here
    }
}
```

Từ Java 7, ném lại một tham số `catch` effectively final thì compiler chỉ tính những checked exception mà khối `try` thực sự ném được. Gán lại `e = new Exception("x")` trước khi ném thì mất tính chất này: javac báo `unreported exception Exception; must be caught or declared to be thrown`.

### Exception khi đi qua thread khác

| Nơi lỗi xảy ra | Caller nhận gì |
| --- | --- |
| `executor.submit(task)` | Không gì cả cho tới khi gọi `future.get()`: lúc đó là `ExecutionException` bọc lỗi thật. Không ai gọi `get()` thì lỗi biến mất |
| `executor.execute(task)` | Thread của pool chết với lỗi đó; `UncaughtExceptionHandler` mặc định in ra stderr |
| `CompletableFuture.join()` | `CompletionException` bọc lỗi thật |
| `CompletableFuture.get()` | `ExecutionException` bọc lỗi thật |
| `exceptionally`, `handle` trên stage phụ thuộc | Thường là `CompletionException`; phải lấy `getCause()` |

Chạy thử: task ném trong `submit` không in gì (`isDone=true`), chỉ `get()` mới lộ ra; `supplyAsync` ném `IllegalStateException` thì `join()` cho `CompletionException cause=IllegalStateException`, `get()` cho `ExecutionException cause=IllegalStateException`, và `exceptionally` nhận `CompletionException`.

### Lỗi trong static initializer

```java
static class Config {
    static final int PORT = Integer.parseInt(System.getProperty("demo.port", "not-a-number"));
}
```

Lần dùng đầu tiên: `java.lang.ExceptionInInitializerError caused by NumberFormatException`. Mọi lần sau: `java.lang.NoClassDefFoundError: Could not initialize class ExceptionsDemo$Config`. Class đã bị đánh dấu khởi tạo thất bại vĩnh viễn trong JVM đó. Trên production, hàng nghìn dòng `NoClassDefFoundError` che mất **một** dòng `ExceptionInInitializerError` đầu tiên chứa nguyên nhân thật.

### `InterruptedException` xóa cờ interrupt

Method chặn (`sleep`, `wait`, `join`, `BlockingQueue.take`) ném `InterruptedException` và **xóa** cờ interrupt của thread. Chạy thử: đặt cờ, gọi `Thread.sleep(10)`, bắt bằng `catch (Exception e)`: `isInterrupted() now = false`. Bắt mà không làm gì nghĩa là yêu cầu dừng (từ `shutdownNow()`, từ hủy request) bị mất. Hai cách đúng: ném tiếp, hoặc `Thread.currentThread().interrupt()` rồi thoát khỏi việc đang làm.

## Khi nào dùng, khi nào không {#when}

| Cách báo lỗi | Dùng khi | Không dùng khi |
| --- | --- | --- |
| Checked exception | Caller gần có thể và nên xử lý, lỗi thuộc về môi trường (`IOException` khi đọc file người dùng chọn) | API được gọi trong lambda, stream; lỗi caller không làm gì được; ranh giới giữa các tầng (rò rỉ `SQLException` lên service) |
| Unchecked exception | Lỗi lập trình, vi phạm điều kiện (`IllegalArgumentException`, `IllegalStateException`), lỗi hạ tầng đã được dịch | Lỗi dự đoán được và xảy ra thường xuyên trong luồng bình thường |
| Kết quả có kiểu (sealed `Result`, danh sách lỗi validation) | Lỗi nghiệp vụ dự đoán được: dòng import sai, rule kiểm tra hóa đơn | Lỗi hiếm, không xử lý được ở caller gần |
| `Optional` | "Không có" là kết quả hợp lệ (`findById`) | Cần biết **vì sao** không có |
| `Error` | Không tự ném; JVM ném | Không bắt để chạy tiếp (trừ để log rồi để process chết) |

Framework hiện đại gần như chỉ dùng unchecked: Spring dịch `SQLException` thành cây `DataAccessException` (có nhánh `TransientDataAccessException` cho lỗi đáng retry), JPA ném `PersistenceException`. Lý do: checked không đi qua được functional interface, và mỗi checked exception mới trong một method public là breaking change cho mọi caller.

Những chỗ trong hệ thống backend mà cách xử lý exception là quyết định thiết kế:

- **Spring `@Transactional`**: theo tài liệu Spring, mặc định chỉ rollback khi gặp `RuntimeException` hoặc `Error`; checked exception ném ra khỏi method transactional **không** gây rollback. Muốn khác thì khai báo rollback rule (`rollbackFor`, `noRollbackFor`).
- **Ranh giới HTTP**: một `@RestControllerAdvice` map exception sang status và body (`ProblemDetail` từ Spring 6), không trả stack trace cho client, gắn correlation id để tra log.
- **Retry và circuit breaker**: chỉ retry lỗi transient. SQLState lớp `40` là transaction rollback (`40001` serialization failure; PostgreSQL dùng `40P01` cho deadlock). Lỗi validation, vi phạm unique key (`23505` trên PostgreSQL), HTTP 4xx thì không retry.
- **Kafka consumer**: message không xử lý được (poison message) đi dead-letter topic sau số lần retry giới hạn; trong Spring Kafka là `DefaultErrorHandler` với `DeadLetterPublishingRecoverer`, và `addNotRetryableExceptions(...)` cho lỗi permanent để không retry vô ích.

## Đánh đổi và giới hạn {#tradeoffs}

| Lựa chọn | Được | Mất |
| --- | --- | --- |
| Checked | Compiler buộc caller nghĩ tới lỗi; lỗi hiện trên signature | Lan qua mọi tầng, không dùng được trong lambda, thêm exception là breaking change |
| Unchecked | Signature gọn, đi qua lambda và proxy | Không thấy trên signature: cần `@throws` trong Javadoc và test |
| Kết quả có kiểu | Rẻ (không stack trace), lỗi là dữ liệu, gom được nhiều lỗi; Java 21 `switch` pattern trên sealed interface kiểm tra đủ nhánh | Dài dòng hơn; không có stack trace để chẩn đoán |
| Exception không stack trace | Rẻ như tạo một object thường (bảng đo ở trên: 85 ns so với 2 554 ns ở độ sâu 100) | Mất thông tin chẩn đoán; chỉ hợp cho lỗi nghiệp vụ dự đoán được |

- **Chi phí log** thường lớn hơn chi phí exception: một stack trace 150 dòng ghi vào log tập trung ở mọi tầng là I/O, tiền lưu trữ và nhiễu khi tìm lỗi. Log **một lần**, ở nơi xử lý cuối cùng.
- **Dịch exception ở mỗi tầng** giữ abstraction (service không biết về `SQLException`) nhưng làm stack trace dài thêm một đoạn `Caused by:` mỗi tầng. Chỉ dịch ở ranh giới có ý nghĩa: infra sang domain, domain sang HTTP.
- **Bắt rộng** (`catch (Exception e)`) ở top-level của một job hay consumer là đúng (để một bản ghi hỏng không giết cả batch); bắt rộng ở giữa logic nghiệp vụ thì nuốt cả `InterruptedException` lẫn lỗi lập trình.

## Lỗi thường gặp {#pitfalls}

### 1. Nuốt exception

**Triệu chứng.** Dữ liệu dở dang, không log nào giải thích; hoặc chỉ có một dòng trên stderr không ai đọc.

**Nguyên nhân.** `catch (Exception e) {}`, `catch (...) { e.printStackTrace(); }`, hoặc `catch` rồi `return null`.

**Cách sửa.** Hoặc xử lý thật (retry, giá trị mặc định có lý do, ghi vào danh sách lỗi), hoặc để exception đi tiếp. Log bằng logger, kèm exception làm tham số cuối để có stack trace.

### 2. Log rồi ném lại ở mọi tầng

**Triệu chứng.** Một lỗi thành năm stack trace trong ELK, ở năm thời điểm lệch nhau vài millisecond; alert đếm lỗi gấp năm lần.

**Nguyên nhân.** `catch (X e) { log.error("...", e); throw e; }` ở repository, service, controller.

**Cách sửa.** Mỗi exception log đúng một lần, ở nơi xử lý cuối (handler toàn cục, top-level của job). Tầng giữa chỉ thêm ngữ cảnh bằng cách bọc: `throw new InvoiceException("post invoice " + id, e)`.

### 3. Mất `cause`

**Triệu chứng.** Log chỉ có `RuntimeException: Connection reset`, không có `Caused by:`, không biết lỗi xảy ra ở câu SQL nào.

**Nguyên nhân.** `throw new RuntimeException(e.getMessage())`, hoặc custom exception không có constructor nhận `cause`.

**Cách sửa.** Luôn truyền `e` làm `cause`; mọi custom exception có constructor `(String message, Throwable cause)`.

### 4. `return` hay `throw` trong `finally`

**Triệu chứng.** Method trả giá trị bình thường dù khối `try` đã ném; chạy thử trả `42`, exception biến mất.

**Nguyên nhân.** JLS §14.20.2: `finally` kết thúc đột ngột thì thay thế kết quả của `try`.

**Cách sửa.** `finally` chỉ dọn dẹp; không `return`, không `throw`. javac có cảnh báo `-Xlint:finally`.

### 5. Tự đóng resource trong `finally` kiểu cũ

**Triệu chứng.** Log báo lỗi đóng connection (`close legacy failed`), trong khi lỗi thật (`body failed`) không còn ở đâu: chạy thử cho `IllegalStateException: close legacy failed, suppressed=0`.

**Nguyên nhân.** Exception từ `close()` trong `finally` thay thế exception của body.

**Cách sửa.** try-with-resources: exception của `close()` thành suppressed của exception chính.

### 6. `@Transactional` commit khi có checked exception, hoặc `UnexpectedRollbackException`

**Triệu chứng.** (a) Method ném `IOException` nhưng dữ liệu đã ghi vẫn được commit. (b) Service ngoài bắt exception của một method `@Transactional` bên trong (cùng transaction), xử lý "êm", rồi lúc commit nhận `UnexpectedRollbackException`.

**Nguyên nhân.** (a) Rollback rule mặc định chỉ tính `RuntimeException` và `Error`. (b) Với propagation `REQUIRED`, hai method chung một physical transaction; method trong ném runtime exception làm transaction bị đánh dấu rollback-only, và tài liệu Spring nói rõ caller ngoài sẽ nhận `UnexpectedRollbackException` khi cố commit.

**Cách sửa.** (a) `@Transactional(rollbackFor = Exception.class)` hoặc dịch sang unchecked. (b) Không "nuốt" lỗi của transaction bên trong; nếu phần trong thật sự độc lập, dùng `REQUIRES_NEW` và chấp nhận hai transaction riêng.

### 7. Nuốt `InterruptedException`

**Triệu chứng.** Shutdown treo, `shutdownNow()` không dừng được task, thread pool không trả thread.

**Nguyên nhân.** `catch (InterruptedException e) {}` hoặc `catch (Exception e)` bao trùm: exception đã xóa cờ interrupt, chạy thử cho `isInterrupted() now = false`.

**Cách sửa.** Ném tiếp, hoặc `Thread.currentThread().interrupt()` rồi thoát.

### 8. Log đầy exception không có stack trace

**Triệu chứng.** Hàng nghìn dòng `java.lang.NullPointerException` không message, không `at ...`.

**Nguyên nhân.** Fast throw của HotSpot (phần Cơ chế): lần chạy thử bắt đầu bỏ stack trace từ lần ném thứ 5638.

**Cách sửa.** Tìm lần xuất hiện đầu tiên sau lần khởi động gần nhất; với dịch vụ hay gặp loại lỗi này, chạy với `-XX:-OmitStackTraceInFastThrow`.

### 9. Lỗi biến mất trong thread pool

**Triệu chứng.** Job "chạy xong" mà không làm gì, không có log lỗi.

**Nguyên nhân.** Task gửi bằng `submit` ném exception; exception nằm trong `Future` mà không ai gọi `get()`.

**Cách sửa.** Gọi `get()` (hay `join()`) và xử lý lỗi; hoặc bọc task bằng try/catch có log; hoặc dùng `execute` cho fire-and-forget để `UncaughtExceptionHandler` nhận lỗi.

### 10. `NoClassDefFoundError` che nguyên nhân thật

**Triệu chứng.** Service lên được nhưng mọi request vào một tính năng đều `NoClassDefFoundError: Could not initialize class ...`.

**Nguyên nhân.** Static initializer của class đó đã ném một lần (`ExceptionInInitializerError`); JVM nhớ và từ chối mọi lần sau.

**Cách sửa.** Tìm `ExceptionInInitializerError` đầu tiên trong log; tránh logic có thể hỏng (đọc cấu hình, kết nối) trong static initializer, đưa vào bean có lifecycle.

## Câu hỏi phỏng vấn {#interview}

### 1. Checked và unchecked khác nhau thế nào? Bạn chọn ra sao?

**Ý chính:** định nghĩa theo JLS §11.1.1 (unchecked là `RuntimeException`, `Error` và subclass; còn lại là checked) và §11.2 (compiler buộc bắt hoặc khai báo). Checked cho lỗi môi trường mà caller gần xử lý được; unchecked cho lỗi lập trình và lỗi hạ tầng đã dịch. Nêu được vì sao Spring và JPA chọn unchecked: lambda, evolution của API, không rò rỉ chi tiết hạ tầng.

**Hỏi nối tiếp:** Checked exception có tồn tại ở mức JVM không? (Không: chỉ compiler kiểm tra; Kotlin và `@SneakyThrows` ném được mà không khai báo.) Thêm một checked exception vào method public có phải breaking change không? (Có, về source: mọi caller phải sửa để compile.)

### 2. try-with-resources đóng resource thế nào khi cả body và `close()` cùng ném?

**Ý chính:** dịch thành `try`/`catch`/`finally` theo JLS §14.20.3.1; đóng theo thứ tự ngược với lúc mở; exception của body là exception chính, exception của `close()` thành suppressed; resource `null` thì bỏ qua `close()`. `catch` và `finally` của câu lệnh chạy sau khi mọi resource đã đóng.

**Hỏi nối tiếp:** Vì sao `try`/`finally` tự viết tệ hơn? (Exception của `close()` thay thế lỗi thật.) `Stream` từ `Files.lines` hay `getResultStream` của JPA có cần try-with-resources không? (Có: chúng giữ file handle hay cursor database.)

### 3. Exception ảnh hưởng tới `@Transactional` của Spring thế nào?

**Ý chính:** mặc định rollback với `RuntimeException` và `Error`, commit với checked exception; đổi bằng `rollbackFor` và `noRollbackFor`. Exception bị bắt bên trong method không gây rollback (proxy không thấy nó). Với `REQUIRED`, method trong ném runtime exception làm transaction rollback-only; caller ngoài nuốt lỗi rồi commit sẽ nhận `UnexpectedRollbackException`.

**Hỏi nối tiếp:** Gọi method `@Transactional` từ chính class đó thì sao? (Self-invocation không đi qua proxy: không có transaction mới, rollback rule của method đó không áp dụng.) Retry lỗi deadlock nên đặt ở đâu? (Bên ngoài transaction: mỗi lần thử là một transaction mới; retry bên trong một transaction đã rollback-only là vô ích.)

### 4. Exception đắt ở đâu? Log production toàn NPE không có stack trace là vì sao?

**Ý chính:** phần đắt là `fillInStackTrace()`, tỉ lệ với độ sâu stack; `try` không tốn gì khi không có exception (exception table). Nêu số đo: vài microgiây ở độ sâu 100, gần như bằng tạo object thường khi tắt stack trace. Log không stack trace là do `OmitStackTraceInFastThrow`; sửa bằng cờ `-XX:-OmitStackTraceInFastThrow` hoặc tìm lần đầu lỗi xảy ra.

**Hỏi nối tiếp:** Có nên dùng exception cho validation khi import một triệu dòng? (Không: trả kết quả có kiểu, gom lỗi; nếu vẫn ném thì exception không stack trace.) Exception dựng sẵn dùng lại (singleton) có vấn đề gì? (Stack trace sai hoặc rỗng; `addSuppressed` trên một instance dùng chung sẽ tích lũy, nên phải tắt suppression.)

### 5. Bạn xử lý `InterruptedException` thế nào?

**Ý chính:** interrupt là yêu cầu dừng có hợp tác. Khi ném `InterruptedException`, JVM đã xóa cờ; nên hoặc ném tiếp, hoặc khôi phục cờ bằng `Thread.currentThread().interrupt()` rồi thoát. Không nuốt; cẩn thận với `catch (Exception e)` vì nó bắt cả `InterruptedException`.

**Hỏi nối tiếp:** Code của bạn không có chỗ nào khai báo `InterruptedException` thì làm sao task dừng được? (Kiểm tra `Thread.currentThread().isInterrupted()` trong vòng lặp dài.) `Future.cancel(true)` làm gì? (Interrupt thread đang chạy task; task không phản ứng với interrupt thì vẫn chạy tiếp.)

### 6. Chiến lược xử lý exception của một service Spring Boot trong hệ thống microservice?

**Ý chính:** dịch ở ranh giới (repository dịch lỗi hạ tầng, service ném lỗi domain có mã lỗi), một `@RestControllerAdvice` map sang HTTP status và `ProblemDetail`, không lộ stack trace ra client, log một lần kèm correlation id, phân loại transient và permanent để retry đúng chỗ, idempotency cho thao tác được retry. Với Kafka: retry giới hạn rồi dead-letter topic, lỗi permanent không retry.

**Hỏi nối tiếp:** Lỗi 4xx từ service khác có retry không? (Không, trừ 408 và 429 khi có `Retry-After`.) Poison message làm partition kẹt thế nào? (Consumer ném mãi ở cùng offset, không commit được, mọi message sau đó trong partition đứng chờ.)

### 7. Exception trong `ExecutorService` và `CompletableFuture` đi đâu?

**Ý chính:** `submit` giữ exception trong `Future` tới khi `get()` (bọc `ExecutionException`); `execute` để thread chết và gọi `UncaughtExceptionHandler`. `CompletableFuture.join()` bọc `CompletionException`, `get()` bọc `ExecutionException`; trong `exceptionally` và `handle` thường nhận `CompletionException`, cần `getCause()`.

**Hỏi nối tiếp:** `handle`, `exceptionally`, `whenComplete` khác nhau thế nào? (`whenComplete` chỉ quan sát, kết quả giữ nguyên; `handle` biến cả kết quả và lỗi thành giá trị mới; `exceptionally` chỉ chạy khi lỗi.) Timeout của một `CompletableFuture` có hủy công việc bên dưới không? (`orTimeout` hoàn thành future bằng `TimeoutException` nhưng không dừng task đang chạy.)

## Tự kiểm tra {#self-check}

```quiz
q: Theo JLS, `java.sql.SQLException` thuộc loại nào?
- Unchecked, vì là lỗi hạ tầng
- Checked, vì là subclass của `Exception` nhưng không thuộc nhánh `RuntimeException` *
- Error
why: Unchecked chỉ gồm `RuntimeException`, `Error` và subclass của chúng; mọi exception class khác là checked, nên compiler buộc bắt hoặc khai báo `throws`.
q: try-with-resources có hai resource A (mở trước) và B. Body ném E1, `close()` của cả hai cùng ném. Caller nhận gì?
- Exception của `A.close()`, vì A đóng sau cùng
- E1, với exception của B rồi A trong `getSuppressed()` *
- E1, còn exception của `close()` bị bỏ
why: Resource đóng theo thứ tự ngược (B trước, A sau); exception của body là exception chính, exception của mỗi `close()` được `addSuppressed` theo thứ tự xảy ra. Chạy thử in đúng `suppressed: close B failed` rồi `suppressed: close A failed`.
q: Method `@Transactional` (cấu hình mặc định) ghi dữ liệu rồi ném `IOException`. Transaction thế nào?
- Rollback, vì có exception
- Commit, vì rollback rule mặc định chỉ tính `RuntimeException` và `Error` *
- Treo tới khi timeout
why: Tài liệu Spring: checked exception ném ra từ method transactional không gây rollback trong cấu hình mặc định; cần `rollbackFor`.
q: Phần nào tốn nhất khi tạo và ném một exception?
- Lệnh `athrow`
- Chụp stack trace trong `fillInStackTrace()`, tỉ lệ với độ sâu stack *
- Khối `try`, kể cả khi không có exception
why: `try` chỉ thêm dòng vào exception table, không tốn gì khi không có lỗi. Đo thô ở độ sâu 100: 2 554 ns có stack trace, 85 ns khi `writableStackTrace = false`.
q: Log production có rất nhiều dòng `java.lang.NullPointerException` không có stack trace. Nguyên nhân khả dĩ nhất?
- Logger cấu hình sai pattern
- HotSpot thay exception ngầm lặp lại bằng một instance dựng sẵn không stack trace (`OmitStackTraceInFastThrow`) *
- NPE không bao giờ có stack trace
why: Sau khi code được JIT biên dịch và lỗi lặp lại nhiều lần (lần chạy thử: từ lần thứ 5638), C2 dùng exception dựng sẵn; tắt bằng `-XX:-OmitStackTraceInFastThrow`.
q: Code bắt `InterruptedException` và chỉ ghi log. Vấn đề là gì?
- Không có vấn đề nếu đã log
- Cờ interrupt đã bị xóa, nên yêu cầu dừng bị mất; phải ném tiếp hoặc gọi lại `interrupt()` *
- `InterruptedException` là unchecked nên không cần bắt
why: Method chặn xóa cờ interrupt khi ném; chạy thử cho `isInterrupted() now = false`. Executor shutdown hay hủy task dựa vào cờ này.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Tình huống.** ERP nhận file sao kê ngân hàng (mỗi dòng: mã giao dịch ngân hàng; số tiền) để đối soát công nợ. Yêu cầu: dòng sai định dạng không được làm hỏng cả file mà phải được liệt kê lại cho kế toán; lỗi database tạm thời (deadlock khi job đối soát khác cùng chạy) thì tự thử lại; lỗi vĩnh viễn (file đã import, trùng `bank_ref`) thì dừng với thông báo rõ và giữ nguyên nguyên nhân gốc; file luôn được đóng.

**Thiết kế.**

1. Dòng sai là lỗi **dự đoán được và thường xuyên**: trả về như dữ liệu (`Rejected`), không ném.
2. `IOException` khi đọc file: dịch sang `UncheckedIOException` ở ranh giới, giữ `cause`.
3. `SQLException`: dịch **một lần** ở ranh giới repository, phân loại transient hay permanent theo kiểu và SQLState.
4. Retry chỉ cho transient, tối đa 3 lần, có backoff; trong Spring, mỗi lần thử là một lời gọi method `@Transactional` riêng, retry nằm ngoài transaction.
5. Bị interrupt trong lúc chờ backoff: khôi phục cờ rồi dừng.

**Code** (repository giả lập JDBC: ném các SQLState cho trước rồi mới thành công):

```java
// ---- results for expected, frequent problems: no exceptions
sealed interface LineResult permits Parsed, Rejected {}
record Parsed(int lineNo, String reference, BigDecimal amount) implements LineResult {}
record Rejected(int lineNo, String reason) implements LineResult {}
record ImportReport(int saved, List<Rejected> rejected) {}

// ---- infrastructure failures, translated once at the repository boundary
static class DataException extends RuntimeException {
    DataException(String message, Throwable cause) { super(message, cause); }
}
static final class TransientDataException extends DataException {
    TransientDataException(String message, Throwable cause) { super(message, cause); }
}
static final class PermanentDataException extends DataException {
    PermanentDataException(String message, Throwable cause) { super(message, cause); }
}

ImportReport importFile(Path file) {
    List<Parsed> parsed = new ArrayList<>();
    List<Rejected> rejected = new ArrayList<>();
    try (BufferedReader in = Files.newBufferedReader(file)) {
        String line;
        int lineNo = 0;
        while ((line = in.readLine()) != null) {
            switch (parse(++lineNo, line)) {          // Java 21: exhaustive over the sealed interface
                case Parsed p -> parsed.add(p);
                case Rejected r -> rejected.add(r);
            }
        }
    } catch (IOException e) {
        throw new UncheckedIOException("read statement " + file.getFileName(), e);
    }
    saveWithRetry(parsed);
    return new ImportReport(parsed.size(), rejected);
}

static LineResult parse(int lineNo, String line) {
    String[] cols = line.split(";", -1);
    if (cols.length != 2 || cols[0].isBlank()) return new Rejected(lineNo, "missing reference");
    try {
        return new Parsed(lineNo, cols[0].strip(), new BigDecimal(cols[1].strip()));
    } catch (NumberFormatException e) {
        return new Rejected(lineNo, "amount '" + cols[1].strip() + "' is not a number");
    }
}

void saveWithRetry(List<Parsed> batch) {
    for (int attempt = 1; ; attempt++) {
        try {
            repository.saveBatch(batch);              // in Spring: one @Transactional call per attempt
            return;
        } catch (SQLException e) {
            DataException translated = translate(e);
            if (!(translated instanceof TransientDataException) || attempt == 3) throw translated;
            System.out.println("attempt " + attempt + " failed (SQLState " + e.getSQLState() + "), retrying");
            backoff(attempt);
        }
    }
}

static DataException translate(SQLException e) {
    String state = e.getSQLState();
    boolean transientFailure = e instanceof SQLTransientException
            || (state != null && state.startsWith("40"));   // class 40: transaction rollback
    return transientFailure
            ? new TransientDataException("save statement lines", e)
            : new PermanentDataException("save statement lines", e);
}

static void backoff(int attempt) {
    try {
        Thread.sleep(50L * attempt);
    } catch (InterruptedException ie) {
        Thread.currentThread().interrupt();          // keep the signal for the caller
        throw new DataException("import interrupted", ie);
    }
}
```

**Chạy thử.** File 5 dòng: `BR-1001;1500000`, `BR-1002;250000.50`, `BR-1003;abc`, `BR-1004;-120000`, `;99`. Lần đầu, repository ném `SQLTransactionRollbackException` với SQLState `40001` rồi thành công; lần hai, repository ném `SQLIntegrityConstraintViolationException` với SQLState `23505`.

```text
attempt 1 failed (SQLState 40001), retrying
saved 3, rejected 2
  line 3: amount 'abc' is not a number
  line 5: missing reference
StatementImport$PermanentDataException: save statement lines
Caused by: java.sql.SQLIntegrityConstraintViolationException: duplicate key (tenant_id, bank_ref)
```

**Đọc kết quả.**

- Hai dòng sai không ném exception nào, nhưng không mất: kế toán nhận danh sách số dòng và lý do. Không tốn stack trace cho lỗi dự đoán được.
- Deadlock được thử lại một lần rồi thành công; người dùng không thấy gì.
- Trùng key là permanent: không retry, exception đi ra mang message của tầng mình và `cause` là lỗi gốc của driver, đúng thứ người trực sự cố cần.
- `BufferedReader` đóng trong mọi trường hợp; nếu cả đọc lẫn đóng cùng lỗi, lỗi đóng nằm trong `getSuppressed()`.
- Trong Spring, phần `translate` đã có sẵn (`SQLExceptionTranslator` sinh `DataAccessException`, nhánh `TransientDataAccessException`); thay vì vòng `for` tự viết, có thể dùng Spring Retry hay Resilience4j với `retryOn` là nhánh transient. Quy tắc không đổi: retry ngoài transaction, chỉ retry lỗi transient, có giới hạn và backoff.

## Bài tập {#exercises}

**Bài 1: phân loại và retry.** Viết `translate(SQLException)` và `saveWithRetry` như trên, kèm unit test: SQLState `40001` hai lần rồi thành công thì lưu được và gọi repository đúng 3 lần; `40P01` ba lần thì ném `TransientDataException` sau đúng 3 lần; `23505` thì ném `PermanentDataException` ngay lần đầu, `getCause()` là `SQLException` gốc.

**Làm đúng là:** test xanh; không có `catch (Exception e)`; `InterruptedException` trong backoff khôi phục cờ (viết thêm một test interrupt thread trước khi gọi và kiểm tra `Thread.interrupted()` là `true` sau khi exception ra ngoài).

```parsons
title: Retry only transient failures
---
for (int attempt = 1; ; attempt++) {
    try {
        repository.saveBatch(batch);
        return;
    } catch (SQLException e) {
        DataException translated = translate(e);                                      // @key
        if (!(translated instanceof TransientDataException) || attempt == 3) throw translated; // @key
        backoff(attempt);                                                             // @key
    }
}
```

**Bài 2: tìm lỗi.** Đoạn sau có năm lỗi xử lý exception. Tìm và sửa.

```java
public Invoice post(long id) throws SQLException {
    Connection con = null;
    try {
        con = dataSource.getConnection();
        Invoice inv = load(con, id);
        Thread.sleep(100);                      // wait for the numbering service
        return inv.post();
    } catch (InterruptedException e) {
        log.warn("interrupted");
    } catch (Exception e) {
        log.error("post failed", e);
        throw new RuntimeException(e.getMessage());
    } finally {
        con.close();
        return null;
    }
}
```

**Làm đúng là:** chỉ ra (1) `return null` trong `finally` nuốt mọi exception và cả giá trị trả về; (2) `con.close()` ném `NullPointerException` khi `getConnection()` thất bại (`con` vẫn là `null`), và exception đó thay thế lỗi chính; (3) `InterruptedException` bị nuốt, cờ bị xóa; (4) mất `cause`; (5) log rồi ném lại. Bản sửa dùng try-with-resources, khôi phục cờ interrupt, bọc với `cause`, không log ở đây.

**Bài 3: tái hiện fast throw.** Chạy chương trình gọi `s.length()` với `s = null` 200 000 lần trong vòng lặp, bắt NPE và in lần đầu tiên `getStackTrace().length == 0`. Chạy lại với `-XX:-OmitStackTraceInFastThrow`.

**Làm đúng là:** thấy được lần chuyển (vài nghìn lần gọi), message thành `null`; với cờ tắt thì stack trace còn cho mọi lần; giải thích vì sao log production chỉ có stack trace đầy đủ ở lần đầu sau khi khởi động.

**Bài 4: rollback rule trong Spring.** Viết integration test (Testcontainers PostgreSQL hoặc H2) cho một service `@Transactional` ghi một dòng rồi ném `IOException`. Chứng minh dòng đó **được commit**. Sửa bằng `rollbackFor` và chứng minh nó bị rollback. Viết thêm trường hợp `UnexpectedRollbackException`: method ngoài `@Transactional` bắt runtime exception của method trong (bean khác, `REQUIRED`).

**Làm đúng là:** ba test xanh, mỗi test kiểm tra số dòng trong bảng sau khi gọi; giải thích được vì sao method trong phải nằm ở bean khác (proxy).

**Bài 5: consumer Kafka không kẹt partition.** Cấu hình Spring Kafka cho consumer hóa đơn: `DefaultErrorHandler` với `DeadLetterPublishingRecoverer` và `FixedBackOff(1000, 3)`; lỗi deserialize và `ValidationException` không retry.

**Làm đúng là:** gửi một message JSON hỏng thì nó vào topic `.DLT` ngay, message sau trong cùng partition vẫn được xử lý; lỗi transient (database tạm thời không kết nối được) được thử 3 lần trước khi vào DLT; log ghi đúng một lần mỗi message lỗi.

## Tài liệu tham khảo {#references}

- [JLS (Java SE 21), chương 11 "Exceptions"](https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html): §11.1.1 các loại exception, §11.2 kiểm tra lúc compile, §11.2.2 precise rethrow.
- [JLS (Java SE 21) §14.20.2 "Execution of try-finally and try-catch-finally"](https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.20.2): `finally` kết thúc đột ngột thay thế kết quả của `try`.
- [JLS (Java SE 21) §14.20.3 "try-with-resources"](https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.20.3): phép dịch của basic và extended try-with-resources.
- [JVMS (Java SE 21) §2.10 "Exceptions"](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.10): exception table và cách JVM tìm handler.
- [Javadoc `Throwable` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Throwable.html): cause, suppressed, constructor tắt stack trace, định dạng `printStackTrace`.
- [Javadoc `CompletableFuture` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html): `CompletionException`, `join` và `get`.
- [JEP 358: Helpful NullPointerExceptions](https://openjdk.org/jeps/358)
- [dev.java · Exceptions](https://dev.java/learn/exceptions/)
- [Spring Framework, "Rolling Back a Declarative Transaction"](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html): rollback rule mặc định, `rollbackFor`.
- [Spring Framework, "Transaction Propagation"](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html): `REQUIRED`, rollback-only và `UnexpectedRollbackException`.
- Joshua Bloch, _Effective Java_ (3rd ed.): chương 10 "Exceptions" (Item 69 "Use exceptions only for exceptional conditions", Item 70 "Use checked exceptions for recoverable conditions and runtime exceptions for programming errors", Item 73 "Throw exceptions appropriate to the abstraction", Item 77 "Don't ignore exceptions"); chương 2, Item 9 "Prefer try-with-resources to try-finally".
- Brian Goetz và cộng sự, _Java Concurrency in Practice_: chương 7 "Cancellation and Shutdown" (§7.1.3 xử lý `InterruptedException`).
