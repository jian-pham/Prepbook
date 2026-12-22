# Lý thuyết {#theory}

## Bài toán {#problem}

**Shortest path** trên weighted graph: mỗi edge mang một số gọi là **weight** (thời gian, chi phí, khoảng cách); độ dài của một path là **tổng weight** các edge trên nó; cần path có độ dài nhỏ nhất.

**Ký hiệu dùng suốt bài.**

- `G = (V, E)`: directed graph, `n = |V|` node đánh số `0..n-1`, `m = |E|` edge. Undirected graph coi mỗi edge là hai directed edge ngược chiều.
- `w(u, v)`: weight của edge `u → v`.
- `s`: **source**, node xuất phát.
- `δ(s, v)`: độ dài shortest path từ `s` tới `v`; bằng `∞` nếu không tới được.
- `dist[v]`: giá trị **ước lượng** mà thuật toán đang giữ. Nó luôn là độ dài của một path có thật, nên luôn `≥ δ(s, v)`.
- **Relax** edge `u → v`: nếu `dist[u] + w(u, v) < dist[v]` thì gán `dist[v] = dist[u] + w(u, v)`. Mọi thuật toán trong bài chỉ khác nhau ở **thứ tự** relax.

**Ba bài toán.**

| Bài toán | Input | Output | Thuật toán |
| --- | --- | --- | --- |
| Single-source, weight `≥ 0` | `G`, `w ≥ 0`, `s` | `δ(s, v)` với mọi `v` | Dijkstra |
| Single-source, có weight âm hoặc giới hạn số edge | `G`, `w` bất kỳ, `s` | `δ(s, v)`, hoặc báo negative cycle | Bellman-Ford |
| All-pairs, `n` nhỏ | `G`, `w` | `δ(u, v)` với mọi cặp | Floyd-Warshall |

Bài chính của bài này là dòng đầu: single-source với weight không âm.

**Ví dụ.** Tín hiệu phát từ `A`; edge `u → v (w)` nghĩa là tín hiệu đi từ `u` tới `v` mất `w` giây.

```text
A → B (5), C (1)
B → D (1)
C → B (2), D (5), E (8)
D → E (3)
E → (không có edge ra)
```

Đáp án: `δ(A, ·) = A 0, B 3, C 1, D 4, E 7`. Chẳng hạn tới `E` nhanh nhất là `A → C → B → D → E`, `1 + 2 + 1 + 3 = 7` giây.

## Ý tưởng {#idea}

**Brute force.** Liệt kê mọi simple path từ `s` tới từng node rồi lấy path ngắn nhất. Số simple path tăng theo cấp giai thừa: trên complete graph 20 node, giữa hai node có hơn `18! ≈ 6·10¹⁵` path dài 19 edge, trong khi máy chạy khoảng 10⁸ phép tính mỗi giây.

**BFS không đủ.** BFS tìm path **ít edge nhất**: tới `E` nó cho `A → C → E`, 2 edge nhưng `1 + 8 = 9` giây; path 4 edge `A → C → B → D → E` chỉ mất 7 giây. BFS đúng khi mọi weight bằng nhau, vì khi đó ít edge nhất cũng là ngắn nhất.

**Phần bị thừa.** Brute force tính lại cùng một đoạn đầu cho rất nhiều path. Hai sự kiện cho phép bỏ phần đó:

1. **Subpath optimality.** Mọi đoạn đầu của một shortest path cũng là shortest path: nếu `s ⇝ x → y ⇝ v` ngắn nhất thì `s ⇝ x` ngắn nhất tới `x`, vì nếu có đường tới `x` ngắn hơn thì thay vào sẽ được path tới `v` ngắn hơn. Vậy chỉ cần nhớ **một số** cho mỗi node, `dist[x]`, không cần nhớ các path.
2. **Quan sát then chốt (cần `w ≥ 0`).** Trong các node chưa chốt, node `u` có `dist[u]` nhỏ nhất đã có `dist[u] = δ(s, u)`. Mọi path khác tới `u` phải rời vùng đã chốt qua một node `y` chưa chốt; tới `y` đã tốn ít nhất `dist[u]`, và phần còn lại từ `y` tới `u` chỉ cộng thêm số không âm.

Từ đó, **Dijkstra** lặp: lấy node chưa chốt có `dist` nhỏ nhất (dùng min-heap), chốt nó, relax các edge ra của nó. Mỗi node được chốt đúng một lần.

Chạy thử trên undirected graph 4 node:

```viz
scene: dijkstra
input: 0-1:4 0-2:1 2-1:2 1-3:1 2-3:5
start: 0
predict: true
```

