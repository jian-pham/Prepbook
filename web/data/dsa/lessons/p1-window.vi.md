# Lý thuyết {#theory}

## Bài toán {#problem}

Sliding Window giải các bài hỏi về **subarray** hay **substring**: một đoạn **liên tiếp** của array hay string. Đoạn đang xét gọi là **window**; nó trượt từ trái sang phải, mỗi bước chỉ **thêm** một phần tử ở bên phải hoặc **bỏ** một phần tử ở bên trái.

**Ký hiệu dùng suốt bài.**

- `a[0..n-1]`: array hay string input, `n` phần tử.
- Window `[l, r]` là đoạn `a[l..r]`, gồm cả hai đầu, dài `r - l + 1`.
- `P`: điều kiện để một window **hợp lệ** (không lặp ký tự, tổng `≥ target`, có tối đa `k` số 0...).
- **State** của window: những gì đủ để kiểm tra `P` mà không đọc lại cả window (tổng, số đếm từng ký tự). `add(x)` và `remove(x)` cập nhật state trong O(1).

**Ba câu hỏi điển hình.** Tìm window hợp lệ **dài nhất**; tìm window hợp lệ **ngắn nhất**; **đếm** số window hợp lệ. Ngoài ra là xét mọi window có **độ dài cố định** `k`.

**Điều kiện để dùng được: tính monotonic.** Sliding Window chỉ đúng khi `P` thay đổi theo một chiều khi window co giãn:

- Cho bài "dài nhất" và "đếm": window hợp lệ thì **mọi window nằm trong nó** cũng hợp lệ. Tương đương: window hỏng thì expand thêm vẫn hỏng. Ví dụ "không lặp ký tự", "tổng `≤ k` với số không âm".
- Cho bài "ngắn nhất": window hợp lệ thì **mọi window chứa nó** cũng hợp lệ. Ví dụ "tổng `≥ target` với số dương", "chứa đủ các ký tự của `t`".

**Bài đại diện (Longest Substring Without Repeating Characters).** Input: string `s`. Output: độ dài substring dài nhất không có ký tự nào lặp lại. Ví dụ `s = "abcbdab"`: đáp án 4, substring `"cbda"`.

## Ý tưởng {#idea}

**Brute force.** Xét mọi cặp `(l, r)`: có `n(n + 1)/2` substring. Kiểm tra từng substring từ đầu tốn thêm O(n), tổng O(n³); giữ state khi kéo dài `r` với `l` cố định thì còn **O(n²)**. Với `n = 5·10⁴` là hơn 10⁹ substring.

**Phần bị thừa.** Với mỗi `r`, gọi `L(r)` là `l` **nhỏ nhất** sao cho `a[l..r]` hợp lệ. Nhờ tính monotonic, mọi `l ≥ L(r)` đều hợp lệ và mọi `l < L(r)` đều hỏng, nên window dài nhất kết thúc ở `r` là `[L(r), r]`. Brute force thử lại mọi `l` cho mỗi `r`, dù chỉ cần biết một giá trị `L(r)`.

**Quan sát then chốt: `L(r)` không bao giờ giảm.** Nếu `a[l..r+1]` hợp lệ thì window nhỏ hơn `a[l..r]` nằm trong nó cũng hợp lệ, nên `L(r) ≤ L(r + 1)`. Vậy khi `r` tăng, `l` chỉ cần **tiến**, không bao giờ lùi. Hai pointer `l`, `r` cùng đi từ trái sang phải, mỗi cái tối đa `n` bước.

Ví dụ `"abcbdab"` ở bước `r = 3`: `"abcb"` có hai chữ `b`. Mọi substring bắt đầu ở 0 mà dài hơn đều chứa `"abcb"`, nên cũng lặp: index 0 không bao giờ còn là điểm bắt đầu của đáp án. Tương tự index 1 (`"bcb"`). Bỏ cả hai, `l = 2`.

```viz
scene: sliding-window-longest
input: abcbdab
predict: true
```

## Thuật toán {#algorithm}

Template cho window **dài nhất**:

1. `l = 0`, state rỗng, `best = 0`.
2. Với `r = 0, 1, ..., n - 1`:
   1. `add(a[r])`: expand window sang phải.
   2. Trong khi window `[l, r]` hỏng: `remove(a[l])`, `l++` (shrink).
   3. Window đã hợp lệ: `best = max(best, r - l + 1)`.
3. Trả về `best`.

