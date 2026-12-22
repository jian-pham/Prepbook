# Lý thuyết {#theory}

## Bài toán {#problem}

Một **graph** `G = (V, E)` gồm tập **vertex** `V` (còn gọi là node) và tập **edge** `E`, mỗi edge nối hai vertex. Bài này xét graph **undirected**: edge `{u, v}` cho đi được cả `u → v` lẫn `v → u` (riêng Keys and Rooms là directed).

Ký hiệu dùng suốt bài:

- Vertex đánh số `0..n-1`; `V = n` là số vertex, `E = m` là số edge.
- **Neighbor** của `u`: các vertex nối với `u` bằng một edge. **Degree** `deg(u)`: số neighbor; tổng mọi degree bằng `2E`.
- **Adjacency list** `g`: `g.get(u)` là list neighbor của `u`.
- `v` **reachable** từ `u` nếu có path (dãy vertex, hai vertex liên tiếp nối bằng edge) từ `u` tới `v`. Quan hệ này phản xạ, đối xứng, bắc cầu, nên chia `V` thành các lớp rời nhau gọi là **connected component**.

**Bài toán duyệt.** Input: `n` và edge list `edges[i] = [u, v]` (hoặc adjacency matrix). Output: tập vertex reachable từ một vertex, hoặc số connected component, hoặc kích thước từng component. Ràng buộc thường gặp: `V` tới 10⁵, `E` tới 2·10⁵.

**Ví dụ.** `n = 7`, `edges = [[0,1],[0,2],[1,3],[2,3],[4,5]]`:

```text
0 --- 1      4 --- 5      6
|     |
2 --- 3
```

Ba component: `{0, 1, 2, 3}`, `{4, 5}`, `{6}`. Từ 0 tới được 3, không tới được 5.

## Ý tưởng {#idea}

**Brute force.** Mỗi lần cần neighbor của một vertex thì quét lại cả edge list: duyệt `V` vertex, mỗi vertex quét `E` edge, tốn O(V·E). Với `V = 10⁵`, `E = 2·10⁵` là 2·10¹⁰ phép tính, khoảng 200 giây ở 10⁸ phép tính mỗi giây.

**Phần lặp lại** là việc tìm neighbor: cùng một edge bị đọc lại `V` lần. Quét edge list **một lần** để dựng adjacency list (O(V + E)), sau đó neighbor của `u` có sẵn trong `g.get(u)`.

**Quan sát then chốt.** Một lần duyệt (BFS hay DFS) từ `s`, có đánh dấu `visited`, thăm **đúng** component của `s`: nó lan theo mọi edge cho tới khi hết đường, và không bao giờ nhảy qua chỗ không có edge. `visited` còn bảo đảm mỗi vertex chỉ được xử lý một lần, kể cả khi graph có **cycle** (vòng kín như 0 – 1 – 3 – 2 – 0). Vậy chạy duyệt từ mỗi vertex chưa thăm, mỗi lần là một component mới, tổng cộng mỗi vertex và mỗi edge chỉ được xét O(1) lần.

```viz
scene: graph-bfs
input: 0-1 0-2 1-3 2-3 4-5
start: 0
predict: true
```

BFS (Breadth-First Search) dùng **queue**: thăm theo khoảng cách từ `s`. DFS (Depth-First Search) dùng **stack** hoặc recursion: đi sâu một nhánh rồi mới quay lại. Với câu hỏi "tới được không" và "bao nhiêu component", hai cách cho cùng một tập vertex.

## Thuật toán {#algorithm}

1. Dựng adjacency list: mỗi edge `[u, v]` thêm `v` vào `g.get(u)` **và** `u` vào `g.get(v)`.
2. `visited` toàn `false`, `count = 0`.
3. Với mỗi `start` từ 0 tới `n - 1`: nếu `start` đã thăm thì bỏ qua; ngược lại `count++` và duyệt từ `start`:
   1. đánh dấu `start`, đưa vào queue;
   2. trong khi queue còn vertex: lấy `u`; với mỗi neighbor `v` chưa thăm, đánh dấu `v` rồi đưa vào queue.
4. Trả về `count`.

