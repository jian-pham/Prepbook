# Lý thuyết {#theory}

## Bài toán {#problem}

Đi theo `next` từ `head` của một singly linked list cho dãy node `x_0, x_1, x_2, …` với `x_0 = head` và `x_(k+1) = x_k.next`. Chỉ có hai khả năng: dãy chạm `null` (list kết thúc), hoặc dãy rơi vào một **cycle** (một node có `next` trỏ ngược về một node phía trước) và quay vòng mãi.

**Linked List Cycle.** Cho `head` của list có `n` node (0 ≤ n ≤ 10⁴). Trả về `true` nếu list có cycle. Follow-up: chỉ dùng O(1) memory.

**Linked List Cycle II.** Như trên, nhưng trả về **node đầu tiên của cycle** (node mà đi theo `next` từ `head` sẽ vào cycle ở đó), hoặc `null`.

Ký hiệu dùng suốt bài, khi có cycle:

- `μ` là index của node đầu cycle: `x_μ` là node đầu tiên của dãy nằm trên cycle; các node `x_0, …, x_(μ-1)` là phần "đuôi" trước cycle.
- `λ` là độ dài cycle: `x_k = x_(k+λ)` với mọi `k ≥ μ`. Các node `x_0, …, x_(μ+λ-1)` khác nhau từng đôi, và `n = μ + λ`.
- Với `i, j ≥ μ`: `x_i = x_j` khi và chỉ khi `λ` chia hết `i - j`.

Ví dụ (`7.next` trỏ về `3`, nên `μ = 2`, `λ = 5`):

```text
1 → 2 → 3 → 4 → 5 → 6 → 7
        ↑               │
        └───────────────┘
```

## Ý tưởng {#idea}

**Brute force.** Đi theo `next` và cất mọi node đã gặp vào một `HashSet`: gặp lại node đã có là có cycle (node đó chính là đầu cycle), gặp `null` là không. O(n) time nhưng **O(n) space**. Không dùng set thì với mỗi node phải đi lại từ `head` xem đã gặp chưa: **Θ(n²)**.

**Phần bị thừa.** Set nhớ **mọi** node chỉ để trả lời một câu: có node nào bị gặp lại không.

**Quan sát then chốt.** Cho hai pointer chạy trên cùng dãy: `slow` đi 1 bước, `fast` đi 2 bước mỗi lần. Không có cycle thì `fast` chạm `null` trước. Có cycle thì khi cả hai đã ở trong cycle, mỗi bước `fast` rút ngắn khoảng cách (đo theo chiều mũi tên) tới `slow` **đúng 1**, nên khoảng cách về 0: hai pointer gặp nhau. Chỉ cần hai biến: O(1) space.

```viz
scene: fast-slow-cycle
input: 1, 2, 3, 4, 5, 6, 7
pos: 2
predict: true
```

## Thuật toán {#algorithm}

1. `slow = fast = head`.
2. Trong khi `fast != null` và `fast.next != null`: `slow = slow.next`, `fast = fast.next.next`; nếu `slow == fast` thì sang bước 4.
3. Vòng lặp dừng vì `fast` hết đường: không có cycle, trả về `null`.
4. Đặt `p = head`. Trong khi `p != slow`: `p = p.next`, `slow = slow.next`. Trả về `p`: đầu cycle.

```java
ListNode detectCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {       // fast can still take two steps
        slow = slow.next;                              // x_k
        fast = fast.next.next;                         // x_2k
        if (slow == fast) {                            // met: k is a multiple of the cycle length
            ListNode p = head;                         // phase 2: p = x_t, slow = x_(k+t)
            while (p != slow) {
                p = p.next;
                slow = slow.next;
            }
            return p;                                  // t = mu: the first node of the cycle
        }
    }
    return null;                                       // fast fell off the end: no cycle
}
```

Chỉ cần biết có cycle hay không thì trả về `true` ngay khi gặp nhau (Bài mẫu). So `slow == fast` phải đặt **sau** khi di chuyển: lúc đầu hai pointer đã bằng nhau ở `head`.

