# Lý thuyết {#theory}

## Bài toán {#problem}

Nhiều bài cho một **grid** `grid[R][C]` (`char[][]` hoặc `int[][]`): bản đồ đất và nước, một bức ảnh, một khay cam. Grid là một graph **ẩn**:

- mỗi **cell** `(r, c)` với `0 ≤ r < R`, `0 ≤ c < C` là một vertex; có `N = R·C` cell;
- hai cell là neighbor khi chúng kề nhau theo 4 hướng: `(r ± 1, c)` và `(r, c ± 1)` (một số đề cho 8 hướng, thêm 4 hướng chéo);
- không cần dựng adjacency list: neighbor tính ngay từ toạ độ, chỉ cần kiểm tra còn nằm trong grid.

Mỗi cell có tối đa 4 neighbor, nên số edge `E ≤ 2N` và mọi lần duyệt trên grid tốn O(N).

Một **vùng** (region) là một connected component của các cell cùng loại, ví dụ một **đảo** là nhóm cell đất nối nhau theo 4 hướng; chạm nhau ở góc **không** tính là nối. **Flood fill** từ một cell là duyệt (DFS hoặc BFS) sang mọi cell cùng loại nối với nó, như đổ nước vào một cell rồi nhìn nó lan ra.

**Ví dụ.** `'1'` là đất, `'0'` là nước:

```text
    cột: 0 1 2 3 4
hàng 0:  1 1 0 0 1
hàng 1:  1 0 0 1 1
hàng 2:  0 0 1 0 0
hàng 3:  0 0 0 0 1
```

Có 4 đảo: `{(0,0), (1,0), (0,1)}`, `{(0,4), (1,4), (1,3)}`, `{(2,2)}`, `{(3,4)}`. `(2,2)` và `(1,3)` chỉ chạm nhau ở góc nên là hai đảo khác nhau.

## Ý tưởng {#idea}

**Brute force.** Với mỗi cell đất, flood fill để tìm cả đảo của nó rồi so với các đảo đã đếm xem có trùng không. Một đảo lớn bị flood fill lại một lần cho **mỗi** cell của nó. Grid 300 × 300 toàn đất: 9·10⁴ cell, mỗi cell flood fill 9·10⁴ cell, tổng 8,1·10⁹ bước: hơn một phút.

**Phần lặp lại:** cùng một đảo bị flood fill nhiều lần. Chỉ cần flood fill mỗi đảo **một lần** và nhớ nó đã được đếm.

**Quan sát then chốt.** Đánh dấu cell ngay khi flood fill đi qua (với bài đảo: ghi `'0'` vào đó, gọi là "đánh chìm"). Quét grid theo thứ tự hàng rồi cột; gặp cell `'1'` còn sót thì nó không nối với đảo nào đã đếm (nếu nối, nó đã bị đánh chìm cùng đảo đó), nên `count++` và đánh chìm cả đảo của nó. Mỗi cell bị đánh chìm nhiều nhất một lần, mỗi lần xét 4 neighbor: O(N).

```viz
scene: grid-flood-fill
input: 11001/10011/00100/00001
predict: true
```

Đây đúng là bài đếm connected component (pattern Graph), chỉ khác ở cách tìm neighbor và ở chỗ dùng chính grid làm `visited`.

## Thuật toán {#algorithm}

1. `count = 0`. Quét `r` từ 0 tới `R - 1`, `c` từ 0 tới `C - 1`.
2. Gặp `grid[r][c] == '1'`: `count++`, rồi gọi `sink(r, c)`.
3. `sink(r, c)`: nếu `(r, c)` nằm ngoài grid hoặc không phải `'1'` thì dừng; ngược lại ghi `'0'` vào `(r, c)` **trước**, rồi gọi `sink` cho 4 neighbor.
4. Trả về `count`.

```java
// down, up, right, left
static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

int numIslands(char[][] grid) {
    int count = 0;
    for (int r = 0; r < grid.length; r++)
        for (int c = 0; c < grid[0].length; c++)
            if (grid[r][c] == '1') {           // land not flooded yet: a new island
                count++;
                sink(grid, r, c);
            }
    return count;
}

void sink(char[][] grid, int r, int c) {
    if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length) return; // off the grid
    if (grid[r][c] != '1') return;             // water, or sunk already
    grid[r][c] = '0';                          // mark BEFORE going further
    for (int[] d : DIRS) sink(grid, r + d[0], c + d[1]);
}
```

