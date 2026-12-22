# Lý thuyết {#theory}

## Bài toán {#problem}

Rất nhiều bài, khi bỏ lớp vỏ đi, chỉ còn một câu hỏi lặp lại: **giá trị v đã xuất hiện chưa, ở index nào, bao nhiêu lần?** Đây là bài toán **dictionary**: giữ một set key thay đổi theo thời gian với ba thao tác `insert(k)`, `search(k)`, `delete(k)`. Hash map là cấu trúc làm cả ba trong O(1) expected.

**Ký hiệu dùng suốt bài.**

- `a[0..n-1]`: array input, `n` phần tử, **unsorted**.
- Duyệt `i` từ `0` tới `n - 1`. Trước bước `i`, các phần tử đã đi qua là prefix `a[0..i-1]`; gọi `S_i = {a[0], ..., a[i-1]}` là set giá trị của prefix đó.
- `M`: hash map lưu thông tin về `S_i`. `M[v]` là value gắn với key `v` (một index, một số đếm, một danh sách...).
- `m`: số bucket của hash table; `α = (số key) / m`: **load factor**.

**Dạng tổng quát.** Ở mỗi bước `i`, cần trả lời một câu hỏi **exact-match** về prefix: "có `j < i` mà `a[j] = q(a[i])` không?", với `q` là một hàm tính được ngay từ `a[i]`. Câu hỏi có thể hỏi sự tồn tại, index `j`, hoặc số lượng `j`.

**Bài đại diện (Two Sum).** Input: `a[0..n-1]` và số nguyên `target`. Output: một cặp index `(j, i)` với `j < i` và `a[j] + a[i] = target`; không có thì trả về array rỗng. Ở đây `q(x) = target - x`.

Ví dụ: `a = [8, 5, 11, 6, 3, 4]`, `target = 10`. Đáp án `[3, 5]`, vì `a[3] + a[5] = 6 + 4 = 10`.

Hai API Java dùng suốt bài:

```java
Map<Integer, Integer> m = new HashMap<>();
m.put(8, 0);                    // insert or overwrite key 8 -> value 0
m.get(8);                       // 0; null when the key is absent
m.getOrDefault(5, 0);           // 0 when 5 is absent
m.merge(8, 1, Integer::sum);    // absent: put 1; present: add 1
Set<Integer> s = new HashSet<>();
s.add(4);                       // true: 4 was absent, now added
s.add(4);                       // false: 4 was already there
s.contains(4);                  // true
```

## Ý tưởng {#idea}

**Brute force.** Với mỗi `i`, quét mọi `j < i` để tìm `a[j] = target - a[i]`:

```java
for (int i = 0; i < n; i++)
    for (int j = 0; j < i; j++)
        if (a[j] + a[i] == target) return new int[]{j, i};
```

Số phép so sánh trong worst case là `0 + 1 + ... + (n - 1) = n(n - 1)/2`, tức **O(n²)**. Với `n = 10⁵` là khoảng 5·10⁹ phép so sánh, trong khi máy chạy khoảng 10⁸ phép tính mỗi giây.

**Phần bị lặp lại.** Vòng `for` bên trong là một linear search trên `S_i`. Nhưng `S_i` chỉ khác `S_{i-1}` đúng một phần tử (`a[i-1]`), vậy mà mỗi lần tìm đều quét lại từ đầu, bỏ phí mọi thứ lần quét trước đã thấy.

**Quan sát then chốt.** Câu hỏi bên trong chỉ là "key `target - a[i]` có trong `S_i` không, ở index nào?": một câu hỏi exact-match cho **một key**. Không cần quét: giữ `S_i` trong một hash map `M` (value → index), mỗi bước hỏi `M` một lần rồi thêm `a[i]` vào. Vòng `for` bên trong biến thành một lần tra O(1) expected.

