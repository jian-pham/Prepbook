# Lý thuyết {#theory}

## Bài toán {#problem}

Phân tích thuật toán trả lời một câu hỏi **trước khi viết code**: với input lớn nhất mà đề cho phép, lời giải này có chạy kịp time limit và vừa memory limit không?

Ký hiệu dùng suốt bài:

- `n`: kích thước input (số phần tử của array, độ dài string, số vertex...). Có nhiều tham số thì mỗi tham số một tên: `n` string, mỗi string dài `k`.
- `T(n)`: **running time worst case**, tức số phép tính cơ bản **lớn nhất** mà thuật toán thực hiện trên một input bất kỳ có kích thước `n`.
- `S(n)`: **extra space**, bộ nhớ dùng thêm ngoài input: biến, array phụ, stack của recursion.

"Phép tính cơ bản" được đếm theo **mô hình RAM** (random-access machine): mỗi phép cộng, trừ, nhân, chia, so sánh, gán, đọc hay ghi một ô nhớ theo index, và mỗi lời gọi hàm tốn một **hằng số** thời gian; các lệnh chạy lần lượt, lệnh này xong mới tới lệnh kia. Mô hình bỏ qua cache, branch prediction, JIT, nên nó cho **bậc tăng** của `T(n)`, không cho số giây chính xác.

**Ví dụ (Contains Duplicate).** Input: array `a[0..n-1]` với `n ≤ 10⁵`. Output: `true` nếu có hai index `i ≠ j` mà `a[i] = a[j]`. Với `a = [3, 1, 4, 1, 5]`, đáp án là `true` vì `a[1] = a[3] = 1`. Có ít nhất ba lời giải đúng; câu hỏi của bài này là lời giải nào kịp time limit 1 giây.

## Ý tưởng {#idea}

**Cách thẳng:** đếm chính xác mọi phép tính rồi đổi ra giây. Cách này vô ích: con số chính xác (kiểu `3n² + 100n + 7`) phụ thuộc compiler, JIT và cách viết từng dòng, nên hai người cài cùng một thuật toán ra hai con số khác nhau.

**Quan sát then chốt:** khi `n` lớn, **hạng tử bậc cao nhất áp đảo**, và hằng số nhân không đổi được kết luận "kịp hay không kịp". Thử với `f(n) = 3n² + 100n`:

```text
n         3n²         100n       phần 3n² chiếm
10        300         1 000      23.1%
1 000     3·10⁶       10⁵        96.8%
10⁵       3·10¹⁰      10⁷        99.97%
```

Vậy chỉ cần so **bậc tăng** (order of growth): `f(n)` tăng như `n²`. Ký hiệu O, Ω, Θ (định nghĩa chính xác ở mục Tính đúng đắn) diễn đạt đúng điều này.

Để đổi bậc tăng ra thời gian, dùng một **ước lượng thô**: máy chấm chạy cỡ **10⁸ phép tính đơn giản mỗi giây** với Java hoặc C++ (vòng lặp trên array, phép số học). Đây là quy tắc kinh nghiệm, không phải hằng số vật lý: code dùng nhiều `HashMap` và boxing chậm hơn vài lần, Python chậm hơn khoảng 10 lần. Áp vào Contains Duplicate với `n = 10⁵`:

```text
lời giải        T(n)          số phép (n = 10⁵)    ước lượng
2 vòng for      n(n−1)/2      ≈ 5·10⁹              ≈ 50 giây: TLE
sort + so kề    n·log₂ n      ≈ 1.7·10⁶            ≈ 0.02 giây
HashSet         n             10⁵                  ≈ 0.001 giây
```

Với `n = 10`, cả ba đều chạy tức thì; chỉ khi thay `n` lớn nhất vào mới thấy cách đầu bị **TLE** (Time Limit Exceeded). Phân tích bậc tăng giúp **loại một ý tưởng trước khi tốn công viết nó**.

## Thuật toán {#algorithm}

Quy trình ước lượng một lời giải:

1. Đọc constraints, lấy giá trị lớn nhất của từng tham số (`n ≤ 10⁵`, giá trị `≤ 10⁹`...). Phỏng vấn không ghi thì hỏi lại "n cỡ bao nhiêu?".
2. Đếm số lần chạy của **phần trong cùng**: các khối nối tiếp thì **cộng**, các vòng lồng nhau thì **nhân**; recursion thì lấy số lời gọi nhân với việc làm trong một lời gọi.
3. Giữ hạng tử bậc cao nhất, bỏ hằng số: được `T(n) = Θ(f(n))`.
4. Thay giá trị lớn nhất vào `f(n)` và so với `10⁸ × time limit (giây)`.
5. Ước lượng `S(n)` cùng cách, so với memory limit (256 MB chứa khoảng 6.7·10⁷ số `int`).

