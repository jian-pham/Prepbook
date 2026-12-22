# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Một map dùng chung giữa các thread là thứ backend nào cũng có: cache tỷ giá, registry của các handler, bộ đếm theo tenant, tập message đã xử lý. `HashMap` không thread-safe: hai `put` cùng lúc có thể mất một entry, và một `put` gây resize trong lúc thread khác đang đọc có thể làm thread đó thấy cấu trúc dở dang (trên JDK 7, resize đồng thời còn có thể tạo vòng trong linked list của một bucket, làm `get` lặp vô hạn). `Hashtable` và `Collections.synchronizedMap` an toàn nhưng dùng **một lock cho mọi thao tác**, kể cả đọc: 32 thread đọc cùng lúc vẫn xếp hàng từng thread một.

`ConcurrentHashMap` (CHM) giải bài toán này với ba tính chất, theo Javadoc: "full concurrency of retrievals and high expected concurrency for updates". Cụ thể:

- **Đọc không lock**: `get` không bao giờ chặn.
- **Ghi lock theo từng bin**: hai thread ghi vào hai bin khác nhau không chặn nhau.
- **Thao tác phức hợp atomic** theo từng key: `putIfAbsent`, `computeIfAbsent`, `compute`, `merge`, `replace(k, old, new)`, `remove(k, v)`.

**Thuật ngữ dùng suốt bài.**

- **Table**: array `Node<K,V>[]`, độ dài luôn là lũy thừa của 2 (`n`). **Bin** (bucket): một ô của table, chứa `null` hoặc node đầu của một danh sách hay một cây.
- **Spread hash**: `spread(h) = (h ^ (h >>> 16)) & 0x7fffffff`; index của bin là `spread(key.hashCode()) & (n − 1)`. XOR với 16 bit cao để các bit cao cũng ảnh hưởng tới index; bit dấu bị xóa vì hash âm được dành cho node đặc biệt.
- **Node đặc biệt** (hash âm): `ForwardingNode` (`MOVED = -1`, bin đã được chuyển sang table mới khi resize), `TreeBin` (`TREEBIN = -2`, gốc của một bin dạng cây), `ReservationNode` (`RESERVED = -3`, chỗ giữ tạm trong lúc `computeIfAbsent` / `compute` tính giá trị cho một bin rỗng).
- **CAS**: compare-and-set, một lệnh atomic của CPU: "đổi ô nhớ từ giá trị `a` sang `b` nếu nó đang là `a`". Thất bại thì không đổi gì và trả `false`, code thử lại.
- **`sizeCtl`**: một `volatile int` điều khiển khởi tạo và resize: `-1` là đang khởi tạo table; âm khác là đang resize; dương là ngưỡng size để resize lần tới.
- **Weakly consistent**: iterator phản ánh trạng thái của map "at some point at or since the creation of the iterator", không ném `ConcurrentModificationException`, có thể thấy hoặc không thấy thay đổi xảy ra trong lúc duyệt.

**Bảo đảm về bộ nhớ.** Javadoc: "an update operation for a given key bears a happens-before relation with any (non-null) retrieval for that key reporting the updated value." Thread A dựng xong một object rồi `put` nó vào map; thread B `get` ra đúng object đó thì thấy mọi field A đã ghi trước khi `put`. Đây là cách **publish an toàn** một object qua map.

## Cơ chế hoạt động {#mechanism}

### Java 7 và Java 8: hai thiết kế

```text
Java 7: Segment[] (mặc định 16, theo concurrencyLevel)
  Segment = ReentrantLock + HashEntry[] riêng
  put: lock cả segment chứa key        → tối đa 16 thread ghi song song
  size(): cộng không lock vài lần, các lần đếm vẫn lệch nhau thì lock mọi segment

Java 8+: Node[] table, giống HashMap
  put vào bin rỗng: CAS, không lock
  put vào bin có node: synchronized trên node đầu của bin
  get: không lock
  resize: nhiều thread cùng chuyển bin; size(): baseCount + CounterCell[]
```

| Tiêu chí | Java 7 | Java 8+ |
| --- | --- | --- |
| Đơn vị lock | Segment (một nhóm bin) | Một bin |
| Loại lock | `ReentrantLock` của segment | CAS cho bin rỗng, `synchronized` trên node đầu |
| Số thread ghi song song | Tối đa bằng số segment | Tối đa bằng số bin, tăng theo table |
| `concurrencyLevel` | Quyết định số segment | Chỉ còn là gợi ý cho kích thước ban đầu |
| Bin nhiều collision | Linked list, O(n) | Chuyển thành cây đỏ đen, O(log n) |
| Resize | Từng segment, dưới lock của segment | Toàn table, các thread cùng làm |

Java 8 bỏ segment vì: memory cho 16 segment kể cả khi map rỗng; số thread ghi song song bị chặn cứng; và `synchronized` trên node đầu đủ rẻ khi tranh chấp trên **một** bin là hiếm.

