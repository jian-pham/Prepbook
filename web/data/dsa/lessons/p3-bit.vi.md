# Lý thuyết {#theory}

## Bài toán {#problem}

**Biểu diễn.** Một `int` của Java là một word `w = 32` **bit** `b₃₁ b₃₀ ... b₁ b₀`, bit `i` đếm từ phải sang, bắt đầu từ 0. Java dùng **two's complement**: giá trị là

```text
x = −b₃₁·2³¹ + b₃₀·2³⁰ + ... + b₁·2¹ + b₀·2⁰
```

Bit 31 là sign bit; `-1` là 32 bit 1; `-x = ~x + 1`. `long` giống vậy với `w = 64`.

**Các phép bitwise** (tác động lên từng bit độc lập), thử với `a = 6 = 0110`, `b = 3 = 0011`:

```text
a & b   = 0010 = 2    AND: 1 khi cả hai bit là 1
a | b   = 0111 = 7    OR: 1 khi ít nhất một bit là 1
a ^ b   = 0101 = 5    XOR: 1 khi hai bit khác nhau
~a      = -7          NOT: lật mọi bit, kể cả sign bit
a << 1  = 1100 = 12   left shift: nhân 2 (bit tràn ra trái bị mất)
a >> 1  = 0011 = 3    arithmetic right shift: chép sign bit vào bên trái (-8 >> 1 = -4)
a >>> 1 = 0011 = 3    logical right shift: chèn 0 vào bên trái (-8 >>> 1 = 2147483644)
```

**Ký hiệu dùng suốt bài.**

- `bit(x, i) = (x >> i) & 1`; **mask** `1 << i` là số chỉ có bit `i` bằng 1.
- `⊕` là XOR khi viết công thức; trong code là `^`.
- `nums[0..n-1]`: array input.

**XOR là một phép toán đại số đẹp.** Trên các word `w` bit: giao hoán (`a ⊕ b = b ⊕ a`), kết hợp (`(a ⊕ b) ⊕ c = a ⊕ (b ⊕ c)`), có phần tử trung hoà (`a ⊕ 0 = a`), và mỗi phần tử là nghịch đảo của chính nó (`a ⊕ a = 0`). Mọi bài "triệt tiêu theo cặp" dựa trên bốn tính chất này.

**Bài đại diện (Single Number).** Input: array `nums` dài `2m + 1`, mọi giá trị xuất hiện đúng hai lần trừ một giá trị xuất hiện một lần. Output: giá trị đó, với O(n) time và **O(1) extra space**.

Ví dụ: `[9, 4, 6, 4, 9]` cho 6; `[4, 1, 2, 1, 2]` cho 4.

## Ý tưởng {#idea}

**Brute force.** Với mỗi phần tử, đếm số lần xuất hiện bằng một vòng nữa: O(n²); `n = 10⁵` là 10¹⁰ phép so sánh. Hash map đếm trong O(n) nhưng tốn O(n) space; sort rồi so cặp kề nhau tốn O(n log n). Cả ba không đạt yêu cầu.

**Phần bị thừa.** Ta không cần biết **mỗi** giá trị xuất hiện bao nhiêu lần, chỉ cần biết số lần đó **chẵn hay lẻ**. Hash map lưu cả một bộ đếm cho từng giá trị để trả lời một câu hỏi chỉ một bit thông tin mỗi giá trị.

**Quan sát then chốt.** XOR mọi phần tử. Nhờ giao hoán và kết hợp, sắp lại được để các cặp đứng cạnh nhau; mỗi cặp cho `a ⊕ a = 0`, còn lại `0 ⊕ x = x`:

```text
9 ⊕ 4 ⊕ 6 ⊕ 4 ⊕ 9 = (9 ⊕ 9) ⊕ (4 ⊕ 4) ⊕ 6 = 0 ⊕ 0 ⊕ 6 = 6
```

Nhìn theo cột bit: bit `i` của kết quả là **tính chẵn lẻ** của số bit 1 trong cột `i`. Mỗi giá trị lặp hai lần góp vào mỗi cột 0 hoặc 2 bit 1, nên chỉ bit của số lẻ loi làm cột thành lẻ:

```text
          bit 3  bit 2  bit 1  bit 0
9         1      0      0      1
4         0      1      0      0
6         0      1      1      0
4         0      1      0      0
9         1      0      0      1
số bit 1: 2      3      1      2
XOR:      0      1      1      0      = 0110 = 6
```

## Thuật toán {#algorithm}

1. `x = 0`.
2. Với mỗi `v` trong `nums`: `x = x ^ v`.
3. Trả về `x`.