Kết quả `dist = [0, 3, 1, 4]`: edge trực tiếp `0 - 1` dài 4, nhưng `0 - 2 - 1` chỉ dài 3.

## Thuật toán {#algorithm}

1. `dist[s] = 0`, mọi `dist[v]` khác bằng `∞`. Đẩy `(0, s)` vào min-heap sắp theo `dist`.
2. Trong khi heap còn phần tử:
   1. Lấy ra cặp `(d, u)` có `d` nhỏ nhất.
   2. Nếu `d > dist[u]`: đây là **bản ghi cũ** (stale entry), `u` đã được chốt với giá trị nhỏ hơn. Bỏ qua.
   3. Ngược lại `u` được chốt. Với mỗi edge `u → v`: relax; nếu `dist[v]` giảm thì đẩy `(dist[v], v)` vào heap.
3. Hết heap: `dist[v] = δ(s, v)` với mọi `v`; `∞` nghĩa là không tới được.

`PriorityQueue` của Java không có thao tác decrease-key, nên khi `dist[v]` giảm ta đẩy thêm một bản ghi mới thay vì sửa bản ghi cũ. Bước 2.2 dọn những bản ghi cũ đó (lazy deletion).

```java
// g.get(u) = list of {v, w}; every w >= 0
int[] dijkstra(int n, List<List<int[]>> g, int src) {
    int[] dist = new int[n];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[src] = 0;
    // the heap holds {distance, node}, smallest distance first
    PriorityQueue<int[]> pq =
        new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
    pq.offer(new int[]{0, src});
    while (!pq.isEmpty()) {
        int[] cur = pq.poll();
        int d = cur[0], u = cur[1];
        if (d > dist[u]) continue;         // stale entry: u is already settled
        for (int[] e : g.get(u)) {         // relax edge u -> e[0]
            int nd = d + e[1];
            if (nd < dist[e[0]]) {
                dist[e[0]] = nd;
                pq.offer(new int[]{nd, e[0]});
            }
        }
    }
    return dist;                           // MAX_VALUE = not reachable
}
```

`d + e[1]` không overflow vì `u` lấy ra từ heap luôn có `d` hữu hạn. Ở code nào cộng `dist[u] + w` trực tiếp, phải kiểm tra `dist[u] != Integer.MAX_VALUE` trước: `Integer.MAX_VALUE + 5` ra `-2147483644`.

## Tính đúng đắn {#correctness}

### Dijkstra

Gọi `S` là tập node đã chốt (đã lấy ra với `d == dist[u]`).

**Invariant.** Ở đầu mỗi vòng: (a) với mọi `u ∈ S`, `dist[u] = δ(s, u)`; (b) với mọi `v ∉ S`, `dist[v]` là độ dài ngắn nhất của một path từ `s` tới `v` mà mọi node trước `v` đều thuộc `S` (`∞` nếu không có path như vậy), và khi `dist[v]` hữu hạn thì heap có bản ghi `(dist[v], v)`.

**Khởi tạo.** `S` rỗng, chỉ `dist[s] = 0` hữu hạn, heap chứa `(0, s)`: (a) đúng vì `S` rỗng, (b) đúng vì path chỉ gồm `s` dài 0.

**Duy trì.** Gọi `u` là node được chốt ở vòng này. Theo (b), `dist[u]` nhỏ nhất trong các node ngoài `S`. Giả sử `δ(s, u) < dist[u]`. Lấy một shortest path `P` từ `s` tới `u`, và `y` là node **đầu tiên** trên `P` không thuộc `S`, `x` là node ngay trước `y` (thuộc `S`). Đoạn `s ⇝ y` của `P` chỉ đi qua `S` trước `y`, nên theo (b) và subpath optimality: `dist[y] ≤ δ(s, y)`. Phần `y ⇝ u` của `P` có weight không âm, nên `δ(s, y) ≤ δ(s, u) < dist[u]`. Vậy `dist[y] < dist[u]`, mâu thuẫn với việc `u` nhỏ nhất ngoài `S`. Do đó `dist[u] = δ(s, u)`, (a) giữ được khi thêm `u` vào `S`. Relax mọi edge ra của `u` cập nhật đúng những path mới có thể đi qua `u`, nên (b) cũng giữ được.

**Kết thúc.** Heap rỗng thì mọi node tới được đã vào `S` và có `dist = δ`; node không tới được giữ `∞`. Bỏ bản ghi cũ là an toàn: bản ghi `(d, u)` với `d > dist[u]` mà xử lý tiếp chỉ relax với `d` lớn hơn, không bao giờ làm `dist` nào giảm.