Recursion sâu tới `N` frame khi đảo có hình con rắn. Grid lớn thì viết flood fill bằng BFS:

```java
void sinkBfs(char[][] grid, int sr, int sc) {
    Deque<int[]> queue = new ArrayDeque<>();
    grid[sr][sc] = '0';
    queue.offer(new int[]{sr, sc});
    while (!queue.isEmpty()) {
        int[] cell = queue.poll();
        for (int[] d : DIRS) {
            int r = cell[0] + d[0], c = cell[1] + d[1];
            if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length) continue;
            if (grid[r][c] != '1') continue;
            grid[r][c] = '0';                  // mark when queued
            queue.offer(new int[]{r, c});
        }
    }
}
```

## Tính đúng đắn {#correctness}

**Bổ đề (flood fill).** `sink(r, c)` trên cell đất đánh chìm đúng các cell của đảo chứa `(r, c)`. Chứng minh như bổ đề duyệt graph: mọi cell bị đánh chìm nối với `(r, c)` qua một dãy cell đất kề nhau (quy nạp theo thứ tự đánh chìm); ngược lại, nếu một cell của đảo không bị đánh chìm, lấy path bằng cell đất từ `(r, c)` tới nó và cell **đầu tiên** chưa chìm trên path: cell ngay trước nó đã chìm, nên đã gọi `sink` sang mọi neighbor, kể cả nó. Mâu thuẫn.

**Bất biến của vòng quét.** Khi vòng quét đã đi qua các cell trước vị trí `p` (theo thứ tự hàng rồi cột): `count` bằng số đảo có ít nhất một cell trước `p`, và mọi cell của các đảo đó đã chìm.

- **Khởi tạo.** Chưa đi qua cell nào: `count = 0`, chưa có gì chìm.
- **Duy trì.** Cell ở `p` là nước hoặc đã chìm: không đổi gì, và nếu đã chìm thì đảo của nó đã được đếm. Cell ở `p` là `'1'`: đảo của nó không có cell nào trước `p` (nếu có, theo bất biến nó đã chìm), nên là đảo mới; `count++` và bổ đề cho biết cả đảo bị đánh chìm.
- **Kết thúc.** Sau cell cuối, `count` là số đảo.

**Dừng.** Một lời gọi `sink` chỉ đi tiếp khi biến một `'1'` thành `'0'`, việc này xảy ra tối đa `N` lần; mỗi lần sinh 4 lời gọi. Vì đánh dấu **trước** khi gọi sang neighbor, `(0,0)` → `(1,0)` → thử quay lại `(0,0)` thì gặp `'0'` và dừng ngay. Đánh dấu sau thì hai cell gọi qua gọi lại nhau tới `StackOverflowError`.

## Độ phức tạp {#complexity}

- **Time O(R·C).** Vòng quét O(N); mỗi cell bị đánh chìm tối đa một lần, mỗi lần 4 lời gọi O(1).
- **Space.** Dùng chính grid làm `visited`: O(1) thêm, cộng call stack O(N) tệ nhất cho DFS, hoặc queue O(N) tệ nhất cho BFS. Không được sửa input thì thêm `boolean[R][C]`.

| Cách | Time | Space | Ghi chú |
| --- | --- | --- | --- |
| Flood fill lại ở mỗi cell, so đảo trùng | O(N²) | O(N) | 300 × 300 là 8,1·10⁹ bước |
| Flood fill + đánh dấu, DFS recursive | O(N) | O(N) call stack | ngắn nhất, có thể tràn stack |
| Flood fill + đánh dấu, BFS | O(N) | O(N) queue | không lo tràn stack |
| Union-Find trên cell | O(N·α(N)) | O(N) | hợp khi đất được thêm dần (Number of Islands II) |

## Các dạng {#variants}

### Đếm vùng {#count-regions}

**Dấu hiệu:** đếm đảo, vùng, nhóm cell liền nhau; tô lại một vùng.

