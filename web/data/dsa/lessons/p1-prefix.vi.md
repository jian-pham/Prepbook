# Lý thuyết {#theory}

## Bài toán {#problem}

**Range sum query.** Cho một array **không đổi** và rất nhiều câu hỏi "tổng các phần tử từ index `l` tới `r` là bao nhiêu?". Prefix Sum trả lời mỗi câu trong O(1) sau một lần tiền xử lý O(n).

**Ký hiệu dùng suốt bài.**

- `a[0..n-1]`: array input, `n` phần tử, có thể có số âm.
- `S(l, r) = a[l] + a[l+1] + ... + a[r]`, với `0 ≤ l ≤ r < n` (gồm cả hai đầu).
- Prefix sum `P[0..n]`, **dài `n + 1`**: `P[i]` là tổng của `i` phần tử đầu, `P[i] = a[0] + ... + a[i-1]`. Riêng `P[0] = 0` là tổng rỗng.
- `q`: số câu hỏi.

**Công thức trung tâm.**

```text
S(l, r) = P[r + 1] - P[l]
```

Ví dụ `a = [2, 4, -1, 3, 5, 1]`:

```text
index:   0    1    2    3    4    5    6
a:       2    4   -1    3    5    1
P:       0    2    6    5    8   13   14
```

`S(1, 3) = P[4] - P[1] = 8 - 2 = 6 = 4 + (-1) + 3`.

**Khái quát.** Công thức chỉ cần phép toán có **phép ngược**: tổng có phép trừ, XOR có chính XOR. Min và max không có phép ngược (biết max của `a[0..r]` và của `a[0..l-1]` không suy ra được max của `a[l..r]`), nên range min/max cần cấu trúc khác (Sparse Table, Segment Tree).

## Ý tưởng {#idea}

**Brute force.** Mỗi câu hỏi cộng lại `r - l + 1` phần tử: tới O(n) một câu, O(n·q) cả bài. Với `n = q = 10⁵` là tới 10¹⁰ phép cộng.

**Phần bị lặp lại.** Các câu hỏi chồng lên nhau: `S(1, 3)` và `S(1, 4)` cùng cộng lại `a[1] + a[2] + a[3]`. Brute force không nhớ gì giữa hai câu hỏi.

**Quan sát then chốt.** Mọi range sum là **hiệu của hai prefix sum**:

```text
S(1, 3) = (a[0] + a[1] + a[2] + a[3]) - (a[0])
        =  P[4]                       -  P[1]
```

Phần chung ở đầu triệt tiêu. Mà chỉ có `n + 1` prefix sum khác nhau, và mỗi cái tính được từ cái trước bằng **một** phép cộng: `P[i + 1] = P[i] + a[i]`. Tính hết chúng một lần, mọi câu hỏi sau đó chỉ còn một phép trừ.

```text
a[1..3]: P[4] - P[1] = 8 - 2  = 6    = 4 + (-1) + 3
a[2..5]: P[6] - P[2] = 14 - 6 = 8    = (-1) + 3 + 5 + 1
a[0..4]: P[5] - P[0] = 13 - 0 = 13   = 2 + 4 + (-1) + 3 + 5
```

## Thuật toán {#algorithm}

1. Cấp `P` dài `n + 1`, `P[0] = 0`.
2. Với `i = 0, 1, ..., n - 1`: `P[i + 1] = P[i] + a[i]`.
3. Mỗi câu hỏi `(l, r)`: trả `P[r + 1] - P[l]`.

```java
long[] buildPrefix(int[] a) {
    long[] pre = new long[a.length + 1];          // pre[i] = a[0] + ... + a[i-1]
    for (int i = 0; i < a.length; i++)
        pre[i + 1] = pre[i] + a[i];
    return pre;
}

long rangeSum(long[] pre, int l, int r) {         // a[l] + ... + a[r], 0 <= l <= r < n
    return pre[r + 1] - pre[l];
}
```

Dùng `long`: `n = 10⁵` số cỡ `10⁹` cho tổng cỡ `10¹⁴`, vượt xa `Integer.MAX_VALUE = 2147483647`.

## Tính đúng đắn {#correctness}

