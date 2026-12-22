# Lý thuyết {#theory}

## Bài toán {#problem}

**0/1 knapsack.** Có `n` món; món `i` (`1 ≤ i ≤ n`) có weight nguyên dương `w[i]` và value `v[i] ≥ 0`. Túi chứa tối đa **capacity** `W` (số nguyên). Chọn một subset `S` các món với tổng weight `Σ w[i] ≤ W` sao cho tổng value `Σ v[i]` lớn nhất. "0/1" nghĩa là mỗi món lấy 0 hoặc 1 lần.

Các bài cùng họ chỉ đổi điều kiện hoặc câu hỏi:

| Biến thể | Khác gì |
| --- | --- |
| **Unbounded** | mỗi món lấy bao nhiêu lần cũng được |
| **Subset sum** | `v[i] = w[i]`, hỏi có đạt **đúng** tổng `W` không (true / false) |
| **Ít món nhất** | đạt đúng tổng `W` với số món ít nhất (Coin Change) |
| **Đếm** | có bao nhiêu cách đạt đúng tổng `W` |

| Ký hiệu | Nghĩa |
| --- | --- |
| `n`, `W` | số món, capacity (hoặc tổng cần đạt) |
| `w[i]`, `v[i]` | weight và value của món `i` |
| `dp[i][c]` | value lớn nhất khi chỉ dùng `i` món đầu, capacity `c` |
| `dp[c]` | bản một chiều: hàng hiện tại của bảng trên |

**Ví dụ.** `w = [1, 3, 4]`, `v = [15, 20, 30]`, `W = 4`: lấy món 1 và món 2 (weight 1 + 3 = 4) được value **35**; lấy món 3 một mình chỉ được 30. Nếu được lấy lặp (unbounded), bốn lần món 1 cho 60.

## Ý tưởng {#idea}

**Brute force.** Thử mọi subset: `2ⁿ` subset, mỗi subset tính tổng O(n). Với `n = 50` là khoảng 10¹⁵ subset, hơn 100 ngày ở tốc độ 10⁸ phép mỗi giây.

**Phần thừa.** Nhiều subset khác nhau dẫn tới **cùng một tình huống**: "đã quyết xong `i` món đầu, còn capacity `c`". Từ tình huống đó, phần tốt nhất còn lại không phụ thuộc vào việc đã lấy những món nào trước đó, chỉ phụ thuộc `(i, c)`. Brute force giải lại tình huống này một lần cho mỗi cách đi tới nó.

**Quan sát then chốt.** Chỉ có `(n + 1)(W + 1)` cặp `(i, c)` khác nhau. Với món `i` chỉ có hai lựa chọn: **bỏ** (capacity giữ nguyên) hoặc **lấy** (capacity giảm `w[i]`, value tăng `v[i]`). Ghi đáp án mỗi cặp vào bảng, mỗi ô tính O(1): O(n·W) thay vì O(2ⁿ). Với `n = 200` và `W = 10⁴` là 2·10⁶ ô.

Bảng `dp[i][c]` cho ví dụ trên (hàng là số món đã xét, cột là capacity):

```text
            c = 0   1   2   3   4
i = 0 (rỗng)    0   0   0   0   0
i = 1 (1:15)    0  15  15  15  15
i = 2 (3:20)    0  15  15  20  35     c = 4: max(bỏ 15, lấy dp[1][1] + 20 = 35)
i = 3 (4:30)    0  15  15  20  35     c = 4: max(bỏ 35, lấy dp[2][0] + 30 = 30)
```

```viz
scene: dp-knapsack-01
input: 1:15 3:20 4:30
capacity: 4
predict: true
```

## Thuật toán {#algorithm}

**State:** `dp[i][c]` = value lớn nhất khi chỉ dùng `i` món đầu, tổng weight `≤ c`.

**Transition:** với món `i`:

```text
dp[i][c] = dp[i-1][c]                                  nếu w[i] > c   (không vừa: buộc bỏ)
dp[i][c] = max(dp[i-1][c], dp[i-1][c - w[i]] + v[i])   nếu w[i] ≤ c   (bỏ, hoặc lấy)
```

**Base case:** `dp[0][c] = 0` với mọi `c` (không có món nào). **Thứ tự:** `i` tăng dần; trong một hàng, `c` theo thứ tự nào cũng được vì chỉ đọc hàng `i - 1`. **Đáp án:** `dp[n][W]`.

