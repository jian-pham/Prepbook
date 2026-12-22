# Lý thuyết {#theory}

## Bài toán {#problem}

**Dynamic median (running median).** Các số `a[0], a[1], ...` đến lần lượt (stream). Sau mỗi số, phải trả lời **median** của mọi số đã đến, không biết trước số sau.

Gọi `n` là số phần tử đã đến và `s[0..n-1]` là các phần tử đó xếp tăng dần. Median là:

- `n` lẻ: `s[(n - 1) / 2]`, phần tử đứng chính giữa;
- `n` chẵn: `(s[n/2 - 1] + s[n/2]) / 2`, trung bình hai phần tử đứng giữa.

Tổng quát hơn, bài toán là giữ được phần tử ở một **thứ hạng** `r` (rank: đứng thứ `r` khi sort tăng, đếm từ 1) trong khi tập thay đổi, với `r` phụ thuộc `n`: median dùng `r = ⌈n/2⌉` (lower median), và thêm `⌈n/2⌉ + 1` khi `n` chẵn.

| Ký hiệu | Nghĩa |
| --- | --- |
| `n` | số phần tử đã đến |
| `s[0..n-1]` | các phần tử đó, sort tăng (chỉ dùng để định nghĩa, thuật toán không tạo ra nó) |
| `low` | max-heap giữ **nửa nhỏ** của `s` |
| `high` | min-heap giữ **nửa lớn** của `s` |

Số phần tử của một heap viết là `|low|`, `|high|`.

**Ví dụ.** Stream `5, 15, 1, 3, 8`: sort tăng là `1 3 5 8 15`, `n = 5` lẻ, median là `s[2] = 5`. Thêm `7`: `1 3 5 7 8 15`, `n = 6` chẵn, median là `(5 + 7) / 2 = 6`.

## Ý tưởng {#idea}

**Brute force.** Giữ một sorted array và chèn mỗi số mới vào đúng chỗ: tìm chỗ bằng Binary Search mất O(log n), nhưng dời các phần tử phía sau mất O(n). Tổng n lần chèn là O(n²): với n = 10⁵ là khoảng n²/4 = 2,5·10⁹ lần dời, chừng 25 giây ở tốc độ 10⁸ phép mỗi giây. Sort lại sau mỗi lần thêm còn tệ hơn: O(n² log n).

**Phần thừa.** Sorted array giữ thứ tự đầy đủ của mọi phần tử, nhưng median chỉ cần **một hoặc hai phần tử ở giữa**. Thứ tự bên trong nửa nhỏ và bên trong nửa lớn không bao giờ được dùng.

**Quan sát then chốt.** Cắt `s` làm đôi tại chỗ median: nửa nhỏ và nửa lớn. Median chỉ phụ thuộc vào **phần tử lớn nhất của nửa nhỏ** và **phần tử nhỏ nhất của nửa lớn**. Đó đúng là top của một max-heap và top của một min-heap. Thêm một số chỉ làm ranh giới dịch tối đa một vị trí, nên chỉ cần chuyển O(1) phần tử qua lại giữa hai heap, mỗi lần O(log n).

Với stream `5, 15, 1, 3, 8, 7, 9`. `low` liệt kê tăng dần nên top của nó (số lớn nhất) nằm sát dấu `|`; `high` cũng liệt kê tăng dần nên top của nó (số nhỏ nhất) cũng nằm sát dấu `|`:

```text
thêm            low  |  high          median
5                 5  |                5
15                5  |  15            (5 + 15) / 2 = 10
1              1  5  |  15            5
3              1  3  |  5  15         (3 + 5) / 2 = 4
8           1  3  5  |  8  15         5
7           1  3  5  |  7  8  15      (5 + 7) / 2 = 6
9        1  3  5  7  |  8  9  15      7
```

Đọc mỗi dòng từ trái sang phải là các số đã đến, sort tăng; dấu `|` là ranh giới. Hai số sát dấu `|` cho ra median.

```viz
scene: two-heaps-median
input: 5 15 1 3 8 7 9
predict: true
```

## Thuật toán {#algorithm}

`addNum(x)`:

1. `low.offer(x)`: cho `x` vào nửa nhỏ trước.
2. `high.offer(low.poll())`: chuyển phần tử lớn nhất của `low` sang `high`.
3. Nếu `|high| > |low|` thì `low.offer(high.poll())`: trả phần tử nhỏ nhất của `high` về `low`.