```java
int countComponents(int n, int[][] edges) {
    List<List<Integer>> g = new ArrayList<>();
    for (int i = 0; i < n; i++) g.add(new ArrayList<>());
    for (int[] e : edges) {                    // undirected: add both directions
        g.get(e[0]).add(e[1]);
        g.get(e[1]).add(e[0]);
    }
    boolean[] visited = new boolean[n];
    int count = 0;
    for (int start = 0; start < n; start++) {
        if (visited[start]) continue;          // already in a counted component
        count++;                               // not reached yet: a new component
        Deque<Integer> queue = new ArrayDeque<>();
        queue.offer(start);
        visited[start] = true;                 // mark when pushed
        while (!queue.isEmpty()) {
            int u = queue.poll();
            for (int v : g.get(u)) {
                if (visited[v]) continue;      // reached before: skip
                visited[v] = true;
                queue.offer(v);
            }
        }
    }
    return count;
}
```

DFS recursive cùng tác dụng:

```java
void dfs(List<List<Integer>> g, int u, boolean[] visited) {
    visited[u] = true;                         // mark on entry
    for (int v : g.get(u))
        if (!visited[v]) dfs(g, v, visited);
}
```

## Tính đúng đắn {#correctness}

**Bổ đề.** Duyệt từ `s` đánh dấu đúng tập `R(s)` các vertex reachable từ `s`.

- **Chỉ đánh dấu vertex reachable.** Quy nạp theo thứ tự được đánh dấu: `s` reachable từ chính nó; vertex `v` khác được đánh dấu khi là neighbor của một `u` đã đánh dấu, mà `u` reachable từ `s`, nên `v` cũng reachable (nối thêm edge `u – v`).
- **Không sót vertex reachable.** Giả sử `v ∈ R(s)` mà không được đánh dấu. Lấy path `s = x₀, x₁, ..., xₖ = v` và `xᵢ` là vertex **đầu tiên** trên path chưa được đánh dấu (`i ≥ 1`). `xᵢ₋₁` đã được đánh dấu, nên đã vào queue, rồi được lấy ra, và mọi neighbor của nó, trong đó có `xᵢ`, đều được xét: `xᵢ` bị đánh dấu. Mâu thuẫn.

**Bất biến của vòng `for` ngoài.** Sau khi xét `start = 0..i`: `visited` là hợp của các component chứa ít nhất một vertex trong `0..i`, và `count` bằng số component đó.

- **Khởi tạo** (trước `start = 0`): không component nào, `count = 0`.
- **Duy trì.** Nếu `start` đã thăm thì component của nó đã được đếm, không đổi gì. Nếu chưa thăm thì component của `start` không chứa vertex nào trong `0..start-1` (nếu có, theo bổ đề nó đã được đánh dấu cùng `start`), nên là component mới: `count++` và lần duyệt đánh dấu đúng component đó.
- **Kết thúc.** Sau `start = n - 1`, mọi vertex đã được xét, `count` là số component.

**Vì sao không lặp vô hạn:** mỗi vertex được đánh dấu trước khi vào queue và không bao giờ được đưa vào lần hai.

## Độ phức tạp {#complexity}

- **Time O(V + E).** Dựng adjacency list O(V + E). Mỗi vertex vào queue một lần; khi lấy `u` ra, vòng `for` đi `deg(u)` neighbor, cộng lại `Σ deg(u) = 2E`. Vòng `for` ngoài thêm O(V).
- **Space O(V + E)** cho adjacency list, O(V) cho `visited` và queue. DFS recursive dùng call stack sâu tới O(V): graph là một chain 10⁵ vertex dễ `StackOverflowError`, khi đó dùng stack tự quản lý.

| Cách | Time | Space | Ghi chú |
| --- | --- | --- | --- |
| Quét edge list mỗi lần tìm neighbor | O(V·E) | O(V) | edge bị đọc lại `V` lần |
| Adjacency matrix `V × V` | O(V²) | O(V²) | hợp khi input đã là matrix (Number of Provinces) |
| Adjacency list + BFS / DFS | O(V + E) | O(V + E) | mặc định |
| Union-Find | O((V + E)·α(V)) | O(V) | khi edge đến dần và hỏi "đã nối chưa" xen kẽ |