Sáu dạng vòng lặp cơ bản. Mỗi dạng tăng `count` một lần ở thân vòng trong cùng, nên `count` cuối cùng chính là số lần chạy:

```java
// A: one loop
for (int i = 0; i < n; i++) count++;

// B: two loops in sequence
for (int i = 0; i < n; i++) count++;
for (int i = 0; i < n; i++) count++;

// C: two nested loops
for (int i = 0; i < n; i++)
    for (int j = 0; j < n; j++) count++;

// D: nested, j starts at i + 1 (each pair once)
for (int i = 0; i < n; i++)
    for (int j = i + 1; j < n; j++) count++;

// E: halve i at every step
for (int i = n; i > 1; i /= 2) count++;

// F: n times a doubling loop
for (int i = 0; i < n; i++)
    for (int j = 1; j < n; j *= 2) count++;
```

Chạy thật và đọc `count`:

```text
dạng  n = 16   công thức        n = 10⁵      bậc
A     16       n                10⁵          Θ(n)
B     32       2n               2·10⁵        Θ(n)
C     256      n²               10¹⁰         Θ(n²)
D     120      n(n−1)/2         ≈ 5·10⁹      Θ(n²)
E     4        ⌊log₂ n⌋         16           Θ(log n)
F     64       n·⌈log₂ n⌉       1.7·10⁶      Θ(n log n)
```

- B là `n + n`: nối tiếp thì cộng, vẫn Θ(n). C là `n · n`: lồng nhau thì nhân.
- D chỉ bằng khoảng nửa C nhưng vẫn Θ(n²): với `n = 10⁵` là 5·10⁹ phép, vẫn TLE.
- E: sau `k` bước, `i` còn khoảng `n / 2ᵏ`; vòng dừng khi `n / 2ᵏ ≤ 1`, tức `k ≈ log₂ n`. Với `n = 10⁵` chỉ 16 bước.
- F: vòng ngoài `n` lượt, mỗi lượt một vòng Θ(log n), nên Θ(n log n): bậc của các thuật toán sort tốt.

## Tính đúng đắn {#correctness}

Mục này định nghĩa chính xác các ký hiệu đã dùng, và chứng minh các quy tắc "cộng, nhân, bỏ hằng số" ở mục Thuật toán.

### Định nghĩa O, Ω, Θ

Với `f`, `g` là các hàm từ số tự nhiên vào số thực không âm:

- **O (cận trên):** `f(n) = O(g(n))` nếu tồn tại hằng số `c > 0` và `n₀` sao cho `f(n) ≤ c·g(n)` với mọi `n ≥ n₀`.
- **Ω (cận dưới):** `f(n) = Ω(g(n))` nếu tồn tại `c > 0` và `n₀` sao cho `f(n) ≥ c·g(n)` với mọi `n ≥ n₀`.
- **Θ (cận chặt):** `f(n) = Θ(g(n))` nếu tồn tại `c₁, c₂ > 0` và `n₀` sao cho `c₁·g(n) ≤ f(n) ≤ c₂·g(n)` với mọi `n ≥ n₀`. Tương đương: `f = O(g)` **và** `f = Ω(g)`.

Dấu `=` ở đây đọc là "thuộc": `O(g)` là một **tập hàm**, và `f = O(g)` nghĩa là `f` nằm trong tập đó. Hằng số `c` là phần "bỏ hằng số"; `n₀` là phần "chỉ xét `n` đủ lớn".

**Ví dụ chứng minh:** `3n² + 100n = Θ(n²)`.

- Cận dưới: `3n² ≤ 3n² + 100n` với mọi `n ≥ 1`. Chọn `c₁ = 3`.
- Cận trên: `3n² + 100n ≤ 4n²` ⇔ `100n ≤ n²` ⇔ `n ≥ 100`. Chọn `c₂ = 4`, `n₀ = 100`.

### Các quy tắc tính và chứng minh

