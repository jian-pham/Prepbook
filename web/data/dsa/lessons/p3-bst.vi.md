# Lý thuyết {#theory}

## Bài toán {#problem}

**Binary Search Tree (BST)** là binary tree mà mỗi node mang một key, và với **mọi** node `v`:

```text
mọi key trong T(v.left)  <  v.val  <  mọi key trong T(v.right)
```

`T(v)` là subtree gốc `v`. Luật áp dụng cho **cả subtree**, không chỉ hai child trực tiếp. Bài này giả sử key không trùng nhau, như đa số đề LeetCode.

Ký hiệu: `n` là số node, `h` là height (số edge trên path dài nhất từ root xuống leaf). Luôn có `⌊log₂ n⌋ ≤ h ≤ n - 1`.

Các thao tác cần hỗ trợ: **search** `x` (trả về node chứa `x` hoặc `null`), **insert** `x`, **delete** `x`, và các truy vấn theo thứ tự: nhỏ nhất, phần tử nhỏ thứ `k`, kiểm tra một binary tree có phải BST, ancestor chung của hai key.

**Ví dụ.** Tree `[8, 3, 10, 1, 6, null, 14, null, null, 4, 7, 13]`:

```text
            8
        /       \
      3           10
    /   \            \
   1     6            14
        / \          /
       4   7       13
```

Search 7 trả về node 7; search 5 trả về `null`. In-order: `1 3 4 6 7 8 10 13 14`, tăng dần.

## Ý tưởng {#idea}

**Brute force.** Coi BST như binary tree thường và duyệt cả tree: O(n) mỗi lần search. Tree 10⁶ node với 10⁵ lần search là 10¹¹ bước.

**Phần thừa:** khi đứng ở node `v` và biết `x < v.val`, cả `T(v.right)` đều lớn hơn `v.val`, nên không node nào trong đó bằng `x`. Duyệt nó là thừa.

**Quan sát then chốt.** Một lần so sánh với `v.val` loại hẳn `v` cùng một trong hai subtree, giống Binary Search loại nửa array. Thật vậy, in-order của BST là sorted array, và mỗi node đóng vai "phần tử giữa" của đoạn array ứng với subtree của nó. Search vì vậy đi **một path** từ root xuống: tối đa `h + 1` lần so sánh. Tree cân bằng có `h ≈ log₂ n`: 10⁶ node chỉ cần khoảng 20 lần so sánh.

```viz
scene: bst-search
input: 8 3 10 1 6 null 14 null null 4 7 13
x: 7
predict: true
```

## Thuật toán {#algorithm}

**Search `x`:**

1. `node = root`.
2. Trong khi `node != null` và `node.val != x`: nếu `x < node.val` thì `node = node.left`, ngược lại `node = node.right`.
3. Trả về `node` (`null` nghĩa là không có `x`).

**Insert `x`:** đi đúng path của search; tới chỗ `null` thì đặt node mới ở đó. Viết recursive trả về root mới của subtree để gán lại link.

**Kiểm tra BST:** mỗi node phải nằm trong một khoảng mở `(low, high)` do các ancestor đặt ra; sang trái thì `high` thành giá trị của parent, sang phải thì `low` thành giá trị của parent.

```java
TreeNode searchBST(TreeNode node, int x) {
    while (node != null && node.val != x)
        node = x < node.val ? node.left : node.right;     // drop the other subtree
    return node;                                          // null: not in the tree
}

TreeNode insert(TreeNode node, int x) {                   // returns the new subtree root
    if (node == null) return new TreeNode(x);             // the empty spot
    if (x < node.val) node.left = insert(node.left, x);
    else node.right = insert(node.right, x);              // keep the returned link
    return node;
}

// call: valid(root, Long.MIN_VALUE, Long.MAX_VALUE)
boolean valid(TreeNode node, long low, long high) {       // open range (low, high)
    if (node == null) return true;
    if (node.val <= low || node.val >= high) return false;
    return valid(node.left, low, node.val)                // left: high = val
        && valid(node.right, node.val, high);             // right: low = val
}
```

## Tính đúng đắn {#correctness}

**Search: bất biến.** Ở đầu mỗi vòng lặp: nếu `x` có trong tree thì `x` nằm trong `T(node)`.

