# Lý thuyết {#theory}

## Bài toán {#problem}

**Input:** array số nguyên `a[0..n-1]`, `n ≥ 1`, có thể có số âm.

**Output:** giá trị lớn nhất của `S(l, r) = a[l] + a[l+1] + … + a[r]` trên mọi cặp `0 ≤ l ≤ r < n`. Nói cách khác: tổng lớn nhất của một **subarray** (một đoạn **liên tiếp**, **không rỗng**) của `a`.

Ký hiệu dùng suốt bài: `a[l..r]` là subarray từ index `l` tới `r` (gồm cả hai đầu); `E[i]` là tổng lớn nhất của một subarray **kết thúc đúng tại** index `i`.

**Ví dụ:** `a = [2, −3, 4, −1, 2, −6, 3]`. Đáp án là 5, đạt ở `a[2..4] = [4, −1, 2]`. Để ý subarray tốt nhất chứa cả số âm −1: muốn lấy số 2 phía sau thì phải đi qua −1, và `4 + (−1) + 2 = 5` vẫn lớn hơn 4.

## Ý tưởng {#idea}

**Brute force:** thử mọi cặp `(l, r)`. Tính mỗi tổng lại từ đầu là Θ(n³); cộng dồn khi kéo dài `r` là Θ(n²). Array 7 số có `7·8/2 = 28` subarray; với `n = 10⁵` là khoảng 5·10⁹ subarray, cỡ 50 giây.

**Phần bị lặp lại:** subarray `a[l..r]` và `a[l..r+1]` chung gần hết phần tử, nhưng brute force xét chúng như hai bài riêng.

**Quan sát then chốt:** xếp mọi subarray theo **index kết thúc** `r`. Một subarray kết thúc tại `i` chỉ có hai dạng: chỉ gồm `a[i]`, hoặc là một subarray kết thúc tại `i − 1` nối thêm `a[i]`. Vậy tổng tốt nhất kết thúc tại `i` chỉ cần biết tổng tốt nhất kết thúc tại `i − 1`:

`E[i] = max(E[i−1] + a[i], a[i])`.

Tại mỗi phần tử chỉ có một quyết định: **nối** `a[i]` vào subarray đang có, hay **bỏ** nó và **bắt đầu lại** từ `a[i]`. Bắt đầu lại đúng khi `E[i−1] < 0`: mang theo một tổng âm chỉ làm `a[i]` nhỏ đi.

```viz
scene: kadane
input: 2, -3, 4, -1, 2, -6, 3
```

Nhìn theo prefix sum cũng ra cùng kết quả: với `P[0] = 0`, `P[i+1] = P[i] + a[i]`, ta có `S(l, r) = P[r+1] − P[l]`. Muốn lớn nhất với `r` cố định thì lấy `P[l]` **nhỏ nhất** trong các `l ≤ r`. Ở ví dụ, `P = [0, 2, −1, 3, 2, 4, −2, 1]`, và `P[5] − P[2] = 4 − (−1) = 5`. Góc nhìn này dùng lại ở dạng mua bán cổ phiếu bên dưới.

## Thuật toán {#algorithm}

1. `cur ← a[0]`, `best ← a[0]`.
2. Với `i = 1, …, n−1`: `cur ← max(cur + a[i], a[i])`; `best ← max(best, cur)`.
3. Trả về `best`.

```java
// Largest sum of a non-empty contiguous subarray
int maxSubArray(int[] a) {
    int cur = a[0];                         // E[i]: best sum of a subarray ending at i
    int best = a[0];                        // max of E[0..i]; not 0: all values may be negative
    for (int i = 1; i < a.length; i++) {
        cur = Math.max(cur + a[i], a[i]);   // extend the previous subarray, or start again at i
        best = Math.max(best, cur);
    }
    return best;
}
```

## Tính đúng đắn {#correctness}

Kadane là DP một chiều với bộ nhớ O(1).

- **State:** `E[i]` = tổng lớn nhất của một subarray kết thúc đúng tại `i`.
- **Base case:** `E[0] = a[0]`, vì subarray duy nhất kết thúc tại 0 là `[a[0]]`.
- **Công thức truy hồi:** `E[i] = max(a[i], E[i−1] + a[i])` với `i ≥ 1`. Chứng minh: subarray kết thúc tại `i` hoặc là `a[i..i]` (tổng `a[i]`), hoặc là `a[l..i]` với `l < i`, có tổng `S(l, i−1) + a[i]`. Ở dạng thứ hai, `S(l, i−1)` lớn nhất bằng `E[i−1]` theo định nghĩa. Lấy max của hai dạng.
- **Thứ tự tính:** `i` tăng dần, vì `E[i]` chỉ cần `E[i−1]`; nên chỉ giữ một biến `cur`.
- **Đáp án:** mọi subarray kết thúc ở một index nào đó, nên đáp án là `max(E[0], …, E[n−1])`.