### Đọc: `get` không lock

```java
// JDK 21, ConcurrentHashMap.get (rút gọn tên biến)
int h = spread(key.hashCode());
if ((tab = table) != null && (n = tab.length) > 0 &&
    (e = tabAt(tab, (n - 1) & h)) != null) {
    if ((eh = e.hash) == h) {
        if ((ek = e.key) == key || (ek != null && key.equals(ek)))
            return e.val;
    }
    else if (eh < 0)                                  // ForwardingNode, TreeBin, ReservationNode
        return (p = e.find(h, key)) != null ? p.val : null;
    while ((e = e.next) != null) { ... }              // walk the list
}
return null;
```

Ba thứ làm việc đọc không lock vẫn đúng:

1. **Đọc phần tử table có acquire semantics**: `tabAt` là `U.getReferenceAcquire(tab, offset)`; ghi phần tử table dùng `casTabAt` (CAS) hoặc `setTabAt` (`putReferenceRelease`). Cặp release / acquire bảo đảm: thấy node thì thấy luôn mọi field đã ghi trước khi node được đặt vào table.
2. **Field `val` và `next` của `Node` là `volatile`**; `hash` và `key` là `final`. Đổi value của key đã có là một lần ghi volatile vào `val`.
3. **Node đặc biệt tự biết cách tìm**: hash âm thì gọi `e.find(h, key)`. `ForwardingNode.find` tìm sang `nextTable`; `TreeBin.find` tìm trên cây (hoặc duyệt tuần tự nếu đang có thread ghi sửa cây); `ReservationNode.find` trả `null`.

### Ghi: `putVal` khóa từng bin

```java
// JDK 21, ConcurrentHashMap.putVal (rút gọn)
for (Node<K,V>[] tab = table;;) {
    if (tab == null || (n = tab.length) == 0)
        tab = initTable();                                     // CAS sizeCtl to -1, one thread creates it
    else if ((f = tabAt(tab, i = (n - 1) & hash)) == null) {
        if (casTabAt(tab, i, null, new Node<K,V>(hash, key, value)))
            break;                                             // no lock when adding to empty bin
    }
    else if ((fh = f.hash) == MOVED)
        tab = helpTransfer(tab, f);                            // a resize is running: help it
    else if (onlyIfAbsent && fh == hash && /* first node has the key */ ...)
        return fv;                                             // putIfAbsent fast path, no lock
    else {
        synchronized (f) {                                     // lock = first node of the bin
            if (tabAt(tab, i) == f) {                          // still the first node?
                if (fh >= 0) { /* walk list, replace or append */ }
                else if (f instanceof TreeBin) { /* putTreeVal */ }
                else if (f instanceof ReservationNode)
                    throw new IllegalStateException("Recursive update");
            }
        }
        if (binCount >= TREEIFY_THRESHOLD) treeifyBin(tab, i);
        ...
    }
}
addCount(1L, binCount);                                        // size counter, may start a resize
```

- **Bin rỗng**: một CAS. Thua CAS (thread khác vừa đặt node) thì quay lại vòng `for` và đi nhánh khác.
- **Bin có node**: `synchronized (f)` trên node đầu, rồi **kiểm tra lại** `tabAt(tab, i) == f`: trong lúc chờ lock, bin có thể đã bị resize chuyển đi hoặc node đầu bị xóa; khi đó nhả lock và thử lại từ đầu.
- **Treeify**: bin dài tới `TREEIFY_THRESHOLD = 8` thì chuyển thành `TreeBin` (cây đỏ đen), nhưng chỉ khi table đã dài ít nhất `MIN_TREEIFY_CAPACITY = 64`; table còn nhỏ hơn thì resize thay vì treeify. Khi resize làm cây còn `≤ UNTREEIFY_THRESHOLD = 6` node, nó trở lại linked list.
- **`TreeBin`** có lock đọc / ghi nhỏ riêng (`lockState` với các bit `WRITER`, `WAITER`, `READER`): thread ghi (đã giữ `synchronized` của bin) chờ các thread đọc trên cây xong rồi mới cân bằng lại cây; trong lúc đó thread đọc duyệt tuần tự theo `next` thay vì chờ.

### `computeIfAbsent` và `ReservationNode`

Với bin rỗng, `computeIfAbsent` tạo một `ReservationNode r`, **`synchronized (r)`**, CAS `r` vào bin, rồi gọi hàm tính giá trị **trong lúc vẫn giữ lock của `r`**; xong thì thay `r` bằng node thật. Với bin có node, nó `synchronized` trên node đầu rồi gọi hàm. Hệ quả:

