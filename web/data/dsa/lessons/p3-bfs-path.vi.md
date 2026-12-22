# Lý thuyết {#theory}

## Bài toán {#problem}

Cho graph `G = (V, E)` **unweighted** (mọi edge có cùng chi phí, tính là 1 bước) và một vertex nguồn `s`.

Ký hiệu dùng suốt bài:

- `δ(s, v)`: **khoảng cách ngắn nhất** từ `s` tới `v`, là số edge ít nhất trên một path từ `s` tới `v`; `δ(s, v) = ∞` nếu không có path.
- `dist[v]`: giá trị thuật toán gán cho `v` (-1 nghĩa là chưa tới).
- `parent[v]`: vertex mà từ đó `v` được chạm tới lần đầu; lần ngược theo `parent` cho ra path.

**Bài toán single-source shortest path (unweighted).** Input: graph (edge list, grid, hoặc một luật sinh neighbor) và `s`. Output: `δ(s, v)` cho mọi `v`, hoặc `δ(s, t)` cho một đích `t`, hoặc chính path đó. Graph có thể **ẩn**: vertex là cell của grid, hay là một **state** (một mã khoá, một từ), edge là một phép biến đổi hợp lệ.

**Ví dụ.** Undirected graph 6 vertex, `edges = [[0,1],[1,2],[2,3],[0,4],[3,5],[4,5]]`, `s = 0`:

```text
0 --- 1 --- 2 --- 3
|                 |
4 --------------- 5
```

`δ(0, ·) = [0, 1, 2, 3, 1, 2]`. Tới 5 có hai path: 0 – 4 – 5 (2 edge) và 0 – 1 – 2 – 3 – 5 (4 edge); đáp án là 2.

## Ý tưởng {#idea}

**Brute force.** Dùng DFS thử mọi path không lặp vertex rồi giữ path ngắn nhất. Số path tăng theo hàm mũ: trên grid `k × k` cell (đi 4 hướng, không qua cell nào hai lần), số path từ góc này sang góc đối diện là 2, 12, 184, 8 512, 1 262 816 với `k = 2..6`. Grid 6 × 6 chỉ có 36 cell mà đã hơn một triệu path.

**Phần thừa:** để biết `δ(s, v)` không cần biết mọi path tới `v`, chỉ cần biết `v` cách `s` bao nhiêu **lớp**: các vertex cách 1 bước, rồi các vertex cách 2 bước, ...

**Quan sát then chốt.** BFS lấy vertex ra khỏi queue theo khoảng cách **không giảm**: mọi vertex cách `d` bước ra trước mọi vertex cách `d + 1` bước. Vì vậy **lần đầu** BFS chạm tới `v` là chạm từ một vertex có khoảng cách nhỏ nhất có thể, và `dist[v] = dist[u] + 1` lúc đó chính là `δ(s, v)`. Mỗi vertex chỉ cần xét một lần: O(V + E) thay vì số mũ.

```viz
scene: graph-bfs
input: 0-1 1-2 2-3 0-4 3-5 4-5
start: 0
predict: true
```

DFS thì khác: nó đi sâu theo neighbor đầu tiên, nên từ 0 nó có thể đi 0 → 1 → 2 → 3 → 5 và gặp 5 lần đầu bằng path dài 4. DFS cho biết **có** path, không cho biết path **ngắn nhất**.

## Thuật toán {#algorithm}

1. `dist[v] = -1` với mọi `v`; `dist[s] = 0`; queue chỉ chứa `s`.
2. Trong khi queue còn vertex: lấy `u` ở đầu queue; với mỗi neighbor `v` của `u` mà `dist[v] == -1`: gán `dist[v] = dist[u] + 1` (và `parent[v] = u` nếu cần path), đưa `v` vào cuối queue.
3. `dist` là đáp án; `-1` nghĩa là không tới được.

```java
int[] shortestDist(List<List<Integer>> g, int source) {
    int[] dist = new int[g.size()];
    Arrays.fill(dist, -1);                     // -1: not reached yet
    dist[source] = 0;
    Deque<Integer> queue = new ArrayDeque<>();
    queue.offer(source);
    while (!queue.isEmpty()) {
        int u = queue.poll();                  // leaves in order of distance
        for (int v : g.get(u)) {
            if (dist[v] != -1) continue;       // already has its shortest distance
            dist[v] = dist[u] + 1;             // first time reached
            queue.offer(v);                    // dist set = visited
        }
    }
    return dist;
}
```

