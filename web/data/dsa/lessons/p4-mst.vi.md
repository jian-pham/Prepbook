# Lý thuyết {#theory}

## Bài toán {#problem}

**Ký hiệu dùng suốt bài.**

- `G = (V, E)`: **connected undirected** graph, `n = |V|` node, `m = |E|` edge, mỗi edge `(u, v)` có weight `w(u, v)`.
- **Spanning tree**: tập edge `T ⊆ E` nối **mọi** node và không có cycle. Một spanning tree luôn có đúng `n - 1` edge.
- `w(T) = Σ w(e)` với `e ∈ T`: tổng weight của `T`.
- **Minimum Spanning Tree** (MST): spanning tree có `w(T)` nhỏ nhất.
- **Cut** `(S, V \ S)`: chia các node thành hai phía khác rỗng. Edge **cắt qua** cut khi hai đầu nằm ở hai phía. **Light edge** của cut: edge cắt qua có weight nhỏ nhất.

**Bài toán.** Input: `G` và `w`. Output: một MST, hoặc chỉ `w(MST)`. Graph không connected thì không có spanning tree; khi đó bài thường đòi trả `-1`, hoặc tìm **minimum spanning forest** (một MST cho mỗi component).

**Ví dụ.** 5 thành phố `A..E`, số trên edge là chi phí kéo cáp; cần mọi thành phố liên lạc được với nhau (trực tiếp hoặc qua thành phố khác) với tổng chi phí nhỏ nhất.

```text
    A ---1--- B
    |       / |
    3    4    5
    | /       |
    C ---2--- D
     \       /
      6     7
       \   /
         E
```

Edge: `A-B 1`, `C-D 2`, `A-C 3`, `B-C 4`, `B-D 5`, `C-E 6`, `D-E 7`. Đáp án: MST `{A-B, C-D, A-C, C-E}`, tổng **12**.

## Ý tưởng {#idea}

**Brute force.** Thử mọi tập `n - 1` edge, giữ tập nào là tree. Ở ví dụ có `C(7, 4) = 35` tập, 21 tập là spanning tree, tập rẻ nhất có tổng 12. Nhưng complete graph `n` node có `nⁿ⁻²` spanning tree (công thức Cayley): `n = 20` đã là `20¹⁸ ≈ 2,6·10²³`, trong khi máy chạy khoảng 10⁸ phép tính mỗi giây.

**Phần bị thừa.** Brute force so sánh cả những tập chứa edge chắc chắn không cần (như `B-C 4`, khi `B` và `C` đã nối qua `B-A-C` bằng hai edge rẻ hơn) và bỏ qua thông tin rằng edge rẻ nhất giữa hai phần luôn dùng được.

**Quan sát then chốt: cut property.** Với mọi cut, **light edge** của cut nằm trong một MST nào đó. Vậy có thể dựng MST bằng greedy: mỗi bước thêm một edge là light edge của một cut "không bị cắt" bởi các edge đã chọn. Hai cách chọn cut cho ra hai thuật toán:

- **Kruskal**: xét edge từ rẻ tới đắt; lấy edge nếu hai đầu đang ở hai nhóm khác nhau. Cut là "nhóm chứa một đầu" và phần còn lại. Hỏi "cùng nhóm không" bằng DSU.
- **Prim**: mọc một tree từ một node; mỗi bước lấy edge rẻ nhất nối tree với một node ngoài tree. Cut là "tree" và phần còn lại.

Đi kèm là **cycle property**: edge **nặng nhất hẳn** trên một cycle không nằm trong MST nào. Kruskal bỏ `B-C 4` vì nó nặng nhất trên cycle `B-A-C-B`.

Kruskal trên ví dụ, các lần `union` theo thứ tự edge đã sort (`A..E` là `0..4`): `union` trả `false` là edge bị bỏ.

```viz
scene: union-find
input: 0-1 2-3 0-2 1-2 1-3 2-4
predict: true
```

## Thuật toán {#algorithm}

**Kruskal.**

1. Sort mọi edge theo weight tăng dần.
2. Khởi tạo DSU, mỗi node một nhóm; `total = 0`, `used = 0`.
3. Duyệt edge `(u, v, w)` theo thứ tự đã sort:
   1. `union(u, v)` trả `false` (cùng nhóm): bỏ edge, vì nó khép một cycle.
   2. Ngược lại: lấy edge, `total += w`, `used++`; đủ `n - 1` edge thì dừng.