## Tính đúng đắn {#correctness}

**Bất biến pha 1.** Sau `k` lần lặp, `slow = x_k` và `fast = x_(2k)`. Khởi tạo đúng với `k = 0`; mỗi lần lặp `slow` tiến 1, `fast` tiến 2, nên đúng với `k + 1`.

- **Không có cycle.** Các node `x_0, …, x_(n-1)` khác nhau từng đôi, nên `x_k ≠ x_(2k)` với mọi `k ≥ 1`: không bao giờ "gặp nhau" nhầm. `fast` tới `null` sau nhiều nhất ⌈n/2⌉ lần lặp, trả về `null` là đúng.
- **Có cycle.** `x_k = x_(2k)` khi và chỉ khi `k ≥ μ` và `λ` chia hết `k`. (Nếu `k < μ` thì `x_k` thuộc phần đuôi, chỉ xuất hiện một lần trong dãy, mà `2k ≠ k`.) Vậy hai pointer gặp nhau lần đầu ở lần lặp `k*`, bội nhỏ nhất của `λ` mà không nhỏ hơn `μ` (lấy `k* = λ` khi `μ = 0`). Ví dụ trên: `μ = 2`, `λ = 5` nên `k* = 5`. Vì `k* < μ + λ` (hoặc `k* = λ` khi `μ = 0`), ta có `k* ≤ n`.

**Bất biến pha 2.** Sau `t` lần lặp, `p = x_t` và `slow = x_(k*+t)`.

- Với `t < μ`: `p` thuộc phần đuôi, còn `slow` nằm trên cycle (`k* + t ≥ μ`): khác nhau, vòng lặp tiếp tục.
- Với `t = μ`: `slow = x_(k*+μ) = x_μ` vì `λ` chia hết `k*`. Vậy `p = slow = x_μ`: hai pointer gặp nhau **lần đầu** đúng ở đầu cycle.

Cách nói quen thuộc của cùng lập luận: lúc gặp nhau `fast` đã đi gấp đôi `slow`, phần đi dư (`k*` bước) là một số vòng nguyên của cycle; nên đi thêm `μ` bước từ điểm gặp cũng dừng ở `x_μ`, đúng như đi `μ` bước từ `head`.

## Độ phức tạp {#complexity}

- **Time.** Pha 1 chạy `k* ≤ n` lần lặp (hoặc ⌈n/2⌉ khi không có cycle), pha 2 chạy `μ ≤ n` lần lặp, mỗi lần O(1): **O(n)**.
- **Space.** Ba pointer: **O(1)**.

| Cách | Time | Extra space |
| --- | --- | --- |
| Với mỗi node, đi lại từ `head` | Θ(n²) | O(1) |
| `HashSet` các node đã gặp | O(n) | O(n) |
| Fast & Slow (Floyd) | O(n) | O(1) |

## Các dạng {#variants}

Khung chung: hai pointer cùng xuất phát, khác tốc độ (hoặc khác đường đi), và vị trí gặp nhau / vị trí dừng mang thông tin cần tìm.

### Cycle Detection (Floyd) {#cycle}

**Dấu hiệu:** "list có cycle không", "cycle bắt đầu ở đâu", follow-up O(1) memory.

**Khác template:** chỉ hỏi có cycle thì bỏ pha 2, trả về `true` khi gặp nhau. Cần đầu cycle thì giữ cả pha 2 như template. Với ví dụ ở trên, pha 2:

```text
t  p  slow
0  1  6
1  2  7
2  3  3      p = slow = 3 → đầu cycle (t = μ = 2)
```

### Middle Node {#middle}

**Dấu hiệu:** cần middle node trong một lượt duyệt mà không biết trước độ dài; cắt đôi list (palindrome, merge sort, xen kẽ).

