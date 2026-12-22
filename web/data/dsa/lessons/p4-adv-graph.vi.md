# Lý thuyết {#theory}

## Bài toán {#problem}

**Ký hiệu dùng suốt bài.**

- `G = (V, E)`: graph có `n = |V|` node đánh số `0..n-1` và `m = |E|` edge. Phần bridge và articulation point xét **undirected** graph; phần Euler xét cả directed lẫn undirected.
- **Bridge** (critical connection): edge mà bỏ đi thì số connected component tăng.
- **Articulation point** (cut vertex): node mà bỏ đi, cùng các edge của nó, thì số connected component tăng.
- **Euler path**: path đi qua **mỗi edge đúng một lần** (một node được đi qua nhiều lần). **Euler circuit**: Euler path kết thúc ở chính node bắt đầu.
- `deg(v)`: số edge chạm `v` (undirected); `in(v)`, `out(v)`: số edge vào, ra (directed).

**Hai bài toán.**

| Bài toán | Input | Output |
| --- | --- | --- |
| Cut structure | undirected `G` | mọi bridge và mọi articulation point |
| Euler | `G` | một Euler path (hay circuit), hoặc báo không có |

**Ví dụ.**

```text
0 --- 1          4
 \   /          / \
  \ /          /   \
   2 -------- 3 --- 5 --- 6
```

Edge: `0-1`, `0-2`, `1-2`, `2-3`, `3-4`, `3-5`, `4-5`, `5-6`.

- Bridge: `2-3` (bỏ đi thì `{0, 1, 2}` rời `{3, 4, 5, 6}`) và `5-6`.
- Articulation point: `2`, `3`, `5`. Node `4` thì không: bỏ `4`, node `3` và `5` vẫn nối trực tiếp.
- Euler path: không có. Bậc các node là `2, 2, 3, 3, 2, 3, 1`; bốn node bậc lẻ (`2, 3, 5, 6`), trong khi Euler path cho phép nhiều nhất hai.

## Ý tưởng {#idea}

**Brute force.** Bỏ thử từng edge rồi DFS kiểm tra còn connected không: `m` lần DFS, **O(m·(n + m))**. Với articulation point, bỏ thử từng node: O(n·(n + m)). `n = m = 10⁵` là khoảng 10¹⁰ phép tính. Với Euler, thử mọi thứ tự edge: `m!`.

**Phần bị thừa.** Mỗi lần DFS lại duyệt cả graph, trong khi **một** lần DFS đã cho đủ thông tin về mọi cycle: một edge là bridge khi và chỉ khi nó **không nằm trên cycle nào**.

**Quan sát then chốt 1: DFS tree của undirected graph.** Khi DFS một undirected graph, mỗi edge hoặc là **tree edge** (DFS dùng nó để đi xuống node mới), hoặc là **back edge** nối một node với một **ancestor** của nó; không có edge nối hai nhánh khác nhau. Vậy từ subtree của `v` chỉ có hai cách thoát lên trên: tree edge `(parent, v)`, hoặc một back edge lên ancestor. Ghi cho mỗi node:

- `tin[v]`: thời điểm DFS vào `v` (0, 1, 2, …).
- `low[v]`: `tin` nhỏ nhất mà subtree của `v` với tới được bằng **một** back edge (tính cả `tin[v]`).

Tree edge `(u, v)` là bridge khi `low[v] > tin[u]`: subtree của `v` không có back edge nào lên tới `u` hay cao hơn. Đây là thuật toán **Tarjan** (low-link), một lần DFS, O(n + m).

**Quan sát then chốt 2: Euler.** Mỗi lần path đi **qua** một node, nó dùng một edge vào và một edge ra. Nên mọi node trừ đầu và cuối phải cân bằng (undirected: bậc chẵn; directed: `in = out`). Ngược lại, khi điều kiện bậc thoả, cứ đi theo edge chưa dùng thì chỉ kẹt được ở node cuối; phần edge còn sót tạo thành các cycle gắn vào những node đã đi qua, và có thể **chèn** vào đúng chỗ. Đây là thuật toán **Hierholzer**, O(m).