`α` là hàm Ackermann ngược, không quá 4 với mọi `V` thực tế.

## Các dạng {#variants}

### Đếm và đo connected component {#components}

**Dấu hiệu:** "bao nhiêu nhóm / tỉnh / mạng", kích thước từng nhóm, chi phí tính theo từng nhóm.

**Khác template gốc:** template chính là dạng này. Muốn kích thước thì đếm số vertex lấy ra trong mỗi lần duyệt.

- Number of Provinces: input là adjacency matrix `isConnected`, neighbor của `u` là mọi `v` có `isConnected[u][v] == 1`: O(n²).
- Journey to the Moon: số cặp phi hành gia khác quốc gia = tổng số cặp − số cặp cùng component, tính bằng `long`. `n = 5`, cặp `[[0,1],[2,3],[0,4]]`: component có kích thước 3 và 2, đáp án `10 - 3 - 1 = 6`.
- Roads and Libraries: mỗi component kích thước `k` tốn `min(cLib·k, cLib + cRoad·(k - 1))`: hoặc thư viện ở mọi thành phố, hoặc một thư viện và một spanning tree `k - 1` con đường.

### Có path từ A tới B {#reachability}

**Dấu hiệu:** "có path từ `source` tới `destination` không", "thăm được hết không", "từ phòng 0 mở được mọi phòng không".

**Khác template gốc:** chỉ duyệt từ **một** `start`, dừng sớm khi gặp đích.

```java
int u = queue.poll();
if (u == destination) return true;             // stop early
```

Ví dụ ở đầu bài: từ 0 tới được 3, không tới được 5. Keys and Rooms là directed graph (chìa khoá trong phòng `u` mở phòng `v`: edge `u → v`): duyệt từ phòng 0 rồi so số phòng đã thăm với `n`. `[[1],[2],[3],[]]` thăm đủ; `[[1,3],[3,0,1],[2],[0]]` thì không, vì chìa của phòng 2 nằm trong chính phòng 2.

```viz
scene: graph-dfs
input: 0-1 0-2 1-3 2-3 4-5
start: 0
predict: true
```

### Tree cho bằng edge list {#tree-edges}

**Dấu hiệu:** "n node, n − 1 edge", "is this a valid tree", tree tổng quát (không phải binary tree) cho bằng edge list.

**Khác template gốc:**

- Kiểm tra tree: undirected graph `n` vertex là tree khi và chỉ khi nó connected **và** có đúng `n - 1` edge (tương đương: connected và không có cycle). Đếm edge trước, rồi duyệt từ 0 xem thăm đủ `n` vertex. Với `n = 4`: `[[0,1],[0,2],[1,3]]` là tree; `[[0,1],[1,2],[2,0]]` cũng 3 edge nhưng có cycle và vertex 3 bị lẻ ra.
- Duyệt tree: thay `visited` bằng tham số `parent`, vì trong tree cách duy nhất quay lại vertex cũ là đi ngược lên parent. Kết hợp với bottom-up (xem Tree DFS):

```java
int size(List<List<Integer>> g, int u, int parent) {
    int s = 1;
    for (int v : g.get(u)) {
        if (v == parent) continue;             // the only way back in a tree
        s += size(g, v, u);
    }
    if (parent != -1 && s % 2 == 0) cuts++;   // Even Tree: cut the edge to the parent
    return s;
}
```

Even Tree: subtree (trừ cả tree) có số vertex chẵn thì cắt được edge lên parent. Minimum Time to Collect All Apples in a Tree: mỗi edge dẫn vào một subtree có táo được đi hai lần (xuống và lên), cộng 2.

### Bipartite: tô hai màu {#bipartite}

**Dấu hiệu:** chia vertex thành hai nhóm sao cho mỗi edge nối hai nhóm khác nhau: "hai đội", "không ghét nhau trong cùng nhóm".

**Khác template gốc:** thay `visited` bằng `color` (0: chưa tô, 1 và -1: hai phía). Neighbor chưa tô nhận màu ngược với `u`; neighbor **cùng màu** với `u` thì không bipartite.

```java
if (color[v] == 0) { color[v] = -color[u]; queue.offer(v); }
else if (color[v] == color[u]) return false;   // same side: an odd cycle
```

