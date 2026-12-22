# Lý thuyết {#theory}

## Bài toán {#problem}

Mục này gom bốn công cụ số học nhỏ, mỗi công cụ giải một bài toán con hay xuất hiện bên trong các bài lớn hơn. Ký hiệu dùng suốt bài: `a`, `b`, `n` là số nguyên không âm; `d | a` đọc là "`d` chia hết `a`" (có số nguyên `q` để `a = q·d`); `a mod m` là số dư của `a` khi chia cho `m`, luôn nằm trong `[0, m)`; `a ≡ b (mod m)` nghĩa là `m | (a − b)`.

1. **GCD** (greatest common divisor): cho `a, b` không cùng bằng 0, tính `gcd(a, b)`, số lớn nhất chia hết cả `a` và `b`. Kèm theo là **LCM** (least common multiple): `lcm(a, b) = a·b / gcd(a, b)`.
2. **Prime**: số `n ≥ 2` là prime nếu ước dương duy nhất của nó là 1 và `n`. Hai câu hỏi: kiểm tra một số `n` có là prime không; liệt kê mọi prime `≤ n`.
3. **Modular arithmetic**: tính một biểu thức gồm cộng, trừ, nhân, rồi lấy `mod m` (thường `m = 10⁹ + 7`), trong khi giá trị thật vượt xa `long`.
4. **Fast power**: tính `aⁿ mod m` với `n` tới 10¹⁸.

**Ví dụ:** `gcd(1071, 462) = 21`, vì `1071 = 3²·7·17` và `462 = 2·3·7·11`, phần chung là `3·7 = 21`. Phân tích ra thừa số như vậy rất chậm với số lớn; phần dưới tính nó bằng 3 phép chia lấy dư.

## Ý tưởng {#idea}

**Brute force** cho từng bài toán con:

- GCD: thử `d = min(a, b)`, giảm dần tới số đầu tiên chia hết cả hai: O(min(a, b)). Với `gcd(1071, 462)` phải thử 442 số; với hai số cỡ 10⁹ là tới 10⁹ lần thử.
- Prime: thử chia `n` cho mọi `d` từ 2 tới `n − 1`: O(n) mỗi số, liệt kê tới `n` là O(n²).
- Fast power: nhân `a` với chính nó `n − 1` lần: O(n) phép nhân, và giá trị phình to rất nhanh.

**Quan sát then chốt**, mỗi bài một ý:

- `gcd(a, b) = gcd(b, a mod b)`: thay cặp số bằng một cặp **nhỏ hơn hẳn** mà đáp án không đổi.
- Một hợp số `n = p·q` luôn có một thừa số `≤ √n`, nên chỉ cần thử chia tới `√n`. Liệt kê nhiều prime thì làm ngược lại: từ mỗi prime, **gạch** các bội của nó (Sieve of Eratosthenes).
- Cộng, trừ, nhân **giữ nguyên** khi lấy `mod m` giữa chừng, nên có thể lấy `mod` sau mỗi bước, giá trị không bao giờ vượt `m²`.
- `aⁿ = (a^⌊n/2⌋)² · a^(n mod 2)`: mỗi bước số mũ giảm một nửa, nên chỉ cần khoảng `log₂ n` bước.

Euclid trên cặp `(1071, 462)`:

```text
bước  a      b      a mod b
1     1071   462    147       1071 = 2·462 + 147
2     462    147    21        462  = 3·147 + 21
3     147    21     0         147  = 7·21  + 0
4     21     0                b = 0: gcd = 21
```

3 phép chia lấy dư thay vì 442 lần thử.

## Thuật toán {#algorithm}

**GCD (Euclid):**

1. Nếu `b = 0`, trả về `a`.
2. Gán `(a, b) ← (b, a mod b)`, quay lại bước 1.

**Kiểm tra prime (trial division):** với `d = 2, 3, …` khi `d·d ≤ n`, nếu `d | n` thì `n` không là prime. Không `d` nào chia hết (và `n ≥ 2`) thì `n` là prime.

**Sieve of Eratosthenes** (mọi prime `≤ n`):

1. Đánh dấu mọi số từ 2 tới `n` là "chưa gạch".
2. Với `i = 2, 3, …` khi `i·i ≤ n`: nếu `i` chưa bị gạch thì `i` là prime; gạch `i², i² + i, i² + 2i, …, ≤ n`.
3. Các số chưa bị gạch là các prime.

