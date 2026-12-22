# Lý thuyết {#theory}

## Bài toán {#problem}

**Binary tree** được định nghĩa đệ quy: hoặc là tree rỗng (`null`), hoặc là một node gồm giá trị `val`, một **left subtree** và một **right subtree**, cả hai đều là binary tree. Node không có child là **leaf**; node trên cùng là **root**.

Ký hiệu dùng suốt bài:

- `n`: số node của tree.
- **depth** của node `v`: số edge trên path từ root tới `v` (root có depth 0).
- `h`: **height** của tree, bằng depth lớn nhất của một node (tree một node có `h = 0`). Luôn có `log₂(n + 1) - 1 ≤ h ≤ n - 1`: cận dưới đạt khi tree đầy đủ, cận trên khi tree **skewed** (mỗi node chỉ có một child, tree thành một đường thẳng).
- `L`, `R`: left subtree và right subtree của root; `[x]` là dãy chỉ gồm `x`; `+` là nối hai dãy.

**Bài toán duyệt (traversal).** Input: `root` của một binary tree. Output: dãy giá trị của mọi node, mỗi node đúng một lần, theo một trong ba thứ tự depth-first, định nghĩa đệ quy:

```text
pre(∅)  = in(∅) = post(∅) = []
pre(T)  = [root] + pre(L)  + pre(R)          node trước hai subtree
in(T)   = in(L)  + [root]  + in(R)           node giữa hai subtree
post(T) = post(L) + post(R) + [root]         node sau hai subtree
```

Ràng buộc cần tính tới: `n` có thể tới 10⁵ và tree có thể skewed, khi đó `h = n - 1`.

**Ví dụ.** LeetCode ghi tree theo level order, `null` cho chỗ trống: `[1, 2, 3, 4, 5]` là tree

```text
        1
      /   \
     2     3
    / \
   4   5

pre-order:   1 2 4 5 3
in-order:    4 2 5 1 3
post-order:  4 5 2 3 1
```

## Ý tưởng {#idea}

**Cách thẳng theo định nghĩa.** Viết đúng công thức ở trên: mỗi lời gọi tạo list mới cho subtree rồi nối lại, `in(L) + [root] + in(R)`. Kết quả đúng, nhưng phép nối chép lại các phần tử. Với tree skewed sang phải (mọi node chỉ có right child), node thứ `k` tính từ dưới lên chép list `k - 1` phần tử của right subtree, tổng cộng `0 + 1 + ... + (n - 1) = n(n - 1)/2`: n = 1000 đã là 499 500 lần chép, tức O(n²).

**Phần thừa** là việc chép: thứ tự ghi đã được quyết định hoàn toàn bởi lúc ghi node so với hai lời gọi. Chỉ cần **một** list kết quả dùng chung, mỗi node `add` đúng một lần: O(n).

**Quan sát then chốt.** Trong recursion, mỗi node được đi qua **ba lần**: lúc mới tới, lúc left subtree vừa xong, lúc right subtree vừa xong. Ba thứ tự chỉ khác nhau ở chỗ ghi node ở lần thứ mấy (pre: lần 1, in: lần 2, post: lần 3). Vì vậy một template recursive với ba chỗ đặt `res.add` là đủ cho cả ba.

Quan sát thứ hai dẫn tới bản không dùng recursion: ở mỗi thời điểm, call stack chính là path từ root tới node đang xét, và mỗi frame nhớ "mình đang ở lần đi qua thứ mấy". Với in-order, frame còn chờ chính là các node **đã tới nhưng left subtree chưa xong**. Một explicit stack (`ArrayDeque`) giữ đúng các node đó thay được call stack; nó nằm trên heap nên không bị giới hạn độ sâu như call stack của thread.

```viz
scene: tree-dfs-order
input: 1 2 3 4 5
order: 2
predict: true
```

## Thuật toán {#algorithm}

**Recursive** (cả ba thứ tự):

1. Nếu node là `null`: trả về.
2. (pre-order) ghi node.
3. Duyệt left subtree.
4. (in-order) ghi node.
5. Duyệt right subtree.
6. (post-order) ghi node.

**Iterative in-order** với explicit stack:

1. `cur = root`, `stack` rỗng.
2. Trong khi `cur != null` hoặc `stack` còn phần tử:
   1. đi trái hết cỡ: trong khi `cur != null`, push `cur` rồi `cur = cur.left`;
   2. pop một node: left subtree của nó đã xong, ghi nó;
   3. `cur = node.right`: bắt đầu right subtree.

```java
class TreeNode {
    int val;
    TreeNode left, right;
    TreeNode(int val) { this.val = val; }
}

// Recursive: moving res.add changes the order
void inorder(TreeNode node, List<Integer> res) {
    if (node == null) return;
    // pre-order: res.add(node.val) here
    inorder(node.left, res);
    res.add(node.val);                    // in-order: between the two calls
    inorder(node.right, res);
    // post-order: res.add(node.val) here
}

// Iterative in-order: the stack holds nodes whose left subtree is in progress
List<Integer> inorderTraversal(TreeNode root) {
    List<Integer> res = new ArrayList<>();
    Deque<TreeNode> stack = new ArrayDeque<>();
    TreeNode cur = root;                  // root of the subtree not started yet
    while (cur != null || !stack.isEmpty()) {
        while (cur != null) {             // walk left, pushing every node
            stack.push(cur);
            cur = cur.left;
        }
        cur = stack.pop();                // its left subtree is done
        res.add(cur.val);                 // visit
        cur = cur.right;                  // then its right subtree
    }
    return res;
}
```

## Tính đúng đắn {#correctness}

**Bản recursive: quy nạp theo số node.** Mệnh đề: `inorder(T, res)` nối đúng `in(T)` vào cuối `res`. Với `n = 0`, hàm không làm gì và `in(∅) = []`. Giả sử mệnh đề đúng với mọi tree ít hơn `n` node; tree `T` có `n ≥ 1` node thì `L` và `R` đều có ít hơn `n` node, nên ba bước "gọi trái, ghi root, gọi phải" nối `in(L)`, rồi `[root]`, rồi `in(R)`: đúng định nghĩa của `in(T)`. Pre-order và post-order chứng minh giống hệt.

**Bản iterative: bất biến.** Gọi stack từ top xuống bottom là `s₁, s₂, ..., sₖ`. Ở đầu mỗi vòng `while` ngoài:

```text
res + in(cur) + [s₁] + in(s₁.right) + [s₂] + in(s₂.right) + ... + [sₖ] + in(sₖ.right) = in(root)
```

Nói bằng lời: phần đã ghi, nối với phần còn lại của `cur`, nối với mỗi node đang chờ cùng right subtree của nó, đúng bằng in-order của cả tree.

- **Khởi tạo.** `res` rỗng, `cur = root`, stack rỗng: vế trái là `in(root)`.
- **Duy trì.** Push `cur` rồi `cur = cur.left`: vì `in(cur) = in(cur.left) + [cur] + in(cur.right)`, thay `in(cur)` bằng `in(cur.left)` và thêm `[cur] + in(cur.right)` lên đầu phần của stack không đổi vế trái. Pop `s₁` khi `cur = null`: chuyển `[s₁]` sang `res` và đặt `cur = s₁.right`, vế trái vẫn giữ nguyên.
- **Kết thúc.** Mỗi node được gán vào `cur` đúng một lần (nó là root, hoặc là child của đúng một node đã được xét), nên bị push đúng một lần và pop đúng một lần: vòng lặp dừng sau tối đa `2n` thao tác. Lúc dừng `cur = null` và stack rỗng, bất biến thành `res = in(root)`.

Bất biến cũng giải thích vì sao không sót node nào: mọi node chưa ghi đều nằm trong `in(cur)` hoặc trong phần của stack, và vòng lặp chỉ dừng khi cả hai rỗng.

## Độ phức tạp {#complexity}

- **Time O(n).** Mỗi node bị push một lần, pop một lần, `add` một lần. Vòng `while` trong có thể chạy nhiều bước trong một lượt, nhưng tổng số bước của nó qua cả thuật toán đúng bằng số lần push, tức `n` (phân tích amortized).
- **Space O(h)** ngoài list kết quả. Mỗi node trong stack nằm trong left subtree của node ngay dưới nó, nên cả stack nằm trên **một** path từ root xuống: tối đa `h + 1` node. Tree cân bằng: O(log n); tree skewed sang trái: O(n). Tree skewed sang **phải** thì stack chỉ có tối đa 1 node, vì left subtree nào cũng rỗng.