**Khác template gốc:** template chính là dạng này.

- Flood Fill: tô lại vùng chứa `(sr, sc)`: điều kiện dừng là "khác màu cũ", gán màu mới thay cho `'0'`. Nếu màu mới **bằng** màu cũ thì trả về ngay, nếu không flood fill không bao giờ thấy cell "đã tô" và gọi mãi.
- Count Sub Islands: đánh chìm từng đảo của `grid2`, đồng thời kiểm tra mọi cell của nó là đất trong `grid1`. Phải đánh chìm **hết** đảo dù đã thấy một cell sai (dùng `ok &= sub(...)`, không dùng `&&` vì nó dừng sớm), nếu không phần còn lại của đảo bị đếm thành đảo mới.

### Diện tích vùng {#region-size}

**Dấu hiệu:** vùng lớn nhất, kích thước từng vùng.

**Khác template gốc:** hàm flood fill trả về số cell nó đánh chìm.

```java
int area(int[][] g, int r, int c) {
    if (r < 0 || r >= g.length || c < 0 || c >= g[0].length || g[r][c] != 1) return 0;
    g[r][c] = 0;
    int a = 1;
    for (int[] d : DIRS) a += area(g, r + d[0], c + d[1]);
    return a;
}
```

Grid ví dụ có diện tích 3, 3, 1, 1: Max Area of Island là 3. Connected Cells in a Grid (HackerRank) nối cả 8 hướng: cùng grid đó, `(1,3)` và `(2,2)` chạm góc nên nhập vào một vùng, diện tích thành 3, 4, 1 và đáp án là 4. Making A Large Island: gán mỗi đảo một nhãn và lưu diện tích theo nhãn; với mỗi cell nước, cộng diện tích các đảo **khác nhau** kề nó (dùng `Set` nhãn để không cộng một đảo hai lần) cộng 1.

### Flood fill từ biên vào {#from-border}

**Dấu hiệu:** vùng **không chạm biên**, bị bao kín, nước **chảy ra biển**.

**Khác template gốc:** đừng flood fill từ trong ra, vì lúc đó chưa biết vùng có chạm biên không. Flood fill từ **mọi cell trên biên** vào trong, đánh dấu các cell "thoát ra được"; phần còn lại là đáp án.

```java
for (int r = 0; r < R; r++) { keep(b, r, 0); keep(b, r, C - 1); }
for (int c = 0; c < C; c++) { keep(b, 0, c); keep(b, R - 1, c); }
// then: marked cells stay, the rest flip
```

Surrounded Regions lật mọi vùng `O` bị `X` bao kín:

```text
X X X X X       X X X X X
X O O X X       X X X X X
X X O X O   →   X X X X O
X X X X O       X X X X O
```

Hai cell `O` ở cột cuối nối với biên nên giữ nguyên; ba cell `O` bên trong bị lật. Number of Enclaves đếm cell đất còn lại sau khi đánh chìm từ biên. Pacific Atlantic Water Flow chạy hai lần từ hai cạnh biển, đi **ngược dòng** (sang cell cao hơn hoặc bằng), lấy giao: heights `[[1,2,3],[8,9,4],[7,6,5]]` cho mọi cell trừ `(0,0)` và `(0,1)`.

### Multi-source BFS {#multi-source}

**Dấu hiệu:** nhiều điểm cùng lan ra một lúc; "sau bao nhiêu phút"; khoảng cách từ mỗi cell tới điểm **gần nhất** trong một tập.

**Khác template gốc:** đưa **mọi** source vào queue ngay từ đầu, rồi BFS theo level; mỗi level là một bước thời gian.

```java
for (int r = 0; r < R; r++)
    for (int c = 0; c < C; c++)
        if (g[r][c] == 2) queue.offer(new int[]{r, c});   // every source at time 0
int minutes = 0;
while (!queue.isEmpty() && fresh > 0) {
    minutes++;
    for (int size = queue.size(); size > 0; size--) { /* rot the neighbors, fresh-- */ }
}
```

Rotting Oranges, cam thối `2`, cam tươi `1`, trống `0`:

```text
phút 0       phút 1       phút 2       phút 3
2 1 1 1 0    2 2 1 1 0    2 2 2 1 0    2 2 2 2 0
1 1 0 1 1    2 1 0 1 2    2 2 0 2 2    2 2 0 2 2
0 1 1 1 2    0 1 1 2 2    0 1 2 2 2    0 2 2 2 2

phút 0: queue = (0,0) (2,4), 10 quả tươi
phút 1: thối thêm (1,0) (0,1) (1,4) (2,3), còn 6
phút 2: thối thêm (1,1) (0,2) (1,3) (2,2), còn 2
phút 3: thối thêm (2,1) (0,3), còn 0  → đáp án 3
```

Vì sao đúng: thêm một "siêu source" ảo nối với mọi quả thối; BFS từ siêu source cho khoảng cách lệch đúng 1 so với "khoảng cách tới quả thối gần nhất", và đưa mọi source vào queue từ đầu chính là bước đầu tiên của BFS đó. Chạy BFS riêng từ từng source rồi lấy min thì tốn (số source) × N, tệ nhất O(N²). Walls and Gates và 01 Matrix cùng khuôn (source là các gate, các cell `0`); 01 Matrix `[[0,0,0],[0,1,0],[1,1,1]]` cho `[[0,0,0],[0,1,0],[1,2,1]]`. Shortest Bridge: flood fill đảo thứ nhất để lấy toàn bộ cell của nó làm source, rồi BFS theo level tới khi chạm đảo thứ hai.

### Tìm đường trong maze (dạng phụ) {#maze-path}

Count Luck (HackerRank): khu rừng có đúng một đường từ `M` tới `*`; đếm số cell trên đường đó mà ở đó có hơn một hướng đi được. Cần **giữ path** đang đi: DFS thêm cell vào path khi đi xuống, bỏ ra khi quay lại vì ngõ cụt, rồi đếm trên path tìm được. Kỹ thuật giữ và hoàn tác path là backtracking, được dạy kỹ ở pattern Backtracking; phần đếm vùng ở bài này không cần nó.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| input là grid, cell nối với cell kề trên / dưới / trái / phải | graph ẩn, neighbor từ `DIRS` |
| đếm đảo / vùng, tô lại một vùng | đếm vùng |
| vùng lớn nhất, kích thước vùng | flood fill trả về diện tích |
| "không chạm biên", "bị bao kín", "chảy ra biển" | flood fill từ biên vào |
| nhiều điểm cùng lan, "sau bao nhiêu phút", "tới điểm gần nhất" | multi-source BFS |
| đường đi **ngắn nhất** từ một cell tới một cell | không phải bài này: BFS shortest path |
| cell đất được thêm dần, hỏi số đảo sau mỗi lần | Union-Find |

| | Flood fill DFS | Flood fill BFS | Multi-source BFS |
| --- | --- | --- | --- |
| Cấu trúc | recursion | queue | queue, nhiều source |
| Đúng cho | đếm / đo / đánh dấu vùng | đếm / đo / đánh dấu vùng | khoảng cách, thời gian lan |
| Space tệ nhất | O(N) call stack | O(N) queue | O(N) queue |
| Dùng nhầm | hỏi khoảng cách: DFS không cho số bước ít nhất | | chạy BFS riêng từng source: O(N²) |

## Lỗi thường gặp {#pitfalls}

- **`StackOverflowError` hoặc lặp mãi** → đánh dấu cell **sau** khi gọi sang neighbor → ghi `'0'` (hay màu mới) trước khi gọi tiếp (Number of Islands).
- **Flood Fill chạy mãi** → màu mới bằng màu cũ, điều kiện dừng "khác màu cũ" không bao giờ đúng → trả về ngay khi hai màu bằng nhau (Flood Fill).
- **Đếm sai sub island** → dừng flood fill ngay khi thấy một cell không khớp, phần còn lại của đảo bị đếm lại → đánh chìm hết rồi mới kết luận (Count Sub Islands).
- **Đếm thừa vùng ở góc** → đề cho 8 hướng mà `DIRS` chỉ có 4, hoặc ngược lại → đọc kỹ đề, thêm 4 hướng chéo khi cần (Connected Cells in a Grid).
- **Sai ở vùng chạm biên** → flood fill từ trong ra và cố quyết định "có chạm biên không" giữa chừng → flood fill từ biên vào (Surrounded Regions, Pacific Atlantic Water Flow).
- **Kết quả lớn hơn đúng** → BFS riêng từng quả thối rồi cộng dồn, hoặc tăng `minutes` cả ở level cuối không làm thối thêm quả nào → đưa mọi source vào từ đầu, dừng khi `fresh == 0` (Rotting Oranges).
- **Quên trường hợp không làm được** → còn cam tươi không với tới: phải trả -1 (Rotting Oranges); `[[2,1,1],[0,1,1],[1,0,1]]` cho -1.