- Hàm tính giá trị chạy **đúng một lần** cho mỗi key vắng mặt, các thread khác `computeIfAbsent` cùng key chờ và nhận cùng giá trị.
- Trong lúc hàm chạy, **mọi thao tác ghi vào cùng bin** (kể cả key khác) phải chờ. Javadoc: "Some attempted update operations on this map by other threads may be blocked while computation is in progress, so the computation should be short and simple."
- `get` cùng bin **không** chờ: gặp `ReservationNode` thì trả `null`.
- Key đã có và là node **đầu** của bin thì `computeIfAbsent` trả giá trị ngay, không lock.
- Hàm sửa chính map đó (gọi `computeIfAbsent` lồng nhau) bị cấm ("must not modify this map during computation"). Thread đang giữ lock của `ReservationNode` mà quay lại cùng bin (hoặc resize gặp bin đó) thì `synchronized` reentrant cho nó vào, thấy `ReservationNode` và ném `IllegalStateException: Recursive update`.

### Resize: các thread cùng chuyển bin

```text
addCount(): size mới ≥ sizeCtl  →  thread đầu tiên CAS sizeCtl thành (resizeStamp(n) << 16) + 2
                                   và gọi transfer(tab, null): tạo nextTable dài 2n

table cũ (n = 16), transferIndex = 16, stride = max((n >>> 3) / NCPU, 16)
 ┌────┬────┬────┬─── ... ───┬────┐
 │ 0  │ 1  │ 2  │           │ 15 │   mỗi thread CAS transferIndex để nhận một đoạn [bound, i]
 └────┴────┴────┴─── ... ───┴────┘   và chuyển từ cao xuống thấp

mỗi bin i:
  null          → CAS thành ForwardingNode
  MOVED         → đã chuyển, bỏ qua
  có node       → synchronized(node đầu): tách thành hai danh sách
                    lo: (hash & n) == 0  → nextTable[i]
                    hi: (hash & n) != 0  → nextTable[i + n]
                  rồi setTabAt(tab, i, ForwardingNode)

thread put gặp ForwardingNode → helpTransfer(): CAS sizeCtl + 1 rồi vào nhận đoạn
thread cuối cùng xong        → table = nextTable, sizeCtl = 2n − n/2 = 0.75 × 2n
```

- Vì `n` là lũy thừa của 2, mỗi node chỉ có hai chỗ đến: giữ index `i` hoặc sang `i + n`, quyết định bởi một bit `hash & n`. Không cần tính lại hash.
- Khi tách, CHM **tạo node mới** cho phần đầu danh sách (chỉ dùng lại đoạn đuôi `lastRun` có cùng đích), không sửa `next` của node cũ. Thread đang `get` trên danh sách cũ vẫn duyệt một danh sách nguyên vẹn.
- Bin đã chuyển xong mang `ForwardingNode`, nên `get` tới đó được chuyển sang `nextTable`; `put` tới đó thì vào giúp resize.
- `sizeCtl` trong lúc resize: 16 bit cao là `resizeStamp(n)` (đánh dấu lần resize của table dài `n`, bit dấu bật nên số âm), 16 bit thấp là `1 +` số thread đang resize.

Quan sát bằng reflection (cần `--add-opens java.base/java.util.concurrent=ALL-UNNAMED`), JDK 17 và JDK 21 cho cùng kết quả:

```text
new HashMap<>(16)           -> table 16
new ConcurrentHashMap<>(16) -> table 32
size=  1 -> table= 16 sizeCtl=12
size= 12 -> table= 32 sizeCtl=24
size= 24 -> table= 64 sizeCtl=48
size= 48 -> table=128 sizeCtl=96
size= 96 -> table=256 sizeCtl=192
```

- Table được tạo lười, lúc `put` đầu tiên; mặc định 16 bin, ngưỡng 12.
- CHM resize khi size **đạt** `sizeCtl` (`s >= sizeCtl`): 12 phần tử trong table 16 đã resize.
- `new ConcurrentHashMap<>(16)` cho table **32**, khác `HashMap`: constructor tính `tableSizeFor(1 + 16 / 0.75) = tableSizeFor(22) = 32`, coi tham số là số phần tử dự kiến chứ không phải số bin. Load factor nội bộ luôn là 0.75; `loadFactor` truyền vào constructor chỉ dùng để tính kích thước ban đầu.

### Đếm phần tử: `baseCount` và `CounterCell`

Một `AtomicLong` cho size sẽ là điểm tranh chấp duy nhất của cả map. `addCount` thử CAS `baseCount`; thua (có tranh chấp) thì cộng vào một ô trong array `CounterCell[]`, chọn theo một số ngẫu nhiên của thread (`ThreadLocalRandom.getProbe()`), đúng ý tưởng của `LongAdder`. `size()` = `baseCount` + tổng mọi cell, đọc không lock, nên khi đang có ghi đồng thời nó chỉ là một ước lượng. Javadoc: kết quả của `size`, `isEmpty`, `containsValue` "may be adequate for monitoring or estimation purposes, but not for program control". `mappingCount()` trả `long` (size có thể vượt `Integer.MAX_VALUE`).

### Không nhận `null`