| Cách | Time | Space thêm | Ghi chú |
| --- | --- | --- | --- |
| Theo định nghĩa, tạo list mới rồi nối | O(n²) tệ nhất | O(n) mỗi tầng | chép lại list ở mỗi node |
| Recursive, một list dùng chung | O(n) | O(h) call stack | skewed tree 10⁵ node dễ `StackOverflowError` |
| Iterative với `ArrayDeque` | O(n) | O(h) trên heap | không giới hạn bởi call stack |

## Các dạng {#variants}

### In-order {#inorder}

**Dấu hiệu:** đề nói "inorder"; BST cần thứ tự tăng dần; iterator với `next()` / `hasNext()` trên BST; phần tử nhỏ thứ k.

**Khác template gốc:** không khác gì: template iterative ở trên chính là in-order. Iterator (Binary Search Tree Iterator) chỉ cắt vòng lặp làm hai: constructor đi trái hết cỡ từ root; `next()` pop một node rồi đi trái hết cỡ từ `node.right`.

```java
TreeNode node = stack.pop();
pushLeft(node.right);                     // the walk-left loop, started at node.right
return node.val;
```

Ví dụ: BST `[7, 3, 15, null, null, 9, 20]` cho `next()` lần lượt 3, 7, 9, 15, 20. Mỗi lần gọi O(1) amortized, space O(h).

### Pre-order {#preorder}

**Dấu hiệu:** parent phải được xử lý **trước** child: copy tree, serialize, in cấu trúc thư mục, nối các node thành linked list theo thứ tự pre-order (Flatten Binary Tree to Linked List).

**Khác template gốc:** bản recursive dời `res.add` lên trước hai lời gọi. Bản iterative đơn giản hơn in-order: pop, ghi, rồi push **right child trước, left child sau** để left child ra trước.

```java
TreeNode node = stack.pop();
res.add(node.val);
if (node.right != null) stack.push(node.right);
if (node.left != null) stack.push(node.left);
```

Trên tree ví dụ (stack ghi từ bottom tới top):

```text
stack trước   pop, ghi   push      stack sau
1             1          3, 2      3 2
3 2           2          5, 4      3 5 4
3 5 4         4          -         3 5
3 5           5          -         3
3             3          -         (rỗng)
kết quả: 1 2 4 5 3
```

```viz
scene: tree-dfs-order
input: 1 2 3 4 5
order: 1
predict: false
```

### Post-order {#postorder}

**Dấu hiệu:** parent cần **kết quả** của hai child: height, số node, xoá tree, tính biểu thức trên expression tree.

**Khác template gốc:** bản recursive dời `res.add` xuống sau hai lời gọi. Bản iterative dễ nhất: chạy như pre-order nhưng push left child trước, được thứ tự (node, phải, trái) = 1 3 2 5 4; đảo ngược thì ra (trái, phải, node) = 4 5 2 3 1. Đảo bằng `addFirst` trên `LinkedList`.

```java
res.addFirst(node.val);                   // prepend: reversed at the end
if (node.left != null) stack.push(node.left);
if (node.right != null) stack.push(node.right);
```

Height theo **số edge** (Tree: Height of a Binary Tree) cũng là post-order: `height(null) = -1`, `height(node) = 1 + max(height(left), height(right))`. Tree ví dụ có height 2.

### Dựng lại tree từ hai dãy duyệt {#construct}

**Dấu hiệu:** cho hai dãy duyệt của cùng một tree, giá trị không trùng nhau, yêu cầu dựng lại tree.

**Ý chính:** phần tử đầu của `preorder` là root; vị trí `mid` của root trong `inorder` chia `inorder[lo..hi]` thành left subtree `[lo..mid-1]` và right subtree `[mid+1..hi]`. Tra `mid` bằng `HashMap` để mỗi node O(1). Con trỏ `pre` lấy root lần lượt theo `preorder`, nên phải dựng left subtree **trước** right subtree.

