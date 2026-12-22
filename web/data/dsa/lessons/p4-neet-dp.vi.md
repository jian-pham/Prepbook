# Lý thuyết {#theory}

## Bài toán {#problem}

**DP một chiều.** Input là một dãy `a[0..n-1]` (array, string) hoặc chỉ một số `n`. Câu hỏi thuộc một trong ba loại:

- **đếm**: có bao nhiêu cách (cách đi, cách giải mã, cách tách);
- **tối ưu**: giá trị lớn nhất hay nhỏ nhất (tổng tiền, chi phí);
- **khả thi**: có làm được không (true / false).

Ta định nghĩa một họ **subproblem** đánh số theo một index: `dp[i]` là đáp án của cùng câu hỏi trên **prefix** `a[0..i-1]` (hoặc "tới bậc `i`"), với `i = 0, 1, ..., n`. "Một chiều" nghĩa là state chỉ có một index, bảng là một array `dp[0..n]`. Đáp án của đề là `dp[n]`, đôi khi là `max` hay `min` của mọi `dp[i]`.

| Ký hiệu | Nghĩa |
| --- | --- |
| `n` | độ dài input, hoặc số được cho |
| `a[0..n-1]` | input; `a[0..i-1]` là prefix dài `i`, `a[0..-1]` là prefix rỗng |
| `dp[i]` | đáp án của subproblem `i` (state) |
| transition | công thức tính `dp[i]` từ các `dp[j]` với `j < i` |
| base case | các `dp[i]` biết ngay không cần công thức, thường là `dp[0]` |

**Ví dụ (Climbing Stairs).** Cầu thang `n = 5` bậc, mỗi lần bước 1 hoặc 2 bậc. Số cách đi từ bậc 0 lên bậc 5 là **8**: `dp = [1, 1, 2, 3, 5, 8]` với `dp[i]` là số cách lên tới bậc `i`.

## Ý tưởng {#idea}

**Brute force.** Gọi `ways(i)` là số cách lên tới bậc `i`. Bước cuối cùng lên bậc `i` hoặc là bước 1 bậc (từ `i - 1`), hoặc là bước 2 bậc (từ `i - 2`), nên `ways(i) = ways(i - 1) + ways(i - 2)` với `ways(0) = ways(1) = 1`. Viết thẳng thành recursion thì cây lời gọi của `ways(5)` là:

```text
ways(5)
├── ways(4)
│   ├── ways(3)
│   │   ├── ways(2)
│   │   │   ├── ways(1)
│   │   │   └── ways(0)
│   │   └── ways(1)
│   └── ways(2)            ← tính lại
│       ├── ways(1)
│       └── ways(0)
└── ways(3)                ← tính lại
    ├── ways(2)            ← tính lại
    │   ├── ways(1)
    │   └── ways(0)
    └── ways(1)
```

15 lời gọi cho `n = 5`. Số lời gọi tăng theo cấp số nhân, khoảng 1,6 lần mỗi khi `n` tăng 1: với `n = 45` là 3 672 623 805 lời gọi, hơn 30 giây ở tốc độ 10⁸ phép mỗi giây.

**Phần thừa: overlapping subproblems.** `ways(3)` được tính 2 lần, `ways(2)` 3 lần, `ways(1)` 5 lần; mỗi lần là cả một subtree chạy lại. Chỉ có `n + 1` subproblem khác nhau (`ways(0)` tới `ways(n)`), nhưng recursion gọi chúng theo cấp số nhân.

**Quan sát then chốt.** `ways(i)` chỉ phụ thuộc vào `i`, không phụ thuộc ai gọi nó hay đường đi tới nó. Vì vậy mỗi subproblem chỉ cần tính **một lần** rồi ghi lại:

- **memoization (top-down)**: giữ recursion, lần đầu tính xong `ways(i)` thì ghi vào `memo[i]`; lần sau trả `memo[i]` ngay. Với `n = 5` còn 9 lời gọi; với `n = 45` còn 89.
- **tabulation (bottom-up)**: bỏ recursion, điền bảng `dp[0], dp[1], ..., dp[n]` theo thứ tự tăng; tới ô `i` thì hai ô `i - 1`, `i - 2` đã có.

