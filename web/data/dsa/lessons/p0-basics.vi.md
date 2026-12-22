# Lý thuyết {#theory}

## Bài toán {#problem}

Mục này luyện các thao tác có mặt trong gần như mọi bài: duyệt array và string một lượt, tách chữ số của một số, đếm và ghép ký tự, đọc input và in output. Mỗi thao tác phải viết được **không cần nghĩ**, đúng kiểu dữ liệu và đúng complexity.

Bài toán mẫu dùng suốt phần lý thuyết là **Alternating Characters** (HackerRank):

- **Input:** string `s` độ dài `n` (tới cỡ 10⁵), chỉ gồm chữ `A` và `B`.
- **Output:** số ký tự **ít nhất** phải xoá để không còn hai ký tự giống nhau đứng cạnh nhau.

Ký hiệu: `s[i]` là ký tự ở index `i` (trong Java là `s.charAt(i)`); một **khối** là một đoạn dài nhất gồm các ký tự giống nhau đứng liền nhau.

**Ví dụ:** `s = "AABBBAB"` → 3. Xoá một `A` và hai `B` còn `"ABAB"`.

## Ý tưởng {#idea}

**Brute force (làm đúng như đề nói):** tìm hai ký tự kề nhau giống nhau, xoá một cái bằng `s = s.substring(0, i) + s.substring(i + 1)`, lặp lại tới khi hết. Nhưng `String` trong Java là **immutable** (tạo ra rồi không sửa được): mỗi lần "xoá" là tạo một string mới và chép gần hết các ký tự sang. String toàn chữ `A` dài `n = 10⁵` phải xoá `n − 1` lần, mỗi lần chép tới `n` ký tự: khoảng `n²/2 = 5·10⁹` lần chép, cỡ 50 giây.

**Phần bị thừa:** đề chỉ hỏi **một con số**, không cần string sau khi xoá; bản simulate tốn gần hết thời gian để dựng những string trung gian không ai đọc.

**Quan sát then chốt:** số ký tự phải xoá chỉ phụ thuộc vào các cặp **kề nhau giống nhau**. Đi một lượt, so mỗi `s[i]` với `s[i−1]`; giống nhau thì `s[i]` phải xoá:

```text
index:   0  1  2  3  4  5  6
s:       A  A  B  B  B  A  B

i   s[i-1]  s[i]   quyết định
1   A       A      giống: xoá, count = 1
2   A       B      khác: giữ
3   B       B      giống: xoá, count = 2
4   B       B      giống: xoá, count = 3
5   B       A      khác: giữ
6   A       B      khác: giữ
```

6 lần so sánh cho 7 ký tự, đáp án 3. Bài học chung: **trước khi simulate đúng như đề nói, hỏi đề cần kết quả gì**.

## Thuật toán {#algorithm}

1. Đọc số string `q`, rồi từng string `s` (một dòng mỗi string).
2. Với mỗi `s`: `count ← 0`; với `i = 1, …, n−1`, nếu `s[i] = s[i−1]` thì `count ← count + 1`.
3. Ghi `count` vào một `StringBuilder`; in **một lần** ở cuối.

```java
import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int q = Integer.parseInt(br.readLine().trim());   // number of strings
        StringBuilder out = new StringBuilder();          // collect output, print once
        for (int t = 0; t < q; t++) {
            String s = br.readLine().trim();
            out.append(countDeletions(s)).append('\n');
        }
        System.out.print(out);
    }

    static int countDeletions(String s) {
        int count = 0;
        for (int i = 1; i < s.length(); i++)              // from 1: s[i] has a left neighbour
            if (s.charAt(i) == s.charAt(i - 1)) count++;  // equal neighbours: delete one
        return count;
    }
}
```

## Tính đúng đắn {#correctness}

**Bất biến** của vòng lặp: sau khi xét index `i`, `count` bằng số index `j ∈ [1, i]` có `s[j] = s[j−1]`.

- **Khởi tạo:** trước vòng lặp (coi như `i = 0`) không có `j` nào, `count = 0`.
- **Duy trì:** bước `i` tăng `count` đúng khi `s[i] = s[i−1]`.
- **Kết thúc:** sau `i = n − 1`, `count` là số cặp kề nhau giống nhau trong cả string.

**Vì sao con số đó là số ký tự ít nhất phải xoá.** Chia `s` thành các khối: `AA | BBB | A | B`.

