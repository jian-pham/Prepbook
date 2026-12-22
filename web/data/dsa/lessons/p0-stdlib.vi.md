# Lý thuyết {#theory}

## Bài toán {#problem}

Rất nhiều bài, bóc phần trang trí ra, chỉ còn: **giữ một tập phần tử thay đổi theo thời gian, và trả lời nhanh một loại câu hỏi về nó**. "Đã gặp `x` chưa?", "`x` xuất hiện mấy lần?", "phần tử nhỏ nhất hiện giờ là gì?", "key gần nhất `≤ x`?". Standard library của Java có sẵn các data structure cho từng loại câu hỏi. Bài toán của mục này: **với mỗi câu hỏi, chọn đúng data structure**, sao cho mỗi thao tác tốn O(1) hay O(log n) thay vì O(n).

Bài toán mẫu dùng suốt phần lý thuyết là **Contains Duplicate**:

- **Input:** array số nguyên `a[0..n-1]`, `n` tới cỡ 10⁵.
- **Output:** `true` nếu có hai index `i ≠ j` mà `a[i] = a[j]`, ngược lại `false`.

**Ví dụ:** `[3, 1, 4, 1, 5, 9]` → `true` (`a[1] = a[3] = 1`); `[1, 2, 3]` → `false`.

## Ý tưởng {#idea}

**Brute force:** so mọi cặp bằng hai vòng `for` lồng nhau: `n(n−1)/2 ≈ 5·10⁹` phép so sánh với `n = 10⁵`, cỡ 50 giây. Giữ các số đã gặp trong một `ArrayList` rồi gọi `list.contains(x)` cũng không khá hơn: `contains` so lần lượt từ đầu list, O(n) mỗi lần, cả bài vẫn Θ(n²).

**Quan sát then chốt:** câu hỏi duy nhất cần trả lời nhanh là **"đã gặp `x` chưa?"**, và một **hash table** trả lời câu đó trong O(1) trung bình. Nó chia chỗ cất thành nhiều **bucket**; một **hash function** tính từ `x` ra số thứ tự bucket của `x`, và `x` chỉ có thể nằm ở bucket đó. Giả sử cho dễ nhìn là 10 bucket và bucket của `x` là `x % 10`. Sau khi thêm 3, 1, 4:

```text
bucket:  0   1   2   3   4   5   6   7   8   9
         .   1   .   3   4   .   .   .   .   .

hỏi 1:   1 % 10 = 1   → mở bucket 1, thấy 1   → đã gặp
hỏi 7:   7 % 10 = 7   → mở bucket 7, trống    → chưa gặp
thêm 14: 14 % 10 = 4  → bucket 4 thành [4, 14]
```

Hỏi chỉ cần mở **một** bucket. Hai phần tử chung bucket (4 và 14) là một **collision**; khi đó so thêm vài phần tử trong bucket. Java dùng `hashCode()` của object và tự tăng số bucket khi tập lớn lên, nên mỗi bucket luôn chứa ít phần tử. `HashSet` cất phần tử; `HashMap` cất cặp key → value theo cùng cách.

Dry run Contains Duplicate với `HashSet`:

```text
bước  x   seen trước bước   đã gặp x?
1     3   {}                không  → thêm 3
2     1   {3}               không  → thêm 1
3     4   {3, 1}            không  → thêm 4
4     1   {3, 1, 4}         có     → trả true
```

## Thuật toán {#algorithm}

1. Tạo `seen` rỗng.
2. Với mỗi `x` trong `a` theo thứ tự: nếu `x ∈ seen` thì trả `true`; ngược lại thêm `x` vào `seen`.
3. Đi hết array mà không trả: trả `false`.

Khi câu hỏi là "**bao nhiêu lần**", thay `HashSet` bằng `HashMap` đếm: lượt 1 đếm, lượt 2 đọc kết quả theo đúng thứ tự cần.

```java
import java.util.*;

class Solution {
    public boolean containsDuplicate(int[] nums) {
        Set<Integer> seen = new HashSet<>();
        for (int x : nums) {
            if (seen.contains(x)) return true;   // x met before: duplicate
            seen.add(x);                         // remember x
        }
        return false;
    }

    public int firstUniqChar(String s) {
        Map<Character, Integer> count = new HashMap<>();
        for (char c : s.toCharArray())           // pass 1: count
            count.put(c, count.getOrDefault(c, 0) + 1);
        for (int i = 0; i < s.length(); i++)     // pass 2: in the string's order
            if (count.get(s.charAt(i)) == 1) return i;
        return -1;                               // every character repeats
    }
}
```