### Vì sao negative edge làm gãy Dijkstra

Bước duy nhất dùng `w ≥ 0` là `δ(s, y) ≤ δ(s, u)`. Có edge âm thì phần `y ⇝ u` có thể có tổng âm. Phản ví dụ:

```text
A → B (2), A → C (3), C → B (-2)

lấy (0,A): chốt A;  B = 2, C = 3
lấy (2,B): chốt B = 2
lấy (3,C): chốt C;  C → B: 3 + (-2) = 1 < 2, nhưng B đã chốt
```

`δ(A, B) = 1`, nhưng bản Dijkstra đánh dấu `visited` khi chốt trả về `B = 2`. Bản lazy ở template đẩy `B` vào heap lần nữa và lần này ra `1`, nhưng một node có thể bị xử lý lại nhiều lần, và trường hợp xấu số lần đó tăng theo hàm mũ của `n`: mất hẳn bảo đảm O((n + m) log n). Có weight âm thì dùng Bellman-Ford.

### Bellman-Ford: vì sao `n - 1` vòng là đủ

Mỗi vòng relax **mọi** edge một lần.

**Invariant.** Sau vòng thứ `i`, với mọi `v`: `dist[v] ≤` độ dài path ngắn nhất từ `s` tới `v` dùng **tối đa `i` edge**.

**Chứng minh.** Vòng 0 đúng (`dist[s] = 0`). Giả sử đúng sau vòng `i - 1`; lấy path tốt nhất tối đa `i` edge tới `v`, edge cuối là `u → v`. Đoạn trước dùng tối đa `i - 1` edge nên `dist[u]` đã không lớn hơn nó; khi vòng `i` relax `u → v`, `dist[v]` xuống tới độ dài path đó.

Không có negative cycle thì luôn có một shortest path là simple path, tối đa `n - 1` edge, nên sau vòng `n - 1` có `dist[v] ≤ δ(s, v)`, mà `dist[v] ≥ δ(s, v)` luôn đúng: `dist = δ`. Nếu có negative cycle `v₀ → v₁ → … → v₀` tới được từ `s` thì vòng thứ `n` vẫn relax được: giả sử không, cộng các bất đẳng thức `dist[vᵢ] ≤ dist[vᵢ₋₁] + w(vᵢ₋₁, vᵢ)` quanh cycle được `0 ≤ tổng weight của cycle`, trái giả thiết.

### Floyd-Warshall: vì sao vòng `k` nằm ngoài cùng

Đặt `d⁽ᵏ⁾[i][j]` = độ dài shortest path từ `i` tới `j` mà mọi node **trung gian** thuộc `{0, …, k-1}`. Truy hồi: path tốt nhất hoặc không dùng `k` (giữ `d⁽ᵏ⁾[i][j]`), hoặc dùng `k` đúng một lần (`d⁽ᵏ⁾[i][k] + d⁽ᵏ⁾[k][j]`):

```text
d⁽ᵏ⁺¹⁾[i][j] = min(d⁽ᵏ⁾[i][j], d⁽ᵏ⁾[i][k] + d⁽ᵏ⁾[k][j])
```

Base case `d⁽⁰⁾` là ma trận weight (0 trên đường chéo, `∞` nếu không có edge); đáp án là `d⁽ⁿ⁾`. Mỗi tầng `k` phải tính **xong hẳn** trước tầng `k + 1`, nên `k` là vòng ngoài cùng. Ghi đè tại chỗ vẫn đúng: trong vòng `k`, hàng `k` và cột `k` không đổi vì `d[k][k] = 0`.

## Độ phức tạp {#complexity}

**Dijkstra.** Chỉ đẩy khi `dist` giảm **hẳn**, nên mỗi node có tối đa một lần lấy ra không bị bỏ (lần chốt), và mỗi edge được relax tối đa một lần: tối đa `m` lần đẩy vào heap, cộng bản ghi đầu tiên. Heap có tối đa `m + 1` phần tử; mỗi `offer`/`poll` O(log m) = O(log n) vì `m < n²`. Time **O((n + m) log n)**, space **O(n + m)** cho adjacency list và heap.

**Bellman-Ford.** Tối đa `n` vòng, mỗi vòng `m` lần relax: **O(n·m)** time, **O(n)** space ngoài input.

**Floyd-Warshall.** Ba vòng lồng nhau, mỗi vòng `n`: **O(n³)** time, **O(n²)** space.

