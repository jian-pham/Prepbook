# Lý thuyết {#theory}

## Bài toán {#problem}

**Union-Find**, còn gọi là **DSU** (Disjoint Set Union), là một data structure giữ một **phân hoạch** của tập phần tử `{0, 1, …, n-1}` thành các nhóm rời nhau, và hỗ trợ hai thao tác xen kẽ nhau theo thứ tự bất kỳ (online):

- `union(a, b)`: gộp nhóm chứa `a` và nhóm chứa `b` thành một.
- `find(x)`: trả về **đại diện** (representative) của nhóm chứa `x`. Hai phần tử cùng nhóm khi và chỉ khi `find` của chúng bằng nhau.

**Ký hiệu dùng suốt bài.**

- `n`: số phần tử; ban đầu mỗi phần tử là một nhóm riêng.
- `m`: tổng số thao tác `union` và `find`.
- `parent[x]`: parent của `x` trong tree chứa nó; `x` là **root** khi `parent[x] == x`. Root là đại diện của nhóm.
- `size[r]`: số phần tử trong tree có root `r` (chỉ đúng ở root).
- `count`: số nhóm hiện tại.

**Ví dụ.** `n = 6`. Lần lượt `union(0,1)`, `union(2,3)`, `union(1,3)`, `union(4,5)`. Kết quả: hai nhóm `{0, 1, 2, 3}` và `{4, 5}`, `count = 2`; `0` và `3` cùng nhóm, `2` và `5` khác nhóm.

## Ý tưởng {#idea}

**Brute force.** Giữ array `group[x]` là nhãn nhóm của `x`. `find` là O(1), nhưng `union` phải đi qua cả array đổi nhãn nhóm này thành nhãn nhóm kia: O(n). `n = 10⁵` phần tử và `10⁵` lần `union` là 10¹⁰ phép tính. Cách khác, chạy lại BFS/DFS sau mỗi edge mới, tốn O(n + m) mỗi lần, cũng chậm như vậy.

**Phần bị thừa.** Đổi nhãn của **mọi** phần tử là thừa: câu hỏi duy nhất là "hai phần tử có chung đại diện không", không ai hỏi danh sách thành viên. Chỉ cần mỗi phần tử **tìm được** đại diện, không cần **ghi sẵn** nó.

**Quan sát then chốt.** Biểu diễn mỗi nhóm là một **rooted tree**, root là đại diện, mỗi phần tử chỉ giữ một pointer `parent[x]`. Khi đó:

1. `union` chỉ cần gắn **root** của tree này dưới **root** của tree kia: đổi đúng một ô `parent`, mọi phần tử của tree bị gắn vẫn đi lên được tới root mới.
2. `find` tốn bằng **depth** của phần tử. Hai kỹ thuật giữ depth nhỏ:
   - **Union by size**: luôn gắn tree **nhỏ hơn** dưới tree lớn hơn. Depth không vượt `log₂ n`.
   - **Path compression**: trong `find(x)`, cho mọi node trên đường từ `x` lên root trỏ **thẳng** vào root. Lần sau đi một bước.

Chạy thử bốn lần `union` của ví dụ, rồi hỏi `3?0` và `2?5`:

```viz
scene: union-find
input: 0-1 2-3 1-3 4-5 3?0 2?5
predict: true
```

## Thuật toán {#algorithm}

1. Khởi tạo: `parent[x] = x`, `size[x] = 1` với mọi `x`; `count = n`.
2. `find(x)`: nếu `x` là root thì trả `x`; ngược lại tìm root `r = find(parent[x])`, gán `parent[x] = r` (path compression) rồi trả `r`.
3. `union(a, b)`:
   1. `ra = find(a)`, `rb = find(b)`.
   2. `ra == rb`: đã cùng nhóm, trả `false`.
   3. Đổi chỗ để `size[ra] ≥ size[rb]`; gán `parent[rb] = ra`, `size[ra] += size[rb]`, `count--`; trả `true`.

```java
class DSU {
    int[] parent, size;
    int count;                              // number of groups right now
    DSU(int n) {
        parent = new int[n];
        size = new int[n];
        count = n;
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    }
    int find(int x) {                       // walk up to the root
        if (parent[x] != x)
            parent[x] = find(parent[x]);    // path compression
        return parent[x];
    }
    boolean union(int a, int b) {           // false: a and b were already in one group
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;
        if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra;                    // smaller tree under the bigger one
        size[ra] += size[rb];
        count--;
        return true;
    }
}
```

