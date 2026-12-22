# Lý thuyết {#theory}

## Bài toán {#problem}

**Ký hiệu dùng suốt bài.**

- `T` là một tree có `n` node (binary tree, hoặc `n` node nối bởi `n - 1` edge), đã chọn một **root**. Mỗi node `v` có các child `c_1, ..., c_d` và một parent (trừ root).
- `T_v` là subtree gốc `v`: `v` cùng mọi node bên dưới nó.
- Mỗi node có một **state** lấy từ một tập nhỏ `S` (được chọn / không được chọn, đã được phủ / chưa, có camera / không). `dp[v][s]` = đáp án tốt nhất cho riêng `T_v` khi `v` ở state `s`.

Tree DP tính `dp[v][·]` từ `dp[c][·]` của các child, theo **post-order** (child trước, parent sau). Đáp án lấy ở root.

**Bài toán đại diện: House Robber III** (maximum-weight independent set trên tree).

- Input: binary tree, `1 ≤ n ≤ 10⁴`, giá trị mỗi node là số nguyên không âm.
- Output: tổng lớn nhất của một tập node sao cho không có hai node nào **nối trực tiếp** (parent và child) cùng được chọn.

Ví dụ: root 3 có child trái 5 (5 có child trái 2) và child phải 1. Chọn 5 và 1 được 6; chọn 3 và 2 chỉ được 5. Đáp án 6.

```text
      3
     / \
    5   1
   /
  2
```

## Ý tưởng {#idea}

**Brute force.** Thử mọi tập node (`2^n` tập), bỏ các tập có parent và child cùng được chọn, mỗi tập kiểm tra O(n). Tree 50 node đã có `2^50 ≈ 10¹⁵` tập.

**Phần bị lặp và thừa.** Quyết định trong subtree trái và trong subtree phải của root **không ràng buộc nhau**: không có edge nào nối thẳng hai subtree, mọi ràng buộc giữa chúng đi qua root. Brute force vẫn ghép mọi cách chọn bên trái với mọi cách chọn bên phải.

**Quan sát then chốt.** Khi đã biết root có được chọn hay không, hai subtree tối ưu **riêng rẽ**. Root chỉ cần biết hai số về mỗi child `c`: tốt nhất của `T_c` khi chọn `c`, và tốt nhất khi không chọn `c`. Vậy mỗi node trả về cho parent đúng hai số `{take, skip}`:

```text
take(v) = val(v) + Σ skip(c)                 chọn v: mọi child phải bị bỏ
skip(v) = Σ max(take(c), skip(c))            bỏ v: mỗi child tự chọn state tốt hơn
```

Một node `null` trả về `{0, 0}`. Với tree ở trên, đi post-order:

```text
node   take              skip                         trả về
2      2 + 0 + 0 = 2     0 + 0 = 0                    {2, 0}
5      5 + 0 + 0 = 5     max(2, 0) + 0 = 2            {5, 2}
1      1 + 0 + 0 = 1     0 + 0 = 0                    {1, 0}
3      3 + 2 + 0 = 5     max(5, 2) + max(1, 0) = 6    {5, 6}
```

Đáp án `max(5, 6) = 6`. Node 5 phải trả về cả `skip = 2`: nếu chỉ trả về số tốt nhất (5), root 3 muốn được chọn sẽ không biết subtree của 5 còn lại bao nhiêu khi bỏ 5.

```viz
scene: tree-bottom-up
input: 3 5 1 2
predict: true
```

## Thuật toán {#algorithm}

1. Xác định state của một node: hỏi "**parent cần biết gì về child để quyết định?**". Mỗi điều đó là một state.
2. Viết công thức `dp[v][s]` từ `dp[c][·]` của các child; viết giá trị cho node `null` (hay leaf).
3. DFS post-order: gọi đệ quy cho mọi child trước, rồi ghép.
4. Ở root, lấy giá trị tốt nhất trên các state hợp lệ.

```java
int rob(TreeNode root) {
    int[] r = dfs(root);
    return Math.max(r[0], r[1]);
}

// {best if node is TAKEN, best if node is SKIPPED} for the subtree of node
int[] dfs(TreeNode node) {
    if (node == null) return new int[]{0, 0};
    int[] l = dfs(node.left);                   // children first: post-order
    int[] r = dfs(node.right);
    int take = node.val + l[1] + r[1];          // taken: both children must be skipped
    int skip = Math.max(l[0], l[1])             // skipped: each child picks its better state
             + Math.max(r[0], r[1]);
    return new int[]{take, skip};
}
```

## Tính đúng đắn {#correctness}

