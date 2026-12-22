# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Toán tử `==` trên reference so **identity**: hai biến có trỏ vào cùng một object không. Phần lớn class nghiệp vụ lại cần **equality** theo giá trị: hai object `Money(100, VND)` tạo ở hai nơi là "cùng một số tiền". Thư viện chuẩn không biết ý nghĩa đó. `HashMap`, `TreeSet`, `List.contains`, `stream().distinct()` chỉ gọi `equals`, `hashCode`, `compareTo` của bạn và **tin** rằng ba method này tuân thủ contract. Vi phạm contract không gây lỗi compile, không ném exception: collection âm thầm trả kết quả sai. Vì lỗi nằm ở chỗ code của bạn gặp code thư viện, interviewer Senior hay hỏi sâu chủ đề này.

**Thuật ngữ dùng suốt bài.**

- **Contract**: điều kiện mà Javadoc yêu cầu mọi override phải giữ; code gọi method dựa vào nó để đúng.
- **Identity** (`==`) và **equality** (`equals`): cùng object, và "bằng nhau theo nghĩa của class".
- **Value object**: object chỉ được định nghĩa bởi giá trị các field (`Money`, `InvoiceKey`, `LocalDate`), không có identity riêng.
- **Natural ordering**: thứ tự do `Comparable.compareTo` định nghĩa; **total order** là thứ tự so được mọi cặp phần tử.
- **Immutable**: state quan sát được của object không đổi sau khi constructor chạy xong. **Unmodifiable view**: không sửa được **qua** reference này, nhưng nguồn bên dưới vẫn đổi được.

### Contract của `equals`

Theo Javadoc `Object.equals`, `equals` phải là một **equivalence relation** trên các reference khác `null`:

| Tính chất | Phát biểu | Ví dụ vi phạm thật |
| --- | --- | --- |
| Reflexive | `x.equals(x)` là `true` | Hiếm gặp, trừ khi `equals` so một field `NaN` bằng `==` |
| Symmetric | `x.equals(y)` khi và chỉ khi `y.equals(x)` | Subclass thêm field, `equals` dùng `instanceof` (xem phần Cơ chế) |
| Transitive | `x.equals(y)` và `y.equals(z)` thì `x.equals(z)` | `equals` "gần đúng": hai số tiền lệch nhau không quá 1 đồng là bằng |
| Consistent | Gọi nhiều lần cho cùng kết quả, nếu thông tin dùng trong `equals` không đổi | `java.net.URL.equals` resolve host name qua DNS: kết quả phụ thuộc mạng, và Javadoc ghi rõ đây là blocking operation |
| Non-null | `x.equals(null)` là `false` | `equals` ném `NullPointerException` thay vì trả `false` |

### Contract của `hashCode`

Javadoc `Object.hashCode` đặt ba điều:

1. Trong **một lần chạy** của ứng dụng, gọi nhiều lần trên cùng object phải trả cùng số, nếu thông tin dùng trong `equals` không đổi. Giữa hai lần chạy thì **không** bắt buộc giống nhau.
2. Hai object `equals` nhau **bắt buộc** có cùng `hashCode`.
3. Hai object không `equals` **không** bắt buộc khác `hashCode` (collision là hợp lệ), nhưng khác nhau càng nhiều thì hash table càng nhanh.

Điều 2 là điều hay bị vi phạm nhất. Điều 1 hay bị quên: `hashCode` không phải định danh bền vững. `String.hashCode` có công thức được ghi trong Javadoc nên ổn định, nhưng `Enum.hashCode` và `Object.hashCode` mặc định là identity hash, đổi theo lần chạy. Chạy thử cùng một chương trình, chỉ khác số lần gọi `new Object().hashCode()` trước đó: `POSTED.hashCode()` in ra `1159190947`, `925858445` rồi `523429237`, còn `"POSTED".hashCode()` luôn là `-1929121473`. Một `record` có field enum vì vậy cũng có `hashCode` khác nhau giữa hai pod.

### Contract của `compareTo` và `compare`

Javadoc `Comparable` yêu cầu, với `sgn` là hàm dấu (-1, 0, 1):

- `sgn(x.compareTo(y)) == -sgn(y.compareTo(x))`;
- transitive: `x.compareTo(y) > 0` và `y.compareTo(z) > 0` thì `x.compareTo(z) > 0`;
- `x.compareTo(y) == 0` thì `sgn(x.compareTo(z)) == sgn(y.compareTo(z))` với mọi `z`;
- `x.compareTo(null)` nên ném `NullPointerException` (khác `equals(null)` trả `false`).

Ordering gọi là **consistent with equals** khi `x.compareTo(y) == 0` có cùng giá trị boolean với `x.equals(y)` cho mọi cặp. Javadoc "strongly recommended" nhưng không bắt buộc, và tự nêu ngoại lệ nổi tiếng: `BigDecimal` coi `4.0` và `4.00` là bằng nhau khi so thứ tự nhưng khác nhau khi `equals`. `Comparator.compare` có contract tương tự. Javadoc `TreeSet` nói rõ hậu quả: sorted set vẫn chạy đúng theo ordering của nó, nhưng **không còn tuân theo contract của `Set`** (vốn định nghĩa bằng `equals`).

### Immutability và Java Memory Model

Một class immutable khi mọi state quan sát được cố định từ lúc constructor xong. JLS §17.5 cho field `final` một bảo đảm riêng: object được coi là khởi tạo xong khi constructor kết thúc; thread nào chỉ thấy reference **sau** thời điểm đó thì chắc chắn thấy giá trị đã khởi tạo của các field `final`, kể cả khi reference được truyền qua một data race (không `volatile`, không lock). Field thường không có bảo đảm này.

## Cơ chế hoạt động {#mechanism}

