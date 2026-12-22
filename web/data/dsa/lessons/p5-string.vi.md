# Lý thuyết {#theory}

## Bài toán {#problem}

Mục này gom các kỹ thuật làm việc với **substring** nhanh hơn so từng ký tự: **prefix function** và thuật toán **KMP** (Knuth–Morris–Pratt), **rolling hash** (Rabin–Karp), **Z-function** và **Manacher**. Bài toán gốc là string matching.

**Bài toán string matching.** Cho **text** `t[0..n-1]` và **pattern** `p[0..m-1]`, `1 ≤ m ≤ n`. Một **shift** `s` (`0 ≤ s ≤ n - m`) là hợp lệ khi `t[s..s+m-1] = p`. Tìm shift hợp lệ đầu tiên (hoặc mọi shift hợp lệ); không có thì trả `-1`. Ràng buộc điển hình: `n, m ≤ 10⁵`.

**Ký hiệu dùng suốt bài.**

- `x[i..j]`: substring từ index `i` tới `j`, tính cả hai đầu; **prefix** là phần đầu, **suffix** là phần cuối.
- **Border** của string `x`: một string vừa là prefix vừa là suffix của `x` và **ngắn hơn** `x`. Ví dụ `"aabaa"` có hai border khác rỗng: `"aa"` và `"a"`.
- **Prefix function**: `π[i]` = độ dài border dài nhất của `p[0..i]`. Code viết `pi`.
- `j`: số ký tự của `p` đang khớp.

**Ví dụ.** `t = "aabaabaaab"`, `p = "aabaaab"`. Shift 0 khớp 5 ký tự rồi lệch; shift hợp lệ đầu tiên là 3: `t[3..9] = "aabaaab"`.

## Ý tưởng {#idea}

**Brute force.** Thử mọi shift, so tới `m` ký tự:

```java
for (int s = 0; s + m <= n; s++) {
    int k = 0;
    while (k < m && t.charAt(s + k) == p.charAt(k)) k++;
    if (k == m) return s;
}
```

Có `n - m + 1` shift, mỗi shift tới `m` phép so: **O((n - m + 1)·m)**. Với `t` là `10⁵` chữ `a` và `p` là `5·10⁴` chữ `a` rồi một chữ `b`, chương trình đếm được `2 500 050 000` phép so, trong khi máy chạy khoảng `10⁸` phép tính mỗi giây.

**Phần bị thừa.** Ở ví dụ, shift 0 khớp `"aabaa"` rồi lệch ở `t[5]`. Lúc đó ta **đã biết** `t[0..4] = "aabaa"`, nhưng brute force chuyển sang shift 1 và đọc lại `t[1..4]`. Thông tin "5 ký tự vừa đọc là `"aabaa"`" chỉ phụ thuộc vào `p`, không phụ thuộc vào text.

**Quan sát then chốt.** Sau khi khớp `j` ký tự rồi lệch, một shift mới chỉ có thể hợp lệ nếu phần text đã đọc nằm trong nó trùng với một **prefix** của `p`, tức là một **suffix** của `p[0..j-1]` đồng thời là prefix của `p`: một **border** của `p[0..j-1]`. Với `p[0..4] = "aabaa"`:

```text
shift mới   phần đã đọc cần trùng prefix của p   được không
1           "abaa"                               không
2           "baa"                                không
3           "aa"                                 có thể  (border dài nhất, π[4] = 2)
4           "a"                                  có thể
```

Border **dài nhất** ứng với shift mới **sớm nhất** còn khả năng. Vậy chỉ cần giữ nguyên vị trí trên text và đặt `j = π[j - 1]`: coi như đã khớp sẵn `π[j - 1]` ký tự. Index trên text **không bao giờ lùi**. Bảng `π` chỉ phụ thuộc vào `p`, tính một lần trong O(m).

## Thuật toán {#algorithm}

1. **Prefix function của `p`.** `π[0] = 0`. Với `i = 1..m-1`: đặt `j = π[i-1]` (border dài nhất của `p[0..i-1]`). Trong khi `j > 0` và `p[i] ≠ p[j]`: `j = π[j-1]` (lùi về border ngắn hơn). Nếu `p[i] = p[j]` thì `j++`. Gán `π[i] = j`.
2. **Tìm `p` trong `t`.** `j = 0`. Với `i = 0..n-1`: trong khi `j > 0` và `t[i] ≠ p[j]`: `j = π[j-1]`. Nếu `t[i] = p[j]` thì `j++`. Nếu `j = m`: trả `i - m + 1` (muốn tìm tiếp thì ghi lại và đặt `j = π[m-1]`).