**Khác template:** list không có cycle; dùng chỗ `fast` **dừng**. Sau `k` lần lặp `slow = x_k`, `fast = x_(2k)`; điều kiện `fast != null && fast.next != null` dừng khi `2k ≥ n - 1`, nên `slow = x_⌊n/2⌋`: với `n` chẵn là middle node **thứ hai**.

```text
1 → 2 → 3 → 4 → 5 → null          1 → 2 → 3 → 4 → 5 → 6 → null
lần lặp  slow  fast               lần lặp  slow  fast
0        1     1                  0        1     1
1        2     3                  1        2     3
2        3     5                  2        3     5
fast.next = null → middle 3       3        4     null
                                  fast = null → middle 4
```

Muốn middle node **thứ nhất** (để cắt đôi thành nửa đầu không ngắn hơn nửa sau) dùng `fast.next != null && fast.next.next != null`: `slow = x_⌊(n-1)/2⌋`, list 6 node cho node 3. Palindrome Linked List: lấy middle thứ nhất, đảo nửa sau, so từng node, rồi đảo lại để trả input nguyên vẹn. Delete the Middle Node cần node **đứng trước** middle: cho `fast` xuất phát từ `head.next.next` (đi trước một lượt), `slow` dừng ngay trước `x_⌊n/2⌋`; `[1,3,4,7,1,2,6]` thành `[1,3,4,1,2,6]`.

### Implicit Sequence x → f(x) {#functional}

**Dấu hiệu:** dãy sinh bởi lặp một hàm `f` trên một tập **hữu hạn** giá trị; array mà mỗi giá trị là một index hợp lệ; không được sửa input và chỉ có O(1) space.

**Khác template:** thay `node.next` bằng `f(x)`. Dãy trên tập hữu hạn chắc chắn rơi vào cycle, nên không cần kiểm tra `null`. Happy Number với `f(x)` = tổng bình phương các chữ số:

```text
19 → 82 → 68 → 100 → 1 → 1 → …                      cycle {1}: happy
2 → 4 → 16 → 37 → 58 → 89 → 145 → 42 → 20 → 4 → …    cycle không chứa 1: không happy
```

Hai pointer luôn gặp nhau (cả khi dãy dừng ở 1, vì `f(1) = 1`); kết luận bằng cách xem giá trị lúc gặp có bằng 1 không. Find the Duplicate Number: `n + 1` số trong `[1, n]`; coi `i → nums[i]` là mũi tên `next`, xuất phát từ index 0 (không mũi tên nào trỏ vào 0, nên 0 thuộc phần đuôi). Số trùng có ít nhất hai mũi tên trỏ vào, nên nó chính là đầu cycle: chạy đúng hai pha của template. `[1,3,4,2,2]` cho 2, `[3,1,3,4,2]` cho 3. Circular Array Loop dùng `f(i) = (i + nums[i]) mod n` (cộng thêm `n` khi âm), chỉ đi khi cùng chiều, và loại cycle độ dài 1.

### Switching Heads (Intersection) {#intersection}

**Dấu hiệu:** hai list có độ dài khác nhau nhập vào nhau ở một node; tìm node chung đầu tiên với O(1) memory.

**Khác template:** hai pointer **cùng tốc độ** nhưng mỗi pointer đi hết list của mình thì nhảy sang đầu list kia. Gọi phần riêng của A dài `a`, của B dài `b`, phần chung dài `c`. Pointer xuất phát từ A đi `a + c` bước tới `null`, một bước sang đầu B, rồi `b` bước nữa tới node chung: tổng `a + c + 1 + b`. Pointer xuất phát từ B cần `b + c + 1 + a`: bằng nhau, nên chúng tới node chung **cùng lúc**. Không có phần chung (`c = 0`) thì cả hai cùng thành `null` sau `a + b + 1` lần lặp.

```java
ListNode a = headA, b = headB;
while (a != b) {                                   // equal path lengths: a + c + 1 + b
    a = (a == null) ? headB : a.next;
    b = (b == null) ? headA : b.next;
}
return a;                                          // the first shared node, or null
```