**Vì sao hash map tra được trong O(1).** Hash table là một array `m` bucket. Hash function `h` biến key thành index bucket trong `[0, m)`; mỗi bucket chứa các entry có cùng `h` (chaining). `search(k)` chỉ tính `h(k)` rồi dò **một** bucket. Với giả thiết simple uniform hashing (mỗi key rơi vào bucket nào cũng đồng khả năng), độ dài expected của một bucket là `α`, nên search tốn O(1 + α). Java `HashMap` giữ `α ≤ 0.75` bằng cách nhân đôi `m` mỗi khi đầy, nên mỗi thao tác là O(1) expected.

Ví dụ ở trên: tới `i = 5` (`x = 4`), brute force quét lại 5 số phía trước để tìm số 6; hash map trả lời "6 ở index 3" bằng một lần tra.

```viz
scene: hashmap-complement
input: 8, 5, 11, 6, 3, 4
target: 10
predict: true
```

## Thuật toán {#algorithm}

Template chung "một lượt, tra trước rồi ghi":

1. Khởi tạo `M` rỗng.
2. Với `i = 0, 1, ..., n - 1`:
   1. Tính key cần hỏi `q = q(a[i])` (Two Sum: `target - a[i]`).
   2. Tra `M[q]`. Có thì dùng nó: trả đáp án, hoặc cộng vào số đếm.
   3. Cập nhật `M` với `a[i]` (ghi index, hoặc tăng số đếm).
3. Hết vòng mà chưa trả về: không có đáp án.

Template Java cho Two Sum:

```java
int[] twoSum(int[] a, int target) {
    Map<Integer, Integer> indexOf = new HashMap<>();   // value -> index, only a[0..i-1]
    for (int i = 0; i < a.length; i++) {
        int need = target - a[i];                      // the partner a[i] needs
        Integer j = indexOf.get(need);                 // query first...
        if (j != null) return new int[]{j, i};
        indexOf.put(a[i], i);                          // ...then insert a[i]
    }
    return new int[0];                                 // no pair
}
```

`indexOf.get` trả về `Integer` (có thể `null`), nên một lần `get` thay được cặp `containsKey` + `get`.

## Tính đúng đắn {#correctness}

**Invariant.** Ở đầu vòng lặp thứ `i`:

- (I1) `indexOf` chứa key `v` khi và chỉ khi `v ∈ S_i`, và `indexOf[v]` là một index `j < i` với `a[j] = v` (index lớn nhất, vì `put` ghi đè).
- (I2) Không có cặp `(j, k)` nào với `j < k < i` mà `a[j] + a[k] = target`.

**Khởi tạo.** `i = 0`: map rỗng và `S_0` rỗng, nên I1 đúng; I2 đúng hiển nhiên vì không có cặp nào.

**Duy trì.** Xét vòng `i`, `need = target - a[i]`.

- Nếu `indexOf.get(need) = j ≠ null`: theo I1, `j < i` và `a[j] = need`, nên `a[j] + a[i] = target`. Trả về `(j, i)` là đúng.
- Nếu `null`: theo I1, không có `j < i` nào có `a[j] = need`, tức không cặp nào kết thúc ở `i`. Cùng với I2, không cặp nào có `k ≤ i`: I2 đúng cho `i + 1`. Sau `put(a[i], i)`, map chứa đúng `S_{i+1}`: I1 đúng cho `i + 1`.

**Kết thúc.** Vòng dừng ở `i = n` mà chưa trả về thì theo I2 không có cặp nào trong cả array: trả array rỗng là đúng. Ngược lại, nếu có đáp án, gọi `(j*, k*)` là cặp có `k*` nhỏ nhất; ở vòng `k*`, theo I1 `a[j*]` đã nằm trong map, nên thuật toán trả về chậm nhất ở vòng `k*`. **Không cặp nào bị bỏ sót**: mỗi cặp được phát hiện đúng lúc đứng ở phần tử thứ hai của nó.

**Vì sao phải tra trước rồi mới ghi.** Ghi trước thì I1 thành "map chứa `S_{i+1}`", tức chứa cả `a[i]`. Khi `a[i] = target / 2`, map trả về chính `i` và thuật toán ghép `a[i]` với chính nó. Với `a = [3, 2, 4]`, `target = 6`, bản ghi-trước trả về `[0, 0]` thay vì `[1, 2]`; với ví dụ ở phần Bài toán, nó trả `[1, 1]` (số 5 tự ghép).