`findMedian()`: nếu `|low| > |high|` thì median là `low.peek()`; ngược lại là trung bình `low.peek()` và `high.peek()`.

Ví dụ khi thêm 8 vào trạng thái `low = 1 3`, `high = 5 15`:

```text
                               low  |  high
trước:                        1  3  |  5  15
(1) 8 vào low:             1  3  8  |  5  15        low có 8 > 5: thứ tự sai
(2) 8: low → high:            1  3  |  5  8  15     thứ tự đúng, nhưng high đông hơn
(3) 5: high → low:         1  3  5  |  8  15        cỡ cân lại: 3 và 2
```

```java
// Find Median from Data Stream
class MedianFinder {
    // low: max-heap, the smaller half; high: min-heap, the larger half
    private final PriorityQueue<Integer> low = new PriorityQueue<>(Comparator.reverseOrder());
    private final PriorityQueue<Integer> high = new PriorityQueue<>();

    public void addNum(int num) {
        low.offer(num);                                  // (1) into the smaller half first
        high.offer(low.poll());                          // (2) its largest moves to the larger half
        if (high.size() > low.size())
            low.offer(high.poll());                      // (3) rebalance: low keeps the extra one
    }

    public double findMedian() {
        if (low.size() > high.size()) return low.peek();             // n odd
        return ((long) low.peek() + high.peek()) / 2.0;              // n even; long: no int overflow
    }
}
```

## Tính đúng đắn {#correctness}

**Invariant.** Sau mỗi lần `addNum`:

- **(I1) thứ tự:** mọi phần tử của `low` `≤` mọi phần tử của `high`, tức `low.peek() ≤ high.peek()` khi cả hai khác rỗng;
- **(I2) cỡ:** `|low| = |high|` hoặc `|low| = |high| + 1`.

**Hệ quả.** Từ (I1), `low` gồm đúng `|low|` phần tử nhỏ nhất của `s`; từ (I2), `|low| = ⌈n/2⌉`. Vậy `low.peek() = s[⌈n/2⌉ - 1]`: với `n` lẻ đó là `s[(n - 1)/2]`; với `n` chẵn đó là `s[n/2 - 1]`, và `high.peek() = s[n/2]`. `findMedian` trả đúng định nghĩa.

**Chứng minh `addNum` giữ invariant.**

- **Khởi tạo.** Hai heap rỗng: (I1) đúng hiển nhiên, `|low| = |high| = 0`.
- **Duy trì (I1).** Sau bước (1), phần tử bị chuyển ở bước (2) là `m = max(low ∪ {x})`. Mọi phần tử còn lại trong `low` `≤ m`. Phần tử cũ của `high` vốn `≥` mọi phần tử cũ của `low`; nếu `m = x` thì `x` vừa sang `high`, còn nếu `m` là phần tử cũ của `low` thì `m ≤` mọi phần tử cũ của `high`. Trong cả hai trường hợp `max(low) ≤ min(high)` sau bước (2). Bước (3) chuyển `min(high)` về `low`: phần tử này `≥` mọi phần tử của `low` và `≤` mọi phần tử còn lại của `high`, nên (I1) vẫn đúng.
- **Duy trì (I2).** Bước (1) và (2) giữ nguyên `|low|` và tăng `|high|` thêm 1. Nếu trước đó `|low| = |high| + 1` thì giờ hai bên bằng nhau, bước (3) không chạy. Nếu trước đó `|low| = |high|` thì giờ `|high| = |low| + 1`, bước (3) chuyển một phần tử về: `|low| = |high| + 1`.
- **Kết thúc.** Mỗi lần gọi chạy đúng ba bước, không có vòng lặp.

**Vì sao phải đi qua `low` rồi mới sang `high`.** Cho thẳng `x` vào heap đang ít phần tử hơn giữ được (I2) nhưng phá (I1). Ví dụ trạng thái `low = 1 3`, `high = 5 15`, thêm 8 thẳng vào `low` (vì hai bên bằng nhau): `low = 1 3 8`, top là 8, median đọc ra là 8, trong khi `1 3 5 8 15` có median 5.

## Độ phức tạp {#complexity}

- `addNum`: tối đa ba `offer` và hai `poll`, mỗi thao tác O(log n): **O(log n)**.
- `findMedian`: hai `peek`: **O(1)**.
- Space **O(n)**: mọi phần tử đều nằm trong một trong hai heap.