Khai báo bằng interface (`Set`, `Map`), khởi tạo bằng class cụ thể (`HashSet`, `HashMap`): đổi sang `TreeMap` chỉ sửa một chỗ. `getOrDefault(c, 0)` coi key chưa có là 0; viết `count.get(c) + 1` thì lần đầu gặp `c` sẽ throw `NullPointerException`, vì `get` trả `null` và Java không unbox được `null`.

## Tính đúng đắn {#correctness}

**Bất biến** của vòng lặp Contains Duplicate: trước khi xét `a[i]`, `seen = {a[0], …, a[i−1]}` và các phần tử đó đôi một khác nhau.

- **Khởi tạo:** `i = 0`, `seen` rỗng.
- **Duy trì:** nếu `a[i] ∈ seen` thì có `j < i` với `a[j] = a[i]`: trả `true` là đúng. Nếu không, thêm `a[i]` giữ bất biến cho `i + 1`.
- **Kết thúc:** đi hết array mà không trả, nghĩa là mọi `a[i]` khác mọi phần tử trước nó: không có duplicate, trả `false`.

**Hợp đồng `equals` / `hashCode`.** Hash table chỉ đúng khi: hai object `equals` nhau thì **phải** có cùng `hashCode()`. Vi phạm thì hai phần tử bằng nhau rơi vào hai bucket khác nhau và `contains` trả sai. `Integer`, `String`, `Character` đã tuân thủ; class tự viết dùng làm key thì phải override cả hai. Cũng vì vậy, đừng sửa một object sau khi đã đưa nó làm key: hash đổi mà nó vẫn nằm ở bucket cũ.

**Vì sao O(1) trung bình.** Với `n` phần tử và `m` bucket, gọi `α = n/m` là **load factor**. Nếu hash function rải các key đều và độc lập lên các bucket (giả thiết simple uniform hashing), một lần tìm tốn trung bình O(1 + α) (CLRS mục 11.2). `HashMap` của Java giữ `α ≤ 0.75` (load factor mặc định) bằng cách gấp đôi số bucket khi vượt ngưỡng; mỗi lần gấp đôi chép lại mọi phần tử, nhưng tính amortized vẫn là O(1) mỗi lần thêm. Đây là chặn **trung bình**: nếu nhiều key cố tình cùng bucket thì một bucket dài ra (Java 8 trở đi đổi bucket quá dài thành cây cân bằng để giữ O(log n)).

## Độ phức tạp {#complexity}

| Cách giải Contains Duplicate | Time | Space |
| --- | --- | --- |
| Hai vòng `for` | Θ(n²) | O(1) |
| `ArrayList.contains` trong vòng lặp | Θ(n²) | Θ(n) |
| Sort rồi so hai phần tử kề nhau | Θ(n log n) | O(log n) |
| `HashSet` | Θ(n) trung bình | Θ(n) |

Chi phí từng thao tác của các collection hay dùng:

| Collection | Thao tác chính | Chi phí |
| --- | --- | --- |
| `ArrayList` | `get(i)`, `add(x)` ở cuối | O(1), O(1) amortized |
| `ArrayList` | `contains(x)`, `remove(0)`, `add(0, x)` | O(n) |
| `HashSet`, `HashMap` | `add`, `contains`, `remove`, `get`, `put` | O(1) trung bình |
| `TreeSet`, `TreeMap` | thêm, tìm, xoá, `floorKey`, `ceilingKey`, min, max | O(log n) |
| `ArrayDeque` | thêm, bỏ ở hai đầu | O(1) amortized |
| `PriorityQueue` | `offer`, `poll` | O(log n) |
| `PriorityQueue` | `peek` | O(1) |

`remove(0)` trên `[5, 7, 9, 11]` phải dời 3 phần tử còn lại sang trái một ô: đó là chi phí O(n).

## Các dạng {#variants}

### HashSet: đã gặp x chưa? {#hash-set}

**Dấu hiệu:** duplicate, phần tử chung của hai tập, số phần tử khác nhau.

**Khác template:** đổi việc làm khi `contains` trả `true`, hoặc đổi thứ cho vào set.

