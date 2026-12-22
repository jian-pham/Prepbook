# Lý thuyết {#theory}

## Bài toán {#problem}

**Định nghĩa.** Cho một directed graph `G = (V, E)`. Một **topological order** là một cách xếp mọi vertex thành một dãy sao cho với **mọi** edge `u → v`, `u` đứng trước `v`. Đọc edge `u → v` là "`u` phải xong trước `v`": môn học trước, task phụ thuộc, bước build.

- Một directed graph không có cycle gọi là **DAG** (directed acyclic graph).
- **Định lý.** `G` có topological order khi và chỉ khi `G` là DAG. Có cycle `v₁ → v₂ → ... → v_k → v₁` thì `v₁` phải đứng trước chính nó: vô lý. Chiều ngược lại là nội dung phần Tính đúng đắn.
- Một DAG thường có **nhiều** topological order; đề thường chấp nhận bất kỳ cái nào.

**Ký hiệu dùng suốt bài.**

- `n = |V|`, vertex đánh số `0..n-1`; `m = |E|`.
- `g`: adjacency list, `g.get(u)` là các `v` có edge `u → v`.
- `indegree[v]`: số edge đi **vào** `v`, tức số vertex `v` còn phải chờ.
- `order[0..taken-1]`: phần thứ tự đã xếp; `taken` là số vertex đã xếp.

**Bài đại diện (Course Schedule II).** Có `n` môn `0..n-1` và danh sách `prerequisites`, mỗi cặp `[a, b]` nghĩa là phải học `b` **trước** `a` (edge `b → a`). Trả về một thứ tự học hết các môn, hoặc array rỗng nếu không thể.

Ví dụ: `n = 6`, `prerequisites = [[1,0],[2,0],[3,1],[3,2],[4,3],[4,5]]`. Một đáp án là `[0, 5, 1, 2, 3, 4]`:

```text
0 --> 1 --> 3 --> 4 <-- 5
|           ^
+---> 2 ----+
```

## Ý tưởng {#idea}

**Brute force.** Thử mọi permutation của `n` vertex, kiểm tra từng edge: O(n! · m). `10! = 3 628 800` còn chạy được, `20!` đã khoảng 2,4·10¹⁸, trong khi đề cho tới 2000 môn.

**Phần bị thừa.** Brute force đoán **cả dãy** rồi mới kiểm tra. Nhưng vertex đứng đầu đã bị ràng buộc rất chặt: nó không được có edge nào đi vào (không phải chờ ai).

**Quan sát then chốt.**

1. Mọi DAG khác rỗng có ít nhất một vertex có `indegree = 0` (chứng minh ở phần Tính đúng đắn). Vertex đó đặt đầu tiên được.
2. Xoá vertex đó cùng các edge đi ra của nó, phần còn lại vẫn là DAG: lặp lại.
3. Không cần xoá thật. Giữ `indegree[v]` là số vertex **chưa xếp** mà `v` còn chờ: xếp `u` thì giảm `indegree` của mọi `v` trong `g.get(u)`; `v` về 0 là tới lượt nó. Đó là **thuật toán Kahn**.

Nếu tới lúc nào đó không còn vertex nào có `indegree = 0` mà vẫn chưa xếp hết, phần còn lại có cycle.

```viz
scene: topo-sort-kahn
input: 0>1 0>2 1>3 2>3 3>4 5>4
predict: true
```

## Thuật toán {#algorithm}

1. Dựng `g` và `indegree` từ danh sách edge.
2. Đưa mọi vertex có `indegree = 0` vào một queue.
3. Trong khi queue khác rỗng:
   1. Lấy `u` ở đầu queue, ghi `order[taken++] = u`.
   2. Với mỗi `v` trong `g.get(u)`: giảm `indegree[v]`; nếu về 0 thì đưa `v` vào queue.
4. `taken == n`: trả về `order`. Ngược lại có cycle: trả về array rỗng.