A = `4 → 1 → 8 → 4 → 5`, B = `5 → 6 → 1 → 8 → 4 → 5`, phần chung bắt đầu ở node 8 (`a = 2`, `b = 3`, `c = 3`): hai pointer gặp nhau ở node 8 sau 2 + 3 + 1 + 3 = 9 lần lặp.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| "Có cycle không", "cycle bắt đầu ở đâu", O(1) memory | Cycle Detection (Floyd) |
| Middle node trong một lượt, cắt đôi list | Middle Node |
| Lặp một hàm trên tập hữu hạn; array có giá trị là index, không được sửa | Implicit Sequence x → f(x) |
| Hai list nhập vào nhau, độ dài khác nhau | Switching Heads |

| Pattern dễ nhầm | Khi nào dùng | Vì sao cái kia sai |
| --- | --- | --- |
| Fast & Slow (pattern này) | hai pointer **khác tốc độ**: chỗ gặp hay chỗ dừng mang thông tin | Gap Pointers cùng tốc độ chỉ cho vị trí tính từ cuối, không phát hiện được cycle |
| `HashSet` các node đã gặp | đề không giới hạn memory, cần code ngắn | Tốn O(n) space; đề đòi O(1) memory là tín hiệu dùng Floyd |
| Sort rồi tìm phần tử trùng | được sửa input | Find the Duplicate Number cấm sửa array và đòi O(1) space |

## Lỗi thường gặp {#pitfalls}

- **NullPointerException ở `fast.next.next`.** Nguyên nhân: không kiểm tra `fast != null && fast.next != null` trước khi đi 2 bước. Sửa: đúng điều kiện đó ở `while` (Linked List Cycle).
- **Báo có cycle với mọi list.** Nguyên nhân: so `slow == fast` trước khi di chuyển, lúc cả hai còn ở `head`. Sửa: di chuyển rồi mới so (Linked List Cycle).
- **Đầu cycle lệch một node.** Nguyên nhân: pha 2 không xuất phát từ đúng điểm xuất phát của pha 1 (`head`, hoặc index 0), hoặc pha 1 khởi tạo lệch bước. Sửa: hai pha cùng gốc (Linked List Cycle II, Find the Duplicate Number).
- **Đệ quy không dừng khi cắt đôi list 2 node.** Nguyên nhân: dùng middle thứ hai để cắt `1 → 2` thành `1 → 2` và rỗng. Sửa: cắt ở middle thứ nhất (Sort List, Palindrome Linked List).
- **Happy Number trả lời sai.** Nguyên nhân: coi "gặp nhau" là "không happy", trong khi dãy dừng ở 1 cũng là một cycle. Sửa: kiểm tra giá trị lúc gặp có bằng 1 không (Happy Number).
- **Input bị hỏng sau khi kiểm tra.** Nguyên nhân: đảo nửa sau để so palindrome rồi để nguyên. Sửa: đảo lại sau khi so (Palindrome Linked List).

## Tự kiểm tra {#self-check}

