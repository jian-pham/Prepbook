# Lý thuyết {#theory}

## Bài toán {#problem}

Pattern này dành cho các bài có **hai sequence** `a[0..m-1]` và `b[0..n-1]` (thường là hai string), trong đó đáp án cho cả cặp ghép được từ đáp án của các cặp **prefix** ngắn hơn.

**Ký hiệu dùng suốt bài.**

- `a[0..i)` là prefix gồm `i` phần tử đầu của `a`, với `0 ≤ i ≤ m`; `a[0..0)` là empty prefix. Tương tự `b[0..j)` với `0 ≤ j ≤ n`.
- `a[i-1]` là phần tử **cuối** của prefix `a[0..i)`.
- Subsequence của `a`: dãy có được khi xoá 0 hay nhiều phần tử của `a` và giữ nguyên thứ tự các phần tử còn lại. Khác substring, subsequence **không cần liên tiếp**.

**Bài toán đại diện: Longest Common Subsequence (LCS).**

- Input: hai string `a` (dài `m`) và `b` (dài `n`), `1 ≤ m, n ≤ 1000`.
- Output: độ dài lớn nhất của một string vừa là subsequence của `a`, vừa là subsequence của `b`.
- `L(i, j)` là độ dài LCS của `a[0..i)` và `b[0..j)`. Đáp án là `L(m, n)`.

Ví dụ: `a = "abcde"`, `b = "ace"`. String "ace" là subsequence của cả hai, và không có common subsequence nào dài 4 vì `b` chỉ dài 3. Vậy `L(5, 3) = 3`.

Cả họ bài dùng chung khung `F(i, j)` trên cặp prefix, chỉ đổi ý nghĩa của `F`: độ dài lớn nhất (LCS), số thao tác ít nhất (Edit Distance), có khớp hay không (Regular Expression Matching), số cách (Distinct Subsequences).

## Ý tưởng {#idea}

**Brute force.** Liệt kê cả `2^m` subsequence của `a`; với mỗi cái, kiểm tra nó có là subsequence của `b` không bằng Two Pointers trong O(n). Tổng cộng O(2^m · n): với m = 1000, `2^1000` vượt xa mọi giới hạn thời gian.

**Recursion theo hai phần tử cuối.** Thay vì liệt kê, xét cặp phần tử cuối `a[i-1]`, `b[j-1]`:

- bằng nhau: `L(i, j) = L(i-1, j-1) + 1`;
- khác nhau: `L(i, j) = max(L(i-1, j), L(i, j-1))`.

Công thức này đúng (chứng minh ở mục Tính đúng đắn), nhưng gọi đệ quy thẳng thì vẫn theo hàm mũ: khi hai phần tử cuối khác nhau, một lời gọi tách thành hai. Với hai string dài 10 không có ký tự chung (`abcdefghij` và `klmnopqrst`), recursion thực hiện **369 511** lời gọi.

**Phần bị lặp.** Mỗi lời gọi chỉ được xác định bởi cặp `(i, j)`, và chỉ có `(m + 1)(n + 1)` cặp: 11 × 11 = 121 cặp trong ví dụ trên. Gần 370 nghìn lời gọi thực chất là 121 subproblem bị tính đi tính lại (overlapping subproblems).

**Quan sát then chốt.**

1. Đáp án của một cặp prefix chỉ phụ thuộc vào đáp án của ba cặp prefix ngắn hơn: `(i-1, j-1)`, `(i-1, j)`, `(i, j-1)` (optimal substructure).
2. Số cặp prefix chỉ là `(m + 1)(n + 1)`.

Vậy lưu `L(i, j)` vào ô `dp[i][j]` của một bảng, mỗi ô tính đúng một lần trong O(1). Bảng của ví dụ `a = "abcde"`, `b = "ace"`, điền từng hàng từ trên xuống, mỗi hàng từ trái sang phải:

```text
        ""   a    c    e
i=0 ""  0    0    0    0
i=1 a   0    1    1    1
i=2 b   0    1    1    1
i=3 c   0    1    2    2
i=4 d   0    1    2    2
i=5 e   0    1    2    3
```