DFS trên graph ví dụ, xét neighbor theo số tăng dần: thứ tự thăm `0, 1, 2, 3, 4, 5, 6`, và các DFS tree edge `0-1`, `1-2`, `2-3`, `3-4`, `4-5`, `5-6`; ba edge còn lại `0-2`, `3-5` là back edge (`2-0` nhìn từ `2`, `5-3` nhìn từ `5`).

```viz
scene: graph-dfs
input: 0-1 0-2 1-2 2-3 3-4 3-5 4-5 5-6
start: 0
predict: true
```

## Thuật toán {#algorithm}

### Tarjan: bridge và articulation point

1. `tin[v] = -1` với mọi `v` (chưa thăm), `timer = 0`.
2. Với mỗi `s` chưa thăm, gọi `dfs(s, -1)`. Trong `dfs(u, parentEdge)`:
   1. `tin[u] = low[u] = timer++`.
   2. Với mỗi edge `(u, v)` có id `id`:
      1. `id == parentEdge`: đó là edge vừa đi xuống, bỏ qua.
      2. `v` chưa thăm (tree edge): `dfs(v, id)`; rồi `low[u] = min(low[u], low[v])`; nếu `low[v] > tin[u]` thì `(u, v)` là bridge; nếu `u` không phải root và `low[v] ≥ tin[u]` thì `u` là articulation point.
      3. `v` đã thăm (back edge): `low[u] = min(low[u], tin[v])`.
   3. `u` là root (`parentEdge == -1`) và có từ 2 child trong DFS tree: `u` là articulation point.

```java
List<List<int[]>> adj;                  // adj.get(u) = list of {v, edge id}
int[] tin, low;                         // tin[u] == -1: not visited yet
int timer = 0;
List<int[]> bridges = new ArrayList<>();
boolean[] isCut;

void dfs(int u, int parentEdge) {
    tin[u] = low[u] = timer++;
    int children = 0;
    for (int[] e : adj.get(u)) {
        int v = e[0], id = e[1];
        if (id == parentEdge) continue;           // the edge we came down by, not a parallel twin
        if (tin[v] == -1) {                       // tree edge
            children++;
            dfs(v, id);
            low[u] = Math.min(low[u], low[v]);
            if (low[v] > tin[u]) bridges.add(new int[]{u, v});
            if (parentEdge != -1 && low[v] >= tin[u]) isCut[u] = true;
        } else {                                  // back edge to an ancestor
            low[u] = Math.min(low[u], tin[v]);
        }
    }
    if (parentEdge == -1 && children >= 2) isCut[u] = true;   // the DFS root
}
// Arrays.fill(tin, -1); isCut = new boolean[n]; then dfs(s, -1) for every s still at -1
```

Nhánh `else` cũng gặp edge nhìn **xuống** một descendant đã thăm xong (như `3-5` nhìn từ `3`); khi đó `tin[v] > tin[u]` nên `min` không đổi gì.

### Hierholzer: Euler path

1. Kiểm tra điều kiện bậc (phần Tính đúng đắn) và chọn node đầu: directed thì node có `out - in = 1`, nếu không có thì node bất kỳ có edge; undirected thì một node bậc lẻ, nếu không có thì node bất kỳ có edge.
2. Đẩy node đầu vào stack. Trong khi stack còn phần tử:
   1. Node trên đỉnh còn edge chưa dùng: lấy một edge, **xoá** nó, đẩy node ở đầu kia vào stack.
   2. Hết edge: lấy node ra khỏi stack, thêm vào **đầu** `route`.
3. `route` có đúng `m + 1` node là một Euler path; ít hơn nghĩa là các edge không connected.