Graph là bipartite khi và chỉ khi không có cycle độ dài lẻ. Cycle 4 vertex 0 – 1 – 2 – 3 – 0 tô được (`{0, 2}` và `{1, 3}`); tam giác 0 – 1 – 2 thì không. Phải chạy cho **mọi** component. Possible Bipartition: dựng graph từ các cặp "ghét nhau" (đánh số từ 1) rồi kiểm tra như trên.

### Sao chép graph {#clone}

**Dấu hiệu:** deep copy một graph cho bằng object `Node` có `neighbors`, có thể có cycle.

**Khác template gốc:** `Map<Node, Node>` từ vertex cũ sang bản sao đóng vai `visited`. Đưa bản sao vào map **trước** khi đi sang neighbor:

```java
if (copies.containsKey(node)) return copies.get(node);   // copied already: reuse
Node copy = new Node(node.val);
copies.put(node, copy);                        // register BEFORE the neighbors
for (Node nb : node.neighbors) copy.neighbors.add(cloneGraph(nb));
```

Đi theo cycle 0 – 1 – 3 – 2 rồi quay về 0, ta thấy 0 đã có bản sao và dùng lại nó, thay vì sao chép mãi.

### Liệt kê mọi path (dạng phụ) {#all-paths}

All Paths From Source to Target hỏi **mọi** path từ 0 tới `n - 1` trong một DAG (directed, không cycle), không phải tập vertex reachable. Không dùng `visited` chung, vì một vertex nằm trên nhiều path; thay vào đó giữ `path` hiện tại, thêm vertex khi đi xuống, bỏ ra khi quay lên, và chép `new ArrayList<>(path)` khi tới đích. `[[1,2],[3],[3],[]]` cho `[[0,1,3],[0,2,3]]`. Kỹ thuật này là backtracking, được dạy kỹ ở pattern Backtracking.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| `edges[i] = [u, v]`, `isConnected[i][j]`, "nối với", "là bạn của" | graph: dựng adjacency list |
| bao nhiêu nhóm, kích thước nhóm | đếm component |
| từ A tới được B không, thăm được hết không | duyệt từ một vertex |
| n vertex, n − 1 edge, "valid tree" | tree cho bằng edge list |
| chia hai nhóm, mỗi edge nối hai nhóm khác nhau | bipartite, tô hai màu |
| deep copy graph có cycle | map cũ → mới làm `visited` |
| **ít bước nhất** từ A tới B | không phải bài này: BFS shortest path |
| edge đến dần, hỏi "đã nối chưa" xen kẽ | Union-Find |
| directed, có thứ tự phụ thuộc, phát hiện cycle có hướng | Topological Sort |

| | BFS | DFS | Union-Find |
| --- | --- | --- | --- |
| Cấu trúc | queue | stack / recursion | array `parent` |
| Thứ tự thăm | theo khoảng cách từ `start` | theo nhánh | không duyệt |
| Shortest path (unweighted) | có | không | không |
| Component, reachability | có | có | có |
| Hợp nhất khi | cần khoảng cách | cần parent, subtree, backtracking | edge thêm dần, query xen kẽ |

## Lỗi thường gặp {#pitfalls}

- **Thiếu vertex khi duyệt** → undirected nhưng chỉ thêm `u → v`: với ví dụ ở đầu bài, duyệt từ 3 chỉ thăm `{3}` → thêm cả hai chiều (Find if Path Exists in Graph).
- **Queue phình to, TLE** → đánh dấu `visited` lúc **lấy ra** thay vì lúc đưa vào: một vertex bị đưa vào nhiều lần từ nhiều neighbor → đánh dấu ngay khi `offer` (Number of Connected Components in an Undirected Graph).
- **Lặp vô hạn** → không có `visited` trên graph có cycle: queue `[1, 2]`, `[2, 0, 3]`, `[0, 3, 0, 3]`... không bao giờ rỗng → luôn có `visited` (Number of Provinces).
- **Nhận forest là tree** → chỉ kiểm tra không có cycle, hoặc chỉ kiểm tra connected → cần cả `n - 1` edge **và** connected (Graph Valid Tree).
- **Bipartite sai trên graph rời rạc** → chỉ tô màu từ vertex 0 → lặp qua mọi vertex chưa tô (Is Graph Bipartite?).
- **Recursion vô hạn hoặc hai bản sao cho một vertex** → đưa bản sao vào map **sau** khi đi sang neighbor → `put` trước rồi mới duyệt (Clone Graph).
- **Đáp án tràn `int`** → số cặp tới khoảng 5·10⁹ → tính bằng `long` (Journey to the Moon, Roads and Libraries).

