# Lý thuyết {#theory}

## Bài toán {#problem}

**Ký hiệu dùng suốt bài.**

- `s[0..n-1]` là string đầu vào, `n ≥ 1`.
- `s[i..j]` là substring từ index `i` tới index `j`, **lấy cả hai đầu** (`0 ≤ i ≤ j < n`), dài `j - i + 1`.
- `s[i..j]` là **palindrome** khi nó đọc xuôi và đọc ngược như nhau: `s[i + k] == s[j - k]` với mọi `0 ≤ k ≤ j - i`. Ký hiệu `P(i, j)` là mệnh đề "`s[i..j]` là palindrome".
- **Center** của `s[i..j]`: nếu độ dài lẻ thì là ký tự `s[(i + j) / 2]`; nếu độ dài chẵn thì là khe giữa hai ký tự `(i + j - 1) / 2` và `(i + j + 1) / 2`. Viết `c` cho center tại ký tự `c`, `c|c+1` cho center tại khe.

Họ bài palindrome hỏi một trong bốn câu: substring palindrome dài nhất, số cặp `(i, j)` có `P(i, j)`, subsequence palindrome dài nhất (được bỏ ký tự), cách cắt string thành các mảnh palindrome.

**Bài toán đại diện: Longest Palindromic Substring.**

- Input: string `s`, `1 ≤ n ≤ 1000`.
- Output: một substring `s[i..j]` có `P(i, j)` và `j - i + 1` lớn nhất.

Ví dụ: `s = "abaabc"`. Các palindrome dài nhất theo từng center là "aba" (center 1) và "baab" (center `2|3`); đáp án là "baab", dài 4.

## Ý tưởng {#idea}

**Brute force.** Có `n(n + 1)/2` substring; kiểm tra mỗi substring bằng Two Pointers tốn tới `⌊len/2⌋` phép so sánh. Tổng O(n³). Với string gồm 5000 chữ `a`, đó là 10 419 791 250 phép so sánh, khoảng 10¹⁰.

**Phần bị lặp.** Kiểm tra `s[0..5]` so các cặp `(0, 5)`, `(1, 4)`, `(2, 3)`; hai cặp sau chính là toàn bộ việc kiểm tra `s[1..4]`. Mọi substring có **cùng center** dùng chung các phép so sánh bên trong, nhưng brute force so lại từ đầu cho từng substring.

**Quan sát then chốt.** Với `j - i ≥ 2`:

```text
P(i, j)  ⇔  s[i] == s[j]  và  P(i + 1, j - 1)
```

Các palindrome cùng center **lồng nhau**: `s[i..j]` là palindrome thì mọi substring cùng center ngắn hơn cũng vậy; `s[i..j]` không phải palindrome thì không substring cùng center nào dài hơn là palindrome. Vậy từ mỗi center, expand ra hai bên từng bước và **dừng ở lần so sánh hỏng đầu tiên**. Mỗi bước thành công gặp đúng một palindrome mới; mỗi center có đúng một bước hỏng. Trên 5000 chữ `a`, cách này tốn 12 502 500 bước (khoảng 1,25·10⁷), gần 1000 lần ít hơn brute force.

Ví dụ với `s = "abaabc"`, center `2|3`: so `s[2] = a` với `s[3] = a`, được "aa"; so `s[1] = b` với `s[4] = b`, được "baab"; so `s[0] = a` với `s[5] = c`, hỏng, dừng. Không cần thử "abaabc" hay bất kỳ substring nào dài hơn có cùng center.

## Thuật toán {#algorithm}

1. Với mỗi index `c` từ 0 tới `n - 1`, xét hai center: ký tự `c` (`l = r = c`) và khe `c|c+1` (`l = c`, `r = c + 1`).
2. Trong khi `l ≥ 0`, `r < n` và `s[l] == s[r]`: giảm `l`, tăng `r`.
3. Khi vòng lặp dừng, palindrome dài nhất của center đó là `s[l+1..r-1]`, dài `r - l - 1`. Cập nhật đáp án nếu dài hơn.
4. Trả về palindrome dài nhất đã gặp.

