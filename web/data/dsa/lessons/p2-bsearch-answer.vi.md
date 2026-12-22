# Lý thuyết {#theory}

## Bài toán {#problem}

Nhiều bài không cho array nào để tìm, mà hỏi **giá trị nhỏ nhất** (hay lớn nhất) của một đại lượng sao cho việc làm được: tốc độ nhỏ nhất, sức chứa nhỏ nhất, số ngày ít nhất. Phát biểu tổng quát:

- **Input:** một range số nguyên `[L, H]` chắc chắn chứa đáp án, và một **predicate** `ok(x)` ("với giá trị `x` thì có làm xong không?") tính được trong thời gian `C`, thường là một vòng lặp O(n).
- **Điều kiện:** `ok` **monotonic**: `ok(x)` đúng thì `ok(x + 1)` cũng đúng. Thêm nữa `ok(H)` đúng.
- **Output:** `x* = min { x ∈ [L, H] : ok(x) }`.

Ký hiệu dùng suốt bài: `lo`, `hi` là hai đầu của đoạn còn nghi ngờ, `mid` là giá trị đang thử, `n` là kích thước input của `ok`.

**Ví dụ (Koko Eating Bananas):** các pile chuối `[3, 6, 7, 11]`, `h = 8` giờ. Với tốc độ `k` quả mỗi giờ, mỗi giờ Koko ăn tối đa `k` quả từ **một** pile; pile `p` quả tốn `⌈p / k⌉` giờ. `ok(k)`: tổng số giờ `≤ 8`. Đáp án `k* = 4`.

## Ý tưởng {#idea}

**Brute force:** thử `x = L, L + 1, …` tới giá trị đầu tiên `ok(x)` đúng: O((H − L)·C). Với pile tới 10⁹ quả và 10⁴ pile: tới 10⁹ giá trị × 10⁴ phép = 10¹³ phép, hơn một ngày với ước lượng 10⁸ phép mỗi giây.

**Quan sát then chốt:** vì `ok` monotonic, hàng giá trị `ok(L), ok(L+1), …, ok(H)` luôn có dạng **toàn F rồi toàn T**. Đáp án là chữ T đầu tiên, và một lần thử `ok(mid)` cho biết nửa nào chứa nó. Đó đúng là Binary Search trên array, chỉ khác là không có array: mỗi ô được **tính** bằng `ok` khi cần.

```text
k:          1   2   3   4   5   6   7   8   9   10  11
số giờ:     27  15  10  8   8   6   5   5   5   5   4
≤ 8 giờ?    F   F   F   T   T   T   T   T   T   T   T
```

Binary Search chỉ tính 4 ô của hàng này thay vì 11:

```viz
scene: binary-search-answer
input: 3, 6, 7, 11
h: 8
```

## Thuật toán {#algorithm}

1. Chọn `lo = L`, `hi = H` sao cho đáp án chắc chắn nằm trong `[lo, hi]` và `ok(hi)` đúng.
2. Khi `lo < hi`: `mid = lo + (hi − lo) / 2`. Nếu `ok(mid)` thì `hi = mid` (mid có thể là đáp án, giữ nó); ngược lại `lo = mid + 1`.
3. Trả về `lo` (lúc này `lo = hi`).

```java
// Koko: smallest speed k that finishes all piles within h hours
int minEatingSpeed(int[] piles, int h) {
    int lo = 1, hi = 0;
    for (int p : piles) hi = Math.max(hi, p);  // at speed max(piles) every pile takes 1 hour
    while (lo < hi) {                          // the answer is always in [lo, hi]
        int mid = lo + (hi - lo) / 2;          // lo <= mid < hi
        if (ok(piles, h, mid)) hi = mid;       // mid works: answer is mid or smaller
        else lo = mid + 1;                     // mid fails: so does every speed below it
    }
    return lo;
}

// Can every pile be eaten within h hours at speed k? One O(n) pass
boolean ok(int[] piles, int h, int k) {
    long hours = 0;                            // up to 10^4 piles * 10^9 hours: needs long
    for (int p : piles) hours += (p + k - 1) / k;  // ceil(p / k)
    return hours <= h;
}
```