```java
// pi[i] = length of the longest border of p[0..i]
int[] prefixFunction(String p) {
    int[] pi = new int[p.length()];
    for (int i = 1; i < p.length(); i++) {
        int j = pi[i - 1];                            // try to extend the previous border
        while (j > 0 && p.charAt(i) != p.charAt(j))
            j = pi[j - 1];                            // mismatch: fall back to a shorter border
        if (p.charAt(i) == p.charAt(j)) j++;
        pi[i] = j;
    }
    return pi;
}

// first index of p in t, or -1; O(n + m)
int strStr(String t, String p) {
    int[] pi = prefixFunction(p);
    for (int i = 0, j = 0; i < t.length(); i++) {    // i never moves back
        while (j > 0 && t.charAt(i) != p.charAt(j))
            j = pi[j - 1];
        if (t.charAt(i) == p.charAt(j)) j++;
        if (j == p.length()) return i - j + 1;        // all m characters matched
    }
    return -1;
}
```

**Dry run bước 1**, `p = "aabaaab"`:

```text
i  p[i]  j = π[i-1]  so sánh                                       π[i]
1  a     0           = p[0]                                         1
2  b     1           ≠ p[1] = a, lùi j = π[0] = 0; ≠ p[0]           0
3  a     0           = p[0]                                         1
4  a     1           = p[1]                                         2
5  a     2           ≠ p[2] = b, lùi j = π[1] = 1; = p[1]           2
6  b     2           = p[2]                                         3

π = [0, 1, 0, 1, 2, 2, 3]
```

**Dry run bước 2**, `t = "aabaabaaab"`:

```text
i  t[i]  j  so sánh                                   j mới
0  a     0  = p[0]                                    1
1  a     1  = p[1]                                    2
2  b     2  = p[2]                                    3
3  a     3  = p[3]                                    4
4  a     4  = p[4]                                    5
5  b     5  ≠ p[5] = a, lùi j = π[4] = 2; = p[2]      3
6  a     3  = p[3]                                    4
7  a     4  = p[4]                                    5
8  a     5  = p[5]                                    6
9  b     6  = p[6]                                    7 = m: khớp tại 9 - 7 + 1 = 3
```

Ở `i = 5`, KMP giữ `i` và lùi `j` về 2: coi như `"aa"` đã khớp, đúng shift 3. Cả lượt tìm so 11 lần (thêm 8 lần để dựng `π`); brute force so 16 lần mới tới shift 3.

## Tính đúng đắn {#correctness}

**Bổ đề (border của border).** Các border của `x = p[0..i]`, xếp theo độ dài giảm dần, là `π[i]`, `π[π[i] - 1]`, `π[π[π[i] - 1] - 1]`, ... cho tới 0.

_Chứng minh._ Gọi `B` là border dài nhất của `x` (dài `π[i]`). Lấy một border `c` ngắn hơn `B`. `c` là prefix của `x` nên là prefix của `B`; `c` là suffix của `x` và ngắn hơn suffix `B` nên nằm trong `B`, là suffix của `B`. Vậy `c` là border của `B`, và border dài nhất của `B = p[0..π[i]-1]` là `π[π[i] - 1]`. Quy nạp cho các border ngắn hơn nữa.

**Bước 1 tính đúng `π[i]`.** Một border dài `k ≥ 1` của `p[0..i]` có dạng (border dài `k - 1` của `p[0..i-1]`) cộng ký tự `p[i]`, với điều kiện `p[k-1] = p[i]`. Vòng `while` thử các border của `p[0..i-1]` theo độ dài giảm dần (đúng thứ tự của bổ đề, bắt đầu từ `π[i-1]`), dừng ở border dài `j` đầu tiên có `p[j] = p[i]`: đó là border dài nhất kéo dài được, nên `π[i] = j + 1`. Không border nào kéo dài được thì `j = 0` và `π[i]` là 1 hoặc 0 tùy `p[0] = p[i]`.