## Độ phức tạp {#complexity}

**Time.** Vòng lặp chạy `n` lần, mỗi lần một `get` và một `put`, mỗi thao tác O(1) expected: tổng **O(n) expected**.

**Resize là amortized O(1).** `HashMap` mặc định có 16 bucket và nhân đôi khi số entry vượt `0.75 × m`, tức lúc có 13, 25, 49, ... entry. Mỗi lần resize chép lại toàn bộ entry: tốn O(số entry lúc đó). Các lần resize xảy ra ở các mốc tăng gấp đôi, nên tổng số entry bị chép qua mọi lần resize không quá khoảng `2n`. Chia đều cho `n` lần `put`: O(1) amortized mỗi lần (aggregate analysis, CLRS mục 17.4 Dynamic tables).

**Worst case.** Nếu mọi key rơi vào cùng một bucket (hash function tệ, hoặc input được dựng để gây collision), bucket thành một list dài `n` và mỗi thao tác tốn O(n): cả thuật toán O(n²). Từ Java 8, một bucket có từ 8 entry trở lên (khi bảng có ít nhất 64 bucket) được đổi thành red-black tree, nên với key `Comparable` như `Integer`, `String`, worst case mỗi thao tác còn O(log n).

**Space.** Map giữ tối đa `n` entry: **O(n)** extra space.

**Key dài.** Key là `String` dài `L` thì tính hash và `equals` tốn O(L) mỗi lần (Java cache hash của `String` sau lần tính đầu). Gom `n` string dài tới `k` bằng key "string đã sort" tốn O(n·k log k).

| Cách giải Two Sum   | Time          | Extra space | Giữ index ban đầu            |
| ------------------- | ------------- | ----------- | ---------------------------- |
| Brute force         | O(n²)         | O(1)        | có                           |
| Sort + Two Pointers | O(n log n)    | O(n)        | phải sort cặp (value, index) |
| Hash map một lượt   | O(n) expected | O(n)        | có                           |

## Các dạng {#variants}

Bốn dạng dưới đây cùng template "duyệt, tra, cập nhật"; chúng chỉ khác ở **key là gì** và **value lưu gì**.

### Tra complement {#complement}

**Dấu hiệu.** Tìm một cặp (hay một bộ) phần tử thoả một quan hệ mà biết một phần tử là **tính ra được** phần tử kia: tổng bằng `target`, hiệu bằng `k`, bằng nhau trong khoảng cách `k`, tỉ số bằng `r`. Array **unsorted**, thường cần index ban đầu.

**Khác template.** Key cần tra là "partner" của `a[i]`; value là index (tìm một cặp) hoặc số đếm (đếm số cặp):

```java
// Contains Duplicate II: the partner is a[i] itself, at most k indices back
Integer j = last.get(a[i]);
if (j != null && i - j <= k) return true;
last.put(a[i], i);                                   // keep the latest index

// Count pairs instead of finding one: value -> count
pairs += count.getOrDefault(target - a[i], 0);
count.merge(a[i], 1, Integer::sum);
```

**Ví dụ.** Contains Duplicate II, `a = [1, 2, 3, 1]`, `k = 3`: ở `i = 3`, `last[1] = 0` và `3 - 0 = 3 ≤ 3`, trả `true`. Với `[1, 2, 3, 1, 2, 3]`, `k = 2`, mọi cặp bằng nhau đều cách nhau 3: trả `false`. Đếm cặp có tổng 6 trong `[1, 5, 3, 3, 3]`: `(1, 5)` và ba cặp `(3, 3)`, tổng 4 cặp. Bài mẫu ở phần Thực hành (Two Sum) là dạng này.

Bài khó hơn cần **nhiều map**: Count Triplets đếm bộ `(i < j < k)` có `a[j] = a[i]·r`, `a[k] = a[j]·r` bằng hai map: số phần tử đơn đã gặp và số cặp đang chờ phần tử thứ ba. Detect Squares tra hai góc còn lại của hình vuông khi đã biết hai góc chéo nhau.