**Invariant của vòng dựng.** Ở đầu vòng lặp thứ `i`: với mọi `t ≤ i`, `P[t] = a[0] + ... + a[t-1]`.

**Khởi tạo.** `i = 0`: chỉ có `P[0] = 0`, đúng là tổng rỗng.

**Duy trì.** `P[i + 1] = P[i] + a[i] = (a[0] + ... + a[i-1]) + a[i]`, đúng định nghĩa của `P[i + 1]`.

**Kết thúc.** Vòng dừng ở `i = n`: mọi `P[0..n]` đúng.

**Công thức truy vấn.** Với `0 ≤ l ≤ r < n`:

```text
P[r + 1] - P[l] = (a[0] + ... + a[l-1] + a[l] + ... + a[r]) - (a[0] + ... + a[l-1])
                = a[l] + ... + a[r] = S(l, r)
```

Chứng minh chỉ dùng phép trừ, không dùng dấu của các số: công thức đúng cả khi array có số âm. `P[0] = 0` làm cho trường hợp `l = 0` không cần xử lý riêng: `S(0, r) = P[r + 1] - P[0]`.

## Độ phức tạp {#complexity}

**Dựng.** `n` phép cộng: **O(n)** time, **O(n)** extra space cho `P`.

**Truy vấn.** Hai lần đọc array và một phép trừ: **O(1)**.

**Cả bài.** O(n + q) thay vì O(n·q).

| Cách giải   | Dựng | Mỗi câu hỏi | `n = q = 10⁵`      |
| ----------- | ---- | ----------- | ------------------ |
| Brute force | -    | O(n)        | tới 10¹⁰ phép cộng |
| Prefix Sum  | O(n) | O(1)        | khoảng 2·10⁵       |

**Giới hạn.** Prefix Sum giả sử array **không đổi**. Nếu có lệnh sửa `a[i]` xen giữa các câu hỏi, mỗi lệnh sửa làm sai `P[i+1..n]` và phải dựng lại O(n); khi đó dùng Fenwick tree hay Segment Tree, O(log n) cho cả sửa lẫn hỏi.

## Các dạng {#variants}

### Range sum 1D {#range-sum}

**Dấu hiệu.** Nhiều câu hỏi tổng `[l, r]` trên array không đổi; so sánh tổng bên trái với tổng bên phải một index; "tích mọi phần tử trừ chính nó".

**Khác template.** Không khác: dựng `P` rồi trừ. Hai biến thể hay gặp:

```java
// Left sum == right sum at index i (pivot): right = total - left - a[i]
if (left == total - left - a[i]) return i;
left += a[i];

// Product of all elements but a[i], no division: prefix product, then suffix product
res[0] = 1;
for (int i = 1; i < n; i++) res[i] = res[i - 1] * a[i - 1];
for (int i = n - 1, suffix = 1; i >= 0; i--) { res[i] *= suffix; suffix *= a[i]; }
```

**Ví dụ.** Sherlock and Array, `[1, 2, 3, 3]`: tổng 9; ở index 2, bên trái `1 + 2 = 3`, bên phải `9 - 3 - 3 = 3`: có. `[1, 2, 3]` thì không index nào cân bằng. Product of Array Except Self, `[1, 2, 3, 4]` cho `[24, 12, 8, 6]`. Lấy tích cả array rồi chia sẽ hỏng khi có số 0: `[-1, 1, 0, -3, 3]` phải cho `[0, 0, 9, 0, 0]`. Bài mẫu ở phần Thực hành thuộc dạng này.

### Prefix Sum + hash map {#prefix-hash}

**Dấu hiệu.** **Đếm** hay tìm subarray có tổng bằng `k`, tổng chia hết cho `k`, số lượng 0 bằng số lượng 1; array **có thể có số âm**.

**Khác template.** Không cần lưu cả `P`. Subarray `a[j..i]` có tổng `k` khi và chỉ khi `P[i + 1] - P[j] = k`, tức `P[j] = P[i + 1] - k`. Đi một lượt, giữ map "giá trị prefix → số lần đã gặp" (như Two Sum, nhưng tra `pre - k`):