```text
bậc i:    0    1    2    3    4    5
dp[i]:    1    1    2    3    5    8

dp[0] = 1                           base case: đứng yên ở bậc 0, đúng một cách
dp[1] = 1                           base case: chỉ có "1"
dp[2] = dp[1] + dp[0] = 1 + 1 = 2   "1+1", "2"
dp[3] = dp[2] + dp[1] = 2 + 1 = 3   "1+1+1", "2+1", "1+2"
dp[4] = dp[3] + dp[2] = 3 + 2 = 5
dp[5] = dp[4] + dp[3] = 5 + 3 = 8   → đáp án
```

## Thuật toán {#algorithm}

Mọi bài DP một chiều đi qua bốn bước, viết ra giấy **trước** khi code:

1. **State.** Viết `dp[i]` thành một câu đầy đủ. Ví dụ: "`dp[i]` = số cách lên tới bậc `i`".
2. **Transition.** Hỏi "lựa chọn **cuối cùng** là gì?" rồi chia các lời giải theo lựa chọn đó. Ví dụ: bước cuối 1 bậc hay 2 bậc, nên `dp[i] = dp[i - 1] + dp[i - 2]`.
3. **Base case và thứ tự tính.** Các ô biết ngay (`dp[0] = dp[1] = 1`), và một thứ tự sao cho mọi ô mà `dp[i]` đọc đều đã được tính trước (ở đây `i` tăng dần).
4. **Đáp án.** Ô nào trả lời đề: `dp[n]`, hoặc max / min của mọi `dp[i]`.

Hai cách cài đặt cùng một công thức:

```java
// Top-down: recursion + memo. Call ways(n, new int[n + 1])
int ways(int i, int[] memo) {
    if (i <= 1) return 1;                                // base cases: ways(0) = ways(1) = 1
    if (memo[i] != 0) return memo[i];                    // computed before: reuse (every answer is >= 1)
    return memo[i] = ways(i - 1, memo) + ways(i - 2, memo);
}

// Bottom-up: fill the table from small to large
int climbStairs(int n) {
    int[] dp = new int[n + 1];                           // dp[i] = number of ways to reach step i
    dp[0] = 1;                                           // the empty walk
    if (n >= 1) dp[1] = 1;
    for (int i = 2; i <= n; i++)
        dp[i] = dp[i - 1] + dp[i - 2];                   // last step: 1 or 2 stairs
    return dp[n];
}
```

Khi `dp[i]` chỉ đọc vài ô ngay trước nó, thay array bằng vài biến (**rolling variables**), space O(1):

```java
int prev2 = 1, prev1 = 1;                                // dp[i-2], dp[i-1]
for (int i = 2; i <= n; i++) {
    int cur = prev1 + prev2;
    prev2 = prev1;
    prev1 = cur;
}
return prev1;                                            // dp[n] (n >= 1)
```

## Tính đúng đắn {#correctness}

Một lời giải DP đúng khi có đủ bốn thứ: **state** được định nghĩa chính xác, **công thức truy hồi** đúng với định nghĩa đó, **thứ tự tính** không đọc ô chưa có, và **base case** đúng. Phần quan trọng nhất là chứng minh công thức truy hồi; làm bằng quy nạp theo `i`.

### Bài đếm: chia theo lựa chọn cuối

Gọi `W(i)` là tập các cách lên tới bậc `i` (mỗi cách là một dãy bước 1 và 2 có tổng `i`). Chia `W(i)` theo **bước cuối**:

- `W₁(i)`: các cách kết thúc bằng bước 1. Bỏ bước cuối được một cách của `W(i - 1)`, và thêm bước 1 vào một cách bất kỳ của `W(i - 1)` được một phần tử của `W₁(i)`: đây là một song ánh, nên `|W₁(i)| = |W(i - 1)|`.
- `W₂(i)`: các cách kết thúc bằng bước 2; tương tự `|W₂(i)| = |W(i - 2)|`.

Mọi cách đều kết thúc bằng bước 1 hoặc 2 (không thiếu), và không cách nào kết thúc bằng cả hai (không trùng). Theo quy tắc cộng, `|W(i)| = |W(i - 1)| + |W(i - 2)|`. Base case: `W(0)` chỉ có dãy rỗng, `W(1)` chỉ có `"1"`. Quy nạp theo `i` cho `dp[i] = |W(i)|` với mọi `i`.

