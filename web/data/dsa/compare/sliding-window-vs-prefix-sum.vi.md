---
items: p1-window, p1-prefix
---
# Sliding Window vs Prefix Sum

Cả hai trả lời câu hỏi về **subarray** (một đoạn liên tiếp của array) trong O(n), nên rất dễ chọn nhầm. Khác biệt nằm ở một câu hỏi: khi window dài thêm một phần tử, điều kiện có thay đổi theo **một chiều** (monotonic) không? Có thì Sliding Window; không thì Prefix Sum biến câu hỏi về một subarray thành câu hỏi về **hai prefix**.

## Tóm tắt

| Tiêu chí | Sliding Window | Prefix Sum |
| --- | --- | --- |
| Dùng khi | Tìm subarray / substring dài nhất hoặc ngắn nhất thoả một điều kiện monotonic: expand chỉ làm điều kiện tệ đi (hoặc tốt lên), shrink làm ngược lại | Tổng của một subarray bất kỳ; nhiều truy vấn tổng trên array không đổi; đếm subarray có tổng **đúng bằng** `k`, kể cả khi có số âm |
| Invariant / tính chất then chốt | `[left, right]` là window hợp lệ, và mọi window bắt đầu trước `left` đã được xét xong; `left` và `right` chỉ tiến | `P[0] = 0`, `P[i+1] = P[i] + a[i]`; tổng `a[l..r] = P[r+1] - P[l]`: mỗi subarray là hiệu của hai prefix |
| Time | O(n): mỗi phần tử vào window 1 lần, ra nhiều nhất 1 lần | O(n) để dựng `P`, O(1) mỗi truy vấn; đếm bằng hash map: O(n) |
| Space | O(1), hoặc O(σ) cho bộ đếm ký tự (σ: số ký tự khác nhau) | O(n) cho array `P` hoặc hash map |

Prefix Sum dựa vào **phép trừ**: tổng của `a[l..r]` bằng tổng tới `r` trừ tổng trước `l`. Vì vậy nó dùng được cho tổng, số lần đếm, xor; không dùng được cho max hay min, vì không có phép "trừ" max.

## Dấu hiệu phân biệt

| Dấu hiệu trong đề | Chọn | Vì sao |
| --- | --- | --- |
| Mọi phần tử dương, hỏi subarray ngắn nhất / dài nhất có tổng `≥ target` hay `≤ target` | Sliding Window | Expand làm tổng tăng, shrink làm tổng giảm: điều kiện monotonic |
| Có số âm, hỏi tổng **đúng bằng** `k`, hoặc đếm số subarray | Prefix Sum + hash map | Thêm một số âm làm tổng giảm: không biết lúc nào nên shrink |
| Nhiều truy vấn "tổng từ `l` tới `r`" trên array không đổi | Prefix Sum | Dựng `P` một lần, mỗi truy vấn O(1) |
| Substring không có ký tự lặp, chứa đủ các ký tự của `t`, có nhiều nhất `k` ký tự khác nhau | Sliding Window | Điều kiện nằm trên bộ đếm ký tự và vẫn monotonic theo độ dài |
| "Tổng chia hết cho `k`", "số số 0 bằng số số 1" | Prefix Sum | Điều kiện thành "hai prefix cùng số dư" hoặc "hai prefix bằng nhau" |
| Max hoặc min của mọi window dài `k` | Sliding Window + monotonic deque | Max không trừ được, nên Prefix Sum không giúp |
| Cộng một giá trị vào cả subarray `[l, r]` nhiều lần rồi mới đọc kết quả | difference array (Prefix Sum chạy ngược) | Mỗi lần cộng chỉ sửa 2 phần tử; một lần prefix sum cuối cùng cho kết quả |

## Một bài, hai cách

### Bài: Subarray Sum Equals K

Đề (tóm tắt): cho array số nguyên `nums` (có thể có số âm) và số `k`; đếm số subarray có tổng đúng bằng `k`.

**Cách đúng: Prefix Sum + hash map.** Tổng `nums[l..r] = P[r+1] - P[l]`. Với mỗi `r`, số subarray kết thúc tại `r` có tổng `k` bằng số prefix đứng trước có giá trị `P[r+1] - k`. Hash map đếm mỗi giá trị prefix đã xuất hiện bao nhiêu lần.

```java
// Count subarrays whose sum is exactly k; values may be negative
static int subarraySum(int[] nums, int k) {
    Map<Integer, Integer> seen = new HashMap<>(); // prefix sum -> how many times seen
    seen.put(0, 1);                                // the empty prefix
    int prefix = 0, count = 0;
    for (int x : nums) {
        prefix += x;
        count += seen.getOrDefault(prefix - k, 0); // subarrays ending here with sum k
        seen.merge(prefix, 1, Integer::sum);
    }
    return count;
}
```

Dry run với `nums = [5, -3, 1]`, `k = 3`:

```text
x    prefix   prefix - k   seen trước bước này   count
5    5        2            {0:1}                 0
-3   2        -1           {0:1, 5:1}            0
1    3        0            {0:1, 5:1, 2:1}       1   <- subarray [5, -3, 1]
```

Time O(n), space O(n).

**Cách sai: Sliding Window.** Template quen thuộc: expand, shrink khi tổng vượt `k`, đếm khi tổng bằng `k`.

```java
// WRONG when nums has negative numbers (or zeros)
static int windowCount(int[] nums, int k) {
    int left = 0, sum = 0, count = 0;
    for (int right = 0; right < nums.length; right++) {
        sum += nums[right];
        while (sum > k && left <= right) sum -= nums[left++]; // shrink
        if (sum == k) count++;
    }
    return count;
}
```

