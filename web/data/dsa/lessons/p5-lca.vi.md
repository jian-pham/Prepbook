# Lý thuyết {#theory}

## Bài toán {#problem}

Mục này trả lời nhanh nhiều câu hỏi "đi lên" trên một **rooted tree** cố định: ancestor thứ k của một node, và **LCA** (lowest common ancestor) của hai node. Kỹ thuật chính là **binary lifting**: chuẩn bị sẵn các bước nhảy dài 1, 2, 4, 8, ... để mọi bước đi lên dài k được ghép từ vài bước nhảy.

**Định nghĩa và ký hiệu.**

- Tree có `n` node đánh số `0..n-1`, root `r`, cho bằng array `parent[v]`; `parent[r] = -1`. Số hiệu của parent không nhất thiết nhỏ hơn số hiệu của child.
- `depth[v]`: số edge từ root tới `v`; `depth[r] = 0`.
- **Ancestor** của `v`: chính `v`, parent của `v`, parent của parent, ... tới root.
- `anc(v, k)`: ancestor cách `v` đúng `k` bước đi lên; bằng `-1` khi `k > depth[v]`.
- `LCA(u, v)`: ancestor chung **sâu nhất** của `u` và `v`.
- `LOG`: số hàng của bảng, chọn sao cho `2^LOG > n`.

**Bài toán.** Cho tree, rồi trả lời `q` query, mỗi query là `anc(v, k)` hoặc `LCA(u, v)`. Ràng buộc điển hình: `n, q ≤ 2·10⁵`.

**Ví dụ.** Tree 11 node, root 0:

```text
depth:   0     1     2     3     4     5     6
         0 --- 1 -+- 2 --- 4 --- 6 --- 8 --- 10
                  |
                  +- 3 --- 5 --- 7 --- 9
```

`anc(10, 5) = 1` (đi lên 10 → 8 → 6 → 4 → 2 → 1). `LCA(10, 9) = 1`. `LCA(10, 4) = 4`, vì `4` là ancestor của chính nó và của `10`.

## Ý tưởng {#idea}

**Brute force.** `anc(v, k)`: đi theo `parent` đúng `k` lần. `LCA(u, v)`: đưa node sâu hơn lên cùng depth, rồi đưa cả hai lên từng bước cho tới khi gặp nhau. Mỗi query tốn O(depth), tệ nhất O(n). Tree là một đường thẳng `10⁵` node với `10⁵` query: `10¹⁰` bước, trong khi máy chạy khoảng `10⁸` phép tính mỗi giây.

**Phần bị lặp.** Mọi query đều đi lại những đoạn `parent` mà query trước đã đi; bước "đi lên `k` từ `v`" được tính lại từ đầu mỗi lần.

**Quan sát then chốt.** Có hai sự thật đơn giản:

1. Bước đi lên **ghép được**: `anc(anc(v, a), b) = anc(v, a + b)`.
2. Mọi `k` là tổng của các power of 2 khác nhau (viết `k` ở dạng binary).

Vậy chỉ cần lưu, cho mỗi node, các bước nhảy dài `2^j`: `up[j][v] = anc(v, 2^j)`. Bước nhảy `2^j` là hai bước nhảy `2^(j-1)`, nên cả bảng dựng bằng **doubling**: `up[j][v] = up[j-1][up[j-1][v]]`. Khi đó `anc(v, k)` chỉ tốn một bước nhảy cho mỗi bit 1 của `k`, tức O(log n).

Bảng của tree ví dụ (`-` là `-1`, tức vượt quá root; từ hàng 3 trở đi toàn `-`):

```text
v:      0   1   2   3   4   5   6   7   8   9   10
depth:  0   1   2   2   3   3   4   4   5   5   6
up[0]:  -   0   1   1   2   3   4   5   6   7   8
up[1]:  -   -   0   0   1   1   2   3   4   5   6
up[2]:  -   -   -   -   -   -   0   0   1   1   2
```

