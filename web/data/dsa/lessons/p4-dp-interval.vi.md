# Lý thuyết {#theory}

## Bài toán {#problem}

**Mô hình.** Một dãy phần tử nằm giữa các **điểm biên** `p[0..n]`; interval `(i, j)` với `0 ≤ i < j ≤ n` là phần nằm giữa điểm biên `i` và điểm biên `j`. Phải làm một loạt thao tác trên dãy (nhân, cắt, gộp, làm nổ, chia), mà **thứ tự** làm quyết định tổng chi phí. Interval DP lưu đáp án tốt nhất của từng interval vào ô `dp[i][j]`, ghép từ hai interval ngắn hơn ở hai bên một **điểm chia** `k` (`i < k < j`):

```text
dp[i][j] = min over i < k < j of ( dp[i][k] + dp[k][j] + w(i, k, j) )
```

trong đó `w(i, k, j)` là chi phí của thao tác nối hai nửa, chỉ phụ thuộc vào các điểm biên `i`, `k`, `j`.

**Bài toán đại diện: Matrix-Chain Multiplication.**

- Input: `n` matrix `A_1, ..., A_n`, matrix `A_t` có kích thước `p[t-1] × p[t]`; `1 ≤ n ≤ 500`.
- Nhân một matrix `a × b` với một matrix `b × c` tốn `a · b · c` phép nhân số.
- Output: số phép nhân số ít nhất để tính tích `A_1 A_2 ... A_n`, trên mọi cách đặt ngoặc.
- `dp[i][j]` = chi phí ít nhất để tính tích các matrix `A_{i+1} ... A_j` (các matrix nằm giữa điểm biên `i` và `j`). Đáp án là `dp[0][n]`.

Ví dụ: `p = [2, 3, 4, 5]`, tức `A_1` là 2 × 3, `A_2` là 3 × 4, `A_3` là 4 × 5. `(A_1 A_2) A_3` tốn `2·3·4 + 2·4·5 = 24 + 40 = 64`; `A_1 (A_2 A_3)` tốn `3·4·5 + 2·3·5 = 60 + 30 = 90`. Đáp án 64.

## Ý tưởng {#idea}

**Brute force.** Thử mọi cách đặt ngoặc. Số cách đặt ngoặc cho `n` matrix là số Catalan `C_{n-1}`: 4862 cách với 10 matrix, 1 767 263 190 cách với 20 matrix. Bài cắt que có `m` vị trí cắt thì có `m!` thứ tự cắt: 20 vị trí là khoảng 2,4·10¹⁸.

**Phần bị lặp.** Mọi cách đặt ngoặc có phép nhân cuối cùng tách ở `k` đều phải tính tích `A_{i+1..k}` và tích `A_{k+1..j}`; brute force tính lại hai tích đó cho từng cách đặt ngoặc bên trong. Nhưng chỉ có khoảng `n²/2` interval khác nhau.

**Quan sát then chốt.** Chọn đúng **ý nghĩa của `k`** để hai nửa **độc lập** với nhau: chọn `k` là chỗ của phép nhân **cuối cùng**. Khi đó tích bên trái và tích bên phải được tính riêng, cách tính bên này không đổi chi phí bên kia, và phép nhân cuối tốn `p[i] · p[k] · p[j]` bất kể hai bên được tính thế nào. Vậy mỗi interval chỉ cần thử mọi `k` và lấy đáp án của hai interval ngắn hơn đã lưu.

Với `p = [2, 3, 4, 5]`:

```text
dp[0][2] = A_1 A_2 = 2·3·4 = 24
dp[1][3] = A_2 A_3 = 3·4·5 = 60

dp[0][3]:  k = 1:  dp[0][1] + dp[1][3] + 2·3·5 = 0 + 60 + 30 = 90
           k = 2:  dp[0][2] + dp[2][3] + 2·4·5 = 24 + 0 + 40 = 64   → 64
```

## Thuật toán {#algorithm}

