# Lý thuyết {#theory}

## Bài toán {#problem}

Ký hiệu dùng suốt bài:

- `n`: số node; **depth** của node: số edge từ root tới nó; `h`: height (depth lớn nhất).
- **Level** `d`: tập các node có depth `d`. Thứ tự **trái sang phải** trong một level định nghĩa theo parent: node của parent đứng trước thì đứng trước; cùng parent thì left child trước right child.
- `w`: **width** lớn nhất, số node nhiều nhất trên một level. Tree đầy đủ có level cuối chứa `(n + 1)/2` node, nên `w` có thể tới khoảng `n/2`.

**Bài toán duyệt theo level (level-order traversal).** Input: `root`. Output: các level theo thứ tự `d = 0, 1, ..., h`, mỗi level là list giá trị từ trái sang phải. Biến thể của nó hỏi một đại lượng **của từng level** (trung bình, max, node cuối, width) hoặc node **gần root nhất** thoả điều kiện.

**Ví dụ.** Tree `[3, 9, 20, 8, null, 15, 7]`:

```text
        3            level 0
      /   \
     9     20        level 1
    /     /  \
   8     15   7      level 2
```

Đáp án: `[[3], [9, 20], [8, 15, 7]]`.

## Ý tưởng {#idea}

**Brute force.** Với mỗi `d = 0, 1, ..., h`, duyệt cả tree và nhặt các node có depth `d`. Mỗi lượt đi `n` node, có `h + 1` lượt: O(n·h). Tree skewed `n = 1000` node tốn 10⁶ lần thăm; `n = 10⁵` là 10¹⁰.

**Phần thừa:** mỗi lượt đi lại các level đã nhặt xong. Thứ cần là một thứ tự thăm **đi hết level `d` rồi mới sang level `d + 1`**.

**Quan sát then chốt.** Child của các node level `d` đều thuộc level `d + 1`. Nếu đưa node vào một **queue** (FIFO: vào ở cuối, ra ở đầu) và mỗi lần lấy một node ra thì đưa child của nó vào cuối, các node ra khỏi queue theo depth không giảm: level `d` ra hết trước khi node nào của level `d + 1` ra. Để biết level `d` kết thúc ở đâu, chụp `size = queue.size()` **trước** khi lấy: đúng `size` node tiếp theo là cả level `d`.

```viz
scene: tree-bfs-levels
input: 3 9 20 8 null 15 7
predict: true
```

DFS kèm tham số `depth` cũng gom được node theo level trong O(n), nhưng nó xử lý các level xen kẽ nhau. BFS xử lý trọn một level như một khối, nên dừng được ngay ở level đầu tiên thoả điều kiện, và các phép tính "giữa các node cùng level" (node trước / sau, đầu / cuối) viết tự nhiên.

## Thuật toán {#algorithm}

1. Nếu `root` khác `null`, đưa `root` vào queue.
2. Trong khi queue còn node:
   1. `size = queue.size()`;
   2. lặp đúng `size` lần: lấy node ở đầu queue, xử lý nó (thêm vào level hiện tại), đưa left child rồi right child (nếu có) vào cuối queue;
   3. kết thúc level: ghi kết quả của level.

```java
List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> res = new ArrayList<>();
    Deque<TreeNode> queue = new ArrayDeque<>();
    if (root != null) queue.offer(root);       // ArrayDeque rejects null
    while (!queue.isEmpty()) {
        int size = queue.size();               // snapshot: exactly one level
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            TreeNode node = queue.poll();
            level.add(node.val);               // per-level work goes here
            if (node.left != null) queue.offer(node.left);
            if (node.right != null) queue.offer(node.right);
        }
        res.add(level);                        // the level is complete
    }
    return res;
}
```

## Tính đúng đắn {#correctness}

**Bất biến.** Ở đầu lượt thứ `d` (đếm từ 0) của vòng `while`, queue chứa **đúng** các node của level `d`, theo thứ tự trái sang phải.