Khi chỉ cần số bước tới một đích, viết theo level thay cho array `dist`:

```java
for (int step = 0; !queue.isEmpty(); step++) {
    for (int size = queue.size(); size > 0; size--) {    // one level = one step
        int u = queue.poll();
        if (u == target) return step;
        for (int v : g.get(u)) if (!seen[v]) { seen[v] = true; queue.offer(v); }
    }
}
return -1;
```

Muốn in path: lưu `parent[v] = u` lúc gán `dist[v]`, rồi đi ngược từ `t` theo `parent` tới `s` và đảo lại. Ví dụ trên: path tới 5 là `0 4 5`.

## Tính đúng đắn {#correctness}

**Bất biến (thứ tự của queue).** Tại mọi thời điểm, nếu queue là `v₁, v₂, ..., vᵣ` (`v₁` ở đầu) thì

```text
dist[v₁] ≤ dist[v₂] ≤ ... ≤ dist[vᵣ] ≤ dist[v₁] + 1
```

- **Khởi tạo.** Queue chỉ có `s`.
- **Duy trì.** Lấy `v₁` ra: dãy còn lại vẫn không giảm, và `dist[vᵣ] ≤ dist[v₁] + 1 ≤ dist[v₂] + 1`. Thêm `v` với `dist[v] = dist[v₁] + 1` vào cuối: `dist[vᵣ] ≤ dist[v₁] + 1 = dist[v]`, và `dist[v] ≤ dist[v₂] + 1` vì `dist[v₁] ≤ dist[v₂]`.
- **Hệ quả.** Vertex được lấy ra theo `dist` không giảm, và mỗi vertex nhận `dist` đúng một lần, không bao giờ sửa.

**Định lý.** Khi BFS kết thúc, `dist[v] = δ(s, v)` với mọi `v` tới được, và `dist[v] = -1` với mọi `v` không tới được.

- **`dist[v] ≥ δ(s, v)`.** `dist[v]` là độ dài của path thật `s → ... → parent[v] → v`, nên không thể ngắn hơn path ngắn nhất.
- **`dist[v] ≤ δ(s, v)`**, quy nạp theo `k = δ(s, v)`. `k = 0`: `v = s`. `k ≥ 1`: lấy `u` là vertex đứng ngay trước `v` trên một path ngắn nhất, `δ(s, u) = k - 1`, theo giả thiết quy nạp `dist[u] = k - 1`. Khi `u` được lấy ra, hoặc `v` chưa có `dist` và nhận `dist[u] + 1 = k`; hoặc `v` đã nhận `dist` từ một `w` lấy ra **trước** `u`, mà theo hệ quả `dist[w] ≤ dist[u]`, nên `dist[v] = dist[w] + 1 ≤ k`.
- **Không tới được:** theo bổ đề duyệt graph, BFS chỉ chạm tới vertex reachable, nên vertex còn lại giữ -1.

**Hai điều kiện để đúng và nhanh:**

- **Gán `dist` (đánh dấu) lúc đưa vào queue**, không phải lúc lấy ra. Đánh dấu lúc lấy ra vẫn cho đúng khoảng cách nhưng một vertex có thể vào queue nhiều lần: ở ví dụ, 3 bị đưa vào từ cả 2 lẫn 5. Graph dày thì queue phình tới O(E) và TLE.
- **Mọi edge cùng chi phí.** Nếu edge 4 – 5 dài 10 còn các edge khác dài 1, path 0 – 1 – 2 – 3 – 5 (dài 4) mới ngắn hơn path qua 4 (dài 11), nhưng BFS vẫn chọn path qua 4 vì nó ít edge hơn. Edge có weight khác nhau thì dùng Dijkstra; weight chỉ là 0 hoặc 1 thì dùng 0-1 BFS với deque (cả hai ở pattern shortest path của giai đoạn 4).

## Độ phức tạp {#complexity}