**Bước 2: invariant.** Sau khi xử lý `t[i]`, `j` = độ dài prefix dài nhất của `p` là suffix của `t[0..i]` (và `j < m` trước khi kiểm tra khớp). Chứng minh giống hệt bước 1: prefix của `p` là suffix của `t[0..i]` dài `k ≥ 1` thì có dạng (prefix dài `k - 1` là suffix của `t[0..i-1]`) cộng `t[i]`, và theo bổ đề, các ứng viên đó chính là các giá trị `j`, `π[j-1]`, ... mà vòng `while` duyệt theo độ dài giảm dần.

**Không bỏ sót.** Nếu `p` xuất hiện kết thúc tại `i`, thì `p` (dài `m`) là prefix của `p` và là suffix của `t[0..i]`, nên theo invariant `j = m` và thuật toán báo khớp tại `i - m + 1`. Shift được báo luôn đúng vì `j = m` nghĩa là `t[i-m+1..i] = p`. Shift đầu tiên được báo trước vì `i` tăng dần.

**Vì sao O(n + m) (amortized).** Ở bước 2, mỗi `i` làm `j` tăng nhiều nhất 1, nên tổng mức tăng không quá `n`. Mỗi lần lùi làm `j` giảm ít nhất 1, và `j` không bao giờ âm, nên tổng số lần lùi không quá tổng mức tăng, tức `≤ n`. Số phép so ở bước 2 vì vậy không quá `2n`; tương tự bước 1 không quá `2m`.

## Độ phức tạp {#complexity}

- **Time**: dựng `π` O(m), tìm O(n): **O(n + m)**, kể cả trường hợp xấu nhất.
- **Space**: array `π`: **O(m)**.

Với input xấu nhất ở phần Ý tưởng (`n = 10⁵`, `m = 5·10⁴ + 1`), KMP so không quá `2n + 2m ≈ 3·10⁵` lần, thay vì `2.5·10⁹` lần.

| Cách                     | Chuẩn bị     | Tìm, tệ nhất               | Extra space | Ghi chú                                   |
| ------------------------ | ------------ | -------------------------- | ----------- | ----------------------------------------- |
| Brute force              | không có     | O((n - m + 1)·m)           | O(1)        | Nhanh trên text ngẫu nhiên                |
| KMP (prefix function)    | O(m)         | O(n)                       | O(m)        | Bảo đảm, không cần hash                   |
| Z-function trên `p#t`    | không có     | O(n + m)                   | O(n + m)    | Cùng sức mạnh với KMP                     |
| Rolling hash             | O(m)         | O(n + m) kỳ vọng           | O(1)        | So nhiều substring với nhau trong O(1)    |

## Các dạng {#variants}

Năm dạng: tìm pattern (template), khai thác chính bảng `π` (border, period), so substring bằng hash, Z-function, và Manacher cho palindrome.

### Tìm pattern trong text {#pattern-search}

**Dấu hiệu.** Tìm lần xuất hiện đầu tiên hay mọi lần xuất hiện của một string trong string khác, `n, m` lớn; kiểm tra rotation (`goal` có nằm trong `s + s` không); lặp lại một string tới khi chứa string kia; vị trí xuất hiện của hai pattern gần nhau.

**Khác template.** Muốn **mọi** lần xuất hiện (kể cả chồng nhau), thay `return` bằng ghi lại rồi lùi tiếp:

```java
if (j == p.length()) { res.add(i - j + 1); j = pi[j - 1]; }   // keep searching
```

Cách tương đương: tính `π` trên `p + '#' + t` (`'#'` không có trong hai string), mỗi vị trí `π = m` là một lần khớp.

**Ví dụ.** Mọi lần xuất hiện của `"aba"` trong `"abababa"`: `[0, 2, 4]`, chồng nhau. Lặp `"abcd"` tới khi chứa `"cdabcdab"`: lặp tới đủ dài (`"abcdabcd"`, 2 lần) chưa chứa, thêm một lần nữa thì có, đáp án 3. Hai pattern `a = "my"`, `b = "squirrel"` trong `"isawsquirrelnearmysquirrelhouseohmy"`, `k = 15`: lấy mọi lần xuất hiện của mỗi pattern bằng KMP, rồi Two Pointers trên hai danh sách sorted tìm các vị trí của `a` có một vị trí của `b` cách không quá `k`: `[16, 33]`.