- **Khởi tạo.** `node = root`, `T(root)` là cả tree.
- **Duy trì.** Giả sử `x` có trong `T(node)` và `x < node.val`. Mọi key trong `T(node.right)` lớn hơn `node.val > x`, và `node.val ≠ x`, nên `x` nằm trong `T(node.left)`. Trường hợp `x > node.val` đối xứng.
- **Kết thúc.** Mỗi vòng `node` xuống sâu thêm một mức, nên dừng sau tối đa `h + 1` vòng. Dừng vì `node.val == x`: tìm thấy. Dừng vì `node == null`: `T(null)` rỗng, theo bất biến `x` không có trong tree.

**Insert giữ luật BST.** Node mới được đặt ở cuối path của search. Với mỗi ancestor `a` trên path, path rẽ trái tại `a` khi và chỉ khi `x < a.val`, nên `x` nằm đúng phía của mọi ancestor; các node khác không đổi vị trí.

**Kiểm tra bằng khoảng.** Một binary tree là BST khi và chỉ khi mỗi node `v` thoả `low(v) < v.val < high(v)`, với `low(v)` là giá trị lớn nhất của các ancestor mà path rẽ **phải** tại đó, `high(v)` là giá trị nhỏ nhất của các ancestor mà path rẽ **trái** tại đó. Chiều thuận: `v` nằm trong right subtree của các ancestor loại thứ nhất và left subtree của loại thứ hai, nên luật BST cho đúng hai bất đẳng thức đó. Chiều ngược: nếu mọi node đều nằm trong khoảng của nó thì mọi node trong `T(a.left)` có `high ≤ a.val`, nên nhỏ hơn `a.val`; tương tự cho `T(a.right)`. Hàm `valid` truyền đúng `low`, `high` này xuống (top-down) nên trả `true` khi và chỉ khi tree là BST.

**In-order tăng dần**, quy nạp theo số node: `in(T) = in(L) + [root] + in(R)`, `in(L)` và `in(R)` tăng dần theo giả thiết quy nạp, mọi key của `L` nhỏ hơn root và mọi key của `R` lớn hơn root, nên ghép lại vẫn tăng dần.

## Độ phức tạp {#complexity}

- **Search, insert, delete: O(h)** time, vì mỗi thao tác đi một path từ root. Space O(1) cho search iterative, O(h) cho bản recursive.
- **Kiểm tra BST, in-order: O(n)** time, O(h) space.
- **h phụ thuộc thứ tự insert.** Insert lần lượt 1, 2, 3, 4, 5 vào tree rỗng thì mỗi số thành right child của số trước: tree là một chain `[1, null, 2, null, 3, null, 4, null, 5]`, `h = 4 = n - 1`, mọi thao tác O(n). Insert theo thứ tự ngẫu nhiên thì height kỳ vọng là O(log n) (CLRS mục 12.4). Muốn chắc chắn O(log n) thì dùng self-balancing tree: `TreeMap` / `TreeSet` của Java là red-black tree.

| Cấu trúc | Search | Insert / delete | Liệt kê tăng dần |
| --- | --- | --- | --- |
| Unsorted array | O(n) | O(1) thêm cuối / O(n) | O(n log n) (sort) |
| Sorted array | O(log n) | O(n) (dời phần tử) | O(n) |
| BST thường | O(h), tệ nhất O(n) | O(h) | O(n) |
| `TreeMap` (red-black tree) | O(log n) | O(log n) | O(n) |

## Các dạng {#variants}

### Search, insert, delete {#search-insert}

**Dấu hiệu:** input là BST, đề tìm, thêm hay xoá theo giá trị.

**Khác template gốc:** search và insert là template. Delete xét ba trường hợp khi tới node cần xoá:

```java
if (node.left == null) return node.right;      // 0 or 1 child: lift the child
if (node.right == null) return node.left;
TreeNode succ = node.right;                    // 2 children: the successor
while (succ.left != null) succ = succ.left;    // smallest key of the right subtree
node.val = succ.val;
node.right = deleteNode(node.right, succ.val);
```

Successor (key nhỏ nhất của right subtree) lớn hơn mọi key bên trái và nhỏ hơn mọi key còn lại bên phải, nên đặt nó vào chỗ node bị xoá vẫn giữ luật BST. Xoá 3 khỏi tree ví dụ: successor là 4, node 3 nhận giá trị 4, rồi xoá node 4 cũ; in-order thành `1 4 6 7 8 10 13 14`.