| Cách | Thêm một số | Đọc median | Ghi chú |
| --- | --- | --- | --- |
| Sort lại sau mỗi lần thêm | O(n log n) | O(1) | n = 10⁵: không chạy nổi |
| Sorted array, chèn đúng chỗ | O(n) | O(1) | dời phần tử là phần đắt |
| Two Heaps | O(log n) | O(1) | không xoá được phần tử bất kỳ một cách rẻ |
| Hai `TreeSet` (balanced BST) | O(log n) | O(log n) hoặc O(1) | xoá phần tử bất kỳ O(log n): dùng cho sliding window |
| Đếm theo giá trị (counting sort) | O(1) | O(V) | chỉ khi giá trị nằm trong miền nhỏ `[0, V)` |
| Quickselect trên toàn bộ | không áp dụng | O(n) trung bình | chỉ dùng cho một lần hỏi offline |

## Các dạng {#variants}

### Median của data stream {#stream-median}

**Dấu hiệu:** "median after each insert", "running median", hoặc tổng quát: phần tử ở một thứ hạng dịch dần theo số lần thêm hay số lần hỏi. Template gốc ở trên. Find the Running Median (HackerRank) giống hệt, chỉ khác cách in.

Sequentially Ordinal Rank Tracker tổng quát hoá ranh giới: lần gọi `get()` thứ `i` trả về địa điểm tốt thứ `i` (điểm cao hơn thì tốt hơn, bằng điểm thì tên nhỏ hơn theo từ điển tốt hơn). Ranh giới không ở `n/2` mà ở `i`, và `i` chỉ tăng. Hai heap: `good` giữ `i - 1` địa điểm tốt nhất với địa điểm **kém nhất** ở top, `rest` giữ phần còn lại với địa điểm **tốt nhất** ở top.

```java
void add(Location x) { good.offer(x); rest.offer(good.poll()); }  // |good| unchanged, good >= rest
Location get() { Location x = rest.poll(); good.offer(x); return x; }  // the i-th best
```

Ví dụ: `add(bradford, 2)`, `add(branford, 3)`, `get()` → branford; `add(alps, 2)`, `get()` → alps (bằng điểm bradford, tên nhỏ hơn).

```viz
scene: two-heaps-median
input: 5 15 1 3 8 7 9
predict: false
```

### Median của sliding window {#sliding-median}

**Dấu hiệu:** "median of every window of size k", "median of the trailing d days". **Khác template:** ngoài thêm còn phải **xoá** phần tử rời window. `PriorityQueue.remove(x)` là O(k), nên đổi data structure:

- hai `TreeSet<Integer>` chứa **index**, so theo `(giá trị, index)` để duplicate không bị gộp; `remove` là O(log k);
- hoặc giữ hai heap với lazy deletion: ghi số lần cần xoá vào `HashMap`, chỉ xoá thật khi phần tử lên top, và tự đếm cỡ thật của mỗi nửa.

Ba bước cân bằng giữ nguyên, chỉ thêm dòng xoá ở đầu mỗi lượt:

```java
Comparator<Integer> byValue = (i, j) -> nums[i] != nums[j] ? Integer.compare(nums[i], nums[j]) : Integer.compare(i, j);
TreeSet<Integer> low = new TreeSet<>(byValue), high = new TreeSet<>(byValue);
for (int i = 0; i < nums.length; i++) {
    if (i >= k && !low.remove(i - k)) high.remove(i - k);   // index i - k leaves the window
    low.add(i);
    high.add(low.pollLast());
    if (high.size() > low.size()) low.add(high.pollFirst());
    // window ready when i >= k - 1: median from nums[low.last()] and nums[high.first()]
}
```

Ví dụ `[1, 3, -1, -3, 5, 3, 6, 7]`, `k = 3`:

```text
window          sort tăng      median
[1, 3, -1]      -1  1  3       1
[3, -1, -3]     -3  -1  3      -1
[-1, -3, 5]     -3  -1  5      -1
[-3, 5, 3]      -3  3  5       3
[5, 3, 6]       3  5  6        5
[3, 6, 7]       3  6  7        6
```

