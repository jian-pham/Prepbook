# Lý thuyết {#theory}

## Bài toán {#problem}

Một **singly linked list** là một dãy **node**; mỗi node giữ một giá trị `val` và một pointer `next` tới node kế tiếp, node cuối có `next = null`. Biến `head` trỏ tới node đầu; list rỗng khi `head = null`.

```java
class ListNode {
    int val;
    ListNode next;
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}
```

Khác array, linked list **không có index**: tới node thứ k phải đi k bước từ `head`, O(k). Đổi lại, khi đã cầm node đứng trước, chèn hay gỡ một node chỉ là sửa vài pointer, O(1).

Pattern này gồm các bài **nối lại `next` ngay trên các node có sẵn** (in-place): không tạo list mới, không chép ra array, extra space O(1). Bài gốc dùng suốt phần lý thuyết:

**Reverse Linked List.** Cho `head` của một singly linked list có `n` node (0 ≤ n ≤ 5000). Đảo ngược list và trả về `head` mới.

Ký hiệu dùng suốt bài:

- List ban đầu là `v_0 → v_1 → … → v_(n-1) → null`, với `v_0 = head`.
- Viết list như `1 → 2 → 3 → null`; mỗi mũi tên là một `next`.
- "Nối lại" nghĩa là gán `x.next = y` cho các node đã có.

Ví dụ: `1 → 2 → 3 → 4 → 5 → null` thành `5 → 4 → 3 → 2 → 1 → null`; list rỗng thành list rỗng.

## Ý tưởng {#idea}

**Brute force.** Chép các giá trị ra một array rồi ghi ngược lại vào các node: O(n) time nhưng O(n) extra space. Bắt chước cách làm trên array, swap giá trị node thứ `i` với node thứ `n-1-i`: mỗi lần phải đi từ `head` tới cả hai node, n/2 cặp, tổng **Θ(n²)**.

**Phần bị thừa.** Cả hai cách đều đi tìm node theo vị trí, trong khi đảo ngược không cần di chuyển giá trị nào: chỉ cần **lật chiều từng mũi tên**.

**Quan sát then chốt.** Lật mũi tên `v_k → v_(k+1)` thành `v_k → v_(k-1)` chỉ cần biết `v_(k-1)`, tức node vừa xử lý trước đó. Vậy đi một lượt với hai pointer: `prev` (node trước) và `cur` (node đang xét). Chỉ có một điều phải cẩn thận: mũi tên `v_k → v_(k+1)` là **đường duy nhất** tới phần còn lại, nên phải lưu `v_(k+1)` trước khi lật.

```viz
scene: linked-list-reverse
input: 1, 2, 3, 4, 5
predict: true
```

## Thuật toán {#algorithm}

1. `prev = null` (phần đã đảo, đang rỗng), `cur = head` (phần chưa đảo).
2. Trong khi `cur != null`: lưu `next = cur.next`; gán `cur.next = prev`; dời `prev = cur`; dời `cur = next`.
3. Trả về `prev`.

```java
ListNode reverseList(ListNode head) {
    ListNode prev = null;                              // head of the reversed part (empty)
    ListNode cur = head;                               // head of the part not reversed yet
    while (cur != null) {
        ListNode next = cur.next;                      // 1. save the rest
        cur.next = prev;                               // 2. turn the arrow back
        prev = cur;                                    // 3. the reversed part grows by one
        cur = next;                                    // 4. move on
    }
    return prev;                                       // cur == null: prev heads the whole list
}
```

Thứ tự bốn phép gán là bắt buộc. Đây là bước thứ hai trên `1 → 2 → 3 → 4 → 5`, vẽ lại sau từng phép gán:

```text
trước bước       prev → 1 → null
                 cur  → 2 → 3 → 4 → 5 → null
next = cur.next  next → 3 → 4 → 5 → null
cur.next = prev  cur  → 2 → 1 → null
prev = cur       prev → 2 → 1 → null
cur = next       cur  → 3 → 4 → 5 → null
```

Đảo phép gán 1 và 2 thì mũi tên `2 → 3` bị ghi đè trước khi được lưu: ba node `3 → 4 → 5` mất luôn.

## Tính đúng đắn {#correctness}

