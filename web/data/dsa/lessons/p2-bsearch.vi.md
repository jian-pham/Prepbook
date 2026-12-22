# Lý thuyết {#theory}

## Bài toán {#problem}

Binary Search tìm **index đầu tiên** thoả một điều kiện, khi điều kiện đó đổi giá trị **đúng một lần** dọc theo array. Mỗi bước nhìn một phần tử ở giữa đoạn còn nghi ngờ và bỏ hẳn một nửa đoạn đó.

**Ký hiệu dùng suốt bài.**

- `a[0..n-1]`: array **sorted** không giảm, `n` phần tử; `x`: giá trị cần tìm.
- **Predicate** `p(i)`: một điều kiện đúng / sai trên index. `p` là **monotonic** nếu dãy `p(0), p(1), ..., p(n-1)` có dạng `F F ... F T T ... T` (có thể toàn F hoặc toàn T).
- Bài toán chuẩn: tìm `first(p)`, index nhỏ nhất có `p(i) = T`; toàn F thì trả `n`.
- **Lower bound**: `lowerBound(x) = first(a[i] ≥ x)`. **Upper bound**: `upperBound(x) = first(a[i] > x)`.
- `lo`, `hi`: hai đầu của đoạn ứng viên `[lo, hi]`; `mid`: index được thử.

Từ hai hàm này suy ra mọi câu hỏi thường gặp trên sorted array: index của `x` (nếu `a[lowerBound(x)] = x`), insert position (`lowerBound(x)`), lần xuất hiện cuối (`upperBound(x) - 1`), số phần tử `< x` (`lowerBound(x)`), số lần `x` xuất hiện (`upperBound(x) - lowerBound(x)`).

Ví dụ `a = [1, 3, 5, 7, 9, 11, 13]`, `x = 8`:

```text
index:      0   1   2   3   4   5   6
a[i]:       1   3   5   7   9   11  13
a[i] ≥ 8?   F   F   F   F   T   T   T     → lowerBound(8) = 4
```

## Ý tưởng {#idea}

**Brute force.** Quét từ trái, dừng ở phần tử đầu tiên `≥ x`: O(n) mỗi lần tìm. Một lần thì đủ nhanh; `q = 10⁵` lần tìm trên `n = 10⁵` phần tử là 10¹⁰ bước.

**Phần bị thừa.** Linear search đọc từng phần tử dù `a` đã sorted: đọc `a[3] = 7 < 8` xong, nó vẫn đọc `a[0]`, `a[1]`, `a[2]`, những phần tử chắc chắn còn nhỏ hơn.

**Quan sát then chốt.** Vì `p(i) = (a[i] ≥ x)` monotonic, **một lần thử** ở `mid` cho biết `p` trên **cả một nửa**:

- `p(mid) = F`: mọi `i ≤ mid` cũng F (chúng còn nhỏ hơn). Chữ T đầu tiên nằm bên phải `mid`.
- `p(mid) = T`: mọi `i ≥ mid` cũng T. Chữ T đầu tiên là `mid` hoặc nằm bên trái nó.

Mỗi lần thử bỏ được khoảng một nửa số ứng viên: `n` ứng viên chỉ cần khoảng `log₂ n` lần thử. Với `n = 10⁶` là tối đa 20 bước thay vì 10⁶.

```viz
scene: binary-search-lower-bound
input: 1, 3, 5, 7, 9, 11, 13
target: 8
predict: true
```

## Thuật toán {#algorithm}

1. `lo = 0`, `hi = n`. Đáp án nằm trong `[lo, hi]`; `hi = n` nghĩa là "không phần tử nào đạt".
2. Trong khi `lo < hi`:
   1. `mid = lo + (hi - lo) / 2`, nên `lo ≤ mid < hi`.
   2. `p(mid) = T`: `hi = mid`.
   3. `p(mid) = F`: `lo = mid + 1`.
3. Trả về `lo` (lúc này `lo == hi`).

