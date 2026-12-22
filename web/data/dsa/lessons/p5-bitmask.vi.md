# Lý thuyết {#theory}

## Bài toán {#problem}

**Bitmask DP** là DP mà state chứa một **set** các phần tử, mã hoá thành một số nguyên gọi là **mask**: bit `i` bằng 1 khi phần tử `i` thuộc set. Dùng khi lời giải phụ thuộc vào **những phần tử nào** đã dùng, không chỉ **bao nhiêu** phần tử, và `n` đủ nhỏ để duyệt mọi subset.

**Ký hiệu dùng suốt bài.**

- `n`: số phần tử, đánh số `0..n-1`; thường `n ≤ 20`.
- `mask`: số nguyên trong `[0, 2ⁿ)`; `i ∈ mask` khi `(mask >> i & 1) == 1`. Đọc mask ở dạng binary **từ phải sang trái**: `1011` là set `{0, 1, 3}`.
- `full = 2ⁿ - 1`: set gồm mọi phần tử. `mask ^ (1 << i)`: bỏ `i` (khi `i ∈ mask`); `mask | (1 << i)`: thêm `i`.
- `|mask|`: số bit 1 (`Integer.bitCount(mask)`).
- `d[i][j]`: chi phí đi từ `i` tới `j`.

**Bài đại diện (Traveling Salesman Problem, TSP).** Input: `n` thành phố và ma trận `d`. Output: độ dài nhỏ nhất của một hành trình xuất phát từ thành phố 0, đi qua mỗi thành phố khác **đúng một lần**, rồi quay về 0.

Ví dụ: `n = 4`,

```text
d    0    1    2    3
0    0    10   15   20
1    10   0    35   25
2    15   35   0    30
3    20   25   30   0
```

Đáp án 80, đạt bởi `0 → 2 → 3 → 1 → 0` (`15 + 30 + 25 + 10`) hoặc chiều ngược lại.

## Ý tưởng {#idea}

**Brute force.** Thử mọi thứ tự thăm `n - 1` thành phố còn lại: `(n - 1)!` thứ tự, mỗi thứ tự O(n). Với `n = 16` là `15! ≈ 1,3·10¹²` thứ tự, trong khi máy chạy khoảng 10⁸ phép tính mỗi giây.

**Phần bị thừa.** Hai hành trình cùng tới tình huống "đã thăm `{0, 1, 2, 3}`, đang đứng ở 2":

- `0 → 1 → 3 → 2`: `10 + 25 + 30 = 65`
- `0 → 3 → 1 → 2`: `20 + 25 + 35 = 80`

Phần còn lại của hành trình (ở đây chỉ còn bước về 0, thêm 15) chỉ phụ thuộc **set đã thăm** và **chỗ đang đứng**, không phụ thuộc thứ tự đã đi. Brute force vẫn đi tiếp cả hai, dù hành trình dài 80 không bao giờ thắng được hành trình dài 65.

**Quan sát then chốt.** Gộp mọi thứ tự có cùng `(set đã thăm, thành phố cuối)` thành **một state** và chỉ giữ giá trị tốt nhất. Số state là `2ⁿ · n` thay vì `n!` thứ tự. Set đã thăm là một subset của `n` phần tử, nên ghi được bằng một mask. Scene dưới liệt kê 8 subset của `{1, 2, 3}`: mỗi subset ứng với đúng một mask 3 bit, ví dụ `[1, 3]` (lấy phần tử thứ nhất và thứ ba) là `101`.

```viz
scene: recursion-subsets
input: 1, 2, 3
predict: false
```

## Thuật toán {#algorithm}

State: `dp[mask][last]` = độ dài nhỏ nhất của một đường đi xuất phát từ 0, thăm **đúng** các thành phố trong `mask` (mỗi thành phố một lần), kết thúc ở `last ∈ mask`.

1. Khởi tạo mọi ô bằng `INF`; `dp[{0}][0] = dp[1][0] = 0`.
2. Duyệt `mask` tăng dần, chỉ các mask chứa 0. Với mỗi `last ∈ mask`, `last ≠ 0`: đặt `prev = mask ^ (1 << last)` và lấy `dp[mask][last] = min` của `dp[prev][p] + d[p][last]` trên mọi `p ∈ prev`.
3. Đáp án: `min` của `dp[full][last] + d[last][0]` trên mọi `last ≠ 0`.