**Trạng thái.** `take(v)` = tổng lớn nhất của một tập hợp lệ trong `T_v` **có chứa** `v`; `skip(v)` = tổng lớn nhất của một tập hợp lệ trong `T_v` **không chứa** `v`.

**Base case.** Node `null`: `T_v` rỗng, cả hai bằng 0. (Gán `take(null) = 0` vô hại: parent chỉ đọc `skip(null)` khi được chọn, và `max(take, skip)` khi bị bỏ.)

**Công thức truy hồi.** Như mục Ý tưởng; với tree tổng quát, tổng chạy trên mọi child.

**Optimal substructure.** Xét một tập tối ưu `X` trong `T_v` có chứa `v`. Ràng buộc "không chọn cả parent lẫn child" chỉ nối các node qua edge; mọi edge của `T_v` hoặc nằm trong một `T_c`, hoặc là edge `(v, c)`. Vì `v ∈ X`, mỗi child `c ∉ X`, nên `X ∩ T_c` là một tập hợp lệ trong `T_c` không chứa `c`. Nếu nó chưa tối ưu, thay nó bằng tập tốt hơn trong `T_c` (vẫn không chứa `c`) sẽ được tập tốt hơn `X`, vì các phần trong các `T_c` khác không đổi và không có edge nối chúng: mâu thuẫn. Vậy `take(v) = val(v) + Σ skip(c)`. Lập luận cho `skip(v)` giống hệt, chỉ khác là mỗi `c` được ở state nào cũng được, nên lấy `max`. Hai state phủ mọi tập trong `T_v` (có hoặc không chứa `v`), nên đáp án `max(take(root), skip(root))` không bỏ sót tập nào.

**Thứ tự tính.** `dp[v]` chỉ đọc `dp` của child; post-order tính mọi child trước parent. Mỗi node được tính đúng một lần và trả kết quả lên, không ai gọi lại nó.

**Kết thúc.** Quy nạp theo chiều cao của subtree: leaf đúng (hai child `null`), node cao hơn đúng nếu các child đúng; tới root là xong.

## Độ phức tạp {#complexity}

- **Time.** Mỗi node được thăm một lần; ghép mỗi child tốn O(|S|²) (mỗi state của `v` xét mọi state của `c`). Tổng O(n · |S|²); với `|S| = 2` là O(n).
- **Space.** O(h) cho recursion stack, `h` là chiều cao tree. Tree lệch (một đường thẳng) có `h = n`: với `n = 10⁵` trong Java sẽ `StackOverflowError`; khi đó duyệt bằng BFS, rồi xử lý node theo thứ tự BFS **ngược** (mọi child đứng sau parent trong BFS).
- **Rerooting** (đáp án cho mọi node làm root): hai lần DFS, O(n), thay cho `n` lần DFS O(n²).

| Cách | Time | Space | n = 50 |
| --- | --- | --- | --- |
| Brute force: mọi tập node | O(2^n · n) | O(n) | khoảng 10¹⁵ tập |
| Tree DP | O(n × số state²) | O(h) | 50 node × 2 state |
| `n` lần DFS cho mọi root | O(n²) | O(n) | |
| Rerooting | O(n) | O(n) | |

## Các dạng {#variants}

### Chọn hoặc bỏ node (2 state) {#select-skip}

- **Dấu hiệu:** chọn một tập node (hay edge) có ràng buộc giữa parent và child: không chọn hai node kề nhau, mỗi node thuộc tối đa một edge được chọn; hỏi lớn nhất, hay số cách.
- **Khác template:** template gốc. Hai biến thể hay gặp:
  - Ghép cặp (Tree Matching): state là `v` còn tự do / `v` đã ghép với một child. Ghép `v` với child `c` thì `c` phải còn tự do trong `T_c`, các child khác lấy `max`.
  - Đếm số cách (Independent Set, AtCoder DP Contest P): đổi `(max, +)` thành `(+, ×)`, lấy modulo:

```java
long white = 1, black = 1;                       // v not chosen / v chosen
for (int c : children(v)) {
    long[] w = count(c);                         // {white(c), black(c)}
    white = white * ((w[0] + w[1]) % MOD) % MOD; // any state for c
    black = black * w[0] % MOD;                  // c must not be chosen
}
```

- **Ví dụ** (đếm): path 4 node có `8` tập không chứa hai node kề nhau (kể cả tập rỗng).

### Nhiều state hơn: phủ node {#multi-state}