```java
// g: node -> its unused out-edges (PriorityQueue: smallest name first)
List<String> euler(Map<String, PriorityQueue<String>> g, String start) {
    LinkedList<String> route = new LinkedList<>();
    Deque<String> stack = new ArrayDeque<>();
    stack.push(start);
    while (!stack.isEmpty()) {
        PriorityQueue<String> out = g.get(stack.peek());
        if (out != null && !out.isEmpty()) stack.push(out.poll());   // use the edge once
        else route.addFirst(stack.pop());                            // no edge left: post-order
    }
    return route;              // m + 1 nodes, otherwise some edges were unreachable
}
```

Stack tường minh thay cho recursion: với 10⁵ edge, recursion sâu 10⁵ level dễ gây `StackOverflowError`.

## Tính đúng đắn {#correctness}

### Tarjan

**Bổ đề (DFS tree).** Trong DFS của undirected graph, mọi edge `(x, y)` đều là tree edge hoặc back edge. Giả sử DFS vào `x` trước `y`. Lúc còn ở trong `x`, edge `(x, y)` sẽ được xét; nếu `y` chưa thăm thì nó thành tree edge; nếu đã thăm thì `y` được thăm **trong lúc** `x` còn đang mở, tức `y` là descendant của `x`. Vậy không có edge nào nối hai nhánh rời nhau.

**Invariant.** Khi `dfs(u)` kết thúc, `low[u]` bằng `min` của `tin[u]` và `tin[w]` với mọi back edge `(x, w)` có `x` trong subtree của `u` (trừ chính tree edge đi xuống `x`). Chứng minh theo thứ tự kết thúc: `low[u]` lấy `min` qua các back edge của chính `u` và qua `low[c]` của mọi child `c`, mà theo quy nạp `low[c]` đã đúng cho subtree của `c`.

**Bridge.** Tree edge `(u, v)` là bridge **khi và chỉ khi** `low[v] > tin[u]`.

- Nếu `low[v] > tin[u]`: theo bổ đề, mọi edge rời subtree của `v` mà không phải `(u, v)` đều là back edge lên một ancestor `w` của `v`, mà ancestor nào ngoài subtree đều có `tin[w] ≤ tin[u]`, nên sẽ kéo `low[v] ≤ tin[u]`. Không có edge như vậy: `(u, v)` là đường duy nhất ra khỏi subtree, bỏ nó thì subtree rời ra.
- Nếu `low[v] ≤ tin[u]`: có back edge từ một `x` trong subtree của `v` lên `w` với `tin[w] ≤ tin[u]`, tức `w` là `u` hoặc ancestor của `u`. Đi tree edge từ `w` xuống `u`, sang `v`, xuống `x`, rồi back edge về `w`: một cycle chứa `(u, v)`, nên bỏ `(u, v)` vẫn còn đường vòng.

Bỏ qua edge vừa đi xuống **theo id**: nếu bỏ theo node cha (`v == parent`) thì edge song song thứ hai giữa `u` và cha, vốn tạo cycle, cũng bị bỏ, và edge đó bị báo nhầm là bridge.

**Articulation point.** Node `u` không phải root là articulation point khi và chỉ khi có child `v` với `low[v] ≥ tin[u]`: subtree của `v` lên cao nhất là **chính `u`**, nên bỏ `u` thì nó rời khỏi phần phía trên. Dấu là `≥` (được chạm `u`) chứ không phải `>`, vì bỏ **node** `u` thì mọi back edge chạm `u` cũng mất. Root không có gì phía trên: nó là articulation point khi có từ 2 child, vì theo bổ đề không có edge nào nối hai subtree con của root.

### Hierholzer

**Định lý Euler.** Xét các edge nằm trong một connected component (bỏ qua node cô lập).

| Graph | Có Euler circuit khi và chỉ khi | Có Euler path (không khép) khi và chỉ khi |
| --- | --- | --- |
| Undirected | mọi node bậc chẵn | đúng 2 node bậc lẻ (là hai đầu) |
| Directed | `in(v) = out(v)` với mọi `v` | đúng một node `out - in = 1` (đầu), một node `in - out = 1` (cuối), còn lại cân bằng |

