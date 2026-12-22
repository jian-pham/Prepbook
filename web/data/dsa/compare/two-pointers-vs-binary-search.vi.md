---
items: p1-twoptr, p2-bsearch
---
# Two Pointers vs Binary Search

Cả hai chạy trên **sorted array** và dựa vào thứ tự để khỏi xét phần lớn các khả năng. Two Pointers loại **một phần tử** mỗi bước và đi hết array trong một lượt; Binary Search loại **một nửa** phạm vi tìm kiếm mỗi bước, nhưng mỗi lần chỉ trả lời một câu hỏi về một index. Đề hỏi một **cặp** (hay bộ ba) thì nghĩ tới Two Pointers; đề hỏi một **index** hay một giá trị ngưỡng thì nghĩ tới Binary Search.

## Tóm tắt

| Tiêu chí | Two Pointers | Binary Search |
| --- | --- | --- |
| Dùng khi | Tìm cặp / bộ ba thoả điều kiện trên sorted array (Opposite Direction); xử lý in-place, gộp hai sorted array (Same Direction) | Tìm một index: phần tử bằng `x`, index đầu tiên có giá trị `≥ x`, first / last position; hoặc giá trị nhỏ nhất thoả một điều kiện monotonic |
| Invariant / tính chất then chốt | Mọi cặp chứa một phần tử ở ngoài `[left, right]` đã bị loại có lý do; `left` chỉ tăng, `right` chỉ giảm | Predicate monotonic trên index: `false … false true … true`; đáp án luôn nằm trong `[lo, hi]` |
| Time | O(n) cho một lượt (cộng O(n log n) nếu phải sort trước) | O(log n) mỗi lần tìm; gọi trong một vòng `for` thì O(n log n) |
| Space | O(1) | O(1) khi viết bằng vòng lặp |

## Dấu hiệu phân biệt

| Dấu hiệu trong đề | Chọn | Vì sao |
| --- | --- | --- |
| Sorted array, tìm **hai** phần tử có tổng / hiệu bằng `target` | Two Pointers | Mỗi bước loại hẳn một phần tử: O(n) thay vì O(n log n) |
| Tìm mọi bộ ba có tổng bằng 0 (3Sum) | Sort + vòng `for` + Two Pointers | O(n²); Binary Search cho phần tử thứ ba thì O(n² log n) |
| Tìm index của `x`, index để chèn, first / last position | Binary Search | Chỉ hỏi một index: O(log n) thay vì duyệt O(n) |
| Rotated sorted array | Binary Search (biến thể) | Luôn có một nửa sorted, nên vẫn bỏ được một nửa mỗi bước |
| "Minimize the maximum", "tốc độ nhỏ nhất để kịp" | Binary Search on answer | Điều kiện "làm được với giá trị `m`" monotonic theo `m` |
| Xoá duplicate in-place, gộp hai sorted array, kiểm tra palindrome | Two Pointers | Một lượt duyệt, ghi đè tại chỗ |
| Nhiều truy vấn độc lập đến lần lượt trên cùng một sorted array | Binary Search | Mỗi truy vấn O(log n) |
| Array **chưa** sorted và cần index gốc (Two Sum gốc) | Không cái nào: hash map | Cả hai cần thứ tự; sort thì mất index gốc |

## Một bài, hai cách

### Bài: Two Sum II - Input Array Is Sorted

Đề (tóm tắt): array `numbers` sorted tăng dần, chắc chắn có đúng một cặp có tổng bằng `target`; trả về index của cặp đó.

**Cách đúng: Two Pointers, O(n) time, O(1) space.**

```java
// Opposite Direction Two Pointers on a sorted array
static int[] twoSum(int[] numbers, int target) {
    int left = 0, right = numbers.length - 1;
    while (left < right) {
        int sum = numbers[left] + numbers[right];
        if (sum == target) return new int[] {left, right};
        if (sum < target) left++;   // numbers[left] is too small even with the largest partner
        else right--;               // numbers[right] is too large even with the smallest partner
    }
    return new int[] {-1, -1};
}
```

Vì sao bỏ `numbers[left]` là an toàn khi `sum < target`: partner lớn nhất còn lại của nó là `numbers[right]`, cộng vào vẫn thiếu, nên mọi partner khác (đều nhỏ hơn hoặc bằng) cũng thiếu. Trường hợp `sum > target` đối xứng.

Dry run với `numbers = [1, 3, 4, 6, 9, 11]`, `target = 13`:

```text
left  right  numbers[left] + numbers[right]   quyết định
0     5      1 + 11 = 12                      < 13: left++
1     5      3 + 11 = 14                      > 13: right--
1     4      3 + 9  = 12                      < 13: left++
2     4      4 + 9  = 13                      tìm thấy (2, 4)
```

**Cách chậm hơn: Binary Search.** Với mỗi `i`, tìm `target - numbers[i]` trong `numbers[i+1..n-1]`. Kết quả đúng, nhưng O(n log n): mỗi phần tử tốn một lần Binary Search, và không tận dụng việc partner của `i + 1` không bao giờ đứng sau partner của `i`.

```java
// Correct but O(n log n): one Binary Search per element
static int[] twoSumBinarySearch(int[] numbers, int target) {
    for (int i = 0; i < numbers.length; i++) {
        int want = target - numbers[i];
        int lo = i + 1, hi = numbers.length - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (numbers[mid] == want) return new int[] {i, mid};
            if (numbers[mid] < want) lo = mid + 1;
            else hi = mid - 1;
        }
    }
    return new int[] {-1, -1};
}
```