4. `used == n - 1`: trả `total`; ngược lại graph không connected, trả `-1`.

```java
// edges[i] = {u, v, w}, nodes 0..n-1; MST weight, or -1 if the graph is not connected
long kruskal(int n, int[][] edges) {
    parent = new int[n];
    size = new int[n];
    for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    int[][] sorted = edges.clone();
    Arrays.sort(sorted, (a, b) -> Integer.compare(a[2], b[2]));   // lightest first
    long total = 0;
    int used = 0;                                    // edges taken so far
    for (int[] e : sorted) {
        if (!union(e[0], e[1])) continue;            // same group: would close a cycle
        total += e[2];
        if (++used == n - 1) break;                  // a spanning tree has n - 1 edges
    }
    return used == n - 1 ? total : -1;
}

int[] parent, size;
int find(int x) {
    while (parent[x] != x) {
        parent[x] = parent[parent[x]];               // path halving
        x = parent[x];
    }
    return x;
}
boolean union(int a, int b) {
    int ra = find(a), rb = find(b);
    if (ra == rb) return false;
    if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
    parent[rb] = ra;                                 // union by size
    size[ra] += size[rb];
    return true;
}
```

`find` viết bằng vòng lặp (path halving: mỗi node trỏ lên ông của nó) nên không lo `StackOverflowError`. `total` là `long` vì tổng `n - 1` weight cỡ 10⁹ vượt `int`. Comparator dùng `Integer.compare`, không dùng `a[2] - b[2]` (trừ hai số khác dấu cỡ 2·10⁹ là overflow).

## Tính đúng đắn {#correctness}

### Cut property

**Định lý.** Cho `A` là tập edge nằm trong một MST `T` nào đó, và một cut `(S, V \ S)` không có edge nào của `A` cắt qua. Nếu `e = (u, v)` là light edge của cut thì `A ∪ {e}` cũng nằm trong một MST.

**Chứng minh (exchange argument).** Nếu `e ∈ T` thì xong. Nếu không, thêm `e` vào `T` tạo ra đúng một cycle. Cycle này đi từ `u` (một phía) sang `v` (phía kia) bằng `e`, nên phải quay về bằng **một edge khác** `f` cũng cắt qua cut. `f ∉ A` vì `A` không có edge cắt qua cut. `e` là light edge nên `w(e) ≤ w(f)`. Đặt `T' = T ∪ {e} \ {f}`: vẫn `n - 1` edge, vẫn connected (mọi path dùng `f` đi vòng qua phần còn lại của cycle), nên là spanning tree, và `w(T') = w(T) + w(e) - w(f) ≤ w(T)`. Vậy `T'` là MST chứa `A ∪ {e}`.

Ví dụ: cut `{A, B} | {C, D, E}`, các edge cắt qua là `A-C 3`, `B-C 4`, `B-D 5`. Light edge `A-C 3` nằm trong MST.

### Kruskal

**Invariant.** Tập edge đã lấy `A` luôn nằm trong một MST.

**Khởi tạo.** `A` rỗng: nằm trong mọi MST.

**Duy trì.** Kruskal lấy `e = (u, v)` khi `u`, `v` ở hai nhóm khác nhau; gọi `C` là nhóm chứa `u`. Xét cut `(C, V \ C)`. Không edge nào của `A` cắt qua nó, vì `C` là một connected component của `(V, A)`. Mọi edge rẻ hơn `e` đã được xét: edge đã lấy thì nằm trong `A`; edge bị bỏ thì lúc đó hai đầu đã cùng nhóm, và nhóm chỉ lớn thêm nên giờ vẫn cùng nhóm. Cả hai loại đều không cắt qua cut. Vậy `e` là light edge của cut, và theo cut property `A ∪ {e}` vẫn nằm trong một MST. Edge bị bỏ thì hai đầu đã nối với nhau bằng `A`; thêm nó tạo cycle, không spanning tree nào chứa `A` lại chứa nó được.

**Kết thúc.** Graph connected nên Kruskal lấy đủ `n - 1` edge. `A` là spanning tree nằm trong một MST `T`; hai tập cùng `n - 1` edge nên `A = T`.

### Prim

