# Lý thuyết {#theory}

## Bài toán {#problem}

**Ký hiệu dùng suốt bài.**

- `grid` là matrix `m` hàng × `n` cột; cell `(i, j)` ở hàng `i` (`0 ≤ i < m`), cột `j` (`0 ≤ j < n`), giá trị `grid[i][j]`.
- Mỗi bước đi **sang phải** `(i, j) → (i, j + 1)` hoặc **xuống** `(i, j) → (i + 1, j)`.
- Một path từ `(0, 0)` tới `(m-1, n-1)` có đúng `m - 1` bước xuống và `n - 1` bước sang phải, đi qua `m + n - 1` cell. Số path khác nhau là tổ hợp `C(m + n - 2, m - 1)`: chọn bước nào trong `m + n - 2` bước là bước xuống.

Grid DP gán cho mỗi cell `(i, j)` một giá trị `D(i, j)` tóm tắt **mọi path từ `(0, 0)` tới `(i, j)`**: tổng nhỏ nhất, số path, có tới được không. Đáp án nằm ở `D(m-1, n-1)`.

**Bài toán đại diện: Minimum Path Sum.**

- Input: `grid` gồm số nguyên không âm, `1 ≤ m, n ≤ 200`.
- Output: tổng nhỏ nhất của các số trên một path từ `(0, 0)` tới `(m-1, n-1)`, tính cả hai đầu.
- `D(i, j)` là tổng nhỏ nhất của một path từ `(0, 0)` tới `(i, j)`. Đáp án là `D(m-1, n-1)`.

Ví dụ:

```text
2  1  3
4  1  1
2  5  1
```

Path rẻ nhất là 2 → 1 → 1 → 1 → 1 (phải, xuống, phải, xuống), tổng 6.

## Ý tưởng {#idea}

**Brute force.** Thử mọi path bằng recursion: `C(m + n - 2, m - 1)` path, mỗi path cộng `m + n - 1` số. Grid 18 × 18 đã có `C(34, 17)` = 2 333 606 220 path, trong khi nó chỉ có 324 cell.

**Phần bị lặp.** Mọi path đi qua cell `(1, 1)` đều phải tới `(1, 1)` trước; recursion tính lại cách tốt nhất để tới `(1, 1)` cho từng phần sau khác nhau của path. Số path tăng theo hàm mũ, nhưng số "nơi đang đứng" chỉ là `m · n`.

**Quan sát then chốt.** Bước **cuối cùng** đi vào `(i, j)` chỉ có thể đến từ cell trên `(i-1, j)` hoặc cell trái `(i, j-1)`. Path rẻ nhất tới `(i, j)` gồm một path rẻ nhất tới một trong hai cell đó, cộng `grid[i][j]`:

```text
D(i, j) = grid[i][j] + min(D(i-1, j), D(i, j-1))
```

Mỗi bước đi làm `i + j` tăng đúng 1, nên không path nào quay lại cell cũ (grid là một DAG). Điền bảng theo hàng thì cell trên và cell trái luôn có trước.

Với grid ở phần Bài toán:

```text
grid        dp (tổng nhỏ nhất tới cell)
2  1  3     2  3  6
4  1  1     6  4  5
2  5  1     8  9  6

dp[1][1] = 1 + min(trên 3, trái 6) = 4
dp[1][2] = 1 + min(trên 6, trái 4) = 5
dp[2][2] = 1 + min(trên 5, trái 9) = 6   → đáp án
```

## Thuật toán {#algorithm}

1. Tạo bảng `dp` cùng kích thước với `grid`.
2. Base case: `dp[0][0] = grid[0][0]`; hàng 0 chỉ tới được từ trái, cột 0 chỉ tới được từ trên, nên cộng dồn.
3. Duyệt `i` từ 0 tới `m - 1`, trong mỗi hàng duyệt `j` từ 0 tới `n - 1`; cell khác thì `dp[i][j] = grid[i][j] + min(dp[i-1][j], dp[i][j-1])`.
4. Trả về `dp[m-1][n-1]`. Cần chính path thì đi ngược từ cell cuối, mỗi bước về cell (trên hay trái) có `dp` nhỏ hơn.