- **Khởi tạo.** Lượt 0: queue là `[root]`, đúng level 0.
- **Duy trì.** Giả sử đầu lượt `d` queue là level `d`, có `size` node. Vòng `for` lấy ra đúng `size` node, tức cả level `d` và không node nào khác, vì mọi node được thêm trong lượt này đứng **sau** chúng. Node được thêm là child của các node level `d`, nên thuộc level `d + 1`; ngược lại mọi node level `d + 1` là child của đúng một node level `d`, nên đều được thêm. Parent được lấy theo thứ tự trái sang phải, và mỗi parent thêm left child trước right child: đó chính là định nghĩa thứ tự trái sang phải của level `d + 1`. Vậy đầu lượt `d + 1` queue là level `d + 1`.
- **Kết thúc.** Level `h + 1` rỗng nên vòng lặp dừng sau lượt `h`. Mỗi node vào queue đúng một lần (khi parent của nó được lấy ra), nên `res` chứa mọi node, mỗi node đúng một lần, đúng level.

Bất biến cũng cho thấy vì sao phải chụp `size` trước: nếu viết `i < queue.size()`, giới hạn tăng mỗi lần thêm child, vòng `for` lấy lấn sang node level `d + 1` và bất biến bị phá ngay lượt đầu.

## Độ phức tạp {#complexity}

- **Time O(n).** Mỗi node vào queue một lần và ra một lần, mỗi lần O(1).
- **Space O(w).** Trong lượt `d`, queue chứa phần còn lại của level `d` và phần đã thêm của level `d + 1`, tổng không quá `w` cộng thêm số child của một node, tức O(w). Tree đầy đủ 15 node: queue lớn nhất 8 node = `(n + 1)/2`. Tree skewed: queue chỉ có 1 node.

| Cách | Time | Space | Ghi chú |
| --- | --- | --- | --- |
| Duyệt lại cả tree cho mỗi depth | O(n·h), tệ nhất O(n²) | O(h) | đi lại các level đã xong |
| DFS kèm `depth`, gom vào list theo depth | O(n) | O(h) + output | không dừng sớm theo level được |
| BFS với queue | O(n) | O(w) | xử lý trọn từng level |

DFS tốn O(h), BFS tốn O(w): tree rộng và nông (đầy đủ) thì DFS ít bộ nhớ hơn; tree hẹp và sâu (skewed) thì BFS ít hơn.

## Các dạng {#variants}

### Xử lý trọn từng level {#level-order}

**Dấu hiệu:** "level order", kết quả gom theo level: list mỗi level, trung bình / tổng / max mỗi level, nối các node cùng level với nhau.

**Khác template gốc:** chỉ đổi việc làm với mỗi node và kết quả của mỗi level. Average of Levels cộng bằng `long` rồi chia:

```java
long sum = 0;                                  // values reach 2^31 - 1: int overflows
// in the loop: sum += node.val;
res.add((double) sum / size);
```

Tree ví dụ cho `[3.0, 14.5, 10.0]`. Populating Next Right Pointers in Each Node II nối mỗi node với node đứng sau nó trong cùng level: trong vòng `for`, node thứ `i` trỏ `next` tới `queue.peek()` khi `i < size - 1`. Follow-up O(1) space: dùng chính các con trỏ `next` của level `d` (đã nối xong) để đi ngang level `d` và nối level `d + 1`, không cần queue.

### Node đầu hoặc cuối mỗi level {#side-view}

**Dấu hiệu:** nhìn tree từ một phía: "right side view", node trái nhất của level cuối.

**Khác template gốc:** chỉ ghi node ở vị trí `i == size - 1` (cuối level) hoặc `i == 0` (đầu level).

```java
if (i == size - 1) res.add(node.val);          // the last node of the level
```

Tree ví dụ: Right Side View là `[3, 20, 7]`; Find Bottom Left Tree Value là 8 (node đầu của level cuối). Đừng lấy "right child của mỗi node": tree `[1, 2, 3, 4]` có right side view `[1, 3, 4]`, và 4 nằm ở nhánh **trái**.

