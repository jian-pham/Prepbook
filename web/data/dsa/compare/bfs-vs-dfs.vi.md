---
items: p3-graph, p3-bfs-path
---
# BFS vs DFS

Cả hai thăm mọi vertex tới được từ nguồn trong O(V + E), và với nhiều bài (có path không, đếm connected component) dùng cái nào cũng đúng. Chúng khác nhau ở **thứ tự** gặp vertex: BFS gặp theo khoảng cách (số edge) tăng dần, DFS đi sâu hết một nhánh rồi mới quay lại. Bài nào cần thứ tự đó thì chỉ một trong hai làm được.

## Tóm tắt

| Tiêu chí | BFS | DFS |
| --- | --- | --- |
| Dùng khi | Shortest path tính theo **số edge** (graph hay grid không có weight), duyệt theo level, lan ra từ nhiều nguồn cùng lúc | Đi hết một nhánh: connected component, phát hiện cycle, topological order, liệt kê mọi path, backtracking |
| Invariant / tính chất then chốt | Queue chỉ chứa vertex có khoảng cách `d` rồi tới `d + 1`, theo đúng thứ tự đó; vertex gặp lần đầu đã có khoảng cách ngắn nhất | Recursion stack luôn là **một path** từ nguồn tới vertex hiện tại; edge tới một vertex còn trên stack là cycle (directed graph) |
| Time | O(V + E) | O(V + E) |
| Space | O(V): queue có thể chứa cả một level rộng | O(V): visited, cộng recursion depth tới O(V) |

## Dấu hiệu phân biệt

| Dấu hiệu trong đề | Chọn | Vì sao |
| --- | --- | --- |
| "Ít bước nhất", "shortest path", "minimum number of moves", graph / grid không có weight | BFS | Gặp lần đầu là khoảng cách ngắn nhất |
| Edge có weight 0 hoặc 1 | 0-1 BFS (deque) | BFS thường chỉ đúng khi mọi edge dài như nhau |
| Edge có weight dương khác nhau | Dijkstra | BFS đếm số edge, không cộng weight |
| "Có path không", "đếm số đảo / số connected component" | Cả hai; DFS thường ngắn hơn | Chỉ cần thăm hết, thứ tự không quan trọng |
| "Liệt kê mọi path", "mọi cấu hình" | DFS / backtracking | Stack giữ path hiện tại, O(depth) space |
| Cycle trong directed graph, topological order | DFS (ba trạng thái màu) hoặc Kahn (BFS theo in-degree) | Edge tới vertex còn trên stack là cycle |
| Mỗi cấu hình (khoá số, một từ) là một vertex, hỏi số bước biến đổi ít nhất | BFS trên graph các cấu hình | Mỗi phép biến đổi là một edge weight 1 |
| Grid hay path rất dài (từ 10⁵ vertex) trong Java | BFS, hoặc DFS với stack tự quản lý | Recursion quá sâu gây `StackOverflowError` |

## Một bài, hai cách

### Bài: Shortest Path in Binary Matrix

Đề (tóm tắt): grid `n × n` gồm 0 (đi được) và 1 (bị chặn); đi từ cell trên trái tới cell dưới phải, mỗi bước sang một trong 8 cell kề (kể cả đường chéo); trả về số cell của shortest path, hoặc -1 nếu không có path.

**Cách đúng: BFS.** Mỗi cell là một vertex, mỗi bước là một edge weight 1, nên BFS gặp cell đích lần đầu chính là lúc đi ít bước nhất.

```java
static final int[][] DIRS = {{-1, -1}, {-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, -1}, {1, 0}, {1, 1}};

static int shortestPathBinaryMatrix(int[][] grid) {
    int n = grid.length;
    if (grid[0][0] == 1 || grid[n - 1][n - 1] == 1) return -1;
    int[][] dist = new int[n][n];              // cells on the path so far; 0: not seen yet
    Deque<int[]> queue = new ArrayDeque<>();
    dist[0][0] = 1;
    queue.add(new int[] {0, 0});
    while (!queue.isEmpty()) {
        int[] cell = queue.poll();
        int r = cell[0], c = cell[1];
        if (r == n - 1 && c == n - 1) return dist[r][c];
        for (int[] d : DIRS) {
            int nr = r + d[0], nc = c + d[1];
            if (nr < 0 || nc < 0 || nr >= n || nc >= n) continue;
            if (grid[nr][nc] == 1 || dist[nr][nc] != 0) continue;
            dist[nr][nc] = dist[r][c] + 1;     // mark when pushed, not when polled
            queue.add(new int[] {nr, nc});
        }
    }
    return -1;
}
```

Đánh dấu một cell ngay lúc **cho vào** queue: nếu đợi tới lúc lấy ra, cell đó có thể được nhiều neighbor cho vào queue nhiều lần. Mỗi cell vào queue nhiều nhất một lần, mỗi cell có 8 neighbor: time O(n²), space O(n²).

**Cách sai: DFS.** Cùng code nhưng đi bằng recursion, dừng ở path đầu tiên tới đích:

```java
// WRONG: returns the first path found, not the shortest
static int dfsPath(int[][] grid, int r, int c, int len, boolean[][] seen) {
    int n = grid.length;
    seen[r][c] = true;
    if (r == n - 1 && c == n - 1) return len;
    for (int[] d : DIRS) {
        int nr = r + d[0], nc = c + d[1];
        if (nr < 0 || nc < 0 || nr >= n || nc >= n) continue;
        if (grid[nr][nc] == 1 || seen[nr][nc]) continue;
        int found = dfsPath(grid, nr, nc, len + 1, seen);
        if (found != -1) return found;
    }
    return -1;
}
```