```java
int lowerBound(int[] a, int x) {           // smallest i with a[i] >= x; a.length if none
    int lo = 0, hi = a.length;              // the answer is always in [lo, hi]
    while (lo < hi) {                       // lo == hi: one candidate left
        int mid = lo + (hi - lo) / 2;       // lo <= mid < hi
        if (a[mid] >= x) hi = mid;          // mid passes: answer is mid or to its left
        else lo = mid + 1;                  // mid fails: answer is to its right
    }
    return lo;
}

int search(int[] a, int x) {                // index of x, or -1
    int i = lowerBound(a, x);
    return (i < a.length && a[i] == x) ? i : -1;
}
```

Đổi predicate là có hàm khác: `upperBound` chỉ thay `a[mid] >= x` bằng `a[mid] > x`. Dùng **một** template này cho mọi bài.

## Tính đúng đắn {#correctness}

**Invariant.** Ở đầu mỗi vòng lặp:

- (I1) mọi `i < lo` có `p(i) = F`;
- (I2) mọi `i` với `hi ≤ i < n` có `p(i) = T`.

Hai điều này nói đúng một câu: `first(p)` nằm trong `[lo, hi]`.

**Khởi tạo.** `lo = 0`: không có `i < 0`, I1 đúng. `hi = n`: không có `i` nào trong `[n, n)`, I2 đúng.

**Duy trì.** Vì `lo < hi` và chia lấy phần nguyên, `lo ≤ mid < hi`, nên `a[mid]` luôn hợp lệ.

- `p(mid) = T`: `p` monotonic nên mọi `i ≥ mid` có `p(i) = T`. Gán `hi = mid` giữ I2.
- `p(mid) = F`: mọi `i ≤ mid` có `p(i) = F`. Gán `lo = mid + 1` giữ I1.

**Kết thúc.** Mỗi vòng, `hi = mid < hi` hoặc `lo = mid + 1 > lo`: độ dài `hi - lo` giảm hẳn, nên vòng lặp dừng, và dừng khi `lo == hi`. Theo I1 mọi index trước `lo` là F; theo I2 mọi index từ `lo` trở đi là T (hoặc `lo = n`). Vậy `lo = first(p)`. Không bỏ sót: mỗi index bị loại đều đã được chứng minh là F (bên trái) hoặc là T nhưng không phải T **đầu tiên** (bên phải `mid`).

**Vì sao các chi tiết phải đúng như vậy.**

- `hi = mid`, không phải `mid - 1`: `mid` là T và có thể chính là T đầu tiên.
- `lo = mid + 1`, không phải `mid`: `mid` là F, giữ lại nó thì khi `hi = lo + 1`, `mid = lo` và vòng lặp đứng yên mãi.
- `mid = lo + (hi - lo) / 2`, không phải `(lo + hi) / 2`: với `lo = hi = 2·10⁹` (hay gặp khi tìm trên một range giá trị), `lo + hi` tràn `int` thành `-147483648`.

## Độ phức tạp {#complexity}

**Time.** Gọi `C = hi - lo + 1` là số ứng viên, ban đầu `n + 1`. Một vòng lặp đưa `C` về tối đa `⌈C / 2⌉`: còn `[lo, mid]` (`⌊(C - 1)/2⌋ + 1` ứng viên) hoặc `[mid + 1, hi]` (ít hơn hoặc bằng). Từ `n + 1` về 1 mất tối đa `⌈log₂(n + 1)⌉` vòng: **O(log n)**. Ví dụ ở trên: 8 → 4 → 2 → 1 ứng viên, 3 vòng. `n = 10⁵` cần tối đa 17 vòng, `n = 10⁶` tối đa 20.

**Space.** Ba biến: **O(1)**.

**Nhiều câu hỏi.** Dữ liệu chưa sorted thì sort một lần O(n log n), sau đó mỗi câu hỏi O(log n): tổng O((n + q) log n) thay vì O(n·q).

| Cách                         | Một lần tìm   | `q` lần tìm trên `n` phần tử            |
| ---------------------------- | ------------- | --------------------------------------- |
| Linear search                | O(n)          | O(n·q)                                  |
| Sort một lần + Binary Search | O(log n)      | O((n + q) log n)                        |
| Hash map (chỉ tìm bằng)      | O(1) expected | O(n + q), không trả lời được "gần nhất" |

## Các dạng {#variants}