```java
int lengthOfLongestSubstring(String s) {
    int[] count = new int[128];               // occurrences of each char in s[left..right]
    int left = 0, best = 0;
    for (int right = 0; right < s.length(); right++) {
        char in = s.charAt(right);
        count[in]++;                          // expand: add s[right]
        while (count[in] > 1) {               // invalid: only `in` can repeat
            count[s.charAt(left)]--;          // shrink: drop s[left]
            left++;
        }
        best = Math.max(best, right - left + 1);   // window is valid here
    }
    return best;
}
```

Chỉ cần kiểm tra ký tự vừa thêm (`in`): trước bước này window không lặp, nên nếu có lặp thì chính `in` lặp.

## Tính đúng đắn {#correctness}

**Invariant.** Sau vòng lặp với `right = r`:

- (I1) `left = L(r)`, tức `s[left..r]` không lặp và `s[left-1..r]` (nếu có) lặp;
- (I2) `count` là số lần mỗi ký tự xuất hiện trong `s[left..r]`;
- (I3) `best = max` của `r' - L(r') + 1` với mọi `r' ≤ r`, tức độ dài window hợp lệ dài nhất kết thúc ở một index `≤ r`.

**Khởi tạo.** Trước vòng đầu, `left = 0`, `count` toàn 0, `best = 0`: đúng cho prefix rỗng.

**Duy trì.** Vào vòng `r`, theo I1 của vòng trước `left = L(r - 1) ≤ L(r)` (quan sát then chốt). Sau `count[in]++`, I2 đúng cho `s[left..r]`. Vòng `while` tăng `left` khi window còn lặp. Mọi `l` trong `[L(r - 1), L(r))` đều làm window lặp (theo định nghĩa `L(r)` là nhỏ nhất), nên `while` không dừng sớm; tại `l = L(r)` window hợp lệ, nên `while` dừng đúng ở đó. Vậy I1, I2 đúng. Window dài nhất kết thúc ở `r` là `[L(r), r]`, nên cập nhật `best` giữ I3.

**Kết thúc.** Sau `r = n - 1`, theo I3 `best` là max trên mọi `r` của window dài nhất kết thúc ở `r`, tức đáp án. Mọi substring hợp lệ đều kết thúc ở một `r` nào đó và không dài hơn `[L(r), r]`, nên **không bỏ sót** đáp án.

## Độ phức tạp {#complexity}

**Time, lập luận amortized.** Code có `while` trong `for`, nhưng đếm theo **số lần mỗi pointer di chuyển**: `right` tăng đúng `n` lần; `left` chỉ tăng, không bao giờ vượt `n`, nên thân `while` chạy **tổng cộng** tối đa `n` lần trên cả bài. Mỗi phần tử vào window một lần và ra tối đa một lần: tối đa `2n` thao tác `add`/`remove`, mỗi thao tác O(1). Tổng **O(n)**. (Đây là aggregate method của amortized analysis: một lần `while` có thể chạy lâu, nhưng tổng mọi lần bị chặn.) Ở ví dụ `"abcbdab"`, `right` đi 7 bước, `left` đi tổng cộng 4 bước.

**Space.** State là `count[128]`: O(σ) với `σ` là số ký tự của alphabet, coi là O(1) khi alphabet cố định; dùng `HashMap` cho alphabet lớn thì O(min(n, σ)).

| Cách giải              | Time  | Extra space |
| ---------------------- | ----- | ----------- |
| Brute force, kiểm lại  | O(n³) | O(σ)        |
| Brute force, giữ state | O(n²) | O(σ)        |
| Sliding Window         | O(n)  | O(σ)        |

## Các dạng {#variants}

Bốn dạng đầu là core: chúng khác template chính ở **lúc nào shrink** và **chỗ cập nhật đáp án**. Hai dạng cuối có trong danh sách bài nhưng được dạy kỹ ở pattern khác.

### Window dài nhất {#longest}

**Dấu hiệu.** "Dài nhất", "tối đa", "nhiều nhất" cho một subarray / substring với ràng buộc kiểu "không lặp", "tối đa `k` lần đổi", "tối đa `k` số 0".

**Khác template.** Đúng template chính: **shrink tới khi hợp lệ, rồi** mới cập nhật đáp án. Chỉ đổi state và điều kiện hỏng:

```java
// Max Consecutive Ones III: at most k zeros in the window
if (a[right] == 0) zeros++;
while (zeros > k) { if (a[left] == 0) zeros--; left++; }

// Longest Repeating Character Replacement: length - (most frequent count) <= k
maxFreq = Math.max(maxFreq, ++count[s.charAt(right) - 'A']);
while (right - left + 1 - maxFreq > k) { count[s.charAt(left) - 'A']--; left++; }
```

**Ví dụ.** `[1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0]`, `k = 2`: window dài nhất có tối đa hai số 0 dài 6 (`[0, 0, 1, 1, 1, 1]` ở index 4 tới 9). `"AABABBA"`, `k = 1` cho 4. Ở bài thứ hai, `maxFreq` không cần giảm khi shrink: `best` chỉ tăng khi có một window với `maxFreq` lớn hơn, nên giá trị cũ "quá lạc quan" không làm sai đáp án. Bài mẫu ở phần Thực hành thuộc dạng này.

### Window ngắn nhất {#shortest}

**Dấu hiệu.** "Ngắn nhất", "tối thiểu" cho một subarray / substring **chứa đủ** một thứ: tổng `≥ target` (số dương), chứa mọi ký tự của `t`.

**Khác template.** Điều kiện ngược chiều: window hợp lệ thì expand vẫn hợp lệ. Vì vậy **trong lúc còn hợp lệ**, ghi đáp án rồi shrink tiếp để thử window ngắn hơn:

```java
while (sum >= target) {                      // valid: record, then try shorter
    best = Math.min(best, right - left + 1);
    sum -= a[left++];
}
```

**Ví dụ.** Minimum Size Subarray Sum, `[1, 2, 4, 3, 1, 5]`, `target = 7`:

```text
right  thêm  tổng  việc làm                         best
0      1     1     < 7: chưa đủ                     -
1      2     3     < 7: chưa đủ                     -
2      4     7     7 ≥ 7: [0..2] dài 3, bỏ 1 → 6    3
3      3     9     9 ≥ 7: [1..3] dài 3, bỏ 2 → 7    3
                   7 ≥ 7: [2..3] dài 2, bỏ 4 → 3    2
4      1     4     < 7: chưa đủ                     2
5      5     9     9 ≥ 7: [3..5] dài 3, bỏ 3 → 6    2
```

Đáp án 2, subarray `[4, 3]`. Ở `right = 3` window shrink hai lần liền; viết `if` thay cho `while` thì ra 3.

```viz
scene: sliding-window-shortest
input: 1, 2, 4, 3, 1, 5
target: 7
predict: true
```

Minimum Window Substring giữ `need[c]` và số ký tự còn thiếu `missing`; window hợp lệ khi `missing == 0` (`"ADOBECODEBANC"`, `t = "ABC"` cho `"BANC"`). Replace the Substring for Balanced String coi window là phần sẽ thay: hợp lệ khi phần **ngoài** window không có chữ nào quá `n/4` lần.

### Window độ dài cố định k {#fixed}

**Dấu hiệu.** "Mọi subarray dài `k`", "trung bình của `k` phần tử liên tiếp", "substring là một permutation của `p`" (khi đó `k = |p|`).

**Khác template.** Không có `while`: mỗi bước thêm `a[right]`, bỏ `a[right - k]` khi `right ≥ k`, và chỉ ghi đáp án khi window đã đủ `k` phần tử:

```java
sum += a[right];                             // add the new element
if (right >= k) sum -= a[right - k];         // drop the one that left
if (right >= k - 1) best = Math.max(best, sum);
```

**Ví dụ.** Tổng lớn nhất của 3 phần tử liên tiếp trong `[2, 1, 5, 1, 3, 2]`:

```text
[2 1 5] 1 3 2   tổng = 8          best = 8
2 [1 5 1] 3 2   8 + 1 - 2 = 7     best = 8
2 1 [5 1 3] 2   7 + 3 - 1 = 9     best = 9
2 1 5 [1 3 2]   9 + 2 - 5 = 6     best = 9
```

```viz
scene: sliding-window-fixed
input: 2, 1, 5, 1, 3, 2
k: 3
predict: true
```

Maximum Average Subarray I là đúng bài này rồi chia cho `k` (`[1, 12, -5, -6, 50, 3]`, `k = 4` cho 12.75). Permutation in String và Find All Anagrams giữ `int[26]` của window và so với `int[26]` của `p` (`"cbaebabacd"`, `p = "abc"` cho `[0, 6]`). Max Min sort trước, rồi xét các window `k` phần tử của array đã sorted: hiệu max − min của window là `a[i + k - 1] - a[i]`.

