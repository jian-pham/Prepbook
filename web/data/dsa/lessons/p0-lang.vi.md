# Lý thuyết {#theory}

## Bài toán {#problem}

Phỏng vấn thuật toán gần như luôn cho tự chọn ngôn ngữ. Bài toán của mục này: **chọn một ngôn ngữ `L` cho mọi buổi phỏng vấn, và biết những gì về `L` để nó không bao giờ là chỗ mất thời gian.**

Thời gian giải một bài trong phỏng vấn gồm ba phần:

- **Nghĩ:** tìm thuật toán. Không phụ thuộc ngôn ngữ.
- **Viết:** chuyển thuật toán thành code. Phụ thuộc mức thuộc **standard library** (các class viết sẵn như `HashMap`, `ArrayList`) của `L`.
- **Sửa:** tìm lỗi khi code chạy sai. Phụ thuộc mức thuộc các **bẫy** của `L`: những dòng compile được, chạy không báo lỗi, nhưng ra kết quả sai.

Mục tiêu là đưa hai phần sau về gần 0. Bạn ứng tuyển backend Java, nên lộ trình này chọn **Java** (JDK 17).

**Ví dụ:** tính tổng array `[1000000000, 1000000000, 1000000000]` (như bài A Very Big Sum của HackerRank). Đáp án là 3 000 000 000. Cộng dồn vào một biến `int` cho ra số âm, không báo lỗi gì.

## Ý tưởng {#idea}

**Cách thẳng:** mỗi bài dùng ngôn ngữ tiện nhất cho bài đó (Python cho bài string, C++ cho bài cần nhanh). Cách này tốn nhiều hơn nó tiết kiệm: thuật toán giống nhau ở mọi ngôn ngữ, nhưng **bộ bẫy thì khác**, và mỗi lần đổi là học lại một bộ.

Dry run ví dụ trên, đặt biến `int` cạnh một biến `long`:

```text
bước   x            sum (int)       sum (long)
1      1000000000   1000000000      1000000000
2      1000000000   2000000000      2000000000
3      1000000000   -1294967296     3000000000     → int overflow
```

Cùng đoạn code, mỗi ngôn ngữ cư xử một kiểu:

| Ngôn ngữ | `sum` sau bước 3 |
| --- | --- |
| Java | -1294967296: overflow âm thầm, kết quả quấn vòng |
| Python | 3000000000: số nguyên không giới hạn, không bao giờ overflow |
| C++ | signed overflow là undefined behavior: tùy compiler |

**Quan sát then chốt:** phần phụ thuộc ngôn ngữ là một tập **hữu hạn** (vài chục API, vài bẫy) và học **một lần** là dùng mãi. Người đã quen Java nhìn `int sum` là tự hỏi ngay "tổng có vượt 2.1·10⁹ không?"; người vừa đổi từ Python sang thì mất nhiều phút đi tìm lỗi.

Vì sao Java mà không phải Python: người phỏng vấn vị trí backend Java đọc Java quen nhất, và bạn cho thấy luôn mình nắm ngôn ngữ dùng hằng ngày. Java dài hơn vài dòng, nhưng không chậm hơn khi viết nếu đã thuộc API. Đếm ký tự trong string `s`, Python viết `Counter(s)`, Java viết ba dòng:

```java
Map<Character, Integer> count = new HashMap<>();
for (char c : s.toCharArray())
    count.put(c, count.getOrDefault(c, 0) + 1);   // missing key counts as 0
```

## Thuật toán {#algorithm}

Cách học "đi đến cùng" một ngôn ngữ:

1. Thuộc phần lõi của standard library: array và string (`int[]`, `char[]`, `String`, `StringBuilder`, `Arrays.sort`, `Arrays.fill`); collections (`HashMap`, `HashSet`, `ArrayList`, `ArrayDeque`, `PriorityQueue`, `TreeMap`); comparator bằng lambda (`Integer.compare(a, b)`, `Comparator.comparingInt(...)`).
2. Thuộc giới hạn của từng kiểu số (mục Độ phức tạp) và các quy tắc tính toán của chúng (mục Tính đúng đắn).
3. Thuộc năm bẫy ở mục Lỗi thường gặp, tới mức nhìn code là thấy.
4. Viết được khung chạy thử không cần IDE: `class Solution` như LeetCode, cộng một `class Main` tự gọi thử.
5. Không đổi ngôn ngữ giữa chừng.

```java
public class Main {                      // added only to run it locally
    public static void main(String[] args) {
        int[] nums = {1000000000, 1000000000, 1000000000};
        long got = new Solution().sum(nums);
        System.out.println(got == 3000000000L ? "OK" : "WRONG " + got);
    }
}

class Solution {                         // LeetCode needs only this class
    public long sum(int[] nums) {
        long total = 0;                  // long: the total can exceed 2.1·10⁹
        for (int x : nums) total += x;
        return total;
    }
}
```