```java
int[] findOrder(int n, int[][] prerequisites) {
    List<List<Integer>> g = new ArrayList<>();
    for (int i = 0; i < n; i++) g.add(new ArrayList<>());
    int[] indegree = new int[n];
    for (int[] p : prerequisites) {
        g.get(p[1]).add(p[0]);                       // [a, b]: b comes first, edge b -> a
        indegree[p[0]]++;
    }
    Deque<Integer> queue = new ArrayDeque<>();
    for (int i = 0; i < n; i++)
        if (indegree[i] == 0) queue.offer(i);        // waits for nobody
    int[] order = new int[n];
    int taken = 0;
    while (!queue.isEmpty()) {
        int u = queue.poll();
        order[taken++] = u;
        for (int v : g.get(u))
            if (--indegree[v] == 0) queue.offer(v);  // its last prerequisite is done
    }
    return taken == n ? order : new int[0];          // fewer than n: a cycle is left
}
```

Queue không bắt buộc: stack hay priority queue cũng cho một topological order (priority queue cho order nhỏ nhất theo thứ tự từ điển). Cái bắt buộc là chỉ lấy vertex có `indegree = 0`.

## Tính đúng đắn {#correctness}

**Bổ đề (nguồn).** Mọi DAG khác rỗng có một vertex với `indegree = 0`. *Chứng minh.* Giả sử mọi vertex đều có edge đi vào. Bắt đầu ở một vertex bất kỳ và đi ngược theo một edge đi vào, lặp lại `n` lần: được `n + 1` vertex trên đường, nên có một vertex lặp lại (pigeonhole). Đoạn giữa hai lần gặp là một cycle, mâu thuẫn.

**Invariant của Kahn.** Gọi `R` là tập vertex chưa xếp. Ở đầu mỗi vòng lặp:

- (I1) Với mọi edge `u → v` mà `v` đã xếp, `u` đã xếp **trước** `v`.
- (I2) Với mọi `v ∈ R`, `indegree[v]` = số edge `u → v` có `u ∈ R`.
- (I3) Queue chứa đúng các `v ∈ R` có `indegree[v] = 0` và chưa từng được lấy ra.

*Khởi tạo.* Chưa xếp gì: (I1) đúng hiển nhiên; `indegree` là bậc vào ban đầu và `R = V`: (I2) đúng; bước 2 đưa đúng các vertex bậc 0 vào queue: (I3) đúng.

*Duy trì.* Lấy `u` khỏi queue. Theo (I3) và (I2), không edge nào đi vào `u` từ `R`, tức mọi `w → u` đều có `w` đã xếp: ghi `u` vào cuối giữ (I1). Bỏ `u` khỏi `R` thì mỗi `v` có edge `u → v` mất đúng một edge từ `R`: giảm `indegree[v]` giữ (I2). `v` nào vừa về 0 được đưa vào queue: (I3) giữ. Một vertex chỉ về 0 đúng một lần (`indegree` chỉ giảm), nên không vertex nào vào queue hai lần.

*Kết thúc.* Vòng dừng khi queue rỗng.

- Nếu `taken == n`: mọi vertex đã xếp, theo (I1) mọi edge đi từ trước ra sau: `order` là một topological order.
- Nếu `taken < n`: `R` khác rỗng, và theo (I3) mọi `v ∈ R` có `indegree[v] ≥ 1`, tức theo (I2) mỗi `v` có edge đi vào **từ trong `R`**. Graph con trên `R` không có nguồn, nên theo bổ đề nó không phải DAG: `R` chứa một cycle. Vậy trả về rỗng là đúng.

Hai ý trên cũng chứng minh nốt định lý: với DAG, Kahn luôn xếp đủ `n` vertex.

**Ví dụ có cycle.** Thêm cặp `[1, 4]` (edge `4 → 1`) vào bài đại diện: `1 → 3 → 4 → 1` là cycle.