### Ai gọi method nào

| Cấu trúc hay API | Method được gọi | Contract sai thì |
| --- | --- | --- |
| `HashMap`, `HashSet`, `ConcurrentHashMap`, `stream().distinct()` | `hashCode`, rồi `==` hoặc `equals` trong cùng bucket | `get` trả `null`, `Set` chứa duplicate |
| `TreeMap`, `TreeSet`, `ConcurrentSkipListMap` | Chỉ `compareTo` hoặc `compare`, **không bao giờ** `equals` | Phần tử bị "nuốt", hoặc duplicate theo nghĩa `equals` |
| `List.contains`, `indexOf`, `remove(Object)`, `List.equals` | Chỉ `equals` | Không tìm thấy phần tử đang có |
| `List.sort`, `Collections.sort`, `Arrays.sort` (object) | `compare` (TimSort) | Thứ tự sai, hoặc `IllegalArgumentException` |
| JUnit `assertEquals`, AssertJ `isEqualTo` | `equals` | Test fail với hai giá trị "trông như nhau" |

`HashMap.get` của JDK 21 (`getNode`) lọc bằng hash trước, rồi mới gọi `equals`:

```text
get(key)
  hash  = h ^ (h >>> 16), h = key.hashCode()
  first = table[(n - 1) & hash]                  only ONE bucket is searched
  for each node e in the bucket:
      if e.hash == hash                          cheap int filter
         && (e.key == key || key.equals(e.key))  identity shortcut, then equals
          return e
  return null
```

Hai key `equals` nhau mà khác `hashCode` thì thường rơi vào hai bucket khác nhau; kể cả khi trùng bucket, phép so `e.hash == hash` đã loại node trước khi `equals` được gọi. Vì vậy điều 2 của contract `hashCode` không phải lời khuyên: nó là điều kiện để `HashMap` tìm thấy key.

### `equals` và `hashCode` chuẩn cho một class `final`

```java
public final class InvoiceKey {
    private final long tenantId;
    private final String number;

    public InvoiceKey(long tenantId, String number) {
        this.tenantId = tenantId;
        this.number = Objects.requireNonNull(number);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;                       // fast path, also gives reflexivity
        if (!(o instanceof InvoiceKey other)) return false; // also false for null
        return tenantId == other.tenantId && number.equals(other.number);
    }

    @Override
    public int hashCode() {
        return 31 * Long.hashCode(tenantId) + number.hashCode(); // exactly the fields used by equals
    }
}
```

- So field primitive bằng `==`, trừ `float` và `double`: dùng `Float.compare`, `Double.compare` để `NaN` bằng chính nó và `-0.0` khác `0.0`. Field reference có thể `null` dùng `Objects.equals`; array dùng `Arrays.equals`.
- `hashCode` dùng **đúng** tập field của `equals`, không thêm. Bớt thì được (vẫn đúng contract, chỉ nhiều collision hơn).
- `31` là số nguyên tố lẻ, và `31 * i` JIT đổi được thành `(i << 5) - i`. `Objects.hash(a, b)` gọn hơn nhưng mỗi lần gọi tạo một `Object[]` và box các primitive: không sao ở code thường, đáng tránh trên hot path.
- Class immutable có thể cache hash vào field (như `String`, có thêm cờ `hashIsZero` từ JDK 13 để không tính lại khi hash đúng bằng 0).

### `getClass()` hay `instanceof`

```java
class Point {
    final int x, y;                                  // constructor and hashCode omitted
    @Override public boolean equals(Object o) {
        return o instanceof Point p && p.x == x && p.y == y;
    }
}
class ColorPoint extends Point {
    final String color;
    @Override public boolean equals(Object o) {
        return o instanceof ColorPoint cp && super.equals(cp) && cp.color.equals(color);
    }
}
```

Chạy thử với `p = new Point(1, 2)` và `cp = new ColorPoint(1, 2, "RED")`: `p.equals(cp)=true cp.equals(p)=false`. Symmetry bị phá. Effective Java (Item 10) kết luận: không có cách nào kế thừa một class instantiable, thêm một field giá trị mà vẫn giữ contract `equals`. Ba lựa chọn:

| Cách | Ưu | Nhược |
| --- | --- | --- |
| `getClass() != o.getClass()` | Symmetric khi có subclass | Phá Liskov: subclass không thêm field gì vẫn không bằng superclass. Hỏng với proxy của Hibernate (proxy là subclass sinh ra lúc chạy) |
| `instanceof` + class `final` | Đơn giản, đúng | Không kế thừa được |
| Composition (`ColorPoint` chứa một `Point`) hoặc `record` | Không còn câu hỏi về subclass | Thêm một tầng truy cập |

Với JPA entity, các ví dụ trong Hibernate User Guide (mục "Implementing equals() and hashCode()") dùng `instanceof`. Lý do thực tế là proxy: `getClass()` của một reference lazy trả class proxy sinh lúc chạy, nên so `getClass()` cho "khác nhau" giữa một entity và proxy của chính nó.

### `record` sinh `equals` và `hashCode` thế nào

Javadoc `java.lang.Record`: `equals` sinh ngầm trả `true` khi tham số là instance của **cùng record class** và từng component bằng nhau: component reference so bằng `Objects.equals`, component primitive so bằng `compare` của wrapper (`Double.compare` cho `double`). Thuật toán của `hashCode` **không được đặc tả** và có thể đổi giữa các phiên bản. Bên trong, javac không sinh code so từng field; nó sinh một lệnh `invokedynamic` trỏ tới `java.lang.runtime.ObjectMethods`, method thật được tạo lúc chạy.

Hệ quả, chạy thử trên JDK 21:

```text
record Rate(double value)    new Rate(NaN).equals(new Rate(NaN))   -> true   (NaN == NaN is false)
                             new Rate(0.0).equals(new Rate(-0.0))  -> false  (0.0 == -0.0 is true)
record Doc(byte[] bytes)     new Doc(new byte[]{1}).equals(new Doc(new byte[]{1}))  -> false
```

Record chỉ **shallow immutable**: field `final`, nhưng một component `List` hay array vẫn sửa được từ bên ngoài. Compact constructor là chỗ chuẩn hóa và copy:

```java
record InvoiceRef(String tenantId, String number, List<String> tags) {
    InvoiceRef {
        Objects.requireNonNull(tenantId, "tenantId");
        number = number.strip().toUpperCase(Locale.ROOT); // normalize before equals ever sees it
        tags = List.copyOf(tags);                          // defensive copy, also rejects null elements
    }
}
```

`Locale.ROOT` không phải chi tiết thừa: với locale tiếng Thổ Nhĩ Kỳ, `"inv".toUpperCase(...)` cho chữ đầu là `U+0130` (chữ I có chấm), nên chuỗi kết quả không `equals("INV")`. Key chuẩn hóa theo locale mặc định của máy là key khác nhau giữa các server.

### Comparator viết đúng

```java
Comparator<Invoice> byDue = Comparator
        .comparing(Invoice::dueDate, Comparator.nullsLast(Comparator.naturalOrder()))
        .thenComparing(Invoice::amount, Comparator.reverseOrder())
        .thenComparingLong(Invoice::id);              // tie-breaker: consistent with equals
```

Không viết `(a, b) -> a - b`. Chạy thử: comparator đó trả `2147483647` cho cặp `(Integer.MIN_VALUE, 1)` (overflow, dấu sai), trong khi `Integer.compare` trả `-1`; sort `[1, MIN_VALUE, 0]` bằng nó cho `[0, 1, -2147483648]`.

Comparator phá contract còn có thể làm TimSort ném exception. Chạy thử một comparator "gần đúng" (hai số lệch nhau không quá 1 là bằng, nên không transitive) trên 5 000 số ngẫu nhiên: `IllegalArgumentException: Comparison method violates its general contract!`. Lỗi chỉ hiện khi dữ liệu đủ lớn và đúng kiểu, nên test với vài phần tử luôn qua.

### Immutable và an toàn khi chia sẻ giữa các thread

```text
Thread A                                      Thread B
m = new Money(amount, VND)
  write amount   (final)
  write currency (final)
  write cachedFx (not final)
  -- constructor ends: final fields frozen --
shared = m       (plain field, a data race)   Money x = shared;
                                              x.amount    -> guaranteed initialized (JLS 17.5)
                                              x.cachedFx  -> may still read null
```

Bảo đảm của JLS §17.5 mất khi `this` **escape** trong constructor (đăng ký listener, `executor.submit(this::run)`, gán `this` vào field static): thread khác có thể thấy object trước khi constructor xong.

Immutable phải **sâu**: field `final` trỏ tới một `ArrayList` vẫn để lộ state thay đổi được. Chạy thử:

```text
backing = [a];  view = Collections.unmodifiableList(backing);  copy = List.copyOf(backing)
backing.add("b")
view = [a, b]     copy = [a]
List.copyOf(List.of("x")) == the same instance  -> true   (already unmodifiable: no copy)
List.copyOf(Arrays.asList("a", null))            -> NullPointerException
```

Công thức của một class immutable: class `final` (hoặc constructor private), mọi field `private final`, không setter, copy phòng thủ khi **nhận vào** và khi **trả ra** collection hay array mutable, method "thay đổi" trả object mới, và `this` không escape trong constructor. Dùng kiểu immutable sẵn có (`LocalDate`, `Instant`, `BigDecimal`, `List.copyOf`) thay vì `Date`, `ArrayList`.

## Khi nào dùng, khi nào không {#when}

| Loại class | `equals` / `hashCode` | Lý do |
| --- | --- | --- |
| Value object: `Money`, `InvoiceKey`, DTO, event Kafka, config | Theo giá trị; ưu tiên `record` | Hai bản cùng giá trị là một; dùng làm key và so trong test |
| JPA entity | Theo business key bất biến, hoặc theo `id` với `hashCode` hằng số theo class, hoặc **không** override | `id` tự sinh là `null` trước `persist` (xem Lỗi thường gặp) |
| Service, repository, connection, thread, lock | Không override (giữ identity) | Hai service "giống nhau" vẫn là hai thứ khác nhau |
| Aggregate mutable đang được sửa | Identity hoặc `id`; không bỏ vào `HashSet` trong khi sửa | Hash đổi theo field là mất phần tử |
| Có một thứ tự hiển nhiên (`LocalDate`, số phiên bản, `BigDecimal`) | Implement `Comparable` | Natural ordering dùng được ở mọi nơi |
| Nhiều cách sắp xếp (hóa đơn theo hạn, theo số tiền) | `Comparator` riêng cho từng cách, không `Comparable` | Không có "thứ tự tự nhiên" |

Ba cách hiện thực value object:

| Cách | Hợp khi | Cần biết |
| --- | --- | --- |
| `record` (Java 16+) | DTO, key, event, kết quả query | Không kế thừa được; mọi component lộ ra qua accessor; shallow immutable. Entity không làm record được (JPA cần constructor không tham số và field đổi được); record hợp làm DTO projection |
| Class `final` viết tay | Cần ẩn field, cache hash, API khác accessor | Dễ quên cập nhật `equals` khi thêm field; nên có test kiểu EqualsVerifier |
| Lombok `@Value` | Codebase đã dùng Lombok | Tương đương class `final` viết tay. Riêng `@Data` và `@EqualsAndHashCode` mặc định **không** dùng cho entity |

