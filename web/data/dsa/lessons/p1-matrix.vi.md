# Lý thuyết {#theory}

## Bài toán {#problem}

Nhóm bài matrix không có thuật toán khó; cái khó là **quản lý index** cho đúng. Ba loại câu hỏi:

1. **Duyệt theo một thứ tự cho trước**: spiral, theo diagonal.
2. **Biến đổi in-place**: mỗi cell chuyển tới một cell đích (xoay, lật, transpose), hoặc đổi giá trị theo một quy tắc, chỉ với O(1) extra space.
3. **Cập nhật mọi cell từ state cũ của vùng quanh nó**: lan số 0, Game of Life, tổng một hình cố định.

**Ký hiệu dùng suốt bài.**

- `a`: matrix `m × n`, kiểu `int[][]`. `m = a.length` là số **hàng**, `n = a[0].length` là số **cột**.
- Cell `(i, j)` là `a[i][j]`, hàng `i ∈ [0, m)`, cột `j ∈ [0, n)`.
- Một phép đổi chỗ các cell là một **permutation** `π` của các cell: giá trị ở `(i, j)` chuyển tới `π(i, j)`.
- Boundary của phần chưa xử lý: `top`, `bottom`, `left`, `right`.

```text
         cột 0     cột 1     cột 2
hàng 0   a[0][0]   a[0][1]   a[0][2]
hàng 1   a[1][0]   a[1][1]   a[1][2]
```

**Bài đại diện (Rotate Image).** Input: matrix vuông `n × n`. Output: chính matrix đó sau khi xoay 90° theo chiều kim đồng hồ, sửa **in-place**. Phép xoay là permutation `R(i, j) = (j, n - 1 - i)`.

```text
ban đầu         xoay 90°
1 2 3           7 4 1
4 5 6      →    8 5 2
7 8 9           9 6 3
```

## Ý tưởng {#idea}

**Brute force.** Tạo matrix mới `res` và chép `res[j][n - 1 - i] = a[i][j]` cho mọi cell. Time O(n²) là tối ưu (mọi cell đều phải đổi chỗ), nhưng tốn thêm n² cell extra space, và đề cấm.

**Vì sao không ghi thẳng vào `a`.** Ghi `a[i][j]` vào `(j, n - 1 - i)` sẽ **đè** giá trị đang nằm ở đích trước khi nó kịp được chuyển đi: chép số 1 ở `(0, 0)` sang `(0, 2)` làm mất số 3.

**Quan sát then chốt.** Một permutation phức tạp viết được thành **tích của các permutation đơn giản**, mỗi cái là một tập các **swap rời nhau**. Swap rời nhau thì làm in-place được với một biến tạm. Với phép xoay:

- **Transpose** `T(i, j) = (j, i)`: lật qua main diagonal; các cặp `{(i, j), (j, i)}` với `i < j` rời nhau.
- **Reverse từng hàng** `H(i, j) = (i, n - 1 - j)`: các cặp `{(i, j), (i, n - 1 - j)}` với `j < n - 1 - j` rời nhau.
- Ghép lại: `H(T(i, j)) = H(j, i) = (j, n - 1 - i) = R(i, j)`.

```text
ban đầu    swap 2↔4    swap 3↔7    swap 6↔8
1 2 3      1 4 3       1 4 7       1 4 7
4 5 6      2 5 6       2 5 6       2 5 8
7 8 9      7 8 9       3 8 9       3 6 9

sau transpose    reverse hàng 0    reverse hàng 1    reverse hàng 2
1 4 7            7 4 1             7 4 1             7 4 1
2 5 8            2 5 8             8 5 2             8 5 2
3 6 9            3 6 9             3 6 9             9 6 3
```

Cách thứ hai cũng in-place: phép xoay chia các cell thành các **cycle 4 cell** (mỗi góc của một "vòng" ngoài cùng đi tới góc kế tiếp), xoay từng cycle bằng một biến tạm. Cách ghép transpose + reverse dễ viết đúng hơn.