```text
indegree: [0, 2, 1, 2, 2, 0]   queue [0, 5]

lấy  giảm indegree         queue    order
0    1: 2→1, 2: 1→0        [5, 2]   [0]
5    4: 2→1                [2]      [0, 5]
2    3: 2→1                []       [0, 5, 2]
queue rỗng, taken = 3 < 6: còn 1, 3, 4, mỗi vertex chờ một vertex khác trong cycle
```

## Độ phức tạp {#complexity}

**Time.** Dựng `g` và `indegree`: O(n + m). Mỗi vertex vào và ra khỏi queue tối đa một lần: O(n). Mỗi edge `u → v` được xét đúng một lần, lúc `u` được lấy ra: O(m). Tổng **O(n + m)**.

**Space.** Adjacency list O(n + m), `indegree`, queue và `order` O(n): **O(n + m)**.

| Cách làm                                    | Time         | Ghi chú                              |
| ------------------------------------------- | ------------ | ------------------------------------ |
| Thử mọi permutation                         | O(n! · m)    | Không dùng được khi `n > 10`         |
| Mỗi vòng quét cả `V` tìm vertex bậc 0       | O(n² + m)    | Đúng nhưng chậm khi `n` lớn          |
| Kahn (queue các vertex bậc 0)               | O(n + m)     | Cho luôn câu trả lời "có cycle"      |
| DFS ba màu, đảo thứ tự post-order           | O(n + m)     | Recursion sâu tới `n`                |

## Các dạng {#variants}

Ba dạng dưới đây khác nhau ở **cách lấy vertex kế tiếp** và **thông tin tính dọc đường**.

### Kahn: thứ tự và phát hiện cycle {#kahn}

**Dấu hiệu.** Quan hệ "A trước B" giữa các việc; hỏi làm hết được không, hoặc một thứ tự hợp lệ; thứ tự phải **suy ra** từ dữ liệu đã sorted.

**Khác template.** Course Schedule chỉ trả `taken == n`. Alien Dictionary phải tự dựng edge: so hai từ **kề nhau**, ký tự khác nhau đầu tiên cho một edge; từ trước dài hơn mà từ sau là prefix của nó thì không có thứ tự nào:

```java
for (int i = 0; i + 1 < words.length; i++) {
    String a = words[i], b = words[i + 1];
    int k = 0;
    while (k < a.length() && k < b.length() && a.charAt(k) == b.charAt(k)) k++;
    if (k == Math.min(a.length(), b.length())) {
        if (a.length() > b.length()) return "";      // "abc" before "ab": impossible
        continue;                                    // equal prefix: no information
    }
    if (g.get(a.charAt(k)).add(b.charAt(k)))         // Set: count each edge once
        indegree.merge(b.charAt(k), 1, Integer::sum);
}
```

**Ví dụ.** Course Schedule `n = 2`, `[[1, 0]]`: được; `[[1, 0], [0, 1]]`: cycle, không được. Alien Dictionary `["wrt", "wrf", "er", "ett", "rftt"]` cho các edge `t → f`, `w → e`, `r → t`, `e → r`, thứ tự duy nhất `"wertf"`; `["abc", "ab"]` cho `""`.

Graph dưới đây có cycle `1 → 2 → 1`: Kahn lấy được `0` và `3` rồi kẹt.

```viz
scene: topo-sort-kahn
input: 0>1 1>2 2>1 0>3
predict: true
```

### DFS ba màu: post-order, cycle và DP trên DAG {#dfs-color}

**Dấu hiệu.** Hỏi vertex nào **an toàn** (mọi đường đi từ nó đều dừng, không rơi vào cycle); giá trị của một vertex tính từ giá trị của **mọi vertex sau nó** (path dài nhất, đếm theo màu); DAG ẩn trong một grid ("đi sang ô lớn hơn").

