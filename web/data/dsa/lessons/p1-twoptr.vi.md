# Lý thuyết {#theory}

## Bài toán {#problem}

Two Pointers là kỹ thuật duyệt **không gian các cặp index** bằng hai biến index, gọi là hai **pointer**, mỗi biến chỉ đi theo một chiều. Thay vì thử mọi cặp, mỗi bước dời một pointer và **loại hẳn** một phần tử khỏi mọi cặp còn lại.

**Ký hiệu dùng suốt bài.**

- `a[0..n-1]`: array input, `n` phần tử. Ở dạng chính, `a` **sorted** không giảm: `a[0] ≤ a[1] ≤ ... ≤ a[n-1]`.
- Không gian tìm kiếm: các cặp `(i, j)` với `0 ≤ i < j < n`, có `n(n - 1)/2` cặp.
- `L`, `R`: hai pointer, ban đầu `L = 0`, `R = n - 1`. Đoạn `[L, R]` gọi là **window** còn lại: những cặp chưa bị loại đều có cả hai index trong đó.
- `sum = a[L] + a[R]`.

**Bài đại diện (Two Sum trên sorted array).** Input: `a` sorted và số nguyên `target`. Output: một cặp `(i, j)`, `i < j`, với `a[i] + a[j] = target`; không có thì trả về array rỗng.

Ví dụ: `a = [1, 2, 4, 7, 11, 15]`, `target = 15`. Đáp án `(2, 4)`, vì `a[2] + a[4] = 4 + 11 = 15`.

Ngoài dạng tìm cặp, cùng hai pointer còn có những cách đi khác (cả hai cùng đi từ trái, mỗi pointer trên một array); phần Các dạng trình bày từng cách.

## Ý tưởng {#idea}

**Brute force.** Thử mọi cặp:

```java
for (int i = 0; i < n; i++)
    for (int j = i + 1; j < n; j++)
        if (a[i] + a[j] == target) return new int[]{i, j};
```

`n(n - 1)/2` cặp, tức **O(n²)**. Với `n = 10⁵` là khoảng 5·10⁹ phép cộng, trong khi máy chạy khoảng 10⁸ phép tính mỗi giây.

**Phần bị thừa.** Brute force không dùng tới việc `a` đã sorted. Viết tổng của mọi cặp thành một bảng, hàng `i`, cột `j`:

```text
i\j    j=1  j=2  j=3  j=4  j=5
i=0      3    5    8   12   16
i=1           6    9   13   17
i=2               11   15   19
i=3                    18   22
i=4                         26
```

Vì `a` sorted, mỗi **hàng tăng dần sang phải** và mỗi **cột tăng dần xuống dưới**. Brute force đọc cả 15 ô, dù chỉ một ô có thể bằng 15.

**Quan sát then chốt.** Đứng ở góc trên phải của phần bảng còn lại, ô `(L, R)`:

- `sum > target`: ô này là ô **nhỏ nhất** của cột `R` (mọi ô khác trong cột nằm dưới nó). Nhỏ nhất mà đã lớn quá thì **cả cột `R`** lớn quá: bỏ cột, `R--`.
- `sum < target`: ô này là ô **lớn nhất** của hàng `L`. Lớn nhất mà còn nhỏ quá thì **cả hàng `L`** nhỏ quá: bỏ hàng, `L++`.

Mỗi lần so sánh loại một hàng hoặc một cột, thay vì một ô. Ở ví dụ: 16 > 15 bỏ cột 5; 12 < 15 bỏ hàng 0; 13 < 15 bỏ hàng 1; gặp 15 ở ô `(2, 4)`. Bốn ô thay vì mười lăm.

```viz
scene: two-pointers-opposite
input: 1, 2, 4, 7, 11, 15
target: 15
predict: true
```

## Thuật toán {#algorithm}

1. Đặt `L = 0`, `R = n - 1`.
2. Trong khi `L < R`:
   1. Tính `sum = a[L] + a[R]`.
   2. `sum = target`: trả về `(L, R)`.
   3. `sum > target`: `R--` (bỏ `a[R]`).
   4. `sum < target`: `L++` (bỏ `a[L]`).
3. Vòng kết thúc mà chưa trả về: không có cặp nào.