```java
String longestPalindrome(String s) {
    int n = s.length(), start = 0, len = 0;
    for (int c = 0; c < n; c++) {
        for (int r0 = c; r0 <= c + 1; r0++) {      // odd center c, then even center c|c+1
            int l = c, r = r0;
            while (l >= 0 && r < n && s.charAt(l) == s.charAt(r)) {
                l--;                               // s[l+1..r-1] stays a palindrome
                r++;
            }
            if (r - l - 1 > len) {                 // the loop overshot by one on each side
                start = l + 1;
                len = r - l - 1;
            }
        }
    }
    return s.substring(start, start + len);
}
```

## Tính đúng đắn {#correctness}

**Bổ đề (lồng nhau).** Với `j - i ≥ 2`, `P(i, j) ⇔ s[i] == s[j] ∧ P(i + 1, j - 1)`. Chứng minh: `P(i, j)` đòi `s[i + k] == s[j - k]` với mọi `k`; trường hợp `k = 0` là `s[i] == s[j]`, các trường hợp `k ≥ 1` đúng là điều kiện của `P(i + 1, j - 1)`. Base case: `P(i, i)` luôn đúng; `P(i, i + 1) ⇔ s[i] == s[i + 1]`.

**Không bỏ sót center.** Mỗi substring `s[i..j]` có đúng một center, và center đó là một trong `n` ký tự hoặc `n - 1` khe. Thuật toán duyệt đủ `2n - 1` center (khe `n-1|n` nằm ngoài string, vòng lặp tự bỏ qua). Thiếu các khe thì mọi palindrome độ dài chẵn bị bỏ sót: với "abaabc", chỉ tìm được "aba".

**Bất biến của vòng `while`.** Mỗi lần kiểm tra điều kiện, `s[l+1..r-1]` là palindrome.

- _Khởi tạo:_ với center ký tự, `l = r = c` nên `s[c+1..c-1]` rỗng; với center khe, `s[c+1..c]` rỗng. Empty string là palindrome.
- _Duy trì:_ nếu `s[l] == s[r]` và `s[l+1..r-1]` là palindrome thì theo bổ đề `s[l..r]` là palindrome; sau `l--`, `r++` bất biến vẫn đúng.
- _Kết thúc:_ `r - l` tăng 2 mỗi vòng nên vòng lặp dừng sau tối đa `n/2 + 1` vòng. Khi dừng, hoặc ra khỏi string (không còn substring dài hơn cùng center), hoặc `s[l] ≠ s[r]`; khi đó mọi substring dài hơn cùng center chứa cặp `(l, r)` ở hai vị trí đối xứng, nên theo bổ đề không cái nào là palindrome. Vậy `s[l+1..r-1]` là palindrome dài nhất của center này.

Đáp án là palindrome dài nhất của một center nào đó, nên lấy max trên `2n - 1` center là đúng.

**Dạng bảng (DP).** Cùng bổ đề cho một DP: trạng thái `isPal[i][j] = P(i, j)`; base case độ dài 1 và 2 như trên; công thức truy hồi là bổ đề. `isPal[i][j]` cần `isPal[i+1][j-1]`, ngắn hơn 2 ký tự, nên điền theo **độ dài tăng dần** (hoặc `i` giảm dần, `j` tăng dần) thì ô cần luôn có trước.

## Độ phức tạp {#complexity}

- **Expand Around Center.** Tại mỗi center, số bước thành công bằng số palindrome có center đó, cộng một lần so sánh hỏng. Tổng số bước = (số palindromic substring) + (2n - 1) ≤ `n(n + 1)/2 + 2n - 1`: O(n²) time. Chặn này đạt được với "aaa...a", vì khi đó mọi substring đều là palindrome. Space O(1).
- **Bảng `isPal`.** `n(n + 1)/2` ô, mỗi ô O(1): Θ(n²) time và Θ(n²) space. Đáng dùng khi phải tra `P(i, j)` nhiều lần.
- **Manacher's algorithm** tìm palindrome dài nhất của mọi center trong O(n), bằng cách dùng lại thông tin của palindrome đối xứng đã tính; được dạy ở `p5-string` và hiếm khi bắt buộc trong phỏng vấn.

| Cách | Time | Space | 5000 chữ `a` |
| --- | --- | --- | --- |
| Brute force: mọi substring, kiểm tra bằng Two Pointers | O(n³) | O(1) | khoảng 1,04·10¹⁰ phép so sánh |
| Expand Around Center | O(n²) | O(1) | khoảng 1,25·10⁷ bước |
| Bảng `isPal` | Θ(n²) | Θ(n²) | 12 502 500 ô |
| Manacher | O(n) | O(n) | tuyến tính |