Ô `up[2][10]`: nhảy 2 bước từ 10 tới `up[1][10] = 6`, rồi nhảy tiếp 2 bước: `up[1][6] = 2`. Query `anc(10, 5)`: `5 = 101` (binary), bit 0 bật nên nhảy `up[0][10] = 8`, bit 2 bật nên nhảy `up[2][8] = 1`. Hai bước nhảy thay vì năm bước.

LCA dùng thêm một quan sát: khi `u`, `v` cùng depth, câu "`anc(u, s) ≠ anc(v, s)`" đúng với mọi `s` nhỏ hơn khoảng cách `t` từ chúng lên LCA, và sai với mọi `s ≥ t`. Một tính chất **monotonic** như vậy cho phép tìm `s = t - 1` lớn nhất còn đúng bằng cách thử các bước `2^j` từ lớn xuống nhỏ, giống Binary Search.

## Thuật toán {#algorithm}

1. **Dựng bảng.** `up[0] = parent`. Với `j = 1..LOG-1` và mọi `v`: `up[j][v] = up[j-1][v] == -1 ? -1 : up[j-1][up[j-1][v]]`.
2. **Tính depth từ bảng.** Với mỗi `v`, đi từ `j = LOG-1` xuống 0, nhảy `up[j]` nếu nó không phải `-1` và cộng `2^j` vào `depth[v]`.
3. **`kth(v, k)`.** Nếu `k > depth[v]` trả `-1`. Với mỗi bit `j` bật trong `k`: `v = up[j][v]`.
4. **`lca(u, v)`.**
   1. Đổi chỗ để `depth[u] ≥ depth[v]`; `u = kth(u, depth[u] - depth[v])`.
   2. Nếu `u == v`: trả `u`.
   3. Với `j` từ `LOG-1` xuống 0: nếu `up[j][u] ≠ up[j][v]` thì `u = up[j][u]`, `v = up[j][v]`.
   4. Trả `up[0][u]`.

```java
class TreeAncestor {
    static final int LOG = 17;                        // 2^17 > 10^5 >= n > every depth
    final int[][] up = new int[LOG][];                // up[j][v] = 2^j-th ancestor of v, -1 above the root
    final int[] depth;

    TreeAncestor(int n, int[] parent) {               // parent[root] = -1
        up[0] = parent.clone();
        for (int j = 1; j < LOG; j++) {
            up[j] = new int[n];
            for (int v = 0; v < n; v++) {
                int mid = up[j - 1][v];               // first jump of 2^(j-1)
                up[j][v] = mid == -1 ? -1 : up[j - 1][mid];   // second jump of 2^(j-1)
            }
        }
        depth = new int[n];
        for (int v = 0; v < n; v++)                   // depth read off the table, largest jump first
            for (int j = LOG - 1, u = v; j >= 0; j--)
                if (up[j][u] != -1) { u = up[j][u]; depth[v] += 1 << j; }
    }

    int kth(int v, int k) {                           // k-th ancestor of v, or -1
        if (k > depth[v]) return -1;
        for (int j = 0; j < LOG; j++)
            if ((k >> j & 1) == 1) v = up[j][v];      // one jump per set bit of k
        return v;
    }

    int lca(int u, int v) {
        if (depth[u] < depth[v]) { int t = u; u = v; v = t; }
        u = kth(u, depth[u] - depth[v]);              // same depth
        if (u == v) return u;                         // v was an ancestor of u
        for (int j = LOG - 1; j >= 0; j--)            // large to small
            if (up[j][u] != up[j][v]) { u = up[j][u]; v = up[j][v]; }   // still below the LCA
        return up[0][u];                              // u, v are the LCA's two children
    }
}
```

**Dry run `lca(10, 9)`** trên tree ví dụ (hàng `j ≥ 3` toàn `-1` nên hai bên luôn bằng nhau):

```text
bước                 u    v    up[j][u]  up[j][v]  quyết định
cùng depth           10   9                        depth 6 > 5: u = kth(10, 1) = 8
u == v ?             8    9                        khác, đi tiếp
j = 16 .. 3          8    9    -1        -1        bằng nhau: không nhảy
j = 2                8    9    1         1         bằng nhau: không nhảy
j = 1                8    9    4         5         khác: u = 4, v = 5
j = 0                4    5    2         3         khác: u = 2, v = 3
kết thúc             2    3                        trả up[0][2] = 1
```