**Chiều ngược lại: lớn nhất làm được.** Khi đề hỏi giá trị **lớn nhất** (cụm "maximize the minimum"), predicate đi theo chiều ngược: `ok(x)` đúng thì `ok(x − 1)` cũng đúng, hàng giá trị là **T…T F…F**. Có hai cách tương đương: tìm `x` nhỏ nhất **không** làm được rồi trừ 1; hoặc tìm chữ T cuối cùng với `mid` **làm tròn lên**:

```java
// Largest x in [lo, hi] with ok(x) true; ok is true...true false...false and ok(lo) is true
while (lo < hi) {
    int mid = lo + (hi - lo + 1) / 2;   // rounds up, so lo < mid <= hi
    if (ok(mid)) lo = mid;
    else hi = mid - 1;
}
```

Ví dụ: cắt các sợi dây dài `[4, 7, 9]` thành ít nhất 5 đoạn dài bằng nhau (độ dài nguyên), đoạn dài nhất có thể là bao nhiêu? Với độ dài `L`, số đoạn là tổng `⌊dây / L⌋`:

```text
L:           1   2   3   4   5
số đoạn:     20  9   6   4   2
≥ 5 đoạn?    T   T   T   F   F
```

Chữ T cuối cùng là `L = 3`.

## Tính đúng đắn {#correctness}

**Bất biến:** đáp án `x*` luôn nằm trong `[lo, hi]`. Nói cách khác: `ok(hi)` đúng, và mọi `x < lo` có `ok(x)` sai.

- **Khởi tạo:** `ok(H)` đúng theo cách chọn `H`; không có `x < L` nào cần xét.
- **Duy trì:** khi `lo < hi`, `mid = lo + ⌊(hi − lo)/2⌋` thỏa `lo ≤ mid < hi`.
  - `ok(mid)` đúng: `x* ≤ mid`, gán `hi = mid` giữ `ok(hi)` đúng.
  - `ok(mid)` sai: theo tính monotonic, `ok(x)` sai với mọi `x ≤ mid`, nên gán `lo = mid + 1` giữ "mọi `x < lo` đều sai".
- **Kết thúc:** mỗi vòng, độ dài `hi − lo` giảm ngặt (`hi = mid < hi` hoặc `lo = mid + 1 > lo`), nên vòng lặp dừng với `lo = hi`. Khi đó `ok(lo)` đúng và mọi giá trị nhỏ hơn đều sai: `lo = x*`.

**Vì sao `mid` phải làm tròn xuống ở bản "nhỏ nhất":** nếu `hi = lo + 1` mà `mid = hi`, nhánh `hi = mid` không làm đoạn ngắn lại, vòng lặp chạy mãi. Bản "lớn nhất" gán `lo = mid`, nên ngược lại phải làm tròn lên.

**Monotonic phải được chứng minh, không đoán.** Với Koko: `⌈p / k⌉` không tăng khi `k` tăng, nên tổng số giờ không tăng, và `ok(k) ⇒ ok(k + 1)`. Không chứng minh được tính monotonic thì không dùng được pattern này.

## Độ phức tạp {#complexity}

Mỗi vòng lặp chia đôi độ dài của `[lo, hi]`, nên có `⌈log₂(H − L + 1)⌉` vòng, mỗi vòng một lần gọi `ok`:

- **Time:** O(C · log(H − L)), thường là O(n · log(range)).
- **Space:** O(1) ngoài input.

| Cách | Số lần gọi `ok` với range 10⁹ | Tổng số phép với `n = 10⁴` |
| --- | --- | --- |
| Thử lần lượt | tới 10⁹ | tới 10¹³ |
| Binary Search trên đáp án | 30 | 3·10⁵ |

Tổng số giờ ở `k = 1` có thể tới `10⁴ · 10⁹ = 10¹³`, vượt `int` (khoảng 2.1·10⁹): biến cộng dồn trong `ok` phải là `long`.

## Các dạng {#variants}

### Nhỏ nhất làm được: tốc độ, sức chứa {#min-feasible}

**Dấu hiệu:** "minimum speed / capacity / largest sum", "minimize the maximum", có giới hạn số giờ, số ngày, số phần.