```viz
scene: tree-bfs-levels
input: 1 2 3 4
predict: true
```

### Zigzag và tính chẵn lẻ của level {#zigzag}

**Dấu hiệu:** level chẵn và level lẻ được đối xử khác nhau: đổi chiều xen kẽ, điều kiện riêng cho level lẻ, đảo giá trị trên level lẻ.

**Khác template gốc:** thêm biến đếm level (hoặc cờ `reverse`); queue vẫn chạy y như cũ, chỉ xử lý **kết quả** của level khác đi.

```java
if (reverse) Collections.reverse(level);       // reverse the result, never the queue
res.add(level);
reverse = !reverse;
```

Tree ví dụ: `[[3], [20, 9], [8, 15, 7]]`. Even Odd Tree kiểm tra level chẵn toàn số lẻ tăng dần, level lẻ toàn số chẵn giảm dần, bằng một biến `prev` đặt lại ở đầu mỗi level. Reverse Odd Levels of Binary Tree đổi **giá trị** của các node trên level lẻ (tree là perfect binary tree): gom node của level lẻ vào list rồi đổi giá trị hai đầu vào nhau.

### BFS kèm toạ độ {#indexed}

**Dấu hiệu:** width tính cả chỗ trống, tree có "complete" không, nhóm node theo **cột** (vertical order, top view).

**Khác template gốc:** mỗi node đi kèm một toạ độ trong queue.

- **Index như trong heap:** root là 0, child của index `i` là `2i` và `2i + 1`. Width của level = index cuối − index đầu + 1. Trừ index đầu level trước khi nhân đôi, để index không tăng theo `2^depth`: một chain chỉ đi sang phải có index `2^d - 1` ở depth `d`, tràn `int` từ depth 31.

```java
int first = index.peek();                      // index of the level's first node
// in the loop:
int i = index.poll() - first;                  // shift: the level starts at 0
if (node.left != null) { queue.offer(node.left); index.offer(2 * i); }
if (node.right != null) { queue.offer(node.right); index.offer(2 * i + 1); }
```

```text
level 0: 3 (0)                    width 0 - 0 + 1 = 1
level 1: 9 (0), 20 (1)            width 1 - 0 + 1 = 2
level 2: 8 (0), 15 (2), 7 (3)     width 3 - 0 + 1 = 4
```

- **Completeness:** đưa cả `null` vào queue (dùng `LinkedList`, vì `ArrayDeque` không nhận `null`); tree là complete khi sau `null` đầu tiên không còn node thật nào. Tree ví dụ không complete (9 thiếu right child mà 20 có child); `[1, 2, 3, 4, 5, 6]` thì complete.
- **Cột:** root ở cột 0, left child cột − 1, right child cột + 1. Top view lấy node **đầu tiên** BFS gặp ở mỗi cột (nông nhất): tree ví dụ cho `8 9 3 20 7`. Vertical Order Traversal ghi (cột, hàng, giá trị) rồi sort: `[3, 9, 20, null, null, 15, 7]` cho `[[9], [3, 15], [20], [7]]`.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| "level", "level order", "từng hàng", "theo depth" | Tree BFS, template gốc |
| trung bình / max / tổng của mỗi level | xử lý trọn từng level |
| "nhìn từ bên phải / trái", node đầu hay cuối của level | `i == size - 1` hoặc `i == 0` |
| đổi chiều xen kẽ, điều kiện theo level chẵn / lẻ | biến đếm level, xử lý kết quả của level |
| width tính chỗ trống, complete tree, theo cột | BFS kèm index hoặc cột |
| node gần root nhất thoả điều kiện (leaf nông nhất...) | BFS, dừng ở level đầu tiên gặp |
| path, subtree, tổng root–leaf, height | không phải bài này: Tree DFS |

