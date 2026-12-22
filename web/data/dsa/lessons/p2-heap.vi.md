# Lý thuyết {#theory}

## Bài toán {#problem}

**Selection problem (Top-K).** Input là một dãy `a[0..n-1]` gồm `n` số, có thể có duplicate, và một số nguyên `k` với `1 ≤ k ≤ n`. Output là một trong hai thứ:

- **top-k**: multiset `k` phần tử lớn nhất của `a` (các phần tử bằng nhau tính riêng);
- **phần tử lớn thứ k**: phần tử nhỏ nhất của top-k, tức phần tử ở index `n - k` khi sort `a` tăng dần.

Ở bản **stream** (online), phần tử đến lần lượt `a[0], a[1], ...`; sau mỗi `a[t]` phải trả lời ngay cho prefix `a[0..t]`, không biết trước phần tử sau.

| Ký hiệu | Nghĩa |
| --- | --- |
| `n` | số phần tử của input (với stream: số phần tử đã đến) |
| `k` | số phần tử cần giữ |
| `H` | heap đang dùng |
| `top_k(t)` | multiset `k` phần tử lớn nhất của prefix `a[0..t]` |

Số phần tử của `H` viết là `|H|` (trong Java: `heap.size()`).

**Ví dụ.** `a = [7, 2, 9, 4, 1, 8, 5]`, `k = 3`. Sort tăng: `1 2 4 5 7 8 9`. Top-3 là `{7, 8, 9}`; phần tử lớn thứ 3 là `7` (index `n - k = 4`).

**Priority queue.** Là một abstract data type giữ một tập phần tử so sánh được, với ba thao tác: `insert(x)`, `peek()` (xem phần tử nhỏ nhất) và `extractMin()` (lấy phần tử nhỏ nhất ra). Trong Java đó là `PriorityQueue<E>`: `offer`, `peek`, `poll`. Mặc định là min-heap; max-heap thì truyền `Comparator.reverseOrder()`.

**Binary heap** là cách cài đặt chuẩn của priority queue. Heap cỡ `m` là một array `h[0..m-1]`, đọc như một complete binary tree (lấp từng level, từ trái sang phải): node ở index `i` có child ở `2i + 1` và `2i + 2` (nếu nhỏ hơn `m`), parent ở `(i - 1) / 2` (chia nguyên). Min-heap thoả **heap property**:

> với mọi `i` từ `1` tới `m - 1`: `h[(i - 1) / 2] ≤ h[i]` (parent không lớn hơn child).

Heap property là invariant của data structure này: mọi thao tác phải giữ nó. Đây là heap có được sau khi `offer` lần lượt 5, 3, 7, 1, 4, 2:

```text
        1              index:  0  1  2  3  4  5
      /   \            h:      1  3  2  5  4  7
     3     2
    / \   /            child của index 1 (số 3): index 3 (số 5), index 4 (số 4)
   5   4 7             parent của index 5 (số 7): index (5 - 1) / 2 = 2 (số 2)
```

Array **không** sorted (2 đứng sau 3): heap property chỉ ràng buộc parent với child, không ràng buộc hai node khác nhánh.

## Ý tưởng {#idea}

**Brute force.** Offline: sort cả array rồi lấy `k` phần tử cuối, O(n log n). Stream: sort lại prefix sau mỗi phần tử, tổng Σ O(t log t) = O(n² log n); với n = 10⁵ là khoảng 1,7·10¹¹ phép, gần nửa tiếng ở tốc độ 10⁸ phép mỗi giây. Giữ một sorted array và chèn từng phần tử vào đúng chỗ thì mỗi lần chèn phải dời O(n) phần tử, tổng O(n²).

**Phần thừa.** Sort tạo ra **toàn bộ** thứ tự của `n` phần tử. Câu hỏi chỉ cần hai thông tin: phần tử nào thuộc top-k, và phần tử nhỏ nhất trong top-k. Thứ tự giữa các phần tử ngoài top-k, và cả thứ tự bên trong top-k, không bao giờ được dùng.

**Quan sát then chốt.** Gọi `θ` là phần tử nhỏ nhất của top-k hiện tại: nó là **ngưỡng** để vào top-k. Khi phần tử mới `x` đến:

- `x ≤ θ`: đã có `k` phần tử `≥ x`, nên `x` không cần giữ;
- `x > θ`: `x` vào top-k và `θ` bị đẩy ra.

