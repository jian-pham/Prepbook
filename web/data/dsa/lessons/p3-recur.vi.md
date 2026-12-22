# Lý thuyết {#theory}

## Bài toán {#problem}

**Recursion** là cách định nghĩa một hàm `f` qua chính nó trên input nhỏ hơn. Một hàm recursive gồm hai phần:

- **base case**: input đủ nhỏ để trả lời ngay, không gọi tiếp;
- **recursive case**: gọi `f` trên một hay nhiều input **nhỏ hơn hẳn**, rồi dựng đáp án từ các kết quả đó.

"Nhỏ hơn" được đo bằng một **kích thước** `|x|` là số tự nhiên: độ dài array, giá trị `n`, số chữ số. Vì kích thước giảm hẳn sau mỗi lời gọi và không thể giảm mãi dưới 0, mọi dãy lời gọi đều chạm base case.

Mỗi lời gọi chưa xong nằm trên **call stack** cùng biến cục bộ của nó: gọi thêm thì đặt một frame lên top, trả về thì lấy frame đó ra. Số frame lớn nhất cùng lúc là **độ sâu** (depth) của recursion.

**Divide and conquer** là một khuôn recursion ba bước (CLRS gọi là divide, conquer, combine):

1. **Divide**: chia input thành các phần nhỏ hơn, thường là hai nửa.
2. **Conquer**: giải từng phần bằng recursion.
3. **Combine**: gộp kết quả các phần thành kết quả của input.

**Ký hiệu dùng suốt bài.**

- `a[0..n-1]`: array input, `n` phần tử.
- `[lo, hi)`: đoạn đang xét, gồm `a[lo]` tới `a[hi-1]`, dài `m = hi - lo`; `mid = (lo + hi) / 2` chia nó thành `[lo, mid)` và `[mid, hi)`.
- `T(n)`: time trên input kích thước `n`.
- **Inversion**: cặp index `(i, j)` với `i < j` và `a[i] > a[j]`, tức một số lớn đứng trước một số nhỏ hơn.

**Bài đại diện (đếm inversion).** Input: array `a` gồm `n` số nguyên, `n ≤ 10⁵`. Output: số inversion của `a`.

Ví dụ: `a = [5, 2, 6, 1, 4, 3]` có **9** inversion: `5` đứng trước `2, 1, 4, 3` (4 cặp), `2` trước `1` (1), `6` trước `1, 4, 3` (3), `4` trước `3` (1).

Ngoài chia đôi, recursion còn có hai dạng hay gặp: giảm input một bước (hay một nửa) với một lời gọi, và nhiều lời gọi trùng tham số cần nhớ kết quả (memoization). Phần Các dạng trình bày từng dạng.

## Ý tưởng {#idea}

**Brute force.** Thử mọi cặp:

```java
long count = 0;
for (int i = 0; i < n; i++)
    for (int j = i + 1; j < n; j++)
        if (a[i] > a[j]) count++;
```

`n(n - 1)/2` phép so sánh, tức **O(n²)**. Với `n = 10⁵` là 4 999 950 000 phép so sánh, trong khi máy chạy khoảng 10⁸ phép tính mỗi giây.

**Phần bị thừa.** Brute force so `a[i]` với từng `a[j]` một. Nhưng nếu một nhóm số đã **sorted**, một phép so sánh đủ để biết `a[j]` nhỏ hơn bao nhiêu số của nhóm: tìm số đầu tiên lớn hơn nó, mọi số sau đó cũng lớn hơn. Brute force bỏ phí thông tin này.

**Quan sát then chốt.** Chia `a` tại `mid`. Mỗi inversion `(i, j)` thuộc đúng một trong ba loại:

- cả hai index ở nửa trái: lời gọi recursive cho nửa trái đếm;
- cả hai ở nửa phải: lời gọi cho nửa phải đếm;
- `i` ở nửa trái, `j` ở nửa phải: gọi là **cross pair**.