### HashSet: đã gặp chưa {#seen-set}

**Dấu hiệu.** "Có duplicate không", "đã xuất hiện chưa", "hai string có ký tự chung không", "giá trị `x + 1` có tồn tại không". Chỉ cần biết **có hay không**, không cần index hay số lần.

**Khác template.** Không có value; `add` trả `false` khi key đã có, nên tra và ghi gộp làm một:

```java
Set<Integer> seen = new HashSet<>();
for (int x : a)
    if (!seen.add(x)) return true;                   // x was already there
return false;
```

**Ví dụ.** Contains Duplicate, `a = [4, 1, 7, 1]`:

```text
x = 4:  seen {}          → chưa có, thêm 4
x = 1:  seen {4}         → chưa có, thêm 1
x = 7:  seen {4, 1}      → chưa có, thêm 7
x = 1:  seen {4, 1, 7}   → add trả false: có duplicate
```

Longest Consecutive Sequence dùng set theo cách khác: cho mọi số vào set, rồi **chỉ bắt đầu đếm ở số đầu một run**, tức khi `x - 1` không có trong set. `[100, 4, 200, 1, 3, 2]` có ba run `{1, 2, 3, 4}`, `{100}`, `{200}`: đáp án 4. Vòng `while` đếm tiếp `x + 1, x + 2, ...` chỉ chạy từ đầu run, và các run rời nhau, nên tổng số bước `while` bằng tổng độ dài các run trừ số run, tức nhỏ hơn `n` (ở ví dụ là 3 bước). Cả bài O(n) dù có `while` trong `for`. Valid Sudoku dùng 27 set: một set cho mỗi hàng, cột và ô 3×3 (ô thứ `(r / 3) * 3 + c / 3`).

### Đếm frequency {#frequency}

**Dấu hiệu.** "Anagram", "dùng đủ số chữ", "ransom note", "số lần xuất hiện", "k phần tử xuất hiện nhiều nhất". So sánh hai **multiset**: tập có phần tử lặp, số lần lặp có ý nghĩa.

**Khác template.** Value là số đếm. Alphabet nhỏ và cố định thì dùng array thay cho map:

```java
count.merge(x, 1, Integer::sum);                     // general keys
int[] count = new int[26]; count[c - 'a']++;         // lowercase letters only
```

**Ví dụ.** Valid Anagram, `"lemon"` và `"melon"`: cộng 1 cho mỗi chữ của string thứ nhất, trừ 1 cho mỗi chữ của string thứ hai; là anagram khi và chỉ khi mọi số đếm về 0.

```text
sau "lemon":  {l:1, e:1, m:1, o:1, n:1}
sau "melon":  {l:0, e:0, m:0, o:0, n:0}   → mọi số đếm bằng 0: anagram
```

Top K Frequent Elements đếm xong thì đổi chiều: bucket theo số lần (từ 1 tới `n`), duyệt bucket từ cao xuống, được O(n) thay vì sort O(n log n). `[1, 1, 1, 2, 2, 3]`, `k = 2` cho `[1, 2]`. Sherlock and the Valid String đếm hai lớp: số lần của mỗi chữ, rồi số chữ có cùng số lần.

### Gom nhóm theo key chuẩn hoá {#canonical-key}

**Dấu hiệu.** "Gom các phần tử tương đương thành nhóm", "đếm số cặp tương đương": hai phần tử được coi là như nhau theo một quan hệ (anagram của nhau, cùng hình dạng, cùng pattern).

**Khác template.** Tính cho mỗi phần tử một **key chuẩn hoá** `κ(x)` sao cho `x` tương đương `y` **khi và chỉ khi** `κ(x) = κ(y)`, rồi dùng map `key → list` (hoặc `key → số đếm`):

```java
groups.computeIfAbsent(key(s), k -> new ArrayList<>()).add(s);
```

Hai cách chọn key cho anagram: string sau khi sort chữ cái (O(k log k)), hoặc chữ ký đếm 26 chữ `Arrays.toString(count)` (O(k)). Key phải là `String` hay `List`, không phải `char[]`: array hash theo địa chỉ, không theo nội dung.