- Intersection of Two Arrays: cho array thứ nhất vào `set1`; đi array thứ hai, phần tử nào có trong `set1` thì thêm vào set kết quả (set tự bỏ trùng). `[1, 2, 2, 1]` và `[2, 2]` → `[2]`.
- Java Hashset: mỗi lần nhận một cặp tên, in số cặp **khác nhau** đã gặp. Ghép cặp thành một key `a + " " + b` rồi in `set.size()` sau mỗi lần `add`. Năm cặp `(john, tom), (john, mary), (john, tom), (mary, anna), (mary, anna)` → `1 2 2 3 3`.

### HashMap: đếm số lần {#hash-map}

**Dấu hiệu:** "xuất hiện mấy lần", "lần đầu xuất hiện duy nhất", so hai tập có lặp (anagram).

**Khác template:** `HashMap<K, Integer>` với `getOrDefault` (hoặc `merge(k, 1, Integer::sum)`); hai lượt nếu cần giữ thứ tự gốc.

```text
First Unique Character, s = "swiss"
lượt 1:  s → {s=1}   w → {s=1, w=1}   i → {s=1, w=1, i=1}   s → {s=2, ...}   s → {s=3, ...}
lượt 2:  i = 0: 's' đếm được 3 → bỏ qua;   i = 1: 'w' đếm được 1 → trả 1
```

Valid Anagram: đếm string thứ nhất cộng, string thứ hai trừ; anagram khi mọi bộ đếm về 0. Chỉ có chữ thường thì `int[26]` thay cho `HashMap`. collections.Counter(): đếm số giày mỗi cỡ, mỗi khách mua thì trừ 1 nếu cỡ đó còn hàng.

### Sort và Comparator {#sort-comparator}

**Dấu hiệu:** cần thứ tự khác số tăng dần: theo độ dài, theo nhiều tiêu chí.

**Khác template:** không cần collection mới, chỉ cần một **comparator**: hàm `(p, q)` trả số âm nếu `p` đứng trước, 0 nếu ngang nhau, số dương nếu đứng sau.

```java
words.sort(Comparator.comparingInt(String::length)     // shorter first
        .thenComparing(Comparator.naturalOrder()));     // then A to Z
Arrays.sort(intervals, (x, y) -> Integer.compare(x[0], y[0]));  // 2-D array by column 0
```

`[pear, fig, apple, kiwi, date]` → `[fig, date, kiwi, pear, apple]`. Dùng `Integer.compare(x, y)`, đừng viết `x - y`: với `x = 2·10⁹`, `y = −2·10⁹` hiệu overflow thành `−294967296` và thứ tự bị đảo. Phần Sorting ở giai đoạn 1 dạy dạng này kỹ hơn.

### ArrayDeque và PriorityQueue {#deque-heap}

**Dấu hiệu:** cặp ngoặc lồng nhau, phần tử vào trước ra trước, window trượt, lấy phần tử nhỏ nhất (ưu tiên cao nhất) liên tục.

**Khác template:** `ArrayDeque` làm **stack** (`push`, `pop`, `peek`) hoặc **queue** (`offer`, `poll`), O(1) ở cả hai đầu; không dùng class `Stack` (cũ, đồng bộ hoá thừa) và `LinkedList` (mỗi phần tử một node, chậm hơn). `PriorityQueue` là **min-heap**: `poll` luôn trả phần tử nhỏ nhất theo comparator, O(log n).

- Java Stack: gặp ngoặc mở thì `push`; gặp ngoặc đóng thì `pop` và kiểm tra cùng loại; cuối cùng stack phải rỗng. `"({()})"` → đúng, `"{}("` → sai.
- Java Dequeue: window dài `m` bằng `ArrayDeque` cộng một `HashMap` đếm số giá trị khác nhau trong window. `[5, 3, 5, 2, 3, 2]`, `m = 3` → 3.
- Java Priority Queue: comparator theo điểm giảm dần, rồi tên, rồi id. Lưu ý: in `PriorityQueue` hay duyệt nó bằng `for` **không** ra thứ tự đã sắp; `[5, 1, 4, 2, 3]` in ra `[1, 2, 4, 5, 3]`, chỉ `poll` lần lượt mới ra `1 2 3 4 5`.

## Nhận diện và phân biệt {#recognition}