1. Đặt các điểm biên vào array `p[0..n]` (thêm điểm đầu và điểm cuối nếu đề chưa có, sort nếu cần).
2. Base case: interval chỉ chứa một phần tử, `dp[i][i+1] = 0` (không còn gì để làm).
3. Duyệt **độ dài** `len = j - i` từ 2 tới `n`; với mỗi `i`, đặt `j = i + len` và thử mọi `k` với `i < k < j`.
4. `dp[i][j]` = min (hoặc max) của `dp[i][k] + dp[k][j] + w(i, k, j)`.
5. Trả về `dp[0][n]`.

```java
int matrixChain(int[] p) {               // matrix t has size p[t-1] x p[t], t = 1..n
    int n = p.length - 1;
    int[][] dp = new int[n + 1][n + 1];         // dp[i][i+1] = 0: a single matrix
    for (int len = 2; len <= n; len++)          // shorter intervals first
        for (int i = 0; i + len <= n; i++) {
            int j = i + len;
            dp[i][j] = Integer.MAX_VALUE;
            for (int k = i + 1; k < j; k++)     // k = where the last multiplication splits
                dp[i][j] = Math.min(dp[i][j], dp[i][k] + dp[k][j] + p[i] * p[k] * p[j]);
        }
    return dp[0][n];
}
```

## Tính đúng đắn {#correctness}

**Trạng thái.** `dp[i][j]` với `0 ≤ i < j ≤ n`: chi phí ít nhất để xử lý xong mọi phần tử nằm giữa điểm biên `i` và `j`, coi đoạn đó như đứng riêng.

**Base case.** `dp[i][i+1] = 0`: một matrix không cần nhân (một khúc que không còn vị trí cắt bên trong).

**Công thức truy hồi.** `dp[i][j] = min_{i<k<j} (dp[i][k] + dp[k][j] + w(i, k, j))`, với `w(i, k, j) = p[i]·p[k]·p[j]` ở bài nhân matrix.

**Optimal substructure.** Xét một cách đặt ngoặc tối ưu cho `A_{i+1..j}`; phép nhân cuối của nó tách ở một `k` nào đó, nên chi phí của nó là (chi phí tính `A_{i+1..k}`) + (chi phí tính `A_{k+1..j}`) + `p[i]·p[k]·p[j]`. Nếu phần bên trái không tối ưu, thay nó bằng cách tính rẻ hơn sẽ được cách đặt ngoặc rẻ hơn cho cả đoạn, vì hai nửa không ảnh hưởng nhau và số hạng cuối không đổi: mâu thuẫn. Tương tự với bên phải. Vậy với `k` đó, chi phí tối ưu là `dp[i][k] + dp[k][j] + w`. Mọi cách đặt ngoặc đều có phép nhân cuối ở **một** `k` nào đó trong `(i, j)`, và thuật toán thử mọi `k`, nên không bỏ sót đáp án.

**Quy tắc chọn `k`.** Lập luận trên chỉ đúng khi hai nửa **độc lập**. Ở bài cắt que, `k` là nhát cắt **đầu tiên**: sau nhát đó, hai khúc không bao giờ ảnh hưởng độ dài của nhau. Ở Burst Balloons, `k` là quả nổ **cuối cùng**: chọn quả nổ đầu tiên thì hai hàng xóm của nó thành kề nhau, hai nửa dính vào nhau.

**Thứ tự tính.** `dp[i][j]` đọc `dp[i][k]` và `dp[k][j]`, cả hai **ngắn hơn** `(i, j)`. Duyệt theo độ dài tăng dần thì chúng luôn có trước. Duyệt `i` tăng dần (theo hàng) thì sai: tính `dp[0][3]` cần `dp[1][3]` của hàng 1, chưa tính tới; với `p = [2, 3, 4, 5]` cách điền đó ra 30 thay vì 64. Duyệt `i` giảm dần, `j` tăng dần cũng đúng.

**Kết thúc.** Quy nạp theo độ dài: mọi ô đúng, đáp án là `dp[0][n]`.

## Độ phức tạp {#complexity}