**Bất biến** của vòng lặp: sau khi xử lý index `i`, `cur = E[i]` và `best = max(E[0], …, E[i])`.

- **Khởi tạo:** với `i = 0`, `cur = best = a[0] = E[0]`.
- **Duy trì:** dòng `cur = max(cur + a[i], a[i])` đúng là công thức truy hồi; dòng `best = max(best, cur)` thêm `E[i]` vào max.
- **Kết thúc:** sau `i = n − 1`, `best = max(E[0..n−1])`, là đáp án.

**Vì sao bỏ subarray cũ không làm mất đáp án:** khi bắt đầu lại tại `i`, ta chỉ bỏ các subarray kết thúc tại `i` mà có phần trước `a[i]` tổng âm; mỗi subarray như vậy có tổng nhỏ hơn `a[i]`. Các subarray kết thúc ở index trước đó đã được tính vào `best` từ lúc đi qua chúng.

## Độ phức tạp {#complexity}

Mỗi phần tử được xét đúng một lần với O(1) việc: **Θ(n) time, O(1) space**.

| Cách | Time | Space |
| --- | --- | --- |
| Thử mọi `(l, r)`, tính lại tổng | Θ(n³) | O(1) |
| Thử mọi `(l, r)`, cộng dồn theo `r` | Θ(n²) | O(1) |
| Divide and conquer (CLRS mục 4.1) | Θ(n log n) | O(log n) |
| Kadane | Θ(n) | O(1) |

Không thể nhanh hơn Θ(n): đáp án phụ thuộc mọi phần tử, nên phải đọc hết input.

## Các dạng {#variants}

### Tổng lớn nhất {#max-sum}

**Dấu hiệu:** tổng lớn nhất (hay nhỏ nhất) của một subarray liên tiếp, array có số âm.

**Khác template:** không có gì, hoặc thêm thông tin phụ.

- Cần index của subarray: giữ `start`; mỗi lần bắt đầu lại thì `start = i`; mỗi lần `best` tăng thì ghi lại `[start, i]`. Ở ví dụ, `start` thành 2 tại `i = 2` và `best` đạt 5 tại `i = 4`: subarray `a[2..4]`.
- The Maximum Subarray (HackerRank) hỏi thêm **subsequence** (không cần liên tiếp) có tổng lớn nhất: cộng mọi số dương, hoặc lấy số lớn nhất nếu không có số dương. `[−1, 2, 3, −4, 5, 10]` → subarray 16, subsequence 20.
- Mua một lần, bán một lần (Best Time to Buy and Sell Stock) là Kadane trên **hiệu giá** `d[i] = p[i] − p[i−1]`, cho phép không giao dịch (lãi 0). Giá `[7, 1, 5, 3, 6, 4]` → `d = [−6, 4, −2, 3, −2]` → tổng lớn nhất 5 (mua ở 1, bán ở 6). Theo góc nhìn prefix sum, đây chính là "giá hôm nay trừ giá thấp nhất đã thấy":

```java
int minPrice = p[0], best = 0;
for (int x : p) {
    minPrice = Math.min(minPrice, x);       // lowest price so far: the best day to buy
    best = Math.max(best, x - minPrice);    // sell today
}
```

### Tích lớn nhất {#max-product}

**Dấu hiệu:** tích lớn nhất của một subarray, có số âm và số 0.

**Khác template:** số âm nhân số âm thành dương, nên tích **nhỏ nhất** kết thúc tại `i − 1` có thể cho tích **lớn nhất** tại `i`. Giữ cả hai, cùng tính từ giá trị **cũ**:

```java
int hi = Math.max(x, Math.max(maxEnd * x, minEnd * x));
int lo = Math.min(x, Math.min(maxEnd * x, minEnd * x));
maxEnd = hi;                                // assign after both are computed
minEnd = lo;
best = Math.max(best, maxEnd);
```

```text
x    maxEnd  minEnd  best
2    2       2       2
-3   -3      -6      2
-2   12      -2      12    ← minEnd cũ -6 nhân -2
4    48      -8      48
```

Đáp án 48 = `2 · (−3) · (−2) · 4`. Chỉ giữ `maxEnd` thì tại `x = −2` đã mất −6 và không bao giờ ra 12. Số 0 tự làm cả hai về 0, tức bắt đầu lại.

### Circular array {#circular}