Phần tử bị đẩy ra không bao giờ quay lại: lúc bị bỏ, đã có `k` phần tử lớn hơn hoặc bằng nó, và các phần tử đến sau chỉ làm số đó tăng thêm. Vậy chỉ cần một data structure giữ đúng `k` phần tử, cho xem ngay phần tử nhỏ nhất và thay được nó nhanh: **min-heap cỡ k**. Mỗi phần tử tốn O(log k) thay vì O(n).

Với `a = [7, 2, 9, 4, 1, 8, 5]`, `k = 3` (heap liệt kê tăng dần cho dễ đọc; phần tử đầu là top):

```text
x   sau offer      |H| > 3?   sau poll     lớn thứ 3
7   [7]            không      [7]          chưa đủ 3 phần tử
2   [2, 7]         không      [2, 7]       chưa đủ 3 phần tử
9   [2, 7, 9]      không      [2, 7, 9]    2
4   [2, 4, 7, 9]   poll 2     [4, 7, 9]    4
1   [1, 4, 7, 9]   poll 1     [4, 7, 9]    4
8   [4, 7, 8, 9]   poll 4     [7, 8, 9]    7
5   [5, 7, 8, 9]   poll 5     [7, 8, 9]    7
```

Hết input, heap là `[7, 8, 9]`: đúng top-3, top của heap là 7.

```viz
scene: heap-top-k
input: 7 2 9 4 1 8 5
k: 3
predict: true
```

## Thuật toán {#algorithm}

### Hai thao tác của binary heap

`offer(x)`:

1. Đặt `x` vào ô `h[m]` (một leaf mới), tăng `m`.
2. **Sift-up**: chừng nào `x` chưa ở root và parent của nó lớn hơn nó, swap `x` với parent.

`poll()`:

1. Lưu `h[0]` (phần tử nhỏ nhất) để trả về.
2. Chuyển leaf cuối `h[m-1]` lên root, giảm `m`.
3. **Sift-down**: gọi `c` là child **nhỏ hơn** của node đang xét; nếu `h[c] < h[i]` thì swap và đi xuống `c`, không thì dừng.

Chạy tay trên heap `[1, 3, 2, 5, 4, 7]` ở trên:

```text
offer(0): h = [1, 3, 2, 5, 4, 7, 0]      0 ở index 6
  i = 6, parent 2 (số 2) > 0  → swap   h = [1, 3, 0, 5, 4, 7, 2]
  i = 2, parent 0 (số 1) > 0  → swap   h = [0, 3, 1, 5, 4, 7, 2]
  i = 0: root                 → dừng   2 lần swap

poll(): trả 0; leaf cuối (số 2) lên root   h = [2, 3, 1, 5, 4, 7]
  i = 0, child 3 và 1, nhỏ hơn là 1 (index 2) < 2 → swap   h = [1, 3, 2, 5, 4, 7]
  i = 2, child duy nhất 7 (index 5) ≥ 2           → dừng
```

```java
// Array-based binary min-heap: h[(i - 1) / 2] <= h[i] for every i > 0
class MinHeap {
    private int[] h = new int[16];
    private int size = 0;

    int peek() { return h[0]; }                          // the root is the minimum

    void offer(int x) {
        if (size == h.length) h = Arrays.copyOf(h, 2 * size);
        h[size] = x;                                     // new leaf at the end
        siftUp(size++);
    }

    int poll() {
        int top = h[0];
        h[0] = h[--size];                                // the last leaf becomes the root
        siftDown(0);
        return top;
    }

    private void siftUp(int i) {
        while (i > 0 && h[(i - 1) / 2] > h[i]) {         // parent larger: move x up
            swap(i, (i - 1) / 2);
            i = (i - 1) / 2;
        }
    }

    private void siftDown(int i) {
        while (true) {
            int l = 2 * i + 1, r = 2 * i + 2, m = i;
            if (l < size && h[l] < h[m]) m = l;          // m = the smallest of i and its children
            if (r < size && h[r] < h[m]) m = r;
            if (m == i) return;                          // both children >= h[i]: done
            swap(i, m);
            i = m;
        }
    }

    private void swap(int a, int b) { int t = h[a]; h[a] = h[b]; h[b] = t; }
}
```

