# Lý thuyết {#theory}

## Bài toán {#problem}

Rất nhiều bài trên binary tree có dạng: **tính một đại lượng trên tree** (height, có balanced không, path dài nhất, path có tổng cho trước, ancestor chung...). Tree DFS giải chúng bằng một hàm recursive duy nhất đi qua mọi node theo chiều sâu.

Ký hiệu dùng suốt bài:

- `n`: số node; `h`: height của tree (số edge trên path dài nhất từ root xuống leaf).
- `T(v)`: subtree gốc `v`, gồm `v` và mọi node bên dưới nó.
- **Path**: dãy node trong đó hai node liên tiếp là parent và child; độ dài path đo bằng số edge. Path không nhất thiết đi qua root, nhưng **không** được rẽ đôi: mỗi node trên path có nhiều nhất hai neighbor trên path.

Thông tin chảy theo một trong hai chiều:

```text
bottom-up:  f(null) = base,   f(v) = combine(v.val, f(v.left), f(v.right))     đi qua giá trị trả về
top-down:   g(root) = init,   g(child) = update(g(parent), child.val)          đi qua tham số
```

Bottom-up: kết quả của một node chỉ phụ thuộc kết quả của hai subtree. Top-down: trạng thái ở một node chỉ phụ thuộc path từ root tới nó.

**Ví dụ.** Tree `[3, 9, 20, null, null, 15, 7]`: bottom-up với `f(null) = 0`, `f(v) = 1 + max(f(left), f(right))` cho maximum depth = 3 (path 3 → 20 → 15). Top-down với `g(v) = tổng từ root tới v`: các leaf có `g = 12, 38, 30`, nên "có path root–leaf tổng 30 không?" trả lời có (3 → 20 → 7).

## Ý tưởng {#idea}

Lấy bài **Diameter of Binary Tree**: độ dài (số edge) của path dài nhất giữa hai node bất kỳ.

**Brute force.** Tại mỗi node `v`, gọi riêng hàm `height` cho hai subtree, cộng lại để được path dài nhất đi qua `v`, rồi đệ quy xuống hai child. Mỗi lần gọi `height(T(v))` đi lại cả `T(v)`, nên một node bị đếm lại một lần cho **mỗi** ancestor của nó. Tree skewed `n` node tốn `n(n - 1)/2` lần gọi: n = 2000 đã là 1 999 000 lần, n = 10⁵ là khoảng 5·10⁹: quá chậm.

**Phần lặp lại** là height của cùng một subtree được tính nhiều lần. Height của `v` chỉ cần height của hai child, nên tính **một lần** theo post-order (child trước, parent sau) và trả lên qua giá trị trả về.

**Quan sát then chốt.** Mọi path có đúng một node **cao nhất** (gần root nhất), gọi là đỉnh của path: path đi lên tới đỉnh rồi bẻ xuống phía bên kia. Vậy path dài nhất = max, trên mọi node `v`, của "path dài nhất có đỉnh là `v`", mà path đó chính là nhánh dài nhất xuống bên trái nối với nhánh dài nhất xuống bên phải. Một lần duyệt bottom-up cho cả hai thứ: giá trị trả về (một nhánh, cho parent nối tiếp) và một biến `best` ngoài hàm (path bẻ cong tại node, là ứng viên đáp án).

```viz
scene: tree-bottom-up
input: 1 2 null 4 5 6 null null 7
predict: true
```

Top-down dùng cùng nguyên lý theo chiều ngược lại: thay vì lưu cả path từ root, chỉ truyền xuống đúng phần tóm tắt cần dùng (tổng còn thiếu, max trên path). Mỗi child nhận bản sao của tham số, nên quay lên không phải hoàn tác gì.

## Thuật toán {#algorithm}

**Bottom-up:**

1. Nếu node là `null`: trả về giá trị cho tree rỗng (`base`).
2. Gọi đệ quy cho left child và right child, nhận hai kết quả.
3. (Nếu đáp án không phải chính giá trị trả về) cập nhật `best` từ node và hai kết quả.
4. Trả về cho parent giá trị tính từ node và hai kết quả.

**Top-down:**

1. Nếu node là `null`: dừng.
2. Cập nhật trạng thái bằng giá trị của node.
3. Nếu node là leaf (hoặc mọi node, tuỳ đề): kiểm tra trạng thái.
4. Gọi đệ quy cho hai child với trạng thái mới.