```java
Map<Integer, Integer> seen = new HashMap<>();     // prefix value -> how many times
seen.put(0, 1);                                   // the empty prefix P[0]
int pre = 0, count = 0;
for (int x : a) {
    pre += x;                                     // pre = P[i + 1]
    count += seen.getOrDefault(pre - k, 0);       // look up first...
    seen.merge(pre, 1, Integer::sum);             // ...then record P[i + 1]
}
```

Invariant: ngay trước khi tra ở bước `i`, `seen` đếm đúng các giá trị `P[0], ..., P[i]`, nên `seen[pre - k]` là số `j ≤ i` có `S(j, i) = k`: đúng số subarray kết thúc ở `i`.

**Ví dụ.** `a = [1, 2, -1, 2, 1]`, `k = 3`; cột `thấy` là `seen[pre - k]`:

```text
i  x   pre  pre-k  map trước khi tra            thấy  count
0  1   1    -2     {0:1}                        0     0
1  2   3    0      {0:1, 1:1}                   1     1
2  -1  2    -1     {0:1, 1:1, 3:1}              0     1
3  2   4    1      {0:1, 1:1, 3:1, 2:1}         1     2
4  1   5    2      {0:1, 1:1, 3:1, 2:1, 4:1}    1     3
```

Ba subarray: `[1, 2]`, `[2, -1, 2]`, `[2, 1]`. Có số âm nên Sliding Window không dùng được.

```viz
scene: prefix-sum-count
input: 1, 2, -1, 2, 1
k: 3
predict: true
```

Biến thể: Contiguous Array đổi 0 thành -1, tìm subarray **dài nhất** có tổng 0, nên lưu **index đầu tiên** của mỗi prefix (`{0: -1}`) thay vì số lần; `[0, 0, 1, 0, 0, 0, 1, 1]` cho 6. Continuous Subarray Sum dùng key `P mod k` và cần độ dài ít nhất 2: `[23, 2, 4, 6, 7]`, `k = 6` có `[2, 4]`. Maximum Subarray Sum (HackerRank) cần max của `(P[i+1] - P[j]) mod m`: phải tìm prefix trước đó **nhỏ nhất mà lớn hơn** prefix hiện tại, nên thay hash map bằng `TreeSet` (`higher`), O(n log n); `[3, 3, 9, 9, 5]`, `m = 7` cho 6.

### Difference array {#difference}

**Dấu hiệu.** Nhiều lệnh "cộng `v` vào mọi phần tử trong `[l, r]`", chỉ đọc kết quả ở cuối (hoặc max của nó).

**Khác template.** Chiều ngược của prefix sum: `d[i] = a[i] - a[i - 1]`, và prefix sum của `d` trả lại `a`. Cộng `v` vào cả đoạn `[l, r]` của `a` chỉ làm đổi hai phần tử của `d`:

```java
long[] d = new long[n + 1];                      // one extra slot: r + 1 may equal n
d[l] += v;                                       // from l on, everything is v higher
d[r + 1] -= v;                                   // from r + 1 on, cancel it again
// after all operations: a[i] = d[0] + ... + d[i]
```

Đúng vì prefix sum của `d` ở index `i` cộng `v` của mọi lệnh có `l ≤ i`, rồi trừ `v` của mọi lệnh có `r + 1 ≤ i`; còn lại đúng các lệnh có `l ≤ i ≤ r`.

**Ví dụ.** Array 5 phần tử, ba lệnh:

```text
index:               0    1    2    3    4    5
bắt đầu:             0    0    0    0    0    0
+10 vào [1..3]:      0   10    0    0  -10    0
+5 vào [0..1]:       5   10   -5    0  -10    0
+2 vào [2..4]:       5   10   -3    0  -10   -2
cộng dồn:            5   15   12   12    2
```

Kết quả `[5, 15, 12, 12, 2]`. `q` lệnh trên `n` phần tử tốn O(n + q) thay vì O(n·q). Corporate Flight Bookings đánh số chuyến từ 1 (`[[1, 2, 10], [2, 3, 20], [2, 5, 25]]`, `n = 5` cho `[10, 55, 45, 25, 25]`); Array Manipulation chỉ hỏi max của kết quả và cần `long`. Car Pooling: khách xuống xe **tại** điểm `to` trước khi khách mới lên, nên đoạn là `[from, to)` và ghi `d[to] -= p`, không phải `d[to + 1]`.