**Fast power** (exponentiation by squaring), đọc các bit của `n` từ phải sang trái:

1. `result ← 1`, `base ← a mod m`.
2. Khi `n > 0`: nếu bit cuối của `n` là 1 thì `result ← result·base mod m`; rồi `base ← base² mod m`, `n ← ⌊n/2⌋`.
3. Trả về `result`.

```java
// gcd(a, b) for a, b >= 0, not both 0
static long gcd(long a, long b) {
    while (b != 0) {
        long r = a % b;          // gcd(a, b) = gcd(b, a mod b)
        a = b;
        b = r;
    }
    return a;
}

// Divide first so the product does not overflow
static long lcm(long a, long b) {
    return a / gcd(a, b) * b;
}

// Trial division up to sqrt(n)
static boolean isPrime(long n) {
    if (n < 2) return false;
    for (long d = 2; d * d <= n; d++)
        if (n % d == 0) return false;
    return true;
}

// composite[i] == false and i >= 2  <=>  i is prime
static boolean[] sieve(int n) {
    boolean[] composite = new boolean[n + 1];
    for (int i = 2; (long) i * i <= n; i++)     // long: i * i may overflow int
        if (!composite[i])                      // i is prime
            for (int j = i * i; j <= n; j += i)
                composite[j] = true;            // cross out multiples from i^2
    return composite;
}

// a^n mod m for a >= 0, n >= 0, m >= 1
static long modPow(long a, long n, long m) {
    long result = 1 % m;
    a %= m;
    while (n > 0) {
        if ((n & 1) == 1) result = result * a % m;  // this bit of n is 1
        a = a * a % m;                              // a^(2^k) for the next bit
        n >>= 1;
    }
    return result;
}
```

Mọi phép nhân trong `modPow` làm trên `long` với hai thừa số `< m`: tích `< m²`. Với `m = 10⁹ + 7`, `(m − 1)² ≈ 1.0·10¹⁸`, vẫn nhỏ hơn `Long.MAX_VALUE ≈ 9.2·10¹⁸`.

## Tính đúng đắn {#correctness}

### Euclid

**Bổ đề.** Nếu `a = q·b + r` thì cặp `(a, b)` và cặp `(b, r)` có **cùng tập ước chung**, nên cùng GCD.

Chứng minh: nếu `d | a` và `d | b` thì `d | a − q·b = r`. Ngược lại, nếu `d | b` và `d | r` thì `d | q·b + r = a`. Với `1071 = 2·462 + 147`: số nào chia hết 1071 và 462 thì chia hết 147, và ngược lại.

- **Bất biến:** trước mỗi vòng lặp, `gcd(a, b) = gcd(a₀, b₀)` với `(a₀, b₀)` là input.
- **Khởi tạo:** đúng hiển nhiên khi `(a, b) = (a₀, b₀)`.
- **Duy trì:** mỗi vòng thay `(a, b)` bằng `(b, a mod b)`, GCD không đổi theo bổ đề.
- **Kết thúc:** `b` giảm ngặt (`a mod b < b`) và không âm, nên vòng lặp dừng. Lúc đó `b = 0` và `gcd(a, 0) = a`.

**Vì sao nhanh.** Với `a ≥ b > 0` thì `a mod b < a/2`: nếu `b ≤ a/2` thì `a mod b < b ≤ a/2`; nếu `b > a/2` thì `a mod b = a − b < a/2`. Vậy cứ hai bước, số lớn giảm ít nhất một nửa, nên số bước là O(log min(a, b)). Chặt hơn, định lý Lamé: trường hợp xấu nhất là hai số Fibonacci liên tiếp. Với mọi cặp `≤ 10⁹`, Euclid cần nhiều nhất 42 bước, đạt ở cặp `(701 408 733, 433 494 437)`.

### Trial division và sieve

- Nếu `n = p·q` với `1 < p ≤ q` thì `p² ≤ p·q = n`, tức `p ≤ √n`. Không có ước nào trong `[2, √n]` thì không có ước nào trong `[2, n − 1]`.
- **Sieve không gạch nhầm prime:** chỉ bội `j = i·k` với `k ≥ i ≥ 2` bị gạch, và những số đó là hợp số.
- **Sieve gạch đủ mọi hợp số:** hợp số `m ≤ n` có ước prime nhỏ nhất `p` thỏa `p² ≤ m ≤ n`, nên `m` bị gạch khi vòng ngoài tới `i = p`. Vì thế bắt đầu gạch từ `i²` là đủ: các bội `i·k` với `k < i` có ước prime `≤ k < i`, đã bị gạch từ trước.