`put(k, null)` và `get(null)` đều ném `NullPointerException` (đã chạy thử). Lý do: trong map đồng thời, `get(k)` trả `null` phải có **một** nghĩa là "không có key". Nếu cho phép value `null`, muốn phân biệt "không có" với "có, giá trị null" phải gọi thêm `containsKey(k)`, mà giữa hai lời gọi thread khác có thể đã sửa map. `HashMap` cho phép `null` vì nó chỉ dùng trong một thread.

## Khi nào dùng, khi nào không {#when}

| Nhu cầu | Chọn | Vì sao |
| --- | --- | --- |
| Map dùng chung, đọc nhiều, ghi vừa phải | `ConcurrentHashMap` | Đọc không lock, ghi lock từng bin |
| Đếm theo key | `ConcurrentHashMap<K, LongAdder>` + `computeIfAbsent(k, x -> new LongAdder()).increment()`, hoặc `merge(k, 1L, Long::sum)` | Atomic theo key, không lock toàn map |
| Set dùng chung | `ConcurrentHashMap.newKeySet()` | Cùng cơ chế |
| Map vừa sorted vừa concurrent, cần `floorKey`, range | `ConcurrentSkipListMap` | CHM không có thứ tự |
| Cache có TTL, giới hạn kích thước, thống kê hit/miss, load bất đồng bộ | Thư viện cache (Caffeine) | Tự viết eviction trên CHM rất dễ sai |
| Cần khóa cả map để làm một việc nhiều bước trên nhiều key | Lock riêng bao quanh, hoặc thiết kế lại | CHM cố ý không có "lock toàn bảng" |
| Map chỉ một thread dùng, hoặc chỉ đọc sau khi dựng xong | `HashMap` / `Map.copyOf` publish qua field `final` hay `volatile` | Không trả giá cho đồng bộ không cần |
| Chống xử lý trùng giữa **nhiều** instance | Ràng buộc unique ở database | CHM chỉ sống trong một JVM |

## Đánh đổi và giới hạn {#tradeoffs}

- **Atomic theo từng key, không theo nhiều key**: không có cách atomic nào để "chuyển giá trị từ key A sang key B" chỉ bằng API của CHM; hai bước là hai bước.
- **Thời gian giữ lock của bin do bạn quyết định**: hàm trong `compute*` và `merge` chạy dưới lock của bin. Hàm nhanh (cộng số, tạo object) thì không sao; hàm gọi I/O biến một bin thành nút cổ chai. Ví dụ thực tế đo được: một lời gọi chậm 2 s trong `computeIfAbsent` làm một key **khác** cùng bin chờ gần 2 s.
- **Collision theo bin là bình thường**: 16 bin thì hai key bất kỳ có xác suất 1/16 trùng bin; table lớn dần thì tranh chấp giảm. Key có `hashCode()` kém (nhiều key cùng hash) làm cả CHM chậm như mọi hash table; CHM giảm bớt bằng treeify và, nếu key là `Comparable`, dùng `compareTo` để sắp trong cây.
- **Resize tốn**: chép mọi bin sang table gấp đôi (dù nhiều thread cùng làm). Biết trước số phần tử thì truyền vào constructor.
- **Memory**: mỗi entry là một object `Node` (hash, key, val, next), nhiều hơn một array thuần; `CounterCell` thêm bộ nhớ khi tranh chấp cao.
- **Kết quả tổng hợp không chính xác**: `size()`, `isEmpty()`, iterator, `forEach` chỉ phản ánh một trạng thái tại một lúc nào đó; không dùng để ra quyết định nghiệp vụ trong lúc map đang bị sửa.

## Lỗi thường gặp {#pitfalls}

**Check-then-act trên CHM.** Triệu chứng: bộ đếm sai, cache load trùng. Nguyên nhân: `map.put(k, map.get(k) + 1)` hay `if (!map.containsKey(k)) map.put(k, v)`: mỗi lời gọi atomic, nhưng **hai** lời gọi thì không. Chạy thử 8 thread × 100 000 lần tăng một key: `get` + `put` cho 195 393, 204 862 và 183 706 (nondeterministic, mất khoảng 75% số lần tăng trong các lần chạy này), `merge` và `compute` luôn đúng 800 000. Cách sửa: `merge`, `compute`, `computeIfAbsent`, `putIfAbsent`, `replace(k, old, new)`.

**I/O trong `computeIfAbsent` / `compute`.** Triệu chứng: thỉnh thoảng một key "không liên quan" chậm bằng đúng latency của một downstream. Nguyên nhân: hàm chạy khi đang giữ lock của bin; mọi thao tác ghi vào bin đó chờ. Cách sửa: hàm chỉ tạo một `CompletableFuture`, việc load chạy ngoài lock (ví dụ thực tế), hoặc dùng cache có load bất đồng bộ.