**Rút về một chiều.** Hàng `i` chỉ đọc hàng `i - 1`, nên dùng một array `dp[c]` và ghi đè tại chỗ. Ô `dp[c - w[i]]` nằm **bên trái** ô `c`; muốn nó vẫn là giá trị của hàng `i - 1` lúc đọc thì phải quét `c` **giảm dần**. Ngược lại, unbounded muốn đọc chính hàng `i` (đã có thể dùng món `i`), nên quét **tăng dần**.

```java
// 0/1 knapsack: each item at most once
int knapsack01(int[] w, int[] v, int W) {
    int[] dp = new int[W + 1];                           // dp[c] = best value within capacity c
    for (int i = 0; i < w.length; i++)
        for (int c = W; c >= w[i]; c--)                  // DOWNWARD: dp[c - w[i]] is still the old row
            dp[c] = Math.max(dp[c], dp[c - w[i]] + v[i]);
    return dp[W];
}

// Unbounded knapsack: each item any number of times
int knapsackUnbounded(int[] w, int[] v, int W) {
    int[] dp = new int[W + 1];
    for (int i = 0; i < w.length; i++)
        for (int c = w[i]; c <= W; c++)                  // UPWARD: dp[c - w[i]] may already use item i
            dp[c] = Math.max(dp[c], dp[c - w[i]] + v[i]);
    return dp[W];
}
```

Đổi phép toán theo câu hỏi, khung giữ nguyên:

| Câu hỏi | Kiểu `dp` | Base case | Transition |
| --- | --- | --- | --- |
| Value lớn nhất trong capacity | `int` | mọi ô 0 | `max(dp[c], dp[c - w] + v)` |
| Có đạt đúng tổng không | `boolean` | `dp[0] = true`, còn lại `false` | `dp[c]` OR `dp[c - w]` |
| Ít món nhất | `int` | `dp[0] = 0`, còn lại vô cực | `min(dp[c], dp[c - w] + 1)` |
| Số cách | `int` / `long` | `dp[0] = 1`, còn lại 0 | `dp[c] + dp[c - w]` |

## Tính đúng đắn {#correctness}

**Định nghĩa state** như trên. **Chứng minh công thức truy hồi** (optimal substructure, cut-and-paste): gọi `S` là một subset tối ưu cho `(i, c)`.

- Nếu món `i ∉ S`: `S` chỉ dùng `i - 1` món đầu, weight `≤ c`. Nếu tồn tại `S'` cho `(i - 1, c)` với value lớn hơn, thì `S'` cũng hợp lệ cho `(i, c)` và tốt hơn `S`: mâu thuẫn. Vậy value của `S` là `dp[i-1][c]`.
- Nếu món `i ∈ S` (khi đó `w[i] ≤ c`): `S \ {i}` dùng `i - 1` món đầu với weight `≤ c - w[i]`. Nếu nó không tối ưu cho `(i - 1, c - w[i])`, thay nó bằng một subset tốt hơn rồi thêm món `i` được một lời giải tốt hơn `S`: mâu thuẫn. Vậy value của `S` là `dp[i-1][c - w[i]] + v[i]`.

Cả hai giá trị đều đạt được bằng một subset hợp lệ, nên `dp[i][c]` bằng `max` của hai (hoặc giá trị thứ nhất nếu `w[i] > c`). **Base case** `dp[0][c] = 0` đúng vì không có món nào. **Thứ tự** `i` tăng dần bảo đảm hàng `i - 1` đã đủ khi tính hàng `i`. Quy nạp theo `i` cho `dp[n][W]` là đáp án.

**Bản một chiều quét giảm dần.** Invariant của vòng trong (đang xét món `i`): mọi ô `dp[c']` với `c' > c` đã là giá trị hàng `i`, mọi ô `c' ≤ c` vẫn là giá trị hàng `i - 1`. Khi tính ô `c`, ô `c - w[i] < c` vẫn thuộc hàng `i - 1`: đúng công thức. Quét tăng dần thì ô `c - w[i]` đã thuộc hàng `i`, tức là công thức `dp[i][c] = max(dp[i-1][c], dp[i][c - w[i]] + v[i])`: đó chính là công thức **unbounded** (món `i` được dùng lại), chứng minh theo cùng cách với lựa chọn "lấy thêm một bản của món `i`".