### Modular arithmetic

Viết `a = q₁m + r₁`, `b = q₂m + r₂` với `r₁ = a mod m`, `r₂ = b mod m`. Khi đó:

- `a + b = (q₁ + q₂)m + (r₁ + r₂)`, nên `(a + b) mod m = (r₁ + r₂) mod m`.
- `a − b = (q₁ − q₂)m + (r₁ − r₂)`, nên `(a − b) mod m = (r₁ − r₂ + m) mod m`.
- `a·b = (q₁q₂m + q₁r₂ + q₂r₁)m + r₁r₂`, nên `(a·b) mod m = (r₁·r₂) mod m`.

**Phép chia không giữ:** `(6 / 2) mod 4 = 3`, nhưng `(6 mod 4) / (2 mod 4) = 2 / 2 = 1`. Chia trong modulo cần modular inverse, có ở phần Toán giai đoạn 5.

Ví dụ `10! mod 11`, lấy `mod 11` ngay sau mỗi phép nhân:

```text
i    i!          (số trước · i) mod 11
1    1           1·1 = 1
2    2           1·2 = 2
3    6           2·3 = 6
4    24          6·4 = 24 → 2
5    120         2·5 = 10
6    720         10·6 = 60 → 5
7    5040        5·7 = 35 → 2
8    40320       2·8 = 16 → 5
9    362880      5·9 = 45 → 1
10   3628800     1·10 = 10
```

Cột giữa phình tới 3 628 800, cột phải không vượt `10·10 = 100`, và kết quả 10 đúng bằng `3628800 mod 11`.

### Fast power

**Bất biến:** trước mỗi vòng lặp, `result · baseⁿ ≡ a₀^(n₀) (mod m)`, với `a₀`, `n₀` là input.

- **Khởi tạo:** `result = 1`, `base = a₀`, `n = n₀`.
- **Duy trì:** nếu `n` chẵn, `baseⁿ = (base²)^(n/2)`. Nếu `n` lẻ, `baseⁿ = base · (base²)^⌊n/2⌋`, và phần `base` dư ra được nhân vào `result`. Cả hai trường hợp giữ đẳng thức.
- **Kết thúc:** `n = 0`, nên `result = a₀^(n₀) mod m`.

Dry run `3¹³` (13 = 1101 ở hệ nhị phân):

```text
n    bit   result          base
13   1     1 → 3           3 → 9
6    0     3               9 → 81
3    1     3 → 243         81 → 6561
1    1     243 → 1594323   6561 → 43046721 (không dùng)
0                          dừng: 3¹³ = 1 594 323
```

7 phép nhân thay vì 12. Số phép nhân là (số bit của `n`) + (số bit 1 của `n`): với `n = 10⁹` là 30 + 13 = 43.

## Độ phức tạp {#complexity}

| Bài toán con | Brute force | Cách trong bài | Space |
| --- | --- | --- | --- |
| `gcd(a, b)` | O(min(a, b)) | O(log min(a, b)) | O(1) |
| Kiểm tra một số `n` | O(n) | O(√n) | O(1) |
| Mọi prime `≤ n` | O(n·√n) | O(n log log n) | O(n) |
| `aⁿ mod m` | O(n) phép nhân | O(log n) phép nhân | O(1) |

Vì sao sieve là O(n log log n): prime `p` gạch khoảng `n/p` số, nên tổng là `n·(1/2 + 1/3 + 1/5 + …)` trên các prime `p ≤ √n`, và tổng nghịch đảo các prime `≤ x` tăng như `ln ln x` (định lý Mertens). Đếm thật với `n = 10⁶`: 2 122 048 lần gạch, cùng cỡ với `n·ln ln n ≈ 2.6·10⁶`. Có 78 498 prime nhỏ hơn 10⁶.

## Các dạng {#variants}

### GCD và LCM {#gcd}

**Dấu hiệu:** ước chung, chia đều thành phần bằng nhau lớn nhất, chu kỳ, string tạo bằng cách lặp một substring.

**Khác template:** gom GCD qua cả array bằng `g = gcd(g, x)`; hoặc đưa bài về GCD của hai độ dài.