Lưu thành `Main.java`, chạy `javac -encoding UTF-8 Main.java` rồi `java Main`, in ra `OK`. Cờ `-encoding UTF-8` cần khi file có ký tự ngoài ASCII (ở đây là `·` trong comment): JDK 17 trên Windows mặc định đọc file theo bảng mã của hệ điều hành và báo `unmappable character`.

## Tính đúng đắn {#correctness}

Code đúng phải dựa trên đúng ngữ nghĩa của ngôn ngữ, không dựa trên trực giác toán học. Các quy tắc dưới đây lấy từ The Java Language Specification (JLS), Java SE 17; mỗi bẫy ở mục Lỗi thường gặp là hệ quả trực tiếp của một quy tắc.

- **Số nguyên quấn vòng (JLS §4.2.2, §15.17.1, §15.18.2).** `int` là số 32-bit dạng two's complement. Phép cộng, nhân không báo overflow; kết quả là 32 bit thấp của kết quả toán học. Vì vậy `2000000000 + 1000000000` ra `-1294967296`, và `-Integer.MIN_VALUE` lại bằng `Integer.MIN_VALUE`.
- **Kiểu của phép tính quyết định bởi toán hạng, không bởi biến nhận (JLS §5.6).** `long x = a * b` với `a`, `b` kiểu `int` thì phép nhân làm trên `int` rồi mới mở rộng sang `long`: overflow đã xảy ra. `(long) a * b` ép một toán hạng nên phép nhân làm trên `long`.
- **Chia làm tròn về 0, `%` mang dấu số bị chia (JLS §15.17.2, §15.17.3).** Luôn có `(a / b) * b + (a % b) == a`. Với `a = -7`, `b = 3`: `-7 / 3 == -2`, `-7 % 3 == -1`. Muốn số dư trong `[0, k)` thì `((x % k) + k) % k` hoặc `Math.floorMod(x, k)`.
- **`char` là số (JLS §5.6).** Trong `7 + '0'`, `'0'` được nâng lên `int` (mã 48): kết quả là `int` 55, không phải ký tự `'7'`.
- **`==` trên object so reference (JLS §15.21.3), và boxing chỉ chắc chắn dùng chung object cho `-128..127` (JLS §5.1.7).** Hai `Integer` cùng bằng 127 so `==` ra `true` vì cùng một object trong cache; cùng bằng 128 thì với cấu hình mặc định là hai object khác nhau, ra `false`. `String` cũng vậy. So giá trị phải dùng `.equals()`.
- **Overload chọn bản không cần boxing trước (JLS §15.12.2).** `List<Integer>` có `remove(int index)` và `remove(Object o)`. Gọi `list.remove(1)` với `1` là `int` thì bản `remove(int)` khớp ngay không cần boxing, nên được chọn: xoá theo **index**.

## Độ phức tạp {#complexity}

Với ngôn ngữ, "chi phí" cần thuộc là **giới hạn của từng kiểu số**: nó quyết định khi nào phải dùng `long`.

| Kiểu | Bit | Range | Ước lượng nhanh |
| --- | --- | --- | --- |
| `int` | 32 | `-2147483648` tới `2147483647` | khoảng ±2.1·10⁹ |
| `long` | 64 | tới `9223372036854775807` | khoảng ±9.2·10¹⁸ |
| `char` | 16 | `0` tới `65535` | mã UTF-16 |
| `double` | 64 | số nguyên chính xác tới `2⁵³ ≈ 9·10¹⁵` | `0.1 + 0.2` ra `0.30000000000000004` |

Quy tắc dùng: ước lượng giá trị lớn nhất của mỗi biến cộng dồn hay tích từ constraints. Tổng của `n = 10⁵` số, mỗi số tới 10⁹, có thể tới 10¹⁴: cần `long`. Tích hai số tới 10⁹ là 10¹⁸: vừa `long`, nhưng tích ba số thì không, phải lấy modulo giữa chừng. Không ước lượng được thì dùng `Math.addExact`, `Math.multiplyExact`: chúng throw `ArithmeticException` thay vì quấn vòng.

## Nhận diện và phân biệt {#recognition}

| Thấy trong code | Tự hỏi ngay |
| --- | --- |
| `int sum`, `int product`, `a * b` | Kết quả có vượt 2.1·10⁹ không? Cần `long` hay `(long) a * b`? |
| `(lo + hi) / 2` | `lo + hi` có vượt `int` không? Viết `lo + (hi - lo) / 2` |
| `x % k` với `x` có thể âm | Cần số dư không âm? Dùng `Math.floorMod` |
| `==` giữa hai `Integer`, hai `String` | Đang so object hay so giá trị? Dùng `.equals()` |
| `map.get(key) + 1` | Key chưa có thì `get` trả `null`: dùng `getOrDefault(key, 0)` |
| `char` cộng một số rồi đưa vào `append` | Muốn ký tự hay số? Ép `(char)` |
| `list.remove(x)` với `List<Integer>` | Xoá theo index hay theo giá trị? |