Mọi dạng dưới đây dùng **cùng vòng lặp**; chúng chỉ khác ở **predicate** và ở **đoạn tìm** (`lo`, `hi` ban đầu).

### Lower bound / upper bound {#lower-bound}

**Dấu hiệu.** Sorted array; tìm index của `x`, insert position, lần xuất hiện đầu / cuối, số phần tử `< x` hay `≤ x`.

**Khác template.** Chỉ đổi predicate và cách đọc kết quả:

```java
int first = lowerBound(a, x);               // first i with a[i] >= x
int last  = upperBound(a, x) - 1;           // last i with a[i] <= x (upperBound: a[mid] > x)
boolean found = first < a.length && a[first] == x;
int count = upperBound(a, x) - lowerBound(a, x);
```

**Ví dụ.** Find First and Last Position, `a = [5, 7, 7, 8, 8, 8, 10]`, `x = 8`:

```text
index:      0   1   2   3   4   5   6
a[i]:       5   7   7   8   8   8   10
a[i] ≥ 8?   F   F   F   T   T   T   T   → đầu = 3
a[i] > 8?   F   F   F   F   F   F   T   → cuối = 6 - 1 = 5
```

Với số nguyên, `upperBound(x) = lowerBound(x + 1)`, nên chỉ cần một hàm. `x = 6` không có: `lowerBound(6) = 3` nhưng `a[3] = 8 ≠ 6`, trả `[-1, -1]`. Bài mẫu ở phần Thực hành (Search Insert Position) thuộc dạng này.

### Nhiều query: floor, ceiling, rank {#sorted-queries}

**Dấu hiệu.** Rất nhiều câu hỏi trên cùng một dữ liệu đã sorted (hoặc được thêm vào theo thứ tự tăng): "giá trị tại thời điểm gần nhất `≤ t`", "đứng hạng mấy", "có phần tử nào bằng `money - c` không".

**Khác template.** Floor (phần tử cuối `≤ t`) là `upperBound(t) - 1`; ceiling (phần tử đầu `≥ t`) là `lowerBound(t)`. Sort một lần, mỗi câu hỏi O(log n):

```java
int i = upperBound(times, t) - 1;           // last time <= t
return i < 0 ? "" : values.get(i);          // no time <= t yet
```

**Ví dụ.** Time Based Key-Value Store: `set("foo", "bar", 1)`, rồi `get("foo", 3)` lấy bản ghi cuối có thời điểm `≤ 3`, tức `"bar"`; sau `set("foo", "bar2", 4)`, `get("foo", 5)` cho `"bar2"`, còn `get("foo", 0)` cho `""`. Thời điểm `set` tăng dần nên list của mỗi key đã sorted sẵn. Climbing the Leaderboard dùng dense ranking: bỏ điểm duplicate, rồi hạng của điểm `s` là (số điểm khác nhau lớn hơn `s`) + 1; bảng `[100, 100, 50, 40, 40, 20, 10]` với người chơi `[5, 25, 50, 120]` cho hạng `[6, 4, 2, 1]`. Ice Cream Parlor sort cặp (giá, index) rồi với mỗi giá `c` tìm `money - c` ở phần sau: `[1, 4, 5, 3, 2]`, `money = 4` cho `1 4`.

### Rotated sorted array {#rotated}

**Dấu hiệu.** Array sorted rồi bị rotate tại một điểm không biết trước (`[4, 5, 6, 7, 0, 1, 2]`); đề đòi O(log n).

**Khác template.** Array không sorted, nhưng predicate `p(i) = (a[i] ≤ a[n - 1])` vẫn có dạng F…F T…T, và T đầu tiên chính là phần tử nhỏ nhất. Phần tử cuối luôn đạt nên đặt `hi = n - 1`:

```java
int lo = 0, hi = n - 1;
while (lo < hi) {
    int mid = lo + (hi - lo) / 2;
    if (a[mid] <= a[n - 1]) hi = mid;       // mid is in the right (smaller) part
    else lo = mid + 1;                      // mid is in the left (larger) part
}
return a[lo];                               // the minimum
```

**Ví dụ.** Find Minimum in Rotated Sorted Array, `[4, 5, 6, 7, 0, 1, 2]`:

```text
a[i]:       4   5   6   7   0   1   2
a[i] ≤ 2?   F   F   F   F   T   T   T

bước  lo  mid  hi   so sánh       quyết định
1     0   3    6    a[3] = 7 > 2  → lo = 4
2     4   5    6    a[5] = 1 ≤ 2  → hi = 5
3     4   4    5    a[4] = 0 ≤ 2  → hi = 4
dừng  4        4                  → nhỏ nhất: a[4] = 0
```

Search in Rotated Sorted Array tìm `x`: ở mỗi `mid`, ít nhất một nửa đã sorted (nửa trái sorted khi `a[lo] ≤ a[mid]`); `x` nằm trong range giá trị của nửa đó thì đi vào đó, không thì sang nửa kia. Tìm 0 trong array trên cho index 4. Có **duplicate** (Find Minimum in Rotated Sorted Array II) thì predicate gãy: `[1, 1, 1, 0, 1]` cho `a[i] ≤ 1` toàn T và template trên trả 1 thay vì 0. Cách xử lý: so `a[mid]` với `a[hi]`; bằng nhau thì chỉ bỏ được `a[hi]` (`hi--`), nên worst case thành O(n).

### Sorted matrix {#matrix}

**Dấu hiệu.** Matrix `m × n` có hàng sorted và hàng sau lớn hơn hàng trước; hoặc chỉ biết mỗi hàng và mỗi cột sorted.

**Khác template.** Loại thứ nhất là một sorted array dài `m·n` viết thành nhiều dòng: index `k` ứng với cell `(k / n, k % n)`, chạy lower bound trên `[0, m·n)`:

```java
if (mat[mid / cols][mid % cols] >= x) hi = mid; else lo = mid + 1;
```

Loại thứ hai (hàng sorted, cột sorted, nhưng không nối thành một dãy) **không** làm phẳng được. Đi từ góc trên phải: lớn hơn `x` thì cả cột bên dưới còn lớn hơn, bỏ cột; nhỏ hơn `x` thì cả hàng bên trái còn nhỏ hơn, bỏ hàng. O(m + n), cùng lập luận "bỏ cả hàng hoặc cả cột" như Two Pointers.

**Ví dụ.** Search a 2D Matrix `[[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]]` (4 cột): `k = 6` là cell `(6 / 4, 6 % 4) = (1, 2)`, giá trị 16; tìm 3 cho `true`, 13 cho `false`. Search a 2D Matrix II với matrix 5×5 của đề: tìm 5 cho `true`; làm phẳng rồi chạy lower bound thì ra `false`, vì dãy làm phẳng không sorted. Kth Smallest Element in a Sorted Matrix Binary Search trên **giá trị** (đếm số phần tử `≤ v` bằng cách đi từ góc) chứ không trên index: `[[1, 5, 9], [10, 11, 13], [12, 13, 15]]`, `k = 8` cho 13. Cách tìm trên giá trị là pattern Binary Search trên đáp án.

### Predicate trên index {#predicate}

**Dấu hiệu.** Array không sorted (hoặc sorted theo kiểu đặc biệt) nhưng đề vẫn đòi O(log n): tìm một peak, tìm phần tử không có cặp, median của hai sorted array.

**Khác template.** Binary Search không thật sự cần `a` sorted. Nó cần: (1) một invariant "đoạn `[lo, hi]` chứa ít nhất một đáp án"; (2) một phép thử ở `mid` cho biết nửa nào chắc chắn còn chứa đáp án. Việc khó là **thiết kế phép thử**:

```java
// Find Peak Element: walk uphill; a[-1] = a[n] = -infinity
if (a[mid] > a[mid + 1]) hi = mid;          // downhill: a peak at mid or to its left
else lo = mid + 1;                          // uphill: a peak to the right

// Single Element in a Sorted Array: before the single one, pairs start at even indices
if (mid % 2 == 1) mid--;
if (a[mid] != a[mid + 1]) hi = mid;         // pairing broken at or before mid
else lo = mid + 2;
```