- **Graph cho sẵn: O(V + E)** time. Mỗi vertex vào queue tối đa một lần; khi lấy `u` ra, đi `deg(u)` neighbor; tổng `Σ deg(u) = 2E`. Space O(V) cho `dist` và queue, cộng O(V + E) cho adjacency list.
- **Grid `R × C`: O(R·C)** time và space, mỗi cell tối đa 4 (hoặc 8) neighbor.
- **Không gian state: O(S·b)** lần xét neighbor, với `S` là số state tới được và `b` là số phép biến đổi từ một state; cộng chi phí sinh mỗi neighbor. Word Ladder: `N` từ dài `L`, mỗi từ thử `26L` biến đổi, mỗi biến đổi tạo string O(L): O(N·26·L²).

| Cách | Time | Đúng khi |
| --- | --- | --- |
| DFS thử mọi path | hàm mũ | mọi trường hợp, nhưng quá chậm |
| BFS | O(V + E) | mọi edge cùng chi phí |
| 0-1 BFS (deque) | O(V + E) | weight chỉ là 0 hoặc 1 |
| Dijkstra (priority queue) | O((V + E) log V) | weight không âm |

## Các dạng {#variants}

### Khoảng cách từ một source trên graph {#graph-dist}

**Dấu hiệu:** graph cho bằng edge list, hỏi khoảng cách (số edge hay số edge nhân một hằng số) từ `s` tới mọi vertex, hoặc giữa hai vertex thoả điều kiện.

**Khác template gốc:** chính là template. Breadth First Search: Shortest Reach đánh số vertex từ 1, mỗi edge dài 6: in `6 * dist[v]`, hoặc -1. Hai bài HackerRank khác:

- Find the nearest clone: khoảng cách ngắn nhất giữa hai vertex **cùng màu**. Đưa mọi vertex màu đó vào queue cùng lúc (multi-source), mỗi vertex nhớ source của nó; khi một edge `u – v` nối hai vùng lan từ hai source khác nhau, `dist[u] + dist[v] + 1` là một ứng viên.
- Rust & Murderer: đi trên graph **bù** (hai thành phố nối bằng đường làng khi và chỉ khi không có đường chính giữa chúng). Giữ tập vertex chưa thăm; lấy `u` ra thì mọi vertex chưa thăm **không** nối với `u` bằng đường chính đều được chạm tới. Mỗi lần xét một vertex chưa thăm, hoặc nó bị lấy khỏi tập (tối đa `n` lần), hoặc nó là neighbor đường chính của `u` (tính vào một edge): O(n + m).

### Grid có vật cản {#grid}

**Dấu hiệu:** grid có tường / ô bị chặn, hỏi số bước ít nhất từ một cell tới một cell (hoặc tới biên).

**Khác template gốc:** vertex là cell, neighbor sinh từ `DIRS`, bỏ cell ngoài grid và cell bị chặn; `dist` là array 2 chiều.

```viz
scene: queue-bfs-grid
input: S..#./##.#./...../.###E
predict: true
```

`dist` của từng cell khi BFS từ `S`, đi 4 hướng, `#` là tường:

```text
grid          dist (số bước từ S)
S . . # .     0  1  2  #  8
# # . # .     #  #  3  #  7
. . . . .     6  5  4  5  6
. # # # E     7  #  #  #  7
```

E cách S 7 bước. Các biến thể: Shortest Path in Binary Matrix đi **8 hướng** và đếm số **cell** trên path (bắt đầu từ 1), trả -1 nếu ô đầu hoặc ô cuối bị chặn. Nearest Exit from Entrance in Maze dừng ở cell biên đầu tiên chạm tới (trừ chính lối vào). Castle on the Grid: một nước đi **trượt** theo một hướng tới khi gặp vật cản, mọi cell dọc đường trượt đều là neighbor với chi phí 1; grid `[".X.", ".X.", "..."]` từ `(0,0)` tới `(0,2)` mất 3 nước.

### Không gian state {#state-space}

**Dấu hiệu:** "số bước / phép biến đổi ít nhất" mà vertex không phải vị trí mà là một **cấu hình**: mã khoá, từ, chuỗi gene, vị trí quân cờ, hoặc (cell, số lần còn được phá tường).

**Khác template gốc:** neighbor được **sinh ra** lúc lấy state khỏi queue; `visited` là `Set<String>` hoặc array nhiều chiều theo thành phần của state.