```java
int singleNumber(int[] nums) {
    int x = 0;                       // a ^ 0 = a: the neutral start
    for (int v : nums) x ^= v;       // a ^ a = 0, and the order does not matter
    return x;
}
```

**Các thao tác trên một bit** dùng trong mọi dạng còn lại:

```java
int bit    = (x >> i) & 1;           // read bit i
int set    = x | (1 << i);           // set bit i
int clear  = x & ~(1 << i);          // clear bit i
int flip   = x ^ (1 << i);           // toggle bit i
int noLow  = x & (x - 1);            // clear the lowest 1 bit
int lowBit = x & -x;                 // keep only the lowest 1 bit
```

Với `x = 10 = 1010`: đọc bit 1 được 1; bật bit 2 được 14; tắt bit 1 được 8; lật bit 0 được 11. Với `x = 12 = 1100`: `x & (x − 1) = 8`, `x & −x = 4`.

## Tính đúng đắn {#correctness}

**Invariant.** Sau khi xử lý `nums[0..k)`: `x` bằng XOR của các giá trị xuất hiện **số lẻ lần** trong `nums[0..k)` (mỗi giá trị như vậy tính một lần).

**Khởi tạo.** `k = 0`: prefix rỗng, không giá trị nào xuất hiện lẻ lần, XOR của tập rỗng là 0 = `x`.

**Duy trì.** Xét `v = nums[k]`. Nếu trước đó `v` xuất hiện chẵn lần, `v` không nằm trong XOR; `x ^= v` đưa nó vào, và giờ nó xuất hiện lẻ lần. Nếu trước đó lẻ lần, `v` đang nằm trong XOR; nhờ giao hoán, kết hợp và `v ⊕ v = 0`, `x ^= v` lấy nó ra, và giờ nó xuất hiện chẵn lần. Các giá trị khác không đổi.

**Kết thúc.** `k = n`: chỉ giá trị lẻ loi xuất hiện lẻ lần (một lần), các giá trị khác hai lần. Vậy `x` là giá trị lẻ loi.

**Giới hạn của lập luận.** Invariant nói về **chẵn lẻ**, nên chỉ đúng khi mọi giá trị khác xuất hiện số **chẵn** lần. Nếu chúng xuất hiện ba lần, XOR sai: `[2, 2, 3, 2]` cho `2 ⊕ 2 ⊕ 3 ⊕ 2 = 1`, không phải 3. Khi đó phải đếm số bit 1 của từng cột theo modulo 3.

## Độ phức tạp {#complexity}

**Time.** Một vòng, mỗi phần tử một phép XOR: **O(n)**. Các phép bitwise trên một word là O(1); vòng lặp qua từng bit của một word là O(w) = O(32).

**Space.** Một biến: **O(1)**.

| Cách giải Single Number  | Time       | Extra space |
| ------------------------ | ---------- | ----------- |
| Hai vòng đếm             | O(n²)      | O(1)        |
| Sort, so cặp kề nhau     | O(n log n) | O(1) – O(n) |
| Hash map đếm             | O(n)       | O(n)        |
| XOR mọi phần tử          | O(n)       | O(1)        |

## Các dạng {#variants}

Ba dạng đầu khác nhau ở **thông tin cần từ các bit**: chẵn lẻ (XOR), bit 1 thấp nhất, hay từng bit một. Dạng cuối được dạy kỹ ở pattern Trie.

### XOR triệt tiêu theo cặp {#xor-cancel}

**Dấu hiệu.** Mọi giá trị xuất hiện hai lần (số chẵn lần) trừ một; thiếu đúng một số trong `0..n`; đề đòi O(1) extra space.

**Khác template.** Chỉ đổi **những gì đưa vào XOR**. Missing Number: XOR cả index `0..n` lẫn các giá trị; số có mặt xuất hiện hai lần (một lần là index, một lần là giá trị) và triệt tiêu:

```java
int missingNumber(int[] nums) {
    int x = nums.length;                         // index n has no cell: start with it
    for (int i = 0; i < nums.length; i++) x ^= i ^ nums[i];
    return x;
}
```

**Ví dụ.** Lonely Integer `[0, 0, 1, 2, 1]` cho 2. Missing Number `[3, 0, 1]` cho 2; `[9, 6, 4, 2, 3, 5, 7, 0, 1]` cho 8.

### Bit 1 thấp nhất: x & (x − 1) {#lowest-bit}

**Dấu hiệu.** Đếm bit 1; kiểm tra power of 2; đếm bit 1 của mọi số từ 0 tới `n`.