**Ví dụ.** Group Anagrams, `["tea", "ant", "eat", "tan", "bat"]`:

```text
"tea"  key "aet"   {aet: [tea]}
"ant"  key "ant"   {aet: [tea], ant: [ant]}
"eat"  key "aet"   {aet: [tea, eat], ant: [ant]}
"tan"  key "ant"   {aet: [tea, eat], ant: [ant, tan]}
"bat"  key "abt"   {aet: [tea, eat], ant: [ant, tan], abt: [bat]}
```

Cùng ý "key khác nhau cho phần tử khác nhau": Encode and Decode Strings ghép nhiều string thành một, và cách ghép phải giải ngược được duy nhất. Nối bằng dấu phân cách thì hỏng khi string chứa chính dấu đó; ghi độ dài trước mỗi string (`len#str`) thì không: `["a#b", "", "12#x"]` thành `3#a#b0#4#12#x` và giải ngược đúng.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                      | Kết luận                                  |
| ---------------------------------------------------------------------- | ----------------------------------------- |
| Unsorted array, tìm cặp có tổng / hiệu cho trước, trả về index ban đầu | Tra complement, map value → index         |
| "Có duplicate", "đã gặp chưa", "có phần tử chung"                      | HashSet                                   |
| Anagram, ransom note, "đủ số lượng", top K theo số lần                 | Đếm frequency (map hoặc `int[26]`)        |
| Gom nhóm, đếm cặp "tương đương"                                        | Key chuẩn hoá                             |
| Lời giải đầu tiên có vòng `for` bên trong chỉ để **tìm** một giá trị   | Thay vòng đó bằng một lần tra hash map    |
| Cần "phần tử gần nhất ≤ x", min/max key, duyệt theo thứ tự key         | Không phải hash map: `TreeMap` hoặc sort  |
| Đếm subarray có tổng `k`, array có số âm                               | Prefix Sum + hash map (key là prefix sum) |

**Hash map hay Two Pointers?** Cùng bài "tìm cặp có tổng `target`":

| Tình huống                        | Hash map                     | Two Pointers                             |
| --------------------------------- | ---------------------------- | ---------------------------------------- |
| Array unsorted, cần index ban đầu | O(n), giữ được index         | Phải sort cặp (value, index): O(n log n) |
| Array đã sorted                   | O(n) nhưng tốn O(n) space    | O(n), O(1) extra space: chọn cái này     |
| Đếm **mọi** cặp, có duplicate     | Map value → số đếm, tự nhiên | Phải xử lý nhóm bằng nhau cẩn thận       |

**Hash map hay `TreeMap`?** `HashMap` không giữ thứ tự key: chỉ trả lời được câu hỏi "bằng đúng". `TreeMap` (red-black tree) trả lời thêm `floorKey`, `ceilingKey`, `firstKey` với giá O(log n) mỗi thao tác.

## Lỗi thường gặp {#pitfalls}