## Thuật toán {#algorithm}

1. Transpose: với mọi `i`, với mọi `j > i`, swap `a[i][j]` và `a[j][i]`.
2. Reverse từng hàng: swap `row[l]` và `row[r]` với `l = 0, r = n - 1`, rồi `l++`, `r--` tới khi `l ≥ r`.

```java
void rotate(int[][] a) {                       // 90 degrees clockwise, n x n, in place
    int n = a.length;
    for (int i = 0; i < n; i++)                // 1. transpose: swap (i, j) and (j, i)
        for (int j = i + 1; j < n; j++) {      //    j > i: each pair once
            int t = a[i][j]; a[i][j] = a[j][i]; a[j][i] = t;
        }
    for (int[] row : a)                        // 2. reverse every row
        for (int l = 0, r = n - 1; l < r; l++, r--) {
            int t = row[l]; row[l] = row[r]; row[r] = t;
        }
}
```

## Tính đúng đắn {#correctness}

**Ghép đúng phép xoay.** Đã chứng minh ở trên: `H ∘ T = R`. Kiểm tra với số 2 ở `(0, 1)`: transpose đưa nó tới `(1, 0)`, reverse hàng đưa tới `(1, 2)`; trong kết quả, hàng 1 là `8 5 2`, số 2 đúng ở cột 2.

**Mỗi bước in-place là đúng.** Invariant của vòng transpose: sau khi xử lý xong hàng `i`, mọi cặp `{(r, c), (c, r)}` với `r ≤ i < c` hoặc `r < c ≤ i` đã được swap **đúng một lần**, và chưa cell nào khác bị chạm.

- **Khởi tạo.** Trước hàng 0, chưa cặp nào được swap.
- **Duy trì.** Hàng `i` swap các cặp `{(i, j), (j, i)}` với `j > i`. Các cặp này rời nhau và rời mọi cặp đã swap trước đó (cặp trước có hàng nhỏ hơn `i` ở phía `r`), nên mỗi swap đọc hai giá trị **chưa bị sửa**: đúng như khi chép sang matrix mới.
- **Kết thúc.** Sau hàng `n - 1`, mọi cặp `i < j` đã swap đúng một lần, cell trên diagonal (`i = j`) đứng yên: đúng `T`.

Vòng reverse giống hệt: các cặp `{(i, l), (i, n - 1 - l)}` rời nhau, nên kết quả là `H`. Vì sao bắt buộc `j > i`: cho `j` chạy từ 0 thì mỗi cặp bị swap **hai lần**, tức về như cũ; matrix sau "transpose" không đổi gì.

## Độ phức tạp {#complexity}

**Time.** Transpose làm `n(n - 1)/2` swap, reverse làm `n·⌊n/2⌋` swap: tổng **Θ(n²)**. Không thể nhanh hơn vì gần như mọi cell phải đổi chỗ.

**Space.** Một biến tạm: **O(1)** extra space.

| Cách                          | Time  | Extra space |
| ----------------------------- | ----- | ----------- |
| Chép sang matrix mới          | O(n²) | O(n²)       |
| Xoay từng cycle 4 cell        | O(n²) | O(1)        |
| Transpose + reverse từng hàng | O(n²) | O(1)        |

Mọi dạng dưới đây cũng **O(m·n)** time vì mỗi cell được đọc và ghi một số lần cố định; chúng khác nhau ở extra space và ở thứ tự đi.

## Các dạng {#variants}

### Xoay, lật, transpose {#rotate}

**Dấu hiệu.** Xoay 90° / 180° / 270°, lật ngang / dọc, transpose; "in-place"; so một matrix với các bản xoay của matrix khác.

**Khác template.** Đổi cách ghép các phép đơn giản:

```java
// 90 degrees counter-clockwise: transpose, then reverse the ORDER of the rows
for (int top = 0, bot = n - 1; top < bot; top++, bot--) { int[] t = a[top]; a[top] = a[bot]; a[bot] = t; }

// Transpose of a non-square m x n matrix: impossible in place, build n x m
int[][] t = new int[n][m];
for (int i = 0; i < m; i++) for (int j = 0; j < n; j++) t[j][i] = a[i][j];
```

**Ví dụ.** Xoay ngược chiều kim đồng hồ `[[1, 2, 3], [4, 5, 6], [7, 8, 9]]` cho `[[3, 6, 9], [2, 5, 8], [1, 4, 7]]`: `(i, j)` tới `(n - 1 - j, i)`, đúng bằng transpose rồi lật dọc. Transpose Matrix `[[1, 2, 3], [4, 5, 6]]` (2 × 3) cho `[[1, 4], [2, 5], [3, 6]]` (3 × 2). Determine Whether Matrix Can Be Obtained By Rotation: xoay tối đa 4 lần, mỗi lần so với `target` (`Arrays.deepEquals`). Bài mẫu ở phần Thực hành (Rotate Image) thuộc dạng này.

### Duyệt spiral {#spiral}

**Dấu hiệu.** "Spiral order", "điền số theo vòng xoắn".

**Khác template.** Bốn boundary `top`, `bottom`, `left`, `right` bao phần **chưa đi**. Đi hết một hàng hay một cột ở viền thì thu boundary đó vào 1. Invariant: phần chưa đi luôn là hình chữ nhật `[top..bottom] × [left..right]`. Trước khi đi ngược (sang trái, lên trên) phải kiểm tra lại hình chữ nhật còn hàng / còn cột:

```java
while (top <= bottom && left <= right) {
    for (int c = left; c <= right; c++) out.add(a[top][c]);
    top++;
    for (int r = top; r <= bottom; r++) out.add(a[r][right]);
    right--;
    if (top <= bottom) { for (int c = right; c >= left; c--) out.add(a[bottom][c]); bottom--; }
    if (left <= right) { for (int r = bottom; r >= top; r--) out.add(a[r][left]); left++; }
}
```

**Ví dụ.** Matrix 3 × 4:

```text
 1  2  3  4
 5  6  7  8
 9 10 11 12

phải, hàng top = 0:      1 2 3 4    → top = 1
xuống, cột right = 3:    8 12       → right = 2
trái, hàng bottom = 2:   11 10 9    → bottom = 1
lên, cột left = 0:       5          → left = 1
phải, hàng top = 1:      6 7        → top = 2
xuống, cột right = 2:    (rỗng)     → right = 1
top = 2 > bottom = 1: không đi sang trái; left = 1 ≤ right = 1 nhưng cột rỗng
boundary đã vượt nhau → dừng
```

Kết quả `1 2 3 4 8 12 11 10 9 5 6 7`. Bỏ hai dòng kiểm tra thì ra thêm một số 6 lặp ở cuối.

```viz
scene: matrix-spiral
input: 1 2 3 4 / 5 6 7 8 / 9 10 11 12
predict: true
```

Spiral Matrix II dùng đúng vòng đi đó để **ghi** `1, 2, ..., n²` (`n = 3` cho `[[1, 2, 3], [8, 9, 4], [7, 6, 5]]`). Spiral Matrix III đi xoắn ra ngoài từ một cell, cả ra khỏi grid: độ dài các đoạn thẳng là 1, 1, 2, 2, 3, 3, ... theo thứ tự đông, nam, tây, bắc, và chỉ ghi lại cell nằm trong grid.

### Diagonal {#diagonal}

**Dấu hiệu.** Duyệt theo diagonal, zigzag; "mọi diagonal có cùng giá trị"; sort từng diagonal.