Ví dụ ở bậc 4: kết thúc bằng 1: `1+1+1+1`, `2+1+1`, `1+2+1` (đúng `dp[3] = 3` cách); kết thúc bằng 2: `1+1+2`, `2+2` (đúng `dp[2] = 2` cách). Tổng 5.

### Bài tối ưu: optimal substructure

Bài tối ưu cần thêm tính chất **optimal substructure**: lời giải tối ưu của bài lớn chứa lời giải tối ưu của bài con. Chứng minh chuẩn là **cut-and-paste** (CLRS mục 15.3). Ví dụ House Robber: `dp[i]` = tổng tiền lớn nhất khi chỉ xét `i` nhà đầu, không lấy hai nhà kề nhau.

Gọi `S` là một tập nhà tối ưu cho `i` nhà đầu.

- Nếu nhà `i` không thuộc `S`: `S` hợp lệ cho `i - 1` nhà đầu. Nếu có tập `S'` cho `i - 1` nhà mà tổng lớn hơn, thì `S'` cũng hợp lệ cho `i` nhà và tốt hơn `S`: mâu thuẫn. Vậy tổng của `S` là `dp[i - 1]`.
- Nếu nhà `i` thuộc `S`: nhà `i - 1` không thuộc `S`, nên `S` bỏ nhà `i` là tập hợp lệ cho `i - 2` nhà đầu; cùng lập luận cho thấy nó phải tối ưu ở đó. Tổng của `S` là `dp[i - 2] + a[i - 1]`.

Cả hai giá trị đều đạt được bằng một tập hợp lệ, nên `dp[i] = max(dp[i - 1], dp[i - 2] + a[i - 1])`, với `dp[0] = 0`, `dp[1] = a[0]`.

### Vì sao được nhớ kết quả

Memoization đúng khi đáp án của subproblem **chỉ phụ thuộc vào state**. Nếu đáp án còn phụ thuộc vào thứ không nằm trong state (đường đi đã qua, phần tử đã dùng), cùng một `dp[i]` có thể cần hai giá trị khác nhau, và bảng sai. CLRS mục 15.3 dùng bài **longest simple path** làm phản ví dụ: đường đi dài nhất từ `u` tới `v` không ghép được từ hai đường đi dài nhất con, vì hai đoạn có thể dùng chung đỉnh. Khi gặp tình huống này, phải đưa thông tin thiếu vào state (thêm một chiều), hoặc DP không áp dụng được.

## Độ phức tạp {#complexity}

**Quy tắc:** time = (số state) × (chi phí một transition); space = số state cần giữ cùng lúc.

| Cách | Time | Space | Ghi chú |
| --- | --- | --- | --- |
| Recursion thẳng | O(φⁿ), φ ≈ 1,618 | O(n) stack | n = 45: 3,7·10⁹ lời gọi |
| Top-down memo | O(n) | O(n) memo + O(n) stack | chỉ tính state cần; n cỡ 10⁵ có thể StackOverflowError |
| Bottom-up | O(n) | O(n) | không có recursion |
| Bottom-up + rolling variables | O(n) | O(1) | khi `dp[i]` chỉ đọc vài ô gần nhất |

Transition không phải lúc nào cũng O(1): Word Break đọc mọi `j < i`, nên có `n + 1` state × O(n) transition (chưa kể so substring); Minimum Cost For Tickets đọc ba ô, O(1) mỗi state.

| So sánh | Top-down memo | Bottom-up table |
| --- | --- | --- |
| Cách nghĩ | Viết thẳng từ recursion | Phải chọn thứ tự tính |
| State được tính | Chỉ các state thật sự cần | Mọi state trong bảng |
| Rủi ro | Stack overflow khi recursion sâu | Đọc nhầm ô chưa tính nếu sai thứ tự |
| Giảm space | Khó | Dễ (rolling variables) |

## Các dạng {#variants}

### Đếm số cách {#counting}