Khi làm bài thì dùng `PriorityQueue`; tự cài `MinHeap` để hiểu vì sao mỗi thao tác là O(log n), và để trả lời khi người phỏng vấn hỏi.

### Top-K

1. Tạo min-heap rỗng `H`.
2. Với mỗi phần tử `x`: `offer(x)`; nếu `|H| > k` thì `poll()` (bỏ phần tử nhỏ nhất trong `k + 1` phần tử).
3. Hết input: `H` là top-k, `peek()` là phần tử lớn thứ k.

```java
// k-th largest of a stream: a min-heap holding the k largest values seen so far
class KthLargest {
    private final int k;
    private final PriorityQueue<Integer> heap = new PriorityQueue<>();   // min-heap

    KthLargest(int k, int[] nums) {
        this.k = k;
        for (int x : nums) add(x);
    }

    int add(int val) {
        heap.offer(val);
        if (heap.size() > k) heap.poll();                // drop the smallest of k + 1
        return heap.peek();                              // the k-th largest so far
    }
}
```

## Tính đúng đắn {#correctness}

### Root là phần tử nhỏ nhất

Với mọi index `i`, đi từ `i` lên parent, rồi parent của parent, ... sẽ tới index 0. Theo heap property, giá trị không tăng dọc đường đi đó, nên `h[0] ≤ h[i]`. Vậy `peek()` đúng khi heap property đúng.

### Sift-up giữ heap property

Sift-up chỉ đụng tới các node trên **đường đi từ leaf mới lên root**. Theo heap property, các giá trị cũ trên đường đi này không giảm khi đi từ root xuống: `v₀ ≤ v₁ ≤ ... ≤ v_d`. Sift-up chèn `x` vào đúng chỗ trong dãy đã sorted này và đẩy mỗi giá trị lớn hơn `x` xuống đúng một level, như một bước của insertion sort. Kiểm tra mọi cặp parent–child bị ảnh hưởng:

- `x` dừng ở vị trí có parent `≤ x` (hoặc ở root): cặp phía trên đúng.
- Child của `x` hoặc là giá trị vừa bị đẩy xuống (lớn hơn `x`), hoặc là child cũ ngoài đường đi, vốn `≥` giá trị cũ ở vị trí đó, mà giá trị cũ đó `> x`.
- Một giá trị `v_j` bị đẩy xuống vị trí của `v_{j+1}`: child ngoài đường đi ở đó vốn `≥ v_{j+1} ≥ v_j`, còn child trên đường đi là `v_{j+1}` hoặc là leaf mới.

Vòng lặp dừng vì `i` giảm ngặt và không nhỏ hơn 0.

### Sift-down giữ heap property

**Invariant** (trước mỗi lần kiểm tra trong vòng `while`): heap property đúng với mọi cặp parent–child, **trừ** có thể hai cặp giữa `i` và child của nó; ngoài ra, parent của `i` (nếu có) `≤` mọi child của `i`.

- **Khởi tạo.** Sau khi đưa leaf cuối lên root, chỉ hai cặp root–child có thể sai; root không có parent.
- **Duy trì.** Gọi `m` là index nhỏ nhất trong ba ô `i`, `2i + 1`, `2i + 2`. Nếu `m ≠ i` thì swap: ô `i` giờ chứa giá trị nhỏ nhất của ba ô nên đúng với cả hai child; parent của `i` `≤` giá trị đó theo phần thứ hai của invariant. Ô `m` nhận giá trị cũ của `i`, có thể lớn hơn child của `m`: chỗ sai có thể có dời xuống `m`. Parent mới của chỗ sai là ô `i`, chứa giá trị cũ của `h[m]`, vốn `≤` mọi child của `m`: phần thứ hai của invariant vẫn đúng.
- **Kết thúc.** Vòng dừng khi `h[i] ≤` cả hai child hoặc `i` là leaf: không còn cặp nào sai. Mỗi vòng `i` xuống một level, nên vòng lặp dừng sau tối đa chiều cao của tree.

Vì vậy phải swap với child **nhỏ hơn**: child đó lên làm parent của child kia, và chỉ khi nó là child nhỏ hơn thì cặp mới này mới đúng.

### Top-K giữ đúng k phần tử lớn nhất

**Invariant:** sau khi xử lý `a[0..t]`, `H` là multiset `min(k, t + 1)` phần tử lớn nhất của `a[0..t]`.

