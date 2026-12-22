# Lý thuyết {#theory}

## Bài toán {#problem}

**Input:** array `a[0..n-1]` và một **thứ tự toàn phần** trên các phần tử: với hai phần tử bất kỳ `x`, `y`, ta luôn biết `x < y`, `x = y` hay `x > y` (với số là phép so sánh thường; với object là một **comparator**).

**Output:** một permutation của `a` sao cho `a[0] ≤ a[1] ≤ … ≤ a[n−1]`.

Ba tính chất dùng để so sánh các thuật toán sort:

- **Comparison sort:** chỉ biết về các phần tử qua phép so sánh hai phần tử. Merge sort, quick sort, insertion sort đều là comparison sort; counting sort thì không.
- **Stable:** hai phần tử bằng nhau giữ nguyên thứ tự ban đầu. Quan trọng khi sort object theo một field, rồi sort tiếp theo field khác.
- **In-place:** chỉ dùng O(1) bộ nhớ thêm (cho phép thêm stack của recursion O(log n)).

**Ví dụ:** `[6, 3, 8, 1, 5, 2, 7, 4]` → `[1, 2, 3, 4, 5, 6, 7, 8]`.

## Ý tưởng {#idea}

**Brute force (selection sort):** mỗi lượt quét phần còn lại tìm số nhỏ nhất, đưa nó lên đầu. Số phép so sánh là `(n−1) + (n−2) + … + 1 = n(n−1)/2`: 28 với `n = 8`, khoảng 5·10⁹ với `n = 10⁵` (cỡ 50 giây với ước lượng 10⁸ phép mỗi giây).

**Phần bị thừa:** mỗi lượt quét lại từ đầu, không dùng gì từ các lần so sánh trước; selection sort vẫn làm đủ `n(n−1)/2` lần so sánh dù array đã sorted sẵn.

**Quan sát then chốt (divide and conquer):** **merge** hai array đã sorted chỉ tốn thời gian tuyến tính, vì phần tử nhỏ nhất còn lại luôn nằm ở đầu một trong hai array. Vậy chia đôi array, sort mỗi nửa (recursion), rồi merge: đó là **merge sort**. Cách đối ngẫu là **quick sort**: chọn một **pivot**, dồn số nhỏ hơn sang trái, số lớn hơn sang phải (**partition**); pivot đã ở đúng chỗ cuối cùng, chỉ còn sort hai bên.

```text
chia:   [6 3 8 1 5 2 7 4]
        [6 3 8 1]  [5 2 7 4]
        [6 3]  [8 1]  [5 2]  [7 4]
        [6]  [3]  [8]  [1]  [5]  [2]  [7]  [4]

merge:  [3 6]  [1 8]  [2 5]  [4 7]
        [1 3 6 8]  [2 4 5 7]
        [1 2 3 4 5 6 7 8]
```

Merge sort sort array 8 số này với 17 phép so sánh, so với 28 của selection sort.

## Thuật toán {#algorithm}

**Merge sort** trên đoạn nửa mở `a[lo..hi)`:

1. Nếu `hi − lo ≤ 1`: đoạn có 0 hoặc 1 phần tử, đã sorted.
2. `mid = lo + (hi − lo) / 2`; sort `a[lo..mid)` và `a[mid..hi)` bằng recursion.
3. Merge: hai pointer `i = lo`, `j = mid`. Khi cả hai nửa còn phần tử, lấy phần tử nhỏ hơn trong `a[i]`, `a[j]` (bằng nhau thì lấy bên trái) đưa vào `tmp`, dời pointer bên đó.
4. Chép nốt nửa còn phần tử, rồi chép `tmp[lo..hi)` về `a`.

```java
// Sorts a[lo..hi) (hi excluded); tmp is a scratch array as long as a
void mergeSort(int[] a, int lo, int hi, int[] tmp) {
    if (hi - lo <= 1) return;                 // 0 or 1 element: already sorted
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, lo, mid, tmp);               // sort the left half
    mergeSort(a, mid, hi, tmp);               // sort the right half
    int i = lo, j = mid, k = lo;              // merge both halves into tmp
    while (i < mid && j < hi) {
        if (a[i] <= a[j]) tmp[k++] = a[i++];  // <= takes the left one on ties: stable
        else tmp[k++] = a[j++];
    }
    while (i < mid) tmp[k++] = a[i++];        // copy what is left of either half
    while (j < hi) tmp[k++] = a[j++];
    for (k = lo; k < hi; k++) a[k] = tmp[k];  // copy back
}
// Call: mergeSort(nums, 0, nums.length, new int[nums.length]);
```