1. **Luật cộng:** nếu `f₁ = O(g₁)` và `f₂ = O(g₂)` thì `f₁ + f₂ = O(max(g₁, g₂))`. Với `n ≥ max(n₁, n₂)`: `f₁ + f₂ ≤ c₁g₁ + c₂g₂ ≤ (c₁ + c₂)·max(g₁, g₂)`. Đây là "nối tiếp thì cộng, rồi giữ bậc cao nhất".
2. **Luật nhân:** `f₁·f₂ = O(g₁·g₂)`, cùng cách với hằng số `c₁c₂`. Đây là "lồng nhau thì nhân": vòng ngoài `O(g₁)` lượt, mỗi lượt vòng trong tốn `O(g₂)`.
3. **Đa thức:** `aₖnᵏ + … + a₁n + a₀` với `aₖ > 0` là `Θ(nᵏ)`; ví dụ trên là trường hợp `k = 2`.
4. **Cơ số của log không quan trọng:** `logₐ n = log_b n / log_b a`, hai cơ số chỉ khác nhau một hằng số nhân, nên viết `O(log n)` không ghi cơ số.
5. **Thứ bậc:** `1 ≺ log n ≺ √n ≺ n ≺ n log n ≺ n² ≺ n³ ≺ 2ⁿ ≺ n!`, trong đó `f ≺ g` nghĩa là `f(n) / g(n) → 0` khi `n → ∞`.

O chỉ là cận trên: `n = O(n²)` đúng nhưng vô ích. Khi phỏng vấn, câu "lời giải này O(n log n)" được hiểu là cận chặt worst case, tức Θ(n log n). Nói rõ khi bạn muốn nói một trong ba nghĩa khác nhau sau:

| Loại | Định nghĩa | Ví dụ |
| --- | --- | --- |
| Worst case | Chi phí lớn nhất trên mọi input kích thước `n` | Quick sort: Θ(n²) |
| Expected (trung bình) | Kỳ vọng chi phí, theo phân bố của input hoặc của các lựa chọn ngẫu nhiên | Quick sort pivot ngẫu nhiên: Θ(n log n); `HashSet.contains`: O(1) |
| Amortized | Tổng chi phí của một **dãy** m thao tác, chia cho m, trên **mọi** dãy | `ArrayList.add`: O(1) |

### Lồng nhau mà vẫn Θ(n): lập luận amortized

Có khi phải đếm **tổng** qua mọi lượt thay vì nhân. Bất biến: pointer `j` của vòng trong **không bao giờ giảm** và luôn `≤ n`. Khi đó, cộng qua mọi lượt của vòng ngoài, `j++` chạy tổng cộng nhiều nhất `n` lần. Ví dụ `a = [1, 2, 4, 5, 9, 10]`; với mỗi `i`, đẩy `j` tới khi `a[j] > a[i] + 3`:

```text
i   a[i]   đẩy j khi a[j] ≤   j        số bước của j
0   1      4                  0 → 3    3
1   2      5                  3 → 4    1
2   4      7                  4 → 4    0
3   5      8                  4 → 4    0
4   9      12                 4 → 6    2
5   10     13                 6 → 6    0

tổng số bước của j: 6 = n
```

Vòng ngoài `n` lượt, vòng trong tổng `n` bước: Θ(n + n) = Θ(n), không phải Θ(n²). Đây là lý do Two Pointers và Sliding Window chạy Θ(n).

`ArrayList.add` cũng vậy. Khi array bên trong đầy, Java cấp array mới lớn hơn một hệ số cố định (khoảng 1.5 lần) rồi chép sang. Số lần chép là một cấp số nhân, nên tổng chi phí của m lần `add` là O(m). Với hệ số 2, chạy thử 10⁶ lần `add` từ sức chứa 1 tốn đúng 1 048 575 lần chép: chưa tới 2 lần chép cho mỗi `add`.

## Độ phức tạp {#complexity}

### Bảng: n tối đa → bậc cần có

Đọc ngược bảng này: constraints của đề là **gợi ý về lời giải**. Cột "số phép" thay `n` tối đa vào công thức; dưới khoảng 10⁸ là kịp, từ 10⁹ trở lên là TLE. Đây là ước lượng, không phải ngưỡng chính xác.

```text
n tối đa     bậc cần có    số phép ở n tối đa       lời giải thường gặp
10           O(n!·n)       10!·10 ≈ 3.6·10⁷         thử mọi permutation
20           O(2ⁿ·n)       2²⁰·20 ≈ 2.1·10⁷         thử mọi subset, bitmask DP
500          O(n³)         500³ ≈ 1.3·10⁸           interval DP, Floyd–Warshall
5 000        O(n²)         5 000² = 2.5·10⁷         2 vòng lồng nhau, 2D DP
10⁶          O(n log n)    10⁶·log₂ 10⁶ ≈ 2·10⁷     sort, heap, Binary Search
10⁷          O(n)          10⁷                      một lượt, Two Pointers, hash map
10¹²         O(√n)         √10¹² = 10⁶              thử ước tới √n
10¹⁸         O(log n)      log₂ 10¹⁸ ≈ 60           Binary Search trên đáp án, fast power
```