**Khác template:** chỉ khác `ok` và hai biên. `ok(cap)` thường là một vòng **greedy**: dồn phần tử vào nhóm hiện tại, vượt `cap` thì mở nhóm mới, rồi so số nhóm với giới hạn.

Capacity To Ship Packages Within D Days: kiện `[3, 2, 2, 4, 1, 4]` chở đúng thứ tự trong 3 ngày. `lo = 4` (kiện nặng nhất phải lên được thuyền), `hi = 16` (tổng: một ngày chở hết).

```java
int days = 1, load = 0;
for (int w : weights) {
    if (load + w > cap) { days++; load = 0; }   // start a new day
    load += w;
}
return days <= limit;
```

```text
cap = 5:  [3, 2] [2] [4, 1] [4]     → 4 ngày > 3: F
cap = 6:  [3, 2] [2, 4] [1, 4]      → 3 ngày ≤ 3: T
```

Đáp án 6. Split Array Largest Sum dùng đúng `ok` này: chia array thành `k` subarray liên tiếp sao cho tổng lớn nhất nhỏ nhất có thể; `[7, 2, 5, 10, 8]`, `k = 2` → 18 (`[7, 2, 5] [10, 8]`).

### Đáp án là thời gian {#min-time}

**Dấu hiệu:** "minimum number of days / time", nhiều máy hay nhiều bông hoa cùng chạy song song theo thời gian.

**Khác template:** `ok(t)` hỏi "tới thời điểm `t` đã đủ chưa?"; càng nhiều thời gian càng dễ đủ. `hi` là thời gian của cách chậm mà chắc chắn đủ.

Minimum Time Required: hai máy, một máy làm xong một món mỗi 2 ngày, máy kia mỗi 3 ngày; cần 5 món. Tới ngày `t` làm được `⌊t/2⌋ + ⌊t/3⌋` món; `hi` = máy nhanh nhất làm một mình = `2 · 5 = 10`.

```text
t (ngày):        1   2   3   4   5   6   7
⌊t/2⌋+⌊t/3⌋:     0   1   2   3   3   5   5
≥ 5 món?         F   F   F   F   F   T   T   → 6
```

Minimum Number of Days to Make m Bouquets: `ok(day)` đi một lượt, đếm các bông đã nở **liền nhau**; đủ `k` bông thì được một bó và đếm lại từ 0. Nếu `m · k > n` thì không bao giờ đủ hoa: trả −1 trước khi tìm. `bloomDay = [7, 7, 7, 7, 12, 7, 7]`, `m = 2`, `k = 3`: ngày 7 chỉ được 1 bó (bông ở index 4 chưa nở cắt đôi dãy), ngày 12 được 2 bó → đáp án 12.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Hỏi giá trị nhỏ nhất (lớn nhất) của tốc độ, sức chứa, thời gian, tổng | Ứng viên: Binary Search trên đáp án |
| Cho trước `x` thì kiểm tra "làm được không" dễ hơn nhiều so với tính thẳng | Viết `ok(x)`, thường greedy O(n) |
| Tăng `x` không bao giờ làm việc khó hơn | Monotonic: dùng được |
| "Minimize the maximum" hay "maximize the minimum" | Gần như chắc chắn là pattern này |
| Range đáp án tới 10⁹ trong khi `n` vừa phải | O(n log range) chạy thoải mái |

| Dễ nhầm với | Khi nào dùng cái nào |
| --- | --- |
| Binary Search trên array (p2-bsearch) | Có sorted array và tìm vị trí trong nó: Binary Search trên index. Không có array, đáp án là một **giá trị** trong một range: Binary Search trên đáp án, mỗi bước gọi `ok` |
| Greedy hay DP tính thẳng | Nếu `ok` không monotonic (tăng `x` có lúc làm việc khó hơn), Binary Search cho kết quả sai; phải tính thẳng đáp án bằng greedy hay DP |

## Lỗi thường gặp {#pitfalls}