| Ngôn ngữ | Khi nào hợp lý |
| --- | --- |
| Java | Ứng tuyển backend Java: người phỏng vấn đọc quen, đúng ngôn ngữ dùng hằng ngày |
| Python | Code ngắn nhất, không overflow; hợp khi vị trí không gắn với ngôn ngữ nào |
| C++ | Nhanh nhất, STL mạnh; hợp với competitive programming, nhiều bẫy undefined behavior |

## Lỗi thường gặp {#pitfalls}

Mỗi dòng dưới đây compile được, chạy không báo lỗi, nhưng ra kết quả sai.

- **`long x = a * b` ra 1410065408 với `a = b = 100000`.** Nguyên nhân: nhân trên `int` rồi mới gán. Sửa: `(long) a * b`, ra 10000000000. Cùng họ: `(lo + hi) / 2` với `lo = 2·10⁹`, `hi = 2.1·10⁹` ra `-97483648`; sửa `lo + (hi - lo) / 2` (First Bad Version).
- **Hai `Integer` bằng 128 so `==` ra `false`.** Nguyên nhân: `==` so reference, cache chỉ chắc chắn cho `-128..127`. Sửa: `.equals()` (hay gặp khi so hai giá trị lấy từ `HashMap`, như Minimum Window Substring).
- **Số dư âm.** Nguyên nhân: `-7 % 3 == -1`. Sửa: `((x % k) + k) % k`, ra 2 (Subarray Sums Divisible by K).
- **`sb.append(7 + '0')` thêm `"55"` chứ không phải `'7'`.** Nguyên nhân: `char` cộng số ra `int`. Sửa: `sb.append((char) (7 + '0'))` (Multiply Strings).
- **`list.remove(1)` trên `[10, 20, 30, 1]` xoá số 20.** Nguyên nhân: overload `remove(int index)` được chọn. Sửa: `list.remove(Integer.valueOf(1))` để xoá giá trị 1 (Insert Delete GetRandom O(1)).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao đổi ngôn ngữ giữa chừng lại tốn thời gian, dù thuật toán vẫn như cũ?
- Vì thuật toán phải viết lại từ đầu
- Vì mỗi ngôn ngữ có bộ API và bộ bẫy riêng, và phải học lại chúng *
- Vì ngôn ngữ mới chạy chậm hơn
- Vì người phỏng vấn không cho đổi
why: Thuật toán không phụ thuộc ngôn ngữ; phần tốn thời gian là tra API và tìm những lỗi như overflow âm thầm, mà mỗi ngôn ngữ một kiểu.
q: `int a = 100000, b = 100000; long x = a * b;` thì `x` bằng bao nhiêu?
- 10000000000
- 1410065408 *
- Lỗi compile
- `ArithmeticException`
why: Kiểu của phép nhân do toán hạng quyết định: nhân trên `int`, quấn vòng, rồi mới mở rộng sang `long`. Sửa: `(long) a * b`.
q: `Integer p = 128, q = 128;` thì `p == q` ra gì với cấu hình mặc định?
- `true`, vì cùng giá trị
- `false`, vì `==` so reference và 128 nằm ngoài cache `-128..127` *
- Lỗi compile
- `NullPointerException`
why: Boxing chỉ chắc chắn dùng chung object cho `-128..127`. Với 127 thì `==` ra `true`, dễ làm test nhỏ qua mà test lớn sai. Dùng `.equals()`.
q: `-7 % 3` trong Java bằng bao nhiêu?
- 2
- -1 *
- 1
- -2
why: `%` mang dấu số bị chia, vì phép chia làm tròn về 0: `-7 / 3 == -2` và `(-2)·3 + (-1) == -7`. Muốn 2 thì `Math.floorMod(-7, 3)`.
q: `List<Integer> list = [10, 20, 30, 1]`, gọi `list.remove(1)`. List còn lại là gì?
- `[10, 20, 30]`
- `[10, 30, 1]` *
- `[20, 30, 1]`
- Lỗi compile vì mơ hồ
why: Với đối số `int`, bản `remove(int index)` khớp không cần boxing nên được chọn: xoá phần tử ở index 1.
```

# Thực hành {#practice}

## Tài liệu tham khảo {#references}

- [The Java Language Specification, Java SE 17 Edition](https://docs.oracle.com/javase/specs/jls/se17/html/index.html): §4.2.2 "Integer Operations", §5.1.7 "Boxing Conversion", §5.6 (numeric promotion), §15.12.2 (chọn overload), §15.17 "Multiplicative Operators" (§15.17.2 chia, §15.17.3 lấy dư), §15.21.3 "Reference Equality Operators == and !=".
- Bloch, Effective Java (3rd ed.), Item 61 "Prefer primitive types to boxed primitives": bẫy `==` trên `Integer` và `NullPointerException` khi unboxing.
- [dev.java: Learn Java](https://dev.java/learn/): tài liệu chính thức để học và ôn ngôn ngữ.
- [CS50x (Harvard)](https://cs50.harvard.edu/x/): nền tảng lập trình, cho người mới.
- [Python docs: The Python Tutorial](https://docs.python.org/3/tutorial/): nếu chọn Python thay vì Java.