### Border và period: dùng chính bảng π {#border-period}

**Dấu hiệu.** "Prefix dài nhất cũng là suffix"; string có phải một khối lặp lại không, period ngắn nhất; thêm ít ký tự nhất vào đầu để thành palindrome.

**Khác template.** Không tìm trong text nào; tính `π` của chính string `s` (dài `n`) rồi đọc đáp án:

```java
int[] pi = prefixFunction(s);
int border = pi[n - 1];                               // longest prefix that is also a suffix
int period = n - border;                              // smallest period
boolean repeated = border > 0 && n % period == 0;     // s is one block written n / period times
// longest palindromic prefix: the last value of pi over s + '#' + reverse(s)
```

Vì sao `n - π[n-1]` là period nhỏ nhất: `s` có border dài `b` khi và chỉ khi `s[i] = s[i + n - b]` với mọi `i` hợp lệ, tức `n - b` là một period; border dài nhất ứng với period nhỏ nhất `d`. Nếu `s` là một khối dài `q` lặp ít nhất hai lần thì `q` là period và `d + q ≤ n`, nên theo bổ đề Fine–Wilf `gcd(d, q)` cũng là period; vì `d` nhỏ nhất, `d` chia hết `q`, do đó chia hết `n`. Chiều ngược lại hiển nhiên.

**Ví dụ.**

```text
s           π cuối   period   lặp lại?
abcabcabc   6        3        có  ("abc" × 3)
abab        2        2        có  ("ab" × 2)
abcab       2        3        không (5 không chia hết cho 3)
abc         0        3        không (border rỗng)
aaaa        3        1        có  ("a" × 4)
```

Prefix dài nhất cũng là suffix: `"level"` cho `"l"`, `"ababab"` cho `"abab"`. Thêm ký tự vào đầu: `s = "aacecaaa"`, `π` cuối của `s + "#" + reverse(s)` là 7, tức prefix palindrome dài nhất là `"aacecaa"`; thêm reverse của phần còn lại `"a"` vào đầu được `"aaacecaaa"`. Với `"abcd"`, prefix palindrome dài 1, đáp án `"dcbabcd"`.

### Rolling hash: so nhiều substring {#rolling-hash}

**Dấu hiệu.** So **rất nhiều** cặp substring với nhau; tìm substring dài cố định xuất hiện hai lần; substring lặp lại dài nhất (kèm Binary Search trên độ dài); đề tự định nghĩa một hàm hash đa thức.

**Khác template.** Coi substring dài `L` là một số viết ở base `B`, lấy modulo `M`: `h = (s[i]·B^(L-1) + ... + s[i+L-1]) mod M`. Trượt window sang phải một ký tự: nhân `B`, cộng ký tự mới, trừ ký tự cũ nhân `B^L`, tất cả O(1). Hash bằng nhau chưa chắc string bằng nhau (**collision**), nên so lại string thật:

```java
// start of a substring of length len that occurs twice, or -1
int repeatOfLength(String s, int len) {
    final long M = 1_000_000_007L, B = 131;
    long h = 0, pow = 1;                              // pow = B^len
    for (int i = 0; i < len; i++) { h = (h * B + s.charAt(i)) % M; pow = pow * B % M; }
    Map<Long, List<Integer>> seen = new HashMap<>();
    seen.computeIfAbsent(h, x -> new ArrayList<>()).add(0);
    for (int i = len; i < s.length(); i++) {
        h = (h * B + s.charAt(i) - s.charAt(i - len) * pow % M + M) % M;   // slide by one
        int start = i - len + 1;
        for (int j : seen.getOrDefault(h, List.of()))     // same hash: confirm the text
            if (s.regionMatches(j, s, start, len)) return start;
        seen.computeIfAbsent(h, x -> new ArrayList<>()).add(start);
    }
    return -1;
}
```