Số cross pair **không phụ thuộc thứ tự bên trong mỗi nửa**: index nào ở nửa trái cũng nhỏ hơn index nào ở nửa phải, nên cross pair chỉ là "một giá trị bên trái lớn hơn một giá trị bên phải". Vậy được phép sort từng nửa trước khi đếm. Khi cả hai nửa đã sorted, bước merge của merge sort đếm hết cross pair trong O(m): mỗi lần lấy `a[j]` từ nửa phải, mọi số còn lại ở nửa trái đều lớn hơn nó.

Cây lời gọi với `[5, 2, 6, 1, 4, 3]`; thụt vào là lời gọi sâu hơn, dòng `merge` chạy sau khi hai lời gọi con đã trả về:

```text
giải [5, 2, 6, 1, 4, 3]
  giải [5, 2, 6]
    giải [5]                   base case
    giải [2, 6]
      giải [2]                 base case
      giải [6]                 base case
    merge [2] + [6]            → [2, 6]               cross: 0
  merge [5] + [2, 6]           → [2, 5, 6]            cross: 1
  giải [1, 4, 3]
    giải [1]                   base case
    giải [4, 3]
      giải [4]                 base case
      giải [3]                 base case
    merge [4] + [3]            → [3, 4]               cross: 1
  merge [1] + [3, 4]           → [1, 3, 4]            cross: 0
merge [2, 5, 6] + [1, 3, 4]    → [1, 2, 3, 4, 5, 6]   cross: 7
tổng: 0 + 1 + 1 + 0 + 7 = 9
```

Lần merge cuối, cả hai nửa đã sorted:

```text
trái [2, 5, 6]   phải [1, 3, 4]

so 2 với 1: 2 > 1, lấy 1; trái còn 2, 5, 6 đều > 1   → +3
so 2 với 3: 2 ≤ 3, lấy 2
so 5 với 3: 5 > 3, lấy 3; trái còn 5, 6 đều > 3      → +2
so 5 với 4: 5 > 4, lấy 4; trái còn 5, 6 đều > 4      → +2
phải hết:   lấy nốt 5, 6
kết quả [1, 2, 3, 4, 5, 6], cross: 3 + 2 + 2 = 7
```

## Thuật toán {#algorithm}

`sortCount(a, lo, hi)` trả về số inversion trong `a[lo..hi)` và để đoạn đó sorted.

1. Nếu `hi - lo ≤ 1`: trả về 0 (không có cặp nào).
2. `mid = (lo + hi) / 2`.
3. `count = sortCount(lo, mid) + sortCount(mid, hi)`. Sau bước này hai nửa đã sorted.
4. Merge hai nửa vào `tmp`, `i` chạy trên nửa trái, `j` trên nửa phải:
   1. `a[i] ≤ a[j]`: lấy `a[i]`, không cộng gì.
   2. `a[i] > a[j]`: lấy `a[j]`, cộng `mid - i` (số phần tử còn lại ở nửa trái).
5. Chép phần còn lại của nửa chưa hết, chép `tmp[lo..hi)` về `a`, trả về `count`.

```java
// Number of pairs i < j in a[lo..hi) with a[i] > a[j]; sorts a[lo..hi) as a side effect.
// Call: sortCount(a, 0, a.length, new int[a.length])
long sortCount(int[] a, int lo, int hi, int[] tmp) {
    if (hi - lo <= 1) return 0;                      // base case: 0 or 1 element
    int mid = (lo + hi) >>> 1;
    long count = sortCount(a, lo, mid, tmp)          // trust: inversions inside each half,
               + sortCount(a, mid, hi, tmp);         // and both halves come back sorted
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) {
        if (a[i] <= a[j]) tmp[k++] = a[i++];         // no cross pair ends at a[i]
        else {
            count += mid - i;                        // a[j] is smaller than all of a[i..mid)
            tmp[k++] = a[j++];
        }
    }
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    System.arraycopy(tmp, lo, a, lo, hi - lo);       // a[lo..hi) is now sorted
    return count;
}
```

`count` là `long`: số inversion tới `n(n - 1)/2`, với `n = 10⁵` là 4 999 950 000, vượt `int`. `tmp` cấp phát một lần và dùng chung cho mọi lời gọi.