```java
int minPathSum(int[][] grid) {
    int m = grid.length, n = grid[0].length;
    int[][] dp = new int[m][n];                  // dp[i][j]: cheapest path sum to (i, j)
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++) {
            if (i == 0 && j == 0) dp[i][j] = grid[0][0];
            else if (i == 0) dp[i][j] = dp[i][j - 1] + grid[i][j];   // first row: from the left
            else if (j == 0) dp[i][j] = dp[i - 1][j] + grid[i][j];   // first column: from above
            else dp[i][j] = grid[i][j] + Math.min(dp[i - 1][j], dp[i][j - 1]);
        }
    return dp[m - 1][n - 1];
}
```

## Tính đúng đắn {#correctness}

**Trạng thái.** `dp[i][j] = D(i, j)`: tổng nhỏ nhất trên mọi path từ `(0, 0)` tới `(i, j)`.

**Base case.** `D(0, 0) = grid[0][0]` (path chỉ gồm cell xuất phát). Cell `(0, j)` với `j ≥ 1` chỉ có một path (toàn bước sang phải), nên `D(0, j) = D(0, j-1) + grid[0][j]`; tương tự cho cột 0.

**Công thức truy hồi.** Với `i, j ≥ 1`: `D(i, j) = grid[i][j] + min(D(i-1, j), D(i, j-1))`.

**Optimal substructure (lập luận cắt và dán).** Xét một path tối ưu `π` tới `(i, j)`. Bước cuối của nó đến từ `u`, là `(i-1, j)` hoặc `(i, j-1)`; phần đầu `π'` là một path tới `u`. Nếu có path tới `u` rẻ hơn `π'`, thay `π'` bằng path đó (rồi đi tiếp bước cuối) sẽ được path tới `(i, j)` rẻ hơn `π`: mâu thuẫn. Vậy `π'` tối ưu cho `u`, và chi phí của `π` là `D(u) + grid[i][j]`. Ngược lại, path tối ưu tới mỗi `u` nối thêm `(i, j)` luôn là một path hợp lệ. Lấy min trên hai khả năng của `u` là đủ, vì **mọi** path tới `(i, j)` đều có bước cuối từ trên hoặc từ trái.

Lập luận này cần hai điều: tổng chi phí cộng dồn được theo từng cell, và phần đầu với phần sau của path không ràng buộc nhau. Dungeon Game vi phạm điều thứ hai (máu không được về 0 ở **mọi** thời điểm), nên phải điền ngược; xem dạng Tổng nhỏ nhất.

**Thứ tự tính.** Mỗi bước đi làm `i + j` tăng 1, nên quan hệ "đi được tới" không có cycle. `dp[i][j]` chỉ cần `(i-1, j)` (hàng trước) và `(i, j-1)` (vừa tính trong hàng này), nên duyệt theo hàng, trong hàng từ trái sang phải, là một topological order hợp lệ.

**Kết thúc.** Quy nạp theo thứ tự đó, mọi cell nhận đúng `D(i, j)`; đáp án là `dp[m-1][n-1]`.

## Độ phức tạp {#complexity}

- **Time.** `m · n` trạng thái, mỗi trạng thái một phép `min` và một phép cộng: Θ(m·n).
- **Space.** Bảng đầy đủ Θ(m·n). Hàng `i` chỉ đọc hàng `i - 1`, nên một array `dp[j]` đủ dùng: trước khi ghi, `dp[j]` còn là giá trị của cell trên; `dp[j-1]` vừa ghi là giá trị của cell trái. Space O(n) (hay O(min(m, n)) nếu duyệt theo chiều dài hơn). Cái giá: không truy vết được path.

| Cách | Time | Space | Grid 18 × 18 |
| --- | --- | --- | --- |
| Brute force: thử mọi path | O(C(m + n - 2, m - 1) · (m + n)) | O(m + n) | 2 333 606 220 path |
| Bảng DP | Θ(m·n) | Θ(m·n) | 324 cell |
| DP một array | Θ(m·n) | O(n) | 324 cell, 18 số |

## Các dạng {#variants}

### Tổng nhỏ nhất trên path {#min-path}

- **Dấu hiệu:** grid (hay triangle) có số, chỉ đi theo một chiều (phải / xuống, hoặc xuống một hàng), hỏi tổng nhỏ nhất / lớn nhất.
- **Khác template:** template gốc. Đổi tập "cell trước" theo luật đi: Triangle lấy từ `(i-1, j-1)` và `(i-1, j)`; Minimum Falling Path Sum lấy từ ba cell `(i-1, j-1)`, `(i-1, j)`, `(i-1, j+1)`, đáp án là min của hàng cuối.
- **Điền ngược (Dungeon Game).** Cần máu tối thiểu lúc xuất phát để máu luôn ≥ 1. Đi xuôi phải nhớ hai số (máu hiện tại và mức thấp nhất đã chạm), chọn theo một số có thể sai số kia. Đi ngược thì một số là đủ: `need[i][j]` = máu cần khi bước vào `(i, j)` để đi tới đích.