**Ví dụ.** Dễ thấy nhất với chữ số và `B = 10`, không modulo: `"31415"`, window dài 3 cho `314`, rồi `(314 - 3 × 100) × 10 + 1 = 141`, rồi `(141 - 1 × 100) × 10 + 5 = 415`. Substring lặp lại dài nhất của `"banana"`: độ dài 3 có (`"ana"` ở index 1 và 3), độ dài 4 không; tính chất "có substring dài `L` lặp lại" là monotonic theo `L` nên Binary Search trên `L`, đáp án `"ana"`, O(n log n). Với alphabet 4 chữ `A, C, G, T` và `L = 10`, mã hoá mỗi chữ bằng 2 bit cho hash chính xác 20 bit, không có collision. Khi đề cho hàm hash có modulo không phải prime (không chia được), trượt window từ **phải sang trái** để chỉ cần nhân: `"leetcode"`, `power = 7`, `modulo = 20`, `k = 2`, `hashValue = 0` cho `"ee"`.

### Z-function {#z-function}

**Dấu hiệu.** Cần độ dài common prefix của `s` với **mọi** suffix của nó; tổng "điểm" của các suffix theo độ dài prefix chung; mọi chỗ cũng giải được bằng prefix function.

**Khác template.** `z[i]` = độ dài common prefix dài nhất của `s` và `s[i..]` (quy ước `z[0] = 0`). Giữ đoạn `[l, r)` có `r` lớn nhất đã biết là trùng với prefix; trong đoạn đó, `z[i]` lấy lại từ `z[i - l]`, rồi chỉ so thêm bên phải `r`:

```java
int[] zFunction(String s) {
    int n = s.length();
    int[] z = new int[n];
    for (int i = 1, l = 0, r = 0; i < n; i++) {
        if (i < r) z[i] = Math.min(r - i, z[i - l]);  // reuse the copy inside [l, r)
        while (i + z[i] < n && s.charAt(z[i]) == s.charAt(i + z[i])) z[i]++;
        if (i + z[i] > r) { l = i; r = i + z[i]; }    // r only moves right: O(n) in total
    }
    return z;
}
```

**Ví dụ.** `z("aabxaab") = [0, 1, 0, 0, 3, 1, 0]`: `z[4] = 3` vì `"aab"` trùng ba ký tự đầu. Tìm `p = "aabaaab"` trong `t` ở phần Bài toán: `z` của `p + "#" + t` bằng `m = 7` tại vị trí 11, tức shift `11 - 8 = 3`. Tổng `z` cộng `n`: `"babab"` có `z = [0, 0, 3, 0, 1]`, tổng `5 + 4 = 9`.

### Manacher: palindrome trong O(n) {#manacher}

**Dấu hiệu.** Palindrome substring dài nhất hay đếm mọi palindrome substring với `n` tới `10⁵` trở lên, khi expand around center O(n²) không đủ. Phỏng vấn thường chấp nhận O(n²); expand around center được dạy ở mục palindrome.

**Khác template.** Chèn `'#'` giữa các ký tự để palindrome độ dài chẵn và lẻ cùng có tâm; `d[i]` = bán kính palindrome dài nhất có tâm `i`. Giữ palindrome `[l, r]` có `r` lớn nhất; tâm `i` nằm trong đó lấy lại bán kính của tâm đối xứng `l + r - i`, rồi chỉ nới thêm ngoài `r`. Cùng lý do với Z-function, `r` chỉ tăng nên tổng O(n):

```java
String longestPalindrome(String s) {
    StringBuilder sb = new StringBuilder("#");
    for (char c : s.toCharArray()) sb.append(c).append('#');   // even and odd centres alike
    char[] t = sb.toString().toCharArray();
    int n = t.length, best = 0, center = 0;
    int[] d = new int[n];                             // d[i] = radius of the palindrome at i
    for (int i = 0, l = 0, r = -1; i < n; i++) {
        int k = i > r ? 0 : Math.min(d[l + r - i], r - i);   // mirror inside [l, r]
        while (i - k - 1 >= 0 && i + k + 1 < n && t[i - k - 1] == t[i + k + 1]) k++;
        d[i] = k;
        if (i + k > r) { l = i - k; r = i + k; }
        if (k > best) { best = k; center = i; }
    }
    int start = (center - best) / 2;                  // back to an index of s
    return s.substring(start, start + best);
}
```