## Tự kiểm tra {#self-check}

```quiz
q: Vòng quét gặp cell `'1'` ở `(2,2)`. Vì sao chắc chắn đó là một đảo mới?
- Vì `(2,2)` nằm giữa grid
- Vì nếu nó nối với một đảo đã đếm, nó đã bị đánh chìm cùng đảo đó *
- Vì nó không có neighbor nào
why: Theo bổ đề flood fill, đánh chìm một đảo là đánh chìm mọi cell của nó. `(2,2)` còn `'1'` nên không thuộc đảo nào đã đếm.
q: Đổi cell thành `'0'` **sau** khi đã gọi `sink` sang 4 hướng thì sao?
- Vẫn đúng, chỉ chậm hơn
- `(0,0)` gọi `(1,0)`, `(1,0)` gọi lại `(0,0)` vẫn còn `'1'`, cứ thế tới `StackOverflowError` *
- Đếm thiếu một đảo
why: Điều kiện dừng dựa vào cell đã bị đánh dấu. Chưa đánh dấu thì hai cell kề nhau gọi qua gọi lại nhau mãi.
q: Grid ví dụ (`11001/10011/00100/00001`) có diện tích các đảo là 3, 3, 1, 1. Nếu đề cho nối **8 hướng** thì vùng lớn nhất có bao nhiêu cell?
- 3
- 4 *
- 5
why: `(2,2)` chạm góc với `(1,3)`, nên nhập vào đảo `{(0,4), (1,4), (1,3)}` thành 4 cell. `(3,4)` chỉ kề `(2,4)` (nước) và chạm góc `(2,3)` (nước), vẫn đứng riêng.
q: Rotting Oranges: vì sao đưa mọi quả thối vào queue ngay từ đầu?
- Để code ngắn hơn
- Để queue xử lý hết các cell của phút d trước phút d + 1, đúng như mọi source cùng lan một lúc *
- Vì BFS chỉ chạy được với nhiều source
why: Tương đương BFS từ một siêu source ảo nối với mọi quả thối: các level của BFS đó là các phút. Chạy riêng từng source thì tốn O(số source × N).
q: Đề hỏi số cell đất không thể đi ra biên. Cách nào đúng và gọn nhất?
- Flood fill từ mỗi cell đất, kiểm tra có chạm biên không
- Flood fill từ mọi cell đất trên biên, đếm cell đất còn lại *
- BFS shortest path từ mỗi cell tới biên
why: Cell thoát ra được là cell nối với biên; đánh dấu chúng một lần từ biên vào (O(N)), phần còn lại là đáp án (Number of Enclaves).
```

# Thực hành {#practice}

## Bài mẫu: Number of Islands {#worked-example}

**Đề (tóm tắt).** Grid `R × C` gồm `'1'` (đất) và `'0'` (nước), `R, C ≤ 300`. Đảo là nhóm cell đất nối theo 4 hướng; ngoài grid là nước. Đếm số đảo.

**Phân tích.** Đếm nhóm cell liền nhau: dạng **Đếm vùng**, dùng nguyên template. Được phép sửa grid nên dùng chính grid làm `visited`.

**Dry run** trên grid ví dụ. Thứ tự đánh chìm là của DFS recursive thử 4 hướng theo thứ tự xuống, lên, phải, trái.

```text
quét tới  việc làm            các cell bị đánh chìm, theo thứ tự
(0,0)     đất: count = 1      (0,0) (1,0) (0,1)
(0,4)     đất: count = 2      (0,4) (1,4) (1,3)
(2,2)     đất: count = 3      (2,2)
(3,4)     đất: count = 4      (3,4)
cell khác: nước hoặc đã chìm → bỏ qua
kết quả: 4 đảo
```