**Quick sort** với partition ba phần (3-way, của Dijkstra) trên `a[lo..hi]`:

1. Nếu `lo ≥ hi`: xong.
2. Chọn pivot `p` **ngẫu nhiên** trong đoạn.
3. Partition thành `< p | = p | > p` bằng ba pointer `lt`, `i`, `gt` (mục Các dạng có dry run).
4. Sort đoạn `< p` và đoạn `> p` bằng recursion; đoạn `= p` đã đúng chỗ.

## Tính đúng đắn {#correctness}

### Merge

**Bất biến** của vòng `while` đầu tiên: `tmp[lo..k)` chứa `k − lo` phần tử nhỏ nhất của hai nửa, theo thứ tự tăng dần; `a[i]` là phần tử nhỏ nhất chưa lấy của nửa trái, `a[j]` của nửa phải.

- **Khởi tạo:** `k = lo`, `tmp[lo..lo)` rỗng; `a[lo]` và `a[mid]` là phần tử nhỏ nhất của hai nửa vì mỗi nửa đã sorted.
- **Duy trì:** phần tử nhỏ nhất còn lại của cả hai nửa là `min(a[i], a[j])`, vì mọi phần tử chưa lấy của nửa trái `≥ a[i]` và của nửa phải `≥ a[j]`. Đưa nó vào `tmp[k]` thì nó `≥` mọi phần tử đã có trong `tmp` và `≤` mọi phần tử còn lại.
- **Kết thúc:** một nửa hết phần tử; phần còn lại của nửa kia đã sorted và `≥` mọi phần tử trong `tmp`, chép nốt là xong.

**Merge sort đúng** theo quy nạp trên độ dài đoạn: đoạn dài 0 hoặc 1 đã sorted; đoạn dài hơn có hai nửa đã sorted (giả thiết quy nạp), merge cho ra đoạn sorted.

**Stable:** khi `a[i] = a[j]`, dấu `<=` lấy phần tử bên trái trước, mà phần tử bên trái đứng trước trong input. Đổi thành `<` thì mất tính stable.

### Partition ba phần

**Bất biến:** `a[lo..lt) < p`, `a[lt..i) = p`, `a[i..gt]` chưa xét, `a(gt..hi] > p`. Mỗi bước thu nhỏ đoạn chưa xét đúng một phần tử (hoặc `i` tăng, hoặc `gt` giảm), nên vòng lặp dừng khi `i > gt` và ba vùng phủ cả đoạn.

### Cận dưới Ω(n log n) cho comparison sort

Mọi comparison sort, chạy trên input kích thước `n`, có thể vẽ thành một **decision tree**: mỗi node trong là một phép so sánh `a[i] ≤ a[j]?`, hai nhánh là hai kết quả, mỗi leaf là một permutation đầu ra. Thuật toán đúng thì mỗi permutation trong `n!` permutation của input phải tới một leaf riêng, nên cây có ít nhất `n!` leaf. Binary tree cao `h` có nhiều nhất `2ʰ` leaf, nên:

`2ʰ ≥ n!`  ⇒  `h ≥ log₂(n!) ≥ log₂((n/2)^(n/2)) = (n/2)·log₂(n/2) = Ω(n log n)`.

`h` là số phép so sánh ở worst case. Với `n = 8`: `log₂(8!) = log₂ 40320 ≈ 15.3`, nên **mọi** comparison sort cần ít nhất 16 phép so sánh cho một input 8 phần tử nào đó. Merge sort đạt Θ(n log n), nên nó **tối ưu** trong lớp comparison sort. Counting sort vượt được cận này vì nó không so sánh, mà dùng giá trị làm index.

## Độ phức tạp {#complexity}