**Khác template.** `x − 1` biến bit 1 thấp nhất của `x` thành 0 và mọi bit 0 bên phải nó thành 1; AND với `x` xoá đúng bit đó:

```text
x = 22 = 10110
22 & 21 = 10110 & 10101 = 10100   (20)
20 & 19 = 10100 & 10011 = 10000   (16)
16 & 15 = 10000 & 01111 = 00000   (0)
3 vòng: 22 có 3 bit 1
```

```java
int hammingWeight(int n) {                       // Number of 1 Bits
    int count = 0;
    while (n != 0) { n &= n - 1; count++; }      // != 0, not > 0: n may be negative
    return count;
}
boolean isPowerOfTwo(int n) { return n > 0 && (n & (n - 1)) == 0; }   // exactly one 1 bit
int[] countBits(int n) {
    int[] dp = new int[n + 1];
    for (int i = 1; i <= n; i++) dp[i] = dp[i & (i - 1)] + 1;         // i without its lowest 1, plus that 1
    return dp;
}
```

**Ví dụ.** Number of 1 Bits: `11 = 1011` có 3; `-3` (32 bit, chỉ bit 1 bằng 0) có 31. Power of Two: 16 đúng, 3 sai, 0 sai. Counting Bits `n = 5`: `[0, 1, 1, 2, 1, 2]`. Vòng `x & (x − 1)` chạy đúng số bit 1 lần, không phải 32 lần.

### Duyệt từng bit bằng shift và mask {#bit-by-bit}

**Dấu hiệu.** Đề nói thẳng về binary representation: đảo thứ tự bit, lật mọi bit của số 32-bit unsigned, đếm `x` có `n + x = n ⊕ x`; cộng hai số mà không dùng `+`.

**Khác template.** Một vòng qua 32 (hay 64) vị trí, mỗi vòng đọc hay ghi một bit; số coi là unsigned thì dùng `>>>` và `long`:

```java
int reverseBits(int n) {
    int res = 0;
    for (int i = 0; i < 32; i++) {
        res = (res << 1) | (n & 1);              // append n's lowest bit to res
        n >>>= 1;                                // >>> shifts a zero in, even when n is negative
    }
    return res;
}

long flippingBits(long n) { return ~n & 0xFFFFFFFFL; }   // flip, then keep the low 32 bits

int getSum(int a, int b) {                       // Sum of Two Integers
    while (b != 0) {
        int carry = (a & b) << 1;                // positions that carry into the next bit
        a ^= b;                                  // sum without the carries
        b = carry;
    }
    return a;
}
```

**Ví dụ.** Reverse Bits: `43261596` (`00000010100101000001111010011100`) cho `964176192`. Flipping bits: `9` cho `4294967286`, `0` cho `4294967295`. Sum vs XOR: `n + x = n ⊕ x` khi `x` không có bit 1 nào trùng bit 1 của `n` (không sinh carry), nên đáp án là `2^z` với `z` là số bit 0 nằm dưới bit 1 cao nhất của `n`: `n = 5 = 101` cho 2, `n = 10 = 1010` cho 4, `n = 0` cho 1 (chỉ có `x = 0`). Sum of Two Integers: `2 + 3 = 5`, `-5 + 3 = -2`.

### XOR lớn nhất: binary trie {#max-xor}

**Dấu hiệu.** XOR lớn nhất của `x` với một phần tử của tập, hay của hai phần tử.

**Khác template.** Không đếm bit mà **chọn** bit: greedy từ bit cao xuống, ở mỗi bit muốn bit ngược với `x`. Cần biết tập có số nào khớp với các bit đã chọn: dựng binary trie trên các số. Ví dụ: `5 ⊕ 25 = 00101 ⊕ 11001 = 11100 = 28`. Dạng này được dạy đầy đủ ở pattern Trie (dạng binary trie).

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                    | Kết luận                                   |
| -------------------------------------------------------------------- | ------------------------------------------ |
| Mọi số xuất hiện hai lần trừ một, O(1) space                          | XOR mọi phần tử                            |
| Thiếu đúng một số trong `0..n`                                        | XOR index với giá trị (hoặc tổng số học)   |
| Đếm bit 1, power of 2, đếm bit của mọi số tới `n`                     | `x & (x − 1)`                              |
| Đảo bit, lật bit, số 32-bit unsigned                                  | Vòng 32 lần, `>>>`, `long`                 |
| Cấm dùng `+`, `-`                                                     | XOR là tổng không carry, AND rồi shift là carry |
| XOR lớn nhất với một phần tử                                          | Binary trie (pattern Trie)                 |
| Subset của `n ≤ 20` phần tử làm state                                 | Bitmask DP (pattern riêng)                 |
| Mọi số xuất hiện **ba** lần trừ một                                   | Đếm bit theo cột, modulo 3 (XOR sai)       |