**`computeIfAbsent` lồng nhau trên cùng map.** Triệu chứng: `IllegalStateException: Recursive update` ở production, trong khi unit test với input nhỏ vẫn qua. Nguyên nhân: hàm tính giá trị lại sửa chính map đó; lỗi chỉ hiện khi hai key đệ quy rơi vào cùng bin hoặc map resize trong lúc còn `ReservationNode`. Chạy thử memoize Fibonacci bằng `computeIfAbsent` đệ quy: `fib(10) = 55` chạy được (9 key, chưa tới ngưỡng resize 12), `fib(20)` và `fib(40)` ném `IllegalStateException: Recursive update`, trên cả JDK 17 và JDK 21. Cách sửa: tính bên ngoài rồi `putIfAbsent`; với memoize đệ quy, dùng vòng lặp hoặc một `HashMap` riêng của thread.

**Dựa vào `size()` để quyết định.** Triệu chứng: giới hạn "tối đa 1 000 phiên" bị vượt. Nguyên nhân: `if (map.size() < 1000) map.put(...)` là check-then-act, và `size()` chỉ là ước lượng khi có ghi đồng thời. Cách sửa: `Semaphore` hoặc `AtomicInteger` với CAS cho giới hạn; hoặc cache có giới hạn kích thước.

**Value mutable.** Triệu chứng: object lấy từ map có field "nửa cũ nửa mới". Nguyên nhân: CHM chỉ bảo vệ **tham chiếu** trong map; nhiều thread cùng sửa field của một `Invoice` lấy từ map là data race. Cách sửa: value immutable (`record`), thay cả object bằng `compute` / `replace`, hoặc value tự thread-safe (`LongAdder`, `AtomicReference`).

**Kỳ vọng iterator thấy "đúng lúc".** Triệu chứng: báo cáo tổng hợp từ map thiếu hoặc thừa vài entry so với lúc bấm nút. Nguyên nhân: iterator weakly consistent. Cách sửa: chấp nhận (thường là đủ cho monitoring), hoặc chụp snapshot có kiểm soát (dữ liệu immutable, version).

## Câu hỏi phỏng vấn {#interview}

### 1. `ConcurrentHashMap` Java 7 khác Java 8 thế nào?

**Ý chính:** Java 7 chia thành các `Segment` (mặc định 16), mỗi segment là một `ReentrantLock` với table riêng, nên số thread ghi song song bị chặn bởi số segment. Java 8 dùng một table như `HashMap`: bin rỗng thì CAS, bin có node thì `synchronized` trên node đầu; bin dài thì treeify; resize nhiều thread cùng làm; size đếm bằng `CounterCell` kiểu `LongAdder`.

**Hỏi nối tiếp:** Vì sao Java 8 dám dùng `synchronized` thay `ReentrantLock`? (Lock theo bin nên tranh chấp hiếm; lock không tranh chấp rẻ; không phải cấp thêm một object lock cho mỗi bin.) `concurrencyLevel` còn tác dụng gì?

### 2. Vì sao `get` không cần lock mà vẫn không đọc phải dữ liệu dở dang?

**Ý chính:** phần tử table đọc bằng acquire (`getReferenceAcquire`) và ghi bằng CAS hoặc release; `Node.val`, `Node.next` là `volatile`, `hash`, `key` là `final`. Node chỉ được đặt vào table sau khi dựng xong. Resize tạo node mới thay vì sửa node cũ, và đặt `ForwardingNode` để chuyển `get` sang table mới.

**Hỏi nối tiếp:** `get` có thể trả giá trị cũ trong lúc một `put` đang chạy không? (Có: nó phản ánh lần cập nhật đã **hoàn thành** gần nhất; Javadoc chỉ bảo đảm happens-before với lần đọc thấy giá trị mới.)

### 3. Vì sao CHM cấm key và value `null`?

**Ý chính:** để `get` trả `null` chỉ có nghĩa "không có key". Cho phép value `null` thì phải gọi thêm `containsKey`, và hai lời gọi không atomic trong môi trường đồng thời.

**Hỏi nối tiếp:** Vậy muốn lưu "đã kiểm tra, không có dữ liệu" thì làm sao? (Một giá trị sentinel, `Optional.empty()`, hay một record rỗng.)

### 4. Resize diễn ra thế nào khi các thread khác vẫn đang `put` và `get`?

**Ý chính:** thread đầu tiên tạo table gấp đôi; các thread chia nhau các đoạn bin qua CAS trên `transferIndex`; mỗi bin được khóa trên node đầu, tách thành hai danh sách `lo` (giữ `i`) và `hi` (sang `i + n`) theo bit `hash & n`, rồi đặt `ForwardingNode`. `get` gặp nó thì tìm ở table mới; `put` gặp nó thì vào giúp (`helpTransfer`). Thread cuối cùng thay table và đặt ngưỡng mới `0.75 × 2n`.

**Hỏi nối tiếp:** `sizeCtl` mã hóa gì trong lúc resize? (Resize stamp ở 16 bit cao, `1 +` số thread resize ở 16 bit thấp.) Vì sao không cần tính lại hash khi chuyển bin?