**Ví dụ.** `"babad"` cho `"bab"`, `"cbbd"` cho `"bb"`, `"forgeeksskeegfor"` cho `"geeksskeeg"`.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                       | Kết luận                                        |
| ----------------------------------------------------------------------- | ----------------------------------------------- |
| Tìm pattern trong text, `n, m` lớn, cần bảo đảm thời gian               | KMP                                             |
| Mọi lần xuất hiện, kể cả chồng nhau                                     | KMP, sau khớp đặt `j = π[m-1]`                  |
| Prefix dài nhất cũng là suffix; period; string có phải khối lặp lại     | Prefix function của chính string                |
| Thêm ít ký tự nhất vào đầu để thành palindrome                          | Prefix function trên `s + '#' + reverse(s)`     |
| So rất nhiều cặp substring; substring lặp lại dài nhất                  | Rolling hash (+ Binary Search trên độ dài)      |
| Common prefix của string với mọi suffix của nó                          | Z-function                                      |
| Palindrome substring dài nhất, `n` lớn                                  | Manacher (`n ≤ 10³`: expand around center)      |
| Nhiều pattern cùng lúc trên một text                                    | Trie / Aho–Corasick (ngoài mục này)             |

**KMP, Z-function hay rolling hash?**

| Câu hỏi             | KMP (prefix function)               | Z-function                         | Rolling hash                           |
| ------------------- | ----------------------------------- | ---------------------------------- | -------------------------------------- |
| Trả lời gì          | Border, period, tìm pattern         | Prefix chung với mọi suffix        | Hai substring bất kỳ có bằng nhau      |
| Bảo đảm             | O(n + m) tệ nhất, không xác suất    | O(n) tệ nhất                       | Kỳ vọng; collision phải kiểm tra lại   |
| Khi nào hợp nhất    | Một pattern, câu hỏi về border      | Câu hỏi về mọi suffix              | So nhiều cặp, Binary Search độ dài     |
| Vì sao cái kia kém  | Không so hai substring tùy ý O(1)   | Như KMP                            | Collision, overflow nếu chọn sai `M`   |

## Lỗi thường gặp {#pitfalls}

- **Lùi về 0 thay vì `π[j-1]`.** Triệu chứng: bỏ sót lần xuất hiện. Nguyên nhân: reset `j = 0` khi lệch làm mất phần đã khớp còn dùng được. Với `t = "aabaabaaab"`, `p = "aabaaab"` bản reset trả `-1`, đáp án là 3. Sửa: `j = pi[j - 1]` (Find the Index of the First Occurrence in a String).
- **Lùi bằng `if` thay vì `while`.** Triệu chứng: báo khớp sai. Nguyên nhân: chỉ lùi một bậc thì `j` có thể chưa phải border kéo dài được. Với `t = "bbabb"`, `p = "bbb"`, bản `if` trả 2 dù `"bbb"` không có trong `t`. Sửa: `while (j > 0 && ...)`.
- **Quên dấu ngăn cách.** Triệu chứng: prefix palindrome dài hơn chính `s`. Nguyên nhân: không có `'#'` thì border có thể vắt qua chỗ nối: `s = "aa"`, `π` cuối của `"aaaa"` là 3. Sửa: nối `s + "#" + reverse(s)` với ký tự không có trong `s` (Shortest Palindrome).
- **Kiểm tra period thiếu `π[n-1] > 0`.** Triệu chứng: `"abc"` bị coi là khối lặp. Nguyên nhân: `period = 3` chia hết `n = 3`. Sửa: thêm điều kiện `border > 0` (Repeated Substring Pattern).
- **Modulo âm.** Triệu chứng: hai substring bằng nhau ra hash khác nhau. Nguyên nhân: `%` của Java giữ dấu, `-7 % 5 = -2`. Sửa: cộng `M` trước khi lấy `% M` (Longest Duplicate Substring).
- **`M` quá lớn.** Triệu chứng: hash sai ngẫu nhiên. Nguyên nhân: `M` cỡ `10¹⁸` thì `h * B` vượt `long`. Sửa: `M` cỡ `10⁹` (hoặc hai modulo khác nhau) (Longest Duplicate Substring).
- **Tin hash mà không so string.** Triệu chứng: đáp án sai hiếm gặp, khó tái hiện. Nguyên nhân: collision. Sửa: hash bằng nhau thì so lại bằng `regionMatches` (Longest Duplicate Substring).
- **Chia trong rolling hash với modulo không prime.** Triệu chứng: không tìm được nghịch đảo, hoặc hash sai. Nguyên nhân: trượt từ trái sang phải cần "chia cho `power`". Sửa: trượt từ phải sang trái để chỉ nhân (Find Substring With Given Hash Value).