**Bất biến.** Trước lần lặp thứ `k` (0 ≤ k ≤ n): `prev` là đầu của list `v_(k-1) → … → v_0 → null` (prefix đã xử lý, theo chiều ngược); `cur = v_k` là đầu của `v_k → … → v_(n-1) → null`, chưa bị sửa; hai list rời nhau và gộp lại đủ `n` node. Quy ước `v_n = null`.

- **Khởi tạo** (`k = 0`): `prev = null` là list rỗng (đảo ngược của prefix rỗng); `cur = head = v_0` là cả list.
- **Duy trì.** Lần lặp `k` lưu `next = v_(k+1)`, rồi gán `v_k.next = prev`: `v_k` thành đầu của `v_k → v_(k-1) → … → v_0 → null`. Gán `prev = v_k`, `cur = v_(k+1)`. Phần chưa xử lý mất đúng node đầu và không bị sửa gì khác: bất biến đúng với `k + 1`.
- **Kết thúc.** Mỗi lần lặp `cur` tiến một node trên list ban đầu, list hữu hạn và không có cycle, nên sau đúng `n` lần lặp `cur = v_n = null` và vòng lặp dừng. Khi đó `prev` là đầu của `v_(n-1) → … → v_0 → null`: cả list đã đảo.

Vì vậy hàm trả về `prev`, không phải `head` (lúc này `head = v_0` là node **cuối**, `v_0.next = null`) và không phải `cur` (đã là `null`).

## Độ phức tạp {#complexity}

- **Time.** Đúng `n` lần lặp, mỗi lần bốn phép gán: **Θ(n)**.
- **Space.** Ba biến pointer: **O(1)** extra space. Bản đệ quy (ở Bài mẫu) dùng call stack sâu `n` lớp: O(n).

| Cách | Time | Extra space |
| --- | --- | --- |
| Chép giá trị ra array rồi ghi ngược | Θ(n) | O(n) |
| Swap giá trị theo vị trí | Θ(n²) | O(1) |
| Đệ quy | Θ(n) | O(n) call stack |
| Nối lại in-place với `prev`, `cur` | Θ(n) | O(1) |

## Các dạng {#variants}

Mọi dạng đều là chuỗi phép gán `next`. Hai công cụ dùng lại khắp nơi: **dummy node** (một node giả đứng trước `head`, để node nào cũng có node đứng trước; trả về `dummy.next`) và quy tắc **muốn sửa `x` thì cầm node đứng trước `x`**.

### In-place Reversal {#reverse}

**Dấu hiệu:** đảo cả list, một đoạn vị trí `[left, right]`, hoặc từng nhóm k node.

**Khác template:** với một đoạn, giữ `before` là node đứng ngay trước đoạn (dùng dummy để `left = 1` không phải xét riêng), rồi lặp lại "lấy node ngay sau `tail` chèn lên đầu đoạn":

```java
ListNode dummy = new ListNode(0, head), before = dummy;
for (int i = 1; i < left; i++) before = before.next;
ListNode tail = before.next;                       // first node of the range, ends up last
for (int i = left; i < right; i++) {               // move the node after tail to the front
    ListNode moved = tail.next;
    tail.next = moved.next;
    moved.next = before.next;
    before.next = moved;
}
return dummy.next;
```

```text
                 before  tail  list (từ dummy.next)
đầu              1       2     1 → 2 → 3 → 4 → 5
i = 2, chuyển 3  1       2     1 → 3 → 2 → 4 → 5
i = 3, chuyển 4  1       2     1 → 4 → 3 → 2 → 5
```

Reverse Nodes in k-Group lặp đúng thao tác đó cho từng nhóm: trước mỗi nhóm kiểm tra còn đủ k node (thiếu thì giữ nguyên), đảo xong thì `before = tail`. `1 → 2 → 3 → 4 → 5` với k = 2 thành `2 → 1 → 4 → 3 → 5`.

### Dummy Head + Tail {#merge}

**Dấu hiệu:** dựng một list kết quả từ một hay hai list: merge hai sorted list, cộng hai số lưu từng chữ số, chia list thành hai phần theo giá trị.