| Câu hỏi cần trả lời nhanh | Collection |
| --- | --- |
| Đã gặp `x` chưa? | `HashSet`, O(1) trung bình |
| `x` xuất hiện mấy lần? `x` ứng với value nào? | `HashMap`, O(1) trung bình |
| Key gần nhất `≤ x` hay `≥ x`; min, max của tập đang thay đổi | `TreeMap` / `TreeSet` (`floorKey`, `ceilingKey`), O(log n) |
| Lấy phần tử nhỏ nhất (lớn nhất) liên tục | `PriorityQueue`, O(log n) |
| Vào sau ra trước, vào trước ra trước | `ArrayDeque` |
| Phần tử thứ `i` là gì? | `ArrayList` hay array |
| Key là chữ thường hay số nhỏ | `int[26]`, `boolean[]`: nhanh hơn mọi collection |

| Dễ nhầm | Khi nào dùng cái nào |
| --- | --- |
| `HashMap` và `TreeMap` | Chỉ cần tra đúng key: `HashMap`, O(1). Cần thứ tự key, key gần nhất, duyệt theo thứ tự: `TreeMap`, O(log n). `TreeMap` với `{10, 20, 30}`: `floorKey(25) = 20`, `ceilingKey(25) = 30` |
| `ArrayList.contains` và `HashSet.contains` | Cùng câu hỏi, nhưng list O(n), set O(1); trong vòng lặp `n` lần là khác biệt giữa Θ(n²) và Θ(n) |

## Lỗi thường gặp {#pitfalls}

