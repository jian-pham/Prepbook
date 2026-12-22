---
items: p2-heap, p1-sort
---
# Heap vs Sorting

Cả hai trả lời câu hỏi "phần tử lớn nhất, nhỏ nhất là gì". Sorting xếp **toàn bộ** array một lần, hợp với dữ liệu đứng yên. Heap chỉ giữ một điều (phần tử nhỏ nhất nằm ở root) nhưng giữ được nó với giá O(log n) mỗi lần thêm hay lấy ra. Hai câu hỏi để chọn: cần thứ tự của tất cả hay chỉ phần đầu, và dữ liệu có thay đổi trong lúc hỏi không.

## Tóm tắt

| Tiêu chí | Heap (priority queue) | Sorting |
| --- | --- | --- |
| Dùng khi | Chỉ cần k phần tử lớn / nhỏ nhất với k nhỏ hơn n nhiều; dữ liệu thêm bớt liên tục mà vẫn phải biết min / max (stream, mô phỏng, merge k sorted list) | Cần thứ tự của mọi phần tử và dữ liệu không đổi; sort một lần rồi quét (interval, greedy, Two Pointers); sort theo comparator riêng |
| Invariant / tính chất then chốt | Heap property: parent ≤ child (min-heap). Chỉ root chắc chắn là nhỏ nhất; phần còn lại **không** sorted | Sau khi sort, `a[i] ≤ a[i+1]` với mọi `i`: biết thứ tự của mọi phần tử |
| Time | `offer`, `poll` O(log size), `peek` O(1); top-k trên n phần tử với heap cỡ k: O(n log k) | O(n log n) một lần; comparison sort không nhanh hơn được trong worst case |
| Space | O(k) nếu chỉ giữ k phần tử | Tuỳ thuật toán: từ O(log n) (quicksort) tới O(n) (merge sort, TimSort) |

## Dấu hiệu phân biệt

| Dấu hiệu trong đề | Chọn | Vì sao |
| --- | --- | --- |
| "k-th largest", "top k", "k closest" với k nhỏ hơn n nhiều | Heap cỡ k (hoặc quickselect, O(n) trung bình) | O(n log k) thay vì O(n log n) |
| Dữ liệu đến từng phần tử, phải trả lời sau mỗi lần thêm | Heap | Giữ array sorted tốn ít nhất O(n) mỗi lần thêm |
| Lặp lại: lấy hai phần tử lớn / nhỏ nhất, gộp, cho kết quả trở lại | Heap | Phần tử mới làm hỏng thứ tự đã sort |
| Median của một stream | Hai heap (mục Two Heaps) | Mỗi nửa một heap, median nằm ở root |
| Cần toàn bộ thứ tự, hoặc sort rồi quét một lượt | Sorting | Lấy hết n phần tử khỏi heap cũng là O(n log n), mà code dài hơn |
| Thứ tự theo quy tắc riêng trên cả array (ghép các số thành số lớn nhất) | Sorting với comparator | So `a + b` với `b + a` (nối string) cho mọi cặp |
| k gần bằng n | Sorting | O(n log k) gần như O(n log n), heap không còn lợi |

## Một bài, hai cách

### Bài: Kth Largest Element in a Stream

Đề (tóm tắt): khởi tạo với `k` và một array ban đầu; sau đó mỗi lần `add(val)` thêm một số và trả về số lớn thứ `k` trong mọi số đã có. Lúc hỏi luôn có ít nhất `k` số.

**Cách đúng: min-heap cỡ k.** Heap giữ k số lớn nhất đã thấy; số nhỏ nhất trong k số đó nằm ở root, và chính là số lớn thứ k.

```java
class KthLargest {
    private final int k;
    private final PriorityQueue<Integer> heap = new PriorityQueue<>(); // min-heap of the k largest

    KthLargest(int k, int[] nums) {
        this.k = k;
        for (int x : nums) add(x);
    }

    int add(int val) {
        heap.offer(val);
        if (heap.size() > k) heap.poll();   // the smallest is no longer in the top k
        return heap.peek();                  // smallest of the k largest = kth largest
    }
}
```

Dry run với `k = 3`, array ban đầu `[7, 2, 9]`, rồi lần lượt thêm 4, 10, 1, 8, 9 (heap viết tăng dần cho dễ đọc; bên trong heap không sorted):

```text
add   heap sau bước này   bị poll   trả về
-     [2, 7, 9]           -         -
4     [4, 7, 9]           2         4
10    [7, 9, 10]          4         7
1     [7, 9, 10]          1         7
8     [8, 9, 10]          7         8
9     [9, 9, 10]          8         9
```

Mỗi `add` tốn O(log k), space O(k).

**Cách chậm: giữ mọi số và sort lại sau mỗi lần thêm.**

```java
// Correct but slow: every add sorts all values seen so far
class KthLargestSorted {
    private final int k;
    private final List<Integer> all = new ArrayList<>();

    KthLargestSorted(int k, int[] nums) {
        this.k = k;
        for (int x : nums) all.add(x);
    }

    int add(int val) {
        all.add(val);
        Collections.sort(all);
        return all.get(all.size() - k);
    }
}
```