**Khác template.** Cell trên cùng một diagonal `/` có **`i + j` bằng nhau** (từ 0 tới `m + n - 2`); cell trên cùng một diagonal `\` có **`i - j` bằng nhau** (từ `-(n - 1)` tới `m - 1`, cộng `n - 1` để làm index array). Duyệt theo key đó thay vì theo hàng, cột:

```java
for (int d = 0; d <= m + n - 2; d++) { /* cells with i + j == d */ }
Map<Integer, List<Integer>> byDiag;            // key i - j for "\" diagonals
```

**Ví dụ.** Giá trị `i + j` của grid 3 × 3, và Diagonal Traverse đi các diagonal `/` xen kẽ lên, xuống:

```text
i + j:   0 1 2        a:  1 2 3        thứ tự: 1, 2, 4, 7, 5, 3, 6, 8, 9
         1 2 3            4 5 6
         2 3 4            7 8 9
```

`d` chẵn đi lên (từ hàng `min(d, m - 1)` giảm dần), `d` lẻ đi xuống. Toeplitz Matrix chỉ cần `a[i][j] == a[i - 1][j - 1]` cho mọi cell không ở hàng 0, cột 0. Sort the Matrix Diagonally gom theo `i - j`, sort từng nhóm rồi ghi lại theo cùng thứ tự: `[[3, 3, 1, 1], [2, 2, 1, 2], [1, 1, 1, 2]]` cho `[[1, 1, 1, 1], [1, 2, 2, 2], [1, 2, 3, 3]]`.

### Hai pha: ghi nhận trước, sửa sau {#two-phase}

**Dấu hiệu.** Mọi cell đổi **cùng lúc** theo state cũ; thay đổi ở một cell sẽ làm sai quyết định ở cell khác nếu làm ngay (số 0 lan ra, sống / chết theo neighbor); đếm theo hàng, theo cột rồi mới quyết định.

**Khác template.** Pha 1 chỉ **đọc** và ghi nhận (cờ của hàng, cột; số đếm; state kế tiếp); pha 2 mới **ghi**. Muốn O(1) extra space thì giấu phần ghi nhận vào chính matrix: hàng 0 và cột 0 làm cờ (Set Matrix Zeroes), hoặc bit 1 của mỗi cell giữ state kế tiếp (Game of Life):

```java
// Game of Life: bit 0 = current state, bit 1 = next state
live += a[r][c] & 1;                            // read only the old state
if (live == 3 || (live == 2 && (a[i][j] & 1) == 1)) a[i][j] |= 2;
// second pass: a[i][j] >>= 1;
```

**Ví dụ.** Set Matrix Zeroes: xoá ngay khi gặp số 0 thì lúc quét tiếp gặp các số 0 vừa tạo ra và tưởng là số 0 ban đầu:

```text
ban đầu    xoá ngay (sai)    hai pha (đúng)
1 2 3 4    1 0 0 0           1 0 3 4
5 0 7 8    0 0 0 0           0 0 0 0
9 6 4 1    0 0 0 0           9 0 4 1
```

Pha 1 ghi lại hàng `{1}`, cột `{1}`; pha 2 mới xoá. Count Servers that Communicate đếm server theo từng hàng, từng cột ở pha 1; pha 2 đếm server có hàng hoặc cột chứa từ 2 server trở lên (`[[1, 0], [1, 1]]` cho 3). Game of Life với `[[0, 1, 0], [0, 0, 1], [1, 1, 1], [0, 0, 0]]` cho `[[0, 0, 0], [1, 0, 1], [0, 1, 1], [0, 1, 0]]`; ghi state mới ngay thì ra `[[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 0, 0]]`, sai.

### Stencil: hình cố định quanh mỗi cell {#stencil}

**Dấu hiệu.** Với mỗi cell, tính tổng / max trên một **hình cố định**: hourglass, khối 3 × 3, tám neighbor.

**Khác template.** Duyệt các chỗ đặt hình hợp lệ (để hình không lòi ra ngoài), rồi duyệt các offset của hình. Khởi tạo max bằng `Integer.MIN_VALUE`, không phải 0, vì tổng có thể âm:

```java
for (int i = 0; i + 2 < m; i++)                 // top-left corner of a 3 x 3 shape
    for (int j = 0; j + 2 < n; j++) {
        int s = a[i][j] + a[i][j + 1] + a[i][j + 2]
              + a[i + 1][j + 1]
              + a[i + 2][j] + a[i + 2][j + 1] + a[i + 2][j + 2];
        best = Math.max(best, s);
    }