Cùng invariant, với cut `(tập node đã trong tree, phần còn lại)`: edge rẻ nhất nối tree ra ngoài chính là light edge của cut này, và các edge đã chọn đều nằm trong tree nên không cắt qua cut.

**Hệ quả.** Mọi MST của một graph có cùng tổng weight (vì cùng là giá trị nhỏ nhất). Nếu mọi weight khác nhau thì MST là **duy nhất**: khi đó mọi edge của MST đều "bắt buộc".

## Độ phức tạp {#complexity}

**Kruskal.** Sort O(m log m) = O(m log n) (vì `m < n²`); tối đa `m` lần `union`, mỗi lần O(α(n)) amortized. Tổng **O(m log n)** time, **O(n)** space cho DSU (cộng O(m) cho bản sao đã sort).

**Prim với heap.** Mỗi edge đẩy tối đa một lần vào heap (cỡ ≤ `m`): **O(m log n)** time, O(n + m) space.

**Prim với array** `minEdge[]`, không heap: `n` lần chọn node nhỏ nhất, mỗi lần quét `n` node: **O(n²)** time, O(n) space. Trên complete graph (`m = n(n - 1)/2`) đây là cách nhanh nhất: Kruskal và Prim heap đều O(n² log n).

| Cách giải | Time | Space | Hợp với |
| --- | --- | --- | --- |
| Thử mọi tập `n - 1` edge | cỡ `C(m, n-1)·n` | O(n) | không dùng được |
| Kruskal (sort + DSU) | O(m log n) | O(n + m) | sparse graph, edge cho sẵn thành list |
| Prim + heap | O(m log n) | O(n + m) | adjacency list |
| Prim + array `minEdge[]` | O(n²) | O(n) | dense / complete graph, chi phí tính từ toạ độ |

## Các dạng {#variants}

Bốn dạng: hai thuật toán dựng MST, rồi hai cách dùng **thứ tự weight** của Kruskal cho câu hỏi khác.

### Kruskal: edge list, sort theo weight {#kruskal}

**Dấu hiệu.** Cho sẵn danh sách edge có weight, "nối mọi node với tổng nhỏ nhất", "bỏ edge mà vẫn connected"; sparse graph.

**Khác template.** Template gốc. Hai mở rộng hay gặp:

```java
// Find Critical and Pseudo-Critical Edges: rerun Kruskal with one edge banned or forced
long without = mstWith(n, edges, i, -1);         // skip edge i; MAX_VALUE if disconnected
long forced  = mstWith(n, edges, -1, i);         // take edge i first
if (without > best) critical.add(i);
else if (forced == best) pseudo.add(i);
```

**Ví dụ.** Find Critical and Pseudo-Critical Edges, `n = 5`, edge `[[0,1,1],[1,2,1],[2,3,2],[0,3,2],[0,4,3],[3,4,3],[1,4,6]]`: critical là edge 0 và 1 (bỏ đi thì tổng tăng), pseudo-critical là 2, 3, 4, 5 (có mặt trong một MST nhưng không phải mọi MST). Trên graph `A..E` của bài, weight khác nhau nên MST duy nhất: cả 4 edge của nó đều critical, không có edge pseudo-critical.

Roads in HackerLand: weight là `2^c` với các `c` khác nhau, nên một path có edge lớn nhất nhỏ hơn thì **ngắn hơn** (tổng các lũy thừa 2 nhỏ hơn `2^c` luôn bé hơn `2^c`), tức shortest path giữa hai node bất kỳ đi trên MST. Mỗi edge MST nằm trên path của `sub · (n - sub)` cặp node (`sub` là kích thước subtree phía dưới nó), nên tổng mọi distance là `Σ 2^c · sub · (n - sub)`. Ví dụ của đề ra 68, in dạng binary `1000100`.

Các lần `union` của ví dụ Find Critical and Pseudo-Critical Edges, theo thứ tự đã sort (weight 1, 1, 2, 2, 3, 3, 6): ba lần trả `false` là ba edge Kruskal bỏ.

```viz
scene: union-find
input: 0-1 1-2 2-3 0-3 0-4 3-4 1-4
predict: false
```

### Prim: mọc tree từ một node {#prim}

**Dấu hiệu.** Complete graph: mọi cặp điểm nối được, chi phí tính từ toạ độ (khoảng cách Manhattan); hoặc graph cho bằng adjacency list.