**Khác template.** DFS với ba màu: 0 chưa thăm, 1 (**gray**) đang nằm trên path DFS hiện tại, 2 (**black**) đã xong cùng mọi vertex sau nó. Gặp vertex gray là **back edge**: có cycle. Vertex chuyển sang black theo **post-order**: mọi successor đã xong trước nó, nên đảo ngược thứ tự này là một topological order, và DP "giá trị của `u` từ giá trị các successor" tính ngay lúc đó.

```java
boolean isSafe(int[][] g, int u, int[] color) {      // Find Eventual Safe States
    if (color[u] != 0) return color[u] == 2;         // gray: we came back along the path: a cycle
    color[u] = 1;
    for (int v : g[u])
        if (!isSafe(g, v, color)) return false;      // u stays gray: unsafe
    color[u] = 2;                                    // post-order: every successor is safe
    return true;
}
```

**Ví dụ.** Trên graph của bài đại diện, DFS lần lượt từ `0..5` cho các vertex thành black theo thứ tự `[4, 3, 1, 2, 0, 5]`; đảo lại, `[5, 0, 2, 1, 3, 4]` cũng là một topological order. Find Eventual Safe States với `[[1,2],[2,3],[5],[0],[5],[],[]]` cho `[2, 4, 5, 6]`. Longest Increasing Path in a Matrix `[[9,9,4],[6,6,8],[2,1,1]]` cho 4 (`1 → 2 → 6 → 9`): "sang ô lớn hơn" không bao giờ quay vòng nên là DAG, `len(ô) = 1 + max(len(ô lớn hơn kề nó))`, nhớ kết quả. Largest Color Value `"abaca"` với `[[0,1],[0,2],[2,3],[3,4]]` cho 3, và `-1` khi có cycle (kể cả edge `[0, 0]`).

### Bóc lá từng lớp {#peel}

**Dấu hiệu.** Undirected tree (hay graph mỗi vertex có đúng một edge đi ra) và câu hỏi về **phần lõi** sau khi bỏ các nhánh: tâm của tree, phần phải đi qua để nhặt hết đồ, các cycle của một functional graph.

**Khác template.** Giống Kahn nhưng "nguồn" là **lá**: undirected thì dùng `degree == 1` thay cho `indegree == 0`, và bóc theo **từng lớp** (snapshot các lá hiện tại, bóc hết, rồi mới tới lớp sau):

```java
// Minimum Height Trees: peel leaves layer by layer until at most 2 vertices remain
List<Integer> leaves = new ArrayList<>();
for (int i = 0; i < n; i++) if (degree[i] == 1) leaves.add(i);
int left = n;
while (left > 2) {
    left -= leaves.size();
    List<Integer> next = new ArrayList<>();
    for (int u : leaves)
        for (int v : g.get(u))
            if (--degree[v] == 1) next.add(v);       // v just became a leaf
    leaves = next;
}
return leaves;                                       // the 1 or 2 centres
```

**Ví dụ.** Minimum Height Trees `n = 4`, edges `[[1,0],[1,2],[1,3]]` cho `[1]`; `n = 6`, `[[3,0],[3,1],[3,2],[3,4],[5,4]]` cho `[3, 4]`. Collect Coins in a Tree: bóc liên tục các lá không có coin, rồi bóc thêm đúng hai lớp lá (coin cách tối đa 2 edge thì nhặt được từ xa); còn `k` vertex thì đáp án `2(k - 1)`: path 6 vertex có coin ở hai đầu cho 2. Maximum Employees to Be Invited to a Meeting: mỗi người trỏ tới người mình thích (functional graph); Kahn bóc mọi vertex không nằm trên cycle, đồng thời tính chuỗi dài nhất đổ vào mỗi vertex; `[2, 2, 1, 2]` cho 3, `[3, 0, 1, 4, 1]` cho 4.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                       | Kết luận                                   |
| ----------------------------------------------------------------------- | ------------------------------------------ |
| "A phải trước B", prerequisites, dependencies; một thứ tự hợp lệ        | Kahn                                       |
| "Làm hết được không", directed graph có cycle không                     | Kahn, so `taken` với `n`                   |
| Thứ tự chữ cái suy ra từ danh sách từ đã sorted                         | Dựng edge từ hai từ kề nhau, rồi Kahn      |
| Vertex an toàn, không đường nào rơi vào cycle                           | DFS ba màu                                 |
| Path dài nhất / giá trị tốt nhất theo hướng edge trên DAG               | DP theo topological order (post-order)     |
| Tâm của tree, phần lõi sau khi bỏ nhánh, cycle của functional graph    | Bóc lá từng lớp                            |
| Đường đi ít edge nhất, không có quan hệ trước – sau                      | BFS (pattern riêng)                        |
| Undirected graph có cycle không, gộp nhóm                               | Union-Find hoặc DFS với parent (pattern riêng) |