**Merge sort.** Gọi `T(n)` là thời gian sort `n` phần tử: hai lời gọi trên nửa kích thước cộng merge tuyến tính, `T(n) = 2T(n/2) + Θ(n)`. Theo **Master theorem** (`T(n) = aT(n/b) + f(n)` với `a = 2`, `b = 2`): `n^(log_b a) = n` và `f(n) = Θ(n)`, đúng trường hợp 2, nên `T(n) = Θ(n log n)`. Trực giác: cây recursion có `⌈log₂ n⌉` tầng (17 tầng với `n = 10⁵`), mỗi tầng merge tổng cộng `n` phần tử. Đếm thật trên 10⁵ số ngẫu nhiên: 1 536 453 phép so sánh, giữa cận dưới `log₂(10⁵!) ≈ 1.52·10⁶` và `n·log₂ n ≈ 1.66·10⁶`. Space Θ(n) cho `tmp`.

**Quick sort.**

- **Worst case Θ(n²):** pivot luôn là phần tử nhỏ nhất (hoặc lớn nhất), ví dụ lấy phần tử đầu trên một sorted array. Mỗi lượt chỉ bớt một phần tử: `T(n) = T(n−1) + Θ(n)`. Với `n = 10⁵` là `n(n−1)/2 ≈ 5·10⁹` phép so sánh.
- **Expected Θ(n log n) với pivot ngẫu nhiên:** gọi `z₁ < z₂ < … < zₙ` là các phần tử theo thứ tự đúng. `zᵢ` và `zⱼ` được so sánh với nhau khi và chỉ khi pivot đầu tiên được chọn trong `{zᵢ, …, zⱼ}` là `zᵢ` hoặc `zⱼ`, xác suất `2/(j − i + 1)`. Cộng trên mọi cặp: số phép so sánh kỳ vọng `≤ Σᵢ Σₖ 2/(k + 1) < 2n·Hₙ = O(n log n)`, với `Hₙ = 1 + 1/2 + … + 1/n ≈ ln n`.
- Space: stack của recursion, O(log n) kỳ vọng.

| Thuật toán | Tốt nhất | Trung bình | Xấu nhất | Extra space | Stable |
| --- | --- | --- | --- | --- | --- |
| Selection sort | Θ(n²) | Θ(n²) | Θ(n²) | O(1) | Không |
| Insertion sort | Θ(n) | Θ(n²) | Θ(n²) | O(1) | Có |
| Merge sort | Θ(n log n) | Θ(n log n) | Θ(n log n) | Θ(n) | Có |
| Quick sort, pivot ngẫu nhiên | Θ(n log n) | Θ(n log n) kỳ vọng | Θ(n²) | O(log n) kỳ vọng | Không |
| Counting sort, giá trị trong `[0, k)` | Θ(n + k) | Θ(n + k) | Θ(n + k) | Θ(n + k) | Có (bản dùng prefix sum) |

Java: `Arrays.sort(int[])` dùng Dual-Pivot Quicksort; `Arrays.sort(Object[])` và `List.sort` dùng TimSort, một biến thể của merge sort, nên **stable**.

## Các dạng {#variants}

### Merge sort và merge {#merge-sort}

**Dấu hiệu:** tự cài sort O(n log n) worst case, cần stable; merge hai sorted array.

**Khác template:** Merge Sorted Array chỉ có bước merge, và kết quả phải nằm trong `nums1` (có `n` ô trống ở cuối). Merge từ **cuối** về đầu, lấy số lớn hơn trước, để không ghi đè số chưa xét:

```java
int i = m - 1, j = n - 1, k = m + n - 1;
while (j >= 0)                                   // nums2 empty: the rest is in place
    nums1[k--] = (i >= 0 && nums1[i] > nums2[j]) ? nums1[i--] : nums2[j--];
```

`nums1 = [1, 2, 3, 0, 0, 0]`, `m = 3`, `nums2 = [2, 5, 6]` → `[1, 2, 2, 3, 5, 6]`.

### Partition và quick sort {#partition}

**Dấu hiệu:** chia array quanh một giá trị; chỉ có 2–3 loại giá trị; tìm phần tử thứ `k` (median) mà không cần sort hết.