```java
int[] twoSumSorted(int[] a, int target) {
    int left = 0, right = a.length - 1;
    while (left < right) {                    // the window holds at least one pair
        int sum = a[left] + a[right];
        if (sum == target) return new int[]{left, right};
        if (sum > target) right--;            // a[right] is too big for every partner left
        else left++;                          // a[left] is too small for every partner left
    }
    return new int[0];                        // no pair
}
```

Điều kiện là `left < right` chứ không phải `<=`: `left == right` nghĩa là chỉ còn một phần tử, không còn cặp nào.

## Tính đúng đắn {#correctness}

**Invariant.** Ở đầu mỗi vòng lặp: mọi cặp `(i, j)` có `a[i] + a[j] = target` đều thoả `L ≤ i < j ≤ R`. Nói cách khác, mọi cặp có một index nằm ngoài `[L, R]` đã được chứng minh là không phải đáp án.

**Khởi tạo.** `L = 0`, `R = n - 1`: mọi cặp đều nằm trong `[0, n - 1]`.

**Duy trì.** Giả sử invariant đúng và chưa tìm thấy.

- `sum > target`. Với mọi `i` trong `[L, R - 1]`: `a[i] ≥ a[L]` (sorted), nên `a[i] + a[R] ≥ a[L] + a[R] > target`. Không cặp nào dùng index `R` là đáp án; mọi đáp án có `j ≤ R - 1`. Sau `R--`, invariant vẫn đúng.
- `sum < target`. Với mọi `j` trong `[L + 1, R]`: `a[j] ≤ a[R]`, nên `a[L] + a[j] ≤ a[L] + a[R] < target`. Không cặp nào dùng index `L`; sau `L++`, invariant vẫn đúng.

**Kết thúc.** Mỗi vòng giảm `R - L` đúng 1, nên vòng lặp dừng sau tối đa `n - 1` vòng. Nếu trả về `(L, R)` thì đó là một đáp án (đã kiểm tra `sum == target`). Nếu dừng vì `L ≥ R`, window không còn cặp nào; theo invariant, không có đáp án. Vậy thuật toán **không bỏ sót**: nếu đáp án tồn tại, nó luôn nằm trong window, và window chỉ hết khi đã tìm thấy.

Cả hai nhánh đều dùng `a` sorted. Với array **unsorted**, lập luận gãy: `[8, 5, 11, 6, 3, 4]`, `target = 10` có cặp `6 + 4`, nhưng chạy template trên nó trả về array rỗng.

## Độ phức tạp {#complexity}

**Time.** Đại lượng `R - L` bắt đầu ở `n - 1`, giảm đúng 1 mỗi vòng và không bao giờ âm: tối đa `n - 1` vòng, mỗi vòng O(1). Tổng **O(n)**. Nếu đề cho array unsorted mà vẫn muốn dùng cách này, cộng thêm O(n log n) để sort.

**Space.** Hai biến index: **O(1)** extra space.

| Cách giải (array đã sorted) | Time       | Extra space |
| --------------------------- | ---------- | ----------- |
| Brute force                 | O(n²)      | O(1)        |
| Binary Search partner       | O(n log n) | O(1)        |
| Hash map một lượt           | O(n)       | O(n)        |
| Two Pointers                | O(n)       | O(1)        |

## Các dạng {#variants}

Bốn dạng dưới đây khác nhau ở **chỗ hai pointer bắt đầu** và **quy tắc dời**. Mỗi quy tắc dời đều phải kèm lý do vì sao phần tử bị bỏ không thể nằm trong đáp án.

### Opposite Direction {#opposite}

**Dấu hiệu.** Array sorted và cần một cặp có tổng / hiệu cho trước; kiểm tra palindrome hay tính đối xứng; chọn hai index `i < j` để tối ưu một đại lượng mà biết chắc đầu nào "kém hơn".

**Khác template.** Chỉ đổi điều kiện dời. Ba quy tắc hay gặp:

```java
// Valid Palindrome: compare both ends, move both inwards
if (s.charAt(l) != s.charAt(r)) return false;
l++; r--;

// Container With Most Water: area = (r - l) * min(h[l], h[r]); drop the shorter side
best = Math.max(best, (r - l) * Math.min(h[l], h[r]));
if (h[l] < h[r]) l++; else r--;

// Trapping Rain Water: the side with the smaller max is already decided
if (h[l] < h[r]) { leftMax = Math.max(leftMax, h[l]); water += leftMax - h[l]; l++; }
else             { rightMax = Math.max(rightMax, h[r]); water += rightMax - h[r]; r--; }
```