Chiều "chỉ khi" là lập luận cặp edge vào / ra ở phần Ý tưởng. Chiều "khi" do Hierholzer dựng ra path.

**Invariant.** (H1) Các node trong stack, từ đáy lên đỉnh, là một walk từ node đầu đi bằng các edge đã xoá. (H2) `route`, từ đầu tới cuối, là một walk kết thúc ở node cuối, và có edge đã xoá nối node đỉnh stack với node đầu `route`.

**Duy trì và kết thúc.** Đẩy một node là kéo dài walk ở (H1). Lấy ra node `x` chỉ xảy ra khi `x` hết edge; theo điều kiện bậc, node đầu tiên rơi vào trường hợp này phải là node cuối (mọi node khác đã vào bằng một edge thì còn edge ra). Node bị lấy ra được nối vào đầu `route`, giữ (H2). Một node `y` còn trong stack mà còn edge thì các edge đó tạo một walk khép quanh `y` (vẫn do điều kiện bậc), được đi khi stack lùi về `y` và nằm đúng chỗ trong `route`: đây là bước "chèn cycle". Mỗi edge bị xoá đúng một lần và mỗi node được đẩy vào thì cũng được lấy ra, nên cuối cùng `route` chứa đủ `m` edge.

## Độ phức tạp {#complexity}

**Tarjan.** Mỗi node được `dfs` một lần, mỗi undirected edge được xét hai lần (từ hai đầu): **O(n + m)** time; **O(n + m)** space cho adjacency list, `tin`, `low` và recursion. Recursion sâu tới `n` level: chạy thử trên path 10⁵ node, `dfs` recursive ném `StackOverflowError` trên main thread, và chạy xong trong một `Thread` có stack 64 MB (`new Thread(null, task, "dfs", 1 << 26)`).

**Hierholzer.** Mỗi edge bị xoá một lần, mỗi lần kéo theo một lần đẩy và một lần lấy ra: **O(n + m)**. Cần thứ tự từ điển nhỏ nhất thì adjacency list là `PriorityQueue`: **O(m log m)**.

| Cách giải | Time | Space |
| --- | --- | --- |
| Bridge: bỏ từng edge rồi DFS | O(m·(n + m)) | O(n + m) |
| Articulation point: bỏ từng node rồi DFS | O(n·(n + m)) | O(n + m) |
| Tarjan, một lần DFS | O(n + m) | O(n + m) |
| Euler: thử mọi thứ tự edge | O(m!·m) | O(m) |
| Hierholzer | O(n + m), O(m log m) nếu cần thứ tự từ điển | O(n + m) |

## Các dạng {#variants}

Hai dạng ứng với hai bài toán. Mỗi dạng có vài biến thể nhỏ ở cách dựng graph và ở điều kiện.

### Low-link: bridge và articulation point {#low-link}

**Dấu hiệu.** "Connection nào mà đứt thì có máy mất liên lạc", "thành phố / đường nào bắt buộc", single point of failure; `n, m` tới 10⁵ nên không bỏ thử từng cái được.

**Khác template.** Template gốc. Ba chỗ hay đổi:

```java
if (low[v] > tin[u]) bridges.add(...);                         // bridge: strictly greater
if (parentEdge != -1 && low[v] >= tin[u]) isCut[u] = true;     // cut vertex: >=, not for the root
if (id == parentEdge) continue;                                // skip by edge id when edges repeat
```

**Ví dụ.** Edge song song: `0-1` hai lần và `1-2`. Bỏ qua theo id: chỉ `1-2` là bridge (đúng: hai edge `0-1` tạo cycle). Bỏ qua theo node cha (`v == parent`): báo thêm `0-1`, sai. Grid cũng là graph: Minimum Number of Days to Disconnect Island có đáp án 0, 1 hoặc 2; là 1 khi có một cell đất là articulation point (hoặc đảo chỉ có một cell). `[[1,1,1]]` cho 1 (cell giữa là articulation point), `[[0,1,1,0],[0,1,1,0],[0,0,0,0]]` cho 2 (khối 2 × 2 không có articulation point). Necessary Roads là danh sách bridge, Necessary Cities là danh sách articulation point.