## Tự kiểm tra {#self-check}

```quiz
q: Vòng `for` ngoài gặp vertex 4 chưa thăm. Vì sao chắc chắn 4 thuộc một component mới?
- Vì 4 lớn hơn 3
- Vì nếu 4 cùng component với một vertex đã xét, lần duyệt từ vertex đó đã đánh dấu 4 *
- Vì 4 có degree 1
why: Theo bổ đề, duyệt từ `s` đánh dấu mọi vertex reachable từ `s`. 4 chưa được đánh dấu nên không reachable từ 0, 1, 2, 3: component của nó chưa được đếm.
q: Time của BFS trên adjacency list là bao nhiêu, và vì sao?
- O(V·E): mỗi vertex xét mọi edge
- O(V + E): mỗi vertex vào queue một lần, mỗi list neighbor được đọc một lần, tổng độ dài các list là 2E *
- O(V log V): vì dùng queue
why: Khi lấy `u` ra, vòng lặp đi `deg(u)` neighbor; cộng mọi `u` được `Σ deg(u) = 2E`, thêm O(V) cho các vertex.
q: Graph 4 vertex, edges `[[0,1],[1,2],[2,0]]`. Đây có phải tree không?
- Có, vì có đúng 3 = n − 1 edge
- Không: có cycle 0 – 1 – 2 và vertex 3 không nối với ai *
- Có, vì connected
why: Tree cần cả `n - 1` edge **và** connected. Duyệt từ 0 chỉ thăm 3 trên 4 vertex.
q: Khi nào graph **không** tô được hai màu?
- Khi có cycle bất kỳ
- Khi có cycle độ dài lẻ *
- Khi có vertex degree lớn hơn 2
why: Đi dọc một cycle, màu đổi ở mỗi edge; cycle lẻ quay về vertex đầu với màu ngược lại, mâu thuẫn. Cycle chẵn (như hình vuông) vẫn tô được.
q: Đề hỏi số bước ít nhất từ vertex 0 tới vertex 5 trong graph không có weight. Dùng gì?
- DFS, vì nó đi sâu tới đích nhanh hơn
- BFS: nó thăm vertex theo khoảng cách, lần đầu chạm tới là ngắn nhất *
- Union-Find
why: DFS chỉ biết **có** path. BFS lấy vertex ra theo khoảng cách tăng dần, nên khoảng cách lúc lần đầu chạm tới là ngắn nhất (pattern BFS shortest path).
```

# Thực hành {#practice}

## Bài mẫu: Number of Connected Components in an Undirected Graph {#worked-example}

**Đề (tóm tắt).** Cho `n` vertex đánh số `0..n-1` và edge list `edges` của một undirected graph. Trả về số connected component. `n` tới 2000, `edges` tới 5000.

**Phân tích.** Câu hỏi "bao nhiêu nhóm" trên undirected graph cho bằng edge list: dạng **Đếm connected component**. Dựng adjacency list, rồi duyệt từ mỗi vertex chưa thăm.

Input mẫu: `n = 7`, `edges = [[0,1],[0,2],[1,3],[2,3],[4,5]]`. Adjacency list:

```text
0: [1, 2]
1: [0, 3]
2: [0, 3]
3: [1, 2]
4: [5]
5: [4]
6: []
```

**Dry run.** "mới" là vertex chưa thăm: đánh dấu rồi đưa vào cuối queue; "bỏ qua" là vertex đã thăm.