```java
String cur = queue.poll();
char[] s = cur.toCharArray();
for (int i = 0; i < 4; i++) {
    char old = s[i];
    for (int delta : new int[]{1, 9}) {        // +1 or -1 (mod 10)
        s[i] = (char) ('0' + (old - '0' + delta) % 10);
        String next = new String(s);
        if (seen.add(next)) queue.offer(next); // add() is false if already present
    }
    s[i] = old;
}
```

Open the Lock: 10⁴ state, mỗi state 8 neighbor; `deadends` được đưa sẵn vào `seen`. Với `deadends = ["0201","0101","0102","1212","2002"]`, target `"0202"` cần 6 bước. Word Ladder: thay từng ký tự bằng `a..z` rồi tra trong `Set`, xoá từ khỏi `Set` khi đưa vào queue; `hit → hot → dot → dog → cog` cho 5 (đề đếm số **từ**). Minimum Genetic Mutation cùng khuôn với 4 ký tự `ACGT`. KnightL on a Chessboard: neighbor là 8 nước `(±a, ±b)`, `(±b, ±a)` của quân mã.

State có thể gồm vị trí **và** tài nguyên còn lại. Shortest Path in a Grid with Obstacles Elimination: state `(r, c, k)` với `k` là số tường còn được phá; cùng cell nhưng `k` khác là hai vertex khác nhau, nên `seen` là `boolean[R][C][k + 1]`. Không gian state lớn hơn grid `k + 1` lần, BFS vẫn đúng vì mọi bước vẫn có chi phí 1.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| "shortest", "minimum number of steps / moves / transformations", mọi bước cùng chi phí | BFS |
| graph cho bằng edge list, khoảng cách tới mọi vertex | khoảng cách từ một source |
| grid có tường, số bước từ cell này tới cell kia | grid có vật cản |
| state là string, mã khoá, vị trí quân cờ; mỗi phép biến đổi là một bước | không gian state |
| state cần nhớ thêm tài nguyên (số lần phá tường, chìa khoá đã nhặt) | state = (vị trí, tài nguyên) |
| nhiều điểm xuất phát cùng lúc | multi-source BFS (pattern grid) |
| edge có weight khác nhau | Dijkstra, không phải BFS |
| weight chỉ 0 hoặc 1 | 0-1 BFS với deque |
| chỉ hỏi "có tới được không" | BFS hay DFS đều được (pattern Graph) |

| | BFS | DFS | Dijkstra |
| --- | --- | --- | --- |
| Cấu trúc | queue | stack / recursion | priority queue |
| Shortest path unweighted | đúng, O(V + E) | sai: gặp lần đầu có thể bằng path dài | đúng nhưng thừa log |
| Weight khác nhau | sai: đếm số edge, không cộng weight | sai | đúng (weight không âm) |
| Space | O(V), frontier có thể rộng | O(độ sâu) | O(V) |

## Lỗi thường gặp {#pitfalls}