- **Cận dưới:** trong một khối dài `k`, chỉ giữ được **1** ký tự. Giữ 2 thì mọi ký tự nằm giữa chúng (cùng chữ) đã bị xoá, nên 2 ký tự giữ lại đứng cạnh nhau. Vậy khối dài `k` phải xoá ít nhất `k − 1`.
- **Đạt được:** giữ đúng 1 ký tự mỗi khối là đủ, vì hai khối kề nhau luôn khác chữ; các ký tự còn lại xen kẽ `A`, `B`.
- **Bằng `count`:** khối dài `k` chứa đúng `k − 1` index `j` có `s[j] = s[j−1]` (mọi index trong khối trừ index đầu). Ở ví dụ: `(2 − 1) + (3 − 1) + 0 + 0 = 3`.

## Độ phức tạp {#complexity}

| Cách | Time | Space |
| --- | --- | --- |
| Simulate bằng `substring` | Θ(n²) worst case | Θ(n) mỗi string tạm |
| Đếm cặp kề nhau | Θ(n) | O(1) |

Chi phí của các thao tác cơ bản, để đếm đúng khi đọc code:

| Thao tác | Chi phí |
| --- | --- |
| `s.charAt(i)`, `s.length()`, `a[i]` | O(1) |
| `s.substring(i, j)` | O(j − i): chép ra string mới |
| `s + t`, `s += c` | O(độ dài kết quả): chép cả hai |
| `s.toCharArray()`, `new String(chars)` | O(n) |
| `sb.append(x)` | O(1) amortized |
| `sb.toString()` | O(n) |

`s += c` lặp `n` lần chép `1 + 2 + … + n ≈ n²/2` ký tự: Θ(n²). `sb.append(c)` lặp `n` lần là Θ(n) tổng cộng, vì `StringBuilder` giữ một array tự giãn. Đọc input: `Scanner` chậm hơn `BufferedReader` nhiều lần (nó phân tích bằng regular expression), và gọi `System.out.println` cho từng dòng thì mỗi lần ghi ra ngoài; với 10⁵ dòng, hai điều này đủ gây TLE dù thuật toán là Θ(n).

## Các dạng {#variants}

### Một lượt duyệt thay cho simulate {#single-pass}

**Dấu hiệu:** đề mô tả một quá trình (xoá, cộng dồn, so sánh) nhưng chỉ hỏi một con số hay một array kết quả.

**Khác template:** đổi điều kiện trong vòng `for`; có khi cập nhật in-place.

- Running Sum of 1d Array: `a[i] += a[i − 1]` với `i` từ 1: `[1, 2, 3, 4]` → `[1, 3, 6, 10]`.
- Richest Customer Wealth: tổng mỗi hàng của 2D array, lấy max.
- Funny String: so `|s[i] − s[i−1]|` với cặp tương ứng tính từ cuối string, không cần tạo string đảo ngược. `"acxz"` → Funny, `"bcxz"` → Not Funny.

### Tách chữ số {#digits}

**Dấu hiệu:** đề về chữ số của một số nguyên: đảo số, tổng chữ số, palindrome số.

**Khác template:** vòng lặp trên số chứ không trên index: `x % 10` là chữ số cuối, `x / 10` bỏ chữ số cuối, dừng khi `x = 0`.

```java
boolean isPalindrome(int x) {
    if (x < 0) return false;                      // "-121" reversed is "121-"
    long rev = 0;                                 // long: the reverse may not fit in int
    for (int t = x; t > 0; t /= 10) rev = rev * 10 + t % 10;
    return rev == x;
}
```

```text
x       x % 10   rev                     x / 10
12321   1        0·10 + 1 = 1            1232
1232    2        1·10 + 2 = 12           123
123     3        12·10 + 3 = 123         12
12      2        123·10 + 2 = 1232       1
1       1        1232·10 + 1 = 12321     0

x = 0: dừng; rev = 12321 = x → palindrome
```

### String: char[], StringBuilder, int[26] {#strings}

**Dấu hiệu:** sửa từng ký tự, ghép nhiều mảnh, đếm chữ cái, cắt string theo vị trí cố định.

**Khác template:** chọn đúng kiểu cho từng việc.