Giá trị trả về của `union` có nghĩa riêng: `false` là hai đầu đã nối với nhau từ trước. Đó chính là tín hiệu "edge này tạo cycle" ở dạng thứ hai.

## Tính đúng đắn {#correctness}

**Invariant.** Sau mọi thao tác:

- (I1) Các pointer `parent` tạo thành một **forest**: đi theo `parent` từ bất kỳ `x` nào cũng dừng ở một root, không có cycle.
- (I2) Mỗi nhóm của phân hoạch đúng bằng tập node của một tree. Do đó `find(a) == find(b)` khi và chỉ khi `a`, `b` cùng nhóm.
- (I3) Với mọi root `r`, `size[r]` bằng số node của tree gốc `r`.

**Khởi tạo.** Mỗi `x` là root của tree một node, `size[x] = 1`: cả ba đúng.

**Duy trì.**

- `union` chỉ gán `parent[rb] = ra` với `ra ≠ rb` là root của **hai tree khác nhau**: không tạo cycle (I1). Mọi node của tree `rb` vẫn đi lên tới `rb` như trước, rồi thêm một bước tới `ra`: hai tree thành một, đúng bằng hai nhóm được gộp (I2). Chỉ `size[ra]` cần sửa, và nó được cộng đúng `size[rb]` (I3).
- Path compression đổi `parent[x]` thành root của **chính tree chứa `x`**: `x` không đổi tree, không tạo cycle, root không đổi. Cả ba invariant giữ nguyên.

**Union by size giữ tree thấp.** Bổ đề: tree có height `h` có ít nhất `2ʰ` node. Tree một node: `h = 0`, `1 = 2⁰` node. Gắn tree `T₁` (`s₁` node, height `h₁`) dưới tree `T₂` với `s₁ ≤ s₂`: height mới là `max(h₂, h₁ + 1)`. Nếu height mới là `h₂` thì bổ đề giữ nguyên; nếu là `h₁ + 1` thì số node `s₁ + s₂ ≥ 2·s₁ ≥ 2·2^h₁ = 2^(h₁+1)`. Vì có tối đa `n` node, `h ≤ log₂ n`. Path compression chỉ làm tree thấp đi, không phá bổ đề. Chạy thử: 16 phần tử, gộp từng cặp, rồi từng cặp nhóm 2, nhóm 4, nhóm 8 (không compression), depth lớn nhất đúng bằng 4 = `log₂ 16`.

**Cả hai kỹ thuật.** Với union by rank (hoặc by size) cộng path compression, `m` thao tác trên `n` phần tử tốn **O(m·α(n))**, trong đó `α` là inverse Ackermann function; `α(n) ≤ 4` với mọi `n` dùng được trong thực tế. CLRS chứng minh cận này ở mục 21.4.

**Kết thúc.** Không có vòng lặp nào chạy mãi: `find` đi lên theo (I1) và dừng ở root sau tối đa height bước.

## Độ phức tạp {#complexity}

**Time.** `find` tốn O(depth); `union` là hai lần `find` cộng O(1). Union by size cho depth `≤ log₂ n`, nên mỗi thao tác O(log n) ngay cả khi không có path compression; có thêm path compression thì amortized O(α(n)), coi như hằng số. **Space.** Hai array `parent`, `size`: **O(n)**.

| Cách giữ nhóm | `union` | `find` | Ghi chú |
| --- | --- | --- | --- |
| Array nhãn `group[x]` (quick-find) | O(n) | O(1) | đổi nhãn cả nhóm |
| Tree, gắn tuỳ ý (quick-union) | O(n) worst | O(n) worst | tree có thể thành chain |
| Tree + union by size | O(log n) | O(log n) | height `≤ log₂ n` |
| Tree + union by size + path compression | O(α(n)) amortized | O(α(n)) amortized | template của bài |
| Chạy lại BFS/DFS sau mỗi edge | O(n + m) | O(1) sau khi chạy | m là số edge hiện có |