- Fraudulent Activity Notifications: median của `d` ngày trước, gửi cảnh báo khi chi tiêu `≥ 2 ×` median. Chi tiêu chỉ trong `[0, 200]`, nên còn cách đếm theo giá trị: mỗi ngày O(200). Với `[2, 3, 4, 2, 3, 6, 8, 4, 5]`, `d = 5`: 2 lần cảnh báo.
- Finding MK Average: window cỡ `m` chia làm **ba** phần (k nhỏ nhất, giữa, k lớn nhất) và giữ tổng phần giữa; cùng ý cân bằng, chỉ thêm một ranh giới.

### Mở khoá theo một tiêu chí, chọn theo tiêu chí kia {#unlock-and-pick}

**Dấu hiệu:** mỗi lựa chọn có **hai** thuộc tính; một thuộc tính quyết định lúc nào lựa chọn **được phép** (vốn cần có, thời điểm đến), thuộc tính kia quyết định lựa chọn nào **tốt nhất** trong số được phép. **Khác template:** không còn median; một nguồn sorted (hoặc min-heap) theo tiêu chí mở khoá, một heap theo tiêu chí chọn.

IPO: vốn ban đầu `w`, làm tối đa `k` dự án; dự án `i` cần vốn `capital[i]` và cho lãi `profits[i] ≥ 0`.

```java
Arrays.sort(order, (a, b) -> Integer.compare(capital[a], capital[b]));   // unlock order
PriorityQueue<Integer> best = new PriorityQueue<>(Comparator.reverseOrder());   // most profit on top
for (int round = 0; round < k; round++) {
    while (next < n && capital[order[next]] <= w) best.offer(profits[order[next++]]);
    if (best.isEmpty()) break;                           // nothing affordable: stop
    w += best.poll();
}
```

Với `k = 2`, `w = 0`, `profits = [1, 2, 3]`, `capital = [0, 1, 1]`:

```text
lượt  w   mở khoá thêm   max-heap lãi   làm      w mới
1     0   dự án 0        [1]            lãi 1    1
2     1   dự án 1, 2     [3, 2]         lãi 3    4
```

Greedy đúng nhờ **exchange argument**: giả sử một lời giải tối ưu ở lượt nào đó chọn dự án lãi `p` thay vì dự án lãi lớn nhất `p* ≥ p` đang mở. Đổi lựa chọn đó thành `p*` cho vốn sau lượt đó không nhỏ hơn; vốn lớn hơn mở khoá một tập dự án bao trùm tập cũ, nên mọi lựa chọn sau đó vẫn làm được. Lặp lại từng lượt, greedy không kém lời giải tối ưu.

- Single-Threaded CPU: mở khoá theo thời điểm đến (sort), chọn theo `(thời gian xử lý, index)` (min-heap); CPU rảnh mà heap rỗng thì nhảy thời gian tới task kế tiếp. `[[1, 2], [2, 4], [3, 2], [4, 1]]` cho thứ tự `[0, 2, 3, 1]`.
- Maximum Subsequence Score: duyệt theo `nums2` giảm dần (min hiện tại là `nums2[i]`), giữ min-heap cỡ k của `nums1` cùng tổng của nó. `nums1 = [1, 3, 3, 2]`, `nums2 = [2, 1, 3, 4]`, `k = 3` cho 12.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| "median" của dữ liệu thêm dần, hỏi sau mỗi lần thêm | Two Heaps, template gốc (`stream-median`) |
| "i-th best" với i tăng dần theo số lần hỏi | Two Heaps, ranh giới ở i (`stream-median`) |
| "median of each window", "trailing d days" | Hai `TreeSet` hoặc heap + lazy deletion (`sliding-median`) |
| Lựa chọn có điều kiện được phép và một giá trị để tối đa hoá | Sort theo điều kiện + heap theo giá trị (`unlock-and-pick`) |
| Giá trị trong miền nhỏ (≤ vài trăm) | Đếm theo giá trị có thể đơn giản hơn |
| Chỉ hỏi median một lần, input có sẵn | Quickselect O(n) trung bình, hoặc sort |

| So với | Khi nào dùng cái kia | Vì sao Two Heaps khác |
| --- | --- | --- |
| Top-K một heap | Ranh giới ở thứ hạng k **cố định** | Median có ranh giới ở `n/2`, dịch theo `n`: cần thấy cả hai phía |
| `TreeMap` / order-statistic tree | Cần xoá bất kỳ, hoặc hỏi thứ hạng tuỳ ý | Two Heaps chỉ thấy hai phần tử ở ranh giới, nhưng code ngắn và hằng số nhỏ |
| Sort | Một lần hỏi trên input có sẵn | Sort lại sau mỗi lần thêm là O(n log n) mỗi lần |