Ba chiến lược cho JPA entity:

| Chiến lược | Đúng khi | Giá phải trả |
| --- | --- | --- |
| Business key (`tenantId` + số hóa đơn) | Key thật sự bất biến và có từ lúc tạo object | Phải chắc key không bao giờ đổi |
| `id`: `equals` khi hai `id` khác `null` và bằng nhau; `hashCode` trả `getClass().hashCode()` | Không có business key tốt | Mọi entity cùng class chung một bucket; ổn vì collection của một aggregate thường nhỏ |
| Không override | Không bao giờ trộn entity từ nhiều persistence context trong một `Set` | Hibernate đã bảo đảm một row là một instance trong cùng session |

## Đánh đổi và giới hạn {#tradeoffs}

- **Chi phí của immutable.** Mỗi lần "sửa" là một object mới. Allocation ở young generation rẻ (tăng một pointer trong TLAB), và object sống ngắn chết rẻ; escape analysis của JIT còn có thể bỏ hẳn allocation. Đắt thật khi state lớn: copy một `List` 100 000 phần tử cho mỗi thay đổi là O(n). Khi đó giữ state mutable nhưng chỉ một thread sở hữu, hoặc dùng builder rồi "đóng băng" một lần.
- **Chi phí của `hashCode`.** `Objects.hash` cấp phát mỗi lần gọi; `hashCode` tính trên field `String` dài tính lại toàn chuỗi nếu không cache (`String` tự cache, class của bạn thì không). Key nằm trong map lớn và được tra liên tục thì nên tính một lần trong constructor.
- **Chất lượng hash.** `hashCode` chỉ dựa trên field ít giá trị (`tenantId`, `status`) là đúng contract nhưng dồn key vào vài bucket; bài HashMap đo được tra 20 000 key chậm hơn hàng trăm lần vì đúng lỗi này.
- **Thứ tự so field trong `equals`.** So field rẻ và hay khác nhau trước (một `long`), field đắt sau (một `String` dài, một collection).
- **Comparator.** `comparing(Invoice::id)` với `id` kiểu `long` box mỗi lần so; `comparingLong`, `comparingInt` tránh được.
- **Consistent with equals hay không.** Comparator chỉ theo `dueDate` là hợp lệ cho `List.sort` (chỉ cần thứ tự), nhưng sai cho `TreeSet` và `TreeMap` (chúng dùng `compare == 0` làm "trùng"). Câu hỏi đúng là "comparator này sẽ được dùng ở đâu".

## Lỗi thường gặp {#pitfalls}

Mọi số liệu dưới đây là output của chương trình chạy thử trên JDK 21.

### 1. Override `equals` mà không override `hashCode`

**Triệu chứng.** `map.put(new NoHash("INV-1"), "paid")` rồi `map.get(new NoHash("INV-1"))` trả `null`; `HashSet` chứa hai object `equals` nhau in ra `size 2`. Cache không bao giờ hit, dedupe không dedupe.

**Nguyên nhân.** `hashCode` vẫn là identity hash của `Object`: hai key bằng nhau có hash khác nhau, nên `HashMap` tìm ở bucket khác hoặc bị phép so `e.hash == hash` loại trước khi gọi `equals`.

**Cách sửa.** Luôn override cả hai, trên cùng tập field; tốt nhất dùng `record`. Thêm test: hai object bằng nhau phải tìm thấy nhau trong `HashSet`.

### 2. Sửa field dùng trong `hashCode` khi object đang nằm trong `HashSet`

**Triệu chứng.** Sau khi đổi `k.code` từ `"A"` sang `"B"`: `contains(k)` là `false`, `remove(k)` là `false`, `size` vẫn là `1`. Entry mồ côi nằm đó tới khi set bị bỏ: một kiểu memory leak.

**Nguyên nhân.** Entry nằm ở bucket tính từ hash cũ; mọi lần tìm sau tính hash mới và nhìn sai bucket.

**Cách sửa.** Key phải immutable. Nếu buộc phải đổi: `remove` trước, sửa, rồi `add` lại.

### 3. `equals(Invoice o)` là overload, không phải override

**Triệu chứng.** `List.of(new Overload("X")).contains(new Overload("X"))` là `false`. Gọi trực tiếp thì lạ hơn: `a.equals((Object) b)` là `false` nhưng `a.equals((Overload) b)` là `true`.

**Nguyên nhân.** Method `equals(Overload)` có signature khác `equals(Object)`. Collection gọi `equals(Object)`, vẫn là bản của `Object` (so identity). Compiler chọn overload theo kiểu **tĩnh** của tham số.

**Cách sửa.** Tham số luôn là `Object`, luôn có `@Override`: compiler báo lỗi ngay nếu signature sai.

### 4. Comparator không consistent với `equals` trong `TreeSet`

**Triệu chứng.** Ba hóa đơn, hai cái cùng hạn 2026-01-31, bỏ vào `new TreeSet<>(Comparator.comparing(Invoice::dueDate))`: `size 2`. Một hóa đơn biến mất khỏi danh sách nhắc nợ mà không log nào báo.

**Nguyên nhân.** `TreeSet` coi `compare == 0` là trùng và bỏ phần tử thứ hai.

**Cách sửa.** Thêm tie-breaker tới khi comparator phân biệt được mọi phần tử khác nhau: `.thenComparingLong(Invoice::id)` cho `size 3`.

### 5. `id` tự sinh nằm trong `hashCode` của entity

**Triệu chứng.** Entity mới bỏ vào `HashSet` (ví dụ `order.getLines().add(line)` với `Set`), sau `persist` thì `contains(line)` là `false`; chạy thử: `contains after id assigned = false, size 1`. Hibernate có thể xóa nhầm hoặc chèn trùng phần tử của collection.