```java
// Bottom-up: return what the parent needs, keep the answer in a field
int best = 0;                                  // longest path seen so far (edges)

int diameterOfBinaryTree(TreeNode root) {
    height(root);
    return best;
}

int height(TreeNode node) {                    // nodes on the longest downward path
    if (node == null) return 0;                // base: empty tree
    int left = height(node.left);              // what the left child reports
    int right = height(node.right);
    best = Math.max(best, left + right);       // path bent at node: left + right edges
    return 1 + Math.max(left, right);          // the parent extends ONE side only
}

// Top-down: pass down what the ancestors know
boolean hasPathSum(TreeNode node, int remain) {
    if (node == null) return false;
    remain -= node.val;                        // still missing below this node
    if (node.left == null && node.right == null)
        return remain == 0;                    // decide at a leaf, not at null
    return hasPathSum(node.left, remain)
        || hasPathSum(node.right, remain);
}
```

## Tính đúng đắn {#correctness}

Với recursion trên tree, chứng minh bằng **quy nạp theo height** của subtree (hoặc theo số node): giả sử hàm đúng trên hai subtree, chứng minh nó đúng trên tree.

**Bottom-up (diameter).** Mệnh đề P(v): sau khi `height(v)` trả về, (a) giá trị trả về là số node trên path đi xuống dài nhất bắt đầu từ `v`; (b) `best` lớn hơn hoặc bằng độ dài mọi path nằm trong `T(v)`; (c) `best` luôn là độ dài của một path có thật.

- **Cơ sở.** `v = null`: trả về 0, `T(v)` không có path nào, `best` không đổi.
- **Bước quy nạp.** Hai subtree có height nhỏ hơn nên P đúng với `v.left` và `v.right`. (a) Path đi xuống dài nhất từ `v` là `v` nối với path đi xuống dài nhất của child tốt hơn: `1 + max(left, right)`. (b) Một path trong `T(v)` hoặc nằm gọn trong một subtree (đã được tính theo giả thiết quy nạp), hoặc chứa `v`; khi đó `v` là đỉnh của nó, path gồm một nhánh xuống trái dài tối đa `left` edge và một nhánh xuống phải dài tối đa `right` edge, nên dài tối đa `left + right`, và giá trị này được đưa vào `best`. (c) `left + right` đạt được bằng chính hai nhánh dài nhất.
- **Kết thúc.** Mỗi lời gọi chỉ gọi trên subtree nhỏ hơn hẳn, nên dừng. Áp dụng P(root): `best` là diameter.

**Top-down (path sum).** Bất biến: khi `hasPathSum(v, remain)` được gọi, `remain = target - (tổng các node trên path từ root tới parent của v)`.

- **Khởi tạo.** Root được gọi với `target`, path tới parent rỗng.
- **Duy trì.** Node trừ `v.val` rồi truyền xuống cả hai child: bất biến đúng cho child.
- **Kết thúc.** Tại leaf `v`, sau khi trừ, `remain == 0` khi và chỉ khi tổng path root–`v` bằng `target`. Hàm gọi xuống mọi node, nên mọi path root–leaf được xét; `||` chỉ dừng sớm khi đã tìm thấy.

## Độ phức tạp {#complexity}

- **Time O(n).** Mỗi node được gọi đúng một lần, làm O(1) việc ngoài hai lời gọi con (null child cũng là một lời gọi O(1), có `n + 1` null như vậy).
- **Space O(h)** cho call stack: tại mỗi thời điểm, các frame đang mở là các node trên một path từ root. Tree cân bằng O(log n), tree skewed O(n).

| Cách | Time | Space | Ghi chú |
| --- | --- | --- | --- |
| Gọi `height` riêng tại mỗi node | O(n·h), tệ nhất O(n²) | O(h) | height của một subtree bị tính lại ở mọi ancestor |
| Bottom-up một lần | O(n) | O(h) | mỗi node trả kết quả đúng một lần |
| Top-down, lưu cả path rồi tính lại tổng ở mỗi leaf | O(n·h) | O(h) | phần tóm tắt của path bị tính lại |
| Top-down, truyền phần tóm tắt | O(n) | O(h) | mỗi node cập nhật O(1) |

Recursion sâu `n` frame trên tree skewed 10⁵ node có thể `StackOverflowError`; khi đó viết lại bằng stack (xem pattern duyệt binary tree) hoặc chạy trong thread có stack lớn hơn.

## Các dạng {#variants}

