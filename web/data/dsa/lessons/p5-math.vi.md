# Lý thuyết {#theory}

## Bài toán {#problem}

Nhiều bài đếm có đáp án lớn hơn mọi kiểu số của Java (hàng nghìn chữ số), nên đề yêu cầu trả về **phần dư khi chia cho một prime `p`**, gần như luôn là `p = 10⁹ + 7`. Mục này trình bày ba công cụ để tính trong "thế giới modulo": **modular inverse** (thay cho phép chia), **C(n, r) mod p** bằng bảng giai thừa, và **matrix exponentiation** cho linear recurrence với `n` khổng lồ.

**Ký hiệu dùng suốt bài.**

- `p`: một prime; `MOD` trong code. `a mod p` là số dư trong `[0, p - 1]`.
- `a ≡ b (mod p)`: `p` chia hết `a - b`, tức `a` và `b` cùng số dư khi chia cho `p`.
- `b⁻¹`: **modular inverse** của `b`, là số `x` trong `[1, p - 1]` với `b · x ≡ 1 (mod p)`.
- `n! = 1 · 2 · ... · n`, `0! = 1`; `C(n, r) = n! / (r! · (n - r)!)` là số cách chọn `r` phần tử trong `n` phần tử.
- `fact[i] = i! mod p`, `invFact[i] = (i!)⁻¹ mod p`.

**Bài đại diện.** Input: prime `p`, số `N < p` và `q` truy vấn `(n, r)` với `0 ≤ r ≤ n ≤ N`. Output: `C(n, r) mod p` cho từng truy vấn. Constraints điển hình: `N` tới 10⁶, `q` tới 10⁵.

Ví dụ: `p = 13`, truy vấn `(6, 3)`. `C(6, 3) = 720 / (6 · 6) = 20`, nên đáp án là `20 mod 13 = 7`. Phần dưới dùng `p = 13` cho dễ tính tay; mọi lập luận giữ nguyên với `p = 10⁹ + 7`.

## Ý tưởng {#idea}

**Brute force.** Có hai cách hiển nhiên, cả hai đều quá chậm:

- Tính `C(n, r)` chính xác bằng `BigInteger` rồi lấy dư: `10⁶!` có khoảng 5,5 triệu chữ số, mỗi phép nhân trên số lớn như vậy tốn hàng triệu phép tính.
- Pascal's triangle `C[i][j] = (C[i-1][j-1] + C[i-1][j]) mod p`: chỉ dùng phép cộng nên lấy dư thoải mái, nhưng bảng có `N²/2` ô: với `N = 10⁶` là 5·10¹¹ ô, cả time lẫn memory đều không chịu nổi.

**Phần bị thừa.** Công thức `n! / (r! · (n - r)!)` chỉ cần ba giai thừa, và mọi giai thừa tới `N` dựng được trong một lượt O(N). Chỗ vướng duy nhất là **phép chia**: phép cộng, trừ, nhân giữ đúng khi lấy dư từng bước, phép chia thì không.

```text
C(6, 3) = 720 / 36 = 20            đáp án đúng: 20 mod 13 = 7
lấy dư trước rồi chia: 720 mod 13 = 5,  36 mod 13 = 10
                       5 / 10 không phải số nguyên: chia sau khi lấy dư là sai
```

**Quan sát then chốt.** Trong modulo một prime `p`, mọi số `b` không chia hết cho `p` đều có inverse, và **chia cho `b` tương đương nhân với `b⁻¹`**. Theo Fermat's little theorem (chứng minh ở phần Tính đúng đắn), `b⁻¹ = b^(p-2) mod p`, tính được bằng **fast power** trong O(log p). Ví dụ inverse của 10 modulo 13 là `10^11 mod 13`. Fast power xét từng bit của số mũ, từ bit thấp: bit bằng 1 thì nhân `res` với `a`; sau mỗi bước bình phương `a`:

```text
bước  e (binary)  bit cuối  res                  a sau bước
1     1011        1         1 · 10 mod 13 = 10   10² mod 13 = 9
2     101         1         10 · 9 mod 13 = 12   9² mod 13 = 3
3     10          0         12 (giữ nguyên)      3² mod 13 = 9
4     1           1         12 · 9 mod 13 = 4    e = 0: dừng
```

Vậy `10⁻¹ ≡ 4`: kiểm tra `10 · 4 = 40 = 3 · 13 + 1`. Thay phép chia `5 / 10` bằng `5 · 4 = 20 ≡ 7`, đúng bằng đáp án.

Quan sát thứ hai: không cần một lần fast power cho mỗi `invFact[i]`. Vì `1/(i-1)! = i / i!`, ta có `invFact[i - 1] = invFact[i] · i`: chỉ `invFact[N]` cần fast power, các ô còn lại đi lùi, mỗi ô một phép nhân. Với `p = 13`, `N = 6`:

```text
i:          0   1   2   3   4   5   6
fact[i]:    1   1   2   6   11  3   5
invFact[i]: 1   1   7   11  6   9   8
```

`C(6, 3) ≡ fact[6] · invFact[3] · invFact[3] = 5 · 11 · 11 = 605 ≡ 7 (mod 13)`.

## Thuật toán {#algorithm}

1. Dựng `fact[0..N]`: `fact[0] = 1`, `fact[i] = fact[i - 1] · i mod p`.
2. Tính `invFact[N] = fact[N]^(p - 2) mod p` bằng fast power.
3. Đi lùi `i = N..1`: `invFact[i - 1] = invFact[i] · i mod p`.
4. Mỗi truy vấn: `r < 0` hoặc `r > n` thì trả 0; ngược lại trả `fact[n] · invFact[r] · invFact[n - r] mod p`, lấy dư sau **mỗi** phép nhân.

```java
static final long MOD = 1_000_000_007L;          // a prime

long power(long a, long e) {                     // a^e mod MOD in O(log e)
    long res = 1;
    a %= MOD;
    while (e > 0) {                              // invariant: res * a^e = A^E (mod MOD)
        if ((e & 1) == 1) res = res * a % MOD;   // lowest bit set: take this power
        a = a * a % MOD;                         // a^(2^k) -> a^(2^(k+1))
        e >>= 1;
    }
    return res;
}

long inverse(long a) { return power(a, MOD - 2); }   // Fermat: MOD prime, a % MOD != 0

long[] fact, invFact;
void initFactorials(int n) {                     // once, O(n + log MOD); needs n < MOD
    fact = new long[n + 1];
    invFact = new long[n + 1];
    fact[0] = 1;
    for (int i = 1; i <= n; i++) fact[i] = fact[i - 1] * i % MOD;
    invFact[n] = inverse(fact[n]);               // the only power call
    for (int i = n; i > 0; i--) invFact[i - 1] = invFact[i] * i % MOD;
}

long nCr(int n, int r) {                         // O(1) per query
    if (r < 0 || r > n) return 0;
    return fact[n] * invFact[r] % MOD * invFact[n - r] % MOD;
}
```

Mọi giá trị đã lấy dư đều nhỏ hơn `MOD < 2³⁰`, nên tích của **hai** giá trị nhỏ hơn `2⁶⁰` và vừa `long`. Tích của ba giá trị thì không, vì vậy `nCr` lấy dư giữa hai phép nhân.

## Tính đúng đắn {#correctness}

**Bổ đề 1 (lấy dư từng bước).** Nếu `a ≡ a'` và `b ≡ b' (mod p)` thì `a + b ≡ a' + b'`, `a - b ≡ a' - b'` và `a · b ≡ a' · b'`. Chứng minh phép nhân: `ab - a'b' = a(b - b') + b'(a - a')`, cả hai số hạng chia hết cho `p`. Phép chia không có tính chất này (ví dụ `720 / 36` ở trên).