Ô `dp[3][2]` hỏi "abc" và "ac": cùng kết thúc bằng `c`, nên bằng ô chéo `dp[2][1]` ("ab" và "a", bằng 1) cộng 1, được 2. Ô `dp[2][2]` hỏi "ab" và "ac": `b ≠ c`, nên lấy lớn hơn của ô trên `dp[1][2] = 1` và ô trái `dp[2][1] = 1`, được 1. Đáp án ở ô cuối: `dp[5][3] = 3`.

```viz
scene: dp-lcs
input: abcde ace
predict: true
```

## Thuật toán {#algorithm}

1. Tạo bảng `dp` kích thước `(m + 1) × (n + 1)`. Hàng 0 và cột 0 là base case (một trong hai prefix rỗng), giữ giá trị 0.
2. Duyệt `i` từ 1 tới `m`; với mỗi `i`, duyệt `j` từ 1 tới `n`.
3. Nếu `a[i-1] == b[j-1]`: `dp[i][j] = dp[i-1][j-1] + 1`. Ngược lại: `dp[i][j] = max(dp[i-1][j], dp[i][j-1])`.
4. Trả về `dp[m][n]`. Nếu đề cần chính string LCS, truy vết từ ô `(m, n)` về (xem Bài mẫu).

```java
int lcs(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];          // row 0 and column 0 stay 0
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++) {
            if (a.charAt(i - 1) == b.charAt(j - 1))
                dp[i][j] = dp[i - 1][j - 1] + 1;    // match the last characters
            else
                dp[i][j] = Math.max(dp[i - 1][j],   // drop a[i-1]
                                    dp[i][j - 1]);  // drop b[j-1]
        }
    return dp[m][n];
}
```

Ô `(i, j)` của bảng ứng với ký tự `a.charAt(i - 1)` và `b.charAt(j - 1)`: bảng lệch một so với index của string, vì hàng 0 và cột 0 dành cho empty prefix.

## Tính đúng đắn {#correctness}

**Trạng thái.** `dp[i][j] = L(i, j)`: độ dài LCS của `a[0..i)` và `b[0..j)`, với `0 ≤ i ≤ m`, `0 ≤ j ≤ n`.

**Base case.** `L(i, 0) = L(0, j) = 0`: empty prefix chỉ có một subsequence là empty string.

**Công thức truy hồi.** Với `i, j ≥ 1`:

```text
L(i, j) = L(i-1, j-1) + 1                nếu a[i-1] == b[j-1]
L(i, j) = max(L(i-1, j), L(i, j-1))      nếu a[i-1] != b[j-1]
```

**Optimal substructure.** Gọi `Z` là một LCS bất kỳ của `a[0..i)` và `b[0..j)`, dài `k`.

1. _Hai phần tử cuối bằng nhau, `a[i-1] = b[j-1] = c`._ Nếu `Z` không kết thúc bằng `c` thì `Z` nối thêm `c` là common subsequence dài `k + 1`: mâu thuẫn. Vậy `Z` kết thúc bằng `c`. Mọi ký tự đứng trước trong `Z` được ghép ở các index nhỏ hơn, nên có thể ghép `c` cuối với đúng `a[i-1]` và `b[j-1]`; phần còn lại `Z'` (dài `k - 1`) là common subsequence của `a[0..i-1)` và `b[0..j-1)`. Nếu hai prefix này có common subsequence dài hơn `k - 1`, nối `c` vào sẽ được common subsequence dài hơn `k`: mâu thuẫn. Vậy `k = L(i-1, j-1) + 1`.
2. _Hai phần tử cuối khác nhau._ `Z` không thể vừa dùng `a[i-1]` vừa dùng `b[j-1]` làm cặp cuối, vì hai phần tử đó khác nhau. Nếu `Z` không dùng `a[i-1]` thì `Z` là common subsequence của `a[0..i-1)` và `b[0..j)`, nên `k ≤ L(i-1, j)`; nếu không dùng `b[j-1]` thì `k ≤ L(i, j-1)`. Chiều ngược lại, LCS của `(a[0..i-1), b[0..j))` hay của `(a[0..i), b[0..j-1))` cũng là common subsequence của `(a[0..i), b[0..j))`. Vậy `k = max(L(i-1, j), L(i, j-1))`.