### Bottom-up: trả kết quả lên parent {#bottom-up}

**Dấu hiệu:** đáp án ở một node tính được từ đáp án của hai subtree: height, số node, balanced, invert, path dài nhất hay tổng lớn nhất.

**Khác template gốc:** chỉ đổi `base`, cách gộp, và có cần `best` hay không.

- Maximum Depth: `return 1 + Math.max(left, right);`, không cần `best`. Tree `[3, 9, 20, null, null, 15, 7]` cho 3.
- Balanced Binary Tree: trả về height, hoặc `-1` nghĩa là "không balanced"; gặp `-1` thì trả `-1` ngay. `[1, 2, 2, 3, 3, null, null, 4, 4]` không balanced: ở root, left subtree có height 3 còn right subtree có height 1 (đếm theo số node), lệch 2.
- Binary Tree Maximum Path Sum: như diameter nhưng cộng giá trị và bỏ nhánh âm:

```java
int left = Math.max(0, gain(node.left));       // a negative arm is dropped
int right = Math.max(0, gain(node.right));
best = Math.max(best, node.val + left + right);
return node.val + Math.max(left, right);
```

`best` khởi tạo `Integer.MIN_VALUE` vì tree có thể toàn số âm: `[-3]` cho -3; `[-10, 9, 20, null, null, 15, 7]` cho 42 (15 → 20 → 7).

### Top-down: truyền trạng thái xuống {#top-down}

**Dấu hiệu:** điều kiện ở một node phụ thuộc **path từ root** xuống nó: tổng từ root tới leaf, max trên path, depth, chuỗi bit đã đi (Huffman Decoding), swap theo depth (Swap Nodes).

**Khác template gốc:** thêm tham số, cập nhật trước khi gọi xuống. Count Good Nodes (node là "good" nếu không có node nào trên path từ root lớn hơn nó):

```java
int good(TreeNode node, int maxSoFar) {
    if (node == null) return 0;
    int self = node.val >= maxSoFar ? 1 : 0;
    int m = Math.max(maxSoFar, node.val);
    return self + good(node.left, m) + good(node.right, m);
}
```

`[3, 1, 4, 3, null, 1, 5]` có 4 good node: 3 (root), 4, 5 và 3 ở nhánh trái. Bài thường kết hợp hai chiều: tham số đi xuống, số đếm đi lên.

### Hai tree song song {#two-trees}

**Dấu hiệu:** so sánh hai tree, hoặc hai nửa của một tree: giống nhau, đối xứng, một tree là subtree của tree kia.

**Khác template gốc:** hàm nhận **hai** node, base case xét cả hai null hoặc đúng một null.

```java
boolean isMirror(TreeNode a, TreeNode b) {
    if (a == null || b == null) return a == b; // both null, or exactly one null
    return a.val == b.val
        && isMirror(a.left, b.right)           // outer pair
        && isMirror(a.right, b.left);          // inner pair
}
```

Same Tree ghép (trái, trái) và (phải, phải); Symmetric Tree gọi `isMirror(root.left, root.right)`: `[1, 2, 2, 3, 4, 4, 3]` đối xứng, `[1, 2, 2, null, 3, null, 3]` thì không. Subtree of Another Tree thử Same Tree tại mọi node của tree lớn: O(m·n) với m, n là số node của hai tree.

### Lowest Common Ancestor {#lca}

**Dấu hiệu:** ancestor chung sâu nhất của hai node; khoảng cách hay đường đi giữa hai node trong tree.

**Khác template gốc:** giá trị trả về mang nghĩa "node đại diện tìm thấy trong subtree này": `p`, `q`, LCA của chúng, hoặc `null`.

```java
TreeNode lca(TreeNode node, TreeNode p, TreeNode q) {
    if (node == null || node == p || node == q) return node;
    TreeNode left = lca(node.left, p, q);
    TreeNode right = lca(node.right, p, q);
    if (left != null && right != null) return node; // p and q on different sides
    return left != null ? left : right;             // both on one side, or neither
}
```