### Euler path và Euler circuit {#euler}

**Dấu hiệu.** Dùng **mỗi edge (vé, quân domino, cặp nối đuôi) đúng một lần**; "sắp các cặp `[a, b]` sao cho đuôi cặp trước bằng đầu cặp sau"; string ngắn nhất chứa mọi chuỗi `n` ký tự.

**Khác template.** Ba chỗ:

```java
// 1. Start node: out - in = 1 if it exists (directed)
Map<Integer, Integer> balance = new HashMap<>();
for (int[] p : pairs) { balance.merge(p[0], 1, Integer::sum); balance.merge(p[1], -1, Integer::sum); }
int start = pairs[0][0];                                   // a circuit: any node with an edge
for (var e : balance.entrySet()) if (e.getValue() == 1) start = e.getKey();

// 2. Undirected: one id per edge, mark it used so the other end skips it
while (ptr[u] < g.get(u).size() && used[g.get(u).get(ptr[u])[1]]) ptr[u]++;
if (ptr[u] == g.get(u).size()) { route.add(stack.pop()); continue; }
int[] e = g.get(u).get(ptr[u]);
used[e[1]] = true;
stack.push(e[0]);

// 3. Cracking the Safe: nodes are (n-1)-digit strings, typing digit d is the edge u -> (u*k + d) % k^(n-1)
```

**Ví dụ.** Vé `JFK→KUL`, `JFK→NRT`, `NRT→JFK`, bắt đầu ở `JFK`, ưu tiên tên nhỏ hơn:

```text
stack            việc làm                          route
[JFK]            JFK còn KUL, NRT: đi KUL
[JFK KUL]        KUL hết vé: lấy ra               KUL
[JFK]            JFK còn NRT: đi NRT
[JFK NRT]        NRT còn JFK: đi JFK
[JFK NRT JFK]    JFK hết vé: lấy ra               JFK KUL
[JFK NRT]        NRT hết vé: lấy ra               NRT JFK KUL
[JFK]            JFK hết vé: lấy ra               JFK NRT JFK KUL
```

Đi `KUL` trước là ngõ cụt, nhưng `KUL` được ghi đầu tiên nên rơi về cuối route; cycle `JFK → NRT → JFK` được chèn vào trước nó.

Valid Arrangement of Pairs, `[[5,1],[4,5],[11,9],[9,4]]`: node `11` có `out - in = 1`, đáp án `[[11,9],[9,4],[4,5],[5,1]]`. Với `[[1,2],[1,3],[2,1]]`, nếu từ `1` đi `1 → 3` trước thì kẹt ở `3` ngay; `3` được ghi vào cuối `route`, rồi stack lùi về `1` và đi nốt cycle `1 → 2 → 1`; kết quả `[[1,2],[2,1],[1,3]]`, đúng thứ tự. Mail Delivery (undirected circuit): "bowtie" `0-1, 1-2, 2-0, 0-3, 3-4, 4-0` từ `0` cho `0 1 2 0 3 4 0`. Cracking the Safe: graph có `kⁿ⁻¹` node, mỗi node bậc ra `k`, nên luôn có Euler circuit; đáp án dài `kⁿ + n - 1`, ví dụ `n = 2`, `k = 2` cho `"00110"` chứa đủ `00, 01, 11, 10`.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Edge nào bỏ đi thì graph rời ra | Bridge: Tarjan, `low[v] > tin[u]` |
| Node nào bỏ đi thì graph rời ra | Articulation point: `low[v] ≥ tin[u]`, root xét số child |
| Dùng mỗi edge đúng một lần | Euler path: kiểm tra bậc + Hierholzer |
| Sắp các cặp nối đuôi nhau | Mỗi cặp là một directed edge, Euler path |
| String ngắn nhất chứa mọi chuỗi độ dài `n` | De Bruijn: Euler circuit trên `(n-1)`-chuỗi |
| Qua mỗi **node** đúng một lần | Không phải Euler: Hamiltonian path, chỉ giải được khi `n` nhỏ (Bitmask DP) |
| Hai node có còn liên lạc sau khi **thêm** edge | Không cần low-link: DSU |
| Directed graph, nhóm node đi tới nhau được | Strongly connected component (cũng dùng `tin` / `low`), không phải bridge |