```

**Ví dụ.** 2D Array - DS (matrix 6 × 6, 16 chỗ đặt hourglass): với input mẫu của đề, hourglass lớn nhất có tổng 19; với matrix toàn `-1`, đáp án là `-7`, còn khởi tạo `best = 0` sẽ trả sai 0. Largest Local Values in a Matrix lấy max mỗi khối 3 × 3: `[[9, 9, 8, 1], [5, 6, 2, 6], [8, 2, 6, 4], [6, 2, 2, 2]]` cho `[[9, 9], [8, 6]]`. Hình lớn `k × k` thì mỗi chỗ đặt tốn O(k²); tổng của hình chữ nhật lớn nên dùng 2D prefix sum (pattern Prefix Sum).

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                   | Kết luận                                      |
| ------------------------------------------------------------------- | --------------------------------------------- |
| Xoay, lật, transpose, in-place                                      | Ghép các phép swap rời nhau                   |
| Spiral, điền theo vòng xoắn                                         | Bốn boundary, kiểm tra lại trước khi đi ngược |
| Diagonal, zigzag, "mọi diagonal bằng nhau"                          | Key `i + j` hoặc `i - j`                      |
| Mọi cell đổi cùng lúc theo state cũ                                 | Hai pha (cờ, số đếm, hoặc bit thứ hai)        |
| Tổng / max trên một hình cố định quanh mỗi cell                     | Stencil; hình lớn thì 2D prefix sum           |
| Lan từ cell sang cell **kề và liên thông** (đảo, vùng, khoảng cách) | Không phải pattern này: BFS / DFS trên grid   |
| Matrix có hàng nối thành dãy tăng, tìm một giá trị                  | Binary Search trên matrix làm phẳng           |

**Duyệt matrix theo index hay BFS / DFS trên grid?** Ở pattern này, thứ tự đi **cố định theo index**, không phụ thuộc giá trị: spiral luôn đi cùng một đường dù matrix chứa gì. BFS / DFS đi theo **quan hệ kề giữa các cell có cùng tính chất** (cell đất nối với cell đất), thứ tự phụ thuộc dữ liệu. Áp spiral cho bài đếm đảo là sai; áp BFS cho bài xoay matrix là thừa.

## Lỗi thường gặp {#pitfalls}

- **Transpose với `j` chạy từ 0.** Triệu chứng: matrix không đổi gì. Nguyên nhân: mỗi cặp bị swap hai lần. Sửa: `j = i + 1` (Rotate Image).
- **Nhầm số hàng với số cột.** Triệu chứng: `ArrayIndexOutOfBoundsException` chỉ với matrix không vuông. Nguyên nhân: dùng `a.length` cho cột. Sửa: `m = a.length`, `n = a[0].length`, kiểm tra với một input `2 × 3` (Transpose Matrix, Spiral Matrix).
- **Transpose in-place trên matrix không vuông.** Triệu chứng: sai kích thước. Sửa: tạo matrix `n × m` mới (Transpose Matrix).
- **Spiral thiếu kiểm tra.** Triệu chứng: lặp phần tử với matrix không vuông; 3 × 4 thừa số 6, một cột `[[1], [2], [3]]` thành `1 2 3 2`. Sửa: kiểm tra `top <= bottom` trước khi đi sang trái và `left <= right` trước khi đi lên (Spiral Matrix).
- **Sửa ngay trong khi còn đang đọc.** Triệu chứng: số 0 lan khắp matrix; Game of Life ra thế hệ sai. Nguyên nhân: cell đọc sau thấy giá trị mới. Sửa: hai pha; nếu cần O(1) space thì giấu cờ vào hàng 0, cột 0 (nhớ ghi lại riêng hai cờ cho chính hàng 0, cột 0 và xử lý chúng cuối cùng), hoặc dùng bit thứ hai (Set Matrix Zeroes, Game of Life).
- **Khởi tạo max bằng 0.** Triệu chứng: trả 0 khi mọi tổng đều âm. Sửa: `Integer.MIN_VALUE` (2D Array - DS).
- **Đổi chiều diagonal sai chỗ.** Triệu chứng: thiếu hay lặp cell ở góc. Nguyên nhân: tính điểm bắt đầu của diagonal `d` không kẹp vào biên. Sửa: đi lên bắt đầu từ hàng `min(d, m - 1)`, đi xuống bắt đầu từ cột `min(d, n - 1)` (Diagonal Traverse).

## Tự kiểm tra {#self-check}

```quiz
q: Xoay 90° theo chiều kim đồng hồ một matrix `n × n` đưa cell `(i, j)` tới đâu?
- `(n - 1 - j, i)`
- `(j, n - 1 - i)` *
- `(j, i)`
- `(n - 1 - i, n - 1 - j)`
why: Hàng 0 trở thành cột cuối: `(0, j)` tới `(j, n - 1)`. `(n - 1 - j, i)` là xoay ngược chiều, `(j, i)` là transpose, còn cái cuối là xoay 180°.
q: Vì sao vòng transpose cho `j` bắt đầu từ `i + 1`?
- Để nhanh gấp đôi, kết quả như nhau
- Vì cho `j` từ 0 thì mỗi cặp bị swap hai lần, matrix về như cũ *
- Vì cell trên diagonal phải được swap
- Để tránh `ArrayIndexOutOfBoundsException`
why: Cặp `(0, 1)` và `(1, 0)` là **một** swap; gặp nó ở cả `i = 0` lẫn `i = 1` là swap đi rồi swap về.
q: Muốn xoay 90° **ngược** chiều kim đồng hồ bằng các phép đơn giản thì làm gì?
- Transpose rồi reverse từng hàng
- Transpose rồi đảo thứ tự các hàng *
- Reverse từng hàng rồi reverse từng cột
- Transpose hai lần
why: Ngược chiều đưa `(i, j)` tới `(n - 1 - j, i)`: transpose cho `(j, i)`, đảo thứ tự hàng đưa hàng `j` tới hàng `n - 1 - j`.
q: Trong duyệt spiral, vì sao phải kiểm tra `top <= bottom` trước khi đi sang trái?
- Để vòng lặp dừng sớm
- Vì sau khi đi sang phải và đi xuống, có thể không còn hàng nào; đi tiếp sẽ lấy lại một hàng đã lấy *
- Vì Java bắt buộc
- Không cần, chỉ để code dễ đọc
why: Với matrix không vuông, hình chữ nhật còn lại có thể đã rỗng theo chiều dọc. Thiếu kiểm tra, 3 × 4 cho thêm một số 6 lặp.
q: Set Matrix Zeroes: vì sao không xoá cả hàng, cả cột ngay khi gặp số 0?
- Vì xoá ngay chậm hơn
- Vì các số 0 vừa tạo ra sẽ bị coi là số 0 ban đầu và xoá lan ra *
- Vì đề cấm sửa matrix
- Vì phải xoá cột trước hàng
why: Quét tiếp gặp số 0 mới tạo và xoá thêm hàng, cột của nó. Phải ghi nhận hết (pha 1) rồi mới xoá (pha 2).
q: Các cell nằm trên cùng một diagonal `/` có chung đại lượng nào?
- `i - j`
- `i + j` *
- `i · j`
- `max(i, j)`
why: Đi một bước theo `/` là hàng giảm 1, cột tăng 1: `i + j` không đổi. Diagonal `\` thì `i - j` không đổi.
```