```java
TreeNode build(int[] preorder, int lo, int hi) {   // this subtree is inorder[lo..hi]
    if (lo > hi) return null;
    TreeNode root = new TreeNode(preorder[pre++]); // next root in preorder
    int mid = inIndex.get(root.val);
    root.left = build(preorder, lo, mid - 1);      // left first: preorder's order
    root.right = build(preorder, mid + 1, hi);
    return root;
}
```

Ví dụ: `preorder = [3, 9, 20, 15, 7]`, `inorder = [9, 3, 15, 20, 7]` cho tree `[3, 9, 20, null, null, 15, 7]`. Với `inorder` + `postorder`: lấy root từ **cuối** `postorder` và dựng right subtree trước. Với `preorder` + `postorder`: tree không xác định duy nhất khi một node chỉ có một child (không biết đó là left hay right child), đề chấp nhận một đáp án bất kỳ.

### Serialize và deserialize {#serialize}

**Dấu hiệu:** biến tree thành string và dựng lại (lưu file, gửi qua mạng), hoặc kiểm tra một string có phải là pre-order hợp lệ.

**Ý chính:** ghi pre-order **kèm dấu `#` cho mỗi `null`** và dấu `,` giữa các token. Có dấu `null` thì string xác định duy nhất một tree: quy nạp theo độ dài, token đầu là root (hoặc `#`), phần tiếp theo là đúng một encoding của left subtree, phần còn lại là của right subtree. Deserialize đọc token theo đúng thứ tự đó.

Tree ví dụ thành `1,2,4,#,#,5,#,#,3,#,#`. Verify Preorder Serialization không cần dựng tree: đếm **slot** trống, bắt đầu bằng 1 (chỗ cho root); mỗi token lấp một slot, node thật mở thêm 2 slot. Hợp lệ khi không token nào tới lúc hết slot và cuối cùng còn đúng 0 slot. `1,#` còn 1 slot nên sai; `9,#,#,1` hết slot trước token `1` nên sai.

### Top view (dạng phụ) {#top-view}

Tree: Top View hỏi node nhìn thấy từ trên xuống ở mỗi **cột** (column, horizontal distance: root ở cột 0, left child ở cột của parent trừ 1, right child cộng 1). Node đầu tiên của mỗi cột phải là node có depth nhỏ nhất, nên bài này cần BFS theo level kèm toạ độ, không phải pre/in/post-order. Dạng này được dạy kỹ ở pattern Tree BFS, phần "BFS kèm toạ độ".

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| "return the inorder / preorder / postorder traversal", thường kèm "iteratively?" | template của bài này |
| BST, cần thứ tự tăng dần, iterator `next()`/`hasNext()` | in-order |
| copy, serialize, flatten theo thứ tự parent rồi child | pre-order |
| giá trị của node tính từ giá trị của hai child | post-order (xem thêm Tree DFS bottom-up) |
| cho hai dãy duyệt, dựng lại tree | construct: root từ pre/post, chia bằng in-order |
| tree tới 10⁵ node, có thể skewed | iterative với `ArrayDeque` |
| "level", "từng hàng", "nhìn từ bên phải", theo cột | không phải bài này: Tree BFS |

| | Duyệt DFS (bài này) | Tree BFS | Tree DFS bottom-up / top-down |
| --- | --- | --- | --- |
| Cấu trúc | stack (call stack hoặc `ArrayDeque`) | queue | recursion |
| Thứ tự node | theo nhánh: hết một subtree mới sang subtree kia | theo level, trái sang phải | theo nhánh |
| Câu hỏi điển hình | liệt kê theo pre/in/post | gom theo level, node gần root nhất | tính một giá trị trên tree (height, path) |
| Space | O(h) | O(w), w là số node nhiều nhất trên một level | O(h) |

Dùng BFS cho bài hỏi pre/in/post-order thì sai thứ tự; dùng DFS cho bài hỏi "theo level" thì các level bị trộn vào nhau và phải gom lại bằng depth.

## Lỗi thường gặp {#pitfalls}

