# Lý thuyết {#theory}

## Bài toán {#problem}

**Queue** là một abstract data type giữ một dãy phần tử, thêm ở **cuối** (back) và lấy ra ở **đầu** (front). Phần tử vào trước ra trước: FIFO (first in, first out).

| Thao tác | Ý nghĩa | Java (`Deque<Integer> q = new ArrayDeque<>()`) | Time |
| --- | --- | --- | --- |
| enqueue(x) | thêm `x` vào cuối | `q.addLast(x)` hoặc `q.offer(x)` | O(1) amortized |
| dequeue() | lấy ra và bỏ phần tử đầu | `q.pollFirst()` hoặc `q.poll()` | O(1) |
| front() | xem phần tử đầu, không bỏ | `q.peekFirst()` hoặc `q.peek()` | O(1) |
| size(), isEmpty() | số phần tử, rỗng không | `q.size()`, `q.isEmpty()` | O(1) |

`ArrayDeque` là một circular array tự mở rộng khi đầy; `poll` và `peek` trả về `null` khi queue rỗng, còn `remove` và `element` ném exception. Đừng dùng `ArrayList.remove(0)` làm dequeue: lệnh đó dời mọi phần tử còn lại, tốn O(n).

Pattern Queue giải lớp bài mà phần tử **tới theo thời gian** và được xử lý **theo thứ tự tới**; ở mọi thời điểm, các phần tử còn "có hiệu lực" là một đoạn liên tiếp của thứ tự tới, cũ nhất ở đầu. Bài gốc dùng suốt phần lý thuyết:

**Number of Recent Calls.** Các lời gọi `ping(t)` tới với `t` tăng ngặt (1 ≤ t ≤ 10⁹, tối đa 10⁴ lời gọi). Sau mỗi lời gọi, trả về số lời gọi có thời điểm nằm trong đoạn `[t - 3000, t]`, tính cả lời gọi vừa tới.

Ký hiệu dùng suốt bài:

- `t_1 < t_2 < … < t_m` là các thời điểm theo thứ tự tới; `W = 3000` là độ dài window.
- Lời gọi `j` **còn hiệu lực** ở lần gọi `i` khi `j ≤ i` và `t_j ≥ t_i - W`. Đáp án lần gọi `i` là `count(i)`, số lời gọi còn hiệu lực.
- `Q` là queue, viết từ đầu sang cuối: `Q = [100, 3001]` nghĩa là 100 ở đầu.

Ví dụ: các thời điểm `1, 100, 3001, 3002` cho đáp án `1, 2, 3, 3`. Ở lần cuối, window là `[2, 3002]`, nên lời gọi lúc 1 đã hết hiệu lực.

## Ý tưởng {#idea}

**Brute force.** Lưu mọi thời điểm vào một list; mỗi lần gọi, đếm lại các phần tử thuộc `[t - W, t]`. Lần gọi thứ `i` tốn O(i), cả `m` lần tốn **Θ(m²)**, và list giữ mãi mọi thời điểm dù chúng đã vô dụng.

**Phần bị thừa.** Vì `t` tăng ngặt, ngưỡng `t - W` không bao giờ giảm: một lời gọi đã hết hiệu lực thì hết **mãi mãi**. Đếm lại nó ở mọi lần gọi sau là thừa.

**Quan sát then chốt.** Các lời gọi hết hiệu lực luôn là những lời gọi **cũ nhất**, tức một prefix của thứ tự tới. Vậy chúng rời khỏi tập "còn hiệu lực" từ **đầu**, còn lời gọi mới vào ở **cuối**: đúng hành vi của queue. Mỗi lần gọi, thêm `t` vào cuối rồi bỏ ở đầu tới khi phần tử đầu còn hiệu lực; số phần tử trong queue là đáp án.

```text
t     ngưỡng t - 3000  bỏ ở đầu  Q sau bước          đáp án
1     -2999            —         [1]                 1
100   -2900            —         [1, 100]            2
3001  1                —         [1, 100, 3001]      3
3002  2                1         [100, 3001, 3002]   3
```

## Thuật toán {#algorithm}

1. Tạo queue rỗng `Q`.
2. Khi `ping(t)` tới: thêm `t` vào cuối `Q`.
3. Trong khi phần tử đầu của `Q` nhỏ hơn `t - W`: bỏ nó.
4. Trả về `Q.size()`.