```quiz
q: `fast` đi 2 node mỗi bước. Vì sao nó không thể nhảy qua `slow` trong cycle mà không gặp?
- Vì cycle luôn có độ dài chẵn
- Vì khoảng cách từ `fast` tới `slow` theo chiều mũi tên giảm đúng 1 mỗi bước *
- Vì `slow` dừng lại chờ
why: `fast` tiến 2, `slow` tiến 1, nên khoảng cách giảm 1; từ 1 nó xuống 0 (gặp nhau), không thể từ 1 xuống -1.
q: List `1 → … → 7` với `7.next` trỏ về node 3. Hai pointer gặp nhau lần đầu sau bao nhiêu lần lặp?
- 2
- 5 *
- 7
why: `μ = 2`, `λ = 5`; lần gặp đầu là bội nhỏ nhất của `λ` mà không nhỏ hơn `μ`, tức 5 (cả hai ở node 6).
q: Sau khi gặp, vì sao đưa `p` về `head` rồi cả hai đi 1 bước thì gặp nhau đúng ở đầu cycle?
- Vì `head` luôn nằm trong cycle
- Vì `slow` đang ở `x_k` với `k` là bội của `λ`, nên sau `μ` bước cả hai đều ở `x_μ` *
- Vì hai pointer đi cùng tốc độ nên không bao giờ gặp nhau
why: `x_(k+μ) = x_μ` khi `λ` chia hết `k`; trước đó `p` còn ở phần đuôi còn `slow` ở trong cycle nên chưa thể gặp.
q: Với điều kiện `fast != null && fast.next != null`, list 6 node cho middle node nào?
- Node thứ 3 (middle thứ nhất)
- Node thứ 4 (middle thứ hai) *
- Node thứ 6
why: Vòng lặp dừng khi `2k ≥ n - 1`, `slow = x_⌊n/2⌋ = x_3`, tức node thứ 4.
q: Array `n + 1` số trong `[1, n]`, không được sửa, O(1) space, tìm số trùng. Dạng nào?
- Middle Node
- Implicit Sequence x → f(x), số trùng là đầu cycle *
- Switching Heads
why: Coi `i → nums[i]` là `next`; số trùng có hai mũi tên trỏ vào nên là đầu cycle, tìm bằng hai pha của Floyd.
```

# Thực hành {#practice}

## Bài mẫu: Linked List Cycle {#worked-example}

**Phân tích đề.** Input `head`, 0 tới 10⁴ node; output có cycle hay không. Follow-up đòi O(1) memory, nên loại `HashSet`.

**Chọn dạng.** Cycle Detection (Floyd), chỉ cần pha 1.

**Dry run** với list ở phần Bài toán (`1 → … → 7`, `7.next = 3`). Cột cuối là số bước `fast` còn phải đi theo chiều mũi tên để tới chỗ `slow`, tính khi cả hai đã ở trong cycle:

```text
lần lặp  slow  fast  fast còn cách slow
0        1     1     (cùng ở head, chưa so)
1        2     3     slow chưa vào cycle
2        3     5     3
3        4     7     2
4        5     4     1
5        6     6     0 → gặp nhau: có cycle
```

Đúng như phân tích: gặp nhau ở lần lặp `k* = 5`, khoảng cách giảm 3, 2, 1, 0.

**Code.**

```java
boolean hasCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {        // fast can still take two steps
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) return true;                 // compare after moving
    }
    return false;                                      // fast reached the end
}
```

**Độ phức tạp.** O(n) time, O(1) space.

**Edge case.**

- `head = null`: không vào vòng lặp, trả về `false`.
- Một node không cycle: `fast.next = null`, trả về `false`.
- Một node tự trỏ vào chính nó: sau một lần lặp `slow = fast = head`, trả về `true`.
- Hai node trỏ vào nhau: `slow` tới node 2, `fast` đi 2 bước quay về node 1; lần lặp sau cả hai ở node 1: `true`.

## Luyện template {#template-drill}

```parsons
title: Floyd: start of the cycle
---
ListNode detectCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {   // @key
        slow = slow.next;
        fast = fast.next.next;                    // @key
        if (slow == fast) {
            ListNode p = head;                    // @key
            while (p != slow) {
                p = p.next;
                slow = slow.next;                 // @key
            }
            return p;
        }
    }
    return null;
}
```

## Tài liệu tham khảo {#references}

- Knuth, The Art of Computer Programming, Vol. 2 "Seminumerical Algorithms", mục 3.1, bài tập 6 và 7: thuật toán tìm cycle của dãy `x → f(x)`, được Knuth ghi công cho Floyd.
- [Wikipedia: Cycle detection](https://en.wikipedia.org/wiki/Cycle_detection): Floyd và Brent, ký hiệu `μ`, `λ` như trong bài.
- [Tech Interview Handbook: Linked list](https://www.techinterviewhandbook.org/algorithms/linked-list/): phần fast and slow pointers.
- [LeetCode tag: Two Pointers](https://leetcode.com/problem-list/two-pointers/)