## Tính đúng đắn {#correctness}

**Bảng.** Mệnh đề: `up[j][v] = anc(v, 2^j)`. Quy nạp theo `j`. Với `j = 0`: `up[0] = parent = anc(v, 1)`. Với `j > 0`: gọi `mid = up[j-1][v] = anc(v, 2^(j-1))` (giả thiết quy nạp). Nếu `mid = -1` thì `depth[v] < 2^(j-1) < 2^j`, nên `anc(v, 2^j) = -1`, đúng. Ngược lại, theo tính ghép được, `anc(v, 2^j) = anc(mid, 2^(j-1)) = up[j-1][mid]`. Hàng `j` chỉ đọc hàng `j - 1`, nên thứ tự duyệt `v` không quan trọng: parent có số hiệu lớn hơn child vẫn đúng.

**Depth.** Bước nhảy `2^j` từ `u` tồn tại khi và chỉ khi phần depth còn lại của `u` ít nhất `2^j`. Invariant: sau khi xét bit `j`, phần còn lại nhỏ hơn `2^j`. Ban đầu phần còn lại là `depth[v] < 2^LOG`. Ở bit `j`, nếu phần còn lại `≥ 2^j` thì nhảy, phần còn lại giảm `2^j` và (vì trước đó `< 2^(j+1)`) thành `< 2^j`; nếu không nhảy thì nó đã `< 2^j`. Sau bit 0, phần còn lại là 0: tổng đã cộng đúng bằng `depth[v]`.

**`kth`.** Khi `k ≤ depth[v₀]`, invariant sau khi xét các bit `0..j`: `v = anc(v₀, k mod 2^(j+1))`. Bit `j` bật thì nhảy thêm `2^j`, đúng theo tính ghép được. Mọi ancestor trung gian đều tồn tại vì tổng số bước không vượt `k ≤ depth[v₀]`. Sau bit cao nhất, `v = anc(v₀, k)`.

**`lca`.** Giả sử `depth[u] ≥ depth[v]` và đặt `u' = anc(u, depth[u] - depth[v])`.

- Mọi ancestor chung của `u` và `v` có depth không quá `depth[v]`, và các ancestor của `u` có depth không quá `depth[v]` chính là các ancestor của `u'`. Vậy `LCA(u', v) = LCA(u, v)`. Nếu `u' = v` thì `v` là ancestor của `u`, đáp án là `v`.
- Ngược lại, gọi `L = LCA(u', v)` và `t = depth[v] - depth[L] ≥ 1`. Hai path đi lên từ `u'` và `v` gặp nhau ở `L` rồi đi chung, nên `anc(u', s) ≠ anc(v, s)` **khi và chỉ khi** `s < t`.
- Invariant của vòng lặp: trước khi xét `j`, `u = anc(u', s)`, `v = anc(v, s)` với `s < t` (nên `u ≠ v`), và khoảng còn lại `t - 1 - s < 2^(j+1)`. Ban đầu `s = 0` và `t - 1 < 2^LOG`. Ở bước `j`: nhảy khi `up[j][u] ≠ up[j][v]`, tức khi `s + 2^j < t`, tức khi khoảng còn lại `≥ 2^j`; sau bước đó khoảng còn lại `< 2^j`. Đây đúng là chứng minh của phần depth ở trên.
- Kết thúc: khoảng còn lại là 0, tức `s = t - 1`: `u` và `v` là hai node khác nhau ngay dưới `L`, và `up[0][u] = L`.

**Vì sao không nhảy khi hai ancestor bằng nhau.** `up[j][u] = up[j][v]` chỉ cho biết bước nhảy tới `L` **hoặc cao hơn `L`**, và không phân biệt được hai trường hợp đó. Thuật toán nhắm tới mốc không mập mờ là `s = t - 1`, nơi hai node vẫn còn khác nhau; ở ví dụ, bước `j = 2` đưa cả hai tới đúng `L = 1`, nhưng lúc đó chưa ai biết 1 là `L` hay một node cao hơn.