## Tính đúng đắn {#correctness}

Chứng minh bằng **quy nạp mạnh** theo `m = hi - lo`. Đây cũng là lý do vì sao khi viết recursion chỉ cần "tin" lời gọi con: niềm tin đó chính là giả thiết quy nạp.

**Mệnh đề P(m).** Với mọi `lo`, `hi` có `hi - lo = m`: `sortCount(a, lo, hi)` trả về số inversion của `a[lo..hi)` ban đầu, để lại `a[lo..hi)` là chính các giá trị đó theo thứ tự không giảm, và không đụng tới ô nào ngoài đoạn.

**Base case.** `m ≤ 1`: không có cặp `i < j`, trả về 0 là đúng; đoạn 0 hay 1 phần tử đã sorted.

**Bước quy nạp.** Giả sử P đúng với mọi kích thước nhỏ hơn `m`, `m ≥ 2`. Hai nửa dài `⌊m/2⌋` và `⌈m/2⌉`, cả hai `< m` vì `m ≥ 2`; theo giả thiết, sau bước 3 `count` bằng số inversion bên trong hai nửa và hai nửa đã sorted. Còn phải chứng minh vòng merge cộng đúng số cross pair. **Invariant** của vòng merge, ở đầu mỗi vòng lặp:

- `tmp[lo..k)` là `k - lo` giá trị nhỏ nhất của hai nửa, sorted;
- `count` = (inversion bên trong hai nửa) + (số cross pair `(x, y)` mà `y` đã được lấy vào `tmp`).

*Khởi tạo.* `k = lo`, chưa lấy gì, `count` là tổng của hai lời gọi con: đúng.

*Duy trì.* Nếu `a[i] ≤ a[j]`: lấy `a[i]`; không `y` mới nào vào `tmp`, `count` giữ nguyên, đúng. Nếu `a[i] > a[j]`: lấy `y = a[j]`. Các `x` bên trái đã lấy trước đó đều được lấy vì `x ≤` một giá trị bên phải không lớn hơn `y`, nên `x ≤ y`: không tạo cặp. Các `x` còn lại `a[i..mid)` đều `≥ a[i] > y` (nửa trái sorted): tạo đúng `mid - i` cặp. Cộng `mid - i` giữ invariant.

*Kết thúc.* Vòng dừng khi một nửa hết. Nếu nửa phải hết, mọi `y` đã được đếm. Nếu nửa trái hết, các `y` còn lại lớn hơn hoặc bằng mọi `x` (đều đã được lấy trước), không tạo cặp. Vậy `count` = inversion trong hai nửa + mọi cross pair = số inversion của đoạn, và `tmp[lo..hi)` chép về là đoạn sorted. P(m) đúng.

**Không bỏ sót, không đếm hai lần.** Mỗi inversion thuộc đúng một loại (trái, phải, cross) theo vị trí của `i` và `j` so với `mid`; loại trong một nửa được lời gọi con đếm, cross pair được đếm đúng một lần, lúc `y` của nó được lấy.

**Dừng.** Mỗi lời gọi recursive nhận đoạn ngắn hơn hẳn (`m ≥ 2` nên cả hai nửa `< m`), kích thước là số tự nhiên, nên mọi nhánh chạm base case.

## Độ phức tạp {#complexity}

**Time.** Ngoài hai lời gọi con, một lời gọi trên đoạn dài `m` làm Θ(m) việc (merge và chép). Vậy `T(n) = 2T(n/2) + Θ(n)`, `T(1) = Θ(1)`. Vẽ **recursion tree**:

```text
level   số bài con   kích thước mỗi bài   việc cả level
0       1            n                    c·n
1       2            n/2                  c·n
2       4            n/4                  c·n
...
k       2^k          n/2^k                c·n
```

Có `⌈log₂ n⌉ + 1` level, mỗi level tổng cộng `c·n`, nên **T(n) = Θ(n log n)**. Đây là trường hợp 2 của master theorem: `a = 2`, `b = 2`, `f(n) = Θ(n) = Θ(n^(log₂ 2))`. Đo thật với `n = 10⁵` (array giảm dần): 199 999 lời gọi (`2n - 1`) và 1 668 928 lần chép phần tử vào `tmp`, so với 4 999 950 000 phép so sánh của brute force.