- **Time.** Có `n(n + 1)/2` interval; interval độ dài `len` thử `len - 1` điểm chia. Tổng cộng khoảng `n³/6` bước: Θ(n³). Với `n = 500` là khoảng 2·10⁷.
- **Space.** Θ(n²) cho bảng. Không giảm được như DP trên prefix, vì một interval đọc interval ở nhiều độ dài khác nhau.
- **Tối ưu thêm.** Khi chi phí thoả một số điều kiện (quadrangle inequality), Knuth's optimization giới hạn điểm chia tốt nhất trong một khoảng hẹp và đưa time về O(n²). Ít khi cần trong phỏng vấn.

| Cách | Time | Space | n = 20 |
| --- | --- | --- | --- |
| Brute force: mọi cách đặt ngoặc | Catalan `C_{n-1}`, tăng theo hàm mũ | O(n) | 1 767 263 190 cách |
| Brute force: mọi thứ tự cắt | O(m!) | O(m) | khoảng 2,4·10¹⁸ thứ tự |
| Interval DP | Θ(n³) | Θ(n²) | khoảng 1 330 bước |

## Các dạng {#variants}

### Điểm chia: thao tác đầu tiên hay phép ghép cuối cùng {#split-point}

- **Dấu hiệu:** cắt que, chia đa giác thành tam giác, ghép các phần tử **kề nhau** thành cây hay thành một đống; chi phí của một bước phụ thuộc vào hai đầu của đoạn đang xét (độ dài khúc, tích hai đầu).
- **Khác template:** chỉ đổi `w(i, k, j)` và ý nghĩa của điểm biên.
  - Minimum Cost to Cut a Stick: `p = [0, các vị trí cắt đã sort, n]`, `k` là nhát cắt đầu tiên, `w = p[j] - p[i]` (độ dài khúc). Xem Bài mẫu.
  - Minimum Score Triangulation of Polygon: đỉnh `v[0..n-1]`, cạnh `(i, j)` nằm trong đúng một tam giác `(i, k, j)`, `w = v[i]·v[k]·v[j]`: chính là công thức nhân matrix.
  - Minimum Cost Tree From Leaf Values: `k` chia các leaf thành subtree trái và phải, `w` = (max bên trái) × (max bên phải).
  - Minimum Cost to Merge Stones: mỗi lần gộp đúng `K` đống kề nhau, cần thêm một chiều "đoạn này đang là mấy đống".
  - Strange Printer: chỉ thử các điểm chia `k` có `s[k] == s[i]`, vì ký tự đầu đoạn có thể được in chung một lượt với `s[k]`.
- **Ví dụ** (tam giác hoá), đa giác 4 đỉnh `v = [3, 7, 4, 5]`:

```text
dp[0][2] = 3·7·4 = 84        dp[1][3] = 7·4·5 = 140

dp[0][3]:  k = 1:  dp[0][1] + dp[1][3] + 3·7·5 = 0 + 140 + 105 = 245
           k = 2:  dp[0][2] + dp[2][3] + 3·4·5 = 84 + 0 + 60 = 144    → 144
```

### Thao tác cuối cùng: Burst Balloons {#last-operation}

- **Dấu hiệu:** làm nổ / xoá từng phần tử, chi phí phụ thuộc vào **hàng xóm còn lại** lúc xoá, nên hàng xóm thay đổi theo thứ tự.
- **Khác template:** `k` là phần tử bị xoá **cuối cùng** trong open interval `(i, j)`. Lúc nó nổ, mọi quả khác giữa `i` và `j` đã nổ hết, nên hàng xóm chắc chắn là `a[i]` và `a[j]`; hai nửa `(i, k)` và `(k, j)` độc lập vì `k` còn đứng giữa chúng tới cuối. Thêm hai quả ảo giá trị 1 ở hai đầu. Bài lấy max.

```java
for (int k = i + 1; k < j; k++)         // k = the LAST balloon to burst in (i, j)
    dp[i][j] = Math.max(dp[i][j], dp[i][k] + dp[k][j] + a[i] * a[k] * a[j]);
```