- **`NullPointerException` khi đếm.** Nguyên nhân: `count.get(c) + 1` khi `c` chưa có; `get` trả `null`, unbox ra lỗi. Sửa: `getOrDefault(c, 0) + 1` hoặc `merge(c, 1, Integer::sum)` (First Unique Character in a String).
- **So hai số đếm bằng `==` ra sai với số lớn.** Nguyên nhân: `map.get(a) == map.get(b)` so hai object `Integer`, chỉ đúng trong `-128..127`. Sửa: `.equals()` hay gán sang `int` trước.
- **`Arrays.asList(nums)` với `int[] nums` cho list một phần tử.** Nguyên nhân: generic không nhận kiểu nguyên thủy, cả array thành một phần tử. Sửa: duyệt `nums` và `add` từng số.
- **Duyệt `PriorityQueue` không ra thứ tự.** Nguyên nhân: heap chỉ đảm bảo phần tử đầu nhỏ nhất. Sửa: `poll` lần lượt (Java Priority Queue).
- **`ConcurrentModificationException`.** Nguyên nhân: thêm hay xoá phần tử của collection trong khi duyệt nó bằng `for-each`. Sửa: dùng `Iterator.remove()`, `removeIf`, hoặc gom thay đổi rồi áp dụng sau.
- **TLE với `ArrayList.contains` hay `list.remove(0)` trong vòng lặp.** Nguyên nhân: mỗi lần O(n). Sửa: `HashSet` cho tra cứu, `ArrayDeque` cho bỏ ở đầu (Contains Duplicate).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao `HashSet.contains` nhanh hơn `ArrayList.contains`?
- `HashSet` giữ phần tử theo thứ tự tăng dần
- Hash function chỉ ra đúng một bucket cần mở, nên không phải so với mọi phần tử *
- `HashSet` không cho phần tử trùng nên nhỏ hơn
- `ArrayList` phải sort trước khi tìm
why: `ArrayList` so lần lượt từ đầu, O(n). `HashSet` tính bucket của `x` rồi chỉ xem vài phần tử trong bucket đó, O(1) trung bình.
q: `Map<Character, Integer> count` chưa có key `'z'`. `int v = count.get('z') + 1;` thì sao?
- `v = 1`
- `v = 0`
- Throw `NullPointerException` *
- Lỗi compile
why: `get` trả `null` khi chưa có key; cộng với 1 cần unbox `null` thành `int`, nên throw. Dùng `getOrDefault('z', 0)`.
q: Class `Point` tự viết override `equals` nhưng **không** override `hashCode`. Dùng nó trong `HashSet` thì sao?
- Chạy đúng như bình thường
- Hai `Point` bằng nhau có thể rơi vào hai bucket khác nhau, nên `contains` trả `false` sai *
- Lỗi compile
- `HashSet` tự gọi `equals` với mọi phần tử nên vẫn đúng
why: Hợp đồng: `equals` bằng nhau thì `hashCode` phải bằng nhau. `hashCode` mặc định khác nhau cho hai object khác nhau, nên set tìm sai bucket.
q: Cần tìm key lớn nhất `≤ x` trong một tập key đang thay đổi. Dùng gì?
- `HashMap`
- `TreeMap.floorKey(x)` *
- `PriorityQueue`
- `ArrayList` rồi `contains`
why: `TreeMap` giữ key theo thứ tự nên trả key gần nhất trong O(log n). `HashMap` không có thứ tự, phải duyệt mọi key.
q: `PriorityQueue` chứa `5, 1, 4, 2, 3`. In nó bằng `System.out.println(pq)` ra gì?
- `[1, 2, 3, 4, 5]`
- `[5, 1, 4, 2, 3]`
- Thứ tự của array bên trong heap, chỉ chắc chắn phần tử đầu là nhỏ nhất *
- Lỗi vì `PriorityQueue` không in được
why: Heap chỉ đảm bảo `parent ≤ child`. Ở đây in ra `[1, 2, 4, 5, 3]`; muốn thứ tự tăng dần phải `poll` lần lượt.
q: Contains Duplicate với `n = 10⁵`. Lời giải nào **không** kịp time limit 1 giây?
- `HashSet`
- Sort rồi so hai phần tử kề nhau
- Giữ các số đã gặp trong `ArrayList`, gọi `contains` cho mỗi số *
- `HashMap` đếm số lần
why: `ArrayList.contains` là O(n), gọi `n` lần là Θ(n²), khoảng 5·10⁹ phép. Hai cách kia là Θ(n) và Θ(n log n).
```

# Thực hành {#practice}

## Bài mẫu: Contains Duplicate {#worked-example}

**Đề (tóm tắt):** cho array số nguyên `nums`; trả `true` nếu có giá trị xuất hiện ít nhất hai lần, ngược lại `false`.

**Phân tích.** Câu hỏi lặp đi lặp lại cho mỗi phần tử là "đã gặp chưa?": dạng HashSet. `n` tới cỡ 10⁵ nên Θ(n²) là TLE; `HashSet` cho Θ(n).

**Dry run** với `[3, 1, 4, 1, 5, 9]`:

```text
bước  x   seen trước bước   seen.contains(x)   hành động
1     3   {}                false              add 3
2     1   {3}               false              add 1
3     4   {3, 1}            false              add 4
4     1   {3, 1, 4}         true               return true
```

Dừng ở bước 4; hai số 5 và 9 không cần xét.

**Code:**

```java
class Solution {
    public boolean containsDuplicate(int[] nums) {
        Set<Integer> seen = new HashSet<>();
        for (int x : nums) {
            if (!seen.add(x)) return true;   // add returns false when x was already there
        }
        return false;
    }
}
```

`Set.add` trả `false` khi phần tử đã có, nên một lần gọi thay cho `contains` rồi `add`.

**Độ phức tạp:** Θ(n) time trung bình (mỗi phần tử một lần `add`, O(1) trung bình); Θ(n) space cho `seen` ở worst case (không có duplicate).

**Edge case:** `n = 1` (`false`); mọi phần tử khác nhau (`[1, 2, 3]` → `false`, đi hết array); duplicate ở ngay hai phần tử đầu (dừng ở bước 2); số âm (không ảnh hưởng hash).

## Luyện template {#template-drill}

```parsons
title: Count with a HashMap, then read in order
---
int firstUniqChar(String s) {
    Map<Character, Integer> count = new HashMap<>();
    for (char c : s.toCharArray())
        count.put(c, count.getOrDefault(c, 0) + 1);   // @key
    for (int i = 0; i < s.length(); i++)              // @key
        if (count.get(s.charAt(i)) == 1) return i;    // @key
    return -1;
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, Introduction to Algorithms (CLRS, 3rd ed.), chương 11 "Hash Tables": mục 11.2 "Hash tables" (chaining, load factor, O(1 + α)), mục 11.3 "Hash functions".
- [Oracle: Java Collections tutorial](https://docs.oracle.com/javase/tutorial/collections/): các interface `Set`, `Map`, `Queue`, `Deque` và class cài đặt.
- [Java SE 17 API: HashMap](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/HashMap.html): load factor, hiệu năng, hợp đồng `equals` / `hashCode`.
- [Python docs: collections](https://docs.python.org/3/library/collections.html) và [Python Wiki: TimeComplexity](https://wiki.python.org/moin/TimeComplexity): bản Python của các collection và complexity của chúng.