| | Tree BFS | Tree DFS (pre/in/post, bottom-up, top-down) |
| --- | --- | --- |
| Cấu trúc | queue | stack / recursion |
| Thứ tự | theo level, trái sang phải | theo nhánh |
| Space | O(w) | O(h) |
| Mạnh ở | đáp án gom theo level, dừng ở depth nhỏ nhất | path, subtree, giá trị gộp từ child |
| Dùng nhầm | phải tự ghép lại path, khó tính thông tin subtree | các level trộn lẫn; muốn dừng ở depth nhỏ nhất phải đi cả tree |

## Lỗi thường gặp {#pitfalls}

- **Các level bị trộn** → `for (int i = 0; i < queue.size(); i++)`: `size()` tăng khi thêm child; tree ví dụ ra `[[3, 9], [20, 8], [15], [7]]` → chụp `int size = queue.size()` trước vòng `for` (Binary Tree Level Order Traversal).
- **`NullPointerException` ngay dòng đầu** → `queue.offer(root)` khi `root == null` (`ArrayDeque` không nhận `null`) → kiểm tra `root != null` trước (Tree: Level Order Traversal).
- **Trung bình sai với giá trị lớn** → cộng bằng `int`, tổng tràn → cộng bằng `long` hoặc `double` (Average of Levels in Binary Tree).
- **Width sai hoặc âm trên tree sâu** → index `2i` nhân đôi mỗi level, tràn `int` (và cả `long` khi tree sâu vài nghìn level) → trừ index đầu level trước khi nhân đôi (Maximum Width of Binary Tree).
- **Zigzag sai ở level sau** → đảo thứ tự **thêm** child vào queue → giữ queue như cũ, chỉ đảo list kết quả của level lẻ (Binary Tree Zigzag Level Order Traversal).
- **Right side view thiếu node** → lấy right child của mỗi node → lấy node cuối của mỗi level (Binary Tree Right Side View).

## Tự kiểm tra {#self-check}

```quiz
q: Tree `[3, 9, 20, 8, null, 15, 7]`. Đầu lượt thứ hai của vòng `while`, queue chứa gì?
- `[9]`
- `[9, 20]` *
- `[9, 20, 8, 15, 7]`
why: Theo bất biến, đầu lượt `d` queue chứa đúng level `d`. Lượt thứ hai là `d = 1`: level 1 gồm 9 và 20.
q: Viết `i < queue.size()` thay vì chụp `size` trước thì kết quả với tree trên là gì?
- `[[3], [9, 20], [8, 15, 7]]`
- `[[3, 9], [20, 8], [15], [7]]` *
- Vòng lặp chạy mãi
why: Lượt đầu, sau khi lấy 3 và thêm 9, 20, `size()` thành 2 nên vòng `for` lấy luôn 9 (level 1) vào level 0. Các level sau lệch theo.
q: Space của BFS trên tree đầy đủ (perfect) 15 node là bao nhiêu node trong queue, tối đa?
- 4
- 8 *
- 15
why: Level cuối có `(15 + 1)/2 = 8` node; khi lấy node cuối của level 2 ra, cả 8 node level 3 đã nằm trong queue. Space O(w), không phải O(h).
q: Right Side View của tree `[1, 2, 3, 4]` là gì?
- `[1, 3]`
- `[1, 3, 4]` *
- `[1, 2, 4]`
why: Level 2 chỉ có node 4 (left child của 2), nên nó là node cuối của level đó và nhìn thấy được từ bên phải.
q: Đề hỏi depth của leaf **nông nhất**. Vì sao BFS hợp hơn DFS?
- Vì BFS dùng ít bộ nhớ hơn trong mọi trường hợp
- Vì BFS đi theo level, dừng ngay ở level đầu tiên có leaf, không phải đi cả tree *
- Vì DFS không tìm được leaf
why: DFS phải đi hết mọi nhánh mới chắc chắn không còn leaf nông hơn; BFS gặp leaf đầu tiên ở level nhỏ nhất là xong.
```

# Thực hành {#practice}