Trên tree của bài mẫu (bên dưới), LCA(6, 7) = 2, LCA(6, 4) = 4 (một node là ancestor của chính nó). LCA of Deepest Leaves trả về cặp (depth, node): hai bên sâu bằng nhau thì node hiện tại là đáp án, không thì lấy bên sâu hơn. Step-By-Step Directions: tìm LCA, rồi đường đi = đi lên từ start tới LCA, đi xuống từ LCA tới đích. Nhiều query LCA trên cùng một tree thì cần binary lifting (pattern riêng ở giai đoạn 5).

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| giá trị của node tính từ giá trị của hai subtree | bottom-up |
| đáp án là một path có thể bẻ cong qua một node | bottom-up, trả một nhánh, giữ `best` ngoài hàm |
| điều kiện phụ thuộc path từ root (tổng, max, depth) | top-down |
| "root-to-leaf" | top-down, kết luận ở leaf |
| hai tree, hoặc hai nửa đối xứng | hàm nhận hai node |
| ancestor chung, đường đi giữa hai node | LCA |
| "level", "từng hàng", node gần root nhất | không phải bài này: Tree BFS |

| | Bottom-up | Top-down | Tree BFS |
| --- | --- | --- | --- |
| Thông tin | đi lên qua giá trị trả về | đi xuống qua tham số | theo level qua queue |
| Thứ tự tính | post-order: child trước | pre-order: parent trước | level trước level sau |
| Hợp với | height, balanced, diameter, path sum lớn nhất | tổng root–leaf, max trên path | đáp án gom theo level |
| Dùng nhầm | tham số không biết gì về subtree bên dưới | phải gọi lại cả subtree ở mỗi node: O(n²) | path và subtree bị cắt theo level |

So với BST: binary tree thường không có thứ tự giá trị, nên phải đi **cả hai** child; BST cho phép bỏ hẳn một nhánh sau mỗi lần so sánh.

## Lỗi thường gặp {#pitfalls}

- **Path bị rẽ đôi** → trả cho parent `node.val + left + right` → path qua node chỉ ghi vào `best`; parent chỉ nhận một nhánh `node.val + Math.max(left, right)` (Binary Tree Maximum Path Sum).
- **Sai khi tree toàn số âm** → `best = 0`, hoặc không bỏ nhánh âm → `best = Integer.MIN_VALUE` và `Math.max(0, gain(child))` (Binary Tree Maximum Path Sum).
- **Diameter chỉ đúng khi path đi qua root** → chỉ tính `height(root.left) + height(root.right)` → cập nhật `best` ở **mọi** node (Diameter of Binary Tree).
- **TLE trên tree lớn** → gọi `height()` riêng ở mỗi node → một lần duyệt, trả `-1` khi đã thấy không balanced (Balanced Binary Tree).
- **Path Sum trả `true` sai** → kết luận ở `null` thay vì ở leaf: tree `[1, 2]` với target 1 có right child `null` của root, nhưng root không phải leaf → kiểm tra `node.left == null && node.right == null` (Path Sum).
- **Kết quả bị đổi khi quay lên** → dùng một biến chung cho trạng thái top-down rồi quên hoàn tác → truyền giá trị qua tham số (kiểu nguyên thuỷ được chép), hoặc hoàn tác ngay sau lời gọi (Count Good Nodes in Binary Tree).

## Tự kiểm tra {#self-check}

```quiz
q: Trong hàm diameter, vì sao parent nhận `1 + max(left, right)` mà không nhận `left + right`?
- Vì `left + right` luôn nhỏ hơn
- Vì parent nối thêm vào thì path không được rẽ đôi: nó chỉ đi tiếp được một nhánh *
- Vì giá trị trả về đếm số edge
why: Path bẻ cong tại node đã được ghi vào `best`. Parent chỉ có thể kéo dài path xuống **một** phía; nhận cả hai nhánh thì path có node với ba neighbor.
q: Vì sao gọi `height()` riêng ở mỗi node tốn O(n²) trên tree skewed?
- Vì recursion trên tree skewed sâu
- Vì height của một subtree bị tính lại ở mọi ancestor của nó *
- Vì phải sort các height
why: Node ở depth d bị đi qua trong lời gọi `height` của d ancestor. Tree skewed: tổng `0 + 1 + ... + (n - 1) = n(n - 1)/2`.
q: Đề hỏi: có path từ root tới leaf mà mọi giá trị trên path đều chẵn không? Chọn chiều nào?
- Bottom-up: trả về số node chẵn
- Top-down: truyền xuống "path tới đây toàn chẵn", kết luận ở leaf *
- Tree BFS theo level
why: Điều kiện phụ thuộc path từ root, đúng dấu hiệu của top-down. Kết luận ở leaf vì đề nói "root to leaf".
q: Quy nạp chứng minh hàm diameter đúng được làm theo đại lượng nào?
- Theo giá trị của node
- Theo height (hoặc số node) của subtree *
- Theo số lần gọi `Math.max`
why: Hàm gọi đệ quy trên hai subtree có height nhỏ hơn hẳn; giả sử nó đúng trên chúng rồi chứng minh cho tree, base case là tree rỗng.
q: Tree `[1, 2, 3, 4]` (4 là left child của 2). `lca(root, node4, node3)` trả về gì?
- 2
- 1 *
- 4
why: Gọi xuống trái trả về 4 (gặp p), gọi xuống phải trả về 3 (gặp q). Hai phía đều khác `null` nên root 1 là LCA.
```