Từ `(0,0)`: đi xuống `(1,0)`; từ `(1,0)` cả 4 hướng đều là nước, đã chìm hoặc ngoài grid; quay lại `(0,0)`, đi lên (ngoài grid), sang phải `(0,1)`. Grid sau mỗi lần flood fill (code thật ghi `'0'`; ở đây vẽ `#` cho dễ phân biệt với nước):

```text
ban đầu     sau đảo 1   sau đảo 2   sau đảo 3   sau đảo 4
1 1 0 0 1   # # 0 0 1   # # 0 0 #   # # 0 0 #   # # 0 0 #
1 0 0 1 1   # 0 0 1 1   # 0 0 # #   # 0 0 # #   # 0 0 # #
0 0 1 0 0   0 0 1 0 0   0 0 1 0 0   0 0 # 0 0   0 0 # 0 0
0 0 0 0 1   0 0 0 0 1   0 0 0 0 1   0 0 0 0 1   0 0 0 0 #
```

Khi vòng quét tới `(0,1)`, cell đó đã là `'0'` nên bị bỏ qua: đảo 1 không bị đếm lại.

**Code.**

```java
class Solution {
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int numIslands(char[][] grid) {
        int count = 0;
        for (int r = 0; r < grid.length; r++)
            for (int c = 0; c < grid[0].length; c++)
                if (grid[r][c] == '1') {
                    count++;
                    sink(grid, r, c);
                }
        return count;
    }

    private void sink(char[][] grid, int r, int c) {
        if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length) return;
        if (grid[r][c] != '1') return;
        grid[r][c] = '0';
        for (int[] d : DIRS) sink(grid, r + d[0], c + d[1]);
    }
}
```

**Độ phức tạp.** O(R·C) time: 20 cell được quét, 8 cell đất bị đánh chìm, mỗi cell 4 lời gọi. Space O(R·C) call stack tệ nhất; với 300 × 300 vẫn chạy được trên LeetCode, nhưng an toàn hơn thì dùng `sinkBfs`.

**Edge case.**

- Toàn nước: 0. Toàn đất: 1, flood fill một lần đi hết grid.
- Grid một hàng hoặc một cột: kiểm tra biên vẫn đúng nhờ so `r`, `c` với `grid.length`, `grid[0].length`.
- Hai cell đất chỉ chạm góc: hai đảo, vì `DIRS` không có hướng chéo.
- Không được sửa input: dùng `boolean[R][C] visited`.

## Luyện template {#template-drill}

```parsons
title: Count islands with flood fill
---
int count = 0;
for (int r = 0; r < grid.length; r++)
    for (int c = 0; c < grid[0].length; c++)
        if (grid[r][c] == '1') {
            count++;                           // @key
            sink(grid, r, c);
        }
return count;

void sink(char[][] grid, int r, int c) {
    if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length) return;
    if (grid[r][c] != '1') return;             // @key
    grid[r][c] = '0';                          // @key
    for (int[] d : DIRS) sink(grid, r + d[0], c + d[1]);   // @key
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chương 22 "Elementary Graph Algorithms": mục 22.2 "Breadth-first search" và 22.3 "Depth-first search"; grid là graph mà adjacency list được tính từ toạ độ.
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 4.1 "Undirected Graphs": `CC` (connected components) và chương trình `Maze`. Trang sách: [algs4.cs.princeton.edu/41graph](https://algs4.cs.princeton.edu/41graph/).
- cp-algorithms, [Finding Connected Components](https://cp-algorithms.com/graph/search-for-connected-components.html) và [Breadth-first search](https://cp-algorithms.com/graph/breadth-first-search.html) (phần ứng dụng: shortest path trên graph không weight, connected component bằng BFS).
- [USACO Guide: Flood Fill](https://usaco.guide/silver/flood-fill): flood fill trên grid, cả bản recursive và bản dùng stack.
- [LeetCode study plan: Graph Theory](https://leetcode.com/studyplan/graph-theory/): bộ bài luyện theo thứ tự.