**Ví dụ.** `"racecar"`: so `r` với `r`, `a` với `a`, `c` với `c`, rồi hai pointer gặp nhau ở `e`: palindrome. Valid Palindrome còn bỏ qua ký tự không phải chữ hay số và không phân biệt hoa thường, nên `"A man, a plan, a canal: Panama"` là palindrome còn `"race a car"` thì không.

Container With Most Water, `h = [1, 8, 6, 2, 5, 4, 8, 3, 7]`: lúc `l = 0`, `r = 8`, diện tích `8 × min(1, 7) = 8`. Cột `l` thấp hơn: mọi cặp `(0, k)` với `k < 8` có chiều rộng nhỏ hơn và chiều cao vẫn không quá `h[0] = 1`, nên không cặp nào hơn 8: bỏ cột 0. Bước sau `(1, 8)` cho `7 × 7 = 49`, là đáp án. Trapping Rain Water với `[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]` cho 6 đơn vị nước.

### Cố định một phần tử: k-Sum {#k-sum}

**Dấu hiệu.** Tìm **bộ ba** (bộ bốn) có tổng bằng hoặc gần `target` nhất; "trả về mọi bộ, không lặp bộ nào".

**Khác template.** Sort, rồi một vòng ngoài cố định `a[i]`; bên trong chạy Opposite Direction trên `[i + 1, n - 1]` với tổng cần tìm `target - a[i]`. Bỏ qua duplicate để không sinh bộ lặp:

```java
Arrays.sort(a);
for (int i = 0; i < n - 2; i++) {
    if (i > 0 && a[i] == a[i - 1]) continue;          // same first value: skip
    int l = i + 1, r = n - 1;
    while (l < r) {
        int sum = a[i] + a[l] + a[r];
        if (sum == 0) {
            res.add(List.of(a[i], a[l], a[r]));
            l++; r--;
            while (l < r && a[l] == a[l - 1]) l++;    // skip equal second values
        } else if (sum < 0) l++;
        else r--;
    }
}
```

**Ví dụ.** 3Sum, `[-1, 0, 1, 2, -1, -4]` sort thành `[-4, -1, -1, 0, 1, 2]`. Cố định `-4`: không cặp nào có tổng 4. Cố định `-1` (index 1): tìm được `[-1, -1, 2]` và `[-1, 0, 1]`. Cố định `-1` ở index 2: bỏ qua vì là duplicate của giá trị trước. Kết quả `[[-1, -1, 2], [-1, 0, 1]]`.

Time: sort O(n log n) cộng `n` lần Opposite O(n), tổng **O(n²)**; tổng quát k-Sum là O(n^(k-1)). 3Sum Closest giữ tổng gần `target` nhất thay vì tìm tổng bằng (`[-1, 2, 1, -4]`, `target = 1` cho 2). 4Sum thêm một vòng ngoài và phải cộng bằng `long`.

### Same Direction: read / write {#same-direction}

**Dấu hiệu.** Sửa array **in-place**: xoá, lọc, dồn phần tử, giữ thứ tự, "trả về độ dài mới"; hay hai pointer cùng tiến trên sorted array để giữ một khoảng cách (hiệu bằng `k`).

**Khác template.** Cả hai pointer bắt đầu ở đầu và chỉ tiến. `read` đi qua mọi phần tử; `write` là chỗ ghi phần tử được giữ tiếp theo. Invariant: `a[0..write-1]` là kết quả của prefix `a[0..read-1]`.

```java
int write = 1;                                   // a[0] is always kept
for (int read = 1; read < a.length; read++) {
    if (a[read] != a[write - 1]) {               // differs from the last kept value
        a[write] = a[read];
        write++;
    }
}
return write;                                    // a[0..write-1] is the result
```

**Ví dụ.** Remove Duplicates from Sorted Array, `[1, 1, 2, 3, 3]`:

```text
read = 1:  a[1] = 1 == a[write-1] = 1  → bỏ qua                       write = 1
read = 2:  a[2] = 2 != 1               → ghi a[1] = 2  [1, 2, 2, 3, 3]  write = 2
read = 3:  a[3] = 3 != 2               → ghi a[2] = 3  [1, 2, 3, 3, 3]  write = 3
read = 4:  a[4] = 3 == 3               → bỏ qua                       write = 3
kết quả: 3 phần tử đầu [1, 2, 3]
```

```viz
scene: two-pointers-same
input: 1, 1, 2, 3, 3
predict: true
```

Cùng template: Move Zeroes giữ số khác 0 rồi ghi 0 vào phần còn lại (`[0, 1, 0, 3, 12]` thành `[1, 3, 12, 0, 0]`); Remove Duplicates II cho phép mỗi giá trị hai lần, nên so với `a[write - 2]`. Pairs (đếm cặp có hiệu `k` trên array các giá trị khác nhau) sort rồi cho `j` chạy trước `i`: hiệu nhỏ quá thì `j++`, lớn quá thì `i++`; `[1, 5, 3, 4, 2]`, `k = 2` có 3 cặp.

### Hai sequence, mỗi sequence một pointer {#two-sequences}

**Dấu hiệu.** Hai array hay string có thứ tự; kiểm tra subsequence, merge, giao, hoặc chọn phần tử từ đầu của hai dãy dưới một mức tổng tối đa.

**Khác template.** `i` chạy trên dãy thứ nhất, `j` trên dãy thứ hai; mỗi bước tiến pointer đang "chậm hơn" hoặc pointer vừa khớp:

```java
// Is Subsequence: i = next char of s still to match
int i = 0;
for (int j = 0; j < t.length() && i < s.length(); j++)
    if (s.charAt(i) == t.charAt(j)) i++;
return i == s.length();
```

**Ví dụ.** `s = "abc"`, `t = "ahbgdc"`: `a` khớp ở `t[0]`, `b` ở `t[2]`, `c` ở `t[5]`: là subsequence. `"axc"` không khớp được `x`: không phải. Vì sao greedy khớp sớm là đúng: nếu `s[i]` khớp được ở nhiều index của `t`, khớp ở index nhỏ nhất để lại phần đuôi dài nhất cho `s[i+1..]`, nên không bao giờ tệ hơn.

Triple sum: sort và bỏ duplicate ở ba array, với mỗi `q` của array giữa (tăng dần) đẩy pointer trên hai array kia tới hết các giá trị `≤ q`; số bộ mới là tích hai pointer. `a = [1, 3, 5]`, `b = [2, 3]`, `c = [1, 2, 3]` cho 8. Game of Two Stacks: lấy prefix dài nhất của stack A còn vừa `maxSum`, rồi mỗi lần thêm một phần tử của B thì trả bớt phần tử cuối của A cho tới khi vừa lại.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                     | Kết luận                          |
| --------------------------------------------------------------------- | --------------------------------- |
| Array sorted, tìm cặp có tổng / hiệu cho trước, O(1) extra space      | Opposite Direction                |
| Palindrome, so sánh đối xứng hai đầu                                  | Opposite Direction                |
| Chọn `i < j` tối ưu diện tích / lượng nước, biết đầu nào kém hơn      | Opposite Direction, dời đầu kém   |
| Bộ ba, bộ bốn có tổng bằng hoặc gần `target`, không lặp bộ            | Sort + cố định phần tử + Opposite |
| Xoá, lọc, dồn phần tử in-place, "trả về độ dài mới"                   | Same Direction (read / write)     |
| Hai string hay hai sorted array, subsequence, merge                   | Hai sequence                      |
| Subarray / substring **liên tiếp** dài nhất, ngắn nhất thoả điều kiện | Sliding Window (pattern riêng)    |
| Linked list: middle node, cycle                                       | Fast & Slow (pattern riêng)       |
| Array **unsorted**, cần index ban đầu                                 | Không phải Two Pointers: hash map |

**Two Pointers, hash map hay Sliding Window?**