### 5. `size()` có chính xác không?

**Ý chính:** là tổng `baseCount` và các `CounterCell`, cộng không lock: chính xác khi không có ghi đồng thời, còn khi có thì chỉ là ước lượng (Javadoc: dùng cho monitoring, không dùng cho điều khiển chương trình). `mappingCount()` trả `long`.

**Hỏi nối tiếp:** Vì sao không dùng một `AtomicLong`? (Mọi thread ghi sẽ CAS cùng một ô nhớ: tranh chấp và cache line bị chuyền qua lại giữa các core.)

### 6. `computeIfAbsent` có chặn thread khác không? Dùng nó làm cache loader được không?

**Ý chính:** hàm chạy dưới lock của bin: các thao tác ghi vào cùng bin (kể cả key khác) chờ; `get` thì không. Cùng key thì các thread chờ và hàm chạy một lần, đó là tính chất tốt (single-flight). Hàm chậm thì chặn cả bin: lưu `CompletableFuture` làm value để việc load chạy ngoài lock, hoặc dùng Caffeine. Hàm không được sửa chính map (`Recursive update`).

**Hỏi nối tiếp:** Future thất bại thì sao? (Phải `remove(key, future)` để lần sau load lại, nếu không lỗi bị cache mãi.)

### 7. Một Kafka consumer dùng `ConcurrentHashMap.newKeySet()` để bỏ message trùng. Đủ chưa?

**Ý chính:** chỉ trong một instance và một lần chạy: rebalance chuyển partition sang instance khác, restart xóa set, và set phình vô hạn nếu không giới hạn. Đảm bảo idempotency thật nằm ở database (unique constraint trên message id, hoặc upsert); set trong bộ nhớ chỉ là lớp lọc nhanh phía trước.

**Hỏi nối tiếp:** Giới hạn bộ nhớ của set đó thế nào? (Cache có TTL / kích thước tối đa; hoặc chỉ giữ id trong cửa sổ thời gian của retry.)

## Tự kiểm tra {#self-check}

```quiz
q: Thread A `put` vào bin 5 đang rỗng, thread B `put` vào bin 9 có sẵn 2 node. Lock nào được lấy?
- Cả hai lock toàn map
- A không lock gì (CAS), B `synchronized` trên node đầu của bin 9 *
- A và B cùng lock segment chứa bin
why: Java 8+: bin rỗng được đặt node bằng CAS; bin có node được khóa bằng `synchronized` trên node đầu. Không còn segment.
q: `get` gặp node đầu của bin có hash `-1` (`MOVED`). Nó làm gì?
- Chờ resize xong
- Ném `ConcurrentModificationException`
- Gọi `find` của `ForwardingNode`, tìm key trong table mới *
why: Bin đã được chuyển; `ForwardingNode` giữ tham chiếu `nextTable` và chuyển việc tìm sang đó, nên `get` không bao giờ chặn vì resize.
q: `computeIfAbsent("USD/VND", k -> callProvider(k))` mất 2 s. Thread khác `computeIfAbsent("EUR/VND", ...)` với key cùng bin. Điều gì xảy ra?
- Chạy ngay vì là key khác
- Chờ tới khi lời gọi cho USD/VND xong *
- Ném `IllegalStateException`
why: Hàm chạy khi đang giữ lock của bin (ở đây là `ReservationNode`); ghi vào cùng bin phải chờ. Chạy thử: EUR/VND chờ khoảng 1 960 ms dù provider của nó chỉ mất 50 ms.
q: Vì sao CHM resize có thể chuyển một node từ bin `i` mà không tính lại hash?
- Vì node chỉ có thể ở `i` hoặc `i + n`, quyết định bởi bit `hash & n` *
- Vì CHM lưu index trong node
- Vì resize giữ nguyên index
why: Độ dài table là lũy thừa của 2; gấp đôi table thêm đúng một bit vào mask, bit đó (`hash & n`) quyết định node giữ chỗ cũ hay sang `i + n`.
q: Câu nào đúng về `size()` khi các thread khác đang `put`?
- Luôn chính xác vì dùng `AtomicLong`
- Là tổng không lock của `baseCount` và các `CounterCell`, chỉ là ước lượng *
- Khóa cả map để đếm
why: Javadoc nói kết quả `size`, `isEmpty`, `containsValue` trong lúc có cập nhật đồng thời chỉ hợp cho monitoring hay ước lượng.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Tình huống.** Service hóa đơn quy đổi ngoại tệ, tỷ giá lấy từ một provider bên ngoài và cache trong `ConcurrentHashMap` bằng `computeIfAbsent`. Sáng thứ Hai sau khi deploy (cache rỗng), provider trả USD/VND chậm (2 s, sát timeout). Dashboard cho thấy cả các hóa đơn **EUR** cũng chậm 2 s, dù provider trả EUR/VND trong 50 ms; JPY thì bình thường.

**Phiên bản 1: gọi provider bên trong `computeIfAbsent`.**

```java
static final ConcurrentHashMap<String, BigDecimal> rates = new ConcurrentHashMap<>();