**Bổ đề 2 (Fermat's little theorem).** `p` prime và `p ∤ b` thì `b^(p-1) ≡ 1 (mod p)`. Chứng minh: xét các số `b · 1, b · 2, ..., b · (p - 1)` modulo `p`. Chúng khác 0 và đôi một khác nhau, vì `bx ≡ by` nghĩa là `p | b(x - y)`, mà `p` prime không chia hết `b` nên `p | x - y`, tức `x = y`. Vậy chúng là một hoán vị của `1, ..., p - 1` (với `b = 10`, `p = 13`: dãy `10, 7, 4, 1, 11, 8, 5, 2, 12, 9, 6, 3`). Nhân tất cả lại: `b^(p-1) · (p-1)! ≡ (p-1)!`; `(p-1)!` không chia hết cho `p` nên giản ước được, còn `b^(p-1) ≡ 1`. Hệ quả: `b · b^(p-2) ≡ 1`, tức `b⁻¹ = b^(p-2)`.

**Khi modulus `m` không phải prime.** Inverse của `b` tồn tại khi và chỉ khi `gcd(b, m) = 1`. Extended Euclid tìm `x`, `y` với `bx + my = 1`; lấy modulo `m` được `bx ≡ 1`, nên `x mod m` là inverse. Fermat thì không dùng được: với `m = 1337 = 7 · 191`, `b^(m-2)` không phải inverse nói chung.

**Invariant của fast power.** Gọi `A`, `E` là giá trị ban đầu. Ở đầu mỗi vòng `while`: `res · a^e ≡ A^E (mod p)`.

- Khởi tạo: `res = 1`, `a = A`, `e = E`.
- Duy trì: `e` lẻ thì `res · a^e = (res · a) · (a²)^((e-1)/2)`; `e` chẵn thì `res · a^e = res · (a²)^(e/2)`. Code gán đúng `res ← res · a` (khi lẻ), `a ← a²`, `e ← ⌊e/2⌋`.
- Kết thúc: `e = 0` nên `res ≡ A^E`. Mỗi vòng bỏ một bit của `e`, nên có đúng `⌊log₂ E⌋ + 1` vòng.

**Bảng giai thừa.** `fact[i] ≡ i!` theo quy nạp và Bổ đề 1. `i! = 1 · 2 · ... · i` với mọi thừa số nhỏ hơn `p`, nên `p ∤ i!` khi `i < p` và `invFact[N]` tồn tại. Đi lùi: `(i-1)! · i = i!`, nhân hai vế với `(i!)⁻¹ · ((i-1)!)⁻¹` được `((i-1)!)⁻¹ ≡ i · (i!)⁻¹`. Cuối cùng `C(n, r) · r! · (n-r)! = n!` là một đẳng thức số nguyên; lấy modulo rồi nhân hai vế với `invFact[r] · invFact[n - r]` được `C(n, r) ≡ fact[n] · invFact[r] · invFact[n - r]`.

**Điều kiện `N < p`.** Với `n ≥ p`, `n!` chứa thừa số `p` nên `fact[n] ≡ 0` và công thức sai: `C(14, 1) = 14 ≡ 1 (mod 13)` nhưng `fact[14] ≡ 0`. Khi đó dùng Lucas' theorem (xem bài Binomial coefficients trên cp-algorithms). Với `p = 10⁹ + 7`, mọi `n ≤ 10⁷` đều an toàn.

## Độ phức tạp {#complexity}

**Time.** `initFactorials(N)`: hai vòng `N` bước, mỗi bước O(1), cộng một lần fast power O(log p): **O(N + log p)**. Mỗi truy vấn: ba phép nhân, **O(1)**. Fast power: một vòng mỗi bit của `e`, **O(log e)**.

**Space.** Hai array `N + 1` phần tử: **O(N)**.

| Cách tính `q` truy vấn `C(n, r) mod p`, `n ≤ N` | Time                           | Space |
| ----------------------------------------------- | ------------------------------ | ----- |
| `BigInteger`, tính chính xác rồi lấy dư         | rất lớn (số hàng triệu chữ số) | lớn   |
| Pascal's triangle                               | O(N²) dựng, O(1) mỗi truy vấn  | O(N²) |
| Công thức nhân dần, một inverse mỗi thừa số     | O(q · N · log p)               | O(1)  |
| Bảng `fact` / `invFact`                         | O(N + log p + q)               | O(N)  |

Matrix exponentiation (phần Các dạng) cho recurrence bậc `k`: mỗi phép nhân matrix `k × k` tốn `k³`, có `O(log n)` phép nhân: **O(k³ log n)** time, **O(k²)** space.

## Các dạng {#variants}

Ba dạng dưới đây cùng làm việc trong modulo `p`, khác nhau ở **đại lượng cần lũy thừa hay chia**: một giai thừa, một matrix, hay một số mũ khổng lồ.

### Đếm bằng C(n, r) mod p {#ncr-mod}

**Dấu hiệu.** Đếm số cách **chọn vị trí** hay chia nhóm, đáp án "modulo 10⁹ + 7"; công thức đóng có giai thừa ở mẫu số. Ví dụ: đi đúng `k` bước ±1 trên trục số, sắp lại các chữ cái của một từ.

**Khác template.** Không khác: dựng bảng một lần rồi gọi `nCr`. Nhiều nhóm phần tử giống nhau thì dùng **multinomial**: số cách sắp một từ dài `L` có các chữ cái lặp `c₁, c₂, ...` lần là `L! / (c₁! · c₂! · ...)`:

```java
long res = fact[w.length()];
for (int c : count) res = res * invFact[c] % MOD;    // divide by c! for each letter
```

**Ví dụ.** Câu `"aab cd"`: từ `aab` có `3! / 2! = 3` cách, từ `cd` có `2! = 2` cách, tổng `3 · 2 = 6`. Unique Paths và Count Sorted Vowel Strings cũng là C(n, r) (`C(m + n - 2, m - 1)` và `C(n + 4, 4)`), nhưng đề đảm bảo đáp án vừa `int` và **không** lấy modulo; khi đó tính chính xác bằng công thức nhân dần `res = res * (N - r + i) / i` trên `long` (mỗi bước chia hết vì `res` là một C(·, i)). Grid 17 × 18 cho `1166803110`, lớn hơn `10⁹ + 7`: lấy modulo ở đây là sai.

### Matrix exponentiation cho linear recurrence {#matrix-power}

**Dấu hiệu.** Một dãy định nghĩa bằng recurrence tuyến tính bậc nhỏ (`f(n) = f(n-1) + f(n-2)`, `f(n) = f(n-1) + ... + f(n-6)`), hay một phép biến đổi lặp lại `t` lần trên một vector đếm, với `n` hoặc `t` tới 10⁹–10¹⁸: DP O(n) không chạy kịp.

**Khác template.** Viết một bước recurrence thành `v(n) = M · v(n - 1)` với `M` cỡ `k × k`; khi đó `v(n) = Mⁿ · v(0)`. Tính `Mⁿ` bằng đúng vòng fast power, chỉ thay phép nhân số bằng phép nhân matrix và `res = 1` bằng matrix đơn vị `I`:

```java
long[][] multiply(long[][] a, long[][] b) {      // k x k, every entry mod MOD
    int k = a.length;
    long[][] c = new long[k][k];
    for (int i = 0; i < k; i++)
        for (int t = 0; t < k; t++)
            for (int j = 0; j < k; j++) c[i][j] = (c[i][j] + a[i][t] * b[t][j]) % MOD;
    return c;
}
// matPow: res = identity; while (e > 0) { if odd: res = multiply(res, m); m = multiply(m, m); e >>= 1; }
```

**Ví dụ.** Fibonacci: `M = [[1, 1], [1, 0]]` thì `Mⁿ = [[F(n+1), F(n)], [F(n), F(n-1)]]`. Tính `M¹⁰`, `10 = 1010` (binary):

```text
bit  giá trị  res sau bước                  m trước khi bình phương
0    0        I                             M  = [[1, 1], [1, 0]]
1    1        M²  = [[2, 1], [1, 1]]        M² = [[2, 1], [1, 1]]
2    0        M²  (giữ nguyên)              M⁴ = [[5, 3], [3, 2]]
3    1        M¹⁰ = [[89, 55], [55, 34]]    M⁸ = [[34, 21], [21, 13]]
→ F(10) = res[0][1] = 55
```

Dãy bắt đầu bằng `f(0) = A`, `f(1) = B` cho `f(n) = A · F(n - 1) + B · F(n)` (với `A = 2`, `B = 3`, `n = 4`: `2 · 2 + 3 · 3 = 13`). Tung xúc xắc tới tổng `n`: `f(n) = f(n-1) + ... + f(n-6)`, `f(0) = 1`, dùng companion matrix 6 × 6 (hàng đầu toàn 1, đường chéo phụ bằng 1); `f(7) = 63`, `f(10) = 492`.

### Số mũ khổng lồ và modulus không prime {#huge-exponent}

**Dấu hiệu.** Số mũ cho dưới dạng `b^c`, một array chữ số, hay `n` tới 10¹⁵ trở lên; hoặc modulus không phải prime (1337). Fast power cơ bản đã có ở giai đoạn 1 (mục Toán, dạng Modulo và fast power); ở đây chỉ thêm hai quy tắc rút gọn số mũ.

**Khác template.**

- Modulus prime `p` và `p ∤ a`: theo Fermat, `a^e ≡ a^(e mod (p - 1))`. Vậy `a^(b^c) mod p = power(a, pow(b, c, p - 1))`: số mũ rút gọn theo `p - 1`, **không** theo `p`.
- Modulus không prime: Fermat không dùng được; số mũ cho theo chữ số thì đi từ chữ số đầu: `a^(10x + d) = (a^x)^10 · a^d`.

```java
long res = 1;                                    // Super Pow: b = digits, M = 1337
for (int d : b) res = pow(res, 10, M) * pow(a, d, M) % M;
```

**Ví dụ.** `2^(10¹⁰) mod (10⁹ + 7)`: rút gọn số mũ theo `p - 1` cho `291251492`, đúng bằng giá trị tính trực tiếp; rút gọn nhầm theo `p` cho `633381355`. Count Good Numbers với `n` chữ số: `5^⌈n/2⌉ · 4^⌊n/2⌋`, `n = 4` cho 400. Tổng `n` số hạng `i² - (i-1)²` bằng `n²`: với `n = 10¹⁶` phải lấy `n mod p` trước khi bình phương, nếu không `n * n` overflow `long`.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                    | Kết luận                                         |
| -------------------------------------------------------------------- | ------------------------------------------------ |
| "modulo 10⁹ + 7", đếm cách chọn vị trí, công thức có giai thừa ở mẫu | Bảng `fact` / `invFact`, `nCr`                   |
| Nhiều chữ cái / phần tử lặp, đếm số cách sắp xếp khác nhau           | Multinomial: `L!` nhân các `invFact[c]`          |
| Đáp án đảm bảo vừa `int`, không có modulo                            | Công thức nhân dần, chính xác, không mod         |
| Recurrence tuyến tính bậc nhỏ, `n` tới 10⁹–10¹⁸                      | Matrix exponentiation                            |
| Cùng recurrence nhưng `n ≤ 10⁶`                                      | DP O(n) là đủ                                    |
| Số mũ dạng `b^c` với modulus prime                                   | Rút gọn số mũ theo `p - 1`                       |
| Modulus như 1337, `10⁹` (không prime)                                | Không dùng Fermat: Extended Euclid / theo chữ số |

**Bảng giai thừa, Pascal hay công thức nhân dần?**

| Câu hỏi            | Bảng `fact` / `invFact`                              | Pascal's triangle                      | Nhân dần, chính xác            |
| ------------------ | ---------------------------------------------------- | -------------------------------------- | ------------------------------ |
| Cần gì ở modulus   | Prime `p > N`                                        | Bất kỳ (chỉ có phép cộng)              | Không có modulus               |
| Chi phí            | O(N) dựng, O(1) mỗi lần                              | O(N²) dựng, O(1) mỗi lần               | O(r) mỗi lần                   |
| Dùng khi           | `N` tới 10⁷, nhiều truy vấn                          | `N` tới vài nghìn, modulus không prime | Đáp án nhỏ (Unique Paths)      |
| Vì sao cái kia sai | Modulus không prime thì inverse có thể không tồn tại | `N = 10⁶` cần 5·10¹¹ ô                 | Đáp án lớn thì overflow `long` |

## Lỗi thường gặp {#pitfalls}

- **Overflow trước khi lấy dư.** Triệu chứng: kết quả âm hay sai với số cỡ 10⁵ trở lên. Nguyên nhân: `100000 * 100000` trên `int` cho `1410065408`; ba thừa số `long` gần `p` nhân liền nhau cũng tràn (`(p-1)³` ra số âm). Sửa: ép `long` trước khi nhân, `(long) a * b % MOD`, và lấy dư sau **mỗi** phép nhân (Count Good Numbers).
- **Bình phương số chưa lấy dư.** Triệu chứng: Summing the N series với `n = 10¹⁶` ra `-640234851`. Nguyên nhân: `n * n` vượt `long`. Sửa: `(n % MOD) * (n % MOD) % MOD` cho `965700007`.
- **Chia sau khi đã lấy dư.** Triệu chứng: kết quả sai hoặc không phải số nguyên. Nguyên nhân: `fact[n] / fact[r]` trên số đã lấy dư. Sửa: nhân với `invFact[r]`.
- **Dùng Fermat với modulus không prime.** Triệu chứng: Super Pow (modulus `1337 = 7 · 191`) ra sai. Nguyên nhân: Bổ đề 2 cần `p` prime. Sửa: xử lý số mũ theo chữ số, hoặc Extended Euclid khi cần inverse (Super Pow).
- **Rút gọn số mũ theo `p` thay vì `p - 1`.** Triệu chứng: `a^(b^c)` sai dù fast power đúng (Exponentiation II). Sửa: `pow(b, c, p - 1)`.
- **`%` của Java giữ dấu.** Triệu chứng: `(3 - 5) % 13` ra `-2`, kết quả âm. Sửa: `(a - b + MOD) % MOD`.
- **Lấy modulo khi đề không yêu cầu.** Triệu chứng: Unique Paths 17 × 18 ra `166803103` thay vì `1166803110`. Sửa: đề không có modulo thì tính chính xác bằng công thức nhân dần (Unique Paths).
- **Bảng giai thừa quá nhỏ, hoặc `n ≥ p`.** Triệu chứng: ArrayIndexOutOfBounds, hoặc `fact[n] = 0`. Sửa: `initFactorials` với `n` lớn nhất có thể xuất hiện (Count Anagrams: độ dài một từ, tới 10⁵); `n ≥ p` thì dùng Lucas' theorem.

## Tự kiểm tra {#self-check}

```quiz
q: Đề có 10⁵ truy vấn `C(n, r) mod (10⁹ + 7)` với `n ≤ 10⁶`. Chọn cách nào?
- Pascal's triangle đến hàng 10⁶
- `BigInteger` cho mỗi truy vấn
- Bảng `fact` / `invFact` dựng một lần, mỗi truy vấn ba phép nhân *
- Fast power cho từng giai thừa ở mỗi truy vấn
why: Dựng bảng O(N + log p) một lần, mỗi truy vấn O(1). Pascal cần khoảng 5·10¹¹ ô; `BigInteger` làm việc với số hàng triệu chữ số.
q: Vì sao không được lấy dư tử số và mẫu số rồi mới chia?
- Vì phép chia trên `long` chậm
- Vì phép chia không giữ đúng khi lấy dư: `720 mod 13 = 5`, `36 mod 13 = 10`, mà `5 / 10` không ra `20 mod 13` *
- Vì mẫu số có thể bằng 0
- Vì Java làm tròn xuống
why: Bổ đề 1 chỉ đúng cho cộng, trừ, nhân. Chia cho `b` phải thay bằng nhân với `b⁻¹`.
q: `b⁻¹ = b^(p-2) mod p` cần điều kiện gì?
- `p` lẻ
- `p` là prime và `p` không chia hết `b` *
- `b < p / 2`
- `p > 10⁹`
why: Đó là điều kiện của Fermat's little theorem. Với modulus 1337 hay `b` là bội của `p` thì công thức sai.
q: Invariant nào giữ suốt vòng `while` của fast power (giá trị ban đầu `A`, `E`)?
- `res = A^e`
- `res · a^e ≡ A^E (mod p)` *
- `a = A^e`
- `res · e = A · E`
why: Bước lẻ chuyển một thừa số `a` sang `res`, bước nào cũng thay `a^e` bằng `(a²)^(e/2)`; khi `e = 0` thì `res ≡ A^E`.
q: Tính `f(n) = f(n-1) + f(n-2) + f(n-3)` modulo `p` với `n = 10¹⁸`. Time là bao nhiêu?
- O(n)
- O(3³ · log n), matrix exponentiation 3 × 3 *
- O(n log n)
- O(1) bằng công thức đóng
why: Mỗi phép nhân matrix 3 × 3 tốn 27 phép nhân, fast power cần khoảng 2 · 60 phép nhân matrix.
q: Tính `a^(b^c) mod (10⁹ + 7)` với `a` không chia hết cho `p`. Rút gọn số mũ `b^c` theo modulo nào?
- `10⁹ + 7`
- `10⁹ + 6` *
- Không rút gọn được
- `2`
why: Fermat cho `a^(p-1) ≡ 1`, nên số mũ chỉ quan trọng theo modulo `p - 1 = 10⁹ + 6`.
```

# Thực hành {#practice}

## Bài mẫu: Number of Ways to Reach a Position After Exactly k Steps {#worked-example}

**Đề.** Đứng ở `startPos` trên một trục số vô hạn; mỗi bước đi sang trái hoặc phải đúng 1 đơn vị. Đếm số cách đi **đúng** `k` bước để dừng ở `endPos`, trả kết quả modulo `10⁹ + 7`. Hai cách khác nhau khi thứ tự các bước khác nhau. `1 ≤ startPos, endPos, k ≤ 1000`.

**Phân tích.** Gọi `d = |endPos - startPos|`, `right` là số bước đi về phía `endPos`, `left` số bước đi ngược lại. Ta có `right + left = k` và `right - left = d`, nên `right = (k + d) / 2`. Có lời giải khi và chỉ khi `k ≥ d` và `k - d` chẵn. Một cách đi chính là một cách chọn **vị trí** của `right` bước trong `k` bước: đáp án `C(k, right)`. Dạng **C(n, r) mod p**, đúng template. (Với `k ≤ 1000`, Pascal O(k²) cũng chạy kịp; template O(k) là cách tổng quát.)

**Dry run** với `startPos = 2`, `endPos = 5`, `k = 7`:

```text
d = |5 - 2| = 3;  k ≥ d và k - d = 4 chẵn       → có lời giải
right = (7 + 3) / 2 = 5,  left = 2               → đáp án C(7, 5)

fact[7] = 5040,  invFact[5] = 808333339,  invFact[2] = 500000004
kiểm tra: 120 · 808333339 ≡ 1,  2 · 500000004 ≡ 1 (mod 10⁹ + 7)

fact[7] · invFact[5] mod p = 42        (= 7!/5! = 7 · 6)
42 · invFact[2] mod p      = 21        (= 42 / 2!)
```

Đáp án 21, khớp với việc liệt kê cả `2⁷ = 128` dãy bước.

**Code.**

```java
class Solution {
    static final long MOD = 1_000_000_007L;

    public int numberOfWays(int startPos, int endPos, int k) {
        int d = Math.abs(endPos - startPos);
        if (d > k || (k - d) % 2 != 0) return 0;      // unreachable
        long[] fact = new long[k + 1], invFact = new long[k + 1];
        fact[0] = 1;
        for (int i = 1; i <= k; i++) fact[i] = fact[i - 1] * i % MOD;
        invFact[k] = power(fact[k], MOD - 2);
        for (int i = k; i > 0; i--) invFact[i - 1] = invFact[i] * i % MOD;
        int right = (k + d) / 2;
        return (int) (fact[k] * invFact[right] % MOD * invFact[k - right] % MOD);
    }

    private long power(long a, long e) {
        long res = 1;
        a %= MOD;
        while (e > 0) {
            if ((e & 1) == 1) res = res * a % MOD;
            a = a * a % MOD;
            e >>= 1;
        }
        return res;
    }
}
```

**Độ phức tạp.** O(k + log p) time, O(k) extra space.

**Edge case.**

- `k < d`, ví dụ `(2, 5, 2)`: không đủ bước, trả 0.
- `k - d` lẻ, ví dụ `(2, 5, 10)`: mỗi bước đổi tính chẵn lẻ của vị trí, không thể tới; trả 0.
- `startPos = endPos`, `k = 4`: `C(4, 2) = 6` (các cách đi hai bước phải, hai bước trái).
- `k = 1000`, `d = 0`: `C(1000, 500) mod p = 159835829`, khớp với Pascal's triangle.

## Luyện template {#template-drill}

```parsons
title: Factorial tables and nCr mod p
---
void initFactorials(int n) {
    fact = new long[n + 1];
    invFact = new long[n + 1];
    fact[0] = 1;
    for (int i = 1; i <= n; i++) fact[i] = fact[i - 1] * i % MOD;
    invFact[n] = power(fact[n], MOD - 2);                          // @key
    for (int i = n; i > 0; i--) invFact[i - 1] = invFact[i] * i % MOD;   // @key
}
long nCr(int n, int r) {
    if (r < 0 || r > n) return 0;
    return fact[n] * invFact[r] % MOD * invFact[n - r] % MOD;     // @key
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 31 "Number-Theoretic Algorithms": mục 31.2 "Greatest common divisor" (Euclid và extended Euclid), 31.3 "Modular arithmetic", 31.4 "Solving modular linear equations" (modular inverse), 31.6 "Powers of an element" (Fermat's theorem, Euler's theorem, lũy thừa bằng repeated squaring).
- [cp-algorithms: Binary Exponentiation](https://cp-algorithms.com/algebra/binary-exp.html): fast power và cách áp dụng cho matrix.
- [cp-algorithms: Modular inverse](https://cp-algorithms.com/algebra/module-inverse.html)
- [cp-algorithms: Extended Euclidean Algorithm](https://cp-algorithms.com/algebra/extended-euclid-algorithm.html)
- [cp-algorithms: Binomial coefficients](https://cp-algorithms.com/combinatorics/binomial-coefficients.html): bảng giai thừa, Lucas' theorem khi `n ≥ p`.
- [cp-algorithms: Fibonacci Numbers](https://cp-algorithms.com/algebra/fibonacci-numbers.html): dạng matrix của Fibonacci.
- [LeetCode tag: Combinatorics](https://leetcode.com/problem-list/combinatorics/)