- **Ví dụ:** `nums = [3, 1, 5]`, thêm 1 ở hai đầu: `a = [1, 3, 1, 5, 1]`.

```text
độ dài 2:  dp[0][2] = 1·3·1 = 3    dp[1][3] = 3·1·5 = 15    dp[2][4] = 1·5·1 = 5
độ dài 3:  dp[0][3] = 30           dp[1][4] = 30

dp[0][4]: thử từng quả làm quả nổ cuối
  k = 1 (quả 3): dp[0][1] + dp[1][4] + 1·3·1 = 0 + 30 + 3 = 33
  k = 2 (quả 1): dp[0][2] + dp[2][4] + 1·1·1 = 3 + 5 + 1 = 9
  k = 3 (quả 5): dp[0][3] + dp[3][4] + 1·5·1 = 30 + 0 + 5 = 35   → 35
```

`dp[1][4] = 30`: giữa quả 3 và biên phải còn quả 1 và quả 5; nổ quả 1 trước được 3·1·5 = 15, rồi quả 5 được 3·5·1 = 15. Đáp án 35: quả 5 nổ cuối cùng.

### Trò chơi hai người trên interval {#game}

- **Dấu hiệu:** hai người lần lượt lấy phần tử ở **hai đầu** dãy, hay đoán số mà người ra đề luôn chọn nhánh xấu nhất cho bạn; cả hai "chơi tối ưu".
- **Khác template:** lưu **hiệu số** của người đang đi so với người kia. Lượt của mình thì lấy max; đối thủ cũng tối ưu, nên phần còn lại nhìn từ phía mình là `-diff` của họ. Lấy ở hai đầu thì không có vòng `k`: O(n²).

```java
for (int i = n - 1; i >= 0; i--) {
    diff[i][i] = a[i];
    for (int j = i + 1; j < n; j++)
        diff[i][j] = Math.max(a[i] - diff[i + 1][j],    // take the left end
                              a[j] - diff[i][j - 1]);   // take the right end
}
```

- Guess Number Higher or Lower II có vòng `k` như template, nhưng đối thủ chọn nhánh tệ hơn: `dp[i][j] = min_k (k + max(dp[i][k-1], dp[k+1][j]))`. Ví dụ 1..4: đoán 1 hoặc 3 trước, xấu nhất tốn 4.
- **Ví dụ:** `a = [3, 9, 1, 2]`. Lấy đầu lớn hơn (3) là thua: người kia lấy 9. Bảng `diff`:

```text
       j=0  j=1  j=2  j=3
i=0    3    6    -5   7
i=1         9    8    8
i=2              1    1
i=3                   2

diff[0][3] = max(3 - diff[1][3], 2 - diff[0][2]) = max(3 - 8, 2 + 5) = 7
```

Người đi trước lấy 2 (đầu phải): còn `[3, 9, 1]` với `diff = -5` cho người kia. Kết quả 11 điểm so với 4, hơn 7.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Một dãy, một loạt thao tác (cắt, gộp, nhân, làm nổ), **thứ tự** quyết định chi phí | Interval DP |
| Chi phí một bước phụ thuộc **hai đầu** đoạn đang xét, hay hai hàng xóm còn lại | `w(i, k, j)` đọc từ điểm biên |
| Chi phí phụ thuộc hàng xóm thay đổi theo thứ tự xoá | `k` là thao tác cuối cùng |
| Hai người lấy ở hai đầu, hay đối thủ chọn nhánh xấu nhất | Trò chơi: hiệu số, max của mình, min của đối thủ |
| `n` khoảng 100–500 | Θ(n³) chạy được: gợi ý mạnh |