**XOR, hash map hay tổng số học?**

| Câu hỏi              | XOR                                   | Hash map                         | Tổng số học (Missing Number)          |
| -------------------- | ------------------------------------- | -------------------------------- | ------------------------------------- |
| Extra space          | O(1)                                  | O(n)                             | O(1)                                  |
| Cần gì ở dữ liệu     | Các số khác xuất hiện **chẵn** lần    | Không cần gì                     | Đúng tập `0..n` thiếu một             |
| Rủi ro               | Sai khi số lần lẻ khác 1 (ba lần)     | Tốn bộ nhớ                       | Tổng lớn có thể overflow `int`        |
| Vì sao cái kia sai   | Hash map vi phạm O(1) space            | XOR không đếm được số lần        | Tổng không áp dụng cho Single Number  |

## Lỗi thường gặp {#pitfalls}

- **`while (n > 0)` với số âm.** Triệu chứng: Number of 1 Bits cho `-3` trả 0 thay vì 31. Nguyên nhân: số âm có sign bit 1, vòng không chạy. Sửa: `while (n != 0)` (Number of 1 Bits).
- **`>>` thay vì `>>>`.** Triệu chứng: vòng `while (n != 0) { ...; n >>= 1; }` không dừng với `-3`. Nguyên nhân: `>>` chép sign bit nên `n` thành `-1` mãi. Sửa: `>>>`, hoặc vòng đúng 32 lần (Reverse Bits, Number of 1 Bits).
- **Thiếu `n > 0` khi kiểm tra power of 2.** Triệu chứng: `0` và `Integer.MIN_VALUE` được báo là power of 2. Nguyên nhân: `0 & -1 = 0` và `MIN_VALUE & MAX_VALUE = 0`. Sửa: `n > 0 && (n & (n - 1)) == 0` (Power of Two).
- **`~n` trên `int` cho số âm.** Triệu chứng: Flipping bits với `9` in `-10`. Nguyên nhân: đề coi số là 32-bit **unsigned**. Sửa: `~n & 0xFFFFFFFFL` trên `long` (Flipping bits).
- **Shift `int` quá 31.** Triệu chứng: Sum vs XOR với `n = 2⁴⁰` trả 256 thay vì 1 099 511 627 776. Nguyên nhân: Java chỉ lấy 5 bit thấp của khoảng shift với `int`, nên `1 << 40` là `1 << 8`; `1 << 31` đã âm. Sửa: `1L << k` (Sum vs XOR).
- **Viết `x & 1 == 0`.** Triệu chứng: lỗi biên dịch `bad operand types for binary operator '&'`. Nguyên nhân: `==` được tính trước `&`, nên Java thấy `int & boolean`. Sửa: `(x & 1) == 0`.
- **Dùng XOR khi các số khác xuất hiện ba lần.** Triệu chứng: `[2, 2, 3, 2]` cho 1. Nguyên nhân: XOR chỉ giữ chẵn lẻ. Sửa: đếm bit 1 từng cột, lấy modulo 3 (Single Number II).

## Tự kiểm tra {#self-check}

```quiz
q: "Mọi số xuất hiện hai lần trừ một số; tìm nó với O(1) extra space." Chọn gì?
- Hash map đếm số lần
- Sort rồi so cặp kề nhau
- XOR mọi phần tử *
- Tổng mọi phần tử trừ hai lần tổng các giá trị khác nhau
why: `a ⊕ a = 0` và `a ⊕ 0 = a`, thứ tự tuỳ ý: các cặp triệt tiêu, còn lại số lẻ loi; O(n) time, O(1) space.
q: Invariant của vòng XOR sau prefix `nums[0..k)` là gì?
- `x` là phần tử lớn nhất đã gặp
- `x` là XOR của các giá trị xuất hiện lẻ lần trong prefix *
- `x` là tổng của prefix
- `x` là số phần tử khác nhau
why: Mỗi `x ^= v` bật hoặc tắt sự có mặt của `v` theo chẵn lẻ số lần nó đã xuất hiện.
q: `x & (x − 1)` làm gì với `x = 12` (`1100`)?
- Trả 4: giữ bit 1 thấp nhất
- Trả 8: xoá bit 1 thấp nhất *
- Trả 11
- Trả 0
why: `12 − 1 = 1011`; AND với `1100` được `1000 = 8`. Giữ bit 1 thấp nhất là `x & −x = 4`.
q: Vì sao Reverse Bits phải dùng `n >>>= 1` thay vì `n >>= 1`?
- `>>>` nhanh hơn
- Với `n` âm, `>>` chép sign bit vào bên trái nên đưa bit 1 giả vào kết quả *
- `>>` không dùng được với `int`
- Để đảo bit được
why: `>>>` luôn chèn 0, nên mỗi vòng đọc đúng bit tiếp theo của `n` dù `n` âm.
q: Number of 1 Bits bằng `x & (x − 1)` chạy bao nhiêu vòng?
- Luôn 32 vòng
- Bằng số bit 1 của `x` *
- `log₂ x` vòng
- Bằng số bit 0 của `x`
why: Mỗi vòng xoá đúng một bit 1; hết bit 1 thì `x = 0` và vòng dừng.
q: Mọi số xuất hiện **ba** lần trừ một số. XOR mọi phần tử có cho đáp án không?
- Có, như khi xuất hiện hai lần
- Không: `[2, 2, 3, 2]` cho 1; phải đếm bit từng cột modulo 3 *
- Có, nếu sort trước
- Không, phải dùng hash map
why: XOR chỉ giữ chẵn lẻ; ba lần là lẻ, nên số đó không triệt tiêu.
```