## Độ phức tạp {#complexity}

- **Dựng bảng**: `LOG` hàng, mỗi hàng `n` ô, mỗi ô O(1): **O(n log n)** time. Tính depth thêm O(n log n).
- **Space**: **O(n log n)**: với `n = 10⁵`, `17 × 10⁵ = 1.7·10⁶` số `int`, khoảng 6.8 MB.
- **`kth`**, **`lca`**: mỗi bit một bước: **O(log n)** mỗi query.

| Cách                               | Chuẩn bị   | `anc(v, k)` | `LCA(u, v)` | Space      |
| ---------------------------------- | ---------- | ----------- | ----------- | ---------- |
| Đi theo `parent` từng bước         | O(1)       | O(n)        | O(n)        | O(1)       |
| DFS recursive cho mỗi query        | không có   | không hợp   | O(n)        | O(n) stack |
| Binary lifting                     | O(n log n) | O(log n)    | O(log n)    | O(n log n) |
| Euler tour + sparse table          | O(n log n) | không hợp   | O(1)        | O(n log n) |

Với `n = q = 10⁵`, binary lifting tốn khoảng `1.7·10⁶` ô bảng cộng `10⁵ × 2 × 17` bước nhảy, thay vì `10¹⁰` bước của cách đi từng bước.

## Các dạng {#variants}

Bốn dạng khác nhau ở câu hỏi đặt ra trên tree: đi lên `k` bước, gặp nhau ở đâu, chỉ hỏi một lần, hay hỏi về cả subtree.

### Ancestor thứ k: nhảy k bước {#kth-ancestor}

**Dấu hiệu.** Tree cho bằng array parent (hay "boss trực tiếp"); query "ancestor / cấp trên thứ k", k rất lớn. Mở rộng: **functional graph**, mỗi node có đúng một edge đi ra (successor), hỏi "sau `k` bước tới node nào" với `k` tới `10⁹`.

**Khác template.** Chỉ cần bảng và `kth`. Với functional graph, `up[0] = succ`: bước đi không bao giờ hết nên không có `-1` và không có kiểm tra depth; `LOG` phải phủ được `k` chứ không phải `n`:

```java
int[][] up = new int[30][n];                          // 2^30 > 10^9 >= k
up[0] = succ.clone();                                 // every node has exactly one successor
for (int j = 1; j < 30; j++)
    for (int x = 0; x < n; x++) up[j][x] = up[j - 1][up[j - 1][x]];
for (int j = 0; j < 30; j++)                          // query: k steps from node v
    if ((k >> j & 1) == 1) v = up[j][v];
```

**Ví dụ.** `succ = [1, 2, 0, 0]` (cycle `0 → 1 → 2 → 0`, node 3 đi vào 0). Từ 3 sau 5 bước: `3 → 0 → 1 → 2 → 0 → 1`, kết quả 1. Sau `10⁹` bước: kết quả 0, khớp với vòng lặp đi từng bước `10⁹` lần, trong khi bảng nhảy chỉ cần nhiều nhất 30 bước nhảy.

### Nhiều query LCA, distance, thống kê trên path {#lca-queries}

**Dấu hiệu.** Rất nhiều query hỏi "cấp trên chung gần nhất", khoảng cách giữa hai node, hoặc một đại lượng dọc theo path giữa hai node (số edge mỗi loại, tổng weight) trên tree không đổi.

**Khác template.** Dùng `lca` như template, rồi ghép đáp án từ các đại lượng tính sẵn **từ root xuống**:

```java
int dist = depth[u] + depth[v] - 2 * depth[lca(u, v)];   // edges on the path u-v
// any quantity summed from the root: f(path u-v) = f(u) + f(v) - 2 * f(lca)
int c = lca(u, v);
int countOfW = cnt[u][w] + cnt[v][w] - 2 * cnt[c][w];    // edges of weight w on the path
```

Path `u - v` gồm path `u → LCA` và path `LCA → v`; đại lượng tính từ root `f(u)` đếm cả đoạn root → LCA, nên trừ hai lần `f(LCA)`.