**Vì sao greedy sai.** Lấy món có `v/w` lớn nhất trước đúng cho **fractional** knapsack (được lấy một phần món), nhưng sai cho 0/1 (ví dụ của CLRS mục 16.2). Với `W = 50`, `w = [10, 20, 30]`, `v = [60, 100, 120]`: tỉ lệ `v/w` là 6, 5, 4; greedy lấy món 1 rồi món 2 (weight 30, value 160), món 3 không còn vừa; tối ưu là món 2 và món 3: value 220. Tương tự, Coin Change với đồng `[1, 3, 4]`, tổng 6: greedy lấy đồng lớn nhất trước ra `4 + 1 + 1` (3 đồng), tối ưu là `3 + 3` (2 đồng).

## Độ phức tạp {#complexity}

- `n` món × `W + 1` capacity, mỗi ô O(1): **O(n·W)** time. Bảng hai chiều O(n·W) space; một chiều **O(W)**.
- Đây là thời gian **pseudo-polynomial**: đa thức theo **giá trị** `W`, không theo độ dài input (W viết bằng `log W` bit). W = 10⁹ thì bảng không dựng được; khi đó cần hướng khác (meet in the middle khi `n ≤ 40`, hoặc đổi chiều state sang value nếu value nhỏ).

| Cách | Time | Space |
| --- | --- | --- |
| Thử mọi subset | O(2ⁿ · n) | O(n) |
| Bảng `dp[i][c]` | O(n·W) | O(n·W) |
| Một chiều `dp[c]` | O(n·W) | O(W) |
| Greedy theo `v/w` | O(n log n) | O(1) |

Greedy theo `v/w` chỉ đúng cho fractional knapsack.

## Các dạng {#variants}

### 0/1: mỗi món tối đa một lần {#zero-one}

**Dấu hiệu:** "each number used at most once", "subset", "choose some items"; chia array thành hai nhóm; gán dấu `+` / `-`. **Template:** quét capacity **giảm dần**. Ba câu hỏi thường gặp:

- **Khả thi** (subset sum): `boolean dp[]`, `dp[0] = true`. Partition Equal Subset Sum: có subset tổng `sum / 2` không (giải trọn ở Bài mẫu).
- **Lớn nhất trong capacity:** Last Stone Weight II quy về "tổng subset lớn nhất `best ≤ sum / 2`", đáp án `sum - 2·best`. `[2, 7, 4, 1, 8, 1]`: sum 23, `best = 11`, đáp án 1.
- **Đếm:** Target Sum gán `+` / `-`; gọi `P` là tổng nhóm `+`, `N` là tổng nhóm `-`: `P - N = target`, `P + N = sum`, nên `P = (sum + target) / 2`; đếm subset có tổng `P` bằng `dp[s] += dp[s - x]` (quét giảm dần). `[1, 1, 1, 1, 1]`, target 3: `P = 4`, có 5 cách.

Ví dụ subset sum `[2, 3, 5]`, tổng 7 (`T` là đạt được, `.` là chưa):

```text
tổng s:     0  1  2  3  4  5  6  7
ban đầu:    T  .  .  .  .  .  .  .
sau số 2:   T  .  T  .  .  .  .  .
sau số 3:   T  .  T  T  .  T  .  .
sau số 5:   T  .  T  T  .  T  .  T     dp[7] = T: {2, 5}
```

Quét **tăng dần** là sai. Chỉ có `[2]`, tổng 4 (đáp án đúng: không được):

```text
s = 2: dp[0] = T → dp[2] = T    {2}
s = 3: dp[1] = . → dp[3] giữ .
s = 4: dp[2] = T → dp[4] = T    sai: thành {2, 2}
```

Ones and Zeroes có **hai** capacity (số chữ 0 và số chữ 1): `dp[z][o]`, cả hai chiều quét giảm dần.

```viz
scene: dp-knapsack-01
input: 1:15 3:20 4:30
capacity: 4
predict: false
```

### Unbounded: món dùng lại được {#unbounded}

**Dấu hiệu:** "an infinite number of each coin", "unlimited supply", "you may reuse". **Khác 0/1 đúng một dòng:** quét capacity **tăng dần**.