**Nguyên nhân.** Lúc `add`, `id` là `null` nên hash là 0; `persist` gán `id = 42`, hash đổi, entry nằm sai bucket (giống lỗi 2).

**Cách sửa.** Dùng business key bất biến, hoặc `hashCode` hằng số theo class và `equals` chỉ đúng khi `id` khác `null` (bảng ở phần Khi nào dùng).

### 6. Lombok `@Data` trên entity có quan hệ hai chiều

**Triệu chứng.** `StackOverflowError` trong `hashCode` hay `toString`; hoặc gọi `hashCode` kích hoạt lazy loading, sinh thêm query hay `LazyInitializationException` ngoài transaction.

**Nguyên nhân.** `@Data` sinh `equals`, `hashCode`, `toString` trên **mọi** field, kể cả `Order.lines` và `OrderLine.order`: hai bên gọi nhau vô hạn, và chạm vào collection lazy.

**Cách sửa.** Với entity: `@Getter`, `@Setter` riêng; `@EqualsAndHashCode(onlyExplicitlyIncluded = true)` chỉ trên business key; `@ToString.Exclude` cho mọi association.

### 7. Dùng `hashCode` như định danh lưu ra ngoài JVM

**Triệu chứng.** Chia shard hay chọn worker bằng `key.hashCode() % n`, lưu kết quả vào database hay dùng ở nhiều pod: cùng một key về hai shard khác nhau.

**Nguyên nhân.** Contract chỉ bảo đảm `hashCode` ổn định **trong một lần chạy**. Enum và object không override `hashCode` dùng identity hash; record có field enum cũng vậy (xem phần Vấn đề và định nghĩa).

**Cách sửa.** Hash trên dạng byte ổn định của key (Kafka làm vậy: murmur2 trên key đã serialize), hoặc dùng `String` hay số do bạn định nghĩa.

### 8. Class "immutable" bị lộ state

**Triệu chứng.** Một DTO "immutable" đổi giá trị sau khi đã gửi vào cache; event Kafka đã publish bị sửa ở nơi khác.

**Nguyên nhân.** Getter trả thẳng `List` nội bộ; constructor lưu `List` của caller không copy; field kiểu `Date` (mutable); hoặc `Collections.unmodifiableList` trên list mà caller vẫn giữ.

**Cách sửa.** `List.copyOf` khi nhận vào (một lần, rồi trả ra thẳng vì đã unmodifiable), kiểu `java.time` thay `Date`, và không để `this` escape trong constructor.

## Câu hỏi phỏng vấn {#interview}

### 1. Override `equals` mà quên `hashCode` thì chuyện gì xảy ra? Giải thích ở mức `HashMap`

**Ý chính:** phá điều 2 của contract `hashCode`. `HashMap.get` tính hash, nhìn **một** bucket, lọc theo `e.hash == hash` rồi mới gọi `equals`; key bằng nhau nhưng hash khác thì không bao giờ tới được `equals`. Hậu quả: `get` trả `null`, `HashSet` chứa duplicate, cache không hit. Không có exception nào.

**Hỏi nối tiếp:** Ngược lại, override `hashCode` mà không `equals`? (Key bằng nhau về giá trị vẫn là hai key vì `equals` so identity; vẫn duplicate.) `hashCode` trả hằng số có đúng contract không? (Đúng, nhưng mọi key chung một bucket: tra cứu thành O(log n) nếu key `Comparable` và bucket đã treeify, O(n) nếu không.)

### 2. `getClass()` hay `instanceof` trong `equals`?

**Ý chính:** `instanceof` cho phép subclass bằng superclass, nhưng phá symmetry khi subclass thêm field (`p.equals(cp)` đúng, `cp.equals(p)` sai). `getClass()` giữ symmetry nhưng phá Liskov và hỏng với proxy. Không có cách nào kế thừa class instantiable, thêm field giá trị mà vẫn giữ contract; lời giải thực tế là class `final`, `record`, hoặc composition.

**Hỏi nối tiếp:** Entity Hibernate dùng cái nào? (`instanceof`, vì proxy là subclass sinh lúc chạy.) Abstract class làm base cho value object thì sao? (Class abstract không có instance nên không có cặp superclass/subclass nào để so; thêm field ở subclass vẫn an toàn nếu `equals` nằm ở subclass `final`.)

### 3. Vì sao `new BigDecimal("1.0")` và `new BigDecimal("1.00")` cho kết quả khác nhau trong `HashSet` và `TreeSet`?

**Ý chính:** `BigDecimal.equals` so cả giá trị và scale (`[10, 1]` khác `[100, 2]`), `compareTo` chỉ so giá trị. Natural ordering của `BigDecimal` không consistent with equals (Javadoc `Comparable` nêu đúng ví dụ này). `HashSet` dùng `equals` nên giữ 2 phần tử, `TreeSet` dùng `compareTo` nên giữ 1; chạy thử in ra `HashSet=2 TreeSet=1`.

**Hỏi nối tiếp:** Thiết kế `Money` thế nào để không gặp lỗi này? (Chuẩn hóa scale theo `Currency.getDefaultFractionDigits()` trong constructor, rồi `equals` của `BigDecimal` là đủ.) So hai số tiền trong test? (`compareTo == 0`, hoặc AssertJ `isEqualByComparingTo`.)

### 4. Làm sao để một class thật sự immutable, và vì sao điều đó quan trọng với concurrency?

**Ý chính:** class `final`, field `private final`, không setter, copy phòng thủ cả chiều vào lẫn chiều ra, method "sửa" trả object mới, `this` không escape. Lợi ích: thread-safe không cần lock, làm key an toàn, cache và chia sẻ tự do. JLS §17.5: field `final` được thấy đúng giá trị khởi tạo bởi mọi thread nhận reference sau khi constructor xong, kể cả khi reference đi qua data race.