**Kahn, DFS ba màu hay BFS?**

| Câu hỏi                  | Kahn                                | DFS ba màu                                | BFS shortest path                    |
| ------------------------ | ----------------------------------- | ----------------------------------------- | ------------------------------------ |
| Xử lý vertex khi nào     | Khi mọi **predecessor** đã xong     | Khi mọi **successor** đã xong (post-order) | Theo khoảng cách từ nguồn             |
| Phát hiện cycle          | `taken < n`                         | Gặp vertex gray                           | Không dành cho việc này              |
| Hợp với                  | Thứ tự, số lớp, không lo stack      | Safe node, DP từ successor, memo trên grid | Ít bước nhất                         |
| Vì sao cái kia sai       | `boolean visited` báo nhầm cycle ở graph hình thoi | Recursion sâu `n`; Kahn không cần | BFS không đảm bảo predecessor xong trước |

## Lỗi thường gặp {#pitfalls}

- **Đảo chiều edge.** Triệu chứng: Course Schedule II trả `[4, 3, 5, 1, 2, 0]`, thứ tự ngược. Nguyên nhân: `[a, b]` nghĩa là `b` trước `a`, tức edge `b → a`, không phải `a → b`. Sửa: `g.get(p[1]).add(p[0])`, `indegree[p[0]]++` (Course Schedule II).
- **Quên kiểm tra `taken == n`.** Triệu chứng: có cycle mà vẫn trả một thứ tự thiếu vertex (`[0, 5, 2]` ở ví dụ trên). Sửa: trả array rỗng khi `taken < n` (Course Schedule II).
- **Tìm cycle bằng `boolean visited`.** Triệu chứng: graph hình thoi `0 → 1, 0 → 2, 1 → 3, 2 → 3` bị báo có cycle. Nguyên nhân: lần thứ hai tới `3` (qua `2`) chỉ là gặp lại một vertex đã xong, không phải quay về path đang đi. Sửa: ba màu, chỉ gray mới là cycle (Find Eventual Safe States, Course Schedule).
- **Đếm `indegree` cho edge trùng.** Triệu chứng: Alien Dictionary `["ba", "bc", "ac", "cab"]` trả `""` thay vì `"bac"`. Nguyên nhân: edge `a → c` xuất hiện hai lần, adjacency là `Set` nên chỉ giữ một, nhưng `indegree[c]` tăng hai lần và không bao giờ về 0. Sửa: chỉ tăng khi `add` trả `true` (Alien Dictionary).
- **Bỏ qua trường hợp prefix.** Triệu chứng: `["abc", "ab"]` trả một thứ tự thay vì `""`. Nguyên nhân: không có ký tự khác nhau nên không sinh edge, nhưng một từ dài đứng trước prefix của nó là mâu thuẫn. Sửa: kiểm tra riêng (Alien Dictionary).
- **Bóc lá không theo lớp.** Triệu chứng: Minimum Height Trees trả sai tâm. Nguyên nhân: lá mới sinh ra trong lúc bóc lớp hiện tại bị bóc luôn. Sửa: snapshot danh sách lá của lớp, bóc hết rồi mới chuyển lớp; `n = 1` trả `[0]` (Minimum Height Trees).