**Ví dụ.** Tree ví dụ: `dist(10, 9) = 6 + 5 - 2 × 1 = 9`, đúng bằng path `10 → 8 → 6 → 4 → 2 → 1 → 3 → 5 → 7 → 9`. Bài "làm mọi edge trên path cùng weight với ít lần đổi nhất": đáp án là số edge trên path trừ số edge của weight xuất hiện nhiều nhất. Chain `0 - 1 - 2 - 3 - 4 - 5 - 6` với weight `1, 1, 1, 2, 2, 2`: query `(0, 6)` có 6 edge, mỗi weight 3 lần, đáp án 3; query `(2, 6)` có 4 edge, weight 2 ba lần, đáp án 1.

Khi đề cho edge list thay vì array parent, chọn một root rồi BFS (hoặc DFS bằng stack) để lấy `parent` và `depth`; DFS recursive trên chain `2·10⁵` node làm tràn stack.

### Một query: DFS recursive {#single-query}

**Dấu hiệu.** Chỉ một (hoặc vài) query LCA trên binary tree cho bằng các node có `left`, `right`, không có array parent.

**Khác template.** Không cần bảng. Hàm recursive trả về `p` hoặc `q` nếu gặp trong subtree, `null` nếu không; node đầu tiên nhận kết quả khác `null` từ **cả hai** child là LCA:

```java
TreeNode lowestCommonAncestor(TreeNode root, TreeNode p, TreeNode q) {
    if (root == null || root == p || root == q) return root;
    TreeNode l = lowestCommonAncestor(root.left, p, q);
    TreeNode r = lowestCommonAncestor(root.right, p, q);
    if (l != null && r != null) return root;          // p and q on different sides
    return l != null ? l : r;                         // pass the found one up
}
```

**Ví dụ.** Tree level order `[3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]`: `LCA(5, 1) = 3` (hai bên của root), `LCA(5, 4) = 5` (4 nằm trong subtree của 5), `LCA(7, 8) = 3`. O(n) mỗi query, không chuẩn bị gì. Dạng này được dạy kỹ ở mục tree DFS bottom-up.

### Euler tour: subtree thành range {#euler-tour}

**Dấu hiệu.** Hỏi "`u` có phải ancestor của `v` không" thật nhiều lần; hay query và update trên **cả một subtree** (tổng giá trị trong subtree, đổi giá trị một node).

**Khác template.** Một lần DFS ghi thời điểm vào `tin[v]` và thời điểm ra `tout[v]` (một bộ đếm tăng ở cả hai lúc). `u` là ancestor của `v` khi và chỉ khi `tin[u] ≤ tin[v]` và `tout[v] ≤ tout[u]`: trong DFS, `v` được thăm và rời đi trong lúc `u` còn mở. Nếu chỉ đánh số lúc vào (`in[v]`), subtree của `v` chiếm đúng các vị trí liên tiếp `in[v] .. in[v] + size[v] - 1`: query trên subtree thành range query (Fenwick tree, segment tree).

**Ví dụ.** Tree ví dụ, child 2 được thăm trước child 3: node 1 có `(tin, tout) = (1, 20)`, node 2 là `(2, 11)`, node 9 là `(15, 16)`. Vì `1 ≤ 15` và `16 ≤ 20`, node 1 là ancestor của 9; node 2 thì không vì `16 > 11`. Đánh số lúc vào: `in[3] = 7`, `size[3] = 4`, nên subtree của 3 là các vị trí 7..10, đúng là các node 3, 5, 7, 9. Euler tour cùng sparse table còn cho LCA O(1) mỗi query, nhưng không trả lời được `anc(v, k)`.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                      | Kết luận                                       |
| ---------------------------------------------------------------------- | ---------------------------------------------- |
| Một query LCA trên binary tree có `left`, `right`                      | DFS recursive O(n)                             |
| BST, hỏi LCA                                                           | So giá trị với `p`, `q` để đi trái / phải      |
| Array parent, nhiều query "ancestor / cấp trên thứ k"                  | Binary lifting, chỉ `kth`                      |
| Mỗi node một successor, "sau `k` bước", `k` tới `10⁹`                  | Binary lifting trên functional graph           |
| Nhiều query LCA, distance hai node                                     | Binary lifting + `depth`                       |
| Đại lượng dọc path `u - v` (đếm theo loại, tổng weight), nhiều query   | Prefix từ root + LCA: `f(u) + f(v) - 2·f(lca)` |
| Query hay update trên cả subtree, kiểm tra ancestor                    | Euler tour, rồi Fenwick / segment tree         |