Thiếu cả hai kỹ thuật thì `union(0,1)`, `union(1,2)`, … `union(n-2, n-1)` với cách gắn `parent[find(a)] = find(b)` tạo chain `0 → 1 → … → n-1`. Chạy thử với `n = 10⁵`: depth của `0` là 99999, và `find(0)` recursive ném `StackOverflowError`.

## Các dạng {#variants}

Năm dạng dưới đây dùng cùng một DSU; khác nhau ở **phần tử là gì**, **khi nào gọi `union`** và **đọc kết quả ở đâu** (`count`, giá trị trả về của `union`, `size[find(x)]`).

### Đếm nhóm, hỏi cùng nhóm {#connectivity}

**Dấu hiệu.** "Có bao nhiêu nhóm / tỉnh / connected component", "a và b có liên lạc được không", quan hệ có tính bắc cầu (bạn của bạn, bằng nhau, nối mạng).

**Khác template.** Không khác: gọi `union` cho mọi quan hệ, đọc `count` hoặc so `find`.

```java
for (int[] e : edges) dsu.union(e[0], e[1]);
return dsu.count;                                // number of groups
```

**Ví dụ.** Satisfiability of Equality Equations: `["a==b", "b==c", "a!=c"]`. Gộp mọi cặp `==` trước: `a, b, c` cùng nhóm. Rồi kiểm tra mọi `!=`: `a!=c` mà `find(a) == find(c)`, trả `false`. Thứ tự hai lượt là bắt buộc: `!=` không gộp được, chỉ kiểm tra được sau khi mọi `==` đã gộp xong. Number of Operations to Make Network Connected: `n` máy, cần ít nhất `n - 1` dây; đủ dây thì đáp án là `count - 1` (`n = 6`, dây `0-1, 0-2, 0-3, 1-2, 1-3` cho 2).

```viz
scene: union-find
input: 0-1 0-2 0-3 1-2 1-3 4?5
predict: false
```

### Phát hiện cycle: edge thừa {#cycle}

**Dấu hiệu.** Undirected graph cho bằng edge list; "edge nào làm graph không còn là tree", "graph có cycle không".

**Khác template.** Đọc giá trị trả về: `union(u, v) == false` nghĩa là `u` và `v` đã nối với nhau bằng một path khác, nên `u - v` khép một cycle.

```java
for (int[] e : edges)
    if (!dsu.union(e[0], e[1])) return e;        // already connected: this edge closes a cycle
```

**Ví dụ.** Redundant Connection, `[[1,2],[2,3],[3,4],[1,4],[1,5]]`: ba edge đầu đều gộp được; tới `[1,4]` thì `1` và `4` đã cùng nhóm qua `1 - 2 - 3 - 4`, trả `[1, 4]`. Node đánh số `1..n` nên DSU cỡ `n + 1`. Bản directed (Redundant Connection II) phải xét thêm node có hai parent, DSU chỉ là một phần của lời giải.

### Kích thước nhóm {#size}

**Dấu hiệu.** "Nhóm của x có bao nhiêu người", "nhóm lớn nhất sau mỗi lần gộp", "component nhỏ nhất và lớn nhất".

**Khác template.** Đọc `size` ở **root**; giữ max chạy theo vì nhóm chỉ lớn lên:

```java
dsu.union(a, b);
best = Math.max(best, dsu.size[dsu.find(a)]);    // only the root holds the right size
```

**Ví dụ.** Friend Circle Queries, các cặp `(1,2) (3,4) (1,3) (5,7) (5,6) (7,4)`: nhóm lớn nhất sau từng lần là `2, 2, 4, 4, 4, 7`. Id tới 10⁹ nên map mỗi id sang `0, 1, 2, …` bằng hash map trước. Components in a graph, `(1,6) (2,7) (3,8) (4,9) (2,6)`: các component có ít nhất 2 node có size 4, 2, 2, đáp án `[2, 4]`.

### Gộp theo key chung {#key-merge}

**Dấu hiệu.** Bản ghi chung một **key** (email, số điện thoại) là cùng một thực thể; vị trí đổi chỗ được với nhau thì đổi qua lại tuỳ ý; phần tử là string hay toạ độ, không phải `0..n-1`.

**Khác template.** Phần tử của DSU là **bản ghi** (hay index); một hash map `key → bản ghi đầu tiên có key đó` cho biết phải gộp với ai. Xong thì gom theo `find`:

```java
Integer j = owner.putIfAbsent(email, i);         // first account that had this email
if (j != null) dsu.union(i, j);
// later: group every key by dsu.find(owner.get(key))
```

**Ví dụ.** Smallest String With Swaps, `s = "dcab"`, cặp `[0,3]`, `[1,2]`: index `{0, 3}` đổi qua lại được, chứa `d, b`; `{1, 2}` chứa `c, a`. Sort trong từng nhóm rồi đặt lại: `"bacd"`. Thêm cặp `[0,2]` thì cả bốn index một nhóm: `"abcd"`. Most Stones Removed with Same Row or Column: gộp hàng `r` với cột `c` của mỗi viên đá (cột đánh số lệch đi để không trùng hàng); đáp án là số đá trừ số nhóm, ví dụ 6 viên trong một nhóm cho 5.

### Weighted DSU: quan hệ có tỷ lệ {#weighted}

**Dấu hiệu.** Quan hệ mang theo một con số có tính bắc cầu: `a / b = 2`, `b / c = 3`, hỏi `a / c`; hoặc hiệu, hoặc chẵn lẻ.

**Khác template.** Mỗi node giữ thêm `ratio[x] = x / parent[x]`. Path compression nhân dồn tỷ lệ trên đường lên root; `union` tính tỷ lệ giữa hai root:

```java
// find: after the recursive call, parent[x] points at the root
ratio[x] = ratio[x] * ratio[oldParent];          // x/root = x/p * p/root
// union(a, b, v) with a / b = v
ratio[ra] = v * ratio[b] / ratio[a];             // ra/rb = (a/b) * (b/rb) / (a/ra)
```

**Ví dụ.** Evaluate Division: `a / b = 2`, `b / c = 3`; các query `a/c, b/a, a/e, a/a, x/x` cho `6.0, 0.5, -1.0, 1.0, -1.0` (biến chưa từng xuất hiện trả `-1`, kể cả `x/x`).

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Đếm nhóm, "có liên lạc được không", quan hệ bắc cầu | DSU, đọc `count` / so `find` |
| Edge đến dần, sau mỗi edge phải trả lời ngay | DSU (BFS/DFS phải chạy lại) |
| Edge nào khép cycle trong undirected graph | DSU, `union` trả `false` |
| Nhóm lớn nhất / kích thước nhóm sau mỗi lần gộp | DSU + `size` ở root |
| Gộp bản ghi chung email, chung hàng / cột | DSU trên index + hash map key |
| Quan hệ tỷ lệ / hiệu có tính bắc cầu | Weighted DSU |
| Cần **path** cụ thể, hoặc distance | Không phải DSU: BFS/DFS |
| Có **xoá** edge hay tách nhóm | DSU không làm được: xử lý offline ngược thời gian, hoặc cấu trúc khác |
| Sort edge theo weight rồi nối dần | Kruskal (pattern Minimum Spanning Tree), dùng DSU bên trong |

**DSU hay BFS/DFS?**

| Câu hỏi | DSU | BFS / DFS |
| --- | --- | --- |
| Graph cố định, hỏi một lần | O(n + m·α(n)) | O(n + m), không thua |
| Edge thêm dần, hỏi xen kẽ | O(α(n)) mỗi thao tác | O(n + m) mỗi lần hỏi |
| Trả về path, distance | Không | Có |
| Directed graph | Không (chỉ quan hệ đối xứng) | Có |
| Xoá edge | Không | Chạy lại từ đầu |

## Lỗi thường gặp {#pitfalls}