| Cách giải | Điều kiện | Time | Space |
| --- | --- | --- | --- |
| Liệt kê mọi simple path | không | cỡ O(n!) | O(n) |
| BFS | mọi weight bằng nhau | O(n + m) | O(n) |
| 0-1 BFS | weight chỉ 0 hoặc 1 | O(n + m) | O(n) |
| Dijkstra (binary heap) | weight `≥ 0` | O((n + m) log n) | O(n + m) |
| Bellman-Ford | không có negative cycle (hoặc để phát hiện nó) | O(n·m) | O(n) |
| Floyd-Warshall | all-pairs, không negative cycle | O(n³) | O(n²) |
| Dijkstra từ mọi node | all-pairs, weight `≥ 0`, sparse | O(n·(n + m) log n) | O(n + m) |

## Các dạng {#variants}

Năm dạng dưới đây khác nhau ở **điều kiện của weight** và ở **câu hỏi**: một source hay mọi cặp, tổng hay edge lớn nhất, có giới hạn số edge không.

### Dijkstra: weight không âm {#dijkstra}

**Dấu hiệu.** Edge có thời gian / chi phí không âm, hỏi chi phí nhỏ nhất từ một node tới một node hay tới mọi node.

**Khác template.** Template gốc. Ba sửa đổi hay gặp:

```java
// only one target: stop when it is settled
if (u == target) return d;

// Path with Maximum Probability: maximise a product of p in [0, 1]
// max-heap on probability; relax with multiplication
double np = cur[0] * p;
if (np > best[v]) { best[v] = np; pq.offer(new double[]{np, v}); }

// Number of Ways to Arrive at Destination: also count the shortest paths
if (nd < dist[v]) { dist[v] = nd; ways[v] = ways[u]; pq.offer(new long[]{nd, v}); }
else if (nd == dist[v]) ways[v] = (ways[v] + ways[u]) % MOD;
```

**Ví dụ.** Path with Maximum Probability, 3 node, edge `0 - 1` (0.5), `1 - 2` (0.5), `0 - 2` (0.2), từ 0 tới 2: đi thẳng được 0.2, đi qua 1 được `0.5 × 0.5 = 0.25`, đáp án 0.25. Vì sao greedy vẫn đúng: nhân với số trong `[0, 1]` không bao giờ làm xác suất tăng, đúng vai trò của "cộng số không âm"; lấy `-log p` làm weight thì thành Dijkstra thường. Number of Ways to Arrive at Destination trên ví dụ 7 node của đề cho 4 shortest path.

```viz
scene: dijkstra
input: 0-1:2 0-2:6 1-2:3 1-3:8 2-3:1 3-4:2
start: 0
predict: false
```

### Minimax: chi phí là edge lớn nhất {#minimax}

**Dấu hiệu.** Chi phí của một path là **edge lớn nhất** trên path (độ chênh độ cao lớn nhất, mực nước cao nhất, giá vé đắt nhất), không phải tổng.

**Khác template.** Một dòng:

```java
int nd = Math.max(d, e[1]);               // was: d + e[1]
```

**Vì sao vẫn đúng.** Chứng minh ở phần Tính đúng đắn chỉ cần hai điều: kéo dài một path không làm chi phí giảm (`max(d, w) ≥ d`), và chi phí mới không giảm theo `d`. Hàm `max` thoả cả hai, như phép cộng với `w ≥ 0`.

**Ví dụ.** Path With Minimum Effort, `heights = [[1,2,2],[3,8,2],[5,3,5]]`: path `1 → 3 → 5 → 3 → 5` (xuống hết cột trái rồi sang phải) có các độ chênh 2, 2, 2, 2, nên effort 2. Không path nào có effort 1: chỉ đi bước chênh `≤ 1` thì từ ô `1` chỉ tới được ba ô `2` ở hàng trên và cột phải, rồi kẹt vì mọi bước còn lại chênh ít nhất 2. Đáp án 2. Cách khác cùng kết quả: Kruskal thêm edge từ nhẹ tới nặng cho tới khi đầu và cuối cùng một nhóm DSU (pattern Minimum Spanning Tree, dạng bottleneck), hoặc Binary Search trên đáp án cộng BFS.

### Bellman-Ford: negative edge, giới hạn số edge {#bellman-ford}

**Dấu hiệu.** Có weight âm; hỏi có negative cycle không; hoặc "tối đa `K` stop / `K` edge" (Dijkstra không giữ được ràng buộc này).

**Khác template.** Không heap. Lặp theo vòng, mỗi vòng relax mọi edge. Giới hạn `K` stop nghĩa là tối đa `K + 1` edge: chạy đúng `K + 1` vòng, mỗi vòng **đọc từ bản sao** của vòng trước để path chỉ dài thêm đúng một edge:

```java
for (int round = 0; round <= k; round++) {       // after round r: paths of <= r + 1 edges
    int[] next = dist.clone();                   // read only last round's values
    for (int[] f : flights)
        if (dist[f[0]] != Integer.MAX_VALUE && dist[f[0]] + f[2] < next[f[1]])
            next[f[1]] = dist[f[0]] + f[2];
    dist = next;
}
```

**Ví dụ.** Cheapest Flights Within K Stops, `flights = [[0,1,100],[1,2,100],[2,0,100],[1,3,600],[2,3,200]]`, từ 0 tới 3, `k = 1`:

```text
                  dist[0] dist[1] dist[2] dist[3]
đọc bản sao:
  sau vòng 0      0       100     ∞       ∞
  sau vòng 1      0       100     200     700    → 700 (0 → 1 → 3, 1 stop)
relax tại chỗ:
  sau vòng 0      0       100     200     400    → 400: sai, 0 → 1 → 2 → 3 có 2 stop
```

Phát hiện negative cycle: chạy vòng thứ `n`; còn relax được là có cycle âm tới được từ `s`. Ví dụ `A → B (1)`, `B → C (-2)`, `C → B (1)`, `C → D (1)`: cycle `B → C → B` tổng `-1`, cả 4 vòng đều giảm được, vòng thứ 4 (`= n`) vẫn giảm nên báo negative cycle. Bài tìm đường **dài nhất** (High Score) đổi dấu weight rồi làm như trên; chỉ cycle nằm trên một path từ đầu tới đích mới làm đáp án vô hạn.

### Floyd-Warshall: mọi cặp node {#floyd}

**Dấu hiệu.** Cần distance giữa **mọi cặp**, `n` nhỏ (khoảng `n ≤ 400`, `n³ ≈ 6,4·10⁷`), hoặc nhiều query cặp `(u, v)` trên một graph cố định.

**Khác template.** Ma trận thay cho heap; `INF = 1e9` để `INF + INF` vẫn vừa `int`:

```java
for (int k = 0; k < n; k++)                       // the middle node: outermost
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
```

**Ví dụ.** Find the City With the Smallest Number of Neighbors at a Threshold Distance, `n = 4`, edge `0-1 (3)`, `1-2 (1)`, `1-3 (4)`, `2-3 (1)`, ngưỡng 4:

```text
ban đầu            sau k = 1          sau k = 2 (= cuối cùng)
  0  3  ∞  ∞         0  3  4  7         0  3  4  5
  3  0  1  4         3  0  1  4         3  0  1  2
  ∞  1  0  1         4  1  0  1         4  1  0  1
  ∞  4  1  0         7  4  1  0         5  2  1  0
```

Số thành phố trong ngưỡng 4: city 0 có 2, city 1 có 3, city 2 có 3, city 3 có 2. Ít nhất là 2, hoà thì lấy số lớn hơn: đáp án **3**. (Vòng `k = 0` và `k = 3` không đổi ô nào.)

### 0-1 BFS: weight chỉ 0 hoặc 1 {#zero-one-bfs}

**Dấu hiệu.** Mỗi bước tốn 0 hoặc 1 (đi theo mũi tên miễn phí, phá một vật cản tốn 1), grid lớn tới cỡ 10⁵ cell.

**Khác template.** Deque thay cho heap: weight 0 đẩy vào **đầu**, weight 1 đẩy vào **cuối**. Deque luôn chứa các `dist` thuộc `{x, x + 1}` theo thứ tự không giảm, nên đầu deque luôn là node nhỏ nhất, như heap, nhưng mỗi thao tác O(1):

```java
if (dist[u] + w < dist[v]) {
    dist[v] = dist[u] + w;
    if (w == 0) dq.offerFirst(v); else dq.offerLast(v);
}
```

**Ví dụ.** Minimum Obstacle Removal to Reach Corner, `grid = [[0,1,1],[1,1,0],[1,1,0]]`: đi vào cell có vật cản tốn 1, cell trống tốn 0; đáp án 2. Time O(n + m) thay vì O((n + m) log n).

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Weight không âm, chi phí nhỏ nhất từ một node | Dijkstra |
| Mọi bước cùng chi phí | BFS (pattern "BFS tìm shortest path") |
| Weight chỉ 0 hoặc 1 | 0-1 BFS |
| Chi phí là edge lớn nhất trên path | Dijkstra với `max(d, w)` |
| Nhân xác suất, cần tích lớn nhất | Dijkstra với max-heap và phép nhân |
| Có weight âm, hỏi negative cycle | Bellman-Ford |
| "Tối đa K stop / K edge" | Bellman-Ford `K + 1` vòng, đọc từ bản sao |
| Distance giữa mọi cặp, `n ≤ 400` | Floyd-Warshall |
| Nối mọi node với **tổng** edge nhỏ nhất | Không phải shortest path: Minimum Spanning Tree |