```java
// need has an extra row and column filled with Integer.MAX_VALUE
need[m][n - 1] = need[m - 1][n] = 1;             // after the last cell: 1 health is enough
for (int i = m - 1; i >= 0; i--)
    for (int j = n - 1; j >= 0; j--) {
        int next = Math.min(need[i + 1][j], need[i][j + 1]);
        need[i][j] = Math.max(1, next - d[i][j]);
    }
```

- **Ví dụ:** dungeon `[[0, -3], [-2, 1]]`: `need[1][1] = max(1, 1 - 1) = 1`, `need[1][0] = max(1, 1 + 2) = 3`, `need[0][1] = max(1, 1 + 3) = 4`, `need[0][0] = max(1, min(4, 3) - 0) = 3`. Xuất phát với 3 máu, đi xuống rồi sang phải: 3 → 1 → 2.

### Đếm số path {#count-paths}

- **Dấu hiệu:** "có bao nhiêu path"; có cell bị chặn; đếm path thoả thêm một điều kiện (tổng chia hết cho `k`), lấy modulo.
- **Khác template:** `min` thành phép cộng, vì hai nhóm path (bước cuối là xuống, bước cuối là sang phải) **rời nhau** và **phủ hết**. Cell bị chặn có giá trị 0.

```java
if (obstacle[i][j] == 1) dp[i][j] = 0;               // no path enters a blocked cell
else if (i == 0 && j == 0) dp[i][j] = 1;              // one empty path
else dp[i][j] = (i > 0 ? dp[i - 1][j] : 0)           // paths whose last step is down
              + (j > 0 ? dp[i][j - 1] : 0);          // plus those whose last step is right
```

- **Ví dụ:** grid 3 × 4 không có chướng ngại cho 10 path; thêm chướng ngại `#` vào giữa grid 3 × 3 thì còn 2 path đi vòng theo mép.

```text
3 × 4                  3 × 3 có chướng ngại
1   1   1   1          .  .  .     1  1  1
1   2   3   4          .  #  .     1  0  1
1   3   6   10         .  .  .     1  1  2
```

- Điều kiện theo tổng (Paths in Matrix Whose Sum Is Divisible by K): thêm một chiều vào trạng thái, `dp[i][j][r]` = số path tới `(i, j)` có tổng chia `k` dư `r`; state tăng lên `m · n · k`.

### Hình vuông lớn nhất kết thúc tại cell {#square}

- **Dấu hiệu:** matrix nhị phân, hỏi hình vuông toàn số 1 lớn nhất, hay đếm số hình vuông toàn số 1.
- **Khác template:** không còn path. `side[i][j]` = cạnh của hình vuông toàn số 1 lớn nhất có **góc dưới-phải** tại `(i, j)`. Một hình vuông cạnh `k` kết thúc tại `(i, j)` chứa ba hình vuông cạnh `k - 1` kết thúc tại cell trên, cell trái và cell chéo trên-trái, nên:

```java
if (matrix[i][j] == '0') continue;                     // side stays 0
if (i == 0 || j == 0) side[i][j] = 1;
else side[i][j] = 1 + Math.min(side[i - 1][j - 1],
                      Math.min(side[i - 1][j], side[i][j - 1]));
```

- **Ví dụ:**

```text
matrix          side
1 0 1 1 1       1 0 1 1 1
1 0 1 1 1       1 0 1 2 2
1 1 1 1 1       1 1 1 2 3
1 0 0 1 0       1 0 0 1 0
```

`side[2][4] = 1 + min(2, 2, 2) = 3`: hình vuông 3 × 3 ở hàng 0..2, cột 2..4. Maximal Square trả về diện tích 9. Count Square Submatrices with All Ones trả về tổng mọi ô, 20, vì cell có `side = k` là góc dưới-phải của đúng `k` hình vuông (cạnh 1 tới `k`). Maximal Rectangle không có công thức ba ô như vậy: mỗi hàng là đáy của một histogram, giải bằng monotonic stack.

### Đi 4 hướng trên DAG: DFS kèm memo {#dag-memo}