| Pattern | Trạng thái | Dùng khi | Vì sao pattern kia sai |
| --- | --- | --- | --- |
| Interval DP | đoạn `(i, j)`, vòng điểm chia `k` | ghép hai đoạn kề nhau | — |
| Palindrome DP (`p4-palindrome`) | đoạn `[i, j]`, chỉ nhìn hai đầu | đối xứng, subsequence palindrome | Không có điểm chia: transition O(1), Θ(n²); thêm vòng `k` là thừa |
| DP trên hai string (`p4-dp-strings`) | cặp prefix của hai input | so khớp hai input | Prefix luôn bắt đầu ở 0; bài Interval cần đoạn bắt đầu ở bất kỳ `i` |
| Greedy với heap (Huffman, CLRS 16.3) | không có | được gộp **hai phần tử bất kỳ** | Khi chỉ được gộp phần tử **kề nhau**, gộp hai cái rẻ nhất có thể không hợp lệ hay không tối ưu: cần Interval DP |

## Lỗi thường gặp {#pitfalls}

- **Điền theo hàng.** Triệu chứng: nhân matrix `p = [2, 3, 4, 5]` ra 30 thay vì 64. Nguyên nhân: tính `dp[0][3]` khi `dp[1][3]` còn là 0. Cách sửa: vòng ngoài là độ dài `len`, hoặc `i` giảm dần (Minimum Score Triangulation of Polygon).
- **Chọn `k` là quả nổ đầu tiên.** Triệu chứng: đáp án sai, hay không viết được công thức vì không biết hàng xóm. Nguyên nhân: sau khi `k` nổ, hai hàng xóm của nó kề nhau, hai nửa không còn độc lập. Cách sửa: `k` là quả nổ cuối cùng trong open interval `(i, j)` (Burst Balloons).
- **Quên sort hay quên thêm hai đầu.** Triệu chứng: sai với input chưa sort, hoặc thiếu chi phí nhát cắt đầu. Nguyên nhân: điểm biên phải là `[0, các vị trí cắt tăng dần, n]`. Cách sửa: sort `cuts`, thêm 0 và `n` (Minimum Cost to Cut a Stick).
- **Trộn open và closed interval.** Triệu chứng: lệch một ở hai đầu, đếm thiếu hay thừa một phần tử. Nguyên nhân: nửa code coi `(i, j)` là "giữa `i` và `j`", nửa kia coi là "từ `i` tới `j`". Cách sửa: chọn một quy ước, ghi trong comment, base case theo đúng quy ước đó (Burst Balloons, Guess Number Higher or Lower II).
- **Tính điểm của người đi trước thay vì hiệu số.** Triệu chứng: đệ quy cần biết "đang là lượt ai", code rối và hay sai. Nguyên nhân: điểm của mình phụ thuộc lựa chọn của đối thủ. Cách sửa: lưu hiệu số của người đang đi; lượt sau là `-diff` (Predict the Winner, Stone Game VII).
- **Không kiểm tra điều kiện khả thi.** Triệu chứng: trả về số vô nghĩa thay vì -1. Nguyên nhân: gộp `K` đống mỗi lần chỉ ra một đống khi `(n - 1) % (K - 1) == 0`. Cách sửa: kiểm tra trước (Minimum Cost to Merge Stones).

## Tự kiểm tra {#self-check}