```java
int tsp(int[][] d) {                               // start at 0, visit all, return to 0
    int n = d.length, full = (1 << n) - 1;
    final int INF = Integer.MAX_VALUE / 2;         // INF + d still fits in int
    int[][] dp = new int[1 << n][n];
    for (int[] row : dp) Arrays.fill(row, INF);
    dp[1][0] = 0;                                  // set {0}, standing at 0
    for (int mask = 1; mask <= full; mask++) {
        if ((mask & 1) == 0) continue;             // every path contains city 0
        for (int last = 1; last < n; last++) {
            if ((mask >> last & 1) == 0) continue; // last must be in mask
            int prev = mask ^ (1 << last);         // the same path without its last city
            for (int p = 0; p < n; p++)
                if ((prev >> p & 1) == 1 && dp[prev][p] < INF)
                    dp[mask][last] = Math.min(dp[mask][last], dp[prev][p] + d[p][last]);
        }
    }
    int best = INF;
    for (int last = 1; last < n; last++) best = Math.min(best, dp[full][last] + d[last][0]);
    return best;
}
```

Thuật toán này mang tên Held–Karp (Bellman, Held và Karp độc lập công bố năm 1962). Bảng `dp` của ví dụ, theo số thành phố đã thăm:

```text
mask  last  từ p: dp[mask bỏ last][p] + d[p][last]
0001  0     xuất phát                            → 0
0011  1     từ 0: 0 + 10                         → 10
0101  2     từ 0: 0 + 15                         → 15
1001  3     từ 0: 0 + 20                         → 20
0111  1     từ 2: 15 + 35                        → 50
0111  2     từ 1: 10 + 35                        → 45
1011  1     từ 3: 20 + 25                        → 45
1011  3     từ 1: 10 + 25                        → 35
1101  2     từ 3: 20 + 30                        → 50
1101  3     từ 2: 15 + 30                        → 45
1111  1     từ 2: 50 + 35 = 85; từ 3: 45 + 25 = 70 → 70
1111  2     từ 1: 45 + 35 = 80; từ 3: 35 + 30 = 65 → 65
1111  3     từ 1: 50 + 25 = 75; từ 2: 45 + 30 = 75 → 75

về 0: từ 1: 70 + 10 = 80; từ 2: 65 + 15 = 80; từ 3: 75 + 20 = 95 → 80
```

## Tính đúng đắn {#correctness}

**State.** `dp[mask][last]` như định nghĩa ở trên; `INF` nghĩa là không có đường đi nào như vậy.

**Công thức truy hồi.** Với `|mask| ≥ 2` và `last ∈ mask`, `last ≠ 0`:

```text
dp[mask][last] = min over p ∈ mask \ {last} of  dp[mask \ {last}][p] + d[p][last]
```

**Chứng minh (optimal substructure).** Xét một đường đi tối ưu `P` cho state `(mask, last)`, và gọi `p` là thành phố ngay trước `last` trên `P`. Bỏ cạnh cuối, phần đầu `P'` là một đường đi từ 0 thăm đúng `mask \ {last}` và kết thúc ở `p`. Nếu tồn tại đường `Q` cho cùng state `(mask \ {last}, p)` mà ngắn hơn `P'`, thì `Q` nối thêm cạnh `p → last` vẫn thăm đúng `mask` mỗi thành phố một lần (vì `last ∉ mask \ {last}`) và ngắn hơn `P`: mâu thuẫn. Vậy `len(P) = dp[mask \ {last}][p] + d[p][last]`, và lấy `min` trên mọi `p` không bỏ sót `P`. Ngược lại, mỗi giá trị trong `min` là độ dài của một đường hợp lệ, nên `dp` không nhỏ hơn đáp án thật.

**Thứ tự tính.** `prev = mask ^ (1 << last)` có ít hơn một bit nên `prev < mask` về giá trị số. Duyệt `mask` tăng dần thì mọi ô cần đọc đã được điền.

**Base case.** `dp[1][0] = 0`: đường chỉ gồm thành phố 0. Mask không chứa 0 bị bỏ qua vì không đường nào hợp lệ tạo ra nó.