**Dijkstra, Bellman-Ford hay Prim?**

| Câu hỏi | Dijkstra | Bellman-Ford | Prim (MST) |
| --- | --- | --- | --- |
| Tối ưu cái gì | Từng path từ `s` | Từng path từ `s` | Tổng các edge được chọn |
| Key trong heap | `dist[u] + w` | (không heap) | `w`, weight của một edge |
| Weight âm | Sai | Đúng, phát hiện được cycle âm | Không ảnh hưởng |
| Time | O((n + m) log n) | O(n·m) | O((n + m) log n) |
| Dùng nhầm chỗ thì | Cho bài MST: ra shortest-path tree, tổng edge có thể lớn hơn MST | Khi weight không âm: vẫn đúng nhưng chậm hơn Dijkstra khoảng `n / log n` lần | Cho bài shortest path: chỉ so từng edge, path giữa hai node trong MST không nhất thiết ngắn nhất |

Ví dụ cho cột cuối: tam giác `s - a (2)`, `s - b (2)`, `a - b (1)`. MST là `{a - b, s - a}`, tổng 3; trong MST, path `s → b` dài `2 + 1 = 3`, còn shortest path là edge `s - b` dài 2. Shortest-path tree từ `s` là `{s - a, s - b}`, tổng 4 > 3.

## Lỗi thường gặp {#pitfalls}

- **Đánh dấu node đã chốt lúc đẩy vào heap.** Triệu chứng: đáp án lớn hơn đúng. Nguyên nhân: lúc đẩy, `dist` mới chỉ là một ước lượng; path tốt hơn tìm thấy sau bị bỏ. Sửa: chốt lúc **lấy ra** (Path With Minimum Effort).
- **Thiếu dòng bỏ bản ghi cũ.** Triệu chứng: đúng nhưng TLE trên graph dày. Nguyên nhân: một node bị duyệt adjacency list nhiều lần. Sửa: `if (d > dist[u]) continue;` (Dijkstra: Shortest Reach 2).
- **Overflow khi cộng với `∞`.** Triệu chứng: `dist` âm, path "ngắn" vô lý. Nguyên nhân: `Integer.MAX_VALUE + 5 = -2147483644`. Sửa: kiểm tra `dist[u] != INF` trước khi cộng, hoặc lấy `INF = 1e9` (Find the City With the Smallest Number of Neighbors at a Threshold Distance).
- **Relax tại chỗ khi có giới hạn số edge.** Triệu chứng: Cheapest Flights ví dụ trên trả 400 thay vì 700. Nguyên nhân: trong một vòng path dài thêm nhiều edge. Sửa: đọc từ bản sao `dist` của vòng trước; `K` stop là `K + 1` vòng (Cheapest Flights Within K Stops).
- **Floyd-Warshall đặt `k` ở vòng trong.** Triệu chứng: sai mà không báo lỗi. Ví dụ directed `1 → 2 (4)`, `1 → 3 (7)`, `2 → 3 (1)`, `3 → 0 (2)`: đúng `d[1][0] = 7`, đặt `k` trong cùng ra 9, vì lúc tính `d[1][0]` thì `d[1][3]` còn là 7, chưa xuống 5. Sửa: `k` ngoài cùng (Floyd : City of Blinding Lights).
- **Undirected mà chỉ thêm một chiều.** Triệu chứng: node "không tới được". Sửa: thêm cả `u → v` và `v → u` (Path with Maximum Probability, Find the City...).
- **Dùng Dijkstra khi có weight âm.** Triệu chứng: sai ở một node đã chốt. Sửa: Bellman-Ford (High Score, Cycle Finding).

## Tự kiểm tra {#self-check}