**Ví dụ.** Find Peak Element không có predicate monotonic (`[1, 3, 2, 4, 1]` có hai peak), nhưng invariant vẫn giữ được: nếu `a[mid] < a[mid + 1]`, đi lên mãi về bên phải phải gặp một peak vì `a[n] = -∞`. `[1, 2, 3, 1]` cho 2; `[1, 2, 1, 3, 5, 6, 4]` cho 5 (index 1 cũng đúng). Single Element: `[1, 1, 2, 3, 3, 4, 4, 8, 8]` cho 2, `[3, 3, 7, 7, 10, 11, 11]` cho 10. Median of Two Sorted Arrays tìm **điểm cắt** `i` trên array ngắn hơn (lấy `i` phần tử của A và `half - i` phần tử của B sang bên trái) với predicate monotonic `A[i] ≥ B[half - i - 1]`: O(log min(m, n)); `[1, 3]` và `[2]` cho 2.0, `[1, 2]` và `[3, 4]` cho 2.5.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                       | Kết luận                                       |
| ----------------------------------------------------------------------- | ---------------------------------------------- |
| Sorted array, index của `x`, insert position, đầu / cuối, đếm `< x`     | Lower bound / upper bound                      |
| Rất nhiều câu hỏi "gần nhất `≤ t`", hạng, trên dữ liệu đã sorted        | Floor, ceiling: sort một lần, mỗi câu O(log n) |
| Sorted rồi bị rotate, đòi O(log n)                                      | Rotated: predicate `a[i] ≤ a[n - 1]`           |
| Matrix hàng nối thành dãy tăng                                          | Làm phẳng, index `(k / n, k % n)`              |
| Matrix chỉ biết hàng sorted và cột sorted                               | Đi từ góc trên phải, O(m + n)                  |
| Không sorted nhưng đòi O(log n): peak, phần tử lẻ cặp, median hai array | Predicate trên index, thiết kế phép thử        |
| Không có array để tìm; đoán đáp án rồi kiểm "làm được không"            | Binary Search trên đáp án (pattern riêng)      |
| Chỉ cần "có `x` không", không cần thứ tự                                | Hash set, O(1) expected                        |

**Binary Search trên array hay trên đáp án?** Ở pattern này, không gian tìm là **index** của một array có sẵn, predicate đọc thẳng `a[mid]`. Ở pattern Binary Search trên đáp án, không gian tìm là **range giá trị** của đáp án (tốc độ, sức chứa...), predicate là một hàm kiểm tra tốn O(n) mỗi lần gọi. Vòng lặp giống hệt; khác ở chỗ lấy predicate từ đâu.

**Binary Search, hash map hay TreeMap?**

| Câu hỏi                           | Binary Search trên sorted array | Hash map       | TreeMap  |
| --------------------------------- | ------------------------------- | -------------- | -------- |
| "Có `x` không"                    | O(log n)                        | O(1) expected  | O(log n) |
| Floor / ceiling, số phần tử `< x` | O(log n)                        | Không làm được | O(log n) |
| Thêm phần tử xen giữa các câu hỏi | O(n) mỗi lần chèn               | O(1)           | O(log n) |

## Lỗi thường gặp {#pitfalls}