**Kết thúc.** Hành trình đầy đủ là một đường thăm `full` kết thúc ở `last` cộng cạnh `last → 0`; lấy `min` trên mọi `last` là đáp án. Lời giải đúng cho mọi `d` không âm hay âm, vì không dùng tính chất nào của `d` ngoài phép cộng.

## Độ phức tạp {#complexity}

**Time.** Có `2ⁿ · n` ô; mỗi ô xét `n` giá trị `p`: **O(2ⁿ · n²)**. Với `n = 16`: `2¹⁶ · 16² = 16777216` phép, so với `15! = 1307674368000` của brute force.

**Space.** **O(2ⁿ · n)**: `int[1 << 20][20]` đã là `83886080` byte (khoảng 80 MB). Nếu chỉ cần `dp[mask]` (phần Các dạng), space còn O(2ⁿ).

| Cách giải TSP, `n` thành phố | Time          | Space     |
| ---------------------------- | ------------- | --------- |
| Brute force mọi thứ tự       | O(n! · n)     | O(n)      |
| Backtracking cắt nhánh       | O(n!) tệ nhất | O(n)      |
| Held–Karp `dp[mask][last]`   | O(2ⁿ · n²)    | O(2ⁿ · n) |

TSP là NP-hard (CLRS chương 34), nên không có thuật toán đa thức đã biết; mũ `2ⁿ` là giá phải trả, và vì vậy dấu hiệu của bitmask DP là **`n ≤ 20`** (thường `≤ 16`).

## Các dạng {#variants}

Bốn dạng dưới đây đều có state chứa một mask. Chúng khác nhau ở **phần còn lại của state** (thêm `last`, không thêm gì, hay thêm vị trí trên graph) và **cách đi giữa các state** (DP theo mask tăng dần, memo đệ quy, hay BFS).

### Thứ tự qua mọi phần tử: dp[mask][last] {#hamiltonian}

**Dấu hiệu.** Sắp **mọi** phần tử thành một dãy (permutation, đường đi qua mỗi node đúng một lần) sao cho chi phí giữa hai phần tử **kề nhau** nhỏ nhất, hoặc đếm số dãy thoả một điều kiện trên mỗi cặp kề nhau; `n ≤ 20`.

**Khác template.** Đây chính là template gốc. Hai thay đổi hay gặp: xuất phát ở đâu cũng được thì base case là `dp[1 << i][i]` cho mọi `i`; không quay về thì đáp án là `min` (hoặc tổng, khi đếm) của `dp[full][last]` trên mọi `last`. Đếm thì thay `min` bằng cộng modulo:

```java
for (int i = 0; i < n; i++) dp[1 << i][i] = 1;          // any start
...
if ((prev >> p & 1) == 1 && ok(p, last)) dp[mask][last] = (dp[mask][last] + dp[prev][p]) % MOD;
```

**Ví dụ.** Đếm permutation của `[1, 4, 2, 3]` mà mỗi cặp kề nhau có một số chia hết số kia: 4 dãy (`4 2 1 3`, `2 4 1 3`, `3 1 4 2`, `3 1 2 4`); giải chi tiết ở Bài mẫu. Find the Shortest Superstring dùng `d[i][j]` = số ký tự phải thêm khi đặt từ `j` sau từ `i`, cộng một array `parent[mask][last]` để dựng lại string.

### Chỉ cần set đã chọn: dp[mask] {#subset-state}

**Dấu hiệu.** Chia `n ≤ 16` phần tử vào các nhóm (k nhóm cùng tổng, 4 cạnh hình vuông, k người cho công bằng), và phần còn lại của bài chỉ phụ thuộc **set đã dùng**, không phụ thuộc phần tử nào đặt cuối.

**Khác template.** Bỏ chiều `last`: `dp[mask]` một chiều, space O(2ⁿ). Khi xếp lần lượt vào từng nhóm, giá trị "nhóm đang làm dở đã đầy bao nhiêu" suy ra được từ mask (tổng các phần tử trong mask, modulo `target`), nên không cần đưa vào state:

```java
int[] fill = new int[1 << n];                   // sum of mask modulo target, -1 = unreachable
Arrays.fill(fill, -1);
fill[0] = 0;
for (int mask = 0; mask < 1 << n; mask++) {
    if (fill[mask] == -1) continue;
    for (int i = 0; i < n; i++) {
        int next = mask | 1 << i;
        if (next == mask || fill[next] != -1 || fill[mask] + nums[i] > target) continue;
        fill[next] = (fill[mask] + nums[i]) % target;   // a full bucket wraps to 0
    }
}
return fill[(1 << n) - 1] == 0;
```

Khi mỗi bước giao **cả một nhóm** cho một người, duyệt mọi submask: `for (int s = mask; s > 0; s = (s - 1) & mask)`. Tổng số cặp `(mask, submask)` là `3ⁿ` (mỗi phần tử: ngoài mask, trong mask nhưng ngoài `s`, hoặc trong `s`), nên `n ≤ 16` vẫn chạy được (`3¹⁶ = 43046721`).

**Ví dụ.** `nums = [2, 1, 4, 5, 6]`, `k = 3`, `target = 6`: `fill[01011]` (lấy 2, 1, 5) `= 8 mod 6 = 2`; `fill[11111] = 0` nên chia được (`{6}`, `{1, 5}`, `{2, 4}`). Submask của `1011` theo thứ tự vòng lặp: `1011, 1010, 1001, 1000, 0011, 0010, 0001`. Chia túi bánh `[5, 3, 4, 2]` cho 2 người, tối thiểu phần lớn nhất: 7.

### Trò chơi: memo theo mask {#game}

**Dấu hiệu.** Hai người lần lượt lấy phần tử **chưa ai dùng** từ một tập nhỏ (`≤ 20`), hỏi người đi trước có chắc thắng không.

**Khác template.** Memo đệ quy thay cho vòng lặp mask tăng dần. `memo[used]` = người đi lượt này có thắng không. Lượt hiện tại thắng nếu **có một** nước đi đưa đối thủ vào state thua. Tổng còn thiếu suy ra được từ `used`, nên không đưa vào key:

```java
boolean win(int used, int remaining) {               // numbers 1..m, bit x-1 = x is used
    if (memo[used] != null) return memo[used];
    for (int x = 1; x <= m; x++) {
        if ((used >> (x - 1) & 1) == 1) continue;
        if (x >= remaining || !win(used | 1 << (x - 1), remaining - x))
            return memo[used] = true;                // this move wins outright or leaves a lost state
    }
    return memo[used] = false;
}
```

**Ví dụ.** Các số 1..3, ai làm tổng chung đạt 4 trước thì thắng: người đi trước thua (lấy 1 hoặc 2 thì đối thủ lấy 3 và đủ 4; lấy 3 thì đối thủ lấy số nào cũng đủ). Cùng các số đó với đích 5: người đi trước thắng (lấy 1, để lại 4 với `{2, 3}`).

### BFS trên state (node, mask) {#bfs-mask}

**Dấu hiệu.** Shortest path trên graph hay grid, **được đi lại** node cũ, nhưng phải thu đủ một tập nhỏ thứ gì đó (thăm mọi node, nhặt mọi chìa khoá); mỗi bước tốn 1.

**Khác template.** Không phải DP theo mask tăng dần mà là BFS trên graph các state `(node, mask)`: `2ⁿ · n` state, mỗi state có các edge của `node`. Đánh dấu đã thăm theo **cặp** `(node, mask)`, không theo node:

```java
boolean[][] seen = new boolean[n][1 << n];
for (int i = 0; i < n; i++) { q.offer(new int[]{i, 1 << i}); seen[i][1 << i] = true; }   // any start
// pop {u, mask}: mask == full -> return steps; for v in graph[u]: next = {v, mask | 1 << v}
```