**Euler hay Hamiltonian?**

| Câu hỏi | Euler path | Hamiltonian path |
| --- | --- | --- |
| Đi qua đúng một lần | Mỗi **edge** | Mỗi **node** |
| Điều kiện tồn tại | Đếm bậc, O(n + m) | Không có điều kiện đơn giản (bài toán NP-complete) |
| Thuật toán | Hierholzer O(m) | Bitmask DP O(2ⁿ·n²), `n ≤ 20` |
| Vì sao cái kia sai | Áp Hierholzer cho bài "mỗi node một lần": nó dùng edge, có thể qua một node nhiều lần | Áp Bitmask DP cho bài "mỗi edge một lần": 2^m state, không chạy nổi với `m = 10⁵` |

## Lỗi thường gặp {#pitfalls}

- **Ghi node vào route ngay khi tới (pre-order).** Triệu chứng: route thiếu vé. Nguyên nhân: đi greedy theo tên nhỏ nhất có thể vào ngõ cụt sớm: vé `JFK→KUL`, `JFK→NRT`, `NRT→JFK` đi greedy thành `JFK, KUL` rồi kẹt. Sửa: ghi khi node **hết edge**, vào đầu `route` (Reconstruct Itinerary).
- **Bắt đầu ở node tuỳ ý.** Triệu chứng: path đứt giữa chừng. Sửa: node có `out - in = 1` (directed) hoặc node bậc lẻ (undirected) (Valid Arrangement of Pairs).
- **Recursion quá sâu.** Triệu chứng: `StackOverflowError` với 10⁵ node (đã chạy thử với path 10⁵ node). Sửa: Hierholzer bằng stack tường minh; Tarjan chạy trong `Thread` có stack lớn hoặc viết iterative (Valid Arrangement of Pairs, Necessary Roads).
- **Bỏ edge về cha theo node.** Triệu chứng: edge song song bị báo là bridge. Sửa: bỏ theo id của edge (gặp ở mọi bài cho phép nhiều edge giữa hai node).
- **Nhầm `>` với `≥`, quên luật root.** Triệu chứng: thiếu hoặc thừa articulation point; root với một child bị báo nhầm. Sửa: bridge `>`, articulation point `≥`, root theo số child (Necessary Cities).
- **Undirected Euler mà chỉ xoá edge ở một đầu.** Triệu chứng: một edge được đi hai lần. Sửa: đánh id cho mỗi edge, mảng `used[id]` (Mail Delivery).
- **Không kiểm tra connected.** Triệu chứng: in ra một path thiếu edge thay vì `IMPOSSIBLE`. Sửa: kiểm tra `route.size() == m + 1` (Mail Delivery).

## Tự kiểm tra {#self-check}