## Tự kiểm tra {#self-check}

```quiz
q: `π[i]` của prefix function là gì?
- Số lần ký tự `p[i]` xuất hiện trong `p[0..i]`
- Độ dài border dài nhất (prefix vừa là suffix, ngắn hơn cả string) của `p[0..i]` *
- Index lần xuất hiện trước của `p[i]`
- Độ dài palindrome dài nhất kết thúc tại `i`
why: Ví dụ `p = "aabaaab"` có `π[4] = 2` vì `"aabaa"` bắt đầu và kết thúc bằng `"aa"`.
q: KMP lệch sau khi đã khớp `j` ký tự. Vì sao đặt `j = π[j-1]` mà không bỏ sót shift nào?
- Vì text không có ký tự trùng
- Vì shift mới chỉ có thể hợp lệ nếu phần đã đọc là một border của `p[0..j-1]`, và border dài nhất ứng với shift sớm nhất *
- Vì mọi shift giữa đều đã được kiểm tra trước đó
- Vì `π[j-1]` luôn bằng 0
why: Phần text đã đọc bằng `p[0..j-1]`. Shift mới hợp lệ thì suffix đó phải là prefix của `p`, tức là border; vòng `while` thử chúng từ dài tới ngắn.
q: Vì sao KMP chạy O(n + m) dù có vòng `while` bên trong vòng `for`?
- Vì `while` chạy nhiều nhất một lần mỗi vòng `for`
- Vì `j` tăng nhiều nhất 1 mỗi bước và mỗi lần lùi làm `j` giảm, nên tổng số lần lùi không quá tổng mức tăng *
- Vì pattern ngắn hơn text
- Vì text không bao giờ có hai lần khớp
why: Amortized: `j ≥ 0` và tổng mức tăng không quá `n`, nên tổng số lần lùi không quá `n`.
q: `s = "abcabcabc"` có `π[n-1] = 6`. Kết luận gì?
- Period ngắn nhất là 6
- Period ngắn nhất là `9 - 6 = 3`, và 9 chia hết cho 3 nên `s` là `"abc"` lặp lại *
- `s` không phải khối lặp vì 6 không chia hết 9
- Không kết luận được gì
why: Border dài `b` tương ứng period `n - b`; border dài nhất cho period nhỏ nhất. `π[n-1] > 0` và `n % 3 == 0` nên lặp lại.
q: Tìm substring xuất hiện ít nhất hai lần dài nhất của một string `3·10⁴` ký tự. Cách nào hợp?
- Brute force mọi cặp substring
- Binary Search trên độ dài, mỗi độ dài kiểm tra bằng rolling hash *
- Một lần KMP
- Manacher
why: "Có substring dài `L` lặp lại" là monotonic theo `L`; mỗi lần kiểm tra là O(n) với rolling hash (so lại string khi hash trùng), tổng O(n log n).
q: Hai substring có cùng rolling hash. Kết luận đúng là gì?
- Chắc chắn bằng nhau
- Có thể bằng nhau; phải so lại string thật vì có collision *
- Chắc chắn khác nhau
- Bằng nhau nếu `M` là prime
why: Hash ánh xạ vô hạn string vào `M` giá trị, nên hai string khác nhau có thể trùng hash. `M` prime chỉ làm collision hiếm hơn.
```

# Thực hành {#practice}

## Bài mẫu: Find the Index of the First Occurrence in a String {#worked-example}

**Đề.** Cho hai string `haystack` và `needle` (chữ thường, độ dài từ 1 tới `10⁴`). Trả về index đầu tiên mà `needle` xuất hiện trong `haystack`, hoặc `-1` nếu không có. Ví dụ `"sadbutsad"`, `"sad"` cho 0; `"leetcode"`, `"leeto"` cho `-1`.

**Phân tích.** Tìm một **pattern** trong một **text**, lấy lần đầu: dạng **Tìm pattern trong text**, đúng template. Với giới hạn này brute force (tệ nhất khoảng `5·10³ × 5·10³ = 2.5·10⁷` phép so) vẫn chạy kịp; KMP là cách bảo đảm O(n + m) khi giới hạn tăng lên, và là điều người phỏng vấn muốn nghe khi hỏi "làm tốt hơn O(n·m) được không".