- **Dấu hiệu:** mỗi node phải được "phủ" bởi một node gần nó (camera phủ chính nó, parent và các child); hay mỗi node phải có ít nhất một hàng xóm cùng màu.
- **Khác template:** hai state không đủ, vì parent cần biết child **đã được phủ chưa** và **có camera không**. Binary Tree Cameras dùng 3 state: 0 chưa được phủ, 1 đã được phủ mà không có camera, 2 có camera. Bài lấy min và có lời giải greedy từ leaf lên: chỉ đặt camera khi một child chưa được phủ.

```java
// 0 = not covered, 1 = covered without a camera, 2 = has a camera
int cover(TreeNode node) {
    if (node == null) return 1;                      // nothing to cover, and it needs no camera
    int l = cover(node.left), r = cover(node.right);
    if (l == 0 || r == 0) { cameras++; return 2; }   // a child is uncovered: put a camera here
    if (l == 2 || r == 2) return 1;                  // a child's camera covers this node
    return 0;                                        // leave it to the parent
}
// answer: (cover(root) == 0 ? 1 : 0) + cameras      an uncovered root needs its own camera
```

- **Ví dụ:** `a` có child `b`, `b` có hai leaf `c`, `d`. `c` và `d` trả về 0; `b` có child chưa phủ nên đặt camera, trả về 2; `a` có child có camera, trả về 1. Root đã được phủ: đáp án 1 camera. Node `null` phải là state 1: coi là 0 thì mọi leaf bị ép đặt camera; coi là 2 thì leaf được coi là đã phủ bởi một camera không tồn tại.
- Kingdom Division (HackerRank) cũng nhiều state, nhưng đếm số cách tô hai màu sao cho node nào cũng có hàng xóm cùng màu: state là (màu của `v`, `v` đã có hàng xóm cùng màu bên dưới chưa).

### Rerooting: đáp án cho mọi root {#rerooting}

- **Dấu hiệu:** hỏi một giá trị **cho từng node làm root**: tổng distance tới mọi node khác, distance xa nhất, số edge phải đổi chiều.
- **Khác template:** hai lần DFS. Lần 1 (post-order) tính `size[v]` và đáp án cho root 0. Lần 2 (pre-order) dời root từ parent `v` xuống child `c`: `size[c]` node trong `T_c` gần thêm 1, `n - size[c]` node còn lại xa thêm 1.

```java
void down(int v, int parent) {
    size[v] = 1;
    for (int c : adj.get(v)) if (c != parent) {
        down(c, v);
        size[v] += size[c];
        ans[0] += size[c];                           // edge (v, c) is on the root path of all size[c] nodes below it
    }
}
void up(int v, int parent) {
    for (int c : adj.get(v)) if (c != parent) {
        ans[c] = ans[v] - size[c] + (n - size[c]);   // size[c] nodes get closer, the rest farther
        up(c, v);
    }
}
```

- **Ví dụ:** `n = 5`, edge `0-1`, `1-2`, `1-3`, `3-4`.

```text
0
|
1
| \
2   3
    |
    4

size = [5, 4, 1, 2, 1], ans[0] = 1 + 2 + 2 + 3 = 8
ans[1] = ans[0] - size[1] + (5 - size[1]) = 8 - 4 + 1 = 5
ans[3] = ans[1] - size[3] + (5 - size[3]) = 5 - 2 + 3 = 6
ans[2] = 5 - 1 + 4 = 8,  ans[4] = 6 - 1 + 4 = 9
```

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Input là tree, hỏi lớn nhất / nhỏ nhất / số cách trên một tập node | Tree DP |
| Ràng buộc giữa parent và child: không chọn hai node kề nhau, mỗi node thuộc tối đa một cặp | Chọn hoặc bỏ node |
| Node nào cũng phải được phủ hay có hàng xóm thoả điều kiện | Nhiều state |
| Một giá trị cho **mọi** node làm root | Rerooting, hai lần DFS |
| `n` tới 10⁵ | O(n × số state²), chú ý recursion sâu |

| Pattern | Mỗi node trả về | Dùng khi | Vì sao pattern kia sai |
| --- | --- | --- | --- |
| Tree DP | một số cho **mỗi state** của node | parent cần biết child đang ở state nào | — |
| Tree DFS bottom-up (`p3-trees`) | **một** số (height, diameter qua node) | đáp án của parent chỉ cần một số của child | Một số không đủ để áp ràng buộc parent-child: node 5 ở ví dụ trên cần cả `take` và `skip` |
| 1D DP (`p4-neet-dp`, House Robber) | `dp[i]` trên một dãy | input là array | Array là tree hình đường thẳng; tree tổng quát có nhiều child nên không có "phần tử trước" duy nhất |
| Bitmask / backtracking trên graph | — | graph tổng quát có cycle | Independent set trên graph tổng quát là NP-hard; tree không có cycle nên các subtree độc lập và DP chạy O(n) |