- **Trộn hai template.** Triệu chứng: infinite loop hay bỏ sót. Ví dụ `while (lo <= hi)` với `hi = a.length - 1` nhưng lại gán `hi = mid`: tìm 8 trong `[1, 3, 5, 7, 9, 11, 13]` kẹt mãi ở `lo = hi = 4`. Sửa: dùng đúng một bộ `hi = n`, `while (lo < hi)`, `hi = mid`, `lo = mid + 1` (Binary Search).
- **`lo = mid`.** Triệu chứng: infinite loop khi còn hai ứng viên, vì `mid = lo`. Sửa: phần tử F bị bỏ, `lo = mid + 1`.
- **`(lo + hi) / 2` tràn.** Triệu chứng: `mid` âm, `ArrayIndexOutOfBoundsException` hay vòng lặp sai khi `lo + hi > 2³¹ - 1`. Sửa: `lo + (hi - lo) / 2`.
- **Đọc `a[lo]` không kiểm tra biên.** Triệu chứng: `ArrayIndexOutOfBoundsException` khi `x` lớn hơn mọi phần tử (`lowerBound = n`). Sửa: kiểm `i < a.length` trước `a[i] == x` (Search Insert Position, Find First and Last Position).
- **Tin `Arrays.binarySearch` cho lần xuất hiện đầu.** Triệu chứng: trả index bất kỳ trong nhóm bằng nhau. Nguyên nhân: tài liệu Java không đảm bảo index nào khi có duplicate; không thấy thì trả `-(insertion point) - 1`. Sửa: tự viết `lowerBound` (Find First and Last Position).
- **Dùng `<` thay cho `≤` khi xác định nửa sorted.** Triệu chứng: `[3, 1]` tìm 1 trả -1. Nguyên nhân: khi `lo == mid`, nửa trái chỉ có một phần tử và vẫn sorted, nhưng `a[lo] < a[mid]` là sai. Sửa: `a[lo] <= a[mid]` (Search in Rotated Sorted Array).
- **Quên duplicate trong rotated array.** Triệu chứng: `[1, 1, 1, 0, 1]` trả 1. Sửa: so với `a[hi]`, bằng nhau thì `hi--` (Find Minimum in Rotated Sorted Array II).
- **Làm phẳng matrix không nối thành dãy tăng.** Triệu chứng: không tìm thấy phần tử có thật. Sửa: đi từ góc trên phải (Search a 2D Matrix II); làm phẳng thì chia cho số **cột**, không phải số hàng.
- **Ranking không bỏ duplicate.** Triệu chứng: hạng lệch khi bảng có điểm bằng nhau. Sửa: dense ranking, bỏ điểm duplicate trước khi tìm (Climbing the Leaderboard).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao template khởi tạo `hi = a.length` thay vì `a.length - 1`?
- Để tránh overflow
- Vì đáp án có thể là "không phần tử nào đạt", tức index `n` (chèn vào sau cuối) *
- Vì Java đếm index từ 1
- Để vòng lặp chạy thêm một lần cho chắc
why: `[lo, hi]` phải luôn chứa đáp án; khi mọi phần tử nhỏ hơn `x`, đáp án là `n`, nên `n` phải nằm trong đoạn ngay từ đầu.
q: `a[mid] >= x`. Vì sao gán `hi = mid` mà không phải `hi = mid - 1`?
- Vì `mid - 1` có thể âm
- Vì `mid` đạt điều kiện và có thể chính là index đầu tiên đạt *
- Vì như vậy vòng lặp nhanh hơn
- Hai cách như nhau
why: Bỏ `mid` là có thể bỏ đúng đáp án. Chỉ các index bên phải `mid` mới chắc chắn không phải T **đầu tiên**.
q: Array sorted `10⁶` phần tử. Lower bound cần tối đa bao nhiêu vòng lặp?
- Khoảng 1 000
- Khoảng 20 *
- Khoảng 500 000
- Khoảng 6
why: Mỗi vòng giữ lại tối đa một nửa số ứng viên: `⌈log₂(10⁶ + 1)⌉ = 20`.
q: Chỉ có hàm `lowerBound`. Tìm index **cuối cùng** của 8 trong `[5, 7, 7, 8, 8, 8, 10]` thế nào?
- `lowerBound(8) + 1`
- `lowerBound(9) - 1` *
- `lowerBound(8) - 1`
- `lowerBound(7) + 2`
why: Với số nguyên, phần tử đầu tiên `> 8` cũng là phần tử đầu tiên `≥ 9`, ở index 6; lần cuối của 8 nằm ngay trước nó, index 5.
q: Rotated array `[4, 5, 6, 7, 0, 1, 2]`. Predicate nào có dạng F…F T…T với T đầu tiên là phần tử nhỏ nhất?
- `a[i] ≥ a[0]`
- `a[i] ≤ a[n - 1]` *
- `a[i] < a[i - 1]`
- `a[i] ≥ x`
why: Phần bên trái (4, 5, 6, 7) đều lớn hơn phần tử cuối, phần bên phải (0, 1, 2) đều không lớn hơn. `a[i] ≥ a[0]` có dạng T…T F…F, ngược chiều.
q: Matrix mà mỗi hàng sorted và mỗi cột sorted, nhưng hàng sau không nhất thiết lớn hơn hàng trước. Tìm `x` thế nào?
- Làm phẳng thành array dài `m·n` rồi lower bound
- Binary Search trên từng cột
- Đi từ góc trên phải: lớn hơn `x` thì sang trái, nhỏ hơn `x` thì xuống dưới *
- Phải duyệt hết `m·n` cell
why: Dãy làm phẳng không sorted nên lower bound sai. Từ góc trên phải, mỗi bước loại cả một cột hoặc cả một hàng: O(m + n).
```

# Thực hành {#practice}

## Bài mẫu: Search Insert Position {#worked-example}

**Đề.** Cho sorted array các số nguyên **khác nhau** và `target`. Trả về index của `target` nếu có; nếu không, trả về index mà chèn `target` vào đó thì array vẫn sorted. Đề đòi O(log n).

**Phân tích.** Array sorted, câu trả lời là "index đầu tiên có `a[i] ≥ target`" cả khi `target` có mặt lẫn khi không: đúng định nghĩa của `lowerBound`. Đây là dạng **lower bound**, không cần sửa gì.

**Dry run** với `a = [1, 3, 5, 7, 9, 11, 13]`, `target = 8`:

```text
index:  0   1   2   3   4   5   6   7
a[i]:   1   3   5   7   9   11  13  (sau cuối)