```quiz
q: Ở bài cắt que, vì sao chọn `k` là nhát cắt **đầu tiên** thì hai khúc giải riêng được?
- Vì hai khúc luôn dài bằng nhau
- Vì sau nhát cắt đó, cắt khúc này không làm khúc kia dài hay ngắn đi *
- Vì nhát cắt đầu tiên luôn rẻ nhất
- Vì DP luôn chia đôi bài toán
why: Chi phí một nhát là độ dài khúc đang bị cắt; sau nhát đầu, mỗi khúc chỉ bị cắt bởi các nhát nằm trong nó, nên hai khúc là hai subproblem độc lập.
q: Vì sao bảng Interval DP phải điền theo độ dài interval tăng dần (hoặc `i` giảm dần)?
- Vì interval dài quan trọng hơn
- Vì `dp[i][j]` đọc `dp[i][k]` và `dp[k][j]`, đều ngắn hơn, và `dp[k][j]` nằm ở hàng dưới *
- Để tiết kiệm bộ nhớ
- Thứ tự nào cũng được
why: Điền theo hàng thì `dp[k][j]` với `k > i` chưa được tính; với `p = [2, 3, 4, 5]` cách đó ra 30 thay vì 64.
q: Burst Balloons: vì sao `k` là quả nổ **cuối cùng** trong `(i, j)`?
- Vì quả cuối luôn có giá trị lớn nhất
- Vì lúc nó nổ, hàng xóm chắc chắn là `a[i]` và `a[j]`, và nó ngăn hai nửa ảnh hưởng nhau *
- Vì nổ quả đầu tiên không được tính điểm
- Vì phải duyệt từ phải sang trái
why: Chọn quả nổ đầu tiên thì hai hàng xóm của nó thành kề nhau, điểm của các lần nổ sau phụ thuộc cả hai nửa. Quả nổ cuối còn đứng giữa tới cuối nên hai nửa độc lập.
q: Interval DP có `n` phần tử và vòng điểm chia đầy đủ. Độ phức tạp là?
- Θ(n²) time, Θ(n) space
- Θ(n³) time, Θ(n²) space *
- Θ(n log n)
- Θ(2^n)
why: Khoảng `n²/2` interval, mỗi interval thử tới `n` điểm chia: khoảng `n³/6` bước; bảng có `n²` ô.
q: Đề cho các que, mỗi lần nối **hai que bất kỳ** tốn tổng độ dài của chúng, hỏi tổng chi phí ít nhất. Dùng gì?
- Interval DP vì có thứ tự gộp
- Greedy với min-heap: luôn nối hai que ngắn nhất *
- Two Pointers
- Palindrome DP
why: Được nối hai phần tử bất kỳ (không cần kề nhau) là bài Huffman, greedy đúng và chạy O(n log n). Interval DP chỉ cần khi chỉ được gộp phần tử kề nhau.
```

# Thực hành {#practice}

## Bài mẫu: Minimum Cost to Cut a Stick {#worked-example}

**Đề (LeetCode 1547, diễn đạt lại).** Que gỗ dài `n`, phải cắt ở mọi vị trí trong array `cuts` (các vị trí khác nhau, chưa sort, tối đa 100 vị trí). Mỗi nhát cắt tốn đúng độ dài của khúc đang bị cắt. Tìm tổng chi phí nhỏ nhất trên mọi thứ tự cắt.

**Phân tích đề.**

- Một loạt thao tác (cắt), thứ tự làm quyết định chi phí, chi phí phụ thuộc hai đầu của khúc: Interval DP, dạng điểm chia.
- Chọn `k` là nhát cắt **đầu tiên** trong khúc, để hai khúc sau đó độc lập.
- `m = cuts.length + 2 ≤ 102` điểm biên: Θ(m³) khoảng 10⁶ bước.

**Thứ tự làm thay đổi chi phí.** Que dài 10, cắt ở 2, 4, 7. Cắt theo thứ tự 2, 4, 7 tốn 10 + 8 + 6 = 24; theo thứ tự 4, 2, 7 tốn 10 + 4 + 6 = 20.

**Dry run.** Điểm biên `p = [0, 2, 4, 7, 10]` (index 0..4). `dp[i][j]` = chi phí nhỏ nhất để làm xong mọi nhát cắt nằm giữa `p[i]` và `p[j]`; mỗi dòng "cắt x" là: độ dài khúc + `dp` khúc trái + `dp` khúc phải.

```text
độ dài 2 (một nhát bên trong):
dp[0][2] khúc 0..4    cắt 2: 4 + 0 + 0 = 4                   → 4
dp[1][3] khúc 2..7    cắt 4: 5 + 0 + 0 = 5                   → 5
dp[2][4] khúc 4..10   cắt 7: 6 + 0 + 0 = 6                   → 6

độ dài 3 (hai nhát bên trong):
dp[0][3] khúc 0..7    cắt 2: 7 + 0 + 5 = 12
                      cắt 4: 7 + 4 + 0 = 11                  → 11
dp[1][4] khúc 2..10   cắt 4: 8 + 0 + 6 = 14
                      cắt 7: 8 + 5 + 0 = 13                  → 13

độ dài 4 (ba nhát bên trong):
dp[0][4] khúc 0..10   cắt 2: 10 + 0 + 13 = 23
                      cắt 4: 10 + 4 + 6 = 20
                      cắt 7: 10 + 11 + 0 = 21                → 20
```