## Lỗi thường gặp {#pitfalls}

- **Median sai khi hai heap bằng cỡ.** Nguyên nhân: cho số mới thẳng vào heap ít phần tử hơn, phá thứ tự (I1). Sửa: luôn đi `low → high → (low)` như template (Find Median from Data Stream).
- **Kết quả âm hoặc lệch với số gần 2³¹.** Nguyên nhân: `low.peek() + high.peek()` overflow `int`, hoặc comparator `(a, b) -> b - a`. Sửa: `((long) a + b) / 2.0` và `Comparator.reverseOrder()` (Sliding Window Median).
- **Mất phần .5.** Nguyên nhân: chia cho `2` thay vì `2.0`. Sửa: chia `2.0` (Find Median from Data Stream).
- **Time Limit Exceeded khi window trượt.** Nguyên nhân: `PriorityQueue.remove(x)` là O(k). Sửa: `TreeSet` index hoặc lazy deletion (Sliding Window Median).
- **Duplicate biến mất.** Nguyên nhân: `TreeSet` chứa giá trị nên gộp số bằng nhau. Sửa: chứa index, so theo `(giá trị, index)` (Sliding Window Median).
- **Lazy deletion sai cỡ.** Nguyên nhân: `size()` vẫn tính phần tử đã đánh dấu xoá. Sửa: tự đếm cỡ thật của mỗi nửa, dọn top sau mỗi lần chuyển (Sliding Window Median).
- **NullPointerException.** Nguyên nhân: không dừng khi heap lãi rỗng, `w += best.poll()` cộng `null`. Sửa: `if (best.isEmpty()) break;` (IPO).

## Tự kiểm tra {#self-check}

```quiz
q: Sau mỗi lần thêm, hai điều nào luôn đúng?
- `low` sorted và `high` sorted
- Mọi phần tử của `low` ≤ mọi phần tử của `high`, và `|low|` bằng `|high|` hoặc hơn đúng 1 *
- `|low| = |high|`
why: Đó là (I1) và (I2). Từ hai điều này, `low` là ⌈n/2⌉ phần tử nhỏ nhất, nên top của nó là median (n lẻ) hoặc một trong hai phần tử giữa (n chẵn).
q: Trạng thái `low = 1 3`, `high = 5 15`. Thêm 8 theo template. Trạng thái sau đó?
- `low = 1 3 8`, `high = 5 15`
- `low = 1 3 5`, `high = 8 15` *
- `low = 1 3`, `high = 5 8 15`
why: (1) 8 vào low; (2) top của low là 8 sang high; (3) high đông hơn nên top của high là 5 về low.
q: Vì sao nửa nhỏ dùng max-heap còn nửa lớn dùng min-heap?
- Vì Java chỉ có min-heap
- Vì median cần phần tử lớn nhất của nửa nhỏ và phần tử nhỏ nhất của nửa lớn, đúng là top của hai heap đó *
- Để tiết kiệm bộ nhớ
why: Hai phần tử sát ranh giới là max của nửa nhỏ và min của nửa lớn; mỗi heap đưa đúng phần tử đó lên top để đọc O(1).
q: Time của `addNum` và `findMedian`?
- O(log n) và O(1) *
- O(n) và O(1)
- O(log n) và O(log n)
- O(1) và O(log n)
why: addNum làm số hằng thao tác offer / poll, mỗi thao tác O(log n); findMedian chỉ peek.
q: Median của mọi window cỡ k. Điều gì phải đổi so với template?
- Không đổi gì
- Cần xoá phần tử rời window trong O(log k): `TreeSet` theo (giá trị, index) hoặc lazy deletion *
- Đổi max-heap thành min-heap
why: `PriorityQueue.remove(x)` là O(k); với n window, tổng thành O(n·k). TreeSet hoặc lazy deletion giữ mỗi lượt ở O(log k).
q: IPO: vì sao chọn dự án lãi nhất trong số đủ vốn là đúng?
- Vì dự án lãi nhất luôn cần ít vốn nhất
- Vì lãi không âm: vốn chỉ tăng, vốn lớn hơn mở khoá nhiều dự án hơn, nên đổi sang dự án lãi nhất không làm hỏng lựa chọn nào sau đó *
- Vì đề cho k = 1
why: Exchange argument: thay một lựa chọn bằng dự án lãi nhất cho vốn không nhỏ hơn, tập dự án mở được chỉ lớn lên.
```