bước  lo  mid  hi   so sánh   quyết định           còn lại
1     0   3    7    7 < 8     → lo = mid + 1 = 4   [4, 7]
2     4   5    7    11 ≥ 8    → hi = mid = 5       [4, 5]
3     4   4    5    9 ≥ 8     → hi = mid = 4       [4, 4]
dừng  4        4              → đáp án: index 4
```

Bước 1 bỏ index 0 tới 3 vì `a[3] = 7 < 8`, mọi phần tử bên trái còn nhỏ hơn. Bước 2 bỏ index 6 và 7 vì `a[5] = 11 ≥ 8`, T đầu tiên không thể nằm bên phải index 5. Số ứng viên 8 → 4 → 2 → 1. Nếu `target = 9`, vòng lặp đi đúng ba bước như trên và dừng ở index 4, nơi `a[4] = 9`.

**Code.**

```java
class Solution {
    public int searchInsert(int[] nums, int target) {
        int lo = 0, hi = nums.length;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] >= target) hi = mid;
            else lo = mid + 1;
        }
        return lo;
    }
}
```

**Độ phức tạp.** O(log n) time, O(1) extra space.

**Edge case.**

- `target` nhỏ hơn mọi phần tử: mọi `mid` đều đạt, `hi` lùi về 0, trả 0.
- `target` lớn hơn mọi phần tử: không `mid` nào đạt, `lo` tiến tới `n`, trả `n` (`[1, 3, 5, 6]`, `target = 7` cho 4).
- `target` có mặt: trả đúng index của nó (`[1, 3, 5, 6]`, `target = 5` cho 2).
- Array một phần tử: một vòng lặp, trả 0 hoặc 1.

## Luyện template {#template-drill}

```parsons
title: Lower bound: first index with a[i] >= x
---
int lowerBound(int[] a, int x) {
    int lo = 0, hi = a.length;                      // @key
    while (lo < hi) {                               // @key
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= x) hi = mid;                  // @key
        else lo = mid + 1;                          // @key
    }
    return lo;
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 2 "Getting Started": mục 2.1 về loop invariant; bài tập 2.3-5 yêu cầu viết Binary Search và chứng minh worst case Θ(lg n).
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 1.1 (chương trình `BinarySearch` đầu sách) và mục 3.1 "Symbol Tables" (binary search trong ordered array: `rank`, `floor`, `ceiling`).
- [cp-algorithms: Binary search](https://cp-algorithms.com/num_methods/binary_search.html): predicate monotonic và các biến thể.
- [Java SE 21 API: Arrays](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Arrays.html): `binarySearch` và hành vi khi có duplicate.
- [USACO Guide: Binary Search](https://usaco.guide/silver/binary-search)
- [LeetCode study plan: Binary Search](https://leetcode.com/studyplan/binary-search/)
- [LeetCode tag: Binary Search](https://leetcode.com/problem-list/binary-search/)