- **So `parent` thay vì so `find`.** Triệu chứng: báo khác nhóm dù cùng nhóm. Nguyên nhân: `parent[a]` chưa chắc là root. Sửa: `find(a) == find(b)` (Number of Provinces).
- **Nối phần tử thay vì nối root.** Triệu chứng: nhóm cũ bị tách. Nguyên nhân: `parent[a] = b` cắt `a` khỏi tree của nó, bỏ lại phần còn lại. Sửa: `parent[find(a)] = find(b)`, hay dùng đúng `union` (Number of Connected Components in an Undirected Graph).
- **DSU cỡ `n` khi node đánh số `1..n`.** Triệu chứng: `ArrayIndexOutOfBoundsException` ở node `n`. Sửa: cấp `n + 1` (Redundant Connection).
- **Đọc `size[x]` thay vì `size[find(x)]`.** Triệu chứng: kích thước sai sau vài lần gộp. Nguyên nhân: chỉ root giữ kích thước đúng (Merging Communities, Friend Circle Queries).
- **Không union by size, `find` recursive.** Triệu chứng: `StackOverflowError` với 10⁵ phần tử. Nguyên nhân: chain dài `n` như ví dụ ở phần Độ phức tạp. Sửa: thêm union by size, hoặc viết `find` bằng vòng lặp (Components in a graph).
- **Kiểm tra `!=` trước khi gộp xong mọi `==`.** Triệu chứng: trả `true` sai. Sửa: hai lượt, gộp trước, kiểm tra sau (Satisfiability of Equality Equations).
- **Id lớn hay là string mà dùng thẳng làm index.** Triệu chứng: hết bộ nhớ hoặc sai index. Sửa: hash map id → `0, 1, 2, …` (Friend Circle Queries, Accounts Merge).

## Tự kiểm tra {#self-check}

```quiz
q: 10⁵ người, 10⁵ tin "a và b là bạn" đến lần lượt; sau mỗi tin phải in số nhóm bạn bè. Chọn gì?
- Chạy lại DFS sau mỗi tin
- DSU, đọc `count` sau mỗi `union` *
- Floyd-Warshall
- Sort các cặp rồi Two Pointers
why: Mỗi `union` gần như O(1) và `count` giảm đúng 1 khi gộp được. Chạy lại DFS là O(n + m) mỗi tin, tổng khoảng 10¹⁰.
q: Vì sao `union` phải gán `parent` của **root** chứ không phải của `a`?
- Vì root có `size` lớn nhất
- Vì gán `parent[a]` cắt `a` khỏi tree cũ, các phần tử khác của nhóm `a` bị bỏ lại *
- Vì `find(a)` chậm hơn `parent[a]`
- Vì root luôn là phần tử nhỏ nhất
why: Đổi `parent` của root đưa **cả** tree sang tree mới mà mọi node vẫn đi lên được tới root; đổi `parent[a]` chỉ mang theo subtree của `a`.
q: Với union by size (chưa có path compression), tree của `n = 10⁶` phần tử cao nhiều nhất bao nhiêu?
- Khoảng 10⁶
- Khoảng 1000
- Khoảng 20 *
- Luôn bằng 1
why: Một node chỉ sâu thêm 1 khi nhóm của nó ít nhất gấp đôi, nên height `≤ log₂ n ≈ 20`.
q: Redundant Connection: duyệt edge theo thứ tự, `union(u, v)` trả `false`. Kết luận gì?
- `u` hoặc `v` chưa xuất hiện
- `u` và `v` đã nối với nhau bằng path khác, edge `u - v` khép một cycle *
- Graph không connected
- Phải gọi lại `union(v, u)`
why: `false` nghĩa là `find(u) == find(v)` trước khi thêm edge: đã có path giữa hai đầu, thêm edge nữa là thành cycle.
q: Path compression đổi `parent` của nhiều node. Vì sao không có phần tử nào đổi nhóm?
- Vì nó chỉ chạy trên root
- Vì mỗi node chỉ được trỏ tới root của chính tree chứa nó *
- Vì `size` không đổi
- Vì nó chỉ chạy khi `union` trả `true`
why: Root của tree không đổi, node chỉ đổi parent sang một ancestor (root) trong cùng tree, nên tập node của mỗi tree giữ nguyên.
q: Đề cho graph và hỏi path ngắn nhất từ A tới B. DSU có giúp được không?
- Có, `find` trả về path
- Không: DSU chỉ biết hai phần tử cùng nhóm hay không, không giữ path; dùng BFS hay Dijkstra *
- Có, nếu thêm path compression
- Có, đọc `size[find(A)]`
why: Cây của DSU không phải graph gốc: path compression còn nối thẳng node vào root. Nó trả lời "cùng nhóm không", không trả lời "đi đường nào".
```

# Thực hành {#practice}

## Bài mẫu: Number of Provinces {#worked-example}

**Đề.** Có `n` thành phố và ma trận `isConnected` cỡ `n × n`: `isConnected[i][j] = 1` khi thành phố `i` và `j` nối trực tiếp. Thành phố nối gián tiếp (qua thành phố khác) cũng cùng tỉnh. Trả về số tỉnh.