- **Loop không chạy lần nào, hoặc dừng sớm** → điều kiện `while (!stack.isEmpty())`, mà stack rỗng ngay từ đầu và cũng rỗng ở giữa chừng (lúc pop root rồi chuyển sang right subtree) → dùng `cur != null || !stack.isEmpty()` (Binary Tree Inorder Traversal).
- **Pre-order iterative ra 1 3 2...** → push left child trước right child, nên right child ra trước → push right trước, left sau (Binary Tree Preorder Traversal).
- **`StackOverflowError` với n = 10⁵** → recursion trên skewed tree sâu `n` frame → dùng `ArrayDeque`, hoặc chấp nhận nếu đề giới hạn height (Binary Tree Postorder Traversal).
- **Dựng tree O(n²) hoặc sai root** → tìm root trong `inorder` bằng vòng lặp hay cắt array bằng `Arrays.copyOfRange` ở mỗi lời gọi; hoặc dựng right subtree trước khi `pre++` lấy root theo pre-order → dùng `HashMap` giá trị → index, dựng left trước (Construct Binary Tree from Preorder and Inorder Traversal).
- **Deserialize ra tree khác** → không ghi `null`, hoặc không có dấu phân cách nên `1,23` và `12,3` dính nhau, số âm bị cắt sai → ghi `#` cho `null` và `,` giữa mọi token (Serialize and Deserialize Binary Tree).
- **Height lệch 1** → HackerRank đếm **edge** (một node có height 0), LeetCode Maximum Depth đếm **node** → `height(null) = -1` cho cách đếm edge (Tree: Height of a Binary Tree).

## Tự kiểm tra {#self-check}

```quiz
q: Một tree có pre-order `1 2 4 5 3` và in-order `4 2 5 1 3`. Post-order của nó là gì?
- `4 2 5 3 1`
- `4 5 2 3 1` *
- `5 4 2 3 1`
why: Root là 1 (đầu pre-order); in-order tách left subtree `{4, 2, 5}` và right subtree `{3}`. Trong left subtree, root là 2 với hai child 4 và 5. Post-order: `4 5 2`, rồi `3`, cuối cùng `1`.
q: Trong bản iterative in-order, lúc ghi node 4 thì stack (bottom tới top) là `1 2`. Hai node đó là gì?
- Các node đã ghi
- Các node đã tới nhưng left subtree chưa xong, nên chưa được ghi *
- Các right child chưa duyệt
why: Node chỉ được ghi khi pop, và chỉ bị pop khi left subtree của nó đã xong. 1 và 2 là ancestor của 4 đang chờ left subtree của mình, đúng như hai frame `inorder(1)`, `inorder(2)` của bản recursive.
q: Tree skewed sang phải (mọi node chỉ có right child), n node. Stack của bản iterative in-order chứa nhiều nhất bao nhiêu node?
- 1 *
- log₂ n
- n
why: Node chỉ ở lại trong stack khi left subtree của nó đang được duyệt. Left subtree nào cũng rỗng, nên node vừa push đã bị pop ngay. Cận O(h) vẫn đúng; tree skewed sang **trái** mới làm stack chứa đủ n node.
q: Vì sao bản iterative chạy O(n) dù có vòng `while` nằm trong vòng `while`?
- Vì vòng trong hiếm khi chạy
- Vì tổng số bước của vòng trong qua cả thuật toán bằng số lần push, mỗi node một lần *
- Vì height của tree luôn là O(log n)
why: Vòng trong mỗi bước push một node, và mỗi node được push đúng một lần. Tính gộp cả thuật toán (amortized) là n bước, không phải n bước cho mỗi lượt.
q: Cặp dãy duyệt nào **không** luôn dựng lại được duy nhất một tree (giá trị không trùng)?
- preorder + inorder
- inorder + postorder
- preorder + postorder *
why: Thiếu in-order thì không biết một child duy nhất nằm bên trái hay bên phải: tree `1` có left child `2` và tree `1` có right child `2` cùng có preorder `1 2` và postorder `2 1`.
```

# Thực hành {#practice}

## Bài mẫu: Binary Tree Inorder Traversal {#worked-example}

**Đề (tóm tắt).** Cho `root`, trả về giá trị các node theo in-order. Số node từ 0 tới 100. Follow-up: làm không dùng recursion.