```java
class RecentCounter {
    static final int W = 3000;                         // window length
    private final Deque<Integer> q = new ArrayDeque<>(); // timestamps in [t - W, t], oldest first

    int ping(int t) {
        q.addLast(t);                                  // the newest call is always inside
        while (q.peekFirst() < t - W) q.pollFirst();   // expired calls form a prefix
        return q.size();
    }
}
```

Khung chung của pattern: phần tử mới vào ở **cuối**, phần tử hết vai trò ra ở **đầu**, và điều kiện "hết vai trò" chỉ cần xét ở đầu vì thứ tự tới cũng là thứ tự hết hạn.

## Tính đúng đắn {#correctness}

**Bất biến.** Sau khi `ping(t_i)` trả về, `Q` chứa đúng các `t_j` còn hiệu lực ở lần gọi `i`, theo thứ tự tăng dần từ đầu tới cuối.

- **Khởi tạo.** Trước lời gọi đầu tiên, `Q` rỗng và chưa có lời gọi nào.
- **Duy trì.** Giả sử bất biến đúng sau lần gọi `i - 1`. Vì `t_i > t_(i-1)`, ngưỡng mới `t_i - W` lớn hơn ngưỡng cũ: mọi `j < i` còn hiệu lực ở lần `i` cũng còn hiệu lực ở lần `i - 1`, nên đã nằm trong `Q`. Thêm `t_i` vào cuối giữ thứ tự tăng dần (`t_i` lớn nhất). Vì `Q` tăng dần, các phần tử nhỏ hơn `t_i - W` là một prefix của `Q`; vòng `while` bỏ đúng prefix đó và dừng ở phần tử đầu tiên còn hiệu lực.
- **Kết thúc.** `Q.size()` là số lời gọi còn hiệu lực, tức `count(i)`.

Vòng `while` không bao giờ làm rỗng `Q`: `t_i` vừa thêm luôn thoả `t_i ≥ t_i - W`. Nhờ vậy `q.peekFirst()` không bao giờ trả về `null` ở đây; trong bài khác, phải kiểm tra `isEmpty()` trước.

## Độ phức tạp {#complexity}

- **Time.** Mỗi thời điểm được thêm vào `Q` đúng một lần và bỏ ra nhiều nhất một lần. Vậy `m` lần gọi tốn tổng **O(m)**: **amortized O(1)** mỗi lần gọi (aggregate method), dù một lần gọi riêng lẻ có thể bỏ nhiều phần tử.
- **Space.** `Q` chỉ giữ các thời điểm trong một window dài `W`; các thời điểm là số nguyên tăng ngặt nên `Q` có nhiều nhất `W + 1` phần tử: **O(min(m, W))**.

| Cách | Time cho m lần gọi | Space |
| --- | --- | --- |
| List mọi thời điểm, đếm lại mỗi lần | Θ(m²) | O(m), không bao giờ giảm |
| List mọi thời điểm + Binary Search ngưỡng | O(m log m) | O(m), không bao giờ giảm |
| Queue | O(m) | O(min(m, W)) |

## Các dạng {#variants}

Mỗi dạng giữ khung "vào ở cuối, ra ở đầu", chỉ đổi **khi nào một phần tử ra** và **ra rồi làm gì**.

### Stream Window {#stream-window}

**Dấu hiệu:** dữ liệu tới theo dòng (stream); đề hỏi về "k giây gần nhất", "trung bình của `size` giá trị gần nhất", hoặc một tác động **hết hiệu lực** sau k bước.

**Khác template:** điều kiện ra có thể theo số lượng thay vì thời gian, và thường giữ thêm một giá trị gộp. Moving Average from Data Stream giữ tổng:

```java
q.addLast(val);
sum += val;
if (q.size() > size) sum -= q.pollFirst();   // the oldest value leaves the window
return (double) sum / q.size();
```

Với `size = 3` và dãy `1, 10, 3, 5`, kết quả là `1.0, 5.5, 4.666…, 6.0`.

Minimum Number of K Consecutive Bit Flips đi xa hơn: queue giữ **vị trí bắt đầu** của các lần lật còn phủ tới `i`. Lần lật bắt đầu ở `j` hết tác dụng khi `j ≤ i - k`, nên bỏ ở đầu. Bit hiện tại là `(nums[i] + Q.size()) % 2`; nếu nó là 0 thì bắt buộc lật đoạn bắt đầu ở `i` (không lần lật nào sau `i` chạm được tới `i` nữa). Với `nums = [0,0,0,1,0,1,1,0]`, `k = 3`:

```text
i  nums[i]  bỏ ở đầu  bit hiện tại  việc làm   Q        số lần lật
0  0        —         0             lật ở 0    [0]      1
1  0        —         1             —          [0]      1
2  0        —         1             —          [0]      1
3  1        0         1             —          []       1
4  0        —         0             lật ở 4    [4]      2
5  1        —         0             lật ở 5    [4, 5]   3
6  1        —         1             —          [4, 5]   3
7  0        4         1             —          [5]      3
```

Đáp án 3, O(n) time thay vì O(n·k) nếu lật thật từng bit.

### Round-robin Simulation {#simulation}

**Dấu hiệu:** người hay vật đứng thành vòng hoặc hàng; mỗi lượt người đầu hành động rồi **quay xuống cuối** hoặc bị loại; quân bài chuyển xuống đáy bộ bài.

**Khác template:** không có điều kiện hết hạn; mỗi bước `pollFirst()` rồi, tuỳ luật, `addLast()` lại. Find the Winner of the Circular Game với `n = 5`, `k = 2`: chuyển `k - 1` người đầu xuống cuối, người tiếp theo bị loại.

```text
Q trước lượt     chuyển xuống cuối  bị loại  Q sau lượt
[1, 2, 3, 4, 5]  1                  2        [3, 4, 5, 1]
[3, 4, 5, 1]     3                  4        [5, 1, 3]
[5, 1, 3]        5                  1        [3, 5]
[3, 5]           3                  5        [3]
```

Người thắng là 3, mô phỏng tốn O(n·k). Dota2 Senate dùng hai queue chứa index của hai phe: so hai đầu, ai index nhỏ hơn hành động trước, cấm người kia và quay lại cuối queue với index `+ n` (lượt sau). Reveal Cards In Increasing Order chạy mô phỏng ngược trên queue các **vị trí**: lá nhỏ nhất vào vị trí lật đầu tiên, vị trí kế tiếp chuyển xuống cuối, cứ thế; `[17,13,11,2,3,5,7]` cho `[2,13,3,11,5,17,7]`.

### Circular Buffer {#circular-buffer}

**Dấu hiệu:** "design circular queue / deque", sức chứa cố định `k`, dùng lại các ô đã giải phóng.

**Khác template:** tự cài queue bằng array `a[0..k-1]`, chỉ số `head` của phần tử đầu và số phần tử `size`. Phần tử thứ `j` (đếm từ 0) nằm ở `a[(head + j) % k]`, nên ô trống kế tiếp là `(head + size) % k`.

```java
boolean enQueue(int x) {
    if (size == a.length) return false;
    a[(head + size) % a.length] = x;               // the slot after the back, wrapping round
    size++;
    return true;
}
boolean deQueue() {
    if (size == 0) return false;
    head = (head + 1) % a.length;
    size--;
    return true;
}
int Rear() { return size == 0 ? -1 : a[(head + size - 1) % a.length]; }
```

Giữ `size` thay vì chỉ `head` và `tail`: khi `head == tail` thì không phân biệt được rỗng với đầy. Với `k = 3`: thêm 1, 2, 3 thành công, thêm 4 thất bại (đầy), bỏ một phần tử (`head` thành 1), thêm 4 vào ô `a[0]`: `Rear()` trả về 4. Deque thêm được ở đầu: `head = (head - 1 + k) % k`; phải cộng `k` vì `%` trong Java giữ dấu của số bị chia. Design Front Middle Back Queue dùng hai deque, giữ nửa trước dài bằng hoặc hơn nửa sau đúng một phần tử.

### BFS {#bfs}

**Dấu hiệu:** số bước ít nhất trên graph hay grid không có trọng số; duyệt tree "level by level".

**Khác template:** queue giữ các vertex đã được chạm tới mà chưa xử lý; lấy ở đầu, thêm các neighbor chưa thăm vào cuối, **đánh dấu đã thăm ngay lúc thêm**. FIFO bảo đảm vertex ra khỏi queue theo khoảng cách không giảm. Duyệt theo level: chụp `size = q.size()` trước, rồi lấy đúng `size` phần tử, đó là cả một level. Dạng này được giảng kỹ trong pattern Tree BFS.