| Câu hỏi            | Two Pointers (Opposite)     | Hash map                     | Sliding Window                  |
| ------------------ | --------------------------- | ---------------------------- | ------------------------------- |
| Đối tượng          | Một **cặp** phần tử         | Một cặp, tra partner         | Cả **đoạn** giữa hai pointer    |
| Cần gì ở dữ liệu   | Sorted (hoặc đối xứng)      | Không cần gì                 | Điều kiện monotonic theo độ dài |
| Extra space        | O(1)                        | O(n)                         | O(1) tới O(alphabet)            |
| Vì sao cái kia sai | Unsorted thì bỏ nhầm đáp án | Tốn O(n) space khi đã sorted | Không xét cặp không liền nhau   |

## Lỗi thường gặp {#pitfalls}

- **Dùng trên array unsorted.** Triệu chứng: trả "không có" dù đáp án tồn tại. Nguyên nhân: quy tắc bỏ `a[R]` cần `a` sorted. Sửa: sort trước (nếu không cần index ban đầu), hoặc dùng hash map (Two Sum).
- **`while (left <= right)`.** Triệu chứng: ghép một phần tử với chính nó, như `[5]`, `target = 10` trả về `(0, 0)`. Sửa: `left < right`.
- **Không bỏ duplicate, hoặc bỏ sai chỗ.** Triệu chứng: kết quả có bộ lặp, hoặc mất `[-1, -1, 2]`. Nguyên nhân: không so `a[i]` với `a[i - 1]`; hoặc so với `a[i + 1]` nên bỏ luôn lần dùng đầu tiên. Sửa: bỏ khi `i > 0 && a[i] == a[i - 1]`, và bỏ `a[l]` duplicate **sau khi** đã ghi một bộ (3Sum).
- **Overflow.** Triệu chứng: 4Sum trả về bộ sai với số cỡ 10⁹. Nguyên nhân: bốn số `10⁹` cộng bằng `int` tràn thành `-294967296`. Sửa: cộng bằng `long` (4Sum).
- **Dời nhầm đầu.** Triệu chứng: bỏ lỡ diện tích lớn nhất. Nguyên nhân: dời cột cao hơn; cột thấp hơn mới là cột chắc chắn không còn cặp nào tốt hơn. Sửa: dời cột thấp (Container With Most Water).
- **So với phần tử đã bị ghi đè.** Triệu chứng: Remove Duplicates II trên `[1, 1, 1, 2, 2, 3]` trả 4 thay vì 5. Nguyên nhân: so `a[read]` với `a[read - 2]`, ô đó có thể đã bị `write` ghi đè. Sửa: so với `a[write - 2]`, phần kết quả đã chốt.
- **Quên các ký tự không phải chữ, số.** Triệu chứng: `"A man, a plan..."` bị báo không phải palindrome. Sửa: bỏ qua ký tự không phải chữ, số và so sánh sau `toLowerCase` (Valid Palindrome).

## Tự kiểm tra {#self-check}

```quiz
q: Sorted array, tìm hai số có tổng bằng `target`, đề đòi O(1) extra space. Chọn gì?
- Hash map tra complement
- Two Pointers Opposite Direction *
- Sliding Window
- Hai vòng `for` lồng nhau
why: Hash map cần O(n) space. Array đã sorted nên mỗi lần so `sum` với `target` loại hẳn một phần tử: O(n) time, O(1) space.
q: `a[L] + a[R] > target`. Vì sao bỏ index `R` là an toàn?
- Vì `a[R]` là phần tử lớn nhất của cả array
- Vì với mọi `i` trong `[L, R-1]`, `a[i] + a[R] ≥ a[L] + a[R] > target` *
- Vì `R` đã được xét ở vòng trước
- Vì `L` sẽ tự tiến tới `R`
why: `a[L]` là số nhỏ nhất còn lại; ghép với nó mà đã lớn quá thì ghép `a[R]` với số nào còn lại cũng lớn quá. Đây là bước duy trì của invariant.
q: Template Opposite Direction có tối đa bao nhiêu vòng lặp trên array `n` phần tử?
- `n / 2`
- `n - 1` *
- `n log n`
- `n(n - 1)/2`
why: Mỗi vòng giảm `R - L` đúng 1, từ `n - 1` xuống 0.
q: "Xoá các phần tử bằng `val` khỏi array **in-place**, trả về số phần tử còn lại." Dạng nào?
- Opposite Direction
- Same Direction (read / write) *
- k-Sum
- Hai sequence
why: Lọc và dồn phần tử ngay trong array: `read` đọc mọi phần tử, phần tử được giữ chép vào `a[write]`.
q: Time của 3Sum bằng sort + cố định một phần tử + Opposite Direction là bao nhiêu?
- O(n)
- O(n log n)
- O(n²) *
- O(n³)
why: Sort O(n log n), rồi `n` lần chạy Opposite O(n) trên phần còn lại: O(n²) chiếm phần lớn.
q: Container With Most Water, `h[l] < h[r]`. Pointer nào được dời, vì sao?
- Dời `r`, vì cột `r` cao hơn nên đã dùng hết
- Dời `l`, vì mọi cặp `(l, k)` với `k < r` hẹp hơn mà chiều cao vẫn không quá `h[l]` *
- Dời cả hai, như palindrome
- Dời pointer nào cũng được
why: Diện tích của mọi cặp còn lại chứa `l` không vượt diện tích hiện tại, nên cột `l` không còn giúp được gì.
```