Phản ví dụ: grid 3 × 3 toàn số 0, gọi `dfsPath(grid, 0, 0, 1, seen)`. BFS trả về 3: (0,0) → (1,1) → (2,2). DFS, với thứ tự hướng như `DIRS`, đi (0,0) → (0,1) → (0,2) → (1,1) → (1,0) → (2,0) → (2,1) → (1,2) → (2,2) và trả về 9: nó qua mọi cell. Lý do gốc: DFS đánh dấu một vertex theo path **đầu tiên** tới nó, mà path đó có thể dài; ở đây (1,1) bị đánh dấu ở bước thứ 4 thay vì bước thứ 2. Bỏ đánh dấu để thử mọi path thì đúng, nhưng số path tăng theo cấp số mũ.

Cùng hiện tượng trên một graph nhỏ: 4 vertex, các edge 0–1, 1–2, 2–3, 0–3, với `adj[0] = [1, 3]`. DFS từ 0 đi 0 → 1 → 2 → 3 và ghi depth của vertex 3 là 3; BFS cho khoảng cách 1 (edge 0–3).

**Khi DFS hợp hơn:** All Paths From Source to Target (liệt kê mọi path trong một DAG). DFS giữ một path hiện tại, thêm vertex khi đi xuống, bỏ khi quay lên: O(depth) space ngoài output. BFS phải lưu nguyên một path cho mỗi phần tử trong queue.

## Bài để luyện phân biệt

- **Find if Path Exists in Graph** (Graph · Easy): chỉ hỏi có hay không → cả hai đều đúng; viết cả hai cách.
- **All Paths From Source to Target** (Graph · Medium): liệt kê mọi path → DFS / backtracking.
- **Shortest Path in Binary Matrix** (BFS shortest path · Medium): bài ở trên.
- **Open the Lock** (BFS shortest path · Medium): mỗi trạng thái của khoá 4 chữ số là một vertex, mỗi lần xoay một bánh là một edge → BFS trên graph các cấu hình.

## Tự kiểm tra

```quiz
q: Grid không có weight, hỏi số bước ít nhất từ A tới B. Chọn gì?
- DFS, dừng ở path đầu tiên tới B
- BFS *
- DFS thử mọi path rồi lấy path ngắn nhất
why: BFS gặp các cell theo khoảng cách tăng dần, nên lần đầu gặp B là ít bước nhất, O(V + E). DFS dừng sớm có thể trả về path dài; DFS thử mọi path thì đúng nhưng tốn time theo cấp số mũ.

q: Graph có các edge 0–1, 1–2, 2–3, 0–3 và `adj[0] = [1, 3]`. DFS từ 0 ghi depth lúc gặp mỗi vertex lần đầu. Vertex 3 nhận giá trị nào?
- 1
- 2
- 3 *
why: DFS đi 0 → 1 → 2 → 3 trước khi quay lại thử edge 0–3, nên vertex 3 đã được đánh dấu ở depth 3. BFS cho khoảng cách 1.

q: Vì sao BFS đánh dấu visited lúc **cho vào** queue chứ không đợi tới lúc lấy ra?
- Để một vertex không vào queue nhiều lần *
- Để BFS chạy giống DFS
- Vì `ArrayDeque` không cho phần tử duplicate
why: Nếu đợi tới lúc lấy ra, trong lúc chờ các neighbor khác lại cho vertex đó vào queue: kết quả vẫn đúng nhưng queue phình ra tới O(E) phần tử.

q: Edge có weight 0 hoặc 1, hỏi tổng weight nhỏ nhất. BFS thường có đúng không?
- Đúng, BFS luôn cho shortest path
- Sai: BFS đếm số edge; cần 0-1 BFS (deque) hoặc Dijkstra *
- Chỉ DFS làm được
why: BFS chỉ đúng khi mọi edge dài như nhau. 0-1 BFS đưa vertex qua edge weight 0 vào đầu deque, qua edge weight 1 vào cuối deque, nên deque vẫn theo khoảng cách tăng dần.

q: Đề yêu cầu liệt kê mọi path từ 0 tới n − 1 trong một DAG. Chọn gì?
- DFS (backtracking): giữ một path hiện tại, thêm khi đi xuống, bỏ khi quay lên *
- BFS, vì BFS tìm shortest path
- Dijkstra
why: Liệt kê mọi path cần đi hết từng nhánh. DFS chỉ giữ một path, O(depth) space; BFS phải lưu nguyên một path cho mỗi phần tử trong queue.
```

## Tài liệu tham khảo

- CLRS (3rd ed.), Chương 22 "Elementary Graph Algorithms": 22.2 "Breadth-first search" (chứng minh BFS cho shortest-path distance), 22.3 "Depth-first search" (thời điểm discovery / finish, phân loại edge), 22.4 "Topological sort".
- cp-algorithms: [Breadth First Search](https://cp-algorithms.com/graph/breadth-first-search.html), [Depth First Search](https://cp-algorithms.com/graph/depth-first-search.html), [0-1 BFS](https://cp-algorithms.com/graph/01_bfs.html).
- VisuAlgo: [Graph Traversal (DFS/BFS)](https://visualgo.net/en/dfsbfs) (có trong tài liệu của mục Graph).