- **Trả về giá trị không làm được.** Nguyên nhân: `hi` quá nhỏ, `ok(hi)` sai, bất biến hỏng ngay từ đầu. Sửa: chọn `hi` là giá trị chắc chắn làm được (pile lớn nhất, tổng các kiện, máy nhanh nhất làm một mình).
- **Số giờ âm, kết quả sai với input lớn.** Nguyên nhân: cộng dồn trong `ok` bằng `int`; tổng tới 10¹³. Sửa: dùng `long` (Koko Eating Bananas).
- **Vòng lặp không dừng.** Nguyên nhân: dùng `lo = mid` với `mid` làm tròn xuống, hoặc `hi = mid` với `mid` làm tròn lên. Sửa: bản "nhỏ nhất" dùng `hi = mid`, `lo = mid + 1`, `mid` làm tròn xuống; bản "lớn nhất" ngược lại.
- **`ok` trả đúng với sức chứa nhỏ hơn kiện nặng nhất.** Nguyên nhân: `lo = 1` và vòng greedy không kiểm tra một kiện đơn lẻ vượt `cap`. Sửa: bắt đầu `lo` từ kiện nặng nhất (Capacity To Ship Packages Within D Days).
- **Không trả −1 khi không thể.** Nguyên nhân: quên trường hợp không giá trị nào làm được; `m · k` còn có thể overflow `int`. Sửa: kiểm tra `(long) m * k > n` trước (Minimum Number of Days to Make m Bouquets).

## Tự kiểm tra {#self-check}

```quiz
q: Ở bài Koko, `ok(6)` đúng. Vì sao bỏ được mọi tốc độ từ 7 tới 11 mà không cần thử?
- Vì tốc độ lớn hơn 6 thì ăn không hết
- Vì chúng cũng làm được, nhưng lớn hơn 6 nên không thể là đáp án **nhỏ nhất** *
- Vì Binary Search luôn bỏ nửa bên phải
- Vì 6 là trung bình của các pile
why: Monotonic: tốc độ 6 đủ thì mọi tốc độ lớn hơn cũng đủ. Đáp án nhỏ nhất là 6 hoặc nhỏ hơn, nên `hi = 6`, giữ 6.
q: Bất biến chính xác của template "nhỏ nhất làm được" là gì?
- `lo` luôn làm được
- `ok(hi)` đúng và mọi `x < lo` có `ok(x)` sai *
- `mid` luôn là đáp án
- `hi − lo` giảm một nửa mỗi vòng, nên `lo` là đáp án
why: Nhờ bất biến này, khi `lo = hi` thì `lo` làm được và mọi giá trị nhỏ hơn đều không: `lo` là đáp án.
q: Pattern này dùng được khi nào?
- Khi input đã sorted
- Khi `ok(x)` đúng kéo theo `ok(x + 1)` đúng (hoặc chiều ngược lại với bài "lớn nhất") *
- Khi `ok(x)` chạy trong O(1)
- Khi range đáp án nhỏ hơn `n`
why: Monotonic làm hàng giá trị có dạng F…F T…T, nên một lần thử `ok(mid)` loại được cả nửa range. Input không cần sorted.
q: Range đáp án là `[1, 10⁹]`, `ok` tốn O(n) với `n = 10⁴`. Tổng số phép khoảng bao nhiêu?
- 10⁴
- 3·10⁵ *
- 10⁹
- 10¹³
why: `⌈log₂ 10⁹⌉ = 30` lần gọi `ok`, mỗi lần 10⁴ phép. Thử lần lượt mới là 10¹³.
q: Bài chở hàng: vì sao `lo` bắt đầu từ kiện nặng nhất, còn `hi` là tổng mọi kiện?
- Để range đối xứng
- Sức chứa nhỏ hơn kiện nặng nhất không chở được kiện đó; sức chứa bằng tổng thì một ngày chở hết, chắc chắn làm được *
- Vì đề bắt buộc như vậy
- Để `mid` luôn chẵn
why: Hai biên này giữ bất biến: mọi giá trị dưới `lo` đều sai, và `ok(hi)` đúng.
q: Đề hỏi độ dài **lớn nhất** `L` để cắt được ít nhất 5 đoạn. Viết vòng lặp tìm chữ T cuối cùng thế nào?
- `mid = lo + (hi - lo) / 2`; đúng thì `hi = mid`, sai thì `lo = mid + 1`
- `mid = lo + (hi - lo + 1) / 2`; đúng thì `lo = mid`, sai thì `hi = mid - 1` *
- `mid = lo + (hi - lo) / 2`; đúng thì `lo = mid`, sai thì `hi = mid - 1`
- Không dùng được Binary Search vì predicate giảm dần
why: Hàng giá trị là T…T F…F. Gán `lo = mid` thì `mid` phải làm tròn lên, nếu không với `hi = lo + 1` vòng lặp chạy mãi.
```