Đếm thật trên `numbers = [1, 2, …, 65536]`, `target = 131071` (cặp là hai số cuối): Two Pointers chạy 65 535 vòng `while`; Binary Search chạy tổng cộng 983 041 vòng `while`, gấp khoảng 15 lần (log₂ 65536 = 16).

**Cái bẫy:** Two Pointers cần array sorted. Với `numbers = [6, 1, 2, 5]` (chưa sorted), `target = 3`: tổng với 6 luôn lớn hơn 3 nên `right` lần lượt bỏ 5, 2, 1 rồi vòng lặp dừng, không tìm thấy cặp `1 + 2`.

**Khi Binary Search mới đúng:** Find First and Last Position of Element in Sorted Array hỏi index, không hỏi cặp. Hai lần lower bound cho kết quả trong O(log n); hai pointer đi vào từ hai đầu phải bước qua mọi phần tử khác `x`, tức O(n).

```java
// First index whose value is >= x (a.length if there is none)
static int lowerBound(int[] a, int x) {
    int lo = 0, hi = a.length;          // the answer is in [lo, hi]
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] < x) lo = mid + 1;   // mid and everything before it are too small
        else hi = mid;                  // mid may be the answer
    }
    return lo;
}
```

First position là `lowerBound(a, x)`, last position là `lowerBound(a, x + 1) - 1` (khi `x < Integer.MAX_VALUE`, để `x + 1` không overflow); nếu `a[first] != x` thì `x` không có trong array. Trên array 10⁶ phần tử, mỗi lần lower bound chỉ chạy 19 hoặc 20 vòng.

## Bài để luyện phân biệt

- **Two Sum II - Input Array Is Sorted** (Two Pointers · Medium): cặp trên sorted array → Two Pointers O(n); viết thêm bản Binary Search để thấy O(n log n).
- **3Sum** (Two Pointers · Medium): cố định một số, phần còn lại là Two Sum II: O(n²).
- **Find First and Last Position of Element in Sorted Array** (Binary Search · Medium): hỏi index → hai lần lower bound.
- **Hash Tables: Ice Cream Parlor** (Binary Search · Medium): bài tìm cặp có tổng bằng số tiền, nằm trong danh sách Binary Search. So ba cách: hash map O(n); sort + Two Pointers và sort + Binary Search đều O(n log n), và khi sort phải giữ lại index gốc.

## Tự kiểm tra

```quiz
q: Sorted array, tìm hai số có tổng bằng `target`. Cách nào có time tốt nhất?
- Với mỗi `i`, Binary Search phần tử còn lại: O(n log n)
- Two Pointers từ hai đầu: O(n) *
- Hai vòng `for`: O(n²)
why: Mỗi bước Two Pointers loại hẳn một phần tử có lý do, nên tổng cộng tối đa n − 1 bước.

q: Khi `numbers[left] + numbers[right] < target`, vì sao bỏ `numbers[left]` là an toàn?
- Vì `numbers[left]` là số nhỏ nhất của cả array
- Vì cộng với partner lớn nhất còn lại là `numbers[right]` mà vẫn thiếu, thì cộng với partner nào khác cũng thiếu *
- Vì `left` luôn nhỏ hơn `right`
why: Mọi partner khác trong `(left, right)` đều nhỏ hơn hoặc bằng `numbers[right]`, nên `numbers[left]` không thuộc cặp đáp án nào.

q: Đề hỏi first và last position của `x` trong một sorted array 10⁶ phần tử. Chọn gì?
- Two Pointers đi vào từ hai đầu
- Binary Search hai lần: lower bound của `x` và của `x + 1` *
- Duyệt từ đầu tới cuối
why: Đề hỏi index, không hỏi cặp. Mỗi lần Binary Search chạy khoảng 20 vòng; hai pointer có thể phải đi qua gần cả array.

q: Chạy Two Pointers trên `[6, 1, 2, 5]` với `target = 3` thì được gì?
- Cặp `(1, 2)`, vì `1 + 2 = 3`
- Không tìm thấy, vì array chưa sorted nên lý do bỏ phần tử không còn đúng *
- Lỗi index out of bounds
why: 6 + 5, 6 + 2, 6 + 1 đều lớn hơn 3 nên `right` lùi tới 0 và vòng lặp dừng. Lý do "partner lớn nhất còn lại" chỉ đúng trên sorted array.

q: 3Sum (mọi bộ ba có tổng bằng 0), sau khi sort. Time của hai cách là bao nhiêu?
- Cố định một số + Two Pointers: O(n²); cố định hai số + Binary Search: O(n² log n) *
- Cả hai đều O(n log n)
- Two Pointers O(n), Binary Search O(log n)
why: Cả hai đều thử n giá trị cho số đầu. Phần còn lại là Two Sum II: Two Pointers O(n), còn Binary Search cho từng số thứ hai tốn O(n log n).
```

## Tài liệu tham khảo

- CLRS (3rd ed.), Chương 2 "Getting Started": bài tập 2.3-5 (binary search và thời gian Θ(lg n)), bài tập 2.3-7 (kiểm tra trong Θ(n lg n) có hai phần tử nào tổng bằng `x` không).
- cp-algorithms: [Binary Search](https://cp-algorithms.com/num_methods/binary_search.html): lower bound và Binary Search với một predicate monotonic bất kỳ.
- USACO Guide: [Two Pointers](https://usaco.guide/silver/two-pointers) (có trong tài liệu của mục Two Pointers).