## Các dạng {#variants}

### Expand Around Center: substring palindrome {#expand-center}

- **Dấu hiệu:** đề hỏi về **substring** (liên tiếp) đối xứng: dài nhất, hay có bao nhiêu cái; `n` tới vài nghìn.
- **Khác template:** tìm dài nhất là template gốc. Đếm (Palindromic Substrings) thì cộng 1 ở mỗi bước expand thành công, vì mỗi bước là một palindrome mới:

```java
while (l >= 0 && r < n && s.charAt(l) == s.charAt(r)) {
    count++;                               // s[l..r] is one more palindrome
    l--;
    r++;
}
```

- **Ví dụ:** "aaa" có 6 palindromic substring: center 0 cho "a"; `0|1` cho "aa"; center 1 cho "a" rồi "aaa"; `1|2` cho "aa"; center 2 cho "a". Hai substring giống chữ ở hai vị trí khác nhau tính là hai.
- Special String Again (HackerRank) đếm các đoạn mà mọi ký tự giống nhau, hoặc độ dài lẻ và giống nhau trừ ký tự giữa: vẫn expand từ center, nhưng điều kiện chặt hơn (hai đầu phải cùng là một ký tự duy nhất). Ví dụ "asasd" có 7 đoạn như vậy.

### Bảng isPal và cắt string {#pal-table}

- **Dấu hiệu:** cắt string thành các mảnh đều là palindrome (liệt kê mọi cách cắt, ít nhát cắt nhất, cắt đúng ba mảnh); nói chung, phải hỏi "`s[i..j]` có là palindrome không" nhiều lần.
- **Khác template:** tính trước cả bảng theo độ dài tăng dần, rồi chạy một DP thứ hai trên prefix. `cuts[j]` = số nhát cắt ít nhất cho `s[0..j]`: thử mọi mảnh cuối `s[i..j]` là palindrome.

```java
boolean[][] isPal = new boolean[n][n];
for (int len = 1; len <= n; len++)                 // shorter substrings first
    for (int i = 0, j = len - 1; j < n; i++, j++)
        isPal[i][j] = s.charAt(i) == s.charAt(j)
                && (len <= 2 || isPal[i + 1][j - 1]);

int[] cuts = new int[n];                           // cuts[j]: fewest cuts for s[0..j]
for (int j = 0; j < n; j++) {
    cuts[j] = j;                                   // worst case: every char alone
    for (int i = 0; i <= j; i++)
        if (isPal[i][j])                           // last piece is s[i..j]
            cuts[j] = Math.min(cuts[j], i == 0 ? 0 : cuts[i - 1] + 1);
}
```

- **Ví dụ** (Palindrome Partitioning II), `s = "abaabc"`, `T` là palindrome, `.` là không:

```text
         j=0 j=1 j=2 j=3 j=4 j=5
         a   b   a   a   b   c
i=0  a   T   .   T   .   .   .
i=1  b       T   .   .   T   .
i=2  a           T   T   .   .
i=3  a               T   .   .
i=4  b                   T   .
i=5  c                       T

j   s[0..j]   mảnh cuối tốt nhất    cuts[j]
0   a         a        (i = 0)       0
1   ab        b        (i = 1)       cuts[0] + 1 = 1
2   aba       aba      (i = 0)       0
3   abaa      a        (i = 3)       cuts[2] + 1 = 1
4   abaab     baab     (i = 1)       cuts[0] + 1 = 1
5   abaabc    c        (i = 5)       cuts[4] + 1 = 2
```

Ô `[1][4]` ("baab") đúng vì hai đầu cùng là `b` và ô `[2][3]` ("aa") đúng; ô `[0][3]` ("abaa") sai dù hai đầu cùng là `a`, vì "ba" không phải palindrome. Đáp án 2: "a | baab | c". Bảng tốn Θ(n²), vòng `cuts` cũng Θ(n²).

### Palindromic subsequence dài nhất {#lps}