### Đếm subarray thoả điều kiện {#count}

**Dấu hiệu.** "Đếm số subarray" có tích `< k`, có tối đa / đúng `k` số lẻ, đúng `k` giá trị khác nhau.

**Khác template.** Với điều kiện đóng khi shrink, sau khi shrink xong thì **mọi** window `[l', right]` với `l' ≥ left` đều hợp lệ: có đúng `right - left + 1` window hợp lệ kết thúc ở `right`. Cộng số đó thay vì lấy max:

```java
count += right - left + 1;                   // valid windows ending at right
```

"Đúng `k`" không đóng khi shrink (bỏ bớt có thể từ đúng `k` thành `k - 1`). Đổi sang hai bài "tối đa": `exactly(k) = atMost(k) - atMost(k - 1)`.

**Ví dụ.** Subarray Product Less Than K, `[10, 5, 2, 6]`, `k = 100`: số window cộng thêm lần lượt 1, 2, 2, 3, tổng 8. Count Number of Nice Subarrays, `[1, 1, 2, 1, 1]`, `k = 3`: `atMost(3) = 14`, `atMost(2) = 12`, đáp án 2. Subarrays with K Different Integers, `[1, 2, 1, 2, 3]`, `k = 2`: đáp án 7.

### Max / min của window: monotonic deque {#max-deque}

**Dấu hiệu.** Cần **max hay min** của mọi window dài `k` (Sliding Window Maximum). Tổng hay số đếm thì `remove` được trong O(1), còn max thì không: bỏ phần tử lớn nhất đi thì không biết phần tử lớn thứ hai.

**Khác template.** State là một deque index có giá trị giảm dần; phần tử mới đẩy bỏ mọi phần tử nhỏ hơn ở đuôi, đầu deque là max. `[1, 3, -1, -3, 5, 3, 6, 7]`, `k = 3` cho `[3, 3, 5, 5, 6, 7]`. Học kỹ ở pattern Monotonic Stack / Queue.

### Giữ min đã thấy {#running-min}

**Dấu hiệu.** Chọn `i < j` để tối đa `a[j] - a[i]` (Best Time to Buy and Sell Stock). Nhiều danh sách xếp bài này vào Sliding Window, nhưng nó không có điều kiện monotonic: đúng hơn là một lượt giữ "giá thấp nhất tính tới hôm nay", `[7, 1, 5, 3, 6, 4]` cho lãi 5. Học kỹ ở pattern Kadane.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                     | Kết luận                                    |
| --------------------------------------------------------------------- | ------------------------------------------- |
| Subarray / substring **liên tiếp**, dài nhất thoả điều kiện monotonic | Window dài nhất                             |
| Liên tiếp, ngắn nhất **chứa đủ** (tổng `≥`, đủ ký tự)                 | Window ngắn nhất                            |
| "Mọi đoạn dài `k`", trung bình `k` phần tử liên tiếp                  | Window cố định                              |
| "Đếm số subarray" với tối đa / đúng `k`                               | Đếm: `right - left + 1`, `atMost` hiệu nhau |
| Max / min của mọi window                                              | Monotonic deque                             |
| Subsequence (không cần liên tiếp)                                     | Không phải Sliding Window: DP hay greedy    |
| Tổng bằng `k`, tổng `≥ k`... mà array **có số âm**                    | Prefix Sum (+ hash map, hoặc deque)         |
| `n` tới 10⁵, O(n²) duyệt mọi subarray quá chậm                        | Nghĩ tới O(n) bằng hai pointer cùng chiều   |

**Sliding Window hay Prefix Sum + hash map?** Cả hai đều xét subarray. Khác nhau ở tính monotonic:

| Tình huống                                  | Sliding Window                       | Prefix Sum + hash map     |
| ------------------------------------------- | ------------------------------------ | ------------------------- |
| Mọi số không âm, tổng `≤ k` / `≥ k`         | Đúng, O(1) space                     | Đúng nhưng tốn O(n) space |
| Có số âm                                    | **Sai**: expand có thể làm tổng giảm | Đúng                      |
| Đếm subarray có tổng **bằng** `k`           | Chỉ đúng khi không âm, qua `atMost`  | Đúng, tự nhiên            |
| Điều kiện không phải tổng (không lặp ký tự) | Đúng                                 | Không áp dụng             |