**Ví dụ.** Star graph: node 0 nối với 1, 2, 3. Đi `1 → 0 → 2 → 0 → 3`: 4 bước, phải qua node 0 ba lần. Đánh dấu đã thăm theo node thì không bao giờ quay lại 0 được và BFS kết thúc mà không tới mask `1111`.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                     | Kết luận                                   |
| --------------------------------------------------------------------- | ------------------------------------------ |
| `n ≤ 20`, sắp mọi phần tử thành dãy, chi phí / điều kiện giữa cặp kề  | `dp[mask][last]`                           |
| `n ≤ 16`, chia phần tử vào nhóm, chỉ set đã dùng là quan trọng        | `dp[mask]`, có thể duyệt submask O(3ⁿ)     |
| Hai người lần lượt lấy số chưa dùng, hỏi ai thắng                     | Memo theo mask đã dùng                     |
| Shortest path được đi lại node, phải gom đủ một tập nhỏ               | BFS trên `(node, mask)`                    |
| Chỉ cần **tổng** hay **số lượng** đã chọn, không cần biết phần tử nào | DP thường theo tổng (knapsack), không mask |
| `n` khoảng 30–40, chọn subset theo tổng                               | Meet in the middle (pattern riêng)         |

**Bitmask DP, Backtracking hay DP theo tổng?**

| Câu hỏi            | Bitmask DP                             | Backtracking                     | DP theo tổng (knapsack)                |
| ------------------ | -------------------------------------- | -------------------------------- | -------------------------------------- |
| State nhớ gì       | Set đã dùng (+ phần tử cuối)           | Cả đường đi hiện tại             | Chỉ tổng đã chọn                       |
| Số state           | `2ⁿ · n`                               | `n!` lá                          | `n · S`                                |
| Dùng khi           | `n ≤ 20`, cần biết phần tử nào đã dùng | Phải liệt kê mọi lời giải        | Giá trị nhỏ, chỉ tổng quan trọng       |
| Vì sao cái kia sai | `n = 30` thì `2³⁰ · 30` quá lớn        | Đếm hay tối ưu thì lặp lại state | Không phân biệt được hai set cùng tổng |

## Lỗi thường gặp {#pitfalls}

- **Thiếu ngoặc quanh toán tử bit.** Triệu chứng: không compile, hoặc điều kiện sai. Nguyên nhân: `==` ưu tiên cao hơn `&`, nên `mask & 1 << i == 0` bị đọc thành `mask & ((1 << i) == 0)`. Sửa: `(mask & (1 << i)) == 0` hoặc `(mask >> i & 1) == 0`.
- **`INF` tràn khi cộng.** Triệu chứng: đáp án âm. Nguyên nhân: `Integer.MAX_VALUE + d` overflow. Sửa: `INF = Integer.MAX_VALUE / 2` và bỏ qua ô `INF` trước khi cộng.
- **Đánh dấu đã thăm theo node trong BFS.** Triệu chứng: trả `-1` hoặc đường dài hơn. Nguyên nhân: không được quay lại node cũ với một mask khác. Sửa: `seen[node][mask]` (Shortest Path Visiting All Nodes, Shortest Path to Get All Keys).
- **Quên kiểm tra trước của trò chơi.** Triệu chứng: sai ở biên. Nguyên nhân: tổng `1..m` nhỏ hơn đích thì không ai thắng; đích `≤ 0` thì người đi trước thắng ngay. Sửa: xử lý hai trường hợp này trước khi memo (Can I Win).
- **Chỉ lưu độ dài.** Triệu chứng: không dựng lại được dãy đáp án. Sửa: lưu `parent[mask][last]` = `p` đạt `min`, rồi đi ngược từ `(full, last)` (Find the Shortest Superstring).
- **Thêm chiều thừa vào state.** Triệu chứng: Memory Limit Exceeded. Nguyên nhân: `int[1 << 20][20]` đã khoảng 80 MB; đưa thêm "tổng đã chọn" vào key là thừa vì nó suy ra được từ mask. Sửa: tính memory trước, bỏ những gì suy ra được (Partition to K Equal Sum Subsets, Can I Win).

## Tự kiểm tra {#self-check}