# Thực hành {#practice}

## Bài mẫu: Single Number {#worked-example}

**Đề.** Cho array `nums` khác rỗng (tới `3·10⁴` phần tử), mọi phần tử xuất hiện hai lần trừ một phần tử xuất hiện một lần. Tìm phần tử đó với linear time và chỉ constant extra space.

**Phân tích.** "Hai lần trừ một" và O(1) extra space: hash map bị loại, sort quá chậm. Chỉ cần chẵn lẻ của số lần xuất hiện: dạng **XOR triệt tiêu theo cặp**, đúng template.

**Dry run** với `nums = [9, 4, 6, 4, 9]`:

```text
bước  v   x trước        x sau
1     9   0000 ^ 1001  = 1001  (9)
2     4   1001 ^ 0100  = 1101  (13)
3     6   1101 ^ 0110  = 1011  (11)
4     4   1011 ^ 0100  = 1111  (15)
5     9   1111 ^ 1001  = 0110  (6)
kết quả: 6
```

Giá trị trung gian (9, 13, 11, 15) không có nghĩa riêng; chỉ trạng thái cuối mới là đáp án, đúng như invariant: sau bước 4, `x = 9 ⊕ 6 = 15` vì 9 và 6 đang xuất hiện lẻ lần.

**Code.**

```java
class Solution {
    public int singleNumber(int[] nums) {
        int x = 0;
        for (int v : nums) x ^= v;
        return x;
    }
}
```

**Độ phức tạp.** O(n) time, O(1) extra space.

**Edge case.**

- Một phần tử (`[1]`): trả chính nó, vì `0 ^ 1 = 1`.
- Số âm (`[-1, 5, -1]`): XOR làm việc trên đủ 32 bit kể cả sign bit, trả 5.
- Số 0 là đáp án (`[0, 7, 7]`): trả 0; không cần trường hợp riêng.
- Đề đổi thành "ba lần" (Single Number II): template này sai, xem phần Tính đúng đắn.

## Luyện template {#template-drill}

```parsons
title: Single Number with XOR, and the lowest-bit loop
---
int singleNumber(int[] nums) {
    int x = 0;                       // @key
    for (int v : nums) x ^= v;       // @key
    return x;
}
int hammingWeight(int n) {
    int count = 0;
    while (n != 0) {                 // @key
        n &= n - 1;                  // @key
        count++;
    }
    return count;
}
```

## Tài liệu tham khảo {#references}

- Knuth, _The Art of Computer Programming_, Volume 4A, mục 7.1.3 "Bitwise Tricks and Techniques": tính chất của XOR, các phép trên bit 1 thấp nhất, đếm bit.
- Warren, _Hacker's Delight_ (2nd ed.), chương 2 "Basics" (thao tác trên bit 1 phải nhất như `x & (x − 1)`, `x & −x`), chương 5 "Counting Bits", chương 7 "Rearranging Bits and Bytes" (đảo thứ tự bit).
- _The Java Language Specification_ (Java SE 17), mục 15.19 "Shift Operators": `<<`, `>>`, `>>>` và việc chỉ dùng 5 bit thấp của khoảng shift với `int`.
- [cp-algorithms: Bit manipulation](https://cp-algorithms.com/algebra/bit-manipulation.html)
- [Tech Interview Handbook: Binary](https://www.techinterviewhandbook.org/algorithms/binary/)
- [LeetCode tag: Bit Manipulation](https://leetcode.com/problem-list/bit-manipulation/)