**Hỏi nối tiếp:** `Collections.unmodifiableList` khác `List.copyOf` thế nào? (View so với copy: list gốc đổi thì view đổi theo.) Field `final` kiểu `ArrayList` có làm class immutable không? (Không: reference cố định, nội dung vẫn đổi.)

### 5. Bạn viết `equals` và `hashCode` cho JPA entity thế nào?

**Ý chính:** nêu được vấn đề: `id` tự sinh là `null` trước `persist`, nên `hashCode` theo `id` đổi giá trị khi entity đang nằm trong `Set`. Ba chiến lược: business key bất biến; `id` kèm `hashCode` hằng số theo class; hoặc không override và dựa vào bảo đảm "một row, một instance" trong persistence context. Dùng `instanceof` vì proxy.

**Hỏi nối tiếp:** Lombok `@Data` trên entity có vấn đề gì? (Đệ quy qua quan hệ hai chiều, chạm lazy collection.) `hashCode` hằng số có làm `Set<OrderLine>` chậm không? (Mọi phần tử chung bucket, nhưng collection của một aggregate thường vài chục phần tử; với tập lớn thì đó là dấu hiệu nên dùng business key.)

### 6. `record` sinh `equals` và `hashCode` thế nào? Hạn chế?

**Ý chính:** cùng record class và mọi component bằng nhau; reference so bằng `Objects.equals`, primitive bằng `compare` của wrapper (nên `NaN` bằng `NaN`, `0.0` khác `-0.0`). Thuật toán `hashCode` không đặc tả. Hiện thực qua `invokedynamic` và `ObjectMethods`. Hạn chế: shallow immutable, array so theo reference, không kế thừa.

**Hỏi nối tiếp:** Record có component `List` thì làm gì? (`List.copyOf` trong compact constructor.) Có override `equals` của record được không? (Được, nhưng phải giữ đúng contract; thường là dấu hiệu record đang chứa thứ không phải giá trị.)

### 7. Production thỉnh thoảng ném "Comparison method violates its general contract!". Bạn tìm nguyên nhân ở đâu?

**Ý chính:** TimSort phát hiện comparator không nhất quán. Nguyên nhân hay gặp: so bằng phép trừ bị overflow; so "gần đúng" (không transitive); comparator đọc field mà thread khác đang sửa trong lúc sort; `compare` dựa vào `double` có `NaN` bằng `<` và `>`. Lỗi chỉ hiện với dữ liệu đủ lớn và đúng thứ tự, nên test nhỏ không bắt được.

**Hỏi nối tiếp:** Có nên bật `-Djava.util.Arrays.useLegacyMergeSort=true` để "hết lỗi" không? (Không: chỉ giấu lỗi, thứ tự vẫn sai.) Test comparator thế nào? (Property-based test kiểm tra sign-symmetry và transitivity trên dữ liệu ngẫu nhiên.)

## Tự kiểm tra {#self-check}

```quiz
q: Một class override `equals` (so theo `code`) nhưng không override `hashCode`. `map.put(new K("A"), 1)` rồi `map.get(new K("A"))` trả gì?
- `1`, vì hai key `equals` nhau
- Gần như chắc chắn `null` *
- Ném `IllegalStateException`
why: `hashCode` vẫn là identity hash nên hai key có hash khác nhau; `HashMap` nhìn sai bucket hoặc loại node bằng phép so `e.hash == hash` trước khi gọi `equals`.
q: `TreeSet` dùng method nào để quyết định hai phần tử là trùng?
- `equals`
- `hashCode` rồi `equals`
- `compareTo` hoặc `compare` của comparator *
why: Sorted collection chỉ dùng ordering; `compare == 0` là trùng. Vì vậy comparator không consistent with equals làm `TreeSet` nuốt phần tử.
q: `record Rate(double value)`. `new Rate(Double.NaN).equals(new Rate(Double.NaN))` là gì?
- `false`, vì `NaN == NaN` là `false`
- `true`, vì component primitive được so bằng `Double.compare` *
- Ném `ArithmeticException`
why: Javadoc `Record.equals`: component primitive so bằng `compare` của wrapper class. `Double.compare(NaN, NaN)` là 0; ngược lại `0.0` và `-0.0` thành khác nhau.
q: Vì sao `hashCode` của một entity không nên dựa vào `id` do database sinh?
- Vì `id` kiểu `Long` hash chậm
- Vì `id` là `null` trước `persist` rồi đổi, nên entity đang nằm trong `HashSet` bị lạc bucket *
- Vì Hibernate cấm đọc `id` trong `hashCode`
why: Hash đổi khi object đang ở trong set: `contains` trả `false`, giống lỗi key mutable. Chạy thử cho `contains after id assigned = false, size 1`.
q: `List<String> view = Collections.unmodifiableList(backing)`, sau đó `backing.add("b")`. `view` thế nào?
- Không đổi, vì là bản copy
- Thấy cả `"b"`, vì chỉ là view của `backing` *
- Ném `UnsupportedOperationException` khi đọc
why: Unmodifiable view chỉ chặn sửa **qua** nó. Cần bản copy thật thì `List.copyOf`.
q: Comparator `(a, b) -> a - b` sai ở đâu?
- Chậm hơn `Integer.compare`
- Overflow khi hai số trái dấu và lớn, nên dấu kết quả sai *
- Không sai, chỉ khó đọc
why: `Integer.MIN_VALUE - 1` tràn thành `2147483647`: comparator nói MIN_VALUE lớn hơn 1. Sort bằng nó cho `[0, 1, -2147483648]`.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Tình huống.** ERP đa tenant có job nhắc nợ chạy mỗi sáng. Job lấy hóa đơn quá hạn từ hai nguồn: query database (phân trang bằng offset, nên khi dữ liệu thay đổi giữa hai trang thì một dòng có thể xuất hiện hai lần) và event Kafka "hóa đơn chuyển sang quá hạn" (at-least-once, nên có duplicate; một hệ thống nguồn còn gửi số hóa đơn chữ thường kèm dấu cách). Job phải gửi **đúng một** email cho mỗi hóa đơn, theo thứ tự hạn thanh toán. Khách hàng phàn nàn hai chuyện: có người nhận hai email cho một hóa đơn, có người không nhận được email nào.

**Code cũ.**

```java
static class OldRef {
    String tenantId, number;
    LocalDate dueDate;                                       // constructor and toString omitted
    @Override public boolean equals(Object o) {
        return o instanceof OldRef r && tenantId.equals(r.tenantId) && number.equals(r.number);
    }
    // no hashCode
}