**Dry run** với `haystack = "abababcab"`, `needle = "ababc"`. Bước 1: `π("ababc") = [0, 0, 1, 2, 0]`. Bước 2:

```text
i  t[i]  j  so sánh                                   j mới
0  a     0  = p[0]                                    1
1  b     1  = p[1]                                    2
2  a     2  = p[2]                                    3
3  b     3  = p[3]                                    4
4  a     4  ≠ p[4] = c, lùi j = π[3] = 2; = p[2]      3
5  b     3  = p[3]                                    4
6  c     4  = p[4]                                    5 = m: trả 6 - 5 + 1 = 2
```

Ở `i = 4`, đã khớp `"abab"` thì lệch; border dài nhất của `"abab"` là `"ab"`, nên KMP coi như shift 2 đã khớp sẵn hai ký tự và đi tiếp mà không đọc lại `t[2..3]`.

**Code.**

```java
class Solution {
    public int strStr(String haystack, String needle) {
        int m = needle.length();
        int[] pi = new int[m];
        for (int i = 1; i < m; i++) {                 // prefix function of the needle
            int j = pi[i - 1];
            while (j > 0 && needle.charAt(i) != needle.charAt(j)) j = pi[j - 1];
            if (needle.charAt(i) == needle.charAt(j)) j++;
            pi[i] = j;
        }
        for (int i = 0, j = 0; i < haystack.length(); i++) {
            while (j > 0 && haystack.charAt(i) != needle.charAt(j)) j = pi[j - 1];
            if (haystack.charAt(i) == needle.charAt(j)) j++;
            if (j == m) return i - m + 1;
        }
        return -1;
    }
}
```

**Độ phức tạp.** O(n + m) time, O(m) extra space cho `pi`.

**Edge case.**

- `needle` dài hơn `haystack` (`"ab"`, `"abc"`): `j` không bao giờ tới `m`, trả `-1`.
- `needle` bằng `haystack`: khớp ở ký tự cuối, trả 0.
- Ký tự lặp (`"aaaa"`, `"aaa"`): khớp ngay ở `i = 2`, trả 0; nếu tìm tiếp thì `j = π[2] = 2` cho thêm lần khớp chồng nhau ở index 1.
- `needle` dài 1: `pi = [0]`, vòng dựng bảng không chạy, vẫn đúng.

## Luyện template {#template-drill}

```parsons
title: KMP: prefix function and search
---
int[] pi = new int[p.length()];
for (int i = 1; i < p.length(); i++) {
    int j = pi[i - 1];
    while (j > 0 && p.charAt(i) != p.charAt(j)) j = pi[j - 1];   // @key
    if (p.charAt(i) == p.charAt(j)) j++;
    pi[i] = j;
}
for (int i = 0, j = 0; i < t.length(); i++) {
    while (j > 0 && t.charAt(i) != p.charAt(j)) j = pi[j - 1];   // @key
    if (t.charAt(i) == p.charAt(j)) j++;                         // @key
    if (j == p.length()) return i - j + 1;                       // @key
}
return -1;
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 32 "String Matching": mục 32.1 thuật toán naive, mục 32.2 "The Rabin-Karp algorithm", mục 32.4 "The Knuth-Morris-Pratt algorithm" (prefix function và phân tích amortized).
- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 5.3 "Substring Search": brute force, KMP (dạng DFA), Boyer–Moore, Rabin–Karp.
- Knuth, Morris, Pratt, "Fast Pattern Matching in Strings", _SIAM Journal on Computing_, 1977; Karp, Rabin, "Efficient Randomized Pattern-Matching Algorithms", _IBM Journal of Research and Development_, 1987.
- [cp-algorithms: Prefix function (KMP)](https://cp-algorithms.com/string/prefix-function.html), [cp-algorithms: Z-function](https://cp-algorithms.com/string/z-function.html), [cp-algorithms: String hashing](https://cp-algorithms.com/string/string-hashing.html), [cp-algorithms: Manacher's Algorithm](https://cp-algorithms.com/string/manacher.html).
- [LeetCode tag: String Matching](https://leetcode.com/problem-list/string-matching/), [LeetCode tag: Rolling Hash](https://leetcode.com/problem-list/rolling-hash/).