Hai trường hợp phủ mọi cặp `(i, j)` với `i, j ≥ 1`, nên công thức không bỏ sót khả năng nào. Khi hai ký tự cuối khác nhau, không cần xét ô chéo: `L(i-1, j-1) ≤ L(i-1, j)`, vì thêm một ký tự vào string không làm LCS ngắn đi.

**Thứ tự tính.** `dp[i][j]` cần ba ô `(i-1, j-1)`, `(i-1, j)`, `(i, j-1)`, cả ba đứng trước `(i, j)` nếu xếp theo hàng rồi theo cột. Duyệt `i` tăng dần, trong mỗi `i` duyệt `j` tăng dần thì ba ô đó luôn đã có giá trị. Duyệt theo cột, hay theo từng đường chéo phụ `i + j` tăng dần, cũng đúng, vì cũng tôn trọng ba phụ thuộc này.

**Kết thúc.** Quy nạp theo thứ tự tính: mọi ô được tính bằng công thức đúng từ các ô đã đúng, nên khi vòng lặp xong, `dp[m][n] = L(m, n)` là đáp án.

## Độ phức tạp {#complexity}

- **Time.** Có `(m + 1)(n + 1)` trạng thái, mỗi trạng thái tốn một phép so sánh và tối đa một `max`: Θ(m·n). Với m = n = 1000 là khoảng 10⁶ ô.
- **Space.** Bảng đầy đủ: Θ(m·n).
- **Giảm space.** Hàng `i` chỉ đọc hàng `i - 1` và chính nó, nên giữ hai hàng là đủ: O(n). Chỉ giữ một hàng cũng được, nếu lưu ô chéo `dp[i-1][j-1]` vào một biến tạm trước khi nó bị ghi đè. Đổi vai `a` và `b` để hàng ứng với string ngắn hơn: O(min(m, n)). Cái giá: không còn bảng đầy đủ nên không truy vết được string LCS. (Hirschberg's algorithm truy vết được trong space tuyến tính bằng divide and conquer; hiếm khi cần trong phỏng vấn.)

| Cách | Time | Space |
| --- | --- | --- |
| Brute force: thử mọi subsequence của `a` | O(2^m · n) | O(m) |
| Recursion không memoization | hàm mũ (369 511 lời gọi với m = n = 10) | O(m + n) |
| Bảng DP (memoization hay tabulation) | Θ(m·n) | Θ(m·n) |
| Bảng DP, giữ một hoặc hai hàng | Θ(m·n) | O(min(m, n)) |

## Các dạng {#variants}

Bốn dạng dưới đây dùng cùng bảng `dp[i][j]` trên cặp prefix và cùng thứ tự điền. Chúng chỉ khác ở (1) base case trên hàng 0 và cột 0, (2) phép gộp các ô kề: LCS dùng `max` và `+ 1`, Edit Distance dùng `min` và `+ 1`, Matching dùng OR và AND, Counting dùng phép cộng.

### LCS và các bài quy về LCS {#lcs}

- **Dấu hiệu:** hai string hay hai array; "dài nhất", "chung", giữ thứ tự; nối các cặp phần tử bằng nhau sao cho các đoạn nối không cắt nhau (Uncrossed Lines); string ngắn nhất mà từ nó xoá ký tự ra được cả hai string (Shortest Common Supersequence).
- **Khác template:** bản tính độ dài giữ nguyên template. Cần in ra string thì truy vết từ ô `(m, n)` (Bài mẫu). Shortest Common Supersequence dài `m + n - L(m, n)`, vì mỗi ký tự của LCS chỉ cần viết một lần; muốn in nó thì truy vết như LCS, và ở mỗi bước đi lên hay sang trái thì viết thêm ký tự bị bỏ qua.
- **Ví dụ:** `a = "abc"`, `b = "bcd"`: `L = 2` ("bc"), supersequence ngắn nhất là "abcd", dài `3 + 3 - 2 = 4`.

### Edit Distance {#edit-distance}

- **Dấu hiệu:** "ít thao tác nhất" để biến `a` thành `b`; thao tác chèn, xoá, thay một ký tự; "xoá ít nhất để hai string bằng nhau"; mỗi thao tác có chi phí riêng (tổng mã ASCII của các ký tự bị xoá).
- **Ý nghĩa ô:** `dp[i][j]` = số thao tác ít nhất để biến `a[0..i)` thành `b[0..j)`.
- **Khác template:** base case và phép gộp.

```java
for (int i = 0; i <= m; i++) dp[i][0] = i;          // delete all of a[0..i)
for (int j = 0; j <= n; j++) dp[0][j] = j;          // insert all of b[0..j)
// inside the double loop:
if (a.charAt(i - 1) == b.charAt(j - 1))
    dp[i][j] = dp[i - 1][j - 1];                    // no operation needed
else
    dp[i][j] = 1 + Math.min(dp[i - 1][j - 1],       // replace a[i-1] by b[j-1]
                   Math.min(dp[i - 1][j],           // delete a[i-1]
                            dp[i][j - 1]));         // insert b[j-1]
```

- Chỉ được xoá (Delete Operation for Two Strings): bỏ phép thay, còn `1 + min(trên, trái)`; kết quả bằng `m + n - 2·L(m, n)`. Chi phí theo ký tự (Minimum ASCII Delete Sum for Two Strings): thay số `1` bằng mã của ký tự bị xoá, kể cả khi khởi tạo hàng 0 và cột 0.
- **Ví dụ:** "horse" thành "ros".

```text
        ""   r    o    s
i=0 ""  0    1    2    3
i=1 h   1    1    2    3
i=2 o   2    2    1    2
i=3 r   3    2    2    2
i=4 s   4    3    3    2
i=5 e   5    4    4    3

dp[1][1]: h ≠ r → 1 + min(chéo 0, trên 1, trái 1) = 1   thay
dp[2][2]: o = o → chéo dp[1][1] = 1
dp[5][3]: e ≠ s → 1 + min(chéo 3, trên 2, trái 4) = 3   xoá e
```

Đáp án `dp[5][3] = 3`: horse → rorse (thay h bằng r) → rose (xoá r) → ros (xoá e).

### Matching: khớp pattern, ghép xen kẽ {#matching}

- **Dấu hiệu:** đáp án là true/false; pattern có `.`, `*`, `?`; string thứ ba có ghép xen kẽ được từ hai string không; biến `a` thành `b` bằng một tập thao tác bị giới hạn (Abbreviation: viết hoa vài chữ thường, rồi xoá các chữ thường còn lại).
- **Ý nghĩa ô:** `dp[i][j]` = prefix `a[0..i)` có khớp (hay ghép được với) prefix `b[0..j)` không.
- **Khác template:** bảng `boolean`, `dp[0][0] = true`, gộp bằng `||` thay cho `max`. Hàng `i = 0` phải tính như mọi hàng, vì pattern như `a*` hay `*` khớp empty string.
- Interleaving String: `dp[i][j]` = `s3[0..i+j)` có ghép xen kẽ được từ `s1[0..i)` và `s2[0..j)` không. Ký tự cuối `s3[i+j-1]` lấy từ `s1` hoặc từ `s2`:

```java
dp[i][j] = (i > 0 && dp[i - 1][j] && s1.charAt(i - 1) == s3.charAt(i + j - 1))
        || (j > 0 && dp[i][j - 1] && s2.charAt(j - 1) == s3.charAt(i + j - 1));
```

- Wildcard Matching, `p[j-1] == '*'`: `dp[i][j] = dp[i][j-1] || dp[i-1][j]` (`*` khớp rỗng, hoặc ăn thêm `a[i-1]`); `?` xử lý như hai ký tự bằng nhau.
- Regular Expression Matching, `p[j-1] == '*'` đi cùng ký tự `x = p[j-2]`: `dp[i][j] = dp[i][j-2] || (a[i-1] khớp x && dp[i-1][j])` (dùng `x*` 0 lần, hoặc ăn thêm một ký tự).
- **Ví dụ:** `s1 = "ab"`, `s2 = "cd"`, `s3 = "acbd"` (`T` là true, `.` là false):

```text
          ""   c    d
i=0 ""    T    .    .
i=1 a     T    T    .
i=2 b     .    T    T

dp[1][1]: "ac", ký tự cuối c lấy từ s2, dp[1][0] = T   → T
dp[2][1]: "acb", ký tự cuối b lấy từ s1, dp[1][1] = T  → T
dp[2][2]: "acbd", ký tự cuối d lấy từ s2, dp[2][1] = T → T
```

Đáp án true. Với `s3 = "adcb"` thì false: `d` đứng trước `c`, trái thứ tự trong `s2`.

### Đếm số cách {#counting}

- **Dấu hiệu:** "có bao nhiêu cách", "số lần `b` xuất hiện như subsequence của `a`", đáp án lấy modulo 10⁹ + 7.
- **Ý nghĩa ô:** `dp[i][j]` = số cách chọn các index trong `a[0..i)` (giữ thứ tự) để được đúng `b[0..j)`.
- **Khác template:** base case `dp[i][0] = 1` (một cách: không chọn gì), `dp[0][j] = 0` với `j ≥ 1`. Gộp bằng phép cộng, vì hai trường hợp "bỏ `a[i-1]`" và "dùng `a[i-1]` cho `b[j-1]`" **rời nhau**:

```java
dp[i][j] = dp[i - 1][j];                          // skip a[i-1]
if (a.charAt(i - 1) == b.charAt(j - 1))
    dp[i][j] += dp[i - 1][j - 1];                 // use a[i-1] for b[j-1]
```

- **Ví dụ:** `a = "aabb"`, `b = "ab"`: 2 cách chọn `a` nhân 2 cách chọn `b`, được 4.

```text
        ""   a    b
i=0 ""  1    0    0
i=1 a   1    1    0
i=2 a   1    2    0
i=3 b   1    2    2
i=4 b   1    2    4

dp[3][2]: b = b → bỏ dp[2][2] = 0 + dùng dp[2][1] = 2 → 2
dp[4][2]: b = b → bỏ dp[3][2] = 2 + dùng dp[3][1] = 2 → 4
```

Number of Ways to Form a Target String Given a Dictionary cũng là dạng này, nhưng mỗi bước chọn một cột của danh sách từ, nên phép "dùng" nhân thêm số từ có ký tự đó ở cột đó, và phải lấy modulo.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Hai string hay hai array; "dài nhất", "chung", giữ thứ tự | LCS |
| "Ít thao tác nhất", chèn / xoá / thay, "xoá để hai string bằng nhau" | Edit Distance |
| Đáp án true/false; pattern có `.`, `*`, `?`; ghép xen kẽ | Matching |
| "Bao nhiêu cách", số lần xuất hiện như subsequence, modulo | Đếm số cách |
| Mỗi string dài tới khoảng 5000 | Bảng m × n chạy được; dài tới 10⁵ thì cần ý khác |

| Pattern | Trạng thái | Dùng khi | Vì sao pattern kia sai |
| --- | --- | --- | --- |
| DP trên hai string | `(i, j)` = cặp prefix của **hai** input | so khớp hai input với nhau | — |
| LIS (`p4-lis`) | `i` = phần tử cuối của **một** dãy | một dãy, "tăng dần" | LIS không có input thứ hai để ghép cặp. Ngược lại, khi `b` là permutation của các phần tử phân biệt trong `a`, LCS quy về LIS và giải được trong O(n log n) |
| Longest common substring | `(i, j)`, nhưng ô = độ dài đoạn chung **kết thúc đúng tại** `a[i-1]`, `b[j-1]` | đề đòi phần chung liên tiếp | Công thức LCS cho số quá lớn: "abcde" và "abfde" có LCS dài 4 nhưng substring chung dài nhất chỉ dài 2 |
| Palindrome, Interval DP (`p4-palindrome`, `p4-dp-interval`) | `(i, j)` = hai đầu của một đoạn trên **một** string | một string, hỏi đối xứng hay cách chia đoạn | Ở đó `i`, `j` là hai đầu của cùng một đoạn, và bảng điền theo độ dài đoạn, không theo hàng |

## Lỗi thường gặp {#pitfalls}

- **Lệch index.** Triệu chứng: `StringIndexOutOfBoundsException`, hoặc cả bảng lệch một ô. Nguyên nhân: bảng có `m + 1` hàng nhưng code đọc `a.charAt(i)`. Cách sửa: ô `(i, j)` đọc `a.charAt(i - 1)` và `b.charAt(j - 1)` (Longest Common Subsequence, Edit Distance).
- **Base case sai.** Triệu chứng: Edit Distance của "abc" và "" ra 0 thay vì 3; Distinct Subsequences luôn ra 0. Nguyên nhân: để hàng 0 và cột 0 bằng 0. Cách sửa: `dp[i][0] = i`, `dp[0][j] = j` (Edit Distance); `dp[i][0] = 1` (Distinct Subsequences).
- **Bỏ hàng `i = 0`.** Triệu chứng: `s = "aab"`, `p = "c*a*b"` ra false. Nguyên nhân: vòng `i` bắt đầu từ 1, nên `dp[0][2]` (`c*` khớp empty string) không bao giờ được tính. Cách sửa: chạy `i` từ 0 (Regular Expression Matching, Wildcard Matching).
- **Ghi đè ô chéo khi chỉ giữ một hàng.** Triệu chứng: kết quả lớn hơn đáp án, ví dụ "ab" và "bb" ra 2 thay vì 1. Nguyên nhân: lúc tính `dp[j]`, ô `dp[j-1]` đã mang giá trị của hàng mới, không còn là `dp[i-1][j-1]`. Cách sửa: lưu giá trị cũ của `dp[j]` vào biến `diag` trước khi ghi đè, dùng nó cho cột kế tiếp (Longest Common Subsequence).
- **Không kiểm tra tổng độ dài.** Triệu chứng: `StringIndexOutOfBoundsException` ở `s3.charAt(i + j - 1)`. Nguyên nhân: `s1.length() + s2.length() != s3.length()`. Cách sửa: trả false ngay từ đầu (Interleaving String).
- **Quên modulo khi đếm.** Triệu chứng: số âm hay sai khi input lớn. Nguyên nhân: số cách tăng theo hàm mũ, tràn `int` và `long`. Cách sửa: lấy `% 1_000_000_007` sau mỗi phép cộng, dùng `long` cho phép nhân (Number of Ways to Form a Target String Given a Dictionary).

## Tự kiểm tra {#self-check}

```quiz
q: Đề cho hai string `a`, `b` và hỏi phải xoá ít nhất bao nhiêu ký tự (ở cả hai string) để chúng bằng nhau. Cách nào đúng?
- Sliding Window trên `a` để tìm đoạn khớp với `b`
- Tính `L = LCS(a, b)`, đáp án là `m + n - 2·L` *
- Edit Distance với đủ ba thao tác chèn, xoá, thay
- Greedy: xoá mọi ký tự không có mặt trong string kia
why: Phần giữ lại phải là common subsequence; giữ được nhiều nhất `L` ký tự ở mỗi bên, nên xoá `m - L` ký tự ở `a` và `n - L` ở `b`. Edit Distance có phép thay nên cho số nhỏ hơn, sai với đề.
q: Trong bảng LCS, `dp[i][j]` nghĩa là gì?
- Độ dài LCS của `a[i..m)` và `b[j..n)`
- Độ dài LCS của `a[0..i)` và `b[0..j)` *
- Độ dài đoạn chung kết thúc đúng tại `a[i]` và `b[j]`
- Số ký tự bằng nhau giữa `a[0..i)` và `b[0..j)`
why: Ô `(i, j)` ứng với cặp prefix dài `i` và `j`; hàng 0 và cột 0 là empty prefix. "Kết thúc đúng tại" là định nghĩa của longest common substring.
q: Khi `a[i-1] != b[j-1]`, vì sao không cần xét ô chéo `dp[i-1][j-1]`?
- Vì ô chéo luôn bằng 0
- Vì `dp[i-1][j-1] ≤ dp[i-1][j]`: thêm ký tự vào `b` không làm LCS ngắn đi *
- Vì ô chéo chưa được tính tới
- Vì ô chéo chỉ dùng cho Edit Distance
why: LCS không giảm khi prefix dài ra, nên ô trên (và cả ô trái) luôn lớn hơn hay bằng ô chéo; `max(trên, trái)` đã bao luôn trường hợp bỏ cả hai ký tự cuối.
q: Hai string dài `m` và `n`. Giữ hai hàng thay cho cả bảng thì được gì, mất gì?
- Time còn O(m + n), mất tính đúng đắn
- Space còn O(min(m, n)), mất khả năng truy vết string LCS *
- Space còn O(1), không mất gì
- Time giảm một nửa, mất base case
why: Mỗi hàng chỉ đọc hàng ngay trên nên hai hàng đủ để tính độ dài; time vẫn Θ(m·n). Truy vết cần biết mỗi ô lấy giá trị từ ô nào, tức cần cả bảng.
q: Trong Regular Expression Matching, vì sao vòng `i` phải chạy từ 0?
- Vì `dp[0][0]` cần được gán lại
- Vì pattern như `c*` khớp empty string, nên `dp[0][j]` có thể là true *
- Vì index của string bắt đầu từ 0
- Không cần: chạy từ 1 cũng cho cùng kết quả
why: Hàng 0 trả lời "empty prefix của `s` có khớp `p[0..j)` không"; dùng `x*` 0 lần cho `dp[0][j] = dp[0][j-2]`, có thể true. Bỏ hàng này thì `"aab"` và `"c*a*b"` ra false.
q: Đề hỏi substring chung dài nhất (phải liên tiếp) của hai string. Sửa công thức LCS thế nào?
- Giữ nguyên công thức LCS
- Ký tự cuối khác nhau thì `dp[i][j] = 0`, đáp án là ô lớn nhất của bảng *
- Ký tự cuối khác nhau thì lấy `min(trên, trái)`
- Đổi thứ tự điền thành theo cột
why: Ô giờ là độ dài đoạn chung kết thúc đúng tại `a[i-1]`, `b[j-1]`; ký tự cuối khác nhau thì không có đoạn nào như vậy. Với "abcde" và "abfde", LCS dài 4 nhưng substring chung dài nhất chỉ dài 2.
```

# Thực hành {#practice}

## Bài mẫu: Longest Common Subsequence {#worked-example}

**Đề (LeetCode 1143, diễn đạt lại).** Cho hai string `text1`, `text2` gồm chữ thường, mỗi string dài từ 1 tới 1000. Trả về độ dài common subsequence dài nhất của chúng; không có thì trả về 0.

**Phân tích đề.**

- Hai string, hỏi "dài nhất", "chung", subsequence (giữ thứ tự, không cần liên tiếp): đúng dấu hiệu của dạng LCS.
- Không có thao tác hay chi phí, không hỏi true/false hay số cách: không phải ba dạng còn lại.
- `m, n ≤ 1000`: bảng 1001 × 1001, khoảng 10⁶ ô, Θ(m·n) chạy dư thời gian.

**Dry run** với `a = "abcbdab"`, `b = "bdcaba"`. Tính hàng `i = 2` (`a[1] = b`); hàng trên (`i = 1`) là `0 0 0 0 1 1 1`:

```text
j   b[j-1]  so sánh   công thức                        dp[2][j]
1   b       b = b     chéo dp[1][0] + 1                1
2   d       b ≠ d     max(trên dp[1][2] 0, trái 1)     1
3   c       b ≠ c     max(trên 0, trái 1)              1
4   a       b ≠ a     max(trên 1, trái 1)              1
5   b       b = b     chéo dp[1][4] + 1                2
6   a       b ≠ a     max(trên 1, trái 2)              2
```

Bảng đầy đủ:

```text
        ""   b    d    c    a    b    a
i=0 ""  0    0    0    0    0    0    0
i=1 a   0    0    0    0    1    1    1
i=2 b   0    1    1    1    1    2    2
i=3 c   0    1    1    2    2    2    2
i=4 b   0    1    1    2    2    3    3
i=5 d   0    1    2    2    2    3    3
i=6 a   0    1    2    2    3    3    4
i=7 b   0    1    2    2    3    4    4
```

**Truy vết** một LCS từ ô `(7, 6)`: hai ký tự bằng nhau thì lấy ký tự đó và đi chéo; khác nhau thì đi về ô đã cho giá trị (lên trên nếu trên ≥ trái, ngược lại sang trái).

```text
(i, j)   a[i-1]  b[j-1]  quyết định                   tới      lấy
(7, 6)   b       a       khác, trên 4 ≥ trái 4        (6, 6)
(6, 6)   a       a       bằng                         (5, 5)   a
(5, 5)   d       b       khác, trên 3 ≥ trái 2        (4, 5)
(4, 5)   b       b       bằng                         (3, 4)   b
(3, 4)   c       a       khác, trên 1 < trái 2        (3, 3)
(3, 3)   c       c       bằng                         (2, 2)   c
(2, 2)   b       d       khác, trên 0 < trái 1        (2, 1)
(2, 1)   b       b       bằng                         (1, 0)   b
```

Đọc các ký tự đã lấy theo thứ tự ngược lại: "bcba", dài 4 = `dp[7][6]`. Một cặp string có thể có nhiều LCS ("bdab" cũng dài 4); quy tắc chọn khi trên bằng trái quyết định ra LCS nào.

**Code.**

```java
class Solution {
    public int longestCommonSubsequence(String a, String b) {
        int[][] dp = table(a, b);
        return dp[a.length()][b.length()];
    }

    // dp[i][j] = LCS length of a[0..i) and b[0..j)
    int[][] table(String a, String b) {
        int m = a.length(), n = b.length();
        int[][] dp = new int[m + 1][n + 1];
        for (int i = 1; i <= m; i++)
            for (int j = 1; j <= n; j++)
                dp[i][j] = a.charAt(i - 1) == b.charAt(j - 1)
                        ? dp[i - 1][j - 1] + 1
                        : Math.max(dp[i - 1][j], dp[i][j - 1]);
        return dp;
    }

    // One LCS, read back from (m, n); LeetCode 1143 only asks for the length
    String oneLcs(String a, String b) {
        int[][] dp = table(a, b);
        StringBuilder sb = new StringBuilder();
        int i = a.length(), j = b.length();
        while (i > 0 && j > 0) {
            if (a.charAt(i - 1) == b.charAt(j - 1)) {
                sb.append(a.charAt(i - 1));     // this pair belongs to the LCS
                i--;
                j--;
            } else if (dp[i - 1][j] >= dp[i][j - 1]) {
                i--;                            // the value came from above
            } else {
                j--;                            // the value came from the left
            }
        }
        return sb.reverse().toString();
    }
}
```

**Độ phức tạp.** Θ(m·n) time và Θ(m·n) space. Nếu chỉ cần độ dài, giữ hai hàng: O(min(m, n)) space. Truy vết đi tối đa `m + n` bước.

**Edge case.**

- Không có ký tự chung ("abc" và "def"): mọi ô bằng 0, trả về 0.
- Hai string bằng nhau: chỉ đi chéo, trả về `m`.
- Một string dài 1: đáp án là 1 nếu ký tự đó có trong string kia, ngược lại 0.
- Ký tự lặp ("aaaa" và "aa"): công thức không cần xử lý riêng, trả về 2.

## Luyện template {#template-drill}

```parsons
title: LCS length, bottom-up
---
int lcs(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++) {
            if (a.charAt(i - 1) == b.charAt(j - 1))              // @key
                dp[i][j] = dp[i - 1][j - 1] + 1;                 // @key
            else
                dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]); // @key
        }
    return dp[m][n];
}
```

## Tài liệu tham khảo {#references}

- T. H. Cormen, C. E. Leiserson, R. L. Rivest, C. Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 15 "Dynamic Programming": mục 15.3 "Elements of dynamic programming" (optimal substructure, overlapping subproblems), mục 15.4 "Longest common subsequence" (Theorem 15.1 về optimal substructure của LCS, cách in LCS từ bảng), Problem 15-5 "Edit distance".
- [Introduction to Dynamic Programming](https://cp-algorithms.com/dynamic_programming/intro-to-dp.html), cp-algorithms.com: memoization, bottom-up, và danh sách các bài DP kinh điển (có Edit Distance).
- A. Laaksonen, [Competitive Programmer's Handbook](https://cses.fi/book/book.pdf), chương "Dynamic programming", mục "Edit distance".