## Lỗi thường gặp {#pitfalls}

- **Trả về một số.** Triệu chứng: đáp án sai, hoặc viết recursion "lấy node + các cháu" rồi bị time limit exceeded. Nguyên nhân: parent không biết đáp án của child khi child bị bỏ; gọi lại các cháu làm mỗi node bị tính nhiều lần. Cách sửa: trả về `{take, skip}`, mỗi node tính một lần (House Robber III).
- **Node `null` sai state.** Triệu chứng: Binary Tree Cameras đếm dư (mọi leaf có camera) hoặc thiếu camera. Nguyên nhân: coi `null` là "chưa phủ" hay "có camera". Cách sửa: `null` là "đã phủ, không có camera" (Binary Tree Cameras).
- **Quên xét root.** Triệu chứng: thiếu một camera khi root chưa được phủ (tree chỉ có một node ra 0). Nguyên nhân: root không có parent để phủ hộ. Cách sửa: sau DFS, root ở state 0 thì cộng 1 (Binary Tree Cameras).
- **DFS lại từ mọi node.** Triệu chứng: time limit exceeded với `n = 3·10⁴`. Nguyên nhân: `n` lần DFS là O(n²). Cách sửa: rerooting, `ans[c] = ans[v] - size[c] + (n - size[c])` (Sum of Distances in Tree).
- **Recursion quá sâu.** Triệu chứng: `StackOverflowError` khi tree là một đường thẳng dài 10⁵. Nguyên nhân: Java stack mặc định không chứa nổi 10⁵ frame. Cách sửa: thứ tự BFS ngược, hoặc chạy trong `Thread` có stack lớn (Tree Matching, Tree Distances I).
- **Quên modulo khi đếm.** Triệu chứng: số âm hay sai. Nguyên nhân: tích số cách tràn `long`. Cách sửa: lấy `% MOD` sau mỗi phép nhân (Independent Set, Kingdom Division).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao mỗi node của House Robber III phải trả về hai số `{take, skip}`?
- Để chạy nhanh hơn
- Vì parent muốn được chọn thì cần biết subtree của child được bao nhiêu khi **bỏ** child *
- Vì Java không trả về được một số
- Vì tree là binary tree
why: Ràng buộc nối parent với child; parent quyết định đúng chỉ khi biết đáp án của child ứng với từng state của child. Một số "tốt nhất" làm mất thông tin đó.
q: Vì sao đáp án của các subtree con được tính riêng rồi cộng lại mà không sót?
- Vì các subtree có cùng kích thước
- Vì khi đã cố định state của `v`, không có edge nào nối hai subtree con, nên chúng không ràng buộc nhau *
- Vì DFS duyệt từ trái sang phải
- Vì giá trị node không âm
why: Mọi edge của `T_v` nằm trong một subtree con hoặc là edge `(v, c)`; cố định `v` thì mỗi subtree chỉ còn ràng buộc với chính nó.
q: Binary Tree Cameras: node `null` nên trả về state nào?
- 0: chưa được phủ
- 1: đã được phủ, không có camera *
- 2: có camera
- Không quan trọng
why: Coi là 0 thì leaf nào cũng bị ép đặt camera; coi là 2 thì leaf được tính là đã phủ bởi một camera không tồn tại. `null` không cần phủ và không phủ ai.
q: Đề hỏi tổng distance từ **mỗi** node tới mọi node khác, `n = 3·10⁴`. Cách nào đủ nhanh?
- BFS từ mọi node, O(n²)
- Rerooting: một DFS tính `size` và đáp án của root, một DFS dời root, O(n) *
- Floyd-Warshall
- Tree DP một lần, lấy đáp án ở root
why: Dời root từ `v` sang child `c` làm `size[c]` node gần thêm 1 và `n - size[c]` node xa thêm 1, nên `ans[c]` tính được trong O(1) từ `ans[v]`.
q: Tree DP có `|S|` state mỗi node. Độ phức tạp là?
- O(n)
- O(n · |S|²) time, O(h) space cho recursion *
- O(n²)
- O(2^n)
why: Mỗi node được tính một lần; ghép một child xét mọi cặp (state của `v`, state của `c`). Recursion sâu bằng chiều cao tree.
```

# Thực hành {#practice}

## Bài mẫu: House Robber III {#worked-example}

**Đề (LeetCode 337, diễn đạt lại).** Các ngôi nhà xếp thành một binary tree, giá trị node là số tiền trong nhà, `1 ≤ n ≤ 10⁴`. Không được lấy hai nhà nối trực tiếp (parent và child). Trả về số tiền lớn nhất lấy được.

**Phân tích đề.**

- Input là tree, chọn một tập node, ràng buộc giữa parent và child: Tree DP, dạng chọn hoặc bỏ node.
- Parent cần biết hai điều về child: tốt nhất khi lấy child, tốt nhất khi bỏ child. Hai state.
- `n ≤ 10⁴`: O(n) là đủ; chiều cao tối đa 10⁴ vẫn vừa recursion của Java trong thực tế, nhưng cần nhớ giới hạn này.

```text
          2
        /   \
       1     9
      / \     \
    10   3     4