### Recursion: số lời gọi × việc mỗi lời gọi

`fib(n) = fib(n − 1) + fib(n − 2)` viết recursion thẳng thì mỗi lời gọi rẽ hai nhánh. Đếm thật số lời gọi:

```text
n     số lời gọi
10    177
20    21 891
30    2 692 537
```

Số lời gọi là `2·F(n+1) − 1` (với `F` là dãy Fibonacci), tăng theo hệ số khoảng 1.618 mỗi khi `n` tăng 1: hàm mũ, nằm trong O(2ⁿ). Nhớ lại kết quả đã tính (**memoization**) thì mỗi giá trị từ 0 tới `n` chỉ tính một lần: Θ(n). Phần DP ở giai đoạn 4 dùng đúng ý này.

### Chi phí ẩn và space

| Lệnh | Chi phí |
| --- | --- |
| `a[i]`, `list.get(i)` | O(1) |
| `list.contains(x)`, `list.remove(0)`, `list.add(0, x)` | O(n) |
| `s.substring(i, j)` | O(j − i) |
| `s + t` | O(độ dài s + độ dài t) |
| Hash hay so sánh một string dài `k` | O(k) |
| `set.contains(x)` với `HashSet` | O(1) trung bình |
| `Arrays.sort(a)` | O(n log n) |

Một vòng `for` gọi `list.contains` là Θ(n²) dù chỉ thấy một vòng. Về space: recursion sâu `d` tầng tốn Θ(d) stack; `new int[n][n]` với `n = 10⁵` là 10¹⁰ số `int`, mỗi số 4 byte: 40 GB, không máy chấm nào cho.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| `n ≤ 20` (hay `≤ 10`) | Được phép hàm mũ: thử mọi subset (permutation) |
| `n ≤ 500` | Θ(n³) kịp |
| `n ≤ 5 000` | Θ(n²) kịp: hai vòng lồng nhau, 2D DP |
| `n ≤ 10⁵` đến `10⁶` | Cần Θ(n log n) hoặc Θ(n); hai vòng lồng nhau là TLE |
| `n` nhỏ nhưng **giá trị** tới 10⁹ | Không lặp qua từng giá trị: Binary Search trên đáp án, công thức |
| Nhiều test, "tổng `n` mọi test ≤ 2·10⁵" | Tính complexity trên tổng, không nhân với số test |
| Phỏng vấn không cho constraints | Hỏi lại; nói rõ time và space của lời giải |

Ba cặp hay nhầm:

| Nhầm | Phân biệt |
| --- | --- |
| O và Θ | O là cận trên, Θ là cận chặt. "Binary Search O(n)" đúng về mặt định nghĩa nhưng sai ý; nói Θ(log n) |
| Worst case và expected | `HashSet.contains` O(1) là **trung bình** (hash tốt); worst case khi mọi key cùng bucket thì chậm hơn nhiều |
| Expected và amortized | Expected lấy trung bình theo input hay theo random; amortized lấy trung bình trên một **dãy** thao tác và đúng với **mọi** dãy |

## Lỗi thường gặp {#pitfalls}

- **TLE dù chỉ thấy một vòng `for`.** Nguyên nhân: trong vòng có một thao tác O(n) ẩn: `list.contains`, `list.remove(0)`, `s += c`, `s.substring`. Sửa: đổi sang `HashSet`, `ArrayDeque`, `StringBuilder`, hoặc chỉ đếm (Contains Duplicate, Alternating Characters).
- **"Chỉ bằng nửa nên kịp".** Nguyên nhân: vòng `j` bắt đầu từ `i + 1` vẫn là `n(n−1)/2`, Θ(n²); với `n = 10⁵` là 5·10⁹ phép. Sửa: tìm lời giải Θ(n log n) hay Θ(n) (Two Sum với hash map).
- **Recursion TLE với `n` chỉ cỡ 40–50.** Nguyên nhân: mỗi lời gọi rẽ hai nhánh nên số lời gọi tăng theo hàm mũ. Sửa: memoization hoặc tính từ dưới lên (Fibonacci Number, Climbing Stairs).
- **Bỏ quên một tham số.** Nguyên nhân: `n` string dài `k`, sort từng string, rồi nói "O(n)". Thực tế là Θ(n·k log k). Sửa: ghi mọi tham số vào công thức (Group Anagrams).
- **MLE hoặc `StackOverflowError`.** Nguyên nhân: không tính space; array `n × n` với `n = 10⁵`, hay recursion sâu 10⁵ tầng trên stack mặc định của Java. Sửa: chỉ giữ một hai hàng của bảng, đổi recursion thành vòng lặp với stack tự quản.
- **Lặp qua mọi giá trị tới 10⁹.** Nguyên nhân: nhìn `n` nhỏ mà quên range giá trị. Sửa: Binary Search trên range giá trị, mỗi lần kiểm tra Θ(n) (Koko Eating Bananas).