**Khác template:** không đảo gì; giữ `dummy` và pointer `tail` chỉ node cuối của kết quả, mỗi bước nối một node vào sau `tail`. Merge Two Sorted Lists với `1 → 3 → 5` và `2 → 3 → 4` (bằng nhau thì lấy bên `a`):

```text
a                 b                 lấy    kết quả (từ dummy.next)
1 → 3 → 5 → null  2 → 3 → 4 → null  1 (a)  1
3 → 5 → null      2 → 3 → 4 → null  2 (b)  1 → 2
3 → 5 → null      3 → 4 → null      3 (a)  1 → 2 → 3
5 → null          3 → 4 → null      3 (b)  1 → 2 → 3 → 3
5 → null          4 → null          4 (b)  1 → 2 → 3 → 3 → 4
5 → null          null              nối    1 → 2 → 3 → 3 → 4 → 5
```

Hết một list thì nối nguyên phần còn lại của list kia vào `tail`. Add Two Numbers chạy tiếp khi còn `a`, `b` **hoặc** `carry`. Partition List dựng hai list bằng hai dummy rồi nối lại; phải gán `high.next = null`, nếu không node cuối vẫn trỏ vào giữa list cũ và tạo cycle.

### Delete / Insert at Predecessor {#delete-insert}

**Dấu hiệu:** xoá node theo điều kiện (trùng giá trị, bằng `val`), chèn node vào đúng chỗ trong sorted list, thao tác có thể chạm vào `head`.

**Khác template:** pointer chạy là **node đứng trước** node đang xét. Xoá thì `prev.next = prev.next.next` và **đứng yên** (node mới sau `prev` cũng cần xét); không xoá thì mới tiến. Remove Duplicates from Sorted List II xoá mọi giá trị lặp, kể cả ở `head`, nên cần dummy:

```java
ListNode dummy = new ListNode(0, head), prev = dummy;   // prev: last node kept
while (prev.next != null) {
    ListNode cur = prev.next;
    if (cur.next != null && cur.next.val == cur.val) {
        int v = cur.val;
        while (prev.next != null && prev.next.val == v) prev.next = prev.next.next;
    } else prev = cur;
}
return dummy.next;
```

`1 → 2 → 3 → 3 → 4 → 4 → 5` thành `1 → 2 → 5`; `1 → 1 → 1 → 2 → 3` thành `2 → 3`. Doubly linked list chèn một node phải sửa **bốn** pointer: `next`, `prev` của node mới và của hai node hai bên.

### Gap Pointers {#gap}

**Dấu hiệu:** node thứ n **tính từ cuối**, trong một lượt duyệt, không biết trước độ dài.

**Khác template:** hai pointer cùng tốc độ, cách nhau đúng n node. Remove Nth Node From End of List, xoá node thứ 2 từ cuối của `1 → 2 → 3 → 4 → 5`: `lead` đi trước n bước từ dummy, rồi cả hai cùng đi tới khi `lead` là node cuối.

```text
                 lead  lag
lead đi trước 1  1     dummy
lead đi trước 2  2     dummy
cùng đi          3     1
cùng đi          4     2
cùng đi          5     3

lead.next = null → dừng; lag = 3 đứng ngay trước node cần xoá
```

`lag.next = lag.next.next` bỏ node 4, còn `1 → 2 → 3 → 5`. Cả hai xuất phát từ dummy nên xoá được cả `head` (`[1]`, n = 1 cho list rỗng). Rotate List: đếm độ dài `n`, lấy `k % n`, node cuối mới là node thứ `n - k` từ đầu; nối node cuối cũ về `head` rồi cắt.

### Composite Rewiring {#combine}

**Dấu hiệu:** biến đổi cần nhiều bước: xen kẽ nửa đầu với nửa sau đã đảo, deep copy node có pointer phụ, sort list.