## Bài mẫu: Binary Tree Level Order Traversal {#worked-example}

**Đề (tóm tắt).** Cho `root`, trả về giá trị các node theo từng level, mỗi level từ trái sang phải. Số node từ 0 tới 2000.

**Phân tích.** Đề nói thẳng "level order" và kết quả là list của các level: dạng **Xử lý trọn từng level**, dùng nguyên template. Tree mẫu `[3, 9, 20, 8, null, 15, 7]`.

**Dry run.** Queue viết từ đầu tới cuối: số bên trái ra trước.

```text
queue đầu lượt  size  lấy  thêm    queue sau     level đang gom
[3]             1     3    9, 20   [9, 20]       [3]
[9, 20]         2     9    8       [20, 8]       [9]
                      20   15, 7   [8, 15, 7]    [9, 20]
[8, 15, 7]      3     8    -       [15, 7]       [8]
                      15   -       [7]           [8, 15]
                      7    -       []            [8, 15, 7]
kết quả: [[3], [9, 20], [8, 15, 7]]
```

Đối chiếu bất biến: đầu mỗi lượt, queue là `[3]`, `[9, 20]`, `[8, 15, 7]`, đúng ba level. Trong lượt 2, 8 được thêm vào **sau** 20, nên vòng `for` (chạy đúng 2 lần) không lấy nhầm 8.

**Code.**

```java
class Solution {
    public List<List<Integer>> levelOrder(TreeNode root) {
        List<List<Integer>> res = new ArrayList<>();
        Deque<TreeNode> queue = new ArrayDeque<>();
        if (root != null) queue.offer(root);
        while (!queue.isEmpty()) {
            int size = queue.size();
            List<Integer> level = new ArrayList<>();
            for (int i = 0; i < size; i++) {
                TreeNode node = queue.poll();
                level.add(node.val);
                if (node.left != null) queue.offer(node.left);
                if (node.right != null) queue.offer(node.right);
            }
            res.add(level);
        }
        return res;
    }
}
```

**Độ phức tạp.** O(n) time: 6 node, mỗi node vào và ra queue một lần. O(w) space: queue lớn nhất 3 node (`[8, 15, 7]`).

**Edge case.**

- Tree rỗng: không thêm gì vào queue, trả về `[]`.
- Một node: `[[val]]`.
- Tree skewed: mỗi level một node, queue không bao giờ quá 1 node.
- Level rất rộng: queue có thể tới khoảng `n/2` node; vẫn O(n) bộ nhớ, chấp nhận được.

## Luyện template {#template-drill}

```parsons
title: Level-order traversal
---
List<List<Integer>> res = new ArrayList<>();
Deque<TreeNode> queue = new ArrayDeque<>();
if (root != null) queue.offer(root);
while (!queue.isEmpty()) {
    int size = queue.size();                   // @key
    List<Integer> level = new ArrayList<>();
    for (int i = 0; i < size; i++) {           // @key
        TreeNode node = queue.poll();
        level.add(node.val);
        if (node.left != null) queue.offer(node.left);    // @key
        if (node.right != null) queue.offer(node.right);
    }
    res.add(level);
}
return res;
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chương 10 "Elementary Data Structures": mục 10.1 "Stacks and queues" (queue FIFO) và mục 10.4 "Representing rooted trees". Chương 22 "Elementary Graph Algorithms", mục 22.2 "Breadth-first search": BFS tổng quát, mà duyệt tree theo level là trường hợp riêng (tree không có cycle nên không cần đánh dấu visited).
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 1.3 "Bags, Queues, and Stacks" (queue) và mục 4.1 "Undirected Graphs" (`BreadthFirstPaths`). Trang sách: [algs4.cs.princeton.edu/41graph](https://algs4.cs.princeton.edu/41graph/).
- cp-algorithms, [Breadth-first search](https://cp-algorithms.com/graph/breadth-first-search.html): cùng ý tưởng queue và thứ tự theo khoảng cách, viết cho graph.