**Khác template:** chỉ chạy **một** lượt partition (Quicksort 1 – Partition, Sort Colors), hoặc chỉ recursion vào **một** bên chứa vị trí `k` (quickselect, Find the Median).

```java
int lt = lo, i = lo, gt = hi;
while (i <= gt) {
    if (a[i] < p) swap(a, lt++, i++);
    else if (a[i] > p) swap(a, i, gt--);   // i stays: the value from gt is not checked yet
    else i++;
}
```

Dry run với `p = 4`:

```text
lt  i  gt  array             a[i]   quyết định
0   0  6   [4 7 2 4 1 6 3]   4      = p → i++
0   1  6   [4 7 2 4 1 6 3]   7      > p → swap với a[6], gt--
0   1  5   [4 3 2 4 1 6 7]   3      < p → swap với a[0], lt++, i++
1   2  5   [3 4 2 4 1 6 7]   2      < p → swap với a[1], lt++, i++
2   3  5   [3 2 4 4 1 6 7]   4      = p → i++
2   4  5   [3 2 4 4 1 6 7]   1      < p → swap với a[2], lt++, i++
3   5  5   [3 2 1 4 4 6 7]   6      > p → swap với a[5], gt--
3   5  4   [3 2 1 4 4 6 7]          i > gt → dừng
```

Kết quả: `a[0..3) = [3 2 1] < 4`, `a[3..5) = [4 4]`, `a[5..7) = [6 7] > 4`. Sort Colors là đúng một lượt này với `p = 1`. Quickselect trên `[0, 1, 2, 4, 6, 5, 3]` tìm phần tử thứ 3 (đếm từ 0) ra median 3, expected Θ(n).

### Sort O(n²) cơ bản {#elementary}

**Dấu hiệu:** đề bắt cài đúng insertion sort hay bubble sort, in từng bước, hoặc đếm số swap.

**Khác template:** không chia đôi. Insertion sort giữ bất biến "`a[0..i)` là `i` phần tử đầu của input, đã sorted", rồi chèn `a[i]` vào đúng chỗ bằng cách dời các phần tử lớn hơn sang phải:

```java
for (int i = 1; i < a.length; i++) {
    int key = a[i], j = i - 1;
    while (j >= 0 && a[j] > key) { a[j + 1] = a[j]; j--; }
    a[j + 1] = key;
}
```

```text
i  key  sau bước i
1  2    [2 5 4 6 1 3]
2  4    [2 4 5 6 1 3]
3  6    [2 4 5 6 1 3]
4  1    [1 2 4 5 6 3]
5  3    [1 2 3 4 5 6]
```

Insertion sort tốn Θ(n) trên array gần sorted: đó là lý do TimSort dùng nó cho các đoạn ngắn. Bubble sort swap đúng một lần cho mỗi **inversion** (cặp `i < j` mà `a[i] > a[j]`): `[3, 2, 1]` có 3 inversion, 3 swap. Minimum Swaps 2 (permutation của `1..n`): mỗi **cycle** dài `L` cần `L − 1` swap, nên đáp án là `n −` (số cycle); `[4, 3, 1, 2]` là một cycle dài 4, cần 3 swap.

### Comparator {#comparator}

**Dấu hiệu:** thứ tự không phải số tăng dần: nhiều tiêu chí, giảm dần, theo string ghép.

**Khác template:** dùng sort có sẵn, chỉ viết hàm so sánh. Comparator `compare(p, q)` trả số **âm** nếu `p` đứng trước, **dương** nếu đứng sau, **0** nếu ngang nhau; nó phải nhất quán (`compare(p, q)` và `compare(q, p)` ngược dấu) và **bắc cầu**, nếu không TimSort có thể throw `IllegalArgumentException: Comparison method violates its general contract`.

```java
players.sort((p, q) -> {
    if (p.score != q.score) return Integer.compare(q.score, p.score); // higher score first
    return p.name.compareTo(q.name);                                  // then name A to Z
});
```

```text
trước:  (lan, 80) (an, 95) (binh, 80) (chi, 70)
sau:    (an, 95) (binh, 80) (lan, 80) (chi, 70)
```