**DFS recursive, binary lifting hay Euler tour?**

| Câu hỏi            | DFS recursive                 | Binary lifting                   | Euler tour                            |
| ------------------ | ----------------------------- | -------------------------------- | ------------------------------------- |
| Số query           | Một vài                       | Nhiều (tới `10⁵`)                | Nhiều                                 |
| Trả lời được       | LCA                           | LCA, `anc(v, k)`, distance       | Ancestor test, subtree query          |
| Chi phí            | O(n) mỗi query                | O(n log n) chuẩn bị, O(log n)    | O(n) chuẩn bị, O(1) hoặc O(log n)     |
| Vì sao cái kia sai | Nhiều query thì O(n·q) TLE    | Không biến subtree thành range   | Không nhảy được `k` bước              |

## Lỗi thường gặp {#pitfalls}

- **`LOG` quá nhỏ.** Triệu chứng: trả sai với node sâu mà không báo lỗi. Nguyên nhân: depth hay `k` cần bit thứ `LOG` trở lên, các bit đó bị bỏ qua. Sửa: `2^LOG > n` cho tree (`n ≤ 5·10⁴` cần `LOG ≥ 16`), `2^LOG > k` cho functional graph (Kth Ancestor of a Tree Node, Planets Queries I).
- **Không chặn `-1`.** Triệu chứng: `ArrayIndexOutOfBoundsException: -1`. Nguyên nhân: dựng bảng `up[j-1][up[j-1][v]]` khi `up[j-1][v] = -1`, hoặc nhảy tiếp sau khi đã vượt root. Sửa: kiểm tra `mid == -1` khi dựng, và trả `-1` ngay khi `k > depth[v]` (Kth Ancestor of a Tree Node).
- **Quên đưa về cùng depth.** Triệu chứng: LCA sai khi hai node lệch depth. Nguyên nhân: vòng nhảy đôi chỉ đúng khi `u`, `v` cùng depth. Sửa: `u = kth(u, depth[u] - depth[v])` trước vòng lặp (Company Queries II).
- **Vòng LCA sai chiều hay sai điều kiện.** Triệu chứng: kết quả là ancestor quá cao. Nguyên nhân: duyệt `j` từ nhỏ lên lớn, nhảy khi hai ancestor bằng nhau, hoặc trả `u` thay vì `up[0][u]`. Sửa: `j` từ lớn xuống nhỏ, chỉ nhảy khi khác nhau, trả `up[0][u]`.
- **DFS recursive tính depth trên chain dài.** Triệu chứng: `StackOverflowError` với `n = 2·10⁵`. Nguyên nhân: recursion sâu bằng height. Sửa: BFS, DFS bằng stack, hoặc đọc depth từ bảng như template (Distance Queries).
- **Node đánh số từ 1.** Triệu chứng: lệch một, hoặc index `n` vượt array. Nguyên nhân: input CSES đánh số `1..n`. Sửa: trừ 1 khi đọc, hoặc cấp array cỡ `n + 1` (Company Queries I).
- **Bản recursive khi node có thể không có trong tree.** Triệu chứng: trả về `p` dù `q` không tồn tại. Nguyên nhân: hàm dừng ngay khi gặp `p`, không kiểm tra `q`. Sửa: đếm số node đã tìm thấy (Lowest Common Ancestor of a Binary Tree II).

## Tự kiểm tra {#self-check}