```quiz
q: Mask `1101` (n = 4) là set nào?
- `{0, 1, 3}`
- `{0, 2, 3}` *
- `{1, 2, 3}`
- `{0, 1, 2}`
why: Đọc từ phải sang trái: bit 0 = 1, bit 1 = 0, bit 2 = 1, bit 3 = 1.
q: Vì sao mỗi ô `dp[mask][last]` chỉ cần giữ giá trị nhỏ nhất, dù nhiều thứ tự cùng tới ô đó?
- Vì các thứ tự khác không hợp lệ
- Vì phần còn lại của hành trình chỉ phụ thuộc set đã thăm và chỗ đang đứng, nên thứ tự ngắn hơn luôn thay được thứ tự dài hơn *
- Vì DP luôn lấy min
- Vì `last` đã chốt thứ tự
why: Đây là optimal substructure: thay phần đầu của một lời giải tối ưu bằng một phần đầu ngắn hơn cùng state thì được lời giải ngắn hơn.
q: Time của Held–Karp với `n` thành phố là bao nhiêu?
- O(n!)
- O(2ⁿ)
- O(2ⁿ · n²) *
- O(n³)
why: Có `2ⁿ · n` state, mỗi state xét `n` thành phố đứng trước.
q: Vì sao duyệt `mask` tăng dần là đủ để mọi ô cần đọc đã được tính?
- Vì bit thấp được xét trước
- Vì `mask ^ (1 << last)` nhỏ hơn `mask` về giá trị số *
- Vì `dp` khởi tạo bằng `INF`
- Vì mỗi mask chỉ có một `last`
why: Bỏ một bit 1 làm số giảm, nên `prev < mask` và đã được duyệt trước.
q: Chia 16 phần tử vào k nhóm cùng tổng. State nào đủ?
- `dp[mask][last]`
- `dp[mask]`, vì tổng nhóm đang làm dở suy ra được từ mask *
- `dp[mask][sum]`
- `dp[i][sum]` như knapsack
why: Thứ tự trong nhóm không quan trọng và tổng đã dùng là tổng các phần tử trong mask; knapsack không phân biệt được hai set cùng tổng.
q: Shortest path phải thăm mọi node, được đi lại node cũ. Đánh dấu đã thăm theo gì?
- Theo node
- Theo edge
- Theo cặp `(node, mask)` *
- Không cần đánh dấu
why: Cùng một node có thể phải đi qua nhiều lần với những set đã thăm khác nhau; mỗi cặp là một state riêng của BFS.
```

# Thực hành {#practice}

## Bài mẫu: Special Permutations {#worked-example}

**Đề.** Cho array `nums` gồm `n` số nguyên dương **đôi một khác nhau**, `2 ≤ n ≤ 14`. Một permutation của `nums` là "đặc biệt" nếu với mọi cặp phần tử kề nhau, một số chia hết số kia. Đếm số permutation đặc biệt, modulo `10⁹ + 7`.

**Phân tích.** Phải sắp **mọi** phần tử thành một dãy và điều kiện chỉ nằm ở **cặp kề nhau**; `n ≤ 14` nên `14! ≈ 8,7·10¹⁰` thứ tự là quá nhiều, còn `2¹⁴ · 14² ≈ 3,2·10⁶` thì nhẹ. Dạng `dp[mask][last]`, đếm thay vì tối ưu: `dp[mask][last]` = số cách sắp đúng các phần tử trong `mask` thành một dãy hợp lệ kết thúc ở `last`. Bắt đầu ở phần tử nào cũng được nên `dp[1 << i][i] = 1` cho mọi `i`; đáp án là tổng `dp[full][last]`.

**Dry run** với `nums = [1, 4, 2, 3]` (index 0..3). Số 3 chỉ ghép được với 1; các cặp còn lại trong `{1, 4, 2}` đều ghép được. Chỉ ghi các ô khác 0:

```text
mask  last (giá trị)  cộng dp[prev][p] trên các p ghép được với last      dp
000x  mỗi i một mình  base case                                          1
0011  0 (1)           từ 1 (4): 1                                        1
0011  1 (4)           từ 0 (1): 1                                        1
0101  0 (1)           từ 2 (2): 1                                        1
0101  2 (2)           từ 0 (1): 1                                        1
0110  1 (4)           từ 2 (2): 1                                        1
0110  2 (2)           từ 1 (4): 1                                        1
1001  0 (1)           từ 3 (3): 1                                        1
1001  3 (3)           từ 0 (1): 1                                        1
0111  0 (1)           từ 1: dp[0110][1] = 1;  từ 2: dp[0110][2] = 1      2
0111  1 (4)           từ 0: dp[0101][0] = 1;  từ 2: dp[0101][2] = 1      2
0111  2 (2)           từ 0: dp[0011][0] = 1;  từ 1: dp[0011][1] = 1      2
1011  1 (4)           từ 0: dp[1001][0] = 1   (3 không ghép với 4)       1
1011  3 (3)           từ 0: dp[0011][0] = 1   (4 không ghép với 3)       1
1101  2 (2)           từ 0: dp[1001][0] = 1                              1
1101  3 (3)           từ 0: dp[0101][0] = 1                              1
1111  0 (1)           prev = {4, 2, 3}: không dãy hợp lệ (3 chỉ ghép 1)  0
1111  1 (4)           từ 0: dp[1101][0] = 0;  từ 2: dp[1101][2] = 1      1
1111  2 (2)           từ 0: dp[1011][0] = 0;  từ 1: dp[1011][1] = 1      1
1111  3 (3)           từ 0: dp[0111][0] = 2                              2

đáp án: 0 + 1 + 1 + 2 = 4
```