Largest Number: đặt `x` trước `y` nếu `x + y > y + x` (so như string): `"3" + "30" = "330" > "303"`, nên `3` đứng trước `30`. `[3, 30, 34, 5, 9]` → `"9534330"`.

### Counting sort {#counting-sort}

**Dấu hiệu:** giá trị nằm trong một miền nhỏ `[0, k)` (0..2, 0..200), `n` lớn.

**Khác template:** không so sánh; đếm `cnt[v]` rồi ghi lại theo thứ tự `v`. `[2, 0, 2, 1, 0]` → `cnt = [2, 1, 2]` → `[0, 0, 1, 2, 2]`. Θ(n + k) time, Θ(k) space. Fraudulent Activity Notifications: chi tiêu mỗi ngày trong `0..200`, cần median của `d` ngày trước, mỗi ngày một lần. Giữ `cnt` của window `d` ngày (thêm ngày mới, bớt ngày cũ), và tìm median bằng cách đi qua 201 ô của `cnt`: mỗi ngày O(201) thay vì sort lại O(d log d). Với chi tiêu `[2, 3, 4, 2, 3, 6, 8, 4, 5]`, `d = 5`: 2 lần cảnh báo.

### Sort rồi greedy {#sort-greedy}

**Dấu hiệu:** chọn nhiều phần tử nhất (hay rẻ nhất) trong một ngân sách.

**Khác template:** sort chỉ là bước chuẩn bị; phần chính là chứng minh greedy đúng, dạy ở pattern Greedy. Mark and Toys: giá `[1, 12, 5, 111, 200, 1000, 10]`, ngân sách 50: sort tăng dần, lấy 1, 5, 10, 12 (tổng 28), món tiếp theo 111 vượt phần còn lại 22: mua được 4 món.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Cấm hàm sort có sẵn, hỏi về stable, in-place, worst case | Tự cài merge sort (hay quick sort ngẫu nhiên) |
| Merge hai sorted array, kết quả nằm trong array thứ nhất | Merge từ cuối |
| Chỉ 2–3 giá trị khác nhau, sort in-place một lượt | Partition ba phần |
| Phần tử thứ `k`, median, không cần thứ tự cả array | Quickselect (hoặc heap) |
| Nhiều tiêu chí, giảm dần, ghép string | Comparator |
| Giá trị trong miền nhỏ, `n` lớn | Counting sort |
| Đếm swap, in từng bước của insertion / bubble sort | Sort O(n²) cơ bản |

| Dễ nhầm với | Khi nào dùng cái nào |
| --- | --- |
| Sort cả array và heap (giai đoạn 2) | Chỉ cần `k` phần tử nhỏ nhất với `k` nhỏ: heap cỡ `k`, O(n log k). Cần thứ tự của mọi phần tử: sort O(n log n) |
| Comparison sort và counting sort | Counting sort chỉ đúng khi giá trị là số nguyên trong miền nhỏ; miền tới 10⁹ thì array đếm không vừa bộ nhớ |

## Lỗi thường gặp {#pitfalls}

- **Comparator xếp sai với số lớn.** Nguyên nhân: viết `x - y`; với `x = 2·10⁹`, `y = −2·10⁹` hiệu overflow thành `−294967296`. Sửa: `Integer.compare(x, y)` (Sorting: Comparator).
- **Quick sort TLE trên input đã sorted hay toàn số bằng nhau.** Nguyên nhân: pivot cố định (phần tử đầu) cho Θ(n²); partition hai phần đẩy mọi số bằng pivot sang một bên. Sửa: pivot ngẫu nhiên và partition ba phần (Sort an Array).
- **Merge Sorted Array ghi đè số chưa xét.** Nguyên nhân: merge từ đầu vào `nums1`. Sửa: merge từ cuối.
- **Mất tính stable.** Nguyên nhân: merge dùng `<` thay vì `<=`. Sửa: bằng nhau thì lấy bên trái.
- **Largest Number trả `"00"`.** Nguyên nhân: mọi số bằng 0. Sửa: nếu phần tử đầu sau khi sort là `"0"` thì trả `"0"`.
- **Không gọi được `Arrays.sort(a, comparator)` với `int[] a`.** Nguyên nhân: comparator chỉ dùng cho array object. Sửa: dùng `Integer[]`, hoặc sort `int[]` tăng dần rồi đọc ngược.