**Dấu hiệu:** subarray được phép quấn từ cuối array về đầu.

**Khác template:** một subarray quấn là cả array **bỏ đi** một subarray ở giữa; nó lớn nhất khi phần bị bỏ **nhỏ nhất**. Chạy Kadane hai lần trong cùng một lượt (một cho max, một cho min):

`đáp án = max(maxSubarray, total − minSubarray)`, trừ khi mọi số âm: khi đó `total − minSubarray = 0` ứng với subarray **rỗng**, không hợp lệ, và đáp án là `maxSubarray`.

`[4, −6, 1, 3]`: `maxSubarray = 4`, `total = 2`, `minSubarray = −6`, nên subarray quấn có tổng `2 − (−6) = 8` (là `1 + 3 + 4`). `[−3, −2, −3]` → −2.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Tổng lớn nhất / nhỏ nhất của subarray liên tiếp, có số âm | Kadane |
| Tích lớn nhất của subarray | Kadane giữ cả `maxEnd` và `minEnd` |
| Subarray được quấn vòng | `max(maxSubarray, total − minSubarray)` |
| Mua một lần, bán một lần | Giá trừ giá thấp nhất đã thấy |
| `n` tới 10⁵, Θ(n²) quá chậm | Cần một lượt Θ(n) |

| Dễ nhầm với | Khi nào dùng cái nào |
| --- | --- |
| Sliding Window | Window chỉ shrink được khi mọi số không âm (bớt phần tử thì tổng giảm). Có số âm thì điều kiện để shrink không còn đơn điệu; dùng Kadane |
| Prefix Sum + hash map | Đếm hay tìm subarray có tổng **bằng** `k`: hash map các prefix sum. Kadane chỉ tìm tổng **lớn nhất** |

## Lỗi thường gặp {#pitfalls}

- **Ra 0 với array toàn số âm.** Nguyên nhân: khởi tạo `best = 0` (ngầm cho phép subarray rỗng). `[−3, −1, −2]` phải ra −1. Sửa: khởi tạo bằng `a[0]` (Maximum Subarray).
- **Tích sai khi có hai số âm.** Nguyên nhân: chỉ giữ `maxEnd`, hoặc cập nhật `maxEnd` trước rồi dùng giá trị mới để tính `minEnd`. Sửa: tính `hi`, `lo` từ giá trị cũ rồi mới gán (Maximum Product Subarray).
- **Circular trả 0 với array toàn số âm.** Nguyên nhân: `total − minSubarray = 0` là subarray rỗng. Sửa: nếu `maxSubarray < 0` thì trả `maxSubarray` (Maximum Sum Circular Subarray).
- **Overflow.** Nguyên nhân: `n` lớn và giá trị lớn làm tổng vượt `int`. Sửa: dùng `long` cho `cur` và `best` khi `n · max|a[i]|` có thể vượt 2.1·10⁹.
- **Nhầm subsequence với subarray.** Nguyên nhân: đọc lướt đề. Subsequence không cần liên tiếp, đáp án là tổng các số dương (The Maximum Subarray).

## Tự kiểm tra {#self-check}

```quiz
q: `cur` trong template nghĩa là gì, chính xác?
- Tổng của cả array tới index `i`
- Tổng lớn nhất của một subarray bất kỳ trong `a[0..i]`
- Tổng lớn nhất của một subarray kết thúc đúng tại index `i` *
- Tổng của subarray tốt nhất tìm được tới giờ
why: Đó là state `E[i]`. Tổng lớn nhất trong `a[0..i]` là `best`, tức max của các `E[j]` với `j ≤ i`.
q: Với `a = [2, −3, 4, …]`, tại `i = 2` thuật toán bỏ subarray `[2, −3]` và bắt đầu lại từ 4. Vì sao an toàn?
- Vì 4 là số lớn nhất của array
- Vì `[2, −3]` có tổng −1 < 0, nên nối nó vào chỉ làm 4 nhỏ đi; các subarray kết thúc trước đó đã nằm trong `best` *
- Vì subarray không được chứa số âm
- Vì Kadane chỉ xét subarray dài nhất
why: `E[2] = max(E[1] + 4, 4) = max(3, 4) = 4`. Bắt đầu lại chỉ bỏ những subarray kết thúc tại 2 có tổng nhỏ hơn 4.
q: Vì sao đáp án là `best` chứ không phải `cur` ở cuối vòng lặp?
- Hai giá trị luôn bằng nhau
- `cur` cuối chỉ là tổng tốt nhất của subarray kết thúc tại `n − 1`; subarray tốt nhất có thể kết thúc sớm hơn *
- `cur` có thể overflow
- `best` được khởi tạo bằng 0
why: Ở ví dụ, `cur` cuối là 3 (subarray `[3]`), còn đáp án 5 kết thúc tại index 4.
q: Maximum Product Subarray: vì sao phải giữ cả `minEnd`?
- Để xử lý số 0
- Vì tích âm nhỏ nhất nhân với một số âm có thể thành tích lớn nhất *
- Để biết index bắt đầu
- Vì đề hỏi cả tích nhỏ nhất
why: `minEnd = −6` nhân `x = −2` cho 12, lớn hơn mọi lựa chọn từ `maxEnd`.
q: Circular array `[−3, −2, −3]`: công thức `total − minSubarray` cho ra gì, và đáp án đúng là gì?
- −8 và −8
- 0 và −2 *
- −2 và 0
- 0 và 0
why: `total = −8`, `minSubarray = −8`, hiệu 0 ứng với subarray rỗng, không hợp lệ. Mọi số âm thì đáp án là `maxSubarray = −2`.
q: Đề hỏi số subarray có tổng **bằng** `k`. Dùng gì?
- Kadane
- Sliding Window, kể cả khi có số âm
- Prefix sum + hash map *
- Sort rồi Two Pointers
why: Kadane tìm tổng lớn nhất. Đếm subarray có tổng bằng `k` cần đếm các prefix sum `P[l] = P[r+1] − k` đã gặp, bằng hash map.
```