### Kiểm tra BST {#validate}

**Dấu hiệu:** "is this a valid BST", hoặc phải biết subtree nào là BST.

**Khác template gốc:** truyền khoảng `(low, high)` xuống như template `valid`. So node với hai child trực tiếp là **chưa đủ**: tree `[5, 4, 6, null, null, 3, 7]` qua được cách đó, nhưng 3 nằm trong right subtree của 5.

```text
    5
  /   \
 4     6
      / \
     3   7

node  khoảng      kiểm tra
5     (-∞, +∞)    ok
4     (-∞, 5)     ok
6     (5, +∞)     ok
3     (5, 6)      3 ≤ 5: không phải BST
```

Maximum Sum BST in Binary Tree làm bottom-up: mỗi subtree trả về (là BST?, key nhỏ nhất, key lớn nhất, tổng); node là BST khi hai bên là BST và `max(trái) < node.val < min(phải)`. Tree trên cho 16 (subtree `[6, 3, 7]`).

### In-order cho thứ tự tăng dần {#inorder-sorted}

**Dấu hiệu:** phần tử nhỏ thứ k, liệt kê tăng dần, chênh lệch nhỏ nhất giữa hai key, hai node bị đổi chỗ.

**Khác template gốc:** duyệt in-order (iterative, xem pattern duyệt binary tree) và xử lý ngay lúc ghi node, giữ node vừa ghi trước đó (`prev`).

```java
cur = stack.pop();
if (--k == 0) return cur.val;                  // k-th visit = k-th smallest
cur = cur.right;
```

Tree ví dụ, k = 3: dừng ở 4 mà không duyệt hết tree. Minimum Absolute Difference in BST chỉ cần so các cặp **kề nhau** trong in-order: đáp án 1. Recover Binary Search Tree: hai node bị đổi chỗ tạo ra một hoặc hai chỗ giảm trong in-order. Đổi 6 với 10: `1 3 4 10 7 8 6 13 14` có hai chỗ giảm (10, 7) và (8, 6), node sai là phần tử đầu của chỗ giảm đầu (10) và phần tử sau của chỗ giảm cuối (6). Đổi 7 với 8 (hai key kề nhau): chỉ một chỗ giảm (8, 7).

### Điểm tách nhánh: LCA và khoảng giá trị {#split-point}

**Dấu hiệu:** ancestor chung của hai key trong BST; tổng hay danh sách các key trong `[low, high]`; cắt bỏ các key ngoài khoảng.

**Khác template gốc:** so **hai** giá trị với node thay vì một. Cả hai nhỏ hơn: sang trái; cả hai lớn hơn: sang phải; còn lại thì node là điểm tách.

```java
if (p < node.val && q < node.val) node = node.left;
else if (p > node.val && q > node.val) node = node.right;
else return node;                              // p and q split here
```

```text
LCA(4, 7):
ở 8:   4 và 7 đều < 8    → sang trái
ở 3:   4 và 7 đều > 3    → sang phải
ở 6:   4 < 6 < 7         → tách nhánh: LCA = 6
```

Range Sum of BST với `[4, 10]`: node có key `< low` thì chỉ đi sang phải (bên trái còn nhỏ hơn), key `> high` thì chỉ đi sang trái. Tree ví dụ cho 4 + 6 + 7 + 8 + 10 = 35, bỏ qua node 1. Trim a Binary Search Tree dùng đúng phép rẽ đó, nhưng trả về subtree đã cắt: `[4, 10]` cho `[8, 6, 10, 4, 7]`.

### Dựng BST cân bằng {#build}

**Dấu hiệu:** dựng BST từ sorted array hay từ pre-order; biến một BST lệch thành cân bằng.

**Khác template gốc:** divide and conquer theo khoảng index, phần tử giữa làm root để hai bên lệch nhau tối đa 1 node:

```java
TreeNode build(int[] a, int lo, int hi) {
    if (lo > hi) return null;
    int mid = (lo + hi) >>> 1;
    TreeNode root = new TreeNode(a[mid]);
    root.left = build(a, lo, mid - 1);
    root.right = build(a, mid + 1, hi);
    return root;
}
```