- **Dấu hiệu:** được đi 4 hướng, nhưng chỉ sang cell có giá trị **lớn hơn ngặt** (path tăng dài nhất, đếm path tăng).
- **Khác template:** không có thứ tự hàng / cột nào đúng, vì path có thể đi lên hay sang trái. Nhưng giá trị tăng ngặt nên không có cycle: quan hệ "đi được" vẫn là một DAG. Dùng DFS kèm memo (`memo[i][j]` = path tăng dài nhất **bắt đầu** tại `(i, j)`), recursion tự tính theo topological order.

```java
int dfs(int[][] a, int i, int j) {
    if (memo[i][j] != 0) return memo[i][j];
    int best = 1;                                    // the path made of (i, j) alone
    for (int[] d : DIRS) {
        int x = i + d[0], y = j + d[1];
        if (x >= 0 && x < a.length && y >= 0 && y < a[0].length && a[x][y] > a[i][j])
            best = Math.max(best, 1 + dfs(a, x, y)); // strictly larger: no cycle
    }
    return memo[i][j] = best;
}
```

- **Ví dụ:** với matrix dưới đây, path tăng dài nhất là 1 → 2 → ... → 9, dài 9; nó đi sang trái ở hàng giữa, nên bảng chỉ đi phải / xuống không tìm ra.

```text
a            memo (dài nhất từ cell)
1  2  3      9  8  7
6  5  4      4  5  6
7  8  9      3  2  1
```

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Grid, chỉ đi phải / xuống (hay xuống một hàng), hỏi tổng nhỏ nhất / lớn nhất | Tổng nhỏ nhất trên path |
| "Có bao nhiêu path", cell bị chặn, modulo | Đếm số path |
| Ràng buộc phải đúng ở mọi thời điểm (máu luôn ≥ 1) | Điền ngược từ đích |
| Hình vuông toàn số 1 lớn nhất, hay đếm chúng | Hình vuông kết thúc tại cell |
| Đi 4 hướng nhưng giá trị phải tăng ngặt | DFS kèm memo trên DAG |
| `m, n` tới vài trăm | Θ(m·n) chạy dư |

| Pattern | Đồ thị của các bước đi | Dùng khi | Vì sao pattern kia sai |
| --- | --- | --- | --- |
| Grid DP | DAG (phải / xuống, hay giá trị tăng ngặt) | tối ưu, đếm path | — |
| BFS trên grid (`p3-bfs-path`) | có cycle, mọi bước cùng chi phí | ít bước nhất, đi 4 hướng | Đi 4 hướng thì không có thứ tự điền bảng nào để cell trước luôn có trước: Grid DP đọc giá trị chưa tính |
| Dijkstra (`p4-sp`) | có cycle, chi phí không âm khác nhau | tổng nhỏ nhất, đi 4 hướng | DP theo hàng bỏ sót path đi lên hay sang trái |
| Backtracking (`p3-backtrack`) | path phải đi qua mọi cell, mỗi cell một lần | liệt kê path có ràng buộc toàn cục | Trạng thái phải nhớ tập cell đã đi: không gộp được path theo cell |

## Lỗi thường gặp {#pitfalls}