- **Khởi tạo.** Chưa xử lý phần tử nào, `H` rỗng.
- **Duy trì.** Xử lý `x = a[t]`. Nếu trước đó `|H| < k` thì `H` đang chứa mọi phần tử của `a[0..t-1]`; thêm `x` vẫn là mọi phần tử, và chưa vượt `k`. Nếu `|H| = k` thì `H ∪ {x}` có `k + 1` phần tử và chứa `top_k(t)`: một phần tử nằm ngoài `top_k(t-1) ∪ {x}` đã có `k` phần tử của `a[0..t-1]` lớn hơn hoặc bằng nó, nên cũng nằm ngoài `top_k(t)`. Bỏ phần tử nhỏ nhất của `k + 1` phần tử này còn lại đúng `k` phần tử lớn nhất, tức `top_k(t)`.
- **Kết thúc.** Khi `t = n - 1`, `H = top_k(n - 1)`; theo mục trên, `peek()` là phần tử nhỏ nhất của nó, tức phần tử lớn thứ k.

Không bỏ sót đáp án: phần tử bị `poll` có `k` phần tử khác lớn hơn hoặc bằng nó, và số đó không bao giờ giảm khi có thêm phần tử. Nếu có nhiều phần tử bằng nhau ở ngưỡng, bỏ phần tử nào cũng cho cùng một multiset giá trị.

## Độ phức tạp {#complexity}

- Heap `m` phần tử là complete binary tree nên cao `⌊log₂ m⌋`. Sift-up và sift-down làm tối đa một swap mỗi level: **O(log m)**. `peek` đọc ô 0: **O(1)**.
- Top-K: mỗi phần tử một `offer` và nhiều nhất một `poll` trên heap không quá `k + 1` phần tử: O(log k). Tổng **O(n log k)** time, **O(k)** extra space. Với stream: O(log k) mỗi phần tử, đọc đáp án O(1).
- Với n = 10⁵, k = 100: khoảng 10⁵ × log₂ 100 ≈ 7·10⁵ phép, so với 1,7·10¹¹ của cách sort lại.

| Cách | Time | Extra space | Chạy được trên stream? |
| --- | --- | --- | --- |
| Sort cả array, lấy k phần tử cuối | O(n log n) | O(n) | không |
| Sort lại prefix sau mỗi phần tử | O(n² log n) | O(n) | có, quá chậm |
| Min-heap cỡ k | O(n log k) | O(k) | có |
| Build-heap cả n phần tử rồi poll k lần | O(n + k log n) | O(n) | không |
| Quickselect (random pivot) | trung bình O(n), worst O(n²) | O(1), in-place | không |

Build-heap O(n) là kết quả của CLRS mục 6.3: sift-down từ các node trong cùng lên root, tổng công việc là O(n) chứ không phải O(n log n).

## Các dạng {#variants}

Năm dạng dưới đây dùng chung một ý: heap cho phép lấy ra phần tử cực trị trong O(log n) mà không sort. Mỗi dạng chỉ ghi phần khác với template ở trên.

### k phần tử lớn nhất, phần tử lớn thứ k {#kth-largest}

**Dấu hiệu:** "k-th largest", "k largest", "top k scores", hoặc stream mà mỗi lần thêm phải trả lời ngay. Đây đúng là template gốc: min-heap cỡ `k`.

- Kth Largest Element in an Array: input offline, nên còn cách Quickselect trung bình O(n) (xem bảng ở trên). Heap vẫn là câu trả lời an toàn, O(n log k).
- Find the Kth Largest Integer in the Array: số là string dài tới 100 chữ số, không ép được về `long`. Chỉ đổi comparator: số dài hơn thì lớn hơn, cùng độ dài thì so từ điển.

```java
PriorityQueue<String> heap = new PriorityQueue<>((x, y) ->
    x.length() != y.length() ? Integer.compare(x.length(), y.length()) : x.compareTo(y));
```

Ví dụ `["2", "21", "12", "1"]`, `k = 3`: thứ tự giảm dần là 21, 12, 2, 1, nên đáp án là `"2"`.

```viz
scene: heap-top-k
input: 7 2 9 4 1 8 5
k: 3
predict: false
```

### k phần tử nhỏ nhất hoặc gần nhất {#k-closest}