# Thực hành {#practice}

## Bài mẫu: Find Median from Data Stream {#worked-example}

**Đề (tóm tắt).** Viết class `MedianFinder` với `addNum(num)` thêm một số vào cấu trúc và `findMedian()` trả median của mọi số đã thêm (kiểu `double`).

**Phân tích.** Số đến dần và có thể hỏi sau mỗi lần thêm: stream. Không có thao tác xoá. Đề hỏi median, tức ranh giới ở giữa, dịch theo `n`: một heap cỡ cố định không đủ.

**Chọn dạng.** `stream-median`: `low` là max-heap, `high` là min-heap, ba bước thêm.

**Dry run** với `addNum(1)`, `addNum(2)`, `findMedian()`, `addNum(3)`, `findMedian()`:

```text
lời gọi        (1) vào low   (2) top low → high   (3) cân lại             low  |  high   kết quả
addNum(1)      low = 1       1 → high             high đông hơn: 1 → low    1  |
addNum(2)      low = 1 2     2 → high             không (1 và 1)            1  |  2
findMedian()                                                                1  |  2      (1 + 2) / 2.0 = 1.5
addNum(3)      low = 1 3     3 → high             high đông hơn: 2 → low 1  2  |  3
findMedian()                                                             1  2  |  3      low đông hơn: 2.0
```

Với stream dài hơn `5, 15, 1, 3, 8, 7, 9`, kết quả sau mỗi lần thêm là `5, 10, 5, 4, 5, 6, 7` như bảng ở phần Ý tưởng.

**Code.**

```java
class MedianFinder {
    private final PriorityQueue<Integer> low = new PriorityQueue<>(Comparator.reverseOrder()); // smaller half
    private final PriorityQueue<Integer> high = new PriorityQueue<>();                        // larger half

    public MedianFinder() { }

    public void addNum(int num) {
        low.offer(num);
        high.offer(low.poll());                          // keep every low <= every high
        if (high.size() > low.size()) low.offer(high.poll());   // keep |low| - |high| in {0, 1}
    }

    public double findMedian() {
        if (low.size() > high.size()) return low.peek();
        return ((long) low.peek() + high.peek()) / 2.0;
    }
}
```

**Độ phức tạp.** `addNum` O(log n), `findMedian` O(1), space O(n).

**Edge case.**

- Một phần tử: `low` có 1, `high` rỗng, median là `low.peek()`; nhánh chẵn không bao giờ chạy với `high` rỗng.
- Hai số `2147483647` và `2147483645`: cộng trong `long` cho `2147483646.0`; cộng `int` sẽ overflow ra số âm.
- Số âm, duplicate: hai heap so bằng `compareTo`, giữ mọi bản sao.

## Luyện template {#template-drill}

```parsons
title: Running median with two heaps
---
PriorityQueue<Integer> low = new PriorityQueue<>(Comparator.reverseOrder());
PriorityQueue<Integer> high = new PriorityQueue<>();
void addNum(int num) {
    low.offer(num);                                         // @key
    high.offer(low.poll());                                 // @key
    if (high.size() > low.size()) low.offer(high.poll());   // @key
}
double findMedian() {
    if (low.size() > high.size()) return low.peek();
    return ((long) low.peek() + high.peek()) / 2.0;         // @key
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 6 "Heapsort", mục 6.5 Priority queues (max-heap và min-heap là hai priority queue dùng ở đây).
- CLRS (3rd ed.), Chapter 9 "Medians and Order Statistics": định nghĩa median, lower median, và selection khi input có sẵn.
- CLRS (3rd ed.), Chapter 16 "Greedy Algorithms", mục 16.2 Elements of the greedy strategy: cách chứng minh một lựa chọn greedy là an toàn (dùng cho IPO).
- Sedgewick, Wayne, _Algorithms_ (4th ed.), Section 2.4 "Priority Queues": `MaxPQ`, `MinPQ`; phần bài tập của mục này có bài dynamic median-finding bằng một min-heap và một max-heap.
- [Java docs: PriorityQueue](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/PriorityQueue.html), [Java docs: TreeSet](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeSet.html).