- **Tự ghép với chính mình.** Triệu chứng: trả về `[i, i]`, sai khi `target = 2·a[i]`. Nguyên nhân: ghi `a[i]` vào map trước khi tra. Sửa: tra trước, ghi sau (Two Sum).
- **Array làm key.** Triệu chứng: mỗi string thành một nhóm riêng, `get` luôn trả `null`. Nguyên nhân: `char[]`, `int[]` dùng `hashCode`/`equals` theo địa chỉ. Sửa: `new String(chars)` hoặc `Arrays.toString(count)` (Group Anagrams).
- **So sánh `Integer` bằng `==`.** Triệu chứng: đúng với số nhỏ, sai với số lớn. Nguyên nhân: `==` so địa chỉ hai object; Java chỉ cache `Integer` từ -128 tới 127, nên `1000 == 1000` là `false`. Sửa: `equals`, hoặc gán ra `int` trước khi so (bài đếm hai map, như Valid Anagram viết bằng hai `HashMap`).
- **O(n²) ẩn trong bài set.** Triệu chứng: TLE với input nhiều duplicate hoặc một run dài. Nguyên nhân: đếm run từ mọi số, không kiểm tra `x - 1`, hoặc duyệt `a` thay vì duyệt set. Sửa: chỉ đếm từ đầu run, duyệt set (Longest Consecutive Sequence).
- **Set thay cho đếm.** Triệu chứng: trả `true` khi magazine chỉ có một chữ "two" mà note cần hai. Nguyên nhân: set chỉ biết có hay không. Sửa: map value → số đếm, trừ dần (Hash Tables: Ransom Note).
- **Dấu phân cách.** Triệu chứng: decode sai khi string chứa chính dấu đó. Sửa: ghi độ dài trước mỗi string (Encode and Decode Strings).
- **Overflow khi đếm.** Triệu chứng: kết quả âm với `n` lớn. Nguyên nhân: số bộ ba có thể lên cỡ `n³/27`, vượt `int`. Sửa: đếm bằng `long` (Count Triplets).
- **Sửa object sau khi đã làm key.** Triệu chứng: `get` không thấy key vừa `put`. Nguyên nhân: hash tính lúc `put`, đổi nội dung (ví dụ một `List`) là đổi hash. Sửa: chỉ dùng key immutable (`String`, `Integer`, `List.of(...)`).

## Tự kiểm tra {#self-check}

```quiz
q: Unsorted array `a`, tìm hai index `i ≠ j` có `a[i] + a[j] = target` và trả về **index ban đầu**. Cách nào vừa O(n) vừa giữ được index?
- Sort rồi dùng Two Pointers
- Hash map value → index, tra `target - a[i]` trước rồi mới ghi `a[i]` *
- Binary Search `target - a[i]` trên array ban đầu
- Sliding Window
why: Sort làm mất index ban đầu (phải sort kèm index, O(n log n)); Binary Search cần array sorted. Hash map trả lời "có `target - a[i]` chưa, ở đâu" trong O(1) expected.
q: Trong template Two Sum, ở **đầu** vòng lặp thứ `i`, map `indexOf` chứa gì?
- Mọi giá trị của array
- Đúng các giá trị của `a[0..i-1]`, mỗi giá trị kèm một index của nó *
- Đúng các giá trị của `a[0..i]`
- Chỉ các giá trị chưa được ghép cặp
why: Đây là invariant I1. `a[i]` chỉ được ghi **sau** khi tra, nên lúc tra map chưa chứa chính `a[i]`.
q: `a = [3, 2, 4]`, `target = 6`. Nếu code ghi `a[i]` vào map **trước** rồi mới tra `target - a[i]`, kết quả là gì?
- `[1, 2]`
- `[0, 1]`
- `[0, 0]` *
- array rỗng
why: Ở `i = 0`, map vừa có `3:0`, rồi tra `6 - 3 = 3` thấy ngay index 0: số 3 bị ghép với chính nó. Đáp án đúng là `[1, 2]`.
q: Longest Consecutive Sequence có vòng `while` nằm trong vòng `for`. Vì sao vẫn O(n)?
- Vì `HashSet.contains` là O(1)
- Vì `while` chỉ chạy từ số đầu của mỗi run, các run rời nhau, nên tổng số bước `while` không quá `n` *
- Vì mỗi run dài tối đa 2
- Vì vòng `for` duyệt set chứ không duyệt array
why: `contains` O(1) chỉ cho biết mỗi bước rẻ; số bước mới là vấn đề. Mỗi số chỉ được `while` đi qua đúng một lần: lúc đếm run chứa nó, từ đầu run.
q: Group Anagrams dùng `char[]` đã sort làm key của `HashMap`. Chuyện gì xảy ra?
- Chạy đúng, chỉ chậm hơn
- Mỗi string thành một nhóm riêng, vì array hash theo địa chỉ chứ không theo nội dung *
- Lỗi compile
- Chạy đúng nếu các string cùng độ dài
why: Hai `char[]` cùng nội dung là hai object khác nhau với `hashCode` và `equals` mặc định khác nhau. Đổi key thành `new String(chars)`.
q: Dạng nào hợp với "cho hai string, ransom note có viết được từ các chữ của magazine không"?
- HashSet: đã gặp chưa
- Đếm frequency *
- Tra complement
- Key chuẩn hoá
why: Cần biết magazine có **đủ số lần** mỗi chữ, không chỉ có hay không: đếm magazine rồi trừ dần theo note.
```