static BigDecimal rateV1(String pair) {
    return rates.computeIfAbsent(pair, FxRateCache::fetchFromProvider);   // remote call under the bin lock
}
```

Tính index của bin với table mặc định 16 (`spread(hash) & 15`) cho các cặp tiền:

```text
USD/VND bin=11
EUR/VND bin=11
JPY/VND bin=13
```

USD/VND và EUR/VND **cùng bin 11**. Tái hiện: lúc 0 ms một thread load USD/VND (2 s); 100 ms sau, các thread khác lần lượt gọi EUR/VND, JPY/VND, `get("USD/VND")` và USD/VND lần nữa. Kết quả (JDK 17, giống nhau ở cả hai lần chạy và trên JDK 21, chênh nhau vài ms):

```text
v1: remote call inside computeIfAbsent
  get USD/VND (bin 11)                   took    0 ms
  computeIfAbsent JPY/VND (bin 13)       took   51 ms
  computeIfAbsent USD/VND (bin 11)       took 2007 ms
  computeIfAbsent USD/VND again          took 1899 ms
  computeIfAbsent EUR/VND (bin 11)       took 1962 ms
  provider calls: 3
```

**Phân tích.**

- Bin 11 rỗng, nên `computeIfAbsent("USD/VND")` đặt một `ReservationNode` vào bin và gọi provider **trong khi giữ lock của node đó** suốt 2 s.
- `computeIfAbsent("EUR/VND")` thấy node đầu là `ReservationNode` (hash `-3`, không khớp key), nên đi vào `synchronized` trên chính node đó và chờ: 1 962 ms cho một lời gọi 50 ms.
- JPY/VND ở bin 13: 51 ms, không bị ảnh hưởng. `get` cùng bin: 0 ms, vì `get` không lock (gặp `ReservationNode` thì trả `null`).
- Gọi USD/VND lần hai chờ rồi nhận giá trị đã load: `provider calls: 3` (USD một lần, EUR, JPY), nghĩa là single-flight vẫn đúng. Cái sai là **thời gian giữ lock**.
- Với 16 bin, cứ hai cặp tiền bất kỳ có xác suất 1/16 chung bin: lỗi sẽ quay lại với cặp khác, vào lúc khác.

**Phiên bản 2: map chứa future, việc load chạy ngoài lock.** Hàm trong `computeIfAbsent` chỉ tạo một `CompletableFuture` (vài micro giây) rồi trả về; lời gọi provider chạy trên pool `io`; bên gọi chờ future **sau khi** đã ra khỏi lock của bin. Future thất bại bị gỡ khỏi map để lần sau load lại.

```java
static final ExecutorService io = Executors.newFixedThreadPool(8);
static final ConcurrentHashMap<String, CompletableFuture<BigDecimal>> pending = new ConcurrentHashMap<>();

static BigDecimal rateV2(String pair) {
    CompletableFuture<BigDecimal> f = pending.computeIfAbsent(pair, p -> {
        CompletableFuture<BigDecimal> created = CompletableFuture.supplyAsync(() -> fetchFromProvider(p), io);
        created.whenComplete((v, ex) -> { if (ex != null) pending.remove(p, created); });  // do not cache failures
        return created;
    });
    return f.orTimeout(5, TimeUnit.SECONDS).join();
}
```

```text
v2: map of CompletableFuture
  get USD/VND (bin 11)                   took    0 ms
  computeIfAbsent JPY/VND (bin 13)       took   62 ms
  computeIfAbsent EUR/VND (bin 11)       took   62 ms
  computeIfAbsent USD/VND (bin 11)       took 2007 ms
  computeIfAbsent USD/VND again          took 1896 ms
  provider calls: 3
```

EUR/VND giảm từ 1 962 ms xuống 62 ms; USD/VND vẫn gọi provider đúng một lần và lần gọi thứ hai vẫn dùng chung kết quả. `pending.remove(p, created)` dùng bản hai tham số để chỉ gỡ đúng future đã hỏng, không gỡ nhầm một future mới hơn của thread khác. Cache thật còn cần TTL (tỷ giá đổi trong ngày) và giới hạn kích thước: đó là lúc nên dùng `AsyncCache` / `AsyncLoadingCache` của Caffeine, vốn lưu `CompletableFuture` làm value theo đúng ý tưởng này.

## Bài tập {#exercises}

**Bài 1: bộ đếm theo tenant.** Viết ba phiên bản đếm request theo tenant: `get` + `put`, `merge(k, 1L, Long::sum)`, và `computeIfAbsent(k, x -> new LongAdder()).increment()`. Chạy 8 thread × 100 000 lần trên 4 tenant.

**Làm đúng là:** bản `get` + `put` sai và mỗi lần một số khác; hai bản còn lại luôn đúng 800 000 tổng; bạn giải thích được vì sao bản `LongAdder` ít tranh chấp hơn `merge` khi cả 8 thread cùng một tenant (`merge` khóa bin mỗi lần, `LongAdder` chỉ cần lock lần tạo đầu tiên).

**Bài 2: sửa memoize đệ quy.** Đoạn sau ném `IllegalStateException: Recursive update` với `n = 20`. Sửa để nó đúng với `n = 90` mà không bỏ cache.

```java
static final ConcurrentHashMap<Integer, Long> memo = new ConcurrentHashMap<>();