Phản ví dụ: `nums = [5, -3, 1]`, `k = 3`. Đáp án đúng là 1 (subarray `[5, -3, 1]`), code trả về 0. Ở `right = 0`, tổng là 5 > 3 nên code bỏ số 5 khỏi window; nhưng số 5 vẫn cần, vì hai số sau kéo tổng về đúng 3. Shrink chỉ an toàn khi expand thêm **không bao giờ** làm tổng giảm, tức là mọi số đều dương. Số 0 cũng làm cách đếm này sai: `nums = [0, 0]`, `k = 0` có 3 subarray, code chỉ đếm 2, vì với mỗi `right` nó chỉ đếm một `left`.

**Ngược lại, khi Sliding Window thắng:** Minimum Size Subarray Sum (mọi số dương, tìm subarray ngắn nhất có tổng `≥ target`). Window đúng, O(n) time, O(1) extra space; ví dụ `nums = [4, 1, 1, 3, 5]`, `target = 9` cho 3 (`[1, 3, 5]`). Prefix Sum cũng làm được nhưng phải Binary Search trên `P` (sorted vì mọi số dương): O(n log n) time, O(n) space. Hash map thì không giúp, vì điều kiện là `≥` chứ không phải `=`.

## Bài để luyện phân biệt

- **Minimum Size Subarray Sum** (Sliding Window · Medium): mọi số dương, hỏi ngắn nhất với tổng `≥ target`: điều kiện monotonic, dùng window.
- **Subarray Sum Equals K** (Prefix Sum · Medium): có số âm, hỏi tổng đúng bằng `k`: bài ở trên.
- **Contiguous Array** (Prefix Sum · Medium): đổi 0 thành -1, "số số 0 bằng số số 1" thành "tổng bằng 0", tức hai prefix bằng nhau. Lưu index **đầu tiên** của mỗi giá trị prefix để có subarray dài nhất.
- **Sliding Window Maximum** (Sliding Window · Hard): max không trừ được nên Prefix Sum không dùng được; window dài `k` + monotonic deque.

## Tự kiểm tra

```quiz
q: `nums` có cả số âm, đề hỏi số subarray có tổng đúng bằng `k`. Chọn gì?
- Sliding Window: shrink khi tổng lớn hơn `k`
- Prefix Sum + hash map đếm các prefix đã gặp *
- Sort rồi dùng Two Pointers
why: Có số âm thì expand có thể làm tổng giảm, nên không biết lúc nào shrink. Prefix Sum biến mỗi subarray thành hiệu `P[r+1] - P[l]`, không cần monotonic. Sort làm mất thứ tự nên mất luôn khái niệm subarray.

q: Vì sao Sliding Window đếm sai với `nums = [5, -3, 1]`, `k = 3`?
- Vì window không bao giờ dài quá 2
- Vì nó bỏ số 5 khi tổng vượt 3, dù số âm phía sau kéo tổng về đúng 3 *
- Vì hash map bị trùng key
why: Shrink chỉ an toàn khi thêm phần tử không bao giờ làm tổng giảm. Số `-3` phá điều đó, nên số 5 bị bỏ quá sớm và subarray `[5, -3, 1]` không bao giờ được xét.

q: Mọi số đều dương, hỏi subarray **ngắn nhất** có tổng `≥ target`. Cách nào tốt nhất?
- Sliding Window: O(n) time, O(1) extra space *
- Prefix Sum + hash map: O(n)
- Brute force mọi cặp `(l, r)`: O(n²)
why: Số dương làm tổng tăng khi expand, giảm khi shrink, nên window đúng. Hash map chỉ tìm được prefix **bằng** một giá trị, không tìm được điều kiện `≥`.

q: Đề hỏi max của mọi window dài `k`. Prefix Sum có giúp không?
- Có: max của `a[l..r]` bằng `P[r+1] - P[l]`
- Không: max không "trừ" được như tổng; cần Sliding Window với monotonic deque *
- Có, nếu sort array trước
why: Prefix Sum dựa vào phép trừ: tổng của subarray bằng tổng tới `r` trừ tổng trước `l`. Max không có phép ngược như vậy.

q: Contiguous Array: tìm subarray dài nhất có số số 0 bằng số số 1. Mẹo nào biến nó thành bài Prefix Sum?
- Sort array rồi đếm
- Đổi 0 thành -1: subarray cân bằng có tổng 0, tức hai prefix bằng nhau *
- Dùng window dài cố định 2
why: Sau khi đổi, "bằng nhau" thành "tổng bằng 0", và tổng `a[l..r] = 0` khi `P[r+1] = P[l]`. Lưu index đầu tiên của mỗi giá trị prefix để có subarray dài nhất.
```

## Tài liệu tham khảo

- CLRS (3rd ed.), Chương 4 "Divide-and-Conquer", mục 4.1 "The maximum-subarray problem": cùng loại câu hỏi về subarray; bài tập 4.1-5 dẫn tới lời giải O(n).
- cp-algorithms: [Search the subsegment with the maximum/minimum sum](https://cp-algorithms.com/others/maximum_average_segment.html): tổng của subarray viết thành hiệu hai prefix `s[r] - s[l-1]`.
- cp-algorithms: [Minimum Stack / Minimum Queue](https://cp-algorithms.com/data_structures/stack_queue_modification.html), mục "Finding the minimum for all subarrays of fixed length": window dài cố định với min / max.
- USACO Guide: [Introduction to Prefix Sums](https://usaco.guide/silver/prefix-sums) (có trong tài liệu của mục Prefix Sum).
- GeeksforGeeks: [Sliding Window Technique](https://www.geeksforgeeks.org/dsa/window-sliding-technique/) (có trong tài liệu của mục Sliding Window).