**Space.** `tmp` dài `n`: O(n). Call stack sâu `⌈log₂ n⌉ + 1` frame (17 + 1 với `n = 10⁵`): O(log n).

**Recursion nói chung.** Time = tổng việc của mọi lời gọi (không tính phần trong lời gọi con); space của call stack = độ sâu × kích thước một frame. Recursion **tuyến tính** (mỗi lời gọi bớt 1) sâu `n` frame: với stack mặc định của JDK 17, đo thật thì độ sâu 10⁴ chạy được còn 10⁵ ném `StackOverflowError`. Chia đôi chỉ sâu `log₂ n`.

| Cách đếm inversion          | Time       | Extra space |
| --------------------------- | ---------- | ----------- |
| Brute force hai vòng        | O(n²)      | O(1)        |
| Divide and conquer          | O(n log n) | O(n)        |
| Fenwick tree (pattern khác) | O(n log n) | O(n)        |

## Các dạng {#variants}

Ba dạng dưới đây khác nhau ở **số lời gọi con**, **kích thước của chúng**, và việc **các lời gọi có trùng tham số** hay không.

### Divide and conquer: chia đôi, gộp và đếm {#divide-conquer}

**Dấu hiệu.** Đếm cặp `i < j` thoả một so sánh giữa `a[i]` và `a[j]` (inversion, `a[i] > 2·a[j]`, số nhỏ hơn bên phải); `n` tới 10⁵ nên O(n²) quá chậm; bài sort hay tính gì đó trên hai nửa rồi gộp.

**Khác template.** Chỉ đổi đoạn đếm cross pair. Khi điều kiện đếm khác điều kiện so sánh của merge, đếm bằng một vòng Two Pointers riêng **trước** merge:

```java
// Reverse Pairs: count i < j with a[i] > 2 * a[j], before merging
for (int i = lo, j = mid; i < mid; i++) {
    while (j < hi && a[i] > 2L * a[j]) j++;   // 2L: 2 * a[j] overflows int
    count += j - mid;                          // a[mid..j) all pair with a[i]
}

// Count of Smaller Numbers After Self: merge an index array, add per index
if (a[idx[i]] <= a[idx[j]]) { res[idx[i]] += j - mid; tmp[k++] = idx[i++]; }
else tmp[k++] = idx[j++];
// and when the left half is copied out last: res[idx[i]] += j - mid as well
```

**Ví dụ.** Reverse Pairs, `[1, 3, 2, 3, 1]`: hai cặp `(1, 4)` (`3 > 2·1`) và `(3, 4)`; `[2, 4, 3, 5, 1]` có 3 cặp. Count of Smaller Numbers After Self, `[5, 2, 6, 1]` cho `[2, 1, 1, 0]`: phải giữ index ban đầu vì kết quả ghi theo vị trí, nên merge array index sắp theo giá trị.

### Giảm kích thước: một lời gọi nhỏ hơn {#reduce}

**Dấu hiệu.** Đáp án cho `n` viết được qua đáp án cho **một** input nhỏ hơn: `n - 1`, `n / 2`, số có ít chữ số hơn; quá trình tự lặp ("cộng các chữ số cho tới khi còn một chữ số"); số mũ, lũy thừa lớn.

**Khác template.** Không có bước merge; thường một lời gọi, đôi khi hai nhánh "lấy / không lấy" trên tham số khác nhau:

```java
// Pow(x, n): x^e = (x^(e/2))^2, times x when e is odd
double pow(double x, long e) {
    if (e == 0) return 1;
    double half = pow(x, e / 2);              // ONE call, reused twice
    return e % 2 == 0 ? half * half : half * half * x;
}

// The Power Sum: ways to write x as a sum of n-th powers of distinct bases k, k + 1, ...
int powerSum(int x, int n, int k) {
    long p = 1;
    for (int t = 0; t < n; t++) p *= k;        // k^n
    if (p > x) return 0;                       // every larger base is too big as well
    if (p == x) return 1;
    return powerSum((int) (x - p), n, k + 1)   // take k
         + powerSum(x, n, k + 1);              // skip k
}
```