```

**Greedy theo level không đúng.** Lấy xen kẽ theo level: level 0 và 2 được 2 + 10 + 3 + 4 = 19, level 1 được 1 + 9 = 10. Đáp án đúng là 22 (lấy 10, 3 và 9): hai node ở level 2 và một node ở level 1.

**Dry run** post-order, mỗi node trả về `{take, skip}`:

```text
bước  node  take (lấy node)      skip (bỏ node)                  trả về
1     10    10 + 0 + 0 = 10      0 + 0 = 0                       {10, 0}
2     3     3 + 0 + 0 = 3        0 + 0 = 0                       {3, 0}
3     1     1 + 0 + 0 = 1        max(10, 0) + max(3, 0) = 13     {1, 13}
4     4     4 + 0 + 0 = 4        0 + 0 = 0                       {4, 0}
5     9     9 + 0 + 0 = 9        0 + max(4, 0) = 4               {9, 4}
6     2     2 + 13 + 4 = 19      max(1, 13) + max(9, 4) = 22     {19, 22}
```

Root trả về `{19, 22}`, đáp án `max(19, 22) = 22`. Đọc ngược lựa chọn: root 2 bị bỏ (22 > 19); bên trái lấy `skip` của node 1 (13 > 1), tức bỏ 1 và lấy 10, 3; bên phải lấy `take` của node 9 (9 > 4).

**Code.**

```java
class Solution {
    public int rob(TreeNode root) {
        int[] r = dfs(root);
        return Math.max(r[0], r[1]);
    }

    // {best if node is TAKEN, best if node is SKIPPED} for the subtree of node
    private int[] dfs(TreeNode node) {
        if (node == null) return new int[]{0, 0};
        int[] l = dfs(node.left);
        int[] r = dfs(node.right);
        int take = node.val + l[1] + r[1];
        int skip = Math.max(l[0], l[1]) + Math.max(r[0], r[1]);
        return new int[]{take, skip};
    }
}
```

**Độ phức tạp.** O(n) time (mỗi node một lần, O(1) việc), O(h) space cho recursion.

**Edge case.**

- Một node: trả về giá trị của nó.
- Mọi giá trị bằng 0: trả về 0.
- Tree là một đường thẳng (mỗi node một child): bài trở thành House Robber trên array; ví dụ đường 2 - 1 - 1 - 2 cho 4 (lấy hai đầu).
- Node có giá trị lớn ở level sâu: không có quy tắc theo level nào đúng, chỉ DP đúng.

## Luyện template {#template-drill}

```parsons
title: Tree DP with take / skip states
---
int[] dfs(TreeNode node) {
    if (node == null) return new int[]{0, 0};                    // @key
    int[] l = dfs(node.left);
    int[] r = dfs(node.right);
    int take = node.val + l[1] + r[1];                           // @key
    int skip = Math.max(l[0], l[1]) + Math.max(r[0], r[1]);      // @key
    return new int[]{take, skip};
}
```

## Tài liệu tham khảo {#references}

- T. H. Cormen, C. E. Leiserson, R. L. Rivest, C. Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 15 "Dynamic Programming", Problem 15-6 "Planning a company party": maximum-weight independent set trên một tree, đúng bài toán đại diện.
- A. Laaksonen, [Competitive Programmer's Handbook](https://cses.fi/book/book.pdf), chương "Tree algorithms", mục "All longest paths": tính đáp án cho mọi node bằng hai lần DFS.
- [USACO Guide: DP on Trees](https://usaco.guide/gold/dp-trees): các bài Tree DP chọn / bỏ node, có Tree Matching.
- [USACO Guide: DP on Trees - Solving For All Roots](https://usaco.guide/gold/all-roots): rerooting, có Tree Distances I.