### 2D prefix sum {#prefix-2d}

**Dấu hiệu.** Nhiều câu hỏi tổng một submatrix (hình chữ nhật) của matrix không đổi; tổng vùng lân cận bán kính `k` của mọi cell; đếm submatrix có tổng cho trước.

**Khác template.** `P[i][j]` là tổng hình chữ nhật `a[0..i-1][0..j-1]`, kích thước `(m + 1) × (n + 1)`. Dựng và hỏi bằng inclusion–exclusion:

```java
P[i + 1][j + 1] = a[i][j] + P[i][j + 1] + P[i + 1][j] - P[i][j];      // build
long sum = P[r2 + 1][c2 + 1] - P[r1][c2 + 1] - P[r2 + 1][c1] + P[r1][c1]; // rectangle (r1,c1)-(r2,c2)
```

Hai dải bên trên và bên trái cùng chứa góc `P[r1][c1]`, nên góc đó bị trừ hai lần và phải cộng lại một lần.

**Ví dụ.** `a = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]`:

```text
P:  0   0   0   0
    0   1   3   6
    0   5  12  21
    0  12  27  45
```

Tổng hình `(1, 1)` tới `(2, 2)`: `P[3][3] - P[1][3] - P[3][1] + P[1][1] = 45 - 6 - 12 + 1 = 28 = 5 + 6 + 8 + 9`. Matrix Block Sum kẹp bốn góc vào trong matrix rồi hỏi như trên (`k = 1` cho `[[12, 21, 16], [27, 45, 33], [24, 39, 28]]`). Number of Submatrices That Sum to Target cố định cặp hàng trên, dưới, cộng dồn theo cột thành một array 1D, rồi đếm bằng Prefix Sum + hash map: O(m²·n).

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                   | Kết luận                                        |
| ------------------------------------------------------------------- | ----------------------------------------------- |
| Nhiều câu hỏi tổng `[l, r]`, array không đổi                        | Range sum 1D                                    |
| Tổng bên trái so với bên phải, tích trừ chính nó, cấm chia          | Prefix và suffix                                |
| Đếm / tìm subarray tổng `= k`, chia hết cho `k`, 0 bằng 1, có số âm | Prefix Sum + hash map                           |
| Nhiều lệnh cộng `v` vào cả đoạn, đọc kết quả ở cuối                 | Difference array                                |
| Tổng một submatrix, tổng lân cận của mọi cell                       | 2D prefix sum                                   |
| Có lệnh sửa phần tử xen giữa các câu hỏi                            | Không phải Prefix Sum: Fenwick tree             |
| Câu hỏi min / max của đoạn                                          | Không có phép ngược: Sparse Table, Segment Tree |

**Prefix Sum, Sliding Window hay Fenwick tree?**

| Tình huống                                | Prefix Sum                 | Sliding Window                   | Fenwick tree           |
| ----------------------------------------- | -------------------------- | -------------------------------- | ---------------------- |
| Array không đổi, nhiều câu hỏi tổng       | O(n) dựng, O(1) mỗi câu    | Không áp dụng                    | O(log n) mỗi câu, thừa |
| Có sửa phần tử xen giữa câu hỏi           | Dựng lại O(n) mỗi lần      | Không áp dụng                    | O(log n) sửa và hỏi    |
| Subarray tổng `= k`, có số âm             | Đúng (+ hash map)          | Sai: expand có thể làm tổng giảm | Không cần              |
| Subarray dài nhất tổng `≤ k`, số không âm | Được, nhưng tốn O(n) space | Đúng, O(1) space: chọn cái này   | Không cần              |

## Lỗi thường gặp {#pitfalls}