**Dấu hiệu:** "how many ways", "number of ways to decode / climb / tile", đáp án lớn thì "modulo 10⁹ + 7". **Transition:** **cộng** số cách của mọi lựa chọn cuối hợp lệ. **Base case:** `dp[0] = 1` (input rỗng có đúng một cách: không làm gì).

- Climbing Stairs: template ở trên.
- Decode Ways: ký tự cuối đứng riêng (khác `'0'`), hoặc ghép với ký tự trước thành số từ 10 tới 26. Giải trọn ở Bài mẫu.
- Red John is Back: tường `4 × n` lát bằng gạch `1 × 4` dựng đứng hoặc bốn viên nằm ngang chồng lên nhau. Cột cuối là một viên dựng đứng (từ `n - 1`) hoặc một khối bốn viên nằm (từ `n - 4`): `dp[i] = dp[i - 1] + dp[i - 4]`, `dp[0..3] = 1`. Với `n = 7`: `dp[7] = 5`, có 3 số nguyên tố `≤ 5`.
- Construct the Array: đếm array dài `n`, giá trị trong `[1, k]`, hai phần tử kề nhau khác nhau, bắt đầu bằng 1 và kết thúc bằng `x`. Một index không đủ: cần **hai state** mỗi độ dài, `one[i]` (kết thúc bằng 1) và `fix[i]` (kết thúc bằng một giá trị cố định `v ≠ 1`): `one[i] = (k - 1)·fix[i - 1]`, `fix[i] = one[i - 1] + (k - 2)·fix[i - 1]`. `n = 4`, `k = 3`, `x = 2` cho 3.

### Lấy hay bỏ {#take-or-skip}

**Dấu hiệu:** chọn một subset các phần tử để tổng lớn nhất, với ràng buộc **cục bộ** giữa các phần tử kề nhau ("no two adjacent"). **Transition:** `max` của hai lựa chọn với phần tử cuối: bỏ nó (`dp[i - 1]`) hoặc lấy nó (`dp[i - 2] + a[i - 1]`).

House Robber, `a = [4, 5, 4, 1]`:

```text
nhà:   1   2   3   4
tiền:  4   5   4   1

dp[0] = 0                                      chưa xét nhà nào
dp[1] = 4                                      chỉ có nhà 1: lấy
dp[2] = max(dp[1], dp[0] + 5) = max(4, 5) = 5  lấy nhà 2
dp[3] = max(dp[2], dp[1] + 4) = max(5, 8) = 8  lấy nhà 3
dp[4] = max(dp[3], dp[2] + 1) = max(8, 6) = 8  bỏ nhà 4
```

Đáp án 8 (nhà 1 và 3). Greedy "lấy nhà giàu nhất còn lấy được" chọn nhà 2 (5), rồi chỉ còn nhà 4 (1): tổng 6, sai. Phải thử cả hai lựa chọn ở mỗi nhà.

```viz
scene: dp-1d
input: 4 5 4 1
predict: true
```

- Max Array Sum: cùng công thức, giá trị có thể âm; vì `dp[i - 1]` đã cho phép bỏ, phần tử âm không bao giờ được lấy. `[3, 7, 4, 6, 5]` cho 13.
- House Robber II: nhà đầu và nhà cuối kề nhau. Một lời giải không thể lấy cả hai, nên chạy công thức hai lần, trên `a[0..n-2]` và `a[1..n-1]`, lấy max. `[2, 3, 2]` cho 3.

### Chi phí nhỏ nhất qua các bước {#min-cost}

**Dấu hiệu:** "minimum cost to reach the top / to cover every day / to make them equal", mỗi bước nhảy một số cố định ô. **Transition:** `min` qua các bước có thể có, cộng chi phí của bước đó. Ô không đạt được để là vô cực.

Min Cost Climbing Stairs: đứng ở bậc `j` thì trả `cost[j]` để bước 1 hoặc 2 bậc; được bắt đầu ở bậc 0 hoặc 1; đích là bậc `n`, nằm ngoài array. `dp[i]` = chi phí nhỏ nhất để đứng ở bậc `i`:

```text
dp[0] = dp[1] = 0
dp[i] = min(dp[i - 1] + cost[i - 1], dp[i - 2] + cost[i - 2])

cost = [10, 15, 20]:  dp = [0, 0, 10, 15]   đáp án dp[3] = 15
```