# Thực hành {#practice}

## Bài mẫu: Rotate Image {#worked-example}

**Đề.** Cho matrix `n × n`. Xoay nó 90° theo chiều kim đồng hồ, sửa trực tiếp trên matrix đã cho, không tạo matrix khác.

**Phân tích.** Đổi chỗ các cell, **in-place**, O(1) extra space: dạng **xoay, lật, transpose**. Chép sang matrix mới bị cấm; ghi thẳng theo công thức thì đè giá trị chưa chuyển. Phân tích phép xoay thành transpose rồi reverse từng hàng, hai phép đều là các swap rời nhau.

**Dry run** với `[[1, 2, 3], [4, 5, 6], [7, 8, 9]]`:

```text
ban đầu    swap 2↔4    swap 3↔7    swap 6↔8
1 2 3      1 4 3       1 4 7       1 4 7
4 5 6      2 5 6       2 5 6       2 5 8
7 8 9      7 8 9       3 8 9       3 6 9

sau transpose    reverse hàng 0    reverse hàng 1    reverse hàng 2
1 4 7            7 4 1             7 4 1             7 4 1
2 5 8            2 5 8             8 5 2             8 5 2
3 6 9            3 6 9             3 6 9             9 6 3
```

Ba swap để transpose (`n(n - 1)/2 = 3`), ba swap để reverse (`n·⌊n/2⌋ = 3`).