**Ví dụ.** Recursive Digit Sum: `superDigit(x) = x` nếu `x < 10`, ngược lại `superDigit(tổng các chữ số của x)`; `9875 → 29 → 11 → 2`. Pow(x, n): `e = 10` chỉ cần 5 lời gọi (`10, 5, 2, 1, 0`), và `e = 1024` cần 12. Nếu viết `pow(x, e/2) * pow(x, e/2)` (gọi hai lần), `e = 1024` thành 4 095 lời gọi: hai lời gọi trên cùng tham số biến O(log e) thành O(e). The Power Sum: `x = 100`, `n = 2` có 3 cách (`10²`, `6² + 8²`, `1² + 3² + 4² + 5² + 7²`); `x = 10`, `n = 2` có 1 cách (`1² + 3²`).

### Nhánh trùng tham số: memoization {#memo}

**Dấu hiệu.** Đề cho sẵn recurrence với **nhiều** lời gọi con ("số cách leo `n` bậc, mỗi bước 1, 2 hoặc 3"); vẽ recursion tree thấy cùng một tham số xuất hiện nhiều lần; "số cách", "Fibonacci".

**Khác template.** Trước khi tính, tra kết quả đã lưu; tính xong thì lưu. Số lời gọi thực sự tính giảm từ số node của recursion tree xuống **số tham số khác nhau** (số state):

```java
long[] memo = new long[n + 1];                 // 0 = not computed yet (every answer is > 0)
long ways(int n) {
    if (n < 0) return 0;
    if (n == 0) return 1;                      // base cases first
    if (memo[n] != 0) return memo[n];
    return memo[n] = ways(n - 1) + ways(n - 2) + ways(n - 3);
}
```

**Ví dụ.** `fib(n) = fib(n - 1) + fib(n - 2)` không memo, khi tính `fib(5)`:

```text
tham số n:    5   4   3   2   1   0
số lần gọi:   1   1   2   3   5   3     tổng 15
```

Số lời gọi `C(n) = C(n - 1) + C(n - 2) + 1` tăng như chính Fibonacci: `fib(40)` cần 331 160 281 lời gọi (đo được khoảng 0,4 giây), `fib(50)` cần 40 730 022 147. Có memo, `fib(50)` chỉ còn 99 lời gọi. Davis' Staircase (bước 1, 2 hoặc 3): `n = 1, 3, 7` cho `1, 4, 44`. Đây là cửa vào DP: DP viết cùng recurrence nhưng tính từ base case lên, xem pattern DP ở giai đoạn 4.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                          | Kết luận                                  |
| -------------------------------------------------------------------------- | ----------------------------------------- |
| Đếm cặp `i < j` theo so sánh `a[i]` với `a[j]`, `n` tới 10⁵                 | Divide and conquer, merge-count           |
| Kết quả ghi theo từng index ("số nhỏ hơn bên phải")                         | Merge-count trên array index              |
| `f(n)` qua `f(n - 1)` hay `f(n / 2)`, một lời gọi                           | Giảm kích thước                           |
| Số mũ, lũy thừa tới `2³¹`                                                   | Giảm một nửa: `e / 2`, O(log e)           |
| Recurrence nhiều nhánh, cùng tham số lặp lại; "số cách"                     | Memoization (rồi DP)                      |
| Liệt kê **mọi** lựa chọn (mọi subset, permutation), cần thêm rồi bỏ        | Backtracking (pattern riêng)              |
| Bài trên tree: kết quả của node từ kết quả các subtree                      | Recursion trên tree (pattern riêng)       |

**Divide and conquer, memoization hay Backtracking?**