Coin Change (ít đồng nhất), đồng `[1, 3, 4]`, tổng 6. `dp[0] = 0`, còn lại vô cực:

```text
tổng s:      0  1  2  3  4  5  6
ban đầu:     0  ∞  ∞  ∞  ∞  ∞  ∞
sau đồng 1:  0  1  2  3  4  5  6
sau đồng 3:  0  1  2  1  2  3  2
sau đồng 4:  0  1  2  1  1  2  2

từng ô khi xét đồng 3:
s = 3: min(3, dp[0] + 1 = 1) = 1   {3}
s = 4: min(4, dp[1] + 1 = 2) = 2   {1, 3}
s = 5: min(5, dp[2] + 1 = 3) = 3   {1, 1, 3}
s = 6: min(6, dp[3] + 1 = 2) = 2   {3, 3}
```

Ô `dp[6]` đọc `dp[3]`, ô vừa được cập nhật bằng chính đồng 3, nên ra `{3, 3}`: đúng ý unbounded. Đáp án 2. Cuối cùng vẫn vô cực thì trả -1 (đồng `[2]`, tổng 3).

- Perfect Squares: các "đồng" là `1, 4, 9, ...`; `12 = 4 + 4 + 4` cho 3.
- Knapsack (HackerRank): tổng lớn nhất `≤ k` khi được dùng lại mỗi số: subset sum unbounded rồi tìm `s` lớn nhất có `dp[s] = true`. `[1, 6, 9]`, `k = 12` cho 12.

### Đếm cách: combination hay permutation {#count-order}

**Dấu hiệu:** "number of combinations that make up the amount" (thứ tự không quan trọng) so với "number of possible combinations" mà ví dụ đếm `(1, 2)` và `(2, 1)` là hai cách (thứ tự quan trọng). **Khác:** `dp[0] = 1`, `dp[s] += dp[s - c]`, và **thứ tự hai vòng lặp** quyết định đếm gì:

```java
// combinations: items outside, so {1, 2} is counted once (Coin Change II)
for (int c : coins) for (int s = c; s <= amount; s++) dp[s] += dp[s - c];
// permutations: sums outside, so (1, 2) and (2, 1) both count (Combination Sum IV)
for (int s = 1; s <= target; s++) for (int x : nums) if (x <= s) dp[s] += dp[s - x];
```

Đồng `[1, 2]`, tổng 3: vòng ngoài là đồng thì đếm `{1, 1, 1}`, `{1, 2}`: 2 cách; vòng ngoài là tổng thì đếm `1+1+1`, `1+2`, `2+1`: 3 cách.

Vì sao: khi đồng ở vòng ngoài, mọi cách được xây theo thứ tự đồng tăng dần (dùng hết đồng 1 rồi mới tới đồng 2), nên mỗi multiset được đếm đúng một lần. Khi tổng ở vòng ngoài, `dp[s]` chia theo **phần tử cuối** của dãy, nên mỗi thứ tự là một cách riêng.

- Coin Change II: `[1, 2, 5]`, tổng 5 cho 4. The Coin Change Problem (HackerRank) là cùng bài: `n = 4`, `[1, 2, 3]` cho 4.
- Combination Sum IV: `[1, 2, 3]`, target 4 cho 7.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Tập món + target nguyên không quá lớn (cỡ 10⁴), mỗi món chọn hoặc không | Knapsack, bảng theo tổng |
| "each used at most once", subset, chia hai nhóm, gán dấu | 0/1, quét giảm dần (`zero-one`) |
| "unlimited / infinite number of each" | Unbounded, quét tăng dần (`unbounded`) |
| "number of combinations" mà thứ tự không quan trọng | Món ở vòng ngoài (`count-order`) |
| Đếm mà `(1, 2)` khác `(2, 1)` | Tổng ở vòng ngoài (`count-order`) |
| Target tới 10⁹ | Bảng theo tổng không dựng được: tìm hướng khác |
| Phải liệt kê từng combination | Backtracking (Combination Sum), không phải bảng |

| So với | Khi nào dùng cái kia | Vì sao knapsack |
| --- | --- | --- |
| Greedy | Fractional knapsack; hệ đồng xu "chuẩn" đã chứng minh được | Coin Change `[1, 3, 4]`, 6: greedy ra 3 đồng, tối ưu 2 |
| Backtracking | Cần liệt kê, hoặc target quá lớn mà n nhỏ | Chỉ cần đếm / tối ưu và target nhỏ: O(n·W) |
| DP một chiều theo index | Lựa chọn chỉ phụ thuộc vị trí (House Robber) | Ở đây state cần thêm "capacity còn lại" |