- Minimum Cost For Tickets: state là ngày `d` từ 1 tới ngày đi cuối. Ngày không đi thì `dp[d] = dp[d - 1]`; ngày đi thì `min(dp[d-1] + vé 1 ngày, dp[max(0, d-7)] + vé 7 ngày, dp[max(0, d-30)] + vé 30 ngày)`. `days = [1, 4, 6, 7, 8, 20]`, `costs = [2, 7, 15]` cho 11.
- Equal: cộng 1, 2 hay 5 cho mọi người trừ một người tương đương với trừ 1, 2 hay 5 của đúng một người. Với mỗi mức đích `m - b` (`m` là min, `b` từ 0 tới 4), số thao tác là tổng `ops[x - (m - b)]`, trong đó `ops[d]` = số bước ít nhất (bước 1, 2, 5) có tổng `d`: một bài min-cost một chiều. `[2, 2, 3, 7]` cho 2.

### Tách prefix thành các khúc {#prefix-split}

**Dấu hiệu:** tách string hoặc array thành các **khúc liền nhau**, mỗi khúc phải là một từ trong từ điển, hoặc dài không quá `k`. **Transition:** khúc **cuối** là `a[j..i-1]` với mọi `j < i` hợp lệ; `dp[i]` đọc mọi `dp[j]` phía trước, nên transition O(n) thay vì O(1).

Word Break, `s = "leetcode"`, từ điển `{leet, code}`. `dp[i]` = prefix dài `i` tách được:

```text
i:     0  1  2  3  4  5  6  7  8
dp[i]: T  .  .  .  T  .  .  .  T

dp[4] = T: dp[0] = T và s[0..3] = "leet" có trong từ điển
dp[8] = T: dp[4] = T và s[4..7] = "code" có trong từ điển
```

```java
boolean[] dp = new boolean[n + 1];
dp[0] = true;                                            // the empty prefix splits trivially
for (int i = 1; i <= n; i++)
    for (int j = 0; j < i && !dp[i]; j++)
        dp[i] = dp[j] && dict.contains(s.substring(j, i));   // last word is s[j..i-1]
```

- Extra Characters in a String: tối ưu thay vì khả thi. `dp[i] = min(dp[i - 1] + 1, min dp[j] với s[j..i-1] trong từ điển)`: ký tự cuối bị thừa, hoặc là cuối một từ. `"leetscode"`, `{leet, code, leetcode}` cho 1.
- Partition Array for Maximum Sum: khúc cuối dài `len` từ 1 tới `k`, đóng góp `len × max` của khúc: `dp[i] = max dp[i - len] + len·max(a[i-len..i-1])`. `[1, 15, 7, 9, 2, 5, 10]`, `k = 3` cho 84.

### Hai lượt: trái sang phải và phải sang trái {#two-pass}

**Dấu hiệu:** ràng buộc hay giá trị ở index `i` phụ thuộc **cả hai phía**: "more than both neighbours", "mountain", "three non-overlapping parts". **Cách làm:** tính `left[i]` chỉ dùng phía trái (một lượt tăng `i`), `right[i]` chỉ dùng phía phải (một lượt giảm `i`), rồi ghép tại mỗi `i`.

Candies: mỗi em ít nhất 1 kẹo, em có điểm cao hơn em **kề bên** phải được nhiều kẹo hơn. `left[i]` thoả ràng buộc với em bên trái, `right[i]` với em bên phải; mỗi em nhận `max(left[i], right[i])`:

```text
điểm:    1  3  4  5  2
left:    1  2  3  4  1
right:   1  1  1  2  1
max:     1  2  3  4  1     tổng 11
```

`max` thoả cả hai phía, và không em nào nhận ít hơn được: `left[i]` và `right[i]` đều là cận dưới bắt buộc (chứng minh bằng quy nạp trên mỗi lượt).