- **TLE trên graph lớn** → đánh dấu `visited` lúc **lấy ra** khỏi queue: một state bị đưa vào nhiều lần → đánh dấu ngay khi `offer` (Word Ladder).
- **Lệch 1** → nhầm đếm cell với đếm bước: Shortest Path in Binary Matrix đếm **cell** (bắt đầu từ 1), Word Ladder đếm **từ** → đọc kỹ đề, khởi tạo `dist` cho khớp (Shortest Path in Binary Matrix).
- **Không trả -1 khi bị chặn** → ô đầu hoặc ô cuối là tường, hoặc `"0000"` nằm trong `deadends` → kiểm tra trước khi BFS; target `"0000"` thì đáp án 0 (Open the Lock).
- **TLE khi sinh neighbor** → so mọi cặp từ: O(N²·L) → thay từng ký tự bằng `a..z` rồi tra `HashSet`; `endWord` không có trong danh sách thì trả 0 ngay (Word Ladder).
- **Thiếu neighbor** → coi một nước trượt chỉ đi được một cell → mọi cell dọc đường trượt tới vật cản đều là neighbor, chi phí 1 (Castle on the Grid).
- **Sai đáp án khi phá tường** → `visited` chỉ theo `(r, c)`: tới cùng cell với nhiều lượt phá còn lại hơn bị chặn oan → `visited` theo cả `(r, c, k)` (Shortest Path in a Grid with Obstacles Elimination).
- **Sai khoảng cách** → in `dist` thay vì `6 * dist`, hoặc in cả vertex nguồn → đọc kỹ định dạng output (Breadth First Search: Shortest Reach).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao lần đầu BFS chạm tới vertex 5 (ví dụ ở đầu bài) là bằng path ngắn nhất?
- Vì 5 là vertex cuối
- Vì queue lấy vertex theo khoảng cách không giảm: 4 (cách 1) ra trước 3 (cách 3), nên 5 được chạm từ 4 trước *
- Vì 5 có đúng hai neighbor
why: Bất biến của queue bảo đảm vertex cách d bước ra trước vertex cách d + 1 bước. 5 nhận `dist = dist[4] + 1 = 2`; path qua 3 tới sau, lúc đó 5 đã có `dist` nên bị bỏ qua.
q: Bất biến nào về queue là cốt lõi của chứng minh?
- Queue luôn có không quá 2 vertex
- `dist` trong queue không giảm từ đầu tới cuối, và vertex cuối hơn vertex đầu nhiều nhất 1 *
- Queue chứa đúng một level
why: Từ bất biến này suy ra vertex được lấy ra theo `dist` không giảm, nên vertex nhận `dist` lần đầu từ vertex gần `s` nhất có thể (CLRS Lemma 22.3).
q: Edge 4 – 5 dài 10, các edge khác dài 1. BFS trả về gì cho vertex 5, và đúng không?
- 4, đúng
- 2 (theo số edge, qua 4), sai: path 0 – 1 – 2 – 3 – 5 tổng 4 mới ngắn hơn 11 *
- 11, đúng
why: BFS đếm số edge, không cộng weight. Weight khác nhau thì phải dùng Dijkstra.
q: Shortest Path in a Grid with Obstacles Elimination cho phá tối đa k tường. Vertex của BFS là gì?
- Cell `(r, c)`
- Bộ `(r, c, số tường còn được phá)` *
- Số tường đã phá
why: Tới cùng một cell nhưng còn nhiều lượt phá hơn là một tình huống tốt hơn; gộp chung theo `(r, c)` sẽ chặn nhầm nó. Mỗi bước vẫn chi phí 1 nên BFS trên state ba thành phần là đúng.
q: Đánh dấu `visited` lúc lấy ra thay vì lúc đưa vào thì sao?
- Khoảng cách sai
- Khoảng cách vẫn đúng nhưng một vertex có thể vào queue nhiều lần, queue phình tới O(E) *
- Vòng lặp không dừng
why: Ở ví dụ, 3 bị đưa vào từ cả 2 lẫn 5 trước khi được lấy ra. Graph dày (Word Ladder) thì số lần đưa vào thừa rất lớn và TLE.
```

# Thực hành {#practice}

## Bài mẫu: Breadth First Search: Shortest Reach {#worked-example}

**Đề (tóm tắt).** Undirected graph `n` vertex đánh số `1..n`, `m` edge, mỗi edge dài 6. Cho vertex nguồn `s`, in khoảng cách từ `s` tới mọi vertex khác theo thứ tự số hiệu (bỏ `s`), -1 nếu không tới được. `n ≤ 1000`.

**Phân tích.** Mọi edge cùng chi phí, hỏi khoảng cách từ một source tới mọi vertex: dạng **Khoảng cách từ một source trên graph**. BFS tính số edge, rồi nhân 6.

Đánh số lại ví dụ ở đầu bài thành `1..6` (vertex `k` ở đây là vertex `k - 1` ở trên): edges `1-2, 2-3, 3-4, 1-5, 4-6, 5-6`, `s = 1`. Dry run viết theo số hiệu 0-based của ví dụ, adjacency list `0: [1, 4]`, `1: [0, 2]`, `2: [1, 3]`, `3: [2, 5]`, `4: [0, 5]`, `5: [3, 4]`:

```text
                                      dist của vertex