`[-10, -3, 0, 5, 9]` cho `[0, -10, 5, null, -3, null, 9]`. Balance a Binary Search Tree: in-order ra sorted array rồi dựng lại; chain 1..5 thành `[3, 1, 4, null, 2, null, 5]`, height từ 4 xuống 2. Construct BST from Preorder Traversal: đọc pre-order lần lượt, mỗi lời gọi nhận một cận trên `bound`; key lớn hơn `bound` thuộc về ancestor nào đó nên trả `null`: `[8, 5, 1, 7, 10, 12]` cho `[8, 5, 10, 1, 7, null, 12]`, O(n).

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| input là BST, tìm / thêm / xoá theo giá trị | đi một path, O(h) |
| "valid BST" | truyền khoảng `(low, high)`, bound kiểu `long` |
| nhỏ thứ k, tăng dần, chênh lệch nhỏ nhất, hai node đổi chỗ | in-order |
| ancestor chung trong BST, key trong `[low, high]` | điểm tách nhánh |
| sorted array → BST, cân bằng lại | lấy phần tử giữa làm root |
| cần thêm / xoá / tìm floor, ceiling liên tục, chắc chắn O(log n) | dùng `TreeMap` / `TreeSet`, không tự cài BST |

| | BST | Binary tree thường (Tree DFS) | Binary Search trên sorted array |
| --- | --- | --- | --- |
| Mỗi bước | so sánh, bỏ một subtree | phải đi cả hai child | so sánh, bỏ nửa array |
| Search | O(h) | O(n) | O(log n) |
| Insert / delete | O(h) | không có thứ tự để đặt | O(n) |
| Dùng nhầm | áp dụng lên tree không có thứ tự: bỏ sót node | bỏ qua thứ tự của BST: chậm O(n) | array thay đổi liên tục: mỗi lần insert O(n) |

## Lỗi thường gặp {#pitfalls}

- **Nhận tree sai là BST** → chỉ so node với hai child trực tiếp → truyền khoảng `(low, high)` từ ancestor xuống (Validate Binary Search Tree, Trees: Is This a Binary Search Tree?).
- **Sai khi node có giá trị `Integer.MAX_VALUE`** → bound kiểu `int` với `Integer.MAX_VALUE` làm "vô cực" → bound kiểu `long`, hoặc dùng `Integer` có thể `null` (Validate Binary Search Tree).
- **Tree `[2, 2, 2]` được nhận là BST** → điều kiện loại viết không chặt, `node.val < low || node.val > high` → BST của đề không có key trùng, nên loại cả khi bằng: `node.val <= low || node.val >= high` (Validate Binary Search Tree).
- **Insert không có tác dụng** → gọi `insert(node.left, x)` mà không gán lại `node.left = ...` → luôn gán kết quả trả về (Insert into a Binary Search Tree, Binary Search Tree : Insertion).
- **Delete làm mất cả subtree** → xoá node có hai child bằng cách trả về một child → chép successor lên rồi xoá successor ở right subtree (Delete Node in a BST).
- **LCA của BST viết như binary tree thường** → đúng nhưng O(n) và bỏ phí thứ tự → so hai giá trị để chọn nhánh, O(h) (Lowest Common Ancestor of a Binary Search Tree).

## Tự kiểm tra {#self-check}

```quiz
q: Đang search 7 ở node 8. Vì sao bỏ cả right subtree của 8 mà chắc chắn không sót?
- Vì right subtree của 8 nhỏ hơn
- Vì mọi key trong right subtree của 8 đều lớn hơn 8, nên lớn hơn 7 *
- Vì 7 là leaf
why: Luật BST áp dụng cho cả subtree: mọi key bên phải 8 lớn hơn 8 > 7. Đó là bước "duy trì" của bất biến "nếu có, x nằm trong T(node)".
q: Tree `[5, 4, 6, null, null, 3, 7]`. Khoảng hợp lệ của node 3 là gì?
- `(-∞, 6)`
- `(5, 6)` *
- `(4, 6)`
why: 3 nằm trong right subtree của 5 (nên phải > 5) và là left child của 6 (nên phải < 6). 3 không thuộc `(5, 6)` nên tree không phải BST.
q: Insert lần lượt 1, 2, 3, ..., n vào BST rỗng. Search tốn bao nhiêu, tệ nhất?
- O(log n)
- O(n) *
- O(1)
why: Mỗi số thành right child của số trước, tree là một chain có `h = n - 1`. Search O(h) nên O(n). Cần O(log n) chắc chắn thì dùng tree tự cân bằng như `TreeMap`.
q: Tìm phần tử nhỏ thứ k trong BST. Cách nào đúng và không phải duyệt hết tree?
- BFS theo level, dừng ở level k
- Duyệt in-order, dừng ở node thứ k được ghi *
- Đi trái k lần từ root
why: In-order của BST là thứ tự tăng dần, nên node ghi thứ k là phần tử nhỏ thứ k. Đi trái k lần chỉ đúng khi tree là một chain lệch trái.
q: LCA(13, 14) trên tree ví dụ (8, 3, 10, 1, 6, 14, 4, 7, 13) là gì?
- 10
- 14 *
- 8
why: Ở 8: cả hai > 8, sang phải. Ở 10: cả hai > 10, sang phải. Ở 14: 13 < 14 và 14 = 14, không còn cùng một phía nên 14 là điểm tách; một node là ancestor của chính nó.
```