- **Dấu hiệu:** được **bỏ ký tự** (subsequence); "chèn ít nhất để thành palindrome" (đáp án `n - LPS`); ghép subsequence của hai string thành palindrome.
- **Ý nghĩa ô:** `dp[i][j]` = độ dài palindromic subsequence dài nhất của `s[i..j]`. Base case `dp[i][i] = 1`, `dp[i][j] = 0` khi `i > j`.
- **Khác template:** không còn expand; đây là DP trên đoạn `[i, j]`. Hai đầu bằng nhau thì cả hai cùng vào palindrome; khác nhau thì một trong hai đầu bị bỏ. Ô `(i, j)` cần hàng `i + 1`, nên duyệt `i` giảm dần.

```java
for (int i = n - 1; i >= 0; i--) {                 // i descending: row i + 1 is ready
    dp[i][i] = 1;
    for (int j = i + 1; j < n; j++)
        dp[i][j] = s.charAt(i) == s.charAt(j)
                ? dp[i + 1][j - 1] + 2             // both ends join the palindrome
                : Math.max(dp[i + 1][j], dp[i][j - 1]);
}
```

- **Ví dụ:** `s = "bbbab"`, đáp án `dp[0][4] = 4` ("bbbb"):

```text
       j=0 j=1 j=2 j=3 j=4
       b   b   b   a   b
i=0 b  1   2   3   3   4
i=1 b      1   2   2   3
i=2 b          1   1   3
i=3 a              1   1
i=4 b                  1

dp[2][4] "bab": b = b → dp[3][3] + 2 = 3
dp[0][3] "bbba": b ≠ a → max(dp[1][3] 2, dp[0][2] 3) = 3
dp[0][4] "bbbab": b = b → dp[1][3] + 2 = 4
```

LPS của `s` bằng LCS của `s` và string đảo ngược của nó: một palindromic subsequence đọc ngược vẫn là chính nó, nên là common subsequence của hai string. Animation LCS trên "bbbab" và "babbb" cho cùng đáp án 4:

```viz
scene: dp-lcs
input: bbbab babbb
predict: false
```

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Substring (liên tiếp) đối xứng dài nhất, hoặc đếm số substring đối xứng | Expand Around Center |
| Cắt string thành các mảnh đều là palindrome; tra `P(i, j)` nhiều lần | Bảng `isPal`, rồi DP trên prefix |
| Subsequence đối xứng dài nhất; chèn / xoá ít nhất để thành palindrome | `dp[i][j]` trên đoạn, hoặc LCS với string đảo ngược |
| `n` tới khoảng 10⁶, hỏi palindrome dài nhất | O(n²) không đủ: Manacher (`p5-string`) |
| Chỉ hỏi cả string có là palindrome không | Two Pointers O(n), không cần DP |

| Pattern | Trạng thái | Dùng khi | Vì sao pattern kia sai |
| --- | --- | --- | --- |
| Palindrome DP | đoạn `[i, j]` của **một** string; center hay hai đầu | hỏi tính đối xứng | — |
| DP trên hai string (`p4-dp-strings`) | cặp prefix của **hai** string | so khớp hai input | LPS giải được bằng LCS(s, đảo ngược s), nhưng substring palindrome thì không: LCS bỏ qua yêu cầu liên tiếp |
| Interval DP (`p4-dp-interval`) | đoạn `[i, j]`, thử mọi điểm chia `k` | thứ tự thao tác quyết định chi phí | LPS là Interval DP với transition O(1) (chỉ nhìn hai đầu), nên chỉ Θ(n²), không cần vòng `k` O(n³) |

## Lỗi thường gặp {#pitfalls}