**Khác template.** Heap chứa `{weight của một edge, node}`, không phải tổng path như Dijkstra; node vào tree lúc **lấy ra**:

```java
int[] cur = pq.poll();
if (inTree[cur[1]]) continue;                    // stale: joined through a cheaper edge
inTree[cur[1]] = true;
total += cur[0];                                 // the edge weight, not a path length
for (int[] e : g.get(cur[1]))
    if (!inTree[e[0]]) pq.offer(new int[]{e[1], e[0]});
```

**Ví dụ.** Graph `A..E`, bắt đầu ở `A`:

```text
lấy     quyết định             total   đẩy vào heap
(0,A)   A vào tree             0       (1,B) (3,C)
(1,B)   B vào tree             1       (4,C) (5,D)
(3,C)   C vào tree             4       (2,D) (6,E)
(2,D)   D vào tree             6       (7,E)
(4,C)   C đã trong tree: bỏ
(5,D)   D đã trong tree: bỏ
(6,E)   E vào tree             12
```

Complete graph thì bỏ heap: giữ `minEdge[v]` = edge rẻ nhất từ tree tới `v`, mỗi bước quét `n` node chọn `v` nhỏ nhất rồi cập nhật `minEdge` từ nó, O(n²). Min Cost to Connect All Points với `[[0,0],[2,2],[3,10],[5,2],[7,0]]` cho 20. Optimize Water Distribution in a Village thêm **node ảo** `0` nối tới mỗi nhà với weight bằng chi phí đào giếng ở nhà đó: đào giếng thành chọn edge tới node ảo, bài trở thành MST trên `n + 1` node (`wells = [1, 2, 2]`, ống `1-2` và `2-3` giá 1 cho 3).

### Bottleneck: edge lớn nhất trên path nhỏ nhất {#bottleneck}

**Dấu hiệu.** Chi phí của một path là edge **lớn nhất** trên nó (độ chênh, mực nước, giới hạn); "có path nào mà mọi edge `< limit` không", nhiều query như vậy.

**Khác template.** Tính chất: với mọi cặp `u, v`, path giữa chúng **trong MST** có edge lớn nhất nhỏ nhất trong mọi path của `G`. (Nếu một path `P` của `G` có mọi edge nhẹ hơn edge `e` nặng nhất trên path MST, bỏ `e` khỏi MST chia tree làm hai phía; `P` phải cắt qua bằng một edge nhẹ hơn `e`, thay vào được spanning tree nhẹ hơn: mâu thuẫn.) Nên chạy Kruskal và dừng ngay khi `u`, `v` cùng nhóm: weight edge vừa lấy là đáp án. Nhiều query: sort query theo `limit`, thêm dần các edge `< limit`:

```java
for (int qi : order) {                           // query indices sorted by limit
    while (e < sorted.length && sorted[e][2] < queries[qi][2]) {
        union(sorted[e][0], sorted[e][1]);       // every edge lighter than the limit
        e++;
    }
    answer[qi] = find(queries[qi][0]) == find(queries[qi][1]);
}
```

**Ví dụ.** Graph `A..E`, từ `B` tới `D`: edge thẳng `B-D` có max 5, `B-C-D` có max 4, còn path trong MST `B-A-C-D` có max `max(1, 3, 2) = 3`, và 3 là nhỏ nhất. Checking Existence of Edge Length Limited Paths, `n = 5`, edge `0-1 10`, `1-2 5`, `2-3 9`, `3-4 13`, query `(0, 4, 14)` và `(1, 4, 13)`: `[true, false]` (cần edge `3-4 13`, mà `13 < 13` sai). Path With Minimum Effort giải bằng cách này cũng ra 2, đúng như Dijkstra minimax ở pattern shortest path.

### Kruskal ngược: cắt edge để tách {#reverse-kruskal}

**Dấu hiệu.** Tree (hoặc graph) có một số node đặc biệt; xoá edge tốn ít nhất để không còn path nào giữa hai node đặc biệt.

**Khác template.** Đảo bài toán: **giữ lại** nhiều weight nhất. Duyệt edge từ **nặng** tới nhẹ; giữ edge (gộp nhóm) trừ khi cả hai nhóm đều đã chứa node đặc biệt; edge không giữ được thì cộng vào đáp án:

```java
int a = find(r[0]), b = find(r[1]);
if (hasMachine[a] && hasMachine[b]) { cut += r[2]; continue; }   // keeping it would join two machines
union(a, b);
hasMachine[find(a)] = hasMachine[a] || hasMachine[b];
```

**Ví dụ.** Matrix, tree `2-1 8`, `1-0 5`, `2-4 5`, `1-3 4`, máy ở `2, 4, 0`: giữ `2-1 8`, cắt `1-0 5` và `2-4 5`, giữ `1-3 4`; đáp án 10.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Nối **mọi** node với **tổng** chi phí nhỏ nhất | MST |
| Edge list cho sẵn, sparse | Kruskal |
| Mọi cặp điểm nối được, chi phí từ toạ độ | Prim O(n²) không heap |
| Chọn giữa "tự làm tại chỗ" và "nối vào nơi khác" | Node ảo + MST |
| Edge nào có trong mọi MST / trong một MST nào đó | Kruskal chạy lại với edge bị cấm / bị ép |
| Chi phí path là edge lớn nhất; "mọi edge < limit" | Bottleneck: Kruskal tới khi hai đầu cùng nhóm |
| Cắt edge rẻ nhất để tách các node đặc biệt | Kruskal ngược |
| Chi phí nhỏ nhất **từ một node** tới từng node | Không phải MST: shortest path (Dijkstra) |
| Chỉ hỏi có connected không, không có weight | Không cần MST: DSU hay BFS |

**MST hay shortest path?**

| Câu hỏi | MST (Kruskal / Prim) | Shortest path (Dijkstra) |
| --- | --- | --- |
| Tối ưu cái gì | Tổng weight của tập edge được chọn | Độ dài path từ `s` tới từng node |
| Kết quả | Một tree chung, không có source | Shortest-path tree từ `s` |
| Key | Weight của **một** edge | `dist[u] + w`, tổng cả path |
| Weight âm | Không ảnh hưởng | Dijkstra sai |
| Dùng nhầm chỗ thì | Cho bài shortest path: path giữa hai node trong MST không nhất thiết ngắn nhất: tam giác `s-a 2`, `s-b 2`, `a-b 1` có MST `{a-b, s-a}` nên `s → b` trong MST dài 3, không phải 2 | Cho bài MST: shortest-path tree của tam giác đó là `{s-a, s-b}`, tổng 4, đắt hơn MST 3 |

## Lỗi thường gặp {#pitfalls}