**Khác template:** ghép các thao tác ở trên. Reorder List (`1 → 2 → 3 → 4 → 5` thành `1 → 5 → 2 → 4 → 3`) = tìm middle node bằng Fast & Slow (pattern ngay sau pattern này) + **cắt** `mid.next = null` + đảo nửa sau + xen kẽ. Copy List with Random Pointer: chèn bản sao ngay sau mỗi node gốc, gán `copy.random = orig.random.next`, rồi tách hai list (O(1) extra space), hoặc dùng `HashMap` node gốc → bản sao (O(n)). Sort List: merge sort: cắt đôi ở middle node, sort hai nửa, merge bằng dạng Dummy Head + Tail; O(n log n) time.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Đảo cả list, đoạn `[left, right]`, từng nhóm k node | In-place Reversal |
| Dựng list kết quả: merge, cộng số từng chữ số, chia theo giá trị | Dummy Head + Tail |
| Xoá theo điều kiện, chèn vào sorted list, có thể chạm `head` | Delete / Insert at Predecessor |
| Node thứ n từ cuối, xoay list k bước | Gap Pointers |
| Xen kẽ hai nửa, deep copy, sort list | Composite Rewiring |
| Input là `ListNode head`, đề đòi O(1) extra space | Nghĩ tới pattern này |

| Pattern dễ nhầm | Khi nào dùng | Vì sao cái kia sai |
| --- | --- | --- |
| Linked list rewiring (pattern này) | trọng tâm là **sửa `next`** đúng thứ tự | Fast & Slow chỉ đọc list, không nối lại gì |
| Fast & Slow Pointers | tìm middle node, phát hiện cycle: hai pointer **khác tốc độ** | Gap Pointers cùng tốc độ, chỉ cho vị trí tính từ cuối |
| Two Pointers trên array | truy cập theo index O(1), duyệt từ hai đầu | Linked list không đi lùi được và không có index: hai đầu chỉ làm được sau khi đảo nửa sau |

## Lỗi thường gặp {#pitfalls}

- **Mất phần còn lại của list.** Nguyên nhân: gán `cur.next = prev` trước khi lưu `cur.next`. Sửa: luôn lưu `next` trước (Reverse Linked List).
- **NullPointerException hoặc sai khi thao tác ngay tại `head`.** Nguyên nhân: không dùng dummy, quên trường hợp `left = 1` hay node cần xoá là `head`. Sửa: dummy trước `head`, trả về `dummy.next` (Reverse Linked List II, Remove Nth Node From End of List).
- **Nhóm cuối bị đảo dù thiếu node.** Nguyên nhân: không kiểm tra còn đủ k node. Sửa: đi thử k bước trước khi đảo (Reverse Nodes in k-Group).
- **Vòng lặp chạy mãi khi xen kẽ.** Nguyên nhân: quên cắt `mid.next = null` hay `high.next = null`, list cũ còn trỏ vào giữa và tạo cycle. Sửa: cắt trước khi nối (Reorder List, Partition List).
- **Thiếu chữ số cuối.** Nguyên nhân: hết cả hai list mà `carry = 1`. Sửa: điều kiện lặp có `|| carry != 0` (Add Two Numbers).
- **Bỏ sót node trùng thứ ba.** Nguyên nhân: xoá xong lại tiến `prev`. Sửa: chỉ tiến khi không xoá (Remove Duplicates from Sorted List II).

## Tự kiểm tra {#self-check}

```quiz
q: Trong vòng lặp đảo list, nếu viết `cur.next = prev` trước `next = cur.next` thì sao?
- Vẫn đúng vì Java tự lưu pointer cũ
- Mất phần còn lại của list, vì `cur.next` là đường duy nhất tới nó *
- Chỉ sai khi list có số node chẵn
why: Phép gán ghi đè mũi tên tới `v_(k+1)`; không biến nào khác giữ được phần `v_(k+1) → … → null`.
q: Vòng lặp dừng khi `cur == null`. Vì sao trả về `prev`?
- Vì `prev` luôn là node đầu tiên của list ban đầu
- Theo bất biến, `prev` là đầu của phần đã đảo, mà lúc này phần đó là cả list *
- Vì `head` đã bị xoá
why: Khi `cur = null` phần chưa xử lý rỗng; `head` lúc này là node cuối của list mới.
q: Xoá node thứ n tính từ cuối trong một lượt. Vì sao `lead` và `lag` cùng bắt đầu từ dummy?
- Để chạy nhanh hơn
- Để `lag` dừng ở node đứng trước node cần xoá, kể cả khi node đó là `head` *
- Vì list có thể có cycle
why: Muốn xoá `x` phải cầm node đứng trước `x`; dummy là node đứng trước `head`.
q: Đề: dựng list kết quả từ hai sorted list. Dummy node giúp gì?
- Không cần `if` riêng cho node đầu tiên của kết quả *
- Giảm time từ O(n) xuống O(1)
- Tránh phải so sánh giá trị
why: Có dummy thì node đầu tiên được nối vào sau `tail` như mọi node khác; cuối cùng trả về `dummy.next`.
q: Đề đòi đảo các nhóm k node, nhóm cuối thiếu node giữ nguyên. Dạng nào và thêm bước gì?
- Gap Pointers; cho `lead` đi trước k bước
- In-place Reversal; kiểm tra còn đủ k node trước mỗi nhóm *
- Dummy Head + Tail; merge hai nửa
why: Mỗi nhóm là một đoạn cần đảo; đi thử k bước, gặp `null` thì dừng và giữ nguyên phần còn lại.
```