- **Quên center chẵn.** Triệu chứng: "abaabc" trả về "aba", "abba" trả về "a". Nguyên nhân: chỉ expand từ `l = r = c`. Cách sửa: thêm center khe `l = c`, `r = c + 1` (Longest Palindromic Substring, Palindromic Substrings).
- **Lấy sai đoạn sau vòng `while`.** Triệu chứng: kết quả dư một ký tự ở mỗi đầu, không đối xứng. Nguyên nhân: vòng lặp dừng khi `l`, `r` đã đi quá một bước. Cách sửa: palindrome là `s[l+1..r-1]`, dài `r - l - 1` (Longest Palindromic Substring).
- **Điền bảng theo `i` tăng dần.** Triệu chứng: "baab" bị đánh dấu không phải palindrome. Nguyên nhân: tính `isPal[1][4]` khi `isPal[2][3]` chưa có. Cách sửa: điền theo độ dài tăng dần, hoặc `i` giảm dần (Palindrome Partitioning II, Longest Palindromic Subsequence).
- **Đếm theo nội dung thay vì vị trí.** Triệu chứng: "aaa" ra 3. Nguyên nhân: bỏ trùng các substring giống chữ. Cách sửa: đề đếm theo cặp `(i, j)`, "aaa" là 6 (Palindromic Substrings).
- **Nhầm subsequence với substring.** Triệu chứng: "bbbab" ra 3 ("bbb"). Nguyên nhân: dùng Expand Around Center cho bài được bỏ ký tự. Cách sửa: dùng `dp[i][j]` trên đoạn, đáp án 4 (Longest Palindromic Subsequence).
- **Lệch một ở số nhát cắt.** Triệu chứng: đáp án dư 1. Nguyên nhân: đếm số mảnh thay vì số nhát cắt (số nhát cắt = số mảnh - 1). Cách sửa: mảnh đầu `s[0..j]` tốn 0 nhát cắt (Palindrome Partitioning II).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao Expand Around Center phải thử cả `n - 1` center nằm giữa hai ký tự?
- Để chạy nhanh hơn
- Vì palindrome độ dài chẵn có center là một khe, không phải một ký tự *
- Vì center ở ký tự có thể ra palindrome sai
- Không cần: center ở ký tự đã đủ
why: "baab" đối xứng quanh khe giữa hai chữ `a`. Chỉ thử center ở ký tự thì mọi palindrome độ dài chẵn bị bỏ sót.
q: Từ center `2|3` của "abaabc", vòng lặp dừng khi so `s[0] = a` với `s[5] = c`. Vì sao không cần thử substring dài hơn cùng center?
- Vì đã ra khỏi string
- Vì mọi substring dài hơn cùng center đều chứa cặp `(0, 5)` ở hai vị trí đối xứng, nên không cái nào là palindrome *
- Vì "baab" đã đủ dài
- Vì palindrome chỉ dài tối đa 4
why: Theo bổ đề lồng nhau, `P(i, j)` đòi mọi cặp đối xứng bên trong đều bằng nhau; cặp `(0, 5)` hỏng thì mọi đoạn bọc nó cũng hỏng.
q: Expand Around Center trên string gồm `n` chữ `a` tốn bao nhiêu bước?
- O(n), vì mỗi center chỉ expand một lần
- Θ(n²), vì mọi substring đều là palindrome và mỗi bước expand thành công gặp một cái *
- O(n log n)
- O(n³), như brute force
why: Số bước thành công bằng số palindromic substring, ở đây là `n(n + 1)/2`. Với n = 5000 là 12 502 500 bước.
q: Trong bảng `isPal`, vì sao phải điền theo độ dài tăng dần (hoặc `i` giảm dần)?
- Để tiết kiệm bộ nhớ
- Vì `isPal[i][j]` cần `isPal[i+1][j-1]`, đoạn ngắn hơn 2 ký tự và nằm ở hàng dưới *
- Vì đường chéo chính phải điền sau cùng
- Thứ tự nào cũng được
why: Điền theo `i` tăng dần thì lúc tính `isPal[1][4]` ô `isPal[2][3]` chưa có, "baab" bị đánh dấu sai.
q: Đề hỏi số ký tự ít nhất cần chèn để string thành palindrome. Dạng nào?
- Expand Around Center
- Bảng `isPal` rồi đếm số palindrome
- Palindromic subsequence dài nhất: đáp án là `n - LPS` *
- Manacher
why: Phần giữ nguyên lớn nhất là một palindromic subsequence; mỗi ký tự còn lại cần đúng một ký tự chèn để có cặp đối xứng. "abcb" có LPS 3 ("bcb"), cần chèn 1.
```

# Thực hành {#practice}

## Bài mẫu: Longest Palindromic Substring {#worked-example}

**Đề (LeetCode 5, diễn đạt lại).** Cho string `s` dài từ 1 tới 1000, gồm chữ số và chữ cái tiếng Anh. Trả về substring palindrome dài nhất; có nhiều đáp án thì trả về một cái bất kỳ.

**Phân tích đề.**

- Hỏi **substring** (liên tiếp), đối xứng, dài nhất: dạng Expand Around Center.
- `n ≤ 1000`: O(n²) là tối đa khoảng 5·10⁵ bước, dư thời gian; không cần bảng `isPal` (chỉ tra mỗi substring một lần) và không cần Manacher.

**Dry run** với `s = "abaabc"` (index 0..5), đủ 11 center:

```text
center  các bước expand           dừng vì          dài nhất
0       "a"                       ra khỏi string   "a"
0|1     (không có)                a ≠ b
1       "b" → "aba"               ra khỏi string   "aba"
1|2     (không có)                b ≠ a
2       "a"                       b ≠ a            "a"
2|3     "aa" → "baab"             a ≠ c            "baab"
3       "a"                       a ≠ b            "a"
3|4     (không có)                a ≠ b
4       "b"                       a ≠ c            "b"
4|5     (không có)                b ≠ c
5       "c"                       ra khỏi string   "c"
```

Code dưới đây gộp hai center của cùng index `c` vào một bước:

```text
c   odd   even   len   best   start = c - (len - 1) / 2
0   1     0      1     1      0
1   3     0      3     3      0
2   1     4      4     4      1
3   1     0      1     4
4   1     0      1     4
5   1     0      1     4
```

Ở `c = 2`, center khe cho độ dài 4 nên `start = 2 - 3/2 = 1`, đáp án `s.substring(1, 5)` = "baab".

**Code.**

```java
class Solution {
    public String longestPalindrome(String s) {
        int start = 0, best = 0;
        for (int c = 0; c < s.length(); c++) {
            int odd = expand(s, c, c);             // center at s[c]
            int even = expand(s, c, c + 1);        // center between s[c] and s[c+1]
            int len = Math.max(odd, even);
            if (len > best) {
                best = len;
                start = c - (len - 1) / 2;         // works for odd and even lengths
            }
        }
        return s.substring(start, start + best);
    }