```viz
scene: queue-bfs-grid
input: S..#./##.#./...../.###E
predict: true
```

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Stream, "trong k giây / k phần tử gần nhất", tác động hết hạn sau k bước | Stream Window |
| Vòng người, "người đầu xuống cuối", quân bài chuyển xuống đáy | Round-robin Simulation |
| "Design circular queue/deque", sức chứa cố định | Circular Buffer |
| Ít bước nhất, không trọng số; level by level | BFS |
| Xử lý theo đúng thứ tự tới | Queue nói chung (FIFO) |

| Data structure dễ nhầm | Khi nào dùng | Vì sao cái kia sai |
| --- | --- | --- |
| Queue (FIFO) | phần tử **cũ nhất** ra trước | Stack trả ra phần tử mới nhất: BFS bằng stack thành DFS, mất tính "ngắn nhất" |
| Stack (LIFO) | việc **mới nhất** phải giải quyết trước (ngoặc, undo) | Queue trả ra việc cũ nhất, khớp sai cặp |
| Monotonic Deque | cần **max/min** của window, phải bỏ phần tử ở **cả hai đầu** | Queue thường chỉ bỏ ở đầu, không biết max; xem pattern Monotonic Stack / Queue |
| Heap (priority queue) | phần tử ra theo **độ ưu tiên**, không theo thứ tự tới | Queue thường bỏ qua độ ưu tiên; heap thì tốn O(log n) mỗi thao tác thay vì O(1) |

## Lỗi thường gặp {#pitfalls}

- **NullPointerException ở `q.peekFirst() < x`.** Nguyên nhân: queue rỗng nên `peekFirst()` trả về `null`, unboxing sang `int` ném lỗi. Sửa: kiểm tra `!q.isEmpty()` trước, như `if (!flips.isEmpty() && flips.peekFirst() <= i - k)` (Minimum Number of K Consecutive Bit Flips).
- **Time Limit Exceeded với `ArrayList.remove(0)`.** Nguyên nhân: mỗi lần bỏ đầu dời cả list, O(n). Sửa: `ArrayDeque` (Number of Recent Calls).
- **Tổng bị tràn số.** Nguyên nhân: cộng nhiều `int` lớn vào biến `int`. Sửa: dùng `long` cho tổng (Moving Average from Data Stream).
- **Rỗng và đầy trông giống nhau, `Rear()` sai.** Nguyên nhân: chỉ giữ `head`, `tail`, hoặc tính ô cuối là `(head + size) % k`. Sửa: giữ `size`, ô cuối là `(head + size - 1) % k`; lùi `head` dùng `(head - 1 + k) % k` (Design Circular Queue, Design Circular Deque).
- **Một vertex vào queue nhiều lần.** Nguyên nhân: đánh dấu đã thăm lúc lấy ra thay vì lúc thêm. Sửa: đánh dấu ngay khi `addLast` (Binary Tree Level Order Traversal và mọi bài BFS).
- **Level bị trộn vào nhau.** Nguyên nhân: viết `for (int i = 0; i < q.size(); i++)` trong khi đang thêm vào `q`. Sửa: chụp `int size = q.size()` trước vòng `for` (Binary Tree Level Order Traversal).

## Tự kiểm tra {#self-check}

```quiz
q: Trong Number of Recent Calls, vì sao chỉ cần bỏ phần tử ở **đầu** queue?
- Vì queue chỉ cho bỏ ở đầu
- Vì `t` tăng ngặt nên lời gọi hết hiệu lực luôn là các lời gọi cũ nhất *
- Vì window luôn chứa đúng 3000 phần tử
why: Ngưỡng `t - 3000` không giảm, nên tập hết hiệu lực là một prefix của thứ tự tới, nằm ở đầu queue.
q: `m` lần `ping`, có lần phải bỏ cả trăm phần tử. Tổng time là bao nhiêu?
- O(m²)
- O(m log m)
- O(m) *
why: Mỗi thời điểm vào queue một lần và ra nhiều nhất một lần, tổng số lần bỏ không vượt quá `m`: amortized O(1) mỗi lần gọi.
q: Circular queue sức chứa `k`, giữ `head` và `size`. Phần tử ở cuối nằm ở ô nào?
- `a[(head + size) % k]`
- `a[(head + size - 1) % k]` *
- `a[size - 1]`
why: Phần tử thứ `j` nằm ở `(head + j) % k`; phần tử cuối có `j = size - 1`. Ô `(head + size) % k` là ô trống kế tiếp.
q: Đề cho n người đứng thành vòng, đếm tới người thứ k thì người đó rời vòng, hỏi ai còn lại. Dạng nào?
- Stream Window
- Round-robin Simulation *
- Monotonic Deque
why: Mỗi lượt người đầu được đếm qua thì quay xuống cuối, người thứ k bị loại: pollFirst rồi addLast, đúng mô phỏng vòng tròn.
q: Cần max của mọi window dài k trên một array. Queue thường có đủ không?
- Đủ: lấy max của cả queue mỗi bước
- Không: cần Monotonic Deque, bỏ phần tử ở cả hai đầu *
- Không: phải sort mỗi window
why: Lấy max của cả queue tốn O(k) mỗi bước. Monotonic Deque bỏ ở cuối những phần tử không bao giờ là max nữa, nên max luôn ở đầu, O(n) tổng cộng.
```