# Thực hành {#practice}

## Bài mẫu: Reverse Linked List {#worked-example}

**Phân tích đề.** Input `head`, 0 tới 5000 node; output `head` của list đã đảo. Follow-up hỏi cả hai cách: lặp và đệ quy.

**Chọn dạng.** In-place Reversal, đảo cả list: dùng nguyên template.

**Dry run** với `1 → 2 → 3 → 4 → 5`, ghi `prev` và `cur` sau mỗi lần lặp:

```text
lần lặp  đã đảo (từ prev)          chưa đảo (từ cur)
đầu      null                      1 → 2 → 3 → 4 → 5 → null
1        1 → null                  2 → 3 → 4 → 5 → null
2        2 → 1 → null              3 → 4 → 5 → null
3        3 → 2 → 1 → null          4 → 5 → null
4        4 → 3 → 2 → 1 → null      5 → null
5        5 → 4 → 3 → 2 → 1 → null  null

cur = null → trả về prev = 5
```

Mỗi dòng là bất biến ở một thời điểm: hai list rời nhau, gộp lại đủ 5 node.

**Code.** Bản lặp là template ở phần Thuật toán. Bản đệ quy: đảo phần sau `head` trước, rồi cho node kế tiếp trỏ ngược về `head`:

```java
ListNode reverseRec(ListNode head) {
    if (head == null || head.next == null) return head;   // 0 or 1 node: already reversed
    ListNode newHead = reverseRec(head.next);              // reverse the rest
    head.next.next = head;                                 // the old next now points back
    head.next = null;                                      // head becomes the tail
    return newHead;
}
```

**Độ phức tạp.** Bản lặp Θ(n) time, O(1) space. Bản đệ quy Θ(n) time, O(n) call stack; với 5000 node vẫn an toàn, nhưng list cỡ 10⁵ node có thể StackOverflowError.

**Edge case.**

- `head = null`: vòng lặp không chạy, trả về `null`.
- Một node: một lần lặp, `1.next = null`, trả về chính nó.
- Hai node `1 → 2`: sau hai lần lặp có `2 → 1 → null`; nếu quên `head.next = null` trong bản đệ quy thì `1` và `2` trỏ vào nhau thành cycle.

## Luyện template {#template-drill}

```parsons
title: Reverse a linked list in place
---
ListNode reverseList(ListNode head) {
    ListNode prev = null;
    ListNode cur = head;
    while (cur != null) {
        ListNode next = cur.next;    // @key
        cur.next = prev;             // @key
        prev = cur;                  // @key
        cur = next;
    }
    return prev;                     // @key
}
```

## Tài liệu tham khảo {#references}

- CLRS (Cormen, Leiserson, Rivest, Stein), Introduction to Algorithms, 3rd ed., chương 10 "Elementary Data Structures", mục 10.2 "Linked lists": singly và doubly linked list, sentinel (cùng ý với dummy node).
- Sedgewick, Wayne, Algorithms, 4th ed., mục 1.3 "Bags, Queues, and Stacks", phần linked lists: chèn, xoá ở đầu và cuối, duyệt list.
- [Tech Interview Handbook: Linked list](https://www.techinterviewhandbook.org/algorithms/linked-list/)
- [VisuAlgo: Linked List, Stack, Queue, Deque](https://visualgo.net/en/list)
- [LeetCode tag: Linked List](https://leetcode.com/problem-list/linked-list/)