Bốn dãy: `3 1 2 4` (ô `1111`, last = 4), `3 1 4 2` (last = 2), `4 2 1 3` và `2 4 1 3` (last = 3). Liệt kê cả 24 permutation cũng ra 4.

**Code.**

```java
class Solution {
    public int specialPerm(int[] nums) {
        final int MOD = 1_000_000_007;
        int n = nums.length, full = (1 << n) - 1;
        long[][] dp = new long[1 << n][n];             // dp[mask][last]: orders of mask ending at last
        for (int i = 0; i < n; i++) dp[1 << i][i] = 1;  // one element alone
        for (int mask = 1; mask <= full; mask++)
            for (int last = 0; last < n; last++) {
                if ((mask >> last & 1) == 0 || mask == 1 << last) continue;
                int prev = mask ^ (1 << last);         // the same order without last
                for (int p = 0; p < n; p++)
                    if ((prev >> p & 1) == 1
                            && (nums[p] % nums[last] == 0 || nums[last] % nums[p] == 0))
                        dp[mask][last] = (dp[mask][last] + dp[prev][p]) % MOD;
            }
        long total = 0;
        for (int last = 0; last < n; last++) total = (total + dp[full][last]) % MOD;
        return (int) total;
    }
}
```

**Độ phức tạp.** O(2ⁿ · n²) time, O(2ⁿ · n) space; `n = 14`: khoảng 3,2·10⁶ phép.

**Edge case.**

- `n = 2`, hai số không chia hết nhau (`[2, 3]`): 0. Chia hết (`[1, 2]`): 2.
- Mọi cặp đều chia hết nhau (`[1, 2, 4, ..., 2¹³]`): đáp án là `14! mod p = 178290591`, đúng như kỳ vọng.
- Kiểm tra chia hết theo **cả hai chiều**: `nums[p] % nums[last]` hoặc `nums[last] % nums[p]`.

## Luyện template {#template-drill}

```parsons
title: Held-Karp: dp[mask][last]
---
dp[1][0] = 0;
for (int mask = 1; mask <= full; mask++) {
    if ((mask & 1) == 0) continue;
    for (int last = 1; last < n; last++) {
        if ((mask >> last & 1) == 0) continue;
        int prev = mask ^ (1 << last);                                      // @key
        for (int p = 0; p < n; p++)
            if ((prev >> p & 1) == 1 && dp[prev][p] < INF)                  // @key
                dp[mask][last] = Math.min(dp[mask][last], dp[prev][p] + d[p][last]);   // @key
    }
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 34 "NP-Completeness", mục 34.5.3 "The hamiltonian-cycle problem" và 34.5.4 "The traveling-salesman problem": vì sao không kỳ vọng thuật toán đa thức, nên thuật toán mũ `2ⁿ` là lựa chọn với `n` nhỏ. Chương 15 "Dynamic Programming": optimal substructure, khung chứng minh dùng ở phần Tính đúng đắn.
- [USACO Guide: Bitmask DP](https://usaco.guide/gold/dp-bitmasks)
- [cp-algorithms: Enumerating submasks of a bitmask](https://cp-algorithms.com/algebra/all-submasks.html): vòng duyệt submask và chứng minh tổng `3ⁿ`.
- [LeetCode tag: Bitmask](https://leetcode.com/problem-list/bitmask/)