# Thực hành {#practice}

## Bài mẫu: Diameter of Binary Tree {#worked-example}

**Đề (tóm tắt).** Cho `root`, trả về độ dài (số edge) của path dài nhất giữa hai node bất kỳ. Path có thể không đi qua root. Số node từ 1 tới 10⁴.

**Phân tích.** Đáp án của tree ghép được từ thông tin của hai subtree (height của chúng): dạng **Bottom-up**. Đáp án là một path có thể bẻ cong, khác với thứ parent cần (một nhánh), nên cần thêm `best`.

Tree mẫu `[1, 2, null, 4, 5, 6, null, null, 7]`:

```text
          1
         /
        2
       / \
      4   5
     /     \
    6       7
```

Path dài nhất là 6 – 4 – 2 – 5 – 7: 4 edge, đỉnh là node 2, không đi qua root 1.

**Dry run.** Node được xử lý theo post-order: hai child xong mới tới parent. `left`, `right` là height (số node) mà hai child báo lên.

```text
node  left  right  qua node  best  trả parent
6     0     0      0         0     1
4     1     0      1         1     2
7     0     0      0         1     1
5     0     1      1         1     2
2     2     2      4         4     3
1     3     0      3         4     4
```

Ở node 2, path bẻ cong dài 4 edge được ghi vào `best`, còn node 1 chỉ nhận 3 (nhánh 2 – 4 – 6). Đáp án `best = 4`.

**Code.**

```java
class Solution {
    private int best = 0;

    public int diameterOfBinaryTree(TreeNode root) {
        height(root);
        return best;
    }

    private int height(TreeNode node) {
        if (node == null) return 0;
        int left = height(node.left);
        int right = height(node.right);
        best = Math.max(best, left + right);
        return 1 + Math.max(left, right);
    }
}
```

**Độ phức tạp.** O(n) time: 7 node, mỗi node một lần gọi. O(h) space: call stack sâu nhất 4 frame (1, 2, 4, 6).

**Edge case.**

- Một node: `left = right = 0`, đáp án 0.
- Tree skewed: đáp án `n - 1`, nằm trọn một phía; `best` được cập nhật ở root.
- Height đếm theo node mà đáp án đếm theo edge: `left + right` là số edge vì mỗi nhánh có `left` node bên dưới node hiện tại, tức `left` edge tính từ nó. Đếm height theo edge thì công thức thành `left + right + 2` với `null` là -1: dễ lệch 1, nên giữ một quy ước.
- `best` là field: chạy nhiều test trên cùng một object thì phải đặt lại `best = 0`.

## Luyện template {#template-drill}

```parsons
title: Bottom-up diameter
---
int best = 0;
int height(TreeNode node) {
    if (node == null) return 0;                // @key
    int left = height(node.left);
    int right = height(node.right);
    best = Math.max(best, left + right);       // @key
    return 1 + Math.max(left, right);          // @key
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chương 10 "Elementary Data Structures", mục 10.4 "Representing rooted trees"; Chương 12 "Binary Search Trees", mục 12.1 "What is a binary search tree?": ví dụ duyệt đệ quy và cách chứng minh thời gian Θ(n) cho một lần duyệt.
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 3.2 "Binary Search Trees": các hàm recursive `size()`, `height()` trên tree, viết theo đúng kiểu bottom-up. Trang sách: [algs4.cs.princeton.edu/32bst](https://algs4.cs.princeton.edu/32bst/).
- cp-algorithms, [Lowest Common Ancestor](https://cp-algorithms.com/graph/lca.html): LCA cho nhiều query bằng Euler tour và range minimum query, bước tiếp theo sau bản recursive một query ở bài này.
- [LeetCode tag: Binary Tree](https://leetcode.com/problem-list/binary-tree/): danh sách bài luyện thêm.