**Dấu hiệu:** "k closest", "k smallest", "k weakest". **Đổi chiều heap:** dùng **max-heap** cỡ `k` theo key; top là phần tử **xa nhất** trong nhóm, cũng là phần tử bị loại khi heap quá `k`.

```java
PriorityQueue<int[]> heap = new PriorityQueue<>((p, q) -> Long.compare(dist(q), dist(p)));  // farthest on top
long dist(int[] p) { return (long) p[0] * p[0] + (long) p[1] * p[1]; }                       // no sqrt needed
```

K Closest Points to Origin, điểm `(3, 3)`, `(5, -1)`, `(-2, 4)`, `k = 2`. So bằng `x² + y²` vì căn bậc hai đồng biến; max-heap liệt kê từ top:

```text
điểm      x²+y²   max-heap      |H| > 2?
(3, 3)    18      [18]          không
(5, -1)   26      [26, 18]      không
(-2, 4)   20      [26, 20, 18]  poll 26 → [20, 18]
giữ lại: (3, 3) và (-2, 4)
```

- The K Weakest Rows in a Matrix: key là `(số lính, index hàng)`.
- Find K Closest Elements: key là `(|v - x|, v)`, bằng khoảng cách thì số nhỏ hơn được coi là gần hơn; output phải sort tăng. Vì array đã sorted nên còn cách Binary Search O(log n + k); heap là O(n log k).

### Top-k theo frequency {#top-k-frequent}

**Dấu hiệu:** "most frequent", "k most common", "sort by frequency". **Thêm một bước:** đếm bằng `HashMap` trước, rồi chạy template trên các cặp (giá trị, số lần), so theo số lần. Với `m` giá trị khác nhau: O(n + m log k).

```java
Map<Integer, Integer> count = new HashMap<>();
for (int x : nums) count.merge(x, 1, Integer::sum);
PriorityQueue<Map.Entry<Integer, Integer>> heap =
    new PriorityQueue<>((p, q) -> Integer.compare(p.getValue(), q.getValue()));   // least frequent on top
for (Map.Entry<Integer, Integer> e : count.entrySet()) {
    heap.offer(e);
    if (heap.size() > k) heap.poll();
}
```

Ví dụ `[1, 1, 1, 2, 2, 3]`, `k = 2`: đếm được `1 → 3`, `2 → 2`, `3 → 1`; heap cỡ 2 giữ lại 1 và 2.

- Sort Characters By Frequency: `k` là toàn bộ số ký tự khác nhau; dùng max-heap theo số lần và lấy ra hết.
- Top K Frequent Words: bằng số lần thì từ nhỏ hơn theo thứ tự từ điển đứng trước. Trong min-heap, phần tử "yếu hơn" (bị loại trước) là từ có số lần ít hơn, hoặc cùng số lần mà **lớn hơn** theo từ điển; lấy hết ra rồi đảo ngược. Với `["i", "love", "leetcode", "i", "love", "coding"]`, `k = 2`: đáp án `["i", "love"]`.
- Khi số lần bị chặn bởi `n`, bucket sort theo số lần cho O(n), nhanh hơn heap.

### Lấy cực trị, xử lý, đưa lại {#greedy-simulation}

**Dấu hiệu:** "mỗi lượt lấy hai phần tử lớn nhất (nhỏ nhất)", "lặp tới khi còn một", "mỗi bước chọn việc còn nhiều nhất". **Khác template:** heap chứa **mọi** phần tử, không giới hạn cỡ `k`; vòng lặp `poll`, xử lý, `offer` kết quả trở lại. Mỗi lượt O(log n); số phần tử giảm ít nhất 1 sau mỗi lượt nên có không quá `n - 1` lượt: O(n log n).

Last Stone Weight, `[2, 7, 4, 1, 8, 1]`, max-heap liệt kê giảm dần:

```text
max-heap              lấy ra   kết quả
[8, 7, 4, 2, 1, 1]    8, 7     dư 1, đưa lại vào heap
[4, 2, 1, 1, 1]       4, 2     dư 2, đưa lại vào heap
[2, 1, 1, 1]          2, 1     dư 1, đưa lại vào heap
[1, 1, 1]             1, 1     bằng nhau: vỡ cả hai
[1]                   còn một viên: đáp án 1
```