- Sửa từng ký tự: `char[] a = s.toCharArray()`, sửa `a[i]`, xong `new String(a)`. Reverse String: hai index `i++`, `j--` đổi chỗ tới khi gặp nhau, `"hello"` → `"olleh"`.
- Ghép trong vòng lặp: `StringBuilder` (Fizz Buzz, Staircase: mỗi hàng là `n − i` dấu cách rồi `i` dấu `#`).
- Đếm chữ thường: `int[26]` với index `c - 'a'`, vì `'a'` tới `'z'` có mã liên tiếp. `"banana"` → `a = 3`, `b = 1`, `n = 2` (`'n' - 'a' = 13`). Gọn và nhanh hơn `HashMap`.
- Cắt theo vị trí: Time Conversion lấy giờ bằng `substring(0, 2)`; `12` giờ AM thành `00`, giờ PM cộng 12 (trừ `12` PM): `"07:05:45PM"` → `"19:05:45"`, `"12:00:00AM"` → `"00:00:00"`, `"12:45:54PM"` → `"12:45:54"`.

### Đọc stdin, in một lần {#fast-io}

**Dấu hiệu:** HackerRank, Codeforces: tự đọc input từ stdin (standard input) và in ra stdout, có thể tới 10⁵ dòng.

**Khác template:** `BufferedReader` đọc từng dòng, `StringTokenizer` tách các số trên một dòng, gom output vào `StringBuilder`. Tổng có thể vượt 2.1·10⁹ thì cộng vào `long` (A Very Big Sum: năm số cỡ 10⁹ cộng lại là 5000000015).

```java
BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
int n = Integer.parseInt(br.readLine().trim());
StringTokenizer st = new StringTokenizer(br.readLine());   // split the line on spaces
long sum = 0;                                              // long: the sum can exceed 2.1·10⁹
for (int i = 0; i < n; i++) sum += Long.parseLong(st.nextToken());
System.out.println(sum);
```

Diagonal Difference đọc `n` dòng của một ma trận `n × n` rồi tính `|Σ a[i][i] − Σ a[i][n−1−i]|`; với ma trận `[[11, 2, 4], [4, 5, 6], [10, 8, -12]]` hai đường chéo có tổng 4 và 19, đáp án 15.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Thao tác |
| --- | --- |
| Chỉ hỏi một con số sau một quá trình biến đổi | Một lượt duyệt, đếm thay vì simulate |
| Chữ số của một số nguyên | `% 10` và `/ 10`, kết quả đảo vào `long` |
| Đếm chữ cái, input chỉ có chữ thường | `int[26]` với index `c - 'a'` |
| Ghép string trong vòng lặp | `StringBuilder` |
| Sửa từng ký tự | `char[]` |
| Tự đọc stdin, input tới 10⁵ dòng | `BufferedReader`, gom output rồi in một lần |
| Tổng hay tích có thể vượt 2.1·10⁹ | `long` |

| Dễ nhầm | Phân biệt |
| --- | --- |
| Simulate và đếm | Simulate khi đề cần **trạng thái cuối** (string sau khi xoá). Chỉ cần **con số** thì tìm công thức đếm trực tiếp |
| `String` và `StringBuilder` | `String` để đọc và so sánh; `StringBuilder` để xây dựng. Nối `String` trong vòng lặp là Θ(n²) |

## Lỗi thường gặp {#pitfalls}