# Thực hành {#practice}

## Bài mẫu: Number of Recent Calls {#worked-example}

**Phân tích đề.** Class `RecentCounter` có một method `ping(t)`; `t` tăng ngặt; mỗi lần gọi trả về số lời gọi trong `[t - 3000, t]`, tính cả hai đầu mút. Tối đa 10⁴ lời gọi.

**Chọn dạng.** Dữ liệu tới theo dòng, mỗi phần tử hết hiệu lực sau 3000 đơn vị thời gian: Stream Window, dùng nguyên template.

**Dry run** với `1, 100, 3001, 3002, 3101, 7000`:

```text
t     ngưỡng  bỏ ở đầu          Q sau bước            đáp án
1     -2999   —                 [1]                   1
100   -2900   —                 [1, 100]              2
3001  1       —                 [1, 100, 3001]        3
3002  2       1                 [100, 3001, 3002]     3
3101  101     100               [3001, 3002, 3101]    3
7000  4000    3001, 3002, 3101  [7000]                1
```

Lần gọi lúc 3001 vẫn đếm lời gọi lúc 1, vì `1 ≥ 3001 - 3000`: đầu mút trái **được tính**, nên điều kiện bỏ là `< t - W`, không phải `≤`. Lần gọi lúc 7000 bỏ ba phần tử một lúc, nhưng mỗi phần tử chỉ bị bỏ một lần trong cả đời của nó.

**Code.**

```java
class RecentCounter {
    private final Deque<Integer> q = new ArrayDeque<>();

    public int ping(int t) {
        q.addLast(t);
        while (q.peekFirst() < t - 3000) q.pollFirst();   // left end t - 3000 still counts
        return q.size();
    }
}
```

**Độ phức tạp.** O(1) amortized mỗi lần gọi, O(m) tổng cộng; space O(min(m, 3001)).

**Edge case.**

- Lời gọi đầu tiên: queue chỉ có `t`, trả về 1.
- Hai lời gọi cách nhau đúng 3000: vẫn tính cả hai (đầu mút trái được tính).
- Khoảng trống dài (3101 → 7000): bỏ nhiều phần tử trong một lần, vẫn đúng và vẫn amortized O(1).
- `peekFirst()` không bao giờ là `null` vì `t` vừa thêm luôn còn hiệu lực.

## Luyện template {#template-drill}

```parsons
title: Time window over a stream (queue of timestamps)
---
class RecentCounter {
    static final int W = 3000;
    private final Deque<Integer> q = new ArrayDeque<>();

    int ping(int t) {
        q.addLast(t);                                  // @key
        while (q.peekFirst() < t - W) {                // @key
            q.pollFirst();                             // @key
        }
        return q.size();                               // @key
    }
}
```

## Tài liệu tham khảo {#references}

- CLRS (Cormen, Leiserson, Rivest, Stein), Introduction to Algorithms, 3rd ed., chương 10 "Elementary Data Structures", mục 10.1 "Stacks and queues" (queue cài bằng array vòng với `head` và `tail`); chương 22 "Elementary Graph Algorithms", mục 22.2 "Breadth-first search".
- Sedgewick, Wayne, Algorithms, 4th ed., mục 1.3 "Bags, Queues, and Stacks"; mục 4.1 "Undirected Graphs" (BFS).
- [Java 21: ArrayDeque](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayDeque.html)
- [VisuAlgo: Queue and Deque](https://visualgo.net/en/list)