- Jesse and Cookies: min-heap; trộn hai bánh nhạt nhất `x ≤ y` thành `x + 2y` cho tới khi bánh nhạt nhất đạt ngưỡng `k`. Với `k = 7`, `[1, 2, 3, 9, 10, 12]`: trộn 1, 2 thành 5; trộn 3, 5 thành 13; bánh nhạt nhất giờ là 9: 2 lần trộn. Hết bánh mà vẫn chưa đạt thì trả -1.
- Task Scheduler: max-heap số lần còn lại của mỗi task cộng một queue chờ cooldown; hoặc công thức `max(tasks.length, (maxFreq - 1) * (n + 1) + countMax)`.

### Priority queue có xoá phần tử bất kỳ {#heap-ops}

**Dấu hiệu:** các thao tác "insert v", "delete v", "print min"; "giữ chỗ số nhỏ nhất còn trống, rồi trả chỗ". **Vấn đề:** `PriorityQueue.remove(Object)` phải tìm tuần tự, O(m). **Lazy deletion:** ghi phần tử cần xoá vào một heap thứ hai `deleted`; chỉ xoá thật khi nó lên top.

```java
PriorityQueue<Integer> heap = new PriorityQueue<>(), deleted = new PriorityQueue<>();
void delete(int x) { deleted.offer(x); }                 // x is known to be in heap
int min() {
    while (!deleted.isEmpty() && heap.peek().equals(deleted.peek())) {   // equals: Integer, not ==
        heap.poll();
        deleted.poll();
    }
    return heap.peek();
}
```

QHEAP1: `insert 4`, `insert 9`, `print min` → 4, `delete 4`, `print min` → 9. Mỗi phần tử vào và ra mỗi heap nhiều nhất một lần, nên tổng vẫn O(q log q) cho `q` thao tác (amortized).

- Seat Reservation Manager: min-heap các ghế đã được trả, cộng một biến đếm ghế chưa từng được giữ.
- Smallest Number in Infinite Set: biến đếm `next` cho các số chưa từng bị lấy, min-heap cộng `HashSet` cho các số được trả lại (set để không thêm trùng).

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| "k-th largest / k largest", "top k" | Min-heap cỡ k (`kth-largest`) |
| "k closest / k smallest / k weakest" | Max-heap cỡ k theo key (`k-closest`) |
| "k most frequent", "sort by frequency" | Đếm bằng HashMap, rồi heap theo số lần (`top-k-frequent`) |
| "mỗi lượt lấy hai phần tử lớn nhất / nhỏ nhất rồi gộp" | Heap chứa mọi phần tử, poll – xử lý – offer (`greedy-simulation`) |
| "insert / delete v / print min", "trả lại số đã lấy" | Heap + lazy deletion hoặc set (`heap-ops`) |
| Stream, phải trả lời sau mỗi lần thêm | Heap (sort và Quickselect cần cả input) |
| k nhỏ so với n | O(n log k) thắng O(n log n) |

| So với | Khi nào dùng cái kia | Vì sao Top-K heap không hợp |
| --- | --- | --- |
| Sort | Input offline, cần cả thứ tự, hoặc k gần n | Không sai, chỉ chậm hơn và không chạy trên stream |
| Quickselect | Offline, một phần tử thứ k, cần O(n) trung bình | Heap O(n log k); Quickselect không chạy trên stream |
| Two Heaps | Cần **median**: ranh giới ở index n/2 dịch theo n | Một heap cỡ k cố định chỉ thấy một ranh giới cố định |
| K-way Merge | Input là k list **đã sorted**, cần merge hay phần tử nhỏ thứ k toàn cục | Ở đó heap giữ một con trỏ mỗi list, không giữ k ứng viên tốt nhất |
| `TreeMap` / `TreeSet` | Cần xoá phần tử bất kỳ thật sự O(log n), hoặc tìm floor / ceiling | Heap chỉ biết phần tử cực trị |

## Lỗi thường gặp {#pitfalls}