Kết quả giống hệt, nhưng mỗi `add` tốn ít nhất O(n) với n là số phần tử đã có: sort lại, hoặc dù dùng Binary Search tìm chỗ chèn thì `ArrayList` vẫn phải dời O(n) phần tử. Cả stream là O(n²). Đếm thật số phép so sánh trên một stream 20 000 số với k = 3 (JDK 17): heap dùng 79 972 phép so sánh; sort lại sau mỗi lần thêm dùng 200 474 884, dù TimSort đã tận dụng phần list sorted sẵn và chỉ tốn khoảng n phép so sánh mỗi lần.

**Khi Sorting là đủ:** Kth Largest Element in an Array (dữ liệu đứng yên, hỏi một lần). `Arrays.sort` rồi lấy `nums[n - k]` là O(n log n), ngắn và khó sai; heap cỡ k là O(n log k); quickselect O(n) trung bình. Khi k gần bằng n, heap không còn lợi.

## Bài để luyện phân biệt

- **Kth Largest Element in an Array** (Heap · Medium): hỏi một lần trên dữ liệu đứng yên: so ba cách sort O(n log n), heap cỡ k O(n log k), quickselect O(n) trung bình.
- **Last Stone Weight** (Heap · Easy): mỗi lượt lấy hai viên nặng nhất, phần dư quay lại → thứ tự đổi sau mỗi lượt, dùng max-heap.
- **Largest Number** (Sorting · Medium): cần thứ tự của cả array theo comparator `a + b` so với `b + a` → sort.
- **Find the Median** (Sorting · Easy): array đứng yên, hỏi một lần → sort rồi lấy phần tử giữa; nếu là stream thì dùng hai heap.

## Tự kiểm tra

```quiz
q: Dữ liệu đến từng số một, sau mỗi số phải trả lời số lớn thứ `k`. Chọn gì?
- Sort lại toàn bộ sau mỗi số
- Min-heap giữ k số lớn nhất: O(log k) mỗi số *
- Max-heap chứa mọi số, `poll` k lần mỗi lần hỏi
why: Root của min-heap cỡ k là số nhỏ nhất trong k số lớn nhất, tức số lớn thứ k. Sort lại tốn ít nhất O(n) mỗi lần; max-heap đầy đủ tốn O(k log n) mỗi lần hỏi và còn phải đưa k số trở lại.

q: Để tìm số lớn thứ k, heap phải là loại nào và cỡ bao nhiêu?
- Max-heap cỡ k
- Min-heap cỡ k *
- Min-heap chứa mọi số
why: Mỗi khi có hơn k số phải bỏ số **nhỏ nhất**, nên root phải là số nhỏ nhất: min-heap. Root đó cũng chính là đáp án.

q: Trong một min-heap, điều nào luôn đúng?
- Array bên trong đã sorted tăng dần
- Mỗi node nhỏ hơn hoặc bằng các child của nó, nên root là nhỏ nhất *
- Phần tử lớn nhất nằm ở cuối array
why: Heap property chỉ ràng buộc parent với child. Hai node cùng parent, hay hai node ở hai nhánh khác nhau, có thể theo thứ tự bất kỳ.

q: Array đứng yên, cần in mọi phần tử theo thứ tự tăng dần. Chọn gì?
- Sorting: O(n log n), code ngắn *
- Heap cỡ k
- Cho cả array vào heap rồi `poll` n lần, vì nhanh hơn sort nhiều
why: Lấy hết n phần tử khỏi heap cũng là O(n log n) (chính là heapsort), không lợi gì; sort có sẵn và rõ hơn.

q: Last Stone Weight: mỗi lượt đập hai viên nặng nhất, phần dư (nếu có) được cho trở lại. Vì sao sort một lần không đủ?
- Vì viên mới có thể thuộc bất kỳ chỗ nào trong thứ tự *
- Vì sort không làm được với số duplicate
- Vì cần index gốc
why: Sau mỗi lượt thứ tự thay đổi. Max-heap lấy ra và thêm vào đều O(log n), còn giữ array sorted thì mỗi lần chèn tốn O(n).
```

## Tài liệu tham khảo

- CLRS (3rd ed.), Chương 6 "Heapsort": 6.1 "Heaps" (heap property), 6.5 "Priority queues".
- CLRS (3rd ed.), Chương 8 "Sorting in Linear Time": 8.1 "Lower bounds for sorting" (comparison sort cần Ω(n lg n) phép so sánh trong worst case).
- CLRS (3rd ed.), Chương 9 "Medians and Order Statistics" (tìm phần tử thứ k trong O(n)).
- cp-algorithms: [K-th order statistic in O(N)](https://cp-algorithms.com/sequences/k-th.html).
- Java docs: [PriorityQueue](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/PriorityQueue.html) (có trong tài liệu của mục Heap).