# Thực hành {#practice}

## Bài mẫu: Koko Eating Bananas {#worked-example}

**Đề (tóm tắt):** có `n` pile chuối và `h` giờ (`h ≥ n`). Mỗi giờ Koko chọn một pile và ăn tối đa `k` quả từ pile đó. Tìm tốc độ `k` nhỏ nhất để ăn hết trong `h` giờ.

**Phân tích.** Hỏi giá trị **nhỏ nhất** của một tốc độ, có giới hạn số giờ: dạng "Nhỏ nhất làm được". Với `k` cho trước, đếm số giờ là một vòng O(n): `ok(k) = Σ⌈p / k⌉ ≤ h`. Monotonic: `⌈p / k⌉` không tăng khi `k` tăng. Biên: `lo = 1`; `hi = max(piles)` vì khi đó mỗi pile tốn đúng 1 giờ, tổng `n ≤ h` giờ.

**Dry run** với `piles = [3, 6, 7, 11]`, `h = 8`:

```text
bước  lo  mid  hi   số giờ ở tốc độ mid      quyết định
1     1   6    11   1+1+2+2 = 6 ≤ 8          T → hi = 6
2     1   3    6    1+2+3+4 = 10 > 8         F → lo = 4
3     4   5    6    1+2+2+3 = 8 ≤ 8          T → hi = 5
4     4   4    5    1+2+2+3 = 8 ≤ 8          T → hi = 4
dừng  4        4                             đáp án 4
```

**Code:**

```java
class Solution {
    public int minEatingSpeed(int[] piles, int h) {
        int lo = 1, hi = 0;
        for (int p : piles) hi = Math.max(hi, p);
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (hours(piles, mid) <= h) hi = mid;
            else lo = mid + 1;
        }
        return lo;
    }

    private long hours(int[] piles, int k) {
        long total = 0;
        for (int p : piles) total += (p + k - 1) / k;
        return total;
    }
}
```

**Độ phức tạp:** O(n · log max(piles)) time: với pile tới 10⁹ là khoảng 30 lần gọi `hours`. O(1) space.

**Edge case:** `h = n` (mỗi pile đúng 1 giờ, đáp án là `max(piles)`: `[30, 11, 23, 4, 20]`, `h = 5` → 30); `h` rất lớn (đáp án 1); pile tới 10⁹ (`p + k − 1` vẫn vừa `int`, nhưng tổng số giờ cần `long`).

## Luyện template {#template-drill}

```parsons
title: Binary search on the answer
---
int minEatingSpeed(int[] piles, int h) {
    int lo = 1, hi = 0;
    for (int p : piles) hi = Math.max(hi, p);       // @key
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (ok(piles, h, mid)) hi = mid;            // @key
        else lo = mid + 1;                          // @key
    }
    return lo;
}
boolean ok(int[] piles, int h, int k) {
    long hours = 0;
    for (int p : piles) hours += (p + k - 1) / k;   // @key
    return hours <= h;
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, Introduction to Algorithms (CLRS, 3rd ed.): bài tập 2.3-5 (Binary Search và chi phí Θ(log n) worst case); chương 2 "Getting Started" cho cách chứng minh bằng loop invariant.
- [cp-algorithms: Binary search](https://cp-algorithms.com/num_methods/binary_search.html): Binary Search trên một predicate bất kỳ, không chỉ trên array.
- [USACO Guide: Binary Search](https://usaco.guide/silver/binary-search): Binary Search trên đáp án, kèm bài luyện.