# Thực hành {#practice}

## Bài mẫu: Search in a Binary Search Tree {#worked-example}

**Đề (tóm tắt).** Cho `root` của một BST và số `val`. Trả về subtree có root là node mang giá trị `val`, hoặc `null` nếu không có. Số node từ 1 tới 5000.

**Phân tích.** Input là BST, tìm theo giá trị: dạng **Search, insert, delete**. Trả về chính node tìm được (subtree của nó đi kèm). Dùng bản iterative: O(1) space.

**Dry run** trên tree ví dụ, tìm 7 rồi tìm 5:

```text
tìm 7
ở 8:   7 < 8   → sang trái; bỏ T(10) = {10, 14, 13}
ở 3:   7 > 3   → sang phải; bỏ T(1) = {1}
ở 6:   7 > 6   → sang phải; bỏ T(4) = {4}
ở 7:   bằng    → trả về node 7

tìm 5
ở 8:   5 < 8   → sang trái
ở 3:   5 > 3   → sang phải
ở 6:   5 < 6   → sang trái
ở 4:   5 > 4   → sang phải
null           → trả về null
```

Tìm 7 tốn 4 lần so sánh trên 9 node. Tìm 5 dừng ở `null` là right child của 4: đó cũng chính là chỗ Insert into a Binary Search Tree đặt 5, và in-order sau khi insert là `1 3 4 5 6 7 8 10 13 14`.

**Code.**

```java
class Solution {
    public TreeNode searchBST(TreeNode root, int val) {
        TreeNode node = root;
        while (node != null && node.val != val)
            node = val < node.val ? node.left : node.right;
        return node;
    }
}
```

**Độ phức tạp.** O(h) time: tree ví dụ có `h = 3`, tối đa 4 lần so sánh. O(1) space.

**Edge case.**

- `val` nhỏ hơn mọi key: đi trái tới hết, trả `null`.
- Tree là chain (insert theo thứ tự tăng): O(n), vẫn đúng.
- `val` ở root: trả về root ngay, không vào vòng lặp.

## Luyện template {#template-drill}

```parsons
title: Validate a BST with ranges
---
boolean isValidBST(TreeNode root) {
    return valid(root, Long.MIN_VALUE, Long.MAX_VALUE);
}
boolean valid(TreeNode node, long low, long high) {
    if (node == null) return true;
    if (node.val <= low || node.val >= high) return false;   // @key
    return valid(node.left, low, node.val)                   // @key
        && valid(node.right, node.val, high);                // @key
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chương 12 "Binary Search Trees": mục 12.1 "What is a binary search tree?" (in-order), 12.2 "Querying a binary search tree" (TREE-SEARCH, minimum, successor), 12.3 "Insertion and deletion" (TREE-INSERT, TREE-DELETE), 12.4 "Randomly built binary search trees" (height kỳ vọng O(lg n)). Chương 13 "Red-Black Trees" cho tree tự cân bằng.
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 3.2 "Binary Search Trees": search, insert, các hàm theo thứ tự (floor, ceiling, rank, select), Hibbard deletion bằng successor, range search; mục 3.3 "Balanced Search Trees". Trang sách: [algs4.cs.princeton.edu/32bst](https://algs4.cs.princeton.edu/32bst/).
- [VisuAlgo: Binary Search Tree](https://visualgo.net/en/bst): xem từng bước search, insert, delete.
- [LeetCode tag: Binary Search Tree](https://leetcode.com/problem-list/binary-search-tree/): danh sách bài luyện thêm.