```text
start = 0: chưa thăm → count = 1, đưa 0 vào queue
  lấy  xét neighbor        queue    visited
  0    1 mới, 2 mới        [1, 2]   {0, 1, 2}
  1    0 bỏ qua, 3 mới     [2, 3]   {0, 1, 2, 3}
  2    0 bỏ qua, 3 bỏ qua  [3]      {0, 1, 2, 3}
  3    1 bỏ qua, 2 bỏ qua  []       {0, 1, 2, 3}
start = 1, 2, 3: đã thăm → bỏ qua
start = 4: chưa thăm → count = 2, đưa 4 vào queue
  4    5 mới               [5]      {0, 1, 2, 3, 4, 5}
  5    4 bỏ qua            []       {0, 1, 2, 3, 4, 5}
start = 5: đã thăm → bỏ qua
start = 6: chưa thăm → count = 3, đưa 6 vào queue
  6    (không có)          []       {0, 1, 2, 3, 4, 5, 6}
kết quả: count = 3
```

Ở lượt lấy 2, vertex 3 đã được đánh dấu từ lượt lấy 1 (đánh dấu lúc đưa vào), nên không vào queue lần hai dù 3 là neighbor của cả 1 lẫn 2.

**Code.**

```java
class Solution {
    public int countComponents(int n, int[][] edges) {
        List<List<Integer>> g = new ArrayList<>();
        for (int i = 0; i < n; i++) g.add(new ArrayList<>());
        for (int[] e : edges) {
            g.get(e[0]).add(e[1]);
            g.get(e[1]).add(e[0]);
        }
        boolean[] visited = new boolean[n];
        int count = 0;
        for (int start = 0; start < n; start++) {
            if (visited[start]) continue;
            count++;
            Deque<Integer> queue = new ArrayDeque<>();
            queue.offer(start);
            visited[start] = true;
            while (!queue.isEmpty()) {
                int u = queue.poll();
                for (int v : g.get(u)) {
                    if (visited[v]) continue;
                    visited[v] = true;
                    queue.offer(v);
                }
            }
        }
        return count;
    }
}
```

**Độ phức tạp.** O(V + E) time: 7 vertex vào queue mỗi vertex một lần, 10 lần xét neighbor (= 2 × 5 edge). O(V + E) space.

**Edge case.**

- Không có edge: mỗi vertex là một component, đáp án `n`.
- Vertex cô lập (như 6): adjacency list rỗng, vẫn được đếm nhờ vòng `for` ngoài.
- Edge trùng lặp: vẫn đúng, `visited` chặn vertex bị đưa vào lần hai.
- Đề cho vertex đánh số từ 1 (HackerRank): trừ 1 khi dựng adjacency list, hoặc cấp `n + 1` list.

## Luyện template {#template-drill}

```parsons
title: Count components with BFS
---
boolean[] visited = new boolean[n];
int count = 0;
for (int start = 0; start < n; start++) {
    if (visited[start]) continue;              // @key
    count++;
    Deque<Integer> queue = new ArrayDeque<>();
    queue.offer(start);
    visited[start] = true;                     // @key
    while (!queue.isEmpty()) {
        int u = queue.poll();
        for (int v : g.get(u)) {
            if (visited[v]) continue;
            visited[v] = true;                 // @key
            queue.offer(v);
        }
    }
}
return count;
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chương 22 "Elementary Graph Algorithms": mục 22.1 "Representations of graphs" (adjacency list và adjacency matrix), 22.2 "Breadth-first search", 22.3 "Depth-first search".
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 4.1 "Undirected Graphs": `DepthFirstSearch`, `BreadthFirstPaths`, `CC` (connected components), `Cycle`, `Bipartite`. Trang sách: [algs4.cs.princeton.edu/41graph](https://algs4.cs.princeton.edu/41graph/).
- cp-algorithms: [Breadth-first search](https://cp-algorithms.com/graph/breadth-first-search.html), [Depth First Search](https://cp-algorithms.com/graph/depth-first-search.html), [Finding Connected Components](https://cp-algorithms.com/graph/search-for-connected-components.html), [Check whether a graph is bipartite](https://cp-algorithms.com/graph/bipartite-check.html), [Checking a graph for acyclicity and finding a cycle](https://cp-algorithms.com/graph/finding-cycle.html).
- [VisuAlgo: Graph Traversal (DFS/BFS)](https://visualgo.net/en/dfsbfs) và [freeCodeCamp: Graph Algorithms for Technical Interviews](https://www.youtube.com/watch?v=tWVWeAqZ0WU).