# Thực hành {#practice}

## Bài mẫu: Maximum Subarray {#worked-example}

**Đề (tóm tắt):** cho array số nguyên `nums` (có số âm), trả về tổng lớn nhất của một subarray liên tiếp, không rỗng.

**Phân tích.** "Tổng lớn nhất", "subarray liên tiếp", có số âm: đúng dạng Tổng lớn nhất. `n` tới cỡ 10⁵, nên Θ(n²) quá chậm; Kadane Θ(n).

**Dry run** với `a = [2, −3, 4, −1, 2, −6, 3]`:

```text
i  a[i]  nối: cur + a[i]  bắt đầu lại: a[i]  chọn      cur  subarray  best
0  2     (khởi tạo)                                    2    [0..0]    2
1  -3    2 + (-3) = -1    -3                 nối       -1   [0..1]    2
2  4     -1 + 4 = 3       4                  bắt đầu   4    [2..2]    4
3  -1    4 + (-1) = 3     -1                 nối       3    [2..3]    4
4  2     3 + 2 = 5        2                  nối       5    [2..4]    5
5  -6    5 + (-6) = -1    -6                 nối       -1   [2..5]    5
6  3     -1 + 3 = 2       3                  bắt đầu   3    [6..6]    5
```

Đáp án 5, subarray `a[2..4] = [4, −1, 2]`. Tại `i = 3` vẫn nối dù −1 âm: `[4, −1]` có tổng dương 3, còn giúp được số phía sau (tới `i = 4` được 5).

**Code:**

```java
class Solution {
    public int maxSubArray(int[] nums) {
        int cur = nums[0], best = nums[0];
        for (int i = 1; i < nums.length; i++) {
            cur = Math.max(cur + nums[i], nums[i]);
            best = Math.max(best, cur);
        }
        return best;
    }
}
```

**Độ phức tạp:** Θ(n) time, O(1) space.

**Edge case:** `n = 1` (đáp án là `a[0]`); toàn số âm (`[−3, −1, −2]` → −1, subarray chỉ gồm số lớn nhất); toàn số dương (đáp án là tổng cả array). `[5, 4, −1, 7, 8]` → 23 cũng lấy cả array, vì −1 bị kẹp giữa hai đoạn có tổng dương lớn.

## Luyện template {#template-drill}

```parsons
title: Kadane
---
int maxSubArray(int[] a) {
    int cur = a[0];                                 // @key
    int best = a[0];
    for (int i = 1; i < a.length; i++) {
        cur = Math.max(cur + a[i], a[i]);           // @key
        best = Math.max(best, cur);                 // @key
    }
    return best;
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, Introduction to Algorithms (CLRS, 3rd ed.), mục 4.1 "The maximum-subarray problem" (lời giải divide and conquer Θ(n log n)); bài tập 4.1-5 dẫn tới lời giải Θ(n) một lượt.
- Bentley, Programming Pearls (2nd ed.), column 8 "Algorithm Design Techniques": bài toán maximum subvector, đi từ Θ(n³) tới Θ(n).
- [cp-algorithms: Search the subarray with the maximum/minimum sum](https://cp-algorithms.com/others/maximum_average_segment.html): lời giải bằng prefix sum và lời giải của Kadane.