```quiz
q: Tree `10⁵` node cho bằng array parent, `10⁵` query "ancestor thứ k của v". Chọn gì?
- Đi theo `parent` `k` lần mỗi query
- Binary lifting: bảng `up[j][v]`, mỗi query một bước nhảy cho mỗi bit 1 của `k` *
- DFS recursive từ root cho mỗi query
- Euler tour
why: Đi từng bước tốn tới `10⁵` bước mỗi query, tổng `10¹⁰`. Binary lifting dựng O(n log n) một lần rồi trả lời O(log n). Euler tour không nhảy được `k` bước.
q: Vì sao `up[j][v] = up[j-1][up[j-1][v]]`?
- Vì bảng được dựng từ leaf lên root
- Vì nhảy `2^j` bước bằng hai lần nhảy `2^(j-1)` bước, và các bước đi lên ghép được *
- Vì `up[j-1]` luôn lớn hơn `up[j]`
- Vì parent có số hiệu nhỏ hơn child
why: `anc(anc(v, a), b) = anc(v, a + b)`, với `a = b = 2^(j-1)`. Hàng `j` chỉ đọc hàng `j - 1`, nên không cần parent có số nhỏ hơn.
q: Trong vòng tìm LCA (`u`, `v` đã cùng depth), vì sao gặp `up[j][u] == up[j][v]` thì **không** nhảy?
- Vì khi đó `u == v`
- Vì nhảy tới đó có thể đúng LCA hoặc vượt quá LCA, không phân biệt được *
- Vì bảng ở hàng đó toàn `-1`
- Vì đã tìm thấy LCA, nên vòng lặp dừng
why: Mọi node từ LCA trở lên đều là ancestor chung. Thuật toán chỉ nhảy khi hai ancestor còn khác nhau, nên luôn đứng dưới LCA và cuối cùng dừng ngay dưới nó.
q: Cuối hàm `lca`, vì sao trả `up[0][u]` chứ không phải `u`?
- Vì `u` có thể là `-1`
- Vì vòng lặp dừng khi `u`, `v` là hai node khác nhau ngay dưới LCA *
- Vì `up[0]` là hàng duy nhất chắc chắn đúng
- Vì `u` luôn là root
why: Invariant giữ `u ≠ v`, và vòng lặp đi tới khoảng cách `t - 1` dưới LCA. Parent chung của hai node đó là LCA.
q: Distance giữa `u` và `v` trên tree tính thế nào khi đã có LCA?
- `depth[u] + depth[v]`
- `depth[u] + depth[v] - 2 * depth[lca]` *
- `depth[u] - depth[v]`
- `|depth[u] - depth[lca]|`
why: Path đi từ `u` lên LCA (`depth[u] - depth[lca]` edge) rồi xuống `v` (`depth[v] - depth[lca]` edge).
q: Đề cần tổng giá trị của **cả subtree** của một node, xen với đổi giá trị từng node. Dạng nào?
- Binary lifting
- DFS recursive mỗi query
- Euler tour: subtree thành một range liên tiếp, rồi Fenwick tree *
- Sparse table trên parent
why: Đánh số lúc vào DFS, subtree của `v` là `in[v] .. in[v] + size[v] - 1`. Đổi một node là point update, hỏi subtree là range sum.
```

# Thực hành {#practice}

## Bài mẫu: Kth Ancestor of a Tree Node {#worked-example}

**Đề.** Tree `n` node `0..n-1`, root 0, cho bằng array `parent` (`parent[0] = -1`). Viết class `TreeAncestor(n, parent)` với method `getKthAncestor(node, k)` trả về ancestor thứ `k` của `node`, hoặc `-1` nếu không có. `1 ≤ k ≤ n ≤ 5·10⁴`, tới `5·10⁴` lần gọi.

**Phân tích.** Tree cố định, rất nhiều query "đi lên `k` bước": dạng **Ancestor thứ k**. Đi từng bước tốn tới `5·10⁴` bước mỗi query, tổng `2.5·10⁹` trên một chain: quá chậm. Binary lifting với `2^LOG > n`: `2^16 = 65536 > 5·10⁴`, nên `LOG = 16`.

**Dry run** với `n = 7`, `parent = [-1, 0, 0, 1, 1, 2, 2]` (root 0, hai child 1 và 2, mỗi node đó có hai child):