- **Prim đánh dấu node lúc đẩy vào heap.** Triệu chứng: tổng lớn hơn đúng. Nguyên nhân: edge rẻ hơn tới node đó tìm thấy sau bị bỏ. Sửa: đánh dấu lúc lấy ra, bỏ bản ghi cũ (Prim's (MST) : Special Subtree).
- **Không kiểm tra đủ `n - 1` edge.** Triệu chứng: graph không connected mà vẫn trả một tổng (của một forest). Sửa: `used == n - 1 ? total : -1` (Road Reparation trả `IMPOSSIBLE`).
- **Sort làm mất index ban đầu.** Triệu chứng: trả về sai số thứ tự edge. Sửa: gắn index vào edge, hoặc sort một array index (Find Critical and Pseudo-Critical Edges in Minimum Spanning Tree).
- **Bỏ một edge làm graph rời ra mà vẫn so tổng như thường.** Triệu chứng: edge critical bị báo là không critical. Sửa: thiếu `n - 1` edge thì coi tổng là vô cực (Find Critical and Pseudo-Critical Edges in Minimum Spanning Tree).
- **Tổng tràn kiểu số.** Triệu chứng: tổng âm. Nguyên nhân: `n - 1` edge cỡ 10⁹ vượt `int`; với `2^c` thì vượt cả `long`. Sửa: `long`, hoặc cộng vào array bit có nhớ / `BigInteger` (Roads in HackerLand).
- **Bottleneck dùng `≤` thay vì `<`.** Triệu chứng: query ở đúng ngưỡng trả sai. Sửa: đọc kỹ "strictly less" và thêm edge khi `w < limit` (Checking Existence of Edge Length Limited Paths).
- **Kruskal ngược mà quên cập nhật nhóm chứa node đặc biệt sau khi gộp.** Triệu chứng: cắt thiếu. Sửa: sau `union`, root mới mang cờ `hasMachine` của cả hai nhóm (Matrix).

## Tự kiểm tra {#self-check}

```quiz
q: 1000 điểm trên mặt phẳng, nối hai điểm tốn khoảng cách Manhattan giữa chúng; nối tất cả với tổng nhỏ nhất. Cách nào nhanh nhất?
- Dijkstra từ điểm 0
- Kruskal trên cả `n(n - 1)/2` edge
- Prim với array `minEdge[]`, O(n²) *
- Floyd-Warshall
why: Complete graph có khoảng 5·10⁵ edge. Prim array chỉ O(n²) = 10⁶, không cần tạo edge list; Kruskal phải sort cả 5·10⁵ edge. Dijkstra tối ưu path từ một điểm, không phải tổng.
q: Cut property nói gì?
- Edge nặng nhất của graph không bao giờ nằm trong MST
- Light edge của một cut bất kỳ nằm trong một MST nào đó *
- Mọi spanning tree có cùng tổng weight
- MST luôn chứa edge nhẹ nhất của từng node
why: Thêm light edge `e` vào một MST không chứa nó tạo cycle; cycle phải cắt qua cut bằng edge `f` khác với `w(f) ≥ w(e)`, đổi `f` lấy `e` không làm tree đắt hơn.
q: Kruskal xét edge `B-C` (4) khi `B` và `C` đã cùng nhóm. Vì sao bỏ nó là an toàn?
- Vì 4 lớn hơn trung bình
- Vì `B` và `C` đã nối bằng các edge đã lấy; thêm `B-C` tạo cycle, và nó nặng nhất trên cycle đó *
- Vì `B` đã có đủ edge
- Vì Kruskal chỉ lấy `n / 2` edge
why: Các edge đã lấy đều rẻ hơn (xét trước), nên `B-C` là edge nặng nhất trên cycle vừa tạo: theo cycle property nó không cần cho MST.
q: Time của Kruskal trên graph `n` node, `m` edge là bao nhiêu?
- O(n + m)
- O(m log n), phần lớn là sort *
- O(n²)
- O(m·n)
why: Sort `m` edge mất O(m log m) = O(m log n); `m` lần `union` với DSU gần như O(1) mỗi lần.
q: Chi phí của một path là edge lớn nhất trên nó; hỏi chi phí nhỏ nhất giữa `u` và `v`. Cách nào đúng?
- Chạy Kruskal, dừng khi `u` và `v` cùng nhóm; weight edge vừa lấy là đáp án *
- Tổng weight của path trong MST
- BFS ít edge nhất
- Prim từ `u`, đáp án là tổng
why: Path trong MST có edge lớn nhất nhỏ nhất trong mọi path; Kruskal thêm edge theo thứ tự tăng, nên edge làm `u`, `v` vừa nối nhau chính là edge lớn nhất trên path đó.
q: Mọi edge của graph có weight khác nhau. Có bao nhiêu MST?
- Có thể nhiều
- Đúng một *
- Bằng số node
- Không xác định
why: Khi weight khác nhau, light edge của mỗi cut là duy nhất và mọi lựa chọn của Kruskal bị ép: MST duy nhất, mọi edge của nó đều critical.
```

# Thực hành {#practice}

## Bài mẫu: Kruskal (MST): Really Special Subtree {#worked-example}

**Đề.** Cho connected undirected graph `n` node (đánh số `1..n`) và danh sách edge có weight, có thể có nhiều edge giữa hai node. Dựng MST bằng Kruskal (hoà weight thì ưu tiên edge có tổng hai đầu nhỏ hơn) và trả về tổng weight của nó.

**Phân tích.** "Nối mọi node, tổng nhỏ nhất", edge cho sẵn thành list: dạng **Kruskal**, đúng template. Luật hoà chỉ ảnh hưởng **tập edge** được chọn, không ảnh hưởng **tổng**: mọi MST có cùng tổng weight (phần Tính đúng đắn), nên không cần cài luật hoà khi chỉ trả tổng. Node đánh số từ 1 nên DSU cỡ `n + 1`.

**Dry run** với ví dụ 1 của đề: `n = 4`, edge `1-2 5`, `1-3 3`, `4-1 6`, `2-4 7`, `3-2 4`, `3-4 5`.

```text
sau khi sort: 1-3 (3), 3-2 (4), 1-2 (5), 3-4 (5), 4-1 (6), 2-4 (7)

edge      find      quyết định              total  used  nhóm
1-3 (3)   1, 3      khác nhóm: lấy          3      1     {1,3} {2} {4}
3-2 (4)   1, 2      khác nhóm: lấy          7      2     {1,2,3} {4}
1-2 (5)   1, 1      cùng nhóm: bỏ (cycle)   7      2     {1,2,3} {4}
3-4 (5)   1, 4      khác nhóm: lấy          12     3     {1,2,3,4}
used = n - 1 = 3: dừng, không cần xét 4-1 và 2-4

đáp án: 12
```

Hai edge cùng weight 5: `1-2` (tổng đầu 3) xét trước `3-4` (tổng đầu 7), đúng luật hoà; `Arrays.sort` trên object là stable nên giữ thứ tự input, và ở đây thứ tự input trùng với luật. Ví dụ 2 của đề (5 node, edge `1-2 20`, `1-3 50`, `1-4 70`, `1-5 90`, `2-3 30`, `3-4 40`, `4-5 60`) cho 150.

**Code.**

```java
static int kruskals(int gNodes, List<Integer> gFrom, List<Integer> gTo, List<Integer> gWeight) {
    int m = gFrom.size();
    int[][] edges = new int[m][];
    for (int i = 0; i < m; i++) edges[i] = new int[]{gFrom.get(i), gTo.get(i), gWeight.get(i)};
    Arrays.sort(edges, (a, b) -> a[2] != b[2] ? Integer.compare(a[2], b[2])
                                              : Integer.compare(a[0] + a[1], b[0] + b[1]));
    parent = new int[gNodes + 1];                    // nodes are 1..gNodes
    size = new int[gNodes + 1];
    for (int i = 0; i <= gNodes; i++) { parent[i] = i; size[i] = 1; }
    int total = 0, used = 0;
    for (int[] e : edges) {
        if (!union(e[0], e[1])) continue;            // closes a cycle
        total += e[2];
        if (++used == gNodes - 1) break;
    }
    return total;
}
```

`parent`, `size`, `find`, `union` là phần DSU ở template (khai báo `static` cho hàm `static` này). Comparator thứ hai cài luật hoà cho đúng đề, dù tổng không phụ thuộc vào nó.

**Độ phức tạp.** O(m log m) cho sort, O(m·α(n)) cho DSU: **O(m log n)** time, **O(n + m)** space.

**Edge case.**

- Nhiều edge giữa hai node: edge nặng hơn tự bị bỏ vì lúc xét tới thì hai đầu đã cùng nhóm.
- `n = 1`: không cần edge nào, trả 0 (vòng lặp không lấy gì, `used = 0 = n - 1`).
- Đề bảo đảm connected; bài không bảo đảm (Road Reparation) thì kiểm tra `used == n - 1`.
- Tổng có thể vượt `int` ở bài khác: dùng `long`.

## Luyện template {#template-drill}

```parsons
title: Kruskal: sort the edges, take those that join two groups
---
long kruskal(int n, int[][] edges) {
    int[][] sorted = edges.clone();
    Arrays.sort(sorted, (a, b) -> Integer.compare(a[2], b[2]));   // @key
    long total = 0;
    int used = 0;
    for (int[] e : sorted) {
        if (!union(e[0], e[1])) continue;                         // @key
        total += e[2];
        if (++used == n - 1) break;                               // @key
    }
    return used == n - 1 ? total : -1;                            // @key
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 23 "Minimum Spanning Trees": mục 23.1 "Growing a minimum spanning tree" (safe edge, cut tôn trọng `A`, light edge, định lý dùng ở phần Tính đúng đắn), mục 23.2 "The algorithms of Kruskal and Prim".
- Cormen và cộng sự, sách trên, chương 21 "Data Structures for Disjoint Sets": DSU bên trong Kruskal.
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 4.3 "Minimum Spanning Trees": cut property, Prim (lazy và eager), Kruskal.
- [cp-algorithms: Kruskal with DSU](https://cp-algorithms.com/graph/mst_kruskal_with_dsu.html)
- [LeetCode tag: Minimum Spanning Tree](https://leetcode.com/problem-list/minimum-spanning-tree/)