**Code.**

```java
class Solution {
    public void rotate(int[][] matrix) {
        int n = matrix.length;
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++) {
                int t = matrix[i][j]; matrix[i][j] = matrix[j][i]; matrix[j][i] = t;
            }
        for (int[] row : matrix)
            for (int l = 0, r = n - 1; l < r; l++, r--) {
                int t = row[l]; row[l] = row[r]; row[r] = t;
            }
    }
}
```

**Độ phức tạp.** O(n²) time, O(1) extra space.

**Edge case.**

- `n = 1`: cả hai vòng không swap gì, matrix giữ nguyên.
- `n = 2`: `[[1, 2], [3, 4]]` thành `[[3, 1], [4, 2]]`.
- `n` chẵn hay lẻ: với `n` lẻ, cột giữa đứng yên khi reverse hàng; cell giữa matrix đứng yên ở cả hai bước.
- Matrix 4 × 4 của đề, `[[5, 1, 9, 11], [2, 4, 8, 10], [13, 3, 6, 7], [15, 14, 12, 16]]`, cho `[[15, 13, 2, 5], [14, 3, 4, 1], [12, 6, 8, 9], [16, 7, 10, 11]]`.

## Luyện template {#template-drill}

```parsons
title: Rotate 90 degrees clockwise in place
---
void rotate(int[][] a) {
    int n = a.length;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++) {           // @key
            int t = a[i][j]; a[i][j] = a[j][i]; a[j][i] = t;  // @key
        }
    for (int[] row : a)
        for (int l = 0, r = n - 1; l < r; l++, r--) {   // @key
            int t = row[l]; row[l] = row[r]; row[r] = t;
        }
}
```

## Tài liệu tham khảo {#references}

- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 1.1 "Basic Programming Model", phần two-dimensional arrays: khai báo, duyệt theo hàng, cột trong Java.
- Knuth, _The Art of Computer Programming_, Vol. 1 (3rd ed.), mục 1.3.3 "Applications to Permutations": phân tích permutation thành các cycle, nền tảng của cách xoay in-place theo cycle 4 cell.
- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 2, mục 2.1: loop invariant, dùng ở phần Tính đúng đắn.
- [LeetCode tag: Matrix](https://leetcode.com/problem-list/matrix/)