Phản ví dụ cho số âm: subarray ngắn nhất có tổng `≥ 5` trong `[1, -1, 5]` là `[5]`, dài 1. Template window ngắn nhất ra 3: tới `right = 2` tổng mới là 5, nó ghi `[0..2]` rồi bỏ 1 thì tổng còn 4 và dừng, không bao giờ thử bỏ tiếp `-1`.

**Sliding Window hay Two Pointers Opposite?** Opposite xét **cặp** hai đầu và cần sorted; Sliding Window xét **cả đoạn** giữa hai pointer và cần điều kiện monotonic, không cần sorted.

## Lỗi thường gặp {#pitfalls}

- **`if` thay cho `while` khi shrink.** Triệu chứng: đáp án dài hơn đúng, như 3 thay vì 2. Nguyên nhân: một bước expand có thể cho phép shrink nhiều lần. Sửa: `while` (Minimum Size Subarray Sum).
- **Lệch một ở độ dài.** Triệu chứng: đáp án nhỏ hơn 1. Nguyên nhân: viết `right - left`. Sửa: `right - left + 1` vì window gồm cả hai đầu (Longest Substring Without Repeating Characters).
- **Cập nhật đáp án sai chỗ.** Triệu chứng: bài dài nhất ghi cả window hỏng; bài ngắn nhất bỏ lỡ window ngắn. Sửa: dài nhất cập nhật **sau** `while`; ngắn nhất cập nhật **trong** `while` (Minimum Window Substring).
- **Dùng khi array có số âm.** Triệu chứng: sai với input có số âm, như `[1, -1, 5]` ở trên. Nguyên nhân: mất tính monotonic. Sửa: Prefix Sum (Subarray Sum Equals K ở pattern Prefix Sum).
- **Window cố định ghi đáp án quá sớm.** Triệu chứng: tính cả window chưa đủ `k` phần tử. Sửa: chỉ ghi khi `right ≥ k - 1` (Maximum Average Subarray I).
- **`k ≤ 1` trong bài tích.** Triệu chứng: `left` vượt `right`, đếm âm hoặc chia cho phần tử sai. Nguyên nhân: tích `≥ 1` luôn đúng nên `while` không dừng ở window rỗng. Sửa: `if (k <= 1) return 0` (Subarray Product Less Than K).
- **Đếm "đúng k" trực tiếp.** Triệu chứng: thiếu subarray. Nguyên nhân: "đúng `k`" không đóng khi shrink. Sửa: `atMost(k) - atMost(k - 1)` (Subarrays with K Different Integers).

## Tự kiểm tra {#self-check}

```quiz
q: "Substring dài nhất có tối đa 2 ký tự khác nhau." Dạng nào?
- Window cố định độ dài k
- Window dài nhất: shrink tới khi còn tối đa 2 ký tự khác nhau, rồi cập nhật *
- Window ngắn nhất
- Prefix Sum + hash map
why: Window hỏng (3 ký tự khác nhau) thì expand vẫn hỏng: điều kiện đóng khi shrink, đúng dạng dài nhất.
q: Vì sao trong template, `left` không bao giờ cần lùi lại?
- Vì `while` chỉ chạy khi window hỏng
- Vì `L(r)`, index bắt đầu nhỏ nhất của window hợp lệ kết thúc ở `r`, không giảm khi `r` tăng *
- Vì `count` không bao giờ âm
- Vì string chỉ có chữ thường
why: `a[l..r+1]` hợp lệ thì `a[l..r]` cũng hợp lệ, nên `L(r) ≤ L(r + 1)`. Đó là quan sát then chốt.
q: Code có `while` nằm trong `for`. Time là bao nhiêu và vì sao?
- O(n²), vì hai vòng lồng nhau
- O(n log n)
- O(n), vì `left` chỉ tăng và tối đa `n` lần trên **cả bài** *
- O(n·k)
why: Đếm theo số lần pointer di chuyển: `right` n lần, `left` tổng cộng tối đa n lần. Mỗi phần tử vào một lần, ra tối đa một lần.
q: Window ngắn nhất khác window dài nhất ở chỗ nào?
- Ngắn nhất cập nhật đáp án **trong** `while` (lúc còn hợp lệ), dài nhất cập nhật **sau** `while` *
- Ngắn nhất không cần `left`
- Ngắn nhất duyệt `right` từ phải sang trái
- Không khác gì
why: Bài ngắn nhất shrink **khi còn hợp lệ** để thử window ngắn hơn; bài dài nhất shrink **khi hỏng** để quay về hợp lệ.
q: Đếm subarray có tổng đúng bằng `k`, array có cả số âm. Chọn gì?
- Sliding Window với `atMost(k) - atMost(k - 1)`
- Prefix Sum + hash map *
- Window cố định
- Two Pointers Opposite
why: Có số âm thì thêm phần tử có thể làm tổng giảm: không còn monotonic, mọi biến thể Sliding Window đều sai.
q: Sau khi shrink xong ở bước `right`, window `[left, right]` hợp lệ và điều kiện đóng khi shrink. Có bao nhiêu window hợp lệ kết thúc ở `right`?
- 1
- `right - left`
- `right - left + 1` *
- `left + 1`
why: Mọi `l'` từ `left` tới `right` cho một window nằm trong `[left, right]`, đều hợp lệ; mọi `l' < left` đều hỏng.
```