## Tự kiểm tra {#self-check}

```quiz
q: "Có `n` task, một số cặp `[a, b]` nghĩa là `b` phải xong trước `a`. Trả về một thứ tự làm hết, hoặc rỗng nếu không thể." Chọn gì?
- BFS shortest path từ task 0
- Kahn: lấy dần các task có `indegree = 0` *
- Sort task theo số prerequisite
- Union-Find
why: Quan hệ trước – sau trên directed graph: topological order. Kahn vừa cho thứ tự vừa phát hiện cycle bằng `taken < n`.
q: Vì sao một vertex chỉ được đưa vào queue khi `indegree` của nó về 0?
- Để queue không quá dài
- Vì khi đó mọi vertex có edge đi vào nó đều đã được xếp trước (invariant I2) *
- Vì vertex đó không có edge đi ra
- Để thứ tự nhỏ nhất theo từ điển
why: `indegree[v]` đếm các predecessor chưa xếp; về 0 nghĩa là ghi `v` vào cuối không vi phạm edge nào.
q: Kahn dừng với `taken < n`. Kết luận gì?
- Graph không liên thông
- Phần còn lại không có vertex bậc 0 nên chứa một cycle: không có topological order *
- Cần chạy lại từ vertex khác
- Queue đã bị đầy
why: Mỗi vertex còn lại có edge đi vào từ phần còn lại; theo bổ đề nguồn, graph con đó không phải DAG.
q: Time của Kahn trên graph `n` vertex, `m` edge?
- O(n²)
- O(n log n + m)
- O(n + m) *
- O(n · m)
why: Mỗi vertex vào, ra queue một lần; mỗi edge làm giảm `indegree` đúng một lần.
q: DFS tìm cycle trên directed graph: vì sao không dùng `boolean visited`?
- Vì `visited` tốn nhiều bộ nhớ
- Vì gặp lại một vertex đã **xong** (black) không phải cycle; chỉ gặp vertex **đang trên path** (gray) mới là *
- Vì DFS không đi được trên directed graph
- Vì `visited` làm DFS chạy O(n²)
why: Graph hình thoi `0 → 1 → 3`, `0 → 2 → 3` không có cycle nhưng tới `3` hai lần; ba màu phân biệt hai trường hợp.
q: Tìm 1–2 vertex làm root cho tree thấp nhất. Dạng nào?
- Kahn trên directed graph
- DFS ba màu
- Bóc lá từng lớp tới khi còn tối đa 2 vertex *
- Thử BFS từ mọi vertex
why: Tâm của tree là thứ còn lại khi bóc dần các lớp lá; O(n) thay vì O(n²) của BFS từ mọi vertex.
```

# Thực hành {#practice}

## Bài mẫu: Course Schedule II {#worked-example}

**Đề.** Có `numCourses` môn đánh số `0..numCourses-1` (tới 2000) và danh sách `prerequisites`, mỗi cặp `[a, b]` nghĩa là phải học `b` trước `a`. Trả về một thứ tự học hết mọi môn; nếu không thể, trả về array rỗng.

**Phân tích.** Quan hệ **trước – sau** trên các môn: directed graph, cần một **topological order**, và "không thể" chính là có **cycle**. Dạng **Kahn**, đúng template. Chú ý chiều edge: `[a, b]` cho edge `b → a`.

**Dry run** với `n = 6`, `[[1,0],[2,0],[3,1],[3,2],[4,3],[4,5]]`:

```text
indegree: [0, 1, 1, 2, 2, 0]   queue [0, 5]

lấy  giảm indegree         queue       order
0    1: 1→0, 2: 1→0        [5, 1, 2]   [0]
5    4: 2→1                [1, 2]      [0, 5]
1    3: 2→1                [2]         [0, 5, 1]
2    3: 1→0                [3]         [0, 5, 1, 2]
3    4: 1→0                [4]         [0, 5, 1, 2, 3]
4    (không có edge ra)    []          [0, 5, 1, 2, 3, 4]
taken = 6 = n: trả [0, 5, 1, 2, 3, 4]
```

Môn 3 chờ cả 1 lẫn 2: lấy 1 xong `indegree[3]` mới còn 1, lấy 2 xong mới về 0.

**Code.**

```java
class Solution {
    public int[] findOrder(int numCourses, int[][] prerequisites) {
        List<List<Integer>> g = new ArrayList<>();
        for (int i = 0; i < numCourses; i++) g.add(new ArrayList<>());
        int[] indegree = new int[numCourses];
        for (int[] p : prerequisites) {
            g.get(p[1]).add(p[0]);
            indegree[p[0]]++;
        }
        Deque<Integer> queue = new ArrayDeque<>();
        for (int i = 0; i < numCourses; i++) if (indegree[i] == 0) queue.offer(i);
        int[] order = new int[numCourses];
        int taken = 0;
        while (!queue.isEmpty()) {
            int u = queue.poll();
            order[taken++] = u;
            for (int v : g.get(u)) if (--indegree[v] == 0) queue.offer(v);
        }
        return taken == numCourses ? order : new int[0];
    }
}
```

**Độ phức tạp.** O(n + m) time và space, `m` là số cặp prerequisite.

**Edge case.**

- Không có prerequisite: mọi môn bậc 0, trả `[0, 1, ..., n-1]`; `n = 1` trả `[0]`.
- Self-loop `[0, 0]`: `indegree[0] = 1`, không ai vào queue, trả `[]`.
- Cycle chỉ ở một phần graph: phần không dính cycle vẫn được xếp, nhưng `taken < n` nên vẫn trả `[]`.
- Nhiều đáp án hợp lệ: đề chấp nhận bất kỳ cái nào; dùng stack thay queue cho một thứ tự khác vẫn đúng.

## Luyện template {#template-drill}

```parsons
title: Kahn's algorithm
---
int[] indegree = new int[n];
for (int[] e : edges) { g.get(e[0]).add(e[1]); indegree[e[1]]++; }
Deque<Integer> queue = new ArrayDeque<>();
for (int i = 0; i < n; i++) if (indegree[i] == 0) queue.offer(i);   // @key
int[] order = new int[n];
int taken = 0;
while (!queue.isEmpty()) {
    int u = queue.poll();
    order[taken++] = u;
    for (int v : g.get(u)) if (--indegree[v] == 0) queue.offer(v);   // @key
}
return taken == n ? order : new int[0];                              // @key
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 22 "Elementary Graph Algorithms", mục 22.3 "Depth-first search" (màu trắng, xám, đen; phân loại edge) và mục 22.4 "Topological sort" (topological sort bằng thời điểm DFS kết thúc; bổ đề 22.11: directed graph không có cycle khi và chỉ khi DFS không gặp back edge). Bài tập 22.4-5 mô tả đúng cách lặp lại "lấy vertex bậc vào 0" của Kahn.
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 4.2 "Directed Graphs": tìm directed cycle, thứ tự reverse postorder và topological sort.
- A. B. Kahn, "Topological sorting of large networks", _Communications of the ACM_, 1962: bài báo gốc của thuật toán.
- [cp-algorithms: Topological sorting](https://cp-algorithms.com/graph/topological-sort.html)
- [cp-algorithms: Checking a graph for acyclicity and finding a cycle in O(M)](https://cp-algorithms.com/graph/finding-cycle.html)
- [LeetCode tag: Topological Sort](https://leetcode.com/problem-list/topological-sort/)