Set<OldRef> seen = new HashSet<>();                          // dedupe
TreeSet<OldRef> queue = new TreeSet<>(Comparator.comparing((OldRef r) -> r.dueDate));
queue.addAll(seen);                                          // order by due date
```

**Phân tích.** Ba lỗi chồng lên nhau:

1. Không có `hashCode`: `HashSet` không dedupe được gì (lỗi 1), nên khách nhận email trùng.
2. Comparator chỉ theo `dueDate`: `TreeSet` coi mọi hóa đơn cùng hạn là một (lỗi 4), nên khách mất email.
3. `" inv-003"` và `"INV-003"` là một hóa đơn nhưng `equals` so chuỗi thô.

Với 6 bản ghi đầu vào (4 từ database, trong đó 1 dòng lặp do phân trang; 2 từ Kafka, trong đó 1 duplicate và 1 số viết thường), chương trình cũ in:

```text
before: HashSet size = 6, TreeSet size = 2 [t1/ inv-003, t2/INV-001]
```

Sáu "hóa đơn" sau dedupe (đúng ra là 4), rồi chỉ còn 2 sau khi sắp xếp. Hai hóa đơn sống sót là phần tử nào được thêm trước trong mỗi nhóm cùng hạn, tức phụ thuộc thứ tự duyệt `HashSet`: bug không ổn định giữa các lần chạy với dữ liệu khác nhau.

**Sửa.** Key là record immutable, tự chuẩn hóa; comparator có tie-breaker để consistent with equals của key; dedupe bằng `Map` theo key:

```java
record InvoiceRef(String tenantId, String number) {
    InvoiceRef {
        Objects.requireNonNull(tenantId, "tenantId");
        number = number.strip().toUpperCase(Locale.ROOT); // " inv-002" and "INV-002" are one invoice
    }
}

record Overdue(InvoiceRef ref, LocalDate dueDate, BigDecimal openAmount) {}

// Consistent with equals of the key: two different invoices never compare as 0
static final Comparator<Overdue> BY_DUE_DATE = Comparator
        .comparing(Overdue::dueDate)
        .thenComparing(o -> o.ref().tenantId())
        .thenComparing(o -> o.ref().number());

static List<Overdue> plan(List<Overdue> fromDb, List<Overdue> fromKafka) {
    Map<InvoiceRef, Overdue> unique = new HashMap<>();
    for (Overdue o : fromDb) unique.putIfAbsent(o.ref(), o);
    for (Overdue o : fromKafka) unique.putIfAbsent(o.ref(), o);
    return unique.values().stream().sorted(BY_DUE_DATE).toList();
}
```

Output với cùng 6 bản ghi:

```text
after:  4 reminders
  2026-01-31 t1/INV-001
  2026-01-31 t1/INV-002
  2026-01-31 t1/INV-003
  2026-02-15 t2/INV-001
```

**Vì sao thiết kế này đúng.**

- Chuẩn hóa nằm trong compact constructor, nên **không thể** tồn tại một `InvoiceRef` chưa chuẩn hóa: `equals` và `hashCode` sinh tự động luôn so dạng chuẩn.
- Dedupe bằng `Map` theo key, còn thứ tự là việc của `sorted` trên `List`: comparator không còn phải gánh vai trò "định nghĩa trùng". Nếu vẫn muốn `TreeSet`, tie-breaker bảo đảm hai hóa đơn khác nhau không bao giờ `compare == 0`.
- `Locale.ROOT` để kết quả không phụ thuộc locale của server.
- Trên hệ thống thật, dedupe trong bộ nhớ chỉ là lớp một: bảng `reminder_sent(tenant_id, invoice_number, reminder_date)` với unique constraint chặn gửi trùng khi job chạy lại hoặc chạy trên hai pod.

## Bài tập {#exercises}

**Bài 1: viết `equals` và `hashCode` bằng tay.** Viết class `final` `AccountKey(long tenantId, String accountNo, Currency currency)` không dùng `record` và không dùng `Objects.hash`. Viết test kiểm tra: reflexive, symmetric, transitive trên 3 object bằng nhau; `equals(null)` là `false`; hai object bằng nhau tìm thấy nhau trong `HashSet` và `HashMap`.

**Làm đúng là:** có `@Override` và tham số `Object`; so `long` bằng `==`, `String` và `Currency` bằng `equals`; `hashCode` dùng đúng ba field đó; test xanh. Điểm cộng: chạy `EqualsVerifier.forClass(AccountKey.class).verify()` (thư viện EqualsVerifier) và đọc hiểu mọi cảnh báo nó đưa ra.

```parsons
title: equals and hashCode of a final key class
---
@Override
public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof InvoiceKey other)) return false;              // @key
    return tenantId == other.tenantId && number.equals(other.number); // @key
}