## Tự kiểm tra {#self-check}

```quiz
q: Đề cho `n ≤ 10⁵`. Lời giải xét mọi pair `i < j` bằng hai vòng lồng nhau. Ước lượng nào đúng?
- Kịp: chỉ khoảng 10⁵ phép
- Kịp: chỉ xét một nửa số pair nên nhanh gấp đôi
- Không kịp: khoảng 5·10⁹ phép, cỡ 50 giây *
- Không kịp: khoảng 10¹⁵ phép
why: Số pair là `n(n−1)/2 ≈ 5·10⁹`. Với ước lượng 10⁸ phép mỗi giây là khoảng 50 giây; bỏ một nửa không đổi bậc Θ(n²).
q: Cặp hằng số nào chứng minh được `3n² + 100n = O(n²)` theo định nghĩa?
- `c = 3`, `n₀ = 1`
- `c = 4`, `n₀ = 100` *
- `c = 1`, `n₀ = 100`
- Không có cặp nào, vì `100n` không phải bậc hai
why: `3n² + 100n ≤ 4n²` tương đương `100n ≤ n²`, tức `n ≥ 100`. Với `c = 3` thì cần `100n ≤ 0`, sai với mọi `n ≥ 1`.
q: Vòng `for i` chứa một vòng `while` đẩy `j++`, và `j` không bao giờ giảm, luôn `≤ n`. Vì sao cả đoạn là Θ(n)?
- Vì vòng `while` thường chỉ chạy một lần
- Vì cộng qua mọi lượt của `i`, `j++` chạy tổng cộng nhiều nhất `n` lần *
- Vì vòng `while` có điều kiện dừng
- Vì Java tối ưu vòng lồng nhau
why: Đây là lập luận amortized: đếm tổng số lần `j` tăng thay vì nhân số lượt. `n` lượt ngoài cộng `n` bước trong là Θ(n).
q: `fib(n)` viết recursion thẳng (không memoization) cần bao nhiêu lời gọi để tính `fib(30)`?
- 31
- 900
- 2 692 537 *
- Khoảng 10⁹
why: Số lời gọi là `2·F(31) − 1 = 2 692 537`, tăng theo hàm mũ. Có memoization thì chỉ 31 giá trị, mỗi giá trị tính một lần.
q: Câu nào **đúng** về `O(log₂ n)` và `O(log₁₀ n)`?
- `O(log₂ n)` chậm hơn hẳn nên phải ghi cơ số
- Là cùng một tập hàm, vì hai log chỉ khác nhau một hằng số nhân *
- `O(log₁₀ n)` là O(1)
- Chỉ bằng nhau khi `n` là lũy thừa của 10
why: `log₁₀ n = log₂ n / log₂ 10`, chỉ khác hằng số `1 / log₂ 10`, và định nghĩa O cho phép nhân một hằng số.
q: "`ArrayList.add` là O(1) amortized" nghĩa là gì?
- Mọi lần `add` đều tốn O(1)
- Tổng chi phí của m lần `add` liên tiếp là O(m), dù một vài lần `add` phải chép cả array *
- Trung bình trên input ngẫu nhiên thì `add` tốn O(1)
- `add` tốn O(1) khi list rỗng
why: Khi đầy, array được cấp lại lớn hơn một hệ số cố định; số lần chép là cấp số nhân nên tổng O(m), đúng với **mọi** dãy m thao tác.
```

# Thực hành {#practice}

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, Introduction to Algorithms (CLRS, 3rd ed.): chương 2 "Getting Started", mục 2.2 "Analyzing algorithms" (mô hình RAM, worst case); chương 3 "Growth of Functions" (định nghĩa O, Ω, Θ); chương 17 "Amortized Analysis", mục 17.4 "Dynamic tables" (array tự giãn).
- Sedgewick, Wayne, Algorithms (4th ed.): mục 1.4 "Analysis of Algorithms".
- [USACO Guide: Time Complexity](https://usaco.guide/bronze/time-comp): cách đếm, bảng constraints → complexity.
- [Big-O Cheat Sheet](https://www.bigocheatsheet.com/): complexity của các data structure và thuật toán sort thường gặp.