- **`P` dài `n` thay vì `n + 1`.** Triệu chứng: `l = 0` cần `P[-1]`, phải viết `if` riêng hoặc lệch một. Sửa: `P` dài `n + 1`, `P[0] = 0`, `S(l, r) = P[r + 1] - P[l]` (Range Sum Query - Immutable).
- **Thiếu `seen.put(0, 1)`.** Triệu chứng: thiếu các subarray bắt đầu ở index 0; ví dụ `[1, 2, -1, 2, 1]`, `k = 3` ra 2 thay vì 3. Sửa: map bắt đầu bằng `{0: 1}` (Subarray Sum Equals K).
- **Ghi prefix trước khi tra.** Triệu chứng: với `k = 0` đếm cả subarray rỗng; `[1, -1]`, `k = 0` ra 3 thay vì 1. Sửa: tra trước, ghi sau (Subarray Sum Equals K).
- **Ghi đè index của prefix.** Triệu chứng: bài "dài nhất" ra ngắn hơn; `[0, 0, 1, 0, 0, 0, 1, 1]` ra 4 thay vì 6. Nguyên nhân: lưu index mới nhất. Sửa: chỉ lưu lần đầu (`putIfAbsent`) (Contiguous Array).
- **Quên độ dài tối thiểu, `%` âm.** Triệu chứng: `[6]`, `k = 6` trả `true` dù cần ít nhất hai phần tử. Sửa: lưu index đầu tiên của mỗi số dư và kiểm tra độ dài `≥ 2`. Với số âm, Java cho `-7 % 3 == -1`: dùng `Math.floorMod` (Continuous Subarray Sum).
- **Overflow.** Triệu chứng: kết quả âm hay sai với tổng lớn. Sửa: `long` cho `P` và cho difference array (Array Manipulation).
- **Sai đầu mút của difference array.** Triệu chứng: `ArrayIndexOutOfBounds` khi `r = n - 1`, hoặc tính khách đã xuống xe. Sửa: `d` dài `n + 1`; Car Pooling ghi `d[to] -= p` vì đoạn là `[from, to)`. Với `[[2, 1, 5], [3, 5, 7]]`, sức chứa 3, đáp án là `true`; ghi `d[to + 1]` sẽ ra `false`.
- **Quên cộng lại góc trong 2D.** Triệu chứng: tổng nhỏ hơn đúng đúng một lượng `P[r1][c1]`. Sửa: `+ P[r1][c1]` (Range Sum Query 2D - Immutable).
- **Dùng phép chia cho bài tích.** Triệu chứng: chia cho 0. Sửa: prefix product × suffix product (Product of Array Except Self).

## Tự kiểm tra {#self-check}

```quiz
q: Với `a = [2, 4, -1, 3, 5, 1]` và `P = [0, 2, 6, 5, 8, 13, 14]`, tổng `a[2..4]` là bao nhiêu?
- 11
- 7 *
- 3
- 8
why: `S(2, 4) = P[5] - P[2] = 13 - 6 = 7`, đúng bằng `(-1) + 3 + 5`.
q: Trong bài đếm subarray có tổng `k`, vì sao map `seen` bắt đầu bằng `{0: 1}`?
- Để tránh chia cho 0
- Để đếm được các subarray bắt đầu ở index 0: chúng ứng với prefix rỗng `P[0] = 0` *
- Vì Java `HashMap` không nhận map rỗng
- Để đếm subarray rỗng
why: `S(0, i) = P[i + 1] - P[0]`; không có `P[0] = 0` trong map thì mọi subarray bắt đầu từ đầu array đều bị bỏ sót.
q: Array `n` phần tử, `q` câu hỏi range sum, array không đổi. Time của Prefix Sum là bao nhiêu?
- O(n·q)
- O(q log n)
- O(n + q) *
- O(n²)
why: Dựng `P` một lần O(n), mỗi câu hỏi một phép trừ O(1).
q: Dùng difference array `d` để cộng 7 vào mọi phần tử từ index 2 tới index 4. Sửa gì?
- `d[2] += 7` và `d[4] -= 7`
- `d[2] += 7` và `d[5] -= 7` *
- `d[2..4] += 7`
- `d[1] -= 7` và `d[4] += 7`
why: Prefix sum của `d` cộng thêm 7 từ index 2 trở đi, và bỏ 7 đó từ index 5 (ngay sau đầu cuối) trở đi.
q: Array có lệnh "đổi `a[i]` thành `x`" xen giữa các câu hỏi tổng `[l, r]`. Chọn gì?
- Prefix Sum, dựng một lần
- Prefix Sum + hash map
- Fenwick tree hoặc Segment Tree *
- Difference array
why: Mỗi lần sửa làm sai `P[i+1..n]`, dựng lại tốn O(n). Fenwick tree sửa và hỏi đều O(log n).
q: Trong công thức tổng hình chữ nhật 2D, vì sao có `+ P[r1][c1]`?
- Để bù cho tổng rỗng
- Vì góc trên trái nằm trong cả hai dải bị trừ, nên bị trừ hai lần *
- Vì `P` đánh index từ 1
- Không cần, đó là lỗi
why: `P[r1][c2+1]` (dải trên) và `P[r2+1][c1]` (dải trái) cùng chứa hình `[0..r1-1][0..c1-1]`; cộng lại nó một lần.
```