```quiz
q: Mạng 10⁵ máy chủ, 10⁵ connection; tìm mọi connection mà đứt thì có máy mất liên lạc. Chọn gì?
- Bỏ thử từng connection rồi DFS
- Một lần DFS với `tin` / `low` (Tarjan) *
- DSU thêm dần edge
- Floyd-Warshall
why: Bỏ thử là O(m·(n + m)) ≈ 10¹⁰. Tarjan tìm mọi bridge trong một lần DFS, O(n + m).
q: Tree edge `(u, v)` là bridge khi nào?
- `low[v] ≥ tin[u]`
- `low[v] > tin[u]` *
- `low[u] > tin[v]`
- `tin[v] > tin[u]`
why: `low[v] > tin[u]` nghĩa là không back edge nào từ subtree của `v` chạm tới `u` hay cao hơn: `(u, v)` là đường duy nhất ra khỏi subtree.
q: Vì sao điều kiện articulation point dùng `≥` còn bridge dùng `>`?
- Vì articulation point hiếm hơn
- Vì bỏ node `u` thì mất cả các back edge chạm vào `u`, nên subtree chỉ lên tới `u` là đã rời ra *
- Vì root được tính riêng
- Hai điều kiện thực ra giống nhau
why: Với bridge, back edge chạm `u` vẫn là đường vòng giữ subtree nối với `u`. Với articulation point, `u` bị bỏ nên đường vòng tới đúng `u` cũng mất.
q: Directed graph có node A với `out - in = 1`, node B với `in - out = 1`, mọi node khác cân bằng, các edge connected. Kết luận gì?
- Không có Euler path
- Có Euler path từ A tới B *
- Có Euler circuit
- Có Euler path từ B tới A
why: Đúng điều kiện của định lý Euler cho directed graph: node đầu dư một edge ra, node cuối dư một edge vào.
q: Vì sao Hierholzer ghi node vào route lúc nó **hết edge** chứ không lúc vừa tới?
- Để route sorted
- Để các cycle bị bỏ dở được chèn đúng chỗ: node kẹt sớm nhất chính là node cuối, nằm cuối route *
- Vì Java không thêm được vào đầu list
- Để tiết kiệm bộ nhớ
why: Theo điều kiện bậc, chỉ node cuối mới kẹt khi còn edge chưa dùng ở nơi khác; post-order đặt nó cuối cùng và chèn các cycle còn lại vào trước nó.
q: "Đi qua mỗi thành phố đúng một lần", 18 thành phố. Có dùng Hierholzer được không?
- Có, vì là path
- Không: đó là Hamiltonian path (mỗi node một lần), dùng Bitmask DP *
- Có, nếu mọi bậc chẵn
- Không, vì graph undirected
why: Euler là mỗi edge một lần. Mỗi node một lần là Hamiltonian, không có điều kiện bậc đơn giản; `n = 18` thì Bitmask DP O(2ⁿ·n²) chạy được.
```

# Thực hành {#practice}

## Bài mẫu: Critical Connections in a Network {#worked-example}

**Đề.** Có `n` máy chủ `0..n-1` và danh sách connection undirected; mọi máy liên lạc được với nhau (trực tiếp hoặc gián tiếp). Một connection là critical nếu bỏ nó đi thì có máy không liên lạc được với máy khác. Trả về mọi critical connection, thứ tự tuỳ ý.

**Phân tích.** Critical connection đúng là **bridge**. `n` tới 10⁵ nên không bỏ thử từng edge: dạng **Low-link**, chỉ cần phần bridge của template. Graph connected nên một lần `dfs(0, -1)` là đủ. Edge cho bằng list nên đánh id theo vị trí trong list.

**Dry run** với graph ở phần Bài toán, adjacency theo số tăng dần (thụt lề là đi sâu hơn):

```text
vào 0: tin = low = 0
  vào 1: tin = low = 1
    vào 2: tin = low = 2
      2-0: đã thăm, low[2] = min(2, tin[0] = 0) = 0
      vào 3: tin = low = 3
        vào 4: tin = low = 4
          vào 5: tin = low = 5
            5-3: đã thăm, low[5] = min(5, tin[3] = 3) = 3
            vào 6: tin = low = 6
            xong 6: low[6] = 6 > tin[5] = 5  → bridge 5-6
          xong 5: low[5] = 3 ≤ tin[4] = 4,  low[4] = 3
        xong 4: low[4] = 3 ≤ tin[3] = 3,    low[3] = 3
        3-5: đã thăm, nhìn xuống (tin[5] = 5), không đổi
      xong 3: low[3] = 3 > tin[2] = 2      → bridge 2-3
    xong 2: low[2] = 0 ≤ tin[1] = 1,        low[1] = 0
  xong 1: low[1] = 0 ≤ tin[0] = 0,          low[0] = 0
  0-2: đã thăm, nhìn xuống, không đổi

node:  0  1  2  3  4  5  6
tin:   0  1  2  3  4  5  6
low:   0  0  0  3  3  3  6

critical connections: [5, 6], [2, 3]
```