| Câu hỏi              | Divide and conquer               | Memoization / DP                    | Backtracking                         |
| -------------------- | -------------------------------- | ----------------------------------- | ------------------------------------ |
| Các bài con          | **Rời nhau** (hai nửa)           | **Chồng lên nhau** (trùng tham số)  | Mỗi nhánh một lựa chọn khác nhau     |
| Mỗi lời gọi trả về   | Một giá trị để gộp               | Một giá trị, lưu lại                | Thường không: ghi kết quả ở lá        |
| Time điển hình       | O(n log n)                       | Số state × việc mỗi state           | Exponential (số lá của cây)          |
| Vì sao cái kia sai   | Memo vô ích: không tham số nào lặp | D&C không lặp nên không cần nhớ; Backtracking thì đếm lại từng nhánh | Gộp được thì không cần liệt kê |

## Lỗi thường gặp {#pitfalls}

- **Không tiến về base case.** Triệu chứng: `StackOverflowError`. Nguyên nhân: tham số không nhỏ đi. Ví dụ hay gặp: `if (n < 0) return 1 / pow(x, -n);` với `n` kiểu `int`; vì `-Integer.MIN_VALUE` vẫn là `Integer.MIN_VALUE`, hàm gọi lại chính nó mãi. Sửa: đổi `n` sang `long` trước khi đổi dấu (Pow(x, n)).
- **Recursion quá sâu.** Triệu chứng: `StackOverflowError` dù logic đúng. Nguyên nhân: recursion tuyến tính trên input 10⁵ (đo trên JDK 17 với stack mặc định: 10⁴ chạy được, 10⁵ thì không). Sửa: viết thành vòng lặp, hoặc chia đôi để độ sâu còn `log₂ n`.
- **Không memo khi tham số lặp lại.** Triệu chứng: TLE từ `n` cỡ 40. Nguyên nhân: số lời gọi exponential (331 160 281 lời gọi cho `fib(40)`). Sửa: memo theo tham số (Recursion: Davis' Staircase, Fibonacci Number).
- **Memo bằng `computeIfAbsent`.** Triệu chứng: `ConcurrentModificationException`. Nguyên nhân: `memo.computeIfAbsent(n, k -> f(k - 1) + f(k - 2))` gọi recursive bên trong và sửa chính `HashMap` đó; Java 9+ phát hiện và ném lỗi. Sửa: `get`, tính, rồi `put` (Fibonacci Number).
- **Overflow.** Triệu chứng: Reverse Pairs trên sáu số `2147483647` trả 15 thay vì 0. Nguyên nhân: `2 * a[j]` tràn `int` thành số âm. Sửa: `2L * a[j]`; biến đếm là `long` vì số inversion tới `n(n - 1)/2` (Reverse Pairs, Merge Sort: Counting Inversions).
- **So sánh `<` thay vì `<=` khi merge.** Triệu chứng: `[1, 1, 1, 2, 2]` cho 4 thay vì 0, `[2, 1, 3, 1, 2]` cho 6 thay vì 4. Nguyên nhân: hai giá trị bằng nhau bị lấy bên phải trước nên bị đếm thành inversion. Sửa: bằng nhau thì lấy bên trái (Merge Sort: Counting Inversions).
- **Quên chép `tmp` về `a`.** Triệu chứng: `[5, 2, 6, 1, 4, 3]` cho 11 thay vì 9. Nguyên nhân: hai nửa không còn sorted khi lên level trên, nên `mid - i` sai. Sửa: `System.arraycopy` cuối mỗi lời gọi.
- **Đếm lồng trong merge khi điều kiện khác.** Triệu chứng: Reverse Pairs đếm thiếu. Nguyên nhân: merge so `a[i]` với `a[j]`, còn đề hỏi `a[i] > 2·a[j]`. Sửa: một vòng Two Pointers riêng trước merge (Reverse Pairs).

## Tự kiểm tra {#self-check}

```quiz
q: "Đếm số cặp `i < j` với `a[i] > 3·a[j]`, `n ≤ 10⁵`." Chọn gì?
- Hai vòng `for` lồng nhau
- Divide and conquer: sort hai nửa, đếm cross pair bằng Two Pointers trước khi merge *
- Memoization theo `i`
- Backtracking liệt kê mọi cặp
why: Hai vòng là O(n²), quá chậm với 10⁵. Cặp chia được thành trong-nửa và cross; cross pair đếm trên hai nửa sorted trong O(n), tổng O(n log n). Điều kiện khác phép so sánh của merge nên cần vòng đếm riêng.
q: Lúc merge, `a[i] > a[j]` và lấy `a[j]`. Vì sao cộng đúng `mid - i`?
- Vì `mid - i` là số phần tử đã lấy ở nửa trái
- Vì nửa trái sorted nên `a[i..mid)` đều `≥ a[i] > a[j]`, còn các số trái đã lấy đều `≤ a[j]` *
- Vì mỗi số bên phải tạo đúng một cặp
- Vì `j - mid` cặp đã đếm ở vòng trước
why: Đây là bước duy trì của invariant: `a[j]` tạo cặp với đúng các số còn lại ở nửa trái, không hơn không kém.
q: Time của merge-count trên `n` phần tử?
- O(n)
- O(n log n) *
- O(n²)
- O(2ⁿ)
why: `T(n) = 2T(n/2) + Θ(n)`: recursion tree có khoảng `log₂ n` level, mỗi level tổng cộng Θ(n) việc.
q: `fib(n)` viết recursive không memo. Vì sao `fib(50)` không chạy xong trong thời gian hợp lý?
- Vì recursion trong Java chậm
- Vì cùng một tham số bị tính lại rất nhiều lần: khoảng 4·10¹⁰ lời gọi; memo còn 99 *
- Vì call stack sâu 50 frame
- Vì kết quả vượt `long`
why: Số lời gọi tăng như chính dãy Fibonacci. Chỉ có 51 tham số khác nhau, nên lưu kết quả lần đầu là đủ.
q: Pow(x, n) viết `return pow(x, e / 2) * pow(x, e / 2);`. Time theo `e`?
- O(log e), như khi gọi một lần
- O(e): hai lời gọi trùng tham số làm số node của recursion tree tỉ lệ với `e` *
- O(e²)
- O(1)
why: Cây nhị phân sâu khoảng `log₂ e` level có cỡ `2^(log₂ e) = e` lá; đo thật `e = 1024` cần 4 095 lời gọi so với 12 khi gọi một lần.
q: Bài nào là Backtracking, **không** phải divide and conquer?
- Đếm inversion
- Liệt kê mọi subset của `[1, 2, 3]` *
- Merge sort
- Count of Smaller Numbers After Self
why: Liệt kê thì phải đi tới từng lá của cây lựa chọn, không gộp được thành một giá trị; ba bài kia chia đôi rồi gộp.
```

# Thực hành {#practice}

## Bài mẫu: Merge Sort: Counting Inversions {#worked-example}

**Đề.** Cho array `arr` gồm `n` số nguyên (`n ≤ 10⁵`, giá trị tới 10⁷). Insertion sort đổi chỗ hai phần tử kề nhau mỗi khi chúng sai thứ tự; hỏi nó đổi chỗ bao nhiêu lần để sort `arr`.

**Phân tích.** Mỗi lần đổi hai phần tử kề nhau sai thứ tự sửa đúng một inversion, và insertion sort chỉ đổi khi gặp inversion; vậy đáp án là **số inversion**. `n = 10⁵` nên O(n²) là 5·10⁹ phép so sánh: quá chậm. Đếm cặp `i < j` theo so sánh giá trị: dạng **divide and conquer**, đúng template, không đổi dòng nào. Kết quả tới 5·10⁹ nên trả về `long`.

**Dry run** với `arr = [2, 1, 3, 1, 2]` (`mid = 2`, nên chia `[2, 1]` và `[3, 1, 2]`):

```text
merge [2] + [1]           → [1, 2]            cross: 1   (2 > 1)
merge [1] + [2]           → [1, 2]            cross: 0
merge [3] + [1, 2]        → [1, 2, 3]         cross: 2   (3 > 1, 3 > 2)
merge [1, 2] + [1, 2, 3]  → [1, 1, 2, 2, 3]   cross: 1

lần merge cuối, từng bước:
bước  trái   phải   quyết định                                   count
1     1      1      1 ≤ 1: lấy 1 bên trái                         +0
2     2      1      2 > 1: lấy 1 bên phải, trái còn [2]           +1
3     2      2      2 ≤ 2: lấy 2 bên trái                         +0
4     -      2, 3   trái hết: chép 2, 3                           +0
tổng: 1 + 0 + 2 + 1 = 4
```

Bước 1 cho thấy vì sao phải `<=`: hai số `1` bằng nhau không phải inversion.

**Code.**

```java
class Result {
    public static long countInversions(List<Integer> arr) {
        int[] a = arr.stream().mapToInt(Integer::intValue).toArray();
        return sortCount(a, 0, a.length, new int[a.length]);
    }

    static long sortCount(int[] a, int lo, int hi, int[] tmp) {
        if (hi - lo <= 1) return 0;
        int mid = (lo + hi) >>> 1;
        long count = sortCount(a, lo, mid, tmp) + sortCount(a, mid, hi, tmp);
        int i = lo, j = mid, k = lo;
        while (i < mid && j < hi) {
            if (a[i] <= a[j]) tmp[k++] = a[i++];
            else { count += mid - i; tmp[k++] = a[j++]; }
        }
        while (i < mid) tmp[k++] = a[i++];
        while (j < hi) tmp[k++] = a[j++];
        System.arraycopy(tmp, lo, a, lo, hi - lo);
        return count;
    }
}
```

**Độ phức tạp.** O(n log n) time, O(n) extra space cho `tmp` và O(log n) cho call stack.

**Edge case.**

- Đã sorted (`[1, 1, 1, 2, 2]`): 0; giá trị bằng nhau không bị đếm nhờ `<=`.
- Sorted giảm dần, `n = 10⁵`: 4 999 950 000 inversion, phải là `long`.
- `n = 1`: base case, trả 0 ngay.
- Recursion chỉ sâu khoảng `log₂ n` level, nên không lo `StackOverflowError`.

## Luyện template {#template-drill}

```parsons
title: Merge sort that counts inversions
---
long sortCount(int[] a, int lo, int hi, int[] tmp) {
    if (hi - lo <= 1) return 0;                               // @key
    int mid = (lo + hi) >>> 1;
    long count = sortCount(a, lo, mid, tmp) + sortCount(a, mid, hi, tmp);   // @key
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) {
        if (a[i] <= a[j]) tmp[k++] = a[i++];
        else { count += mid - i; tmp[k++] = a[j++]; }        // @key
    }
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    System.arraycopy(tmp, lo, a, lo, hi - lo);                // @key
    return count;
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 2 "Getting Started", mục 2.3 "Designing algorithms": khuôn divide, conquer, combine và merge sort; bài toán cuối chương 2-4 "Inversions" là đúng bài đếm inversion.
- CLRS (3rd ed.), chương 4 "Divide-and-Conquer", mục 4.4 "The recursion-tree method for solving recurrences" và 4.5 "The master method for solving recurrences": hai cách giải `T(n) = 2T(n/2) + Θ(n)` dùng ở phần Độ phức tạp.
- CLRS (3rd ed.), chương 15 "Dynamic Programming", mục 15.3 "Elements of dynamic programming": overlapping subproblems và memoization.
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 2.2 "Mergesort": merge, mergesort top-down và phân tích số phép so sánh.
- [cp-algorithms: Binary Exponentiation](https://cp-algorithms.com/algebra/binary-exp.html): dạng giảm một nửa của Pow(x, n).
- [Tech Interview Handbook: Recursion](https://www.techinterviewhandbook.org/algorithms/recursion/)
- [freeCodeCamp: Recursion in Programming - Full Course](https://www.youtube.com/watch?v=IJDJ0kBx2LM)
- [LeetCode tag: Recursion](https://leetcode.com/problem-list/recursion/), [LeetCode tag: Divide and Conquer](https://leetcode.com/problem-list/divide-and-conquer/)