@Override
public int hashCode() {
    return 31 * Long.hashCode(tenantId) + number.hashCode();         // @key
}
```

**Bài 2: tìm lỗi.** Đoạn sau có ít nhất bốn lỗi về contract. Tìm và sửa.

```java
@Entity
@Data
public class Order {
    @Id @GeneratedValue private Long id;
    private String number;
    @OneToMany(mappedBy = "order") private Set<OrderLine> lines = new HashSet<>();
}

@Entity
@Data
public class OrderLine {
    @Id @GeneratedValue private Long id;
    @ManyToOne private Order order;
    private BigDecimal amount;
}

// in a service
OrderLine line = new OrderLine();
line.setOrder(order);
order.getLines().add(line);
repository.save(line);
boolean present = order.getLines().contains(line);
```

**Làm đúng là:** chỉ ra (1) `hashCode` của `@Data` gồm `id`, đổi sau `save`, nên `contains` có thể `false`; (2) `hashCode` và `toString` của `Order` gọi `lines`, của `OrderLine` gọi `order`: đệ quy tới `StackOverflowError`; (3) `hashCode` chạm vào collection lazy; (4) `amount` kiểu `BigDecimal` trong `equals` làm `10.0` khác `10.00`. Bản sửa: bỏ `@Data`, chọn một chiến lược ở bảng JPA entity, `@ToString.Exclude` cho association.

**Bài 3: sửa một class "immutable" giả.**

```java
public final class PriceList {
    private final List<BigDecimal> prices;
    private final Date validFrom;
    public PriceList(List<BigDecimal> prices, Date validFrom) {
        this.prices = prices;
        this.validFrom = validFrom;
        Registry.register(this);
    }
    public List<BigDecimal> getPrices() { return prices; }
    public Date getValidFrom() { return validFrom; }
}
```

**Làm đúng là:** `List.copyOf(prices)` trong constructor (và trả thẳng field vì đã unmodifiable); `LocalDate` thay `Date` (hoặc copy `Date` cả hai chiều); bỏ `Registry.register(this)` khỏi constructor (dùng static factory: tạo xong mới đăng ký). Viết được một test chứng minh bản cũ bị sửa được từ ngoài và bản mới thì không.

**Bài 4: comparator cho báo cáo.** Sắp xếp hóa đơn theo: trạng thái theo thứ tự nghiệp vụ `OVERDUE`, `OPEN`, `PAID` (không theo thứ tự khai báo enum), rồi `dueDate` tăng dần với `null` ở cuối, rồi số tiền giảm dần, rồi `id`.

**Làm đúng là:** chỉ dùng `Comparator.comparing`, `thenComparing`, `nullsLast`, `reverseOrder`, `thenComparingLong`; không có phép trừ; bỏ 1 000 hóa đơn ngẫu nhiên vào `TreeSet` với comparator này thì `size` đúng bằng 1 000.

**Bài 5: kiểm chứng `hashCode` không bền giữa các lần chạy.** Viết chương trình in `hashCode` của một enum và của `record Key(Status status, String number)`, chạy hai lần với một thay đổi nhỏ trước đó (gọi `new Object().hashCode()` vài lần).

**Làm đúng là:** thấy hai số đổi giữa các lần chạy còn `String.hashCode` thì không; giải thích bằng điều 1 của contract; đề xuất cách tính shard key ổn định cho key có field enum (ví dụ hash trên `status.name() + "|" + number`).

## Tài liệu tham khảo {#references}

- [Javadoc `Object` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html): contract của `equals` và `hashCode`.
- [Javadoc `Comparable` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Comparable.html): contract của `compareTo`, định nghĩa "consistent with equals", ví dụ `BigDecimal`.
- [Javadoc `Comparator` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Comparator.html): `comparing`, `thenComparing`, `nullsFirst`, `nullsLast`.
- [Javadoc `Record` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Record.html): ngữ nghĩa của `equals` và `hashCode` sinh ngầm.
- [JLS (Java SE 21) §8.10 "Record Classes"](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.10): compact constructor, các member sinh ngầm.
- [JLS (Java SE 21) §17.5 "final Field Semantics"](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.5): bảo đảm khởi tạo của field `final` giữa các thread.
- [Javadoc `List` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html): mục "Unmodifiable Lists", `List.of` và `List.copyOf`.
- [dev.java · Object as a Superclass](https://dev.java/learn/inheritance/objects/)
- [A Strategy for Defining Immutable Objects (Java Tutorials)](https://docs.oracle.com/javase/tutorial/essential/concurrency/imstrat.html)
- [Hibernate ORM 6.6 User Guide, §3.4.7 "Implementing equals() and hashCode()"](https://docs.jboss.org/hibernate/orm/6.6/userguide/html_single/Hibernate_User_Guide.html#mapping-model-pojo-equalshashcode): vì sao entity khó, vai trò của persistence context, proxy.
- [Vlad Mihalcea, "The best way to implement equals, hashCode, and toString with JPA and Hibernate"](https://vladmihalcea.com/the-best-way-to-implement-equals-hashcode-and-tostring-with-jpa-and-hibernate/): chiến lược `id` kèm `hashCode` hằng số.
- Joshua Bloch, _Effective Java_ (3rd ed.): chương 3 "Methods Common to All Objects" (Item 10 "Obey the general contract when overriding equals", Item 11 "Always override hashCode when you override equals", Item 14 "Consider implementing Comparable"); chương 4 "Classes and Interfaces" (Item 17 "Minimize mutability").
- Brian Goetz và cộng sự, _Java Concurrency in Practice_: chương 3 "Sharing Objects" (§3.4 Immutability, §3.5 Safe Publication).