lấy      xét neighbor        queue    0  1  2  3  4  5
-        (bắt đầu)           [0]      0  -  -  -  -  -
0 (d=0)  1 mới, 4 mới        [1, 4]   0  1  -  -  1  -
1 (d=1)  0 bỏ qua, 2 mới     [4, 2]   0  1  2  -  1  -
4 (d=1)  0 bỏ qua, 5 mới     [2, 5]   0  1  2  -  1  2
2 (d=2)  1 bỏ qua, 3 mới     [5, 3]   0  1  2  3  1  2
5 (d=2)  3 bỏ qua, 4 bỏ qua  [3]      0  1  2  3  1  2
3 (d=3)  2 bỏ qua, 5 bỏ qua  []       0  1  2  3  1  2
```

Đối chiếu bất biến: queue lần lượt là `[1, 4]`, `[4, 2]`, `[2, 5]`, `[5, 3]`: `dist` không giảm và chênh nhau tối đa 1. Lúc lấy 5 ra, 3 đã có `dist = 3` (gán từ 2) nên bị bỏ qua: 3 vào queue đúng một lần.

Output (bỏ `s`, nhân 6, theo thứ tự `2..6`): `6 12 18 6 12`.

**Code.**

```java
public static List<Integer> bfs(int n, int m, List<List<Integer>> edges, int s) {
    List<List<Integer>> g = new ArrayList<>();
    for (int i = 0; i <= n; i++) g.add(new ArrayList<>());     // vertices 1..n
    for (List<Integer> e : edges) {
        g.get(e.get(0)).add(e.get(1));
        g.get(e.get(1)).add(e.get(0));
    }
    int[] dist = new int[n + 1];
    Arrays.fill(dist, -1);
    dist[s] = 0;
    Deque<Integer> queue = new ArrayDeque<>();
    queue.offer(s);
    while (!queue.isEmpty()) {
        int u = queue.poll();
        for (int v : g.get(u)) {
            if (dist[v] != -1) continue;
            dist[v] = dist[u] + 1;
            queue.offer(v);
        }
    }
    List<Integer> res = new ArrayList<>();
    for (int v = 1; v <= n; v++) {
        if (v == s) continue;                          // the source is not printed
        res.add(dist[v] == -1 ? -1 : 6 * dist[v]);     // every edge weighs 6
    }
    return res;
}
```

**Độ phức tạp.** O(n + m) time và space. Ví dụ: 6 vertex vào queue mỗi vertex một lần, 12 lần xét neighbor (= 2 × 6 edge).

**Edge case.**

- Vertex không có edge nào: giữ -1. Với `n = 4`, edges `1-2, 1-3`, `s = 1`: output `6 6 -1`.
- Edge trùng lặp hoặc edge nối lại vertex đã thăm: `dist[v] != -1` chặn lại.
- Nhiều test trong một input: tạo lại adjacency list và `dist` cho mỗi test.
- Đánh số từ 1: cấp `n + 1` phần tử và bỏ qua index 0.

## Luyện template {#template-drill}

```parsons
title: BFS shortest distances
---
int[] dist = new int[n];
Arrays.fill(dist, -1);
dist[source] = 0;                              // @key
Deque<Integer> queue = new ArrayDeque<>();
queue.offer(source);
while (!queue.isEmpty()) {
    int u = queue.poll();
    for (int v : g.get(u)) {
        if (dist[v] != -1) continue;           // @key
        dist[v] = dist[u] + 1;                 // @key
        queue.offer(v);
    }
}
return dist;
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chương 22 "Elementary Graph Algorithms", mục 22.2 "Breadth-first search": định nghĩa shortest-path distance δ(s, v), Lemma 22.3 (thứ tự `d` trong queue) và Theorem 22.5 (tính đúng đắn của BFS), breadth-first tree và cách in path qua `π`.
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 4.1 "Undirected Graphs": `BreadthFirstPaths` (shortest path và `pathTo`), các chương trình `DegreesOfSeparation` và `WordLadder`. Trang sách: [algs4.cs.princeton.edu/41graph](https://algs4.cs.princeton.edu/41graph/).
- cp-algorithms, [Breadth-first search](https://cp-algorithms.com/graph/breadth-first-search.html): BFS, khôi phục path bằng array parent, các ứng dụng (số nước ít nhất của một trò chơi, mỗi state là một vertex); [0-1 BFS](https://cp-algorithms.com/graph/01_bfs.html) cho weight 0 hoặc 1.