- **Kết quả là phần tử nhỏ thứ k thay vì lớn thứ k.** Nguyên nhân: dùng max-heap cỡ k cho bài "k lớn nhất", nên heap giữ k phần tử nhỏ nhất. Sửa: k lớn nhất dùng **min-heap**, k nhỏ nhất dùng max-heap (Kth Largest Element in an Array).
- **Thứ tự sai với giá trị âm hoặc gần 2³¹.** Nguyên nhân: comparator `(a, b) -> a - b` bị overflow. Sửa: `Integer.compare(a, b)`, `Comparator.reverseOrder()`, hoặc so `long` (K Closest Points to Origin với `x² + y²`).
- **Time Limit Exceeded khi có nhiều thao tác xoá.** Nguyên nhân: `PriorityQueue.remove(x)` là O(m). Sửa: lazy deletion hoặc `TreeMap` đếm số lần (QHEAP1).
- **Output không sorted dù lấy từ heap.** Nguyên nhân: duyệt `PriorityQueue` bằng for-each, `toString()` hay `stream()` đi theo thứ tự trong array, không phải thứ tự sorted. Sửa: `poll()` lần lượt, hoặc sort sau (Top K Frequent Words).
- **Sai khi cùng số lần.** Nguyên nhân: comparator chỉ so số lần. Sửa: thêm tie-break, nhớ min-heap loại phần tử "yếu hơn" trước (Top K Frequent Words).
- **Thiếu task cùng frequency lớn nhất.** Nguyên nhân: quên `countMax`, hoặc quên lấy max với `tasks.length` khi không cần idle (Task Scheduler).
- **Quickselect chậm O(n²).** Nguyên nhân: pivot cố định trên input đã sorted hoặc nhiều duplicate. Sửa: random pivot và 3-way partition (Kth Largest Element in an Array).

## Tự kiểm tra {#self-check}

```quiz
q: Cần phần tử lớn thứ k của một stream, mỗi lần thêm phải trả lời ngay. Dùng gì?
- Max-heap chứa mọi phần tử, poll k - 1 lần mỗi lần hỏi
- Min-heap cỡ k, top là đáp án *
- Sort lại sau mỗi lần thêm
- Max-heap cỡ k
why: Min-heap cỡ k giữ đúng top-k; top của nó là phần tử nhỏ nhất của top-k, tức phần tử lớn thứ k. Mỗi lần thêm O(log k), đọc đáp án O(1).
q: Heap `[1, 3, 2, 5, 4, 7]`, gọi `offer(0)`. Sift-up làm bao nhiêu lần swap?
- 1
- 2 *
- 3
- 0
why: 0 vào index 6; parent index 2 là số 2 > 0, swap; parent index 0 là số 1 > 0, swap; tới root thì dừng. Heap thành `[0, 3, 1, 5, 4, 7, 2]`.
q: Trong sift-down, vì sao phải swap với child **nhỏ hơn**?
- Để vòng lặp chạy ít lần hơn
- Vì child nhỏ hơn lên làm parent của child kia, chỉ như vậy cặp mới đó mới thoả heap property *
- Vì child lớn hơn luôn là leaf
why: Sau swap, child được đưa lên thành parent của child còn lại. Nếu đưa child lớn hơn lên thì nó lớn hơn child kia: heap property bị phá ngay tại đó.
q: Time và space của Top-K bằng heap trên n phần tử?
- O(n log n) time, O(n) space
- O(n log k) time, O(k) space *
- O(n) time, O(1) space
- O(k log n) time, O(k) space
why: Mỗi phần tử một offer và nhiều nhất một poll trên heap không quá k + 1 phần tử: O(log k). Heap không bao giờ giữ quá k + 1 phần tử.
q: Vì sao phần tử đã bị poll khỏi min-heap cỡ k không bao giờ cần quay lại?
- Vì heap không cho thêm lại phần tử cũ
- Vì lúc bị bỏ đã có k phần tử lớn hơn hoặc bằng nó, và phần tử đến sau chỉ làm số đó tăng *
- Vì input đã sorted
why: Đó là lập luận của invariant: phần tử ngoài top-k hiện tại không thể vào top-k của một prefix dài hơn.
q: "Mỗi lượt lấy hai viên đá nặng nhất đập vào nhau, phần dư bỏ lại." Dạng nào?
- Max-heap chứa mọi viên đá: poll hai, offer phần dư *
- Min-heap cỡ k
- Sort một lần rồi đi từ cuối về
why: Phần dư phải quay lại tập và có thể lại là viên nặng nhất, nên cần heap chứa mọi phần tử; sort một lần không cập nhật được thứ tự sau khi thêm phần dư.
```

# Thực hành {#practice}

## Bài mẫu: Kth Largest Element in a Stream {#worked-example}