- **TLE với input lớn dù thuật toán Θ(n).** Nguyên nhân: đọc bằng `Scanner`, in từng dòng bằng `System.out.println`. Sửa: `BufferedReader`, gom output vào `StringBuilder` (Frequency Queries).
- **Tổng ra số âm.** Nguyên nhân: cộng dồn vào `int` khi tổng vượt 2.1·10⁹. Sửa: `long` (A Very Big Sum).
- **Θ(n²) vì xoá bằng `substring`.** Nguyên nhân: mỗi lần tạo string mới. Sửa: đếm cặp kề nhau (Alternating Characters).
- **Giờ sai ở 12 giờ.** Nguyên nhân: quên `12:xx:xxAM` thành `00`, còn `12:xx:xxPM` giữ `12`. Sửa: đặt `h = 0` khi `h = 12`, rồi cộng 12 nếu PM (Time Conversion).
- **Palindrome Number sai với số âm hay khi đảo bị overflow.** Nguyên nhân: không loại số âm; đảo một `int` lớn (như 1999999999) vượt `int`. Sửa: trả `false` khi `x < 0`, giữ `rev` kiểu `long` (Palindrome Number).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao số index `i` có `s[i] = s[i−1]` đúng bằng số ký tự **ít nhất** phải xoá?
- Vì mỗi lần xoá chỉ xoá được một ký tự
- Vì mỗi khối dài `k` phải xoá ít nhất `k − 1` ký tự, giữ 1 ký tự mỗi khối là đủ, và khối dài `k` có đúng `k − 1` index như vậy *
- Vì string chỉ có hai chữ `A` và `B`
- Vì đếm từ trái sang phải luôn tối ưu
why: Cận dưới theo từng khối, cách giữ 1 ký tự mỗi khối đạt cận đó, và tổng `k − 1` qua các khối bằng số cặp kề nhau giống nhau.
q: `String s = ""; for (int i = 0; i < n; i++) s += 'a';` tốn bao nhiêu time?
- Θ(n)
- Θ(n log n)
- Θ(n²) *
- Θ(1) mỗi lần, nên Θ(n)
why: `String` immutable, mỗi lần `+=` chép cả string cũ: `1 + 2 + … + n ≈ n²/2`. `StringBuilder.append` là O(1) amortized, cả vòng Θ(n).
q: Lấy các chữ số của 4096 từ phải sang trái bằng `% 10` và `/ 10`. Dãy chữ số là gì?
- 4, 0, 9, 6
- 6, 9, 0, 4 *
- 6, 9, 4
- 4096 không tách được vì có chữ số 0
why: 4096 % 10 = 6, rồi 409 % 10 = 9, 40 % 10 = 0, 4 % 10 = 4; dừng khi `x / 10` ra 0.
q: Đếm chữ cái trong một string chỉ có chữ thường. Cách nào gọn và nhanh nhất?
- `HashMap<Character, Integer>`
- `int[26]` với index `c - 'a'` *
- Sort string rồi đếm khối
- `String.indexOf` cho từng chữ
why: `'a'` tới `'z'` có mã liên tiếp nên `c - 'a'` là một index từ 0 tới 25; không cần hash, không cần boxing.
q: Bài HackerRank có 10⁵ dòng input. Cách đọc và in nào an toàn?
- `Scanner` và `System.out.println` từng dòng
- `BufferedReader` + `StringTokenizer`, gom output vào `StringBuilder` rồi in một lần *
- `System.in.read()` từng byte và `System.out.print` từng số
- `Scanner` nhưng in một lần
why: `Scanner` phân tích bằng regular expression nên chậm; mỗi lần `println` là một lần ghi ra ngoài. Đọc theo dòng và in một lần tránh cả hai.
```

# Thực hành {#practice}

## Bài mẫu: Alternating Characters {#worked-example}

**Đề (tóm tắt):** có `q` string, mỗi string chỉ gồm `A` và `B`. Với mỗi string, in số ký tự ít nhất phải xoá để không còn hai ký tự giống nhau đứng cạnh nhau.

**Phân tích.** Đề mô tả một quá trình xoá nhưng chỉ hỏi số lần xoá: dạng "Một lượt duyệt thay cho simulate". Input tự đọc từ stdin, nhiều dòng: dùng `BufferedReader` và gom output.

**Dry run** với 5 string:

```text
s           các index i có s[i] = s[i-1]   đáp án
AAAA        1, 2, 3                        3
BBBBB       1, 2, 3, 4                     4
ABABABAB    (không có)                     0
BABABA      (không có)                     0
AAABBB      1, 2, 4, 5                     4
```

`AAABBB` có hai khối dài 3, mỗi khối xoá 2: tổng 4.

**Code:** đúng template ở mục Thuật toán. Chạy với stdin `5`, rồi năm dòng trên, in ra `3 4 0 0 4`, mỗi số một dòng.

**Độ phức tạp:** Θ(tổng độ dài các string) time; O(1) space ngoài input và output.

**Edge case:** string dài 1 (vòng lặp không chạy, đáp án 0); dòng có dấu cách thừa ở cuối (đã `trim()`); toàn một chữ (đáp án `n − 1`).

## Luyện template {#template-drill}

```parsons
title: Read stdin, count, print once
---
BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
int q = Integer.parseInt(br.readLine().trim());
StringBuilder out = new StringBuilder();
for (int t = 0; t < q; t++) {
    String s = br.readLine().trim();
    int count = 0;
    for (int i = 1; i < s.length(); i++)               // @key
        if (s.charAt(i) == s.charAt(i - 1)) count++;   // @key
    out.append(count).append('\n');                    // @key
}
System.out.print(out);
```

## Tài liệu tham khảo {#references}

- [USACO Guide: Input & Output](https://usaco.guide/general/input-output): đọc input và in output trong Java, C++, Python.
- [USACO Guide: Fast Input & Output](https://usaco.guide/general/fast-io): vì sao `Scanner` chậm, và cách đọc nhanh hơn.
- [Java SE 17 API: StringBuilder](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/lang/StringBuilder.html) và [Java SE 17 API: BufferedReader](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/io/BufferedReader.html): tài liệu chính thức của hai class dùng trong template.