**Phân tích.** Đề gọi thẳng tên thứ tự: dạng **In-order**. Bản recursive chỉ ba dòng; follow-up đòi iterative, tức thay call stack bằng `ArrayDeque`. Tree mẫu: `[1, 2, 3, 4, 5]`, đáp án `[4, 2, 5, 1, 3]`.

**Dry run.** Stack ghi từ bottom tới top: node bên phải cùng là top, sẽ được pop trước.

```text
bước  việc                     cur sau   stack     res
1     push 1, sang trái        2         1
2     push 2, sang trái        4         1 2
3     push 4, sang trái        null      1 2 4
4     pop 4, ghi, sang phải    null      1 2       4
5     pop 2, ghi, sang phải    5         1         4 2
6     push 5, sang trái        null      1 5       4 2
7     pop 5, ghi, sang phải    null      1         4 2 5
8     pop 1, ghi, sang phải    3         (rỗng)    4 2 5 1
9     push 3, sang trái        null      3         4 2 5 1
10    pop 3, ghi, sang phải    null      (rỗng)    4 2 5 1 3
```

Đối chiếu với bất biến: sau bước 8, `res = [4, 2, 5, 1]`, `cur = 3`, stack rỗng, và `res + in(3) = [4, 2, 5, 1, 3]` đúng bằng in-order cả tree. Ở bước 8 stack rỗng nhưng `cur = 3` khác `null`: nếu điều kiện vòng lặp chỉ là `!stack.isEmpty()`, thuật toán dừng ở đây và bỏ sót node 3.

**Code.**

```java
class Solution {
    public List<Integer> inorderTraversal(TreeNode root) {
        List<Integer> res = new ArrayList<>();
        Deque<TreeNode> stack = new ArrayDeque<>();
        TreeNode cur = root;
        while (cur != null || !stack.isEmpty()) {
            while (cur != null) {
                stack.push(cur);
                cur = cur.left;
            }
            cur = stack.pop();
            res.add(cur.val);
            cur = cur.right;
        }
        return res;
    }
}
```

**Độ phức tạp.** O(n) time: 5 lần push, 5 lần pop. O(h) space: stack lớn nhất là 3 node (`1 2 4`, bước 3), bằng `h + 1` với `h = 2`.

**Edge case.**

- Tree rỗng: `cur = null`, stack rỗng, vòng lặp không chạy, trả về `[]`.
- Một node: push, pop, ghi; trả về `[val]`.
- Skewed sang trái n node: stack chứa đủ n node trước lần pop đầu tiên; vẫn đúng và không có nguy cơ `StackOverflowError`.
- Skewed sang phải: stack không bao giờ quá 1 node.

## Luyện template {#template-drill}

```parsons
title: Iterative in-order traversal
---
List<Integer> res = new ArrayList<>();
Deque<TreeNode> stack = new ArrayDeque<>();
TreeNode cur = root;
while (cur != null || !stack.isEmpty()) {     // @key
    while (cur != null) {
        stack.push(cur);                      // @key
        cur = cur.left;
    }
    cur = stack.pop();                        // @key
    res.add(cur.val);
    cur = cur.right;                          // @key
}
return res;
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chương 10 "Elementary Data Structures", mục 10.4 "Representing rooted trees": cách biểu diễn binary tree bằng con trỏ `left`, `right`.
- CLRS (3rd ed.), Chương 12 "Binary Search Trees", mục 12.1 "What is a binary search tree?": thủ tục INORDER-TREE-WALK và Theorem 12.1 (duyệt in-order n node tốn Θ(n)).
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 3.2 "Binary Search Trees": duyệt in-order trong `keys()`, phần Web Exercises về dựng lại BST từ pre-order hay level-order, và duyệt in-order với bộ nhớ thêm hằng số. Trang sách: [algs4.cs.princeton.edu/32bst](https://algs4.cs.princeton.edu/32bst/).
- [Tech Interview Handbook: Tree](https://www.techinterviewhandbook.org/algorithms/tree/): tóm tắt các thứ tự duyệt và các bài hay gặp khi phỏng vấn.
- [freeCodeCamp: Binary Tree Algorithms for Technical Interviews](https://www.youtube.com/watch?v=fAAZixBzIAI): video, DFS bằng stack và recursion.