- Find Greatest Common Divisor of Array: `gcd(min, max)`, xem Bài mẫu.
- Greatest Common Divisor of Strings: nếu `s + t` khác `t + s` thì không có đáp án; ngược lại đáp án là prefix dài `gcd(|s|, |t|)`. `"ABABAB"`, `"ABAB"` → `"AB"`.
- Restaurant: cắt hình chữ nhật `l × b` thành các hình vuông bằng nhau, ít miếng nhất: cạnh `g = gcd(l, b)`, số miếng `(l/g)·(b/g)`. `6 × 9` → `g = 3`, 6 miếng.

### Prime {#primes}

**Dấu hiệu:** "prime", "ước", "chỉ có thừa số 2, 3, 5", đếm prime nhỏ hơn `n`.

**Khác template:** một vài số thì trial division; nhiều số tới 10⁶–10⁷ thì sieve một lần; chỉ hỏi về vài thừa số cố định thì chia hết các thừa số đó.

- Ugly Number: chia `n` cho 2, 3, 5 tới khi không chia được, rồi hỏi còn lại có bằng 1 không. `6 → 1`: đúng; `14 → 7`: sai; `n ≤ 0`: sai.
- Time Complexity: Primality: trial division cho từng số, `d·d ≤ n`.
- Count Primes: sieve tới `n − 1` ("nhỏ hơn `n`"), đếm số chưa gạch. `n = 10` → 4 (2, 3, 5, 7).

### Modulo và fast power {#mod-power}

**Dấu hiệu:** "trả kết quả modulo 10⁹ + 7", số mũ tới 2³¹ hay 10¹⁸.

**Khác template:** Pow(x, n) dùng `double`, không có `mod`, và `n` có thể âm: đổi `x` thành `1/x` và `n` thành `−n`. Đổi dấu phải làm trên `long`, vì `−Integer.MIN_VALUE` vẫn bằng `Integer.MIN_VALUE` trong `int`.

```java
long e = n;                 // long: -Integer.MIN_VALUE overflows int
if (e < 0) { x = 1 / x; e = -e; }
double result = 1;
while (e > 0) {
    if ((e & 1) == 1) result *= x;
    x *= x;
    e >>= 1;
}
```

`myPow(2, 10) = 1024`, `myPow(2, −2) = 0.25`.

### Tính theo từng chữ số {#digit-arithmetic}

**Dấu hiệu:** số cho dưới dạng array chữ số hay string, dài hơn `long` chứa được; hoặc đề bắt trả 0 khi kết quả vượt `int`.

**Khác template:** làm như tính tay từ chữ số cuối, với một biến carry; hoặc kiểm tra overflow **trước** khi nhân 10.

- Plus One: đi từ cuối, chữ số `< 9` thì tăng rồi dừng, bằng 9 thì thành 0 và nhớ 1. `[1, 2, 9] → [1, 3, 0]`, `[9, 9] → [1, 0, 0]`.
- Reverse Integer: trước `rev = rev·10 + d`, nếu `rev > Integer.MAX_VALUE / 10` hay `rev < Integer.MIN_VALUE / 10` thì trả 0. `123 → 321`, `−120 → −21`, `1534236469 → 0`.
- Multiply Strings: tích chữ số `s[i]·t[j]` cộng vào ô `i + j + 1` của array kết quả dài `|s| + |t|`, phần nhớ sang ô `i + j`. `"123" × "45" = "5535"`.

### Công thức đóng {#formula}

**Dấu hiệu:** `n` tới 10⁹ hay hơn mà đề chỉ hỏi một con số; không thể lặp.

**Khác template:** không có vòng lặp; tìm công thức bằng cách đếm trên ví dụ nhỏ rồi chứng minh.

- Handshake: mỗi pair bắt tay một lần, số pair là `n(n − 1)/2`. `n = 4` → 6; `n = 10⁶` → 499 999 500 000, cần `long`.
- Find the Point: điểm đối xứng của `p` qua `q` là `(2·qx − px, 2·qy − py)`. `p = (1, 1)`, `q = (2, 2)` → `(3, 3)`.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Công cụ |
| --- | --- |
| Ước chung, chia đều, chu kỳ, string lặp lại | GCD / LCM |
| Kiểm tra vài số có là prime | Trial division tới `√n` |
| Đếm hay liệt kê prime tới `n ≈ 10⁶–10⁷` | Sieve |
| "Return the answer modulo 10⁹ + 7" | Lấy `mod` sau mỗi phép cộng, trừ, nhân; nhân trên `long` |
| Số mũ lớn | Fast power |
| Số dài hơn `long` | Tính theo từng chữ số, có carry |
| `n` tới 10⁹ mà chỉ hỏi một con số | Công thức đóng |