```text
v:       0   1   2   3   4   5   6
depth:   0   1   1   2   2   2   2
up[0]:   -   0   0   1   1   2   2
up[1]:   -   -   -   0   0   0   0
up[2]:   -   -   -   -   -   -   -      (từ hàng 2 trở đi toàn -1)

query      k so với depth   bit bật   bước nhảy           kết quả
(3, 1)     1 ≤ 2            bit 0     up[0][3] = 1        1
(5, 2)     2 ≤ 2            bit 1     up[1][5] = 0        0
(6, 3)     3 > 2            -         không nhảy          -1
```

**Code.**

```java
class TreeAncestor {
    private static final int LOG = 16;                // 2^16 > 5 * 10^4 >= n
    private final int[][] up = new int[LOG][];
    private final int[] depth;

    public TreeAncestor(int n, int[] parent) {
        up[0] = parent.clone();
        for (int j = 1; j < LOG; j++) {
            up[j] = new int[n];
            for (int v = 0; v < n; v++) {
                int mid = up[j - 1][v];
                up[j][v] = mid == -1 ? -1 : up[j - 1][mid];
            }
        }
        depth = new int[n];
        for (int v = 0; v < n; v++)
            for (int j = LOG - 1, u = v; j >= 0; j--)
                if (up[j][u] != -1) { u = up[j][u]; depth[v] += 1 << j; }
    }

    public int getKthAncestor(int node, int k) {
        if (k > depth[node]) return -1;               // above the root
        for (int j = 0; j < LOG; j++)
            if ((k >> j & 1) == 1) node = up[j][node];
        return node;
    }
}
```

**Độ phức tạp.** Constructor O(n log n) time và space (`16 × 5·10⁴ = 8·10⁵` ô); mỗi `getKthAncestor` O(log n), nhiều nhất 16 bước nhảy.

**Edge case.**

- `k = depth[node]`: trả về root 0.
- `node = 0` (root), `k ≥ 1`: `k > depth[0] = 0`, trả `-1` ngay.
- Chain `0 → 1 → ... → n-1`: depth tới `n - 1 < 2^16`, bảng vẫn đủ hàng.
- Số hiệu parent có thể lớn hơn child: bảng dựng theo hàng nên không phụ thuộc thứ tự đánh số.

## Luyện template {#template-drill}

```parsons
title: Binary lifting: k-th ancestor and LCA
---
for (int j = 1; j < LOG; j++) {
    up[j] = new int[n];
    for (int v = 0; v < n; v++) {
        int mid = up[j - 1][v];
        up[j][v] = mid == -1 ? -1 : up[j - 1][mid];   // @key
    }
}
int lca(int u, int v) {
    if (depth[u] < depth[v]) { int t = u; u = v; v = t; }
    u = kth(u, depth[u] - depth[v]);                  // @key
    if (u == v) return u;
    for (int j = LOG - 1; j >= 0; j--)
        if (up[j][u] != up[j][v]) { u = up[j][u]; v = up[j][v]; }   // @key
    return up[0][u];                                  // @key
}
```

## Tài liệu tham khảo {#references}

- [cp-algorithms: Lowest Common Ancestor - Binary Lifting](https://cp-algorithms.com/graph/lca_binary_lifting.html): bảng `up`, ancestor test bằng `tin` / `tout`, O(n log n) chuẩn bị và O(log n) mỗi query.
- [cp-algorithms: Lowest Common Ancestor - O(sqrt(N)) and O(log N) with O(N) preprocessing](https://cp-algorithms.com/graph/lca.html): LCA qua Euler tour và range minimum query.
- [USACO Guide: Binary Jumping](https://usaco.guide/plat/binary-jump): binary lifting trên tree và trên functional graph, kèm bài CSES.
- [USACO Guide: Euler Tour Technique](https://usaco.guide/gold/tree-euler): subtree thành range liên tiếp.
- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 21 "Data Structures for Disjoint Sets", bài toán 21-3 "Tarjan's off-line least-common-ancestors algorithm": cách trả lời LCA khi biết trước mọi query, dùng disjoint set.
- Michael A. Bender, Martín Farach-Colton, "The LCA Problem Revisited", LATIN 2000: quy LCA về range minimum query trên Euler tour.