# Thực hành {#practice}

## Bài mẫu: Two Sum II - Input Array Is Sorted {#worked-example}

**Đề.** Cho array số nguyên `numbers` đã sorted không giảm và `target`. Trả về hai index (đếm từ **1**) của hai số có tổng bằng `target`. Có đúng một đáp án; chỉ được dùng O(1) extra space.

**Phân tích.** Array **sorted**, tìm một **cặp** theo tổng, constraint O(1) extra space: hash map bị loại vì tốn O(n). Đây là dạng **Opposite Direction**, đúng template. Khác duy nhất: đề đếm index từ 1, nên trả `left + 1`, `right + 1`.

**Dry run** với `numbers = [1, 2, 4, 7, 11, 15]`, `target = 15`:

```text
index:   0   1   2   3   4   5
array:   1   2   4   7   11  15

bước  L  R  a[L] + a[R]   quyết định
1     0  5   1 + 15 = 16  > 15: bỏ 15, R--
2     0  4   1 + 11 = 12  < 15: bỏ 1, L++
3     1  4   2 + 11 = 13  < 15: bỏ 2, L++
4     2  4   4 + 11 = 15  bằng: trả [3, 5] (index đếm từ 1)
```

Bốn bước, đúng bốn ô đã đi qua trong bảng tổng ở phần Ý tưởng.

**Code.**

```java
class Solution {
    public int[] twoSum(int[] numbers, int target) {
        int left = 0, right = numbers.length - 1;
        while (left < right) {
            int sum = numbers[left] + numbers[right];
            if (sum == target) return new int[]{left + 1, right + 1};   // 1-indexed
            if (sum > target) right--;
            else left++;
        }
        return new int[0];
    }
}
```

**Độ phức tạp.** O(n) time, O(1) extra space.

**Edge case.**

- Hai số bằng nhau: `[2, 2]`, `target = 4`: vòng đầu tiên đã khớp, trả `[1, 2]`.
- Số âm: `[-3, -1, 0, 2, 5]`, `target = -1`: `-3 + 2 = -1`, index 0 và 3 (trả `[1, 4]`). Lập luận chỉ cần sorted, không cần số dương.
- Nếu đề không đảm bảo có đáp án: vòng dừng khi `left == right` và trả array rỗng.
- Tổng hai số có thể vượt `int` khi giá trị gần `±2³¹`: khi đó cộng bằng `long`.

## Luyện template {#template-drill}

```parsons
title: Opposite Direction: pair with a given sum
---
int[] twoSumSorted(int[] a, int target) {
    int left = 0, right = a.length - 1;
    while (left < right) {                          // @key
        int sum = a[left] + a[right];
        if (sum == target) return new int[]{left, right};
        if (sum > target) right--;                  // @key
        else left++;                                // @key
    }
    return new int[0];
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 2 "Getting Started", mục 2.1 về loop invariant (khởi tạo, duy trì, kết thúc), khung chứng minh dùng ở phần Tính đúng đắn. Bài tập 2.3-7 của chương này hỏi đúng bài tìm hai số có tổng cho trước.
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 1.4 "Analysis of Algorithms": bài 3-sum và cách hạ từ O(n³) xuống O(n² log n) bằng sort và Binary Search.
- [USACO Guide: Two Pointers](https://usaco.guide/silver/two-pointers)
- [LeetCode tag: Two Pointers](https://leetcode.com/problem-list/two-pointers/)