- **Coi ngoài grid là 0.** Triệu chứng: đáp án quá nhỏ; grid `[[2, 1, 3], [4, 1, 1], [2, 5, 1]]` ra 4 thay vì 6. Nguyên nhân: `min(trên, trái)` chọn số 0 của ô ngoài grid. Cách sửa: tách riêng hàng 0 và cột 0, hoặc cho ô ngoài grid là `Integer.MAX_VALUE` (Minimum Path Sum).
- **Hàng đầu toàn 1 dù có chướng ngại.** Triệu chứng: đếm dư path. Nguyên nhân: khởi tạo cả hàng 0 bằng 1 trước khi xét chướng ngại; sau một cell bị chặn, các cell còn lại của hàng 0 không tới được. Cách sửa: dùng chung công thức "trên + trái" cho cả hàng 0, cell bị chặn bằng 0 (Unique Paths II).
- **Chọn bước kế tiếp rẻ hơn (greedy).** Triệu chứng: đáp án quá lớn. Nguyên nhân: cell kế tiếp rẻ có thể dẫn tới vùng đắt. Cách sửa: dùng DP; xem Bài mẫu, greedy cho 15 thay vì 13 (Minimum Path Sum).
- **Điền xuôi khi ràng buộc nằm ở phần sau.** Triệu chứng: Dungeon Game sai ở vài test. Nguyên nhân: đi xuôi cần hai số (máu hiện tại, mức thấp nhất), chọn theo một số làm sai số kia. Cách sửa: điền ngược `need[i][j] = max(1, min(dưới, phải) - d[i][j])` (Dungeon Game).
- **Trả về cạnh thay vì diện tích.** Triệu chứng: sai với mọi hình vuông cạnh ≥ 2. Nguyên nhân: Maximal Square hỏi diện tích. Cách sửa: trả về `maxSide * maxSide`; nhớ matrix là `char`, so với `'1'` (Maximal Square).
- **Dùng `visited` thay cho memo khi đi 4 hướng.** Triệu chứng: time limit exceeded. Nguyên nhân: không lưu đáp án của cell, mỗi path được đi lại. Cách sửa: `memo[i][j]` lưu đáp án bắt đầu từ cell; giá trị tăng ngặt nên không cần `visited` (Longest Increasing Path in a Matrix).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao `dp[i][j]` của Minimum Path Sum chỉ cần cell trên và cell trái?
- Vì đó là hai cell rẻ nhất xung quanh
- Vì bước cuối đi vào `(i, j)` chỉ có thể từ trên hoặc từ trái *
- Vì cell chéo đã được cộng vào cell trên
- Vì bảng được điền theo cột
why: Chỉ được đi phải hoặc xuống, nên mọi path tới `(i, j)` có bước cuối từ đúng một trong hai cell đó; lấy min trên hai khả năng là phủ hết mọi path.
q: Trong Unique Paths, vì sao cộng số path của cell trên và cell trái không đếm trùng path nào?
- Vì hai cell đó không bao giờ cùng có path
- Vì một path có đúng một bước cuối: hoặc xuống, hoặc sang phải *
- Vì bảng chỉ lưu số path ngắn nhất
- Có đếm trùng, nhưng sai số triệt tiêu
why: Hai nhóm path (bước cuối là xuống, bước cuối là sang phải) rời nhau và cùng nhau phủ mọi path, nên phép cộng đếm mỗi path đúng một lần.
q: Đề cho đi 4 hướng trên grid có trọng số không âm và hỏi tổng nhỏ nhất từ góc này tới góc kia. Dùng gì?
- Grid DP điền theo hàng
- Grid DP điền theo cột
- Dijkstra, vì các bước đi có cycle *
- DFS kèm memo
why: Đi được lên và sang trái thì không có thứ tự điền nào đảm bảo cell trước đã có; đồ thị có cycle và chi phí khác nhau là việc của Dijkstra. DFS kèm memo chỉ đúng khi không có cycle.
q: Giảm space của Minimum Path Sum xuống một array `dp[j]`. Lúc tính `dp[j]` của hàng `i`, `dp[j]` và `dp[j-1]` đang là gì?
- Cả hai là giá trị của hàng `i - 1`
- `dp[j]` là cell trên (hàng `i - 1`), `dp[j-1]` là cell trái (hàng `i`, vừa ghi) *
- Cả hai là giá trị của hàng `i`
- `dp[j]` là cell trái, `dp[j-1]` là cell chéo
why: Duyệt `j` tăng dần: ô `j - 1` đã được ghi đè bằng hàng mới, ô `j` chưa, nên vẫn giữ hàng cũ. Đó đúng là hai giá trị công thức cần.
q: Matrix nhị phân, hỏi số hình vuông toàn số 1. Dùng gì?
- Đếm số cell bằng 1
- `side[i][j] = 1 + min(trên, trái, chéo)`, đáp án là tổng mọi `side` *
- Diện tích của hình vuông lớn nhất
- BFS từ mỗi cell bằng 1
why: Cell có `side = k` là góc dưới-phải của đúng `k` hình vuông (cạnh 1 tới `k`), nên tổng các `side` đếm mỗi hình vuông đúng một lần.
```

# Thực hành {#practice}

## Bài mẫu: Minimum Path Sum {#worked-example}

**Đề (LeetCode 64, diễn đạt lại).** Cho `grid` `m × n` gồm số nguyên không âm, `1 ≤ m, n ≤ 200`. Đi từ góc trên-trái tới góc dưới-phải, mỗi bước sang phải hoặc xuống. Trả về tổng nhỏ nhất của các số trên đường đi.

**Phân tích đề.**

- Grid, chỉ đi phải / xuống, hỏi tổng nhỏ nhất: dạng Tổng nhỏ nhất trên path, template gốc.
- Số không âm và không có ràng buộc giữa phần đầu và phần sau của path: điền xuôi là đủ.
- `m · n ≤ 40 000` cell: Θ(m·n) chạy tức thì.

**Greedy không đúng.** Với grid dưới đây, chọn cell kế tiếp rẻ hơn ở mỗi bước: 1 → 2 (xuống) → 6 (xuống) → 1 → 3 → 2, tổng 15. Đáp án đúng là 13.

```text
1  4  2  3
2  7  1  5
6  1  3  2
```

**Dry run.** Điền theo hàng:

```text
cell    công thức                     dp
(0,0)   xuất phát                     1
(0,1)   1 + 4                         5
(0,2)   5 + 2                         7
(0,3)   7 + 3                         10
(1,0)   1 + 2                         3
(1,1)   7 + min(trên 5, trái 3)       10
(1,2)   1 + min(trên 7, trái 10)      8
(1,3)   5 + min(trên 10, trái 8)      13
(2,0)   3 + 6                         9
(2,1)   1 + min(trên 10, trái 9)      10
(2,2)   3 + min(trên 8, trái 10)      11
(2,3)   2 + min(trên 13, trái 11)     13
```

```text
grid           dp
1  4  2  3     1   5   7   10
2  7  1  5     3   10  8   13
6  1  3  2     9   10  11  13
```

**Truy vết** từ `(2, 3)`: trái 11 < trên 13, về `(2, 2)`; trên 8 < trái 10, về `(1, 2)`; trên 7 < trái 10, về `(0, 2)`; rồi về `(0, 1)`, `(0, 0)`. Path: 1 → 4 → 2 → 1 → 3 → 2, tổng 13. Path rẻ nhất đi qua cell 4 mà greedy đã bỏ.

**Code** (một array, space O(n)):

```java
class Solution {
    public int minPathSum(int[][] grid) {
        int m = grid.length, n = grid[0].length;
        int[] dp = new int[n];                   // dp[j]: row i so far; before update, row i - 1
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++) {
                if (i == 0 && j == 0) dp[j] = grid[0][0];
                else if (i == 0) dp[j] = dp[j - 1] + grid[i][j];         // only from the left
                else if (j == 0) dp[j] = dp[j] + grid[i][j];             // only from above
                else dp[j] = grid[i][j] + Math.min(dp[j], dp[j - 1]);    // above, left
            }
        return dp[n - 1];
    }
}
```

Sau mỗi hàng, `dp` đúng bằng một hàng của bảng trên: `[1, 5, 7, 10]`, rồi `[3, 10, 8, 13]`, rồi `[9, 10, 11, 13]`.

**Độ phức tạp.** Θ(m·n) time, O(n) space.

**Edge case.**

- Grid 1 × 1: trả về chính số đó.
- Một hàng hay một cột: chỉ có một path, trả về tổng cả hàng (cột); code đi vào nhánh `i == 0` hay `j == 0`.
- Toàn số 0: trả về 0.
- Tổng lớn nhất là `(m + n - 1) · max`, với ràng buộc của đề vẫn vừa `int`.

## Luyện template {#template-drill}

```parsons
title: Minimum path sum, right and down moves
---
int minPathSum(int[][] grid) {
    int m = grid.length, n = grid[0].length;
    int[][] dp = new int[m][n];
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++) {
            if (i == 0 && j == 0) dp[i][j] = grid[0][0];
            else if (i == 0) dp[i][j] = dp[i][j - 1] + grid[i][j];                // @key
            else if (j == 0) dp[i][j] = dp[i - 1][j] + grid[i][j];                // @key
            else dp[i][j] = grid[i][j] + Math.min(dp[i - 1][j], dp[i][j - 1]);    // @key
        }
    return dp[m - 1][n - 1];
}
```

## Tài liệu tham khảo {#references}

- T. H. Cormen, C. E. Leiserson, R. L. Rivest, C. Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 15 "Dynamic Programming", mục 15.3 "Elements of dynamic programming": optimal substructure, lập luận cắt và dán, và ví dụ đối chiếu shortest path (có optimal substructure) với longest simple path (không có).
- A. Laaksonen, [Competitive Programmer's Handbook](https://cses.fi/book/book.pdf), chương "Dynamic programming", mục "Paths in a grid".
- [Finding the largest zero submatrix](https://cp-algorithms.com/dynamic_programming/zero_matrix.html), cp-algorithms.com: hình chữ nhật lớn nhất trong matrix nhị phân trong O(n·m), mở rộng của dạng hình vuông.