## Lỗi thường gặp {#pitfalls}

- **0/1 mà một số được dùng nhiều lần.** Nguyên nhân: quét tổng tăng dần. Triệu chứng: `[1, 5]` cũng thành "chia được". Sửa: quét giảm dần (Partition Equal Subset Sum).
- **Đếm ra permutation thay vì combination (hoặc ngược lại).** Nguyên nhân: đảo thứ tự hai vòng lặp. Sửa: món ở ngoài là combination, tổng ở ngoài là permutation (Coin Change II, Combination Sum IV).
- **Đáp án âm hay quá nhỏ.** Nguyên nhân: dùng `Integer.MAX_VALUE` làm vô cực rồi `+ 1` bị overflow. Sửa: `Integer.MAX_VALUE / 2` hoặc `amount + 1` (Coin Change).
- **Index âm hoặc đếm sai.** Nguyên nhân: không kiểm `sum + target` lẻ hay `|target| > sum`. Sửa: trả 0 ngay ở hai trường hợp đó (Target Sum).
- **Quên `dp[0]`.** Nguyên nhân: base case sai kiểu: đếm cần `dp[0] = 1`, ít món nhất cần `dp[0] = 0` và các ô khác vô cực (Coin Change II, Coin Change).
- **Dùng greedy.** Nguyên nhân: lấy đồng lớn nhất trước. Sửa: DP (Coin Change).
- **Hai capacity mà chỉ quét giảm một chiều.** Nguyên nhân: chiều còn lại quét tăng nên một string bị dùng hai lần (Ones and Zeroes).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao 0/1 knapsack một chiều phải quét capacity giảm dần?
- Để chạy nhanh hơn
- Để ô `dp[c - w]` lúc được đọc vẫn là giá trị trước khi xét món hiện tại, nên món chỉ được dùng một lần *
- Vì capacity lớn quan trọng hơn
why: Ô `c - w` nằm bên trái ô `c`. Quét từ phải sang trái thì nó chưa bị cập nhật bởi món hiện tại; quét từ trái sang phải thì nó có thể đã dùng món đó, thành unbounded.
q: Bảng Coin Change với đồng `[1, 3, 4]`, tổng 6: `dp[6]` bằng bao nhiêu và do đâu?
- 3, từ 4 + 1 + 1
- 2, từ 3 + 3 *
- 2, từ 4 + 2
- 1
why: Khi xét đồng 3, `dp[6] = min(6, dp[3] + 1) = 2` với `dp[3] = 1` vừa được cập nhật bằng chính đồng 3. Đồng 4 không cải thiện: `dp[2] + 1 = 3`.
q: Đếm số cách đổi tiền mà `{1, 2}` và `{2, 1}` là một cách. Vòng ngoài là gì?
- Tổng
- Đồng xu *
- Không quan trọng
why: Đồng xu ở ngoài thì mỗi cách được xây theo thứ tự đồng cố định, mỗi multiset đếm đúng một lần. Tổng ở ngoài thì đếm theo phần tử cuối, ra permutation.
q: Time và space của 0/1 knapsack một chiều với n món, capacity W?
- O(2ⁿ) và O(n)
- O(n·W) và O(W) *
- O(n log W) và O(1)
- O(n·W) và O(n·W)
why: n lượt, mỗi lượt quét W + 1 ô, mỗi ô O(1); chỉ giữ một hàng.
q: Target Sum: tổng các số là 5, target là 3. Cần đếm subset có tổng bao nhiêu?
- 3
- 4 *
- 1
- 8
why: P - N = 3 và P + N = 5 nên P = (5 + 3) / 2 = 4.
q: Target tới 10⁹, n = 30. Bảng `dp[0..W]` có dùng được không?
- Có, O(n·W) vẫn nhanh
- Không: O(n·W) là pseudo-polynomial, W = 10⁹ thì bảng quá lớn; n nhỏ thì nghĩ tới meet in the middle *
- Có, nếu dùng long
why: Thời gian và bộ nhớ tỉ lệ với giá trị W, không với số chữ số của nó.
```

# Thực hành {#practice}

## Bài mẫu: Partition Equal Subset Sum {#worked-example}

**Đề (tóm tắt).** Cho array số nguyên dương `nums`. Có chia được thành hai subset có tổng bằng nhau không?

**Phân tích.** Hai subset bằng nhau thì mỗi bên có tổng `sum / 2`. Vậy `sum` lẻ thì chắc chắn không được; ngược lại câu hỏi trở thành: **có subset nào tổng đúng bằng `sum / 2` không** (phần còn lại tự động có tổng `sum / 2`). Mỗi số dùng tối đa một lần, tổng nhỏ (đề cho `sum / 2` không quá vài nghìn).

**Chọn dạng.** `zero-one`, câu hỏi khả thi. Bốn bước:

1. **State:** `dp[s]` = có subset của các số đã xét với tổng đúng bằng `s`.
2. **Transition:** với số `x`, `dp[s] = dp[s] || dp[s - x]` (bỏ `x`, hoặc lấy `x`), quét `s` giảm dần.
3. **Base case:** `dp[0] = true` (subset rỗng).
4. **Đáp án:** `dp[sum / 2]`.

**Dry run** với `nums = [1, 5, 11, 5]`: `sum = 22`, target 11.

```text
tổng s:     0  1  2  3  4  5  6  7  8  9  10 11
ban đầu:    T  .  .  .  .  .  .  .  .  .  .  .
sau số 1:   T  T  .  .  .  .  .  .  .  .  .  .
sau số 5:   T  T  .  .  .  T  T  .  .  .  .  .
sau số 11:  T  T  .  .  .  T  T  .  .  .  .  T     {11}
sau số 5:   T  T  .  .  .  T  T  .  .  .  T  T     dp[10]: {5, 5}; dp[11] cũng là {1, 5, 5}
```

Đáp án `true`: `{11}` và `{1, 5, 5}`. Ở lượt số 5 thứ hai, `s = 10` đọc `dp[5]` của hàng trước (`T`, từ số 5 thứ nhất), nên `{5, 5}` dùng hai số 5 khác nhau, hợp lệ.

**Code.**

```java
public boolean canPartition(int[] nums) {
    int sum = 0;
    for (int x : nums) sum += x;
    if (sum % 2 != 0) return false;                      // odd total: no equal halves
    int target = sum / 2;
    boolean[] dp = new boolean[target + 1];              // dp[s] = some subset sums to s
    dp[0] = true;                                        // the empty subset
    for (int x : nums)
        for (int s = target; s >= x; s--)                // DOWNWARD: each number at most once
            dp[s] = dp[s] || dp[s - x];
    return dp[target];
}
```

**Độ phức tạp.** O(n · sum/2) time, O(sum/2) space.

**Edge case.**

- `sum` lẻ (`[1, 2, 3, 5]`, sum 11): trả `false` ngay.
- `[1, 2, 5]`: sum 8, target 4, không subset nào tổng 4: `false`.
- `[1, 5]`: sum 6, target 3: `false`. Nếu lỡ quét tăng dần, số 1 bị dùng ba lần và kết quả thành `true`: đúng lỗi kinh điển.
- Một phần tử: không chia được (một nhóm rỗng thì tổng 0, khác phần tử dương).

## Luyện template {#template-drill}

```parsons
title: 0/1 knapsack, subset sum (scan capacity downward)
---
boolean[] dp = new boolean[target + 1];
dp[0] = true;                                       // @key
for (int x : nums)
    for (int s = target; s >= x; s--)               // @key
        dp[s] = dp[s] || dp[s - x];                 // @key
return dp[target];
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 15 "Dynamic Programming", mục 15.3 Elements of dynamic programming (optimal substructure, cut-and-paste).
- CLRS (3rd ed.), Chapter 16 "Greedy Algorithms", mục 16.2 Elements of the greedy strategy: 0-1 knapsack so với fractional knapsack, và bài tập 16.2-2 (DP O(nW) cho 0-1 knapsack).
- Kleinberg, Tardos, _Algorithm Design_, Chapter 6 "Dynamic Programming", mục 6.4 Subset Sums and Knapsacks: Adding a Variable.
- cp-algorithms: [Knapsack problem](https://cp-algorithms.com/dynamic_programming/knapsack.html).