**Đề (tóm tắt).** Viết class `KthLargest(k, nums)` với hàm `add(val)`: thêm `val` vào dãy điểm rồi trả về phần tử lớn thứ k của toàn bộ dãy hiện có. Đề bảo đảm lúc hỏi đã có ít nhất `k` phần tử.

**Phân tích.** Dữ liệu đến dần, phải trả lời sau mỗi lần thêm: stream. Đề hỏi đúng "phần tử lớn thứ k", và k cố định suốt quá trình. Không cần xoá phần tử nào.

**Chọn dạng.** `kth-largest`: min-heap cỡ `k`, top là đáp án. Constructor chỉ cần gọi `add` cho từng phần tử ban đầu.

**Dry run** với `k = 3`, `nums = [4, 5, 8, 2]`, rồi `add(3)`, `add(5)`, `add(10)`, `add(9)`, `add(4)`. Heap liệt kê tăng dần, phần tử đầu là top:

```text
lời gọi     sau offer        |H| > 3?   sau poll      trả về
ctor 4      [4]              không      [4]           -
ctor 5      [4, 5]           không      [4, 5]        -
ctor 8      [4, 5, 8]        không      [4, 5, 8]     -
ctor 2      [2, 4, 5, 8]     poll 2     [4, 5, 8]     -
add(3)      [3, 4, 5, 8]     poll 3     [4, 5, 8]     4
add(5)      [4, 5, 5, 8]     poll 4     [5, 5, 8]     5
add(10)     [5, 5, 8, 10]    poll 5     [5, 8, 10]    5
add(9)      [5, 8, 9, 10]    poll 5     [8, 9, 10]    8
add(4)      [4, 8, 9, 10]    poll 4     [8, 9, 10]    8
```

Để ý dòng `add(5)`: hai số 5 cùng nằm trong heap; heap là multiset, duplicate được giữ riêng. Dòng `add(4)`: 4 nhỏ hơn ngưỡng 8, vào heap rồi bị poll ngay.

**Code.**

```java
class KthLargest {
    private final int k;
    private final PriorityQueue<Integer> heap = new PriorityQueue<>();   // min-heap of the k largest

    public KthLargest(int k, int[] nums) {
        this.k = k;
        for (int x : nums) add(x);
    }

    public int add(int val) {
        heap.offer(val);
        if (heap.size() > k) heap.poll();                // the smallest of k + 1 cannot be in the top k
        return heap.peek();
    }
}
```

**Độ phức tạp.** Mỗi `add`: O(log k) time. Constructor với `m` phần tử ban đầu: O(m log k). Space O(k), không phụ thuộc số lần gọi `add`.

**Edge case.**

- `nums` ít hơn `k` phần tử: heap chưa đủ k, `peek()` chưa phải đáp án; đề bảo đảm không hỏi lúc đó.
- `nums` rỗng (`new int[0]`): vòng `for` không chạy, vẫn đúng.
- `k = 1`: heap giữ một phần tử, là max của mọi phần tử đã thấy.
- Số âm và duplicate: `PriorityQueue<Integer>` so bằng `compareTo`, không bị overflow.

## Luyện template {#template-drill}

```parsons
title: k-th largest with a min-heap of size k
---
int findKthLargest(int[] a, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();
    for (int x : a) {
        heap.offer(x);                              // @key
        if (heap.size() > k) heap.poll();           // @key
    }
    return heap.peek();                             // @key
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 6 "Heapsort": 6.1 Heaps, 6.2 Maintaining the heap property, 6.3 Building a heap, 6.5 Priority queues.
- CLRS (3rd ed.), Chapter 9 "Medians and Order Statistics": selection trong expected linear time (Quickselect).
- Sedgewick, Wayne, _Algorithms_ (4th ed.), Section 2.4 "Priority Queues": swim / sink (tên khác của sift-up / sift-down) và client TopM giữ M phần tử lớn nhất.
- cp-algorithms: [K-th order statistic in O(N)](https://cp-algorithms.com/sequences/k-th.html).
- [Java docs: PriorityQueue](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/PriorityQueue.html): `offer`, `poll` là O(log n); `remove(Object)` và `contains` là linear time.
- [VisuAlgo: Binary Heap](https://visualgo.net/en/heap), [Tech Interview Handbook: Heap](https://www.techinterviewhandbook.org/algorithms/heap/).