    // Length of the longest palindrome around the center (l, r)
    private int expand(String s, int l, int r) {
        while (l >= 0 && r < s.length() && s.charAt(l) == s.charAt(r)) {
            l--;
            r++;
        }
        return r - l - 1;
    }
}
```

`start = c - (len - 1) / 2` đúng cho cả hai loại center: palindrome lẻ dài `len` quanh `c` bắt đầu ở `c - (len - 1)/2`; palindrome chẵn quanh khe `c|c+1` có `len/2` ký tự bên trái khe, tức bắt đầu ở `c - len/2 + 1`, cũng bằng `c - (len - 1)/2` khi `len` chẵn.

**Độ phức tạp.** O(n²) time trong trường hợp xấu nhất (toàn một ký tự), O(1) extra space.

**Edge case.**

- `n = 1`: trả về chính `s`.
- Toàn một ký tự ("aaaa"): trả về cả string; đây cũng là trường hợp chạy lâu nhất.
- Không có palindrome dài hơn 1 ("abc"): trả về ký tự đầu, "a".
- Đáp án độ dài chẵn ("abba"): chỉ center khe `1|2` tìm ra.

## Luyện template {#template-drill}

```parsons
title: Expand around every center
---
String longestPalindrome(String s) {
    int n = s.length(), start = 0, len = 0;
    for (int c = 0; c < n; c++) {
        for (int r0 = c; r0 <= c + 1; r0++) {                       // @key
            int l = c, r = r0;
            while (l >= 0 && r < n && s.charAt(l) == s.charAt(r)) { // @key
                l--;
                r++;
            }
            if (r - l - 1 > len) {
                start = l + 1;                                      // @key
                len = r - l - 1;
            }
        }
    }
    return s.substring(start, start + len);
}
```

## Tài liệu tham khảo {#references}

- T. H. Cormen, C. E. Leiserson, R. L. Rivest, C. Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 15 "Dynamic Programming": Problem 15-2 "Longest palindrome subsequence"; mục 15.4 "Longest common subsequence" cho cách quy LPS về LCS.
- [Manacher's Algorithm - Finding all sub-palindromes in O(N)](https://cp-algorithms.com/string/manacher.html), cp-algorithms.com: có cả thuật toán "trivial" O(n²) (chính là Expand Around Center) trước khi tối ưu về O(n).