**Phân tích.** "Tỉnh" là một connected component; nối trực tiếp hay gián tiếp đều tính, tức quan hệ có tính bắc cầu. Hỏi **số nhóm**: dạng **Đếm nhóm, hỏi cùng nhóm**. Gọi `union(i, j)` cho mọi ô `1` phía trên đường chéo (ma trận đối xứng, `j > i` là đủ), rồi trả `count`.

**Dry run** với 6 thành phố, các cặp nối trực tiếp `0-1`, `1-3`, `2-3`, `4-5`:

```text
isConnected (chỉ xét j > i):
     0  1  2  3  4  5
0    1  1  0  0  0  0
1    1  1  0  1  0  0
2    0  0  1  1  0  0
3    0  1  1  1  0  0
4    0  0  0  0  1  1
5    0  0  0  0  1  1

ô (i,j)  find(i), find(j)  quyết định                      parent        size[root]   count
(0,1)    0, 1              khác nhóm, size bằng: 1 dưới 0   0 0 2 3 4 5   size[0] = 2   5
(1,3)    0, 3              size 2 > 1: 3 dưới 0             0 0 2 0 4 5   size[0] = 3   4
(2,3)    2, 0              size 1 < 3: đổi chỗ, 2 dưới 0    0 0 0 0 4 5   size[0] = 4   3
(4,5)    4, 5              size bằng: 5 dưới 4              0 0 0 0 4 4   size[4] = 2   2

đáp án: count = 2  ({0, 1, 2, 3} và {4, 5})
```

Ở ô `(2,3)`: `find(3)` đi `3 → 0`, root 0 có 3 phần tử, lớn hơn nhóm `{2}`, nên root 2 được gắn dưới 0 chứ không ngược lại.

**Code.**

```java
class Solution {
    public int findCircleNum(int[][] isConnected) {
        int n = isConnected.length;
        DSU dsu = new DSU(n);
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++)          // the matrix is symmetric
                if (isConnected[i][j] == 1) dsu.union(i, j);
        return dsu.count;
    }
}
```

`DSU` là class ở phần Thuật toán.

**Độ phức tạp.** Đọc ma trận O(n²); tối đa `n²/2` lần `union`, mỗi lần O(α(n)): tổng **O(n²·α(n))** time, **O(n)** extra space. Ma trận đã là O(n²) nên DFS cũng O(n²); DSU không nhanh hơn ở đây, chỉ ngắn và giống hệt các bài edge đến dần.

**Edge case.**

- Không cặp nào nối nhau: `[[1,0,0],[0,1,0],[0,0,1]]` trả 3.
- Mọi thành phố một tỉnh: `count` về 1, các `union` sau đó trả `false` và không đổi gì.
- Đường chéo `isConnected[i][i] = 1` không phải edge; vòng `j > i` bỏ qua nó.
- Ví dụ của đề `[[1,1,0],[1,1,0],[0,0,1]]` trả 2.

## Luyện template {#template-drill}

```parsons
title: DSU with path compression and union by size
---
int find(int x) {
    if (parent[x] != x)
        parent[x] = find(parent[x]);             // @key
    return parent[x];
}
boolean union(int a, int b) {
    int ra = find(a), rb = find(b);             // @key
    if (ra == rb) return false;                  // @key
    if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
    parent[rb] = ra;                             // @key
    size[ra] += size[rb];
    count--;
    return true;
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 21 "Data Structures for Disjoint Sets": mục 21.3 "Disjoint-set forests" (union by rank, path compression), mục 21.4 "Analysis of union by rank with path compression" (cận O(m·α(n))). Mục 21.1 dùng disjoint sets để tìm connected component.
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 1.5 "Case Study: Union-Find": quick-find, quick-union, weighted quick-union, đúng ba dòng đầu của bảng ở phần Độ phức tạp.
- [cp-algorithms: Disjoint Set Union](https://cp-algorithms.com/data_structures/disjoint_set_union.html): union by size / rank, path compression, DSU giữ thêm thông tin (parity, khoảng cách tới root) dùng cho Weighted DSU.
- [VisuAlgo: Union-Find](https://visualgo.net/en/ufds)
- [LeetCode tag: Union-Find](https://leetcode.com/problem-list/union-find/)