# Thực hành {#practice}

## Bài mẫu: Longest Substring Without Repeating Characters {#worked-example}

**Đề.** Cho string `s` (chữ cái, chữ số, ký hiệu và dấu cách). Tìm độ dài substring dài nhất không có ký tự nào xuất hiện hai lần.

**Phân tích.** "Substring" là đoạn **liên tiếp**; "dài nhất"; điều kiện "không lặp" đóng khi shrink (bỏ bớt ký tự không thể tạo ra lặp). Đây là dạng **window dài nhất**. State: số lần mỗi ký tự trong window, `int[128]` vì mọi ký tự là ASCII.

**Dry run** với `s = "abcbdab"`:

```text
index:   0 1 2 3 4 5 6
s:       a b c b d a b

right  thêm  shrink (nếu lặp)     window hợp lệ    dài  best
0      a     -                    [0..0] "a"       1    1
1      b     -                    [0..1] "ab"      2    2
2      c     -                    [0..2] "abc"     3    3
3      b     b lặp: bỏ a, bỏ b    [2..3] "cb"      2    3
4      d     -                    [2..4] "cbd"     3    3
5      a     -                    [2..5] "cbda"    4    4
6      b     b lặp: bỏ c, bỏ b    [4..6] "dab"     3    4
```

Đáp án 4, substring `"cbda"`. `right` đi 7 bước, `left` đi tổng cộng 4 bước.

**Code.**

```java
class Solution {
    public int lengthOfLongestSubstring(String s) {
        int[] count = new int[128];
        int left = 0, best = 0;
        for (int right = 0; right < s.length(); right++) {
            char in = s.charAt(right);
            count[in]++;
            while (count[in] > 1) count[s.charAt(left++)]--;
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}
```

**Độ phức tạp.** O(n) time, O(1) extra space (array 128 phần tử cố định).

**Edge case.**

- String rỗng: vòng `for` không chạy, trả 0.
- Mọi ký tự giống nhau, `"bbbb"`: window luôn dài 1, trả 1.
- Mọi ký tự khác nhau: `left` đứng yên ở 0, trả `n`.
- Có dấu cách, ký hiệu: `"a b!"` cho 4; `int[128]` phủ hết ASCII. Đề cho Unicode thì đổi sang `HashMap<Character, Integer>`.
- `"pwwkew"` cho 3 (`"wke"`), không phải 4: `"pwke"` là subsequence, không liên tiếp.

## Luyện template {#template-drill}

```parsons
title: Longest window without repeats
---
int[] count = new int[128];
int left = 0, best = 0;
for (int right = 0; right < s.length(); right++) {
    count[s.charAt(right)]++;                       // @key
    while (count[s.charAt(right)] > 1) {            // @key
        count[s.charAt(left++)]--;                  // @key
    }
    best = Math.max(best, right - left + 1);        // @key
}
return best;
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 17 "Amortized Analysis", mục 17.1 "Aggregate analysis": khung lập luận "tổng số lần `left` di chuyển bị chặn bởi `n`".
- [cp-algorithms: Minimum stack / Minimum queue](https://cp-algorithms.com/data_structures/stack_queue_modification.html): min của mọi window dài `k` bằng queue, nền tảng của dạng monotonic deque.
- [GeeksforGeeks: Sliding Window Technique](https://www.geeksforgeeks.org/dsa/window-sliding-technique/)
- [LeetCode tag: Sliding Window](https://leetcode.com/problem-list/sliding-window/)