Đọc bảng: subtree của `3` là `{3, 4, 5, 6}` và `low[3] = 3`: back edge xa nhất (`5-3`) chỉ lên tới chính `3`, không có lối nào lên `2` ngoài edge `2-3`. Subtree của `2` có `low[2] = 0` nhờ back edge `2-0`, nên edge `1-2` không phải bridge.

**Code.**

```java
class Solution {
    List<List<int[]>> adj = new ArrayList<>();        // {neighbour, edge id}
    List<List<Integer>> bridges = new ArrayList<>();
    int[] tin, low;
    int timer = 0;

    public List<List<Integer>> criticalConnections(int n, List<List<Integer>> connections) {
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int id = 0; id < connections.size(); id++) {
            int a = connections.get(id).get(0), b = connections.get(id).get(1);
            adj.get(a).add(new int[]{b, id});
            adj.get(b).add(new int[]{a, id});
        }
        tin = new int[n];
        low = new int[n];
        Arrays.fill(tin, -1);
        dfs(0, -1);                                   // the network is connected
        return bridges;
    }

    void dfs(int u, int parentEdge) {
        tin[u] = low[u] = timer++;
        for (int[] e : adj.get(u)) {
            int v = e[0], id = e[1];
            if (id == parentEdge) continue;
            if (tin[v] == -1) {
                dfs(v, id);
                low[u] = Math.min(low[u], low[v]);
                if (low[v] > tin[u]) bridges.add(List.of(u, v));
            } else {
                low[u] = Math.min(low[u], tin[v]);
            }
        }
    }
}
```

**Độ phức tạp.** O(n + m) time, O(n + m) space.

**Edge case.**

- Ví dụ 1 của đề: `n = 4`, `[[0,1],[1,2],[2,0],[1,3]]` trả `[[1,3]]`: tam giác `0-1-2` không có bridge.
- Hai máy, một connection: `n = 2`, `[[0,1]]` trả `[[0,1]]`: mọi edge của một tree đều là bridge.
- Graph là một cycle: không có bridge, trả list rỗng.
- Graph là một path dài 10⁵ node: recursion sâu 10⁵ level; trên môi trường có stack nhỏ, chạy `dfs` trong `Thread` có stack lớn.

## Luyện template {#template-drill}

```parsons
title: Tarjan: bridges with tin and low
---
void dfs(int u, int parentEdge) {
    tin[u] = low[u] = timer++;
    for (int[] e : adj.get(u)) {
        int v = e[0], id = e[1];
        if (id == parentEdge) continue;                  // @key
        if (tin[v] == -1) {
            dfs(v, id);
            low[u] = Math.min(low[u], low[v]);           // @key
            if (low[v] > tin[u]) bridges.add(List.of(u, v));   // @key
        } else {
            low[u] = Math.min(low[u], tin[v]);           // @key
        }
    }
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 22 "Elementary Graph Algorithms": mục 22.3 "Depth-first search" (phân loại edge; định lý: trong DFS của undirected graph mọi edge là tree edge hoặc back edge), Problem 22-2 "Articulation points, bridges, and biconnected components" (dẫn dắt đúng các điều kiện với `low`), Problem 22-3 "Euler tour".
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 4.1 "Undirected Graphs": DFS và các ứng dụng trên undirected graph.
- cp-algorithms: [Finding bridges](https://cp-algorithms.com/graph/bridge-searching.html), [Finding articulation points](https://cp-algorithms.com/graph/cutpoints.html), [Eulerian path](https://cp-algorithms.com/graph/euler_path.html).
- [freeCodeCamp: Graph Theory Tutorial from a Google Engineer](https://www.youtube.com/watch?v=09_LlHjoEiY): các phần bridge, articulation point và Euler path.
- [LeetCode tag: Eulerian Circuit](https://leetcode.com/problem-list/eulerian-circuit/)