| Dễ nhầm với | Khi nào dùng cái nào |
| --- | --- |
| Trial division và sieve | Trial division O(√n) cho **một** số, không tốn bộ nhớ. Sieve O(n log log n) và O(n) space, chỉ đáng khi cần **nhiều** số tới cùng một giới hạn. Sieve tới 10¹² thì không vừa bộ nhớ |
| Modulo ở đây và Toán giai đoạn 5 | Chỉ cộng, trừ, nhân thì lấy `mod` là đủ. Có **chia** (tổ hợp `C(n, k)`, trung bình) thì cần modular inverse của giai đoạn 5 |

## Lỗi thường gặp {#pitfalls}

- **Kết quả âm hoặc sai khi có modulo.** Nguyên nhân: `x * y % MOD` với `x`, `y` kiểu `int`: tích overflow trước khi lấy `mod`. Với `x = y = 10⁹`, Java ra -486618617 thay vì 49. Sửa: `(long) x * y % MOD`.
- **Số dư âm.** Nguyên nhân: `%` của Java giữ dấu của số bị chia: `-7 % 3 == -1`. Sửa: `((x % m) + m) % m` hoặc `Math.floorMod(x, m)`, ra 2. Hay gặp sau phép trừ trong modulo.
- **LCM overflow.** Nguyên nhân: `a * b / gcd(a, b)` nhân trước. Sửa: `a / gcd(a, b) * b`.
- **Sieve lỗi `ArrayIndexOutOfBounds` hay chạy sai với `n` lớn.** Nguyên nhân: `i * i` overflow `int` khi `i > 46 340`. Sửa: điều kiện `(long) i * i <= n` (Count Primes).
- **Pow(x, n) sai với `n = −2³¹`.** Nguyên nhân: `-n` trên `int` overflow về chính nó. Sửa: chép `n` sang `long` trước khi đổi dấu.
- **Count Primes lệch 1.** Nguyên nhân: đề hỏi prime **nhỏ hơn** `n`, không phải `≤ n`; và `n < 2` thì đáp án là 0. Sửa: đếm trên `[2, n − 1]`.

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao `gcd(a, b) = gcd(b, a mod b)`?
- Vì `a mod b` luôn là ước của `a`
- Vì cặp `(a, b)` và cặp `(b, a mod b)` có cùng tập ước chung *
- Vì `a mod b < b`
- Chỉ đúng khi `a` và `b` là prime
why: Với `a = q·b + r`, số chia hết `a` và `b` thì chia hết `r = a − q·b`, và số chia hết `b` và `r` thì chia hết `a`. Cùng tập ước chung nên cùng số lớn nhất. `a mod b < b` chỉ giải thích vì sao vòng lặp dừng.
q: Sieve of Eratosthenes: vì sao gạch bội của prime `i` bắt đầu từ `i²`?
- Để tránh overflow
- Vì `i²` là bội đầu tiên của `i`
- Vì mọi bội `i·k` với `k < i` có ước prime nhỏ hơn `i`, nên đã bị gạch từ trước *
- Vì các số nhỏ hơn `i²` đều là prime
why: `k < i` thì ước prime nhỏ nhất của `k` nhỏ hơn `i`, và `i·k` đã bị gạch khi vòng ngoài đi qua ước đó.
q: Tính `2¹⁰` bằng fast power đọc bit (10 = 1010 ở hệ nhị phân). Cần bao nhiêu phép nhân, kể cả các lần bình phương?
- 4
- 6 *
- 9
- 10
why: 4 lần bình phương (mỗi bit một lần) cộng 2 lần nhân vào `result` (hai bit 1): 6 phép nhân, so với 9 khi nhân lần lượt.
q: Phép nào **không** được lấy `mod m` giữa chừng mà vẫn giữ đúng kết quả?
- Cộng
- Trừ (rồi cộng thêm `m` nếu âm)
- Nhân
- Chia *
why: `(6 / 2) mod 4 = 3` nhưng `(6 mod 4) / (2 mod 4) = 1`. Cộng, trừ, nhân giữ nguyên vì phần bội của `m` bị triệt tiêu; chia cần modular inverse.
q: `int x = 1_000_000_000, y = 1_000_000_000;` thì `x * y % 1_000_000_007` in ra gì?
- 49
- 0
- Một số âm, vì `x * y` đã overflow `int` *
- Lỗi compile
why: Phép nhân làm trên `int` trước, tràn thành số âm, rồi mới `%`. Viết `(long) x * y % MOD` thì ra 49.
q: Sieve tìm mọi prime `≤ n` tốn bao nhiêu time?
- O(n²)
- O(n·√n)
- O(n log log n) *
- O(log n)
why: Prime `p` gạch khoảng `n/p` số; tổng `n·Σ 1/p` trên các prime tăng như `n·ln ln n`.
```

# Thực hành {#practice}

## Bài mẫu: Find Greatest Common Divisor of Array {#worked-example}

**Đề (tóm tắt):** cho array `nums` các số nguyên dương. Trả về GCD của số nhỏ nhất và số lớn nhất trong `nums`.

**Phân tích.** Có hai việc: tìm `min` và `max` (một lượt, O(n)); tính `gcd(max, min)`. Phần thứ hai đúng là dạng GCD, dùng Euclid.

**Dry run** với `nums = [252, 600, 168, 360]`: `min = 168`, `max = 600`.

```text
bước  a     b     a = q·b + r        a mod b
1     600   168   600 = 3·168 + 96   96
2     168   96    168 = 1·96 + 72    72
3     96    72    96  = 1·72 + 24    24
4     72    24    72  = 3·24 + 0     0
5     24    0     b = 0              gcd = 24
```

Kiểm tra: `600 = 24·25` và `168 = 24·7`, với 25 và 7 không còn ước chung nào: 24 đúng là GCD.

**Code:**

```java
class Solution {
    public int findGCD(int[] nums) {
        int lo = nums[0], hi = nums[0];
        for (int x : nums) {             // one pass for min and max
            lo = Math.min(lo, x);
            hi = Math.max(hi, x);
        }
        return gcd(hi, lo);
    }