- Longest Mountain in Array: `up[i]` = số bước tăng liên tiếp kết thúc tại `i`, `down[i]` = số bước giảm liên tiếp bắt đầu tại `i`; đỉnh hợp lệ khi cả hai `> 0`, độ dài `up[i] + down[i] + 1`. `[2, 1, 4, 7, 3, 2, 5]` cho 5.
- Maximum Sum of 3 Non-Overlapping Subarrays: `w[i]` là tổng window dài `k` bắt đầu tại `i`; `left[i]` = index window tốt nhất trong `[0, i]`, `right[i]` = tốt nhất trong `[i, m-1]`; duyệt window giữa `j`, ghép `left[j - k]`, `j`, `right[j + k]`. `[1, 2, 1, 2, 6, 7, 5, 1]`, `k = 2` cho `[0, 3, 5]`.

### Nhiều state mỗi index {#multi-state}

**Dấu hiệu:** lựa chọn ở index `i` phụ thuộc vào **lựa chọn** ở `i - 1`, không chỉ vào giá trị tốt nhất tới `i - 1`. **Cách làm:** `dp[i][c]` với `c` là lựa chọn tại `i` (vài giá trị). Dạng này được học kỹ ở mục DP state machine; ở đây chỉ là bài làm quen.

Sherlock and Cost: chọn `A[i]` trong `[1, B[i]]` để tổng `|A[i] - A[i-1]|` lớn nhất. Lời giải tối ưu chỉ cần `A[i] ∈ {1, B[i]}`, nên có hai state: `lo` (chọn 1) và `hi` (chọn `B[i]`):

```java
int nLo = Math.max(lo, hi + Math.abs(1 - b[i - 1]));                       // A[i] = 1
int nHi = Math.max(lo + Math.abs(b[i] - 1), hi + Math.abs(b[i] - b[i - 1]));   // A[i] = B[i]
```

`B = [10, 1, 10, 1, 10]` cho 36.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| "how many ways", "number of ways", "modulo 10⁹ + 7" | Đếm: cộng các lựa chọn cuối (`counting`) |
| Chọn subset, "no two adjacent", tổng lớn nhất | Lấy hay bỏ (`take-or-skip`) |
| "minimum cost to reach", bước nhảy cố định | min qua các bước (`min-cost`) |
| Tách thành các khúc là từ trong từ điển, hay dài không quá k | `dp[i]` đọc mọi `j < i` (`prefix-split`) |
| Ràng buộc với cả hàng xóm trái lẫn phải | Hai lượt trái, phải (`two-pass`) |
| Lựa chọn ở i phụ thuộc lựa chọn ở i - 1 | Thêm một chiều state (`multi-state`) |
| n từ 10³ tới 10⁵, brute force là 2ⁿ | DP O(n) hay O(n·k) |
| Đề bắt **liệt kê** mọi lời giải | Backtracking, không phải DP |

| So với | Khi nào dùng cái kia | Vì sao DP |
| --- | --- | --- |
| Greedy | Có chứng minh lựa chọn tốt nhất cục bộ là an toàn (exchange argument) | Khi lựa chọn cục bộ có thể sai (House Robber: nhà giàu nhất trước cho 6 thay vì 8), DP thử mọi lựa chọn cuối |
| Backtracking | Phải liệt kê từng lời giải, hoặc state quá lớn để ghi bảng | Chỉ cần đếm hay tối ưu, và subproblem lặp lại |
| Divide and conquer | Các subproblem **không** chồng nhau (merge sort) | Subproblem chồng nhau thì ghi bảng để khỏi tính lại |

## Lỗi thường gặp {#pitfalls}