# Thực hành {#practice}

## Bài mẫu: Range Sum Query - Immutable {#worked-example}

**Đề.** Viết class `NumArray` nhận một array số nguyên lúc khởi tạo, và hàm `sumRange(left, right)` trả về tổng các phần tử từ `left` tới `right` (gồm cả hai đầu). `sumRange` được gọi rất nhiều lần; array không bao giờ đổi.

**Phân tích.** Array **không đổi**, **nhiều** câu hỏi tổng đoạn: đúng dạng **range sum 1D**. Dựng `P` trong constructor, mỗi `sumRange` là một phép trừ.

**Dry run** với `nums = [-2, 0, 3, -5, 2, -1]`:

```text
index:   0    1    2    3    4    5    6
nums:   -2    0    3   -5    2   -1
P:       0   -2   -2    1   -4   -2   -3

sumRange(0, 2) = P[3] - P[0] =  1 - 0    =  1    = -2 + 0 + 3
sumRange(2, 5) = P[6] - P[2] = -3 - (-2) = -1    = 3 - 5 + 2 - 1
sumRange(0, 5) = P[6] - P[0] = -3 - 0    = -3    = cả array
```

**Code.**

```java
class NumArray {
    private final int[] pre;                      // pre[i] = nums[0] + ... + nums[i-1]

    public NumArray(int[] nums) {
        pre = new int[nums.length + 1];
        for (int i = 0; i < nums.length; i++) pre[i + 1] = pre[i] + nums[i];
    }

    public int sumRange(int left, int right) {
        return pre[right + 1] - pre[left];
    }
}
```

Constraints của bài này giữ mọi tổng trong phạm vi `int`; bài có tổng lớn hơn thì đổi `pre` sang `long[]`.

**Độ phức tạp.** Constructor O(n) time, O(n) extra space; mỗi `sumRange` O(1).

**Edge case.**

- `left == right`: trả đúng một phần tử, `P[r + 1] - P[r] = a[r]`.
- `left = 0`: dùng `P[0] = 0`, không cần `if`.
- Cả array: `P[n] - P[0]`.
- Số âm: không ảnh hưởng, công thức chỉ dùng phép trừ.

## Luyện template {#template-drill}

```parsons
title: Prefix sums: build once, answer in O(1)
---
class RangeSum {
    private final long[] pre;
    RangeSum(int[] a) {
        pre = new long[a.length + 1];               // @key
        for (int i = 0; i < a.length; i++)
            pre[i + 1] = pre[i] + a[i];             // @key
    }
    long sum(int l, int r) {
        return pre[r + 1] - pre[l];                 // @key
    }
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 2 "Getting Started", mục 2.1: loop invariant với ba ý khởi tạo, duy trì, kết thúc, dùng ở phần Tính đúng đắn.
- [cp-algorithms: Fenwick Tree](https://cp-algorithms.com/data_structures/fenwick.html): range sum khi array có cập nhật.
- [cp-algorithms: Sparse Table](https://cp-algorithms.com/data_structures/sparse-table.html): range min/max trên array không đổi, nơi prefix sum không áp dụng được.
- [USACO Guide: Introduction to Prefix Sums](https://usaco.guide/silver/prefix-sums)
- [LeetCode tag: Prefix Sum](https://leetcode.com/problem-list/prefix-sum/)