```quiz
q: Graph 10⁵ node, 2·10⁵ edge, weight từ 1 tới 100, hỏi chi phí nhỏ nhất từ node 1 tới mọi node. Chọn gì?
- BFS
- Dijkstra với min-heap *
- Bellman-Ford
- Floyd-Warshall
why: Weight không âm và khác nhau: Dijkstra O((n + m) log n). BFS sai vì weight khác nhau; Bellman-Ford O(n·m) ≈ 2·10¹⁰; Floyd-Warshall O(n³) càng không được.
q: Trong chứng minh Dijkstra, bước nào dùng giả thiết weight không âm?
- Khởi tạo `dist[s] = 0`
- `δ(s, y) ≤ δ(s, u)` khi `y` nằm trên shortest path tới `u` *
- Heap trả về phần tử nhỏ nhất
- Bỏ qua bản ghi cũ
why: Phần path từ `y` tới `u` có tổng không âm nên đi tiếp không làm path ngắn đi. Có edge âm thì bất đẳng thức này gãy, như phản ví dụ `C → B (-2)`.
q: Cheapest Flights Within K Stops với `k = 2`. Bellman-Ford chạy mấy vòng, đọc `dist` từ đâu?
- 2 vòng, sửa tại chỗ
- 3 vòng, sửa tại chỗ
- 3 vòng, mỗi vòng đọc từ bản sao của vòng trước *
- `n - 1` vòng, đọc từ bản sao
why: 2 stop là tối đa 3 edge. Đọc từ bản sao bảo đảm sau vòng `r` mọi path dùng tối đa `r` edge; sửa tại chỗ có thể đi nhiều edge trong một vòng.
q: Vì sao vòng `k` của Floyd-Warshall phải nằm ngoài cùng?
- Để code chạy nhanh hơn nhờ cache
- Vì tầng `k + 1` của truy hồi cần tầng `k` đã tính xong cho mọi cặp `(i, j)` *
- Vì `d[k][k] = 0`
- Thứ tự nào cũng đúng, chỉ khác tốc độ
why: `d⁽ᵏ⁺¹⁾[i][j]` dùng `d⁽ᵏ⁾[i][k]` và `d⁽ᵏ⁾[k][j]`. Đặt `k` trong cùng thì có ô được chốt khi các ô nó cần chưa đúng: ví dụ trong bài ra 9 thay vì 7.
q: Mỗi bước trên grid tốn 0 hoặc 1, grid 10³ × 10³. Cách nhanh nhất?
- BFS thường
- 0-1 BFS với deque, O(n + m) *
- Bellman-Ford
- Dijkstra là cách duy nhất đúng
why: Deque giữ các `dist` trong `{x, x + 1}` theo thứ tự, nên đầu deque luôn nhỏ nhất như heap mà mỗi thao tác O(1). BFS thường sai vì coi bước 0 và bước 1 như nhau.
q: Path With Minimum Effort: chi phí là độ chênh lớn nhất trên path. Template Dijkstra đổi dòng nào?
- Đổi min-heap thành max-heap
- `nd = d + w` thành `nd = Math.max(d, w)` *
- Bỏ dòng bỏ qua bản ghi cũ
- Không dùng được Dijkstra, phải dùng Floyd-Warshall
why: `max(d, w) ≥ d` và không giảm theo `d`, đúng hai tính chất mà chứng minh của Dijkstra cần.
```

# Thực hành {#practice}

## Bài mẫu: Network Delay Time {#worked-example}

**Đề.** Có `n` node đánh số `1..n` và danh sách directed edge `times[i] = (u, v, w)`: tín hiệu đi từ `u` tới `v` mất `w ≥ 0` đơn vị thời gian. Phát tín hiệu từ node `k`. Trả về thời gian nhỏ nhất để **mọi** node nhận được tín hiệu, hoặc `-1` nếu có node không bao giờ nhận được.

**Phân tích.** Mỗi node nhận tín hiệu sớm nhất ở thời điểm `δ(k, v)`. Mọi node đều nhận xong khi node **xa nhất** nhận được: đáp án là `max_v δ(k, v)`, hoặc `-1` nếu có `δ = ∞`. Weight không âm, một source: dạng **Dijkstra**, đúng template, cộng một vòng lấy max ở cuối. Node đánh số từ 1 nên mảng cỡ `n + 1`.

**Dry run** với graph ở phần Bài toán, `A..E = 1..5`, `k = 1`:

```text
times = [[1,2,5],[1,3,1],[3,2,2],[2,4,1],[3,4,5],[3,5,8],[4,5,3]]

bước  lấy ra   quyết định                        dist 1 2 3 4 5   heap sau bước
1     (0,1)    chốt 1; 2 = 5, 3 = 1               0 5 1 ∞ ∞       (1,3) (5,2)
2     (1,3)    chốt 3; 2 = 3, 4 = 6, 5 = 9        0 3 1 6 9       (3,2) (5,2) (6,4) (9,5)
3     (3,2)    chốt 2; 4 = 4                      0 3 1 4 9       (4,4) (5,2) (6,4) (9,5)
4     (4,4)    chốt 4; 5 = 7                      0 3 1 4 7       (5,2) (6,4) (7,5) (9,5)
5     (5,2)    5 > dist[2] = 3: bản ghi cũ, bỏ    0 3 1 4 7       (6,4) (7,5) (9,5)
6     (6,4)    6 > dist[4] = 4: bỏ                0 3 1 4 7       (7,5) (9,5)
7     (7,5)    chốt 5; không có edge ra           0 3 1 4 7       (9,5)
8     (9,5)    9 > dist[5] = 7: bỏ                0 3 1 4 7       rỗng

max(0, 3, 1, 4, 7) = 7
```

8 lần đẩy, 8 lần lấy ra, 5 lần chốt: đúng một lần chốt cho mỗi node, ba bản ghi cũ bị bỏ.

**Code.**

```java
class Solution {
    public int networkDelayTime(int[][] times, int n, int k) {
        List<List<int[]>> g = new ArrayList<>();
        for (int i = 0; i <= n; i++) g.add(new ArrayList<>());
        for (int[] t : times) g.get(t[0]).add(new int[]{t[1], t[2]});
        int[] dist = new int[n + 1];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[k] = 0;
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        pq.offer(new int[]{0, k});
        while (!pq.isEmpty()) {
            int[] cur = pq.poll();
            int d = cur[0], u = cur[1];
            if (d > dist[u]) continue;                 // stale entry
            for (int[] e : g.get(u)) {
                int nd = d + e[1];
                if (nd < dist[e[0]]) {
                    dist[e[0]] = nd;
                    pq.offer(new int[]{nd, e[0]});
                }
            }
        }
        int worst = 0;
        for (int v = 1; v <= n; v++) {
            if (dist[v] == Integer.MAX_VALUE) return -1;   // never reached
            worst = Math.max(worst, dist[v]);
        }
        return worst;
    }
}
```

**Độ phức tạp.** O((n + m) log n) time với `m = times.length`, O(n + m) space.

**Edge case.**

- Có node không tới được: `times = [[1,2,1]]`, `n = 2`, `k = 2` trả `-1`.
- Source không phải node 1: `times = [[2,1,1],[2,3,1],[3,4,1]]`, `n = 4`, `k = 2` trả 2 (node 4 nhận cuối cùng, qua `2 → 3 → 4`).
- Edge weight 0 không phá chứng minh (vẫn là "không âm"); đừng nhầm `0` với "không có edge".
- Vòng lấy max bắt đầu từ 1, không phải 0: `dist[0]` là ô thừa, luôn `∞`.

## Luyện template {#template-drill}

```parsons
title: Dijkstra with a min-heap and lazy deletion
---
int[] dijkstra(int n, List<List<int[]>> g, int src) {
    int[] dist = new int[n];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[src] = 0;
    PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
    pq.offer(new int[]{0, src});
    while (!pq.isEmpty()) {
        int[] cur = pq.poll();
        int d = cur[0], u = cur[1];
        if (d > dist[u]) continue;                  // @key
        for (int[] e : g.get(u)) {
            int nd = d + e[1];                      // @key
            if (nd < dist[e[0]]) {                  // @key
                dist[e[0]] = nd;
                pq.offer(new int[]{nd, e[0]});      // @key
            }
        }
    }
    return dist;
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 24 "Single-Source Shortest Paths": mục 24.1 "The Bellman-Ford algorithm", 24.3 "Dijkstra's algorithm", 24.5 "Proofs of shortest-paths properties" (relaxation, upper-bound property, path-relaxation property dùng ở phần Tính đúng đắn).
- Cormen và cộng sự, sách trên, chương 25 "All-Pairs Shortest Paths", mục 25.2 "The Floyd-Warshall algorithm".
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 4.4 "Shortest Paths": Dijkstra, shortest path trên DAG, Bellman-Ford dựa trên queue.
- cp-algorithms: [Dijkstra's algorithm](https://cp-algorithms.com/graph/dijkstra.html), [Bellman-Ford](https://cp-algorithms.com/graph/bellman_ford.html), [Floyd-Warshall](https://cp-algorithms.com/graph/all-pair-shortest-path-floyd-warshall.html), [0-1 BFS](https://cp-algorithms.com/graph/01_bfs.html).
- [VisuAlgo: Single-Source Shortest Paths](https://visualgo.net/en/sssp)
- [LeetCode tag: Shortest Path](https://leetcode.com/problem-list/shortest-path/)