## Tự kiểm tra {#self-check}

```quiz
q: Khi merge `[1 3 6 8]` với `[2 4 5 7]`, vì sao chỉ cần so hai phần tử ở hai pointer?
- Vì hai array có cùng độ dài
- Vì mỗi nửa đã sorted, nên phần tử nhỏ nhất còn lại của cả hai nửa là một trong hai phần tử ở pointer *
- Vì merge sort luôn so đúng `n` lần
- Vì các phần tử phía sau đã được so ở tầng dưới
why: Mọi phần tử chưa lấy của nửa trái `≥ a[i]`, của nửa phải `≥ a[j]`; nên `min(a[i], a[j])` là nhỏ nhất trong phần còn lại. Đó là bất biến của bước merge.
q: Vì sao không comparison sort nào nhanh hơn Ω(n log n) ở worst case?
- Vì phép so sánh tốn O(log n)
- Vì decision tree phải có ít nhất `n!` leaf, nên cao ít nhất `log₂(n!) = Ω(n log n)` *
- Vì phải đọc mỗi phần tử `log n` lần
- Vì recursion luôn có `log n` tầng
why: Mỗi permutation của input cần một leaf riêng; binary tree cao `h` có tối đa `2ʰ` leaf, nên `h ≥ log₂(n!)`.
q: `T(n) = 2T(n/2) + Θ(n)` cho ra gì?
- Θ(n)
- Θ(n log n) *
- Θ(n²)
- Θ(log n)
why: Master theorem với `a = b = 2`: `n^(log₂ 2) = n` bằng bậc của `f(n)`, trường hợp 2, nên Θ(n log n).
q: Quick sort lấy pivot là phần tử đầu tiên. Input nào làm nó chạy Θ(n²)?
- Array ngẫu nhiên
- Array đã sorted *
- Array có `n` phần tử khác nhau
- Không có input nào; quick sort luôn Θ(n log n)
why: Trên sorted array, pivot đầu luôn nhỏ nhất, mỗi lượt chỉ bớt một phần tử: `T(n) = T(n−1) + Θ(n)`. Pivot ngẫu nhiên đưa kỳ vọng về Θ(n log n).
q: Trong partition ba phần, vì sao swap `a[i]` với `a[gt]` xong thì **không** tăng `i`?
- Để tránh vượt quá array
- Vì giá trị vừa đổi từ `gt` về chưa được xét *
- Vì `a[gt]` luôn bằng pivot
- Vì `gt` đã giảm nên `i` phải giữ để cân bằng
why: Vùng `a[i..gt]` là chưa xét; giá trị mới ở `a[i]` đến từ vùng đó, nên phải so nó với pivot ở vòng sau.
q: Đổi dòng nào trong merge sort thì nó **mất** tính stable?
- `mid = lo + (hi - lo) / 2` thành `(lo + hi) / 2`
- `if (a[i] <= a[j])` thành `if (a[i] < a[j])` *
- Chép nửa phải trước nửa trái ở bước chép nốt
- Gọi `mergeSort` cho nửa phải trước nửa trái
why: Với `<`, khi hai phần tử bằng nhau, phần tử bên phải (đứng sau trong input) được lấy trước. Hai lựa chọn chép nốt và thứ tự gọi không đổi kết quả.
```

# Thực hành {#practice}

## Bài mẫu: Sort an Array {#worked-example}

**Đề (tóm tắt):** sort tăng dần một array số nguyên `nums` (có thể âm, có thể trùng nhau), không dùng hàm sort có sẵn, trong O(n log n).

**Phân tích.** `n` tới cỡ 5·10⁴, nên Θ(n²) (khoảng 1.25·10⁹ phép) là TLE; cần Θ(n log n). Hai lựa chọn: merge sort (Θ(n log n) worst case, Θ(n) space) hoặc quick sort ngẫu nhiên (Θ(n log n) kỳ vọng). Test của bài có nhiều số trùng, nên quick sort phải partition ba phần. Chọn **merge sort**: đảm bảo worst case, không phụ thuộc may rủi.