# Thực hành {#practice}

## Bài mẫu: Two Sum {#worked-example}

**Đề.** Cho array số nguyên `a` và `target`. Trả về index của hai phần tử có tổng bằng `target`. Đề đảm bảo có đúng một đáp án và không dùng một phần tử hai lần.

**Phân tích.** Array **unsorted**, đầu ra là **index ban đầu**: sort sẽ làm mất index. Cặp `(j, i)` có `a[j] = target - a[i]`, tức biết `a[i]` là tính ra được partner của nó. Đây là dạng **tra complement**.

**Dry run** với `a = [8, 5, 11, 6, 3, 4]`, `target = 10`; `8:0` nghĩa là "số 8 ở index 0":

```text
i  x   need  map trước khi tra             quyết định
0  8   2     {}                            chưa có → ghi 8:0
1  5   5     {8:0}                         chưa có → ghi 5:1
2  11  -1    {8:0, 5:1}                    chưa có → ghi 11:2
3  6   4     {8:0, 5:1, 11:2}              chưa có → ghi 6:3
4  3   7     {8:0, 5:1, 11:2, 6:3}         chưa có → ghi 3:4
5  4   6     {8:0, 5:1, 11:2, 6:3, 3:4}    có ở index 3 → trả [3, 5]
```

Ở dòng `i = 1`, `need = 5 = x`: map chưa có 5 vì `a[1]` chưa được ghi, đúng như invariant I1.

**Code.**

```java
class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> indexOf = new HashMap<>();   // value -> index of a[0..i-1]
        for (int i = 0; i < nums.length; i++) {
            Integer j = indexOf.get(target - nums[i]);
            if (j != null) return new int[]{j, i};
            indexOf.put(nums[i], i);
        }
        return new int[0];
    }
}
```

**Độ phức tạp.** O(n) time expected, O(n) extra space, như phần Độ phức tạp.

**Edge case.**

- Hai phần tử bằng nhau: `[3, 3]`, `target = 6` cho `[0, 1]`. Ở `i = 1` map đã có `3:0`.
- `target = 2·a[i]` mà `a[i]` chỉ xuất hiện một lần: `[3, 2, 4]`, `target = 6` cho `[1, 2]`, không phải `[0, 0]`.
- Số âm: `[-3, 7, 1, -1]`, `target = 0` cho `[2, 3]`. Hash map không cần số không âm.
- Không có đáp án (nếu đề cho phép): vòng chạy hết và trả array rỗng.

## Luyện template {#template-drill}

```parsons
title: Two Sum: query, then insert
---
int[] twoSum(int[] a, int target) {
    Map<Integer, Integer> indexOf = new HashMap<>();
    for (int i = 0; i < a.length; i++) {
        int need = target - a[i];
        Integer j = indexOf.get(need);              // @key
        if (j != null) return new int[]{j, i};      // @key
        indexOf.put(a[i], i);                       // @key
    }
    return new int[0];
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 11 "Hash Tables": mục 11.2 (chaining và phân tích simple uniform hashing), 11.3 (hash function), 11.4 (open addressing). Chương 17 "Amortized Analysis", mục 17.4 "Dynamic tables" cho lập luận resize.
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 3.4 "Hash Tables" (separate chaining, linear probing) và 3.5 "Applications".
- [Java SE 21 API: HashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html): load factor, resize, thứ tự duyệt không được đảm bảo.
- [Tech Interview Handbook: Hash table](https://www.techinterviewhandbook.org/algorithms/hash-table/)
- [VisuAlgo: Hash Table](https://visualgo.net/en/hashtable): xem từng bước chaining và probing.
- [NeetCode Roadmap](https://neetcode.io/roadmap), nhóm Arrays & Hashing.
- [LeetCode tag: Hash Table](https://leetcode.com/problem-list/hash-table/)