    private int gcd(int a, int b) {
        while (b != 0) {
            int r = a % b;               // gcd(a, b) = gcd(b, a mod b)
            a = b;
            b = r;
        }
        return a;
    }
}
```

**Độ phức tạp:** O(n) cho lượt tìm `min`, `max`, cộng O(log min) cho Euclid: tổng O(n). Space O(1).

**Edge case:**

- `min = max` (ví dụ `[7, 7]`): `7 mod 7 = 0` ở bước đầu, đáp án 7.
- Có số 1: `gcd(x, 1) = 1` sau một bước.
- `[2, 5, 6, 9, 10]`: `gcd(10, 2) = 2`.

## Luyện template {#template-drill}

```parsons
title: GCD and fast power
---
long gcd(long a, long b) {
    while (b != 0) {
        long r = a % b;                             // @key
        a = b;
        b = r;                                      // @key
    }
    return a;
}
long modPow(long a, long n, long m) {
    long result = 1 % m;
    a %= m;
    while (n > 0) {
        if ((n & 1) == 1) result = result * a % m;  // @key
        a = a * a % m;                              // @key
        n >>= 1;
    }
    return result;
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, Introduction to Algorithms (CLRS, 3rd ed.), chương 31 "Number-Theoretic Algorithms": mục 31.1 "Elementary number-theoretic notions", 31.2 "Greatest common divisor" (Euclid, định lý Lamé), 31.3 "Modular arithmetic", 31.6 "Powers of an element" (repeated squaring).
- [cp-algorithms: Euclidean algorithm for computing the greatest common divisor](https://cp-algorithms.com/algebra/euclid-algorithm.html): chứng minh và complexity.
- [cp-algorithms: Sieve of Eratosthenes](https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html): chứng minh O(n log log n), các tối ưu.
- [cp-algorithms: Binary Exponentiation](https://cp-algorithms.com/algebra/binary-exp.html): bản đệ quy và bản vòng lặp.
- [LeetCode tag: Math](https://leetcode.com/problem-list/math/) và [LeetCode tag: Number Theory](https://leetcode.com/problem-list/number-theory/): luyện thêm.