**Dry run** lần merge cuối, `trái = [1 3 6 8]`, `phải = [2 4 5 7]`:

```text
bước  a[i]  a[j]  so sánh  lấy         tmp
1     1     2     1 ≤ 2    1 (trái)    1
2     3     2     3 > 2    2 (phải)    1 2
3     3     4     3 ≤ 4    3 (trái)    1 2 3
4     6     4     6 > 4    4 (phải)    1 2 3 4
5     6     5     6 > 5    5 (phải)    1 2 3 4 5
6     6     7     6 ≤ 7    6 (trái)    1 2 3 4 5 6
7     8     7     8 > 7    7 (phải)    1 2 3 4 5 6 7
8     8     hết   -        8 (trái)    1 2 3 4 5 6 7 8
```

Lần merge này tốn 7 phép so sánh; cả quá trình trên `[6, 3, 8, 1, 5, 2, 7, 4]` tốn 17.

**Code:**

```java
class Solution {
    public int[] sortArray(int[] nums) {
        mergeSort(nums, 0, nums.length, new int[nums.length]);
        return nums;
    }

    private void mergeSort(int[] a, int lo, int hi, int[] tmp) {
        if (hi - lo <= 1) return;
        int mid = lo + (hi - lo) / 2;
        mergeSort(a, lo, mid, tmp);
        mergeSort(a, mid, hi, tmp);
        int i = lo, j = mid, k = lo;
        while (i < mid && j < hi) tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++];
        while (i < mid) tmp[k++] = a[i++];
        while (j < hi) tmp[k++] = a[j++];
        for (k = lo; k < hi; k++) a[k] = tmp[k];
    }
}
```

**Độ phức tạp:** Θ(n log n) time ở mọi input; Θ(n) space cho `tmp`, cộng O(log n) stack.

**Edge case:** `n = 1` (trả ngay); mọi số bằng nhau (vẫn Θ(n log n), không suy biến như quick sort hai phần); số âm (không ảnh hưởng, chỉ so sánh); array đã sorted.

## Luyện template {#template-drill}

```parsons
title: Merge sort
---
void mergeSort(int[] a, int lo, int hi, int[] tmp) {
    if (hi - lo <= 1) return;                       // @key
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, lo, mid, tmp);
    mergeSort(a, mid, hi, tmp);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) {
        if (a[i] <= a[j]) tmp[k++] = a[i++];        // @key
        else tmp[k++] = a[j++];
    }
    while (i < mid) tmp[k++] = a[i++];              // @key
    while (j < hi) tmp[k++] = a[j++];
    for (k = lo; k < hi; k++) a[k] = tmp[k];        // @key
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, Introduction to Algorithms (CLRS, 3rd ed.): chương 2 "Getting Started" (mục 2.1 "Insertion sort" với loop invariant, mục 2.3 "Designing algorithms" về merge sort); chương 4 "Divide-and-Conquer", mục 4.5 "The master method for solving recurrences"; chương 7 "Quicksort" (mục 7.3 bản ngẫu nhiên, 7.4 phân tích); chương 8 "Sorting in Linear Time" (mục 8.1 "Lower bounds for sorting", 8.2 "Counting sort"); chương 9 "Medians and Order Statistics" (quickselect).
- Sedgewick, Wayne, Algorithms (4th ed.), chương 2 "Sorting": 2.1 "Elementary Sorts", 2.2 "Mergesort", 2.3 "Quicksort" (có 3-way partitioning), 2.5 "Applications" (stability, comparator).
- [Coursera: Algorithms, Part I (Princeton)](https://www.coursera.org/learn/algorithms-part1): khoá học đi kèm sách của Sedgewick.
- [VisuAlgo: Sorting](https://visualgo.net/en/sorting): animation từng thuật toán.
- [Tech Interview Handbook: Sorting and searching](https://www.techinterviewhandbook.org/algorithms/sorting-searching/): bảng complexity và lưu ý khi phỏng vấn.
- [LeetCode tag: Sorting](https://leetcode.com/problem-list/sorting/): luyện thêm.