Đáp án `dp[0][4] = 20`: cắt ở 4 trước (tốn 10), khúc 0..4 cắt ở 2 (tốn 4), khúc 4..10 cắt ở 7 (tốn 6).

**Code.**

```java
class Solution {
    public int minCost(int n, int[] cuts) {
        Arrays.sort(cuts);
        int m = cuts.length + 2;
        int[] p = new int[m];                   // p = [0, sorted cuts..., n]
        for (int i = 0; i < cuts.length; i++) p[i + 1] = cuts[i];
        p[m - 1] = n;
        int[][] dp = new int[m][m];             // dp[i][i+1] = 0: no cut inside
        for (int len = 2; len < m; len++)       // shorter pieces first
            for (int i = 0; i + len < m; i++) {
                int j = i + len;
                dp[i][j] = Integer.MAX_VALUE;
                for (int k = i + 1; k < j; k++) // k = the first cut inside p[i]..p[j]
                    dp[i][j] = Math.min(dp[i][j], dp[i][k] + dp[k][j]);
                dp[i][j] += p[j] - p[i];        // that first cut costs the piece length
            }
        return dp[0][m - 1];
    }
}
```

Độ dài khúc `p[j] - p[i]` không phụ thuộc `k`, nên cộng một lần sau vòng `k`. Vì `len ≥ 2` nên vòng `k` luôn chạy ít nhất một lần, `dp[i][j]` không còn là `Integer.MAX_VALUE` khi cộng.

**Độ phức tạp.** Θ(m³) time, Θ(m²) space, với `m = cuts.length + 2`; sort tốn thêm O(m log m). Không phụ thuộc `n` (độ dài que có thể tới 10⁶).

**Edge case.**

- Một vị trí cắt: đáp án là `n`.
- `cuts` chưa sort (`[7, 2, 4]`): sort trước, vẫn ra 20.
- Hai vị trí cắt kề nhau (`[1, 2]` trên que dài 3): khúc giữa dài 1, công thức không cần xử lý riêng.

## Luyện template {#template-drill}

```parsons
title: Interval DP over split points
---
int matrixChain(int[] p) {
    int n = p.length - 1;
    int[][] dp = new int[n + 1][n + 1];
    for (int len = 2; len <= n; len++)                                                  // @key
        for (int i = 0; i + len <= n; i++) {
            int j = i + len;
            dp[i][j] = Integer.MAX_VALUE;
            for (int k = i + 1; k < j; k++)                                             // @key
                dp[i][j] = Math.min(dp[i][j], dp[i][k] + dp[k][j] + p[i] * p[k] * p[j]); // @key
        }
    return dp[0][n];
}
```

## Tài liệu tham khảo {#references}

- T. H. Cormen, C. E. Leiserson, R. L. Rivest, C. Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 15 "Dynamic Programming": mục 15.2 "Matrix-chain multiplication" (bài đại diện, số cách đặt ngoặc, optimal substructure, thứ tự điền theo độ dài); mục 15.5 "Optimal binary search trees" (cùng khuôn interval); Problem 15-9 "Breaking a string" (chính là bài cắt que). Chapter 16, mục 16.3 "Huffman codes" cho trường hợp gộp hai phần tử bất kỳ.
- [Knuth's Optimization](https://cp-algorithms.com/dynamic_programming/knuth-optimization.html), cp-algorithms.com: interval DP dạng `min_k (dp[i][k] + dp[k+1][j]) + C(i, j)` và điều kiện để giảm từ O(n³) xuống O(n²).
- [USACO Guide: Range DP](https://usaco.guide/gold/dp-ranges): bài tập và lời giải Interval DP theo mức độ.