static long fib(int n) {
    if (n < 2) return n;
    return memo.computeIfAbsent(n, k -> fib(k - 1) + fib(k - 2));
}
```

**Làm đúng là:** `fib(90) = 2880067194370816120`; trong code không còn lời gọi nào sửa `memo` từ bên trong một hàm `compute*`; bạn nêu được hai điều kiện làm lỗi lộ ra (hai key đệ quy chung bin; resize gặp `ReservationNode`).

**Bài 3: nhìn table lớn lên.** Dùng reflection đọc field `table` và `sizeCtl` của một CHM, chạy với `--add-opens java.base/java.util.concurrent=ALL-UNNAMED`. Thêm 1..100 và in mỗi lần độ dài table đổi; so `new ConcurrentHashMap<>(16)` với `new HashMap<>(16)`.

**Làm đúng là:** bạn thấy table 16 → 32 ở size 12, rồi 64 ở 24, 128 ở 48, 256 ở 96, `sizeCtl` luôn bằng 0.75 lần độ dài table; CHM(16) cho table 32; bạn giải thích được cả hai bằng mã nguồn (`s >= sizeCtl`, `tableSizeFor(1 + 16 / 0.75)`).

**Bài 4: cache load một lần, không giữ lock khi load.** Viết lại phiên bản 2 của ví dụ thực tế.

```parsons
title: Single-flight cache of futures
---
CompletableFuture<BigDecimal> f = pending.computeIfAbsent(pair, p -> {   // @key
    CompletableFuture<BigDecimal> created =
        CompletableFuture.supplyAsync(() -> fetchFromProvider(p), io);     // @key
    created.whenComplete((v, ex) -> {
        if (ex != null) pending.remove(p, created);                          // @key
    });
    return created;
});
return f.orTimeout(5, TimeUnit.SECONDS).join();                              // @key
```

**Làm đúng là:** chạy lại kịch bản USD/EUR/JPY: EUR/VND xong trong khoảng thời gian của chính provider EUR (bản tham khảo đo 62 ms), provider được gọi đúng một lần mỗi cặp; thêm một provider ném exception lần đầu và thành công lần hai, và cho thấy lần gọi thứ hai load lại chứ không nhận lại lỗi cũ.

**Bài 5: chống xử lý trùng trong một consumer.** Một Kafka consumer xử lý thanh toán; dùng `ConcurrentHashMap.newKeySet()` để bỏ qua message id đã thấy. Viết đoạn code, rồi viết một đoạn ngắn: trường hợp nào nó vẫn xử lý trùng, và lớp bảo vệ nào ở database bắt được trường hợp đó.

**Làm đúng là:** dùng giá trị trả về của `add(id)` (một thao tác atomic), không viết `contains` rồi `add`; nêu được ít nhất ba trường hợp lọt (restart, rebalance sang instance khác, nhiều instance cùng group nhận lại sau khi commit offset thất bại) và giải pháp unique constraint hay upsert theo message id.

## Tài liệu tham khảo {#references}

- [Javadoc `ConcurrentHashMap` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html): bảo đảm happens-before của retrieval, weakly consistent iterator, `size` chỉ dùng để ước lượng, yêu cầu "short and simple" của `compute*`.
- [Mã nguồn `ConcurrentHashMap.java` (JDK 21)](https://github.com/openjdk/jdk/blob/jdk-21%2B35/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java): comment "Overview" của phần cài đặt, và các method `putVal`, `get`, `computeIfAbsent`, `transfer`, `addCount`.
- [Package `java.util.concurrent` (Java SE 21), mục "Memory Consistency Properties"](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html#MemoryVisibility): đặt object vào concurrent collection happens-before lần truy cập nó ở thread khác.
- [Javadoc `LongAdder` (Java SE 21)](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/atomic/LongAdder.html): ý tưởng các cell đếm riêng mà `CounterCell` dùng lại.
- Brian Goetz và cộng sự, _Java Concurrency in Practice_: chương 5 "Building Blocks" (§5.2 concurrent collections, §5.6 xây một cache kết quả bằng `ConcurrentHashMap` chứa `Future`, đúng ý tưởng của phiên bản 2), chương 11 "Performance and Scalability" (§11.4.3 lock striping).