- **Transition sai vì state mơ hồ.** Nguyên nhân: "`dp[i]` = tốt nhất tới `i`" mà không nói có lấy phần tử `i` hay không. Sửa: viết state thành một câu đầy đủ trước khi viết công thức (House Robber).
- **Đếm thừa với số 0.** Nguyên nhân: cho `'0'` đứng riêng, hoặc chỉ kiểm `≤ 26` nên `"06"` thành hợp lệ. Sửa: một chữ số phải khác `'0'`, hai chữ số phải trong `[10, 26]` (Decode Ways).
- **Lời giải lấy cả nhà đầu và nhà cuối.** Nguyên nhân: quên hai nhà đó kề nhau. Sửa: chạy trên `[0, n-2]` và `[1, n-1]`, xử lý riêng `n = 1` (House Robber II).
- **Thiếu một bước.** Nguyên nhân: trả `dp[n - 1]` trong khi đích là bậc `n`, nằm ngoài array `cost` (Min Cost Climbing Stairs).
- **Memo không phân biệt "chưa tính" với "đáp án là 0 / false".** Nguyên nhân: memo `int[]` mặc định 0. Sửa: `Boolean[]` (null = chưa tính) hoặc fill -1 (Word Break).
- **StackOverflowError với n lớn.** Nguyên nhân: top-down sâu `n` tầng. Sửa: chuyển sang bottom-up (Climbing Stairs với n lớn, các bài HackerRank n tới 10⁵).
- **Ràng buộc chỉ đúng một phía.** Nguyên nhân: chỉ chạy lượt trái sang phải. Sửa: thêm lượt phải sang trái và lấy max (Candies).

## Tự kiểm tra {#self-check}

```quiz
q: Trong cây lời gọi của `ways(5)`, `ways(3)` bị tính mấy lần nếu không có memo?
- 1
- 2 *
- 3
- 5
why: `ways(5)` gọi `ways(3)` trực tiếp, và `ways(4)` gọi `ways(3)` thêm một lần nữa. `ways(2)` bị tính 3 lần, `ways(1)` 5 lần.
q: Vì sao được ghi `ways(3)` vào bảng rồi dùng lại?
- Vì `ways(3)` nhỏ
- Vì đáp án của nó chỉ phụ thuộc state `i = 3`, không phụ thuộc ai gọi nó *
- Vì recursion luôn gọi nó trước
why: Memoization đúng khi đáp án của subproblem chỉ phụ thuộc state. Nếu còn phụ thuộc thứ khác (đường đi đã qua), bảng có thể trả sai.
q: Vì sao `dp[i] = dp[i-1] + dp[i-2]` không đếm thiếu và không đếm trùng?
- Vì dãy Fibonacci tăng
- Vì mọi cách đều có đúng một bước cuối, là 1 hoặc 2; chia theo bước cuối là một phân hoạch *
- Vì `dp[0] = 1`
why: Hai nhóm "kết thúc bằng 1" và "kết thúc bằng 2" rời nhau và phủ hết; mỗi nhóm song ánh với W(i-1) hoặc W(i-2).
q: House Robber `[4, 5, 4, 1]`: `dp[3]` bằng bao nhiêu?
- 5
- 8 *
- 9
- 4
why: `dp[3] = max(dp[2], dp[1] + a[2]) = max(5, 4 + 4) = 8`: lấy nhà 3 cùng nhà 1.
q: Word Break có `n + 1` state, mỗi `dp[i]` đọc mọi `j < i`. Time (bỏ qua chi phí so substring)?
- O(n)
- O(n²) *
- O(2ⁿ)
- O(n log n)
why: Số state × chi phí một transition = (n + 1) × O(n).
q: "Mỗi em có điểm cao hơn em kề bên phải được nhiều kẹo hơn, tìm tổng kẹo ít nhất." Dạng nào?
- Lấy hay bỏ
- Hai lượt trái sang phải và phải sang trái, lấy max tại mỗi index *
- Tách prefix
why: Ràng buộc nhìn cả hai hàng xóm; mỗi lượt xử lý đúng một phía, max của hai cận dưới thoả cả hai.
```

# Thực hành {#practice}

## Bài mẫu: Decode Ways {#worked-example}

**Đề (tóm tắt).** Chữ cái được mã hoá `A → "1"`, `B → "2"`, ..., `Z → "26"`. Cho một string chỉ gồm chữ số, đếm số cách giải mã nó thành chữ cái. Không có cách nào thì trả 0.

**Phân tích.** Đề hỏi **số cách**, không bắt liệt kê: đếm. Mỗi lần giải mã cắt string thành các khúc dài 1 hoặc 2, giống bước 1 hoặc 2 bậc của Climbing Stairs, nhưng có điều kiện hợp lệ cho từng khúc.

**Chọn dạng.** `counting`. Bốn bước:

1. **State:** `dp[i]` = số cách giải mã prefix `s[0..i-1]` (dài `i`).
2. **Transition** theo khúc cuối: dài 1 là `s[i-1]`, hợp lệ khi khác `'0'`, cộng `dp[i - 1]`; dài 2 là `s[i-2..i-1]`, hợp lệ khi nằm trong `[10, 26]`, cộng `dp[i - 2]`.
3. **Base case:** `dp[0] = 1` (prefix rỗng, một cách). Thứ tự: `i` tăng dần.
4. **Đáp án:** `dp[n]`.

**Dry run** với `s = "11106"` (đáp án 2: `1 1 10 6` và `11 10 6`):

```text
i  ký tự  một chữ số       hai chữ số          dp[i]
0                                              1      base case
1  '1'    '1' ≠ 0: +dp[0]  (chưa có)           1
2  '1'    '1': +dp[1] = 1  "11" ∈ [10,26]: +1  2
3  '1'    '1': +dp[2] = 2  "11": +dp[1] = 1    3
4  '0'    '0': không       "10": +dp[2] = 2    2
5  '6'    '6': +dp[4] = 2  "06" < 10: không    2      → đáp án
```

Ô `dp[4]`: số 0 không đứng riêng được, nên nó buộc phải đi cùng số 1 trước nó thành "10"; mọi cách của `dp[4]` đến từ `dp[2]`. Với `"226"`: `dp = [1, 1, 2, 3]`, ba cách `2 2 6`, `22 6`, `2 26`.

**Code.**

```java
public int numDecodings(String s) {
    int n = s.length();
    int[] dp = new int[n + 1];                           // dp[i] = ways to decode s[0..i-1]
    dp[0] = 1;                                           // the empty prefix: one way
    for (int i = 1; i <= n; i++) {
        int one = s.charAt(i - 1) - '0';
        if (one != 0) dp[i] += dp[i - 1];                // last letter uses one digit
        if (i >= 2) {
            int two = (s.charAt(i - 2) - '0') * 10 + one;
            if (two >= 10 && two <= 26) dp[i] += dp[i - 2];   // last letter uses two digits
        }
    }
    return dp[n];
}
```

**Độ phức tạp.** `n + 1` state, mỗi transition O(1): O(n) time, O(n) space; giữ hai biến `prev1`, `prev2` thì O(1) space.

**Edge case.**

- `"06"`: `dp = [1, 0, 0]`, đáp án 0 (số 0 đứng đầu không giải mã được).
- `"10"`: `dp = [1, 1, 1]`; `"2101"`: `dp = [1, 1, 2, 1, 1]`.
- Hai số 0 liền nhau (`"100"`): ô thứ hai thành 0 và mọi ô sau cũng 0.
- Một ký tự `'0'`: đáp án 0.

## Luyện template {#template-drill}

```parsons
title: Bottom-up 1-D DP (Decode Ways)
---
int[] dp = new int[n + 1];
dp[0] = 1;                                                   // @key
for (int i = 1; i <= n; i++) {
    int one = s.charAt(i - 1) - '0';
    if (one != 0) dp[i] += dp[i - 1];                        // @key
    if (i >= 2) {
        int two = (s.charAt(i - 2) - '0') * 10 + one;
        if (two >= 10 && two <= 26) dp[i] += dp[i - 2];      // @key
    }
}
return dp[n];
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 15 "Dynamic Programming": 15.1 Rod cutting (top-down memo và bottom-up trên một bài một chiều), 15.3 Elements of dynamic programming (optimal substructure, overlapping subproblems, cut-and-paste, phản ví dụ longest simple path).
- Kleinberg, Tardos, _Algorithm Design_, Chapter 6 "Dynamic Programming": 6.1 Weighted Interval Scheduling, 6.2 Principles of Dynamic Programming: Memoization or Iteration over Subproblems.
- cp-algorithms: [Introduction to Dynamic Programming](https://cp-algorithms.com/dynamic_programming/intro-to-dp.html).
- [Tech Interview Handbook: Dynamic programming](https://www.techinterviewhandbook.org/algorithms/dynamic-programming/), [freeCodeCamp: Dynamic Programming - Learn to Solve Algorithmic Problems](https://www.youtube.com/watch?v=oBt53YbR9Kk).
