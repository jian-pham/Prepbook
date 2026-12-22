# Lý thuyết {#theory}

## Bài toán {#problem}

**Mô hình.** Một quá trình đi qua `n` bước (thường là `n` ngày). Ở cuối mỗi bước, hệ thống ở đúng một **state** trong một tập hữu hạn `S`. Mỗi bước chọn một hành động; hành động chỉ hợp lệ ở một số state, đưa hệ thống sang một state khác (có thể là chính nó) và đem lại một khoản lời hay lỗ. Tập các state và các chuyển đổi hợp lệ gọi là **state machine**. Bài hỏi tổng lời lớn nhất (hay số cách) trên mọi dãy hành động hợp lệ.

**Ký hiệu dùng suốt bài.**

- `p[0..n-1]`: giá cổ phiếu ở ngày `0` tới `n - 1`.
- Mỗi lúc giữ **tối đa một** cổ phiếu. Mỗi ngày làm một trong ba việc: mua (nếu đang không giữ), bán (nếu đang giữ), hoặc nghỉ.
- `f_t(s)`: lợi nhuận lớn nhất có thể có tính tới cuối ngày `t`, với điều kiện cuối ngày `t` hệ thống ở state `s`. Mua ở giá `x` làm lợi nhuận giảm `x`, bán ở giá `x` làm tăng `x`.

**Bài toán đại diện: không giới hạn số giao dịch** (Best Time to Buy and Sell Stock II).

- Input: `p`, `1 ≤ n ≤ 3·10⁴`.
- Output: lợi nhuận lớn nhất sau `n` ngày, kết thúc khi không còn giữ cổ phiếu.
- Hai state: `hold` (đang giữ một cổ phiếu) và `free` (không giữ). Đáp án là `f_{n-1}(free)`.

Ví dụ: `p = [3, 1, 4, 2, 5]`. Mua ngày 1 (giá 1), bán ngày 2 (giá 4), mua ngày 3 (giá 2), bán ngày 4 (giá 5): lời 3 + 3 = 6.

## Ý tưởng {#idea}

**Brute force.** Mỗi ngày có đúng hai hành động hợp lệ: nghỉ, hoặc mua (nếu `free`) / bán (nếu `hold`). Thử mọi dãy hành động là `2^n` dãy: 30 ngày đã hơn 10⁹ dãy.

**Phần bị lặp.** Hai dãy hành động khác nhau mà cùng kết thúc ngày `t` ở cùng một state có **cùng một tập tương lai hợp lệ**: từ ngày `t + 1` trở đi, việc được làm chỉ phụ thuộc vào state, không phụ thuộc vào cách đã đi tới đó. Dãy nào lời ít hơn thì không bao giờ là phần đầu của đáp án tối ưu. Brute force vẫn đi tiếp cả hai.

**Quan sát then chốt.** Nén cả quá khứ thành **một số cho mỗi state**: với mỗi `(t, s)` chỉ giữ lợi nhuận lớn nhất `f_t(s)`. Chỉ có `n · |S|` cặp như vậy (ở đây `2n`). Mỗi state mới nhận giá trị từ các state hôm qua có cạnh đi vào nó:

```text
           mua (-p)
  free  ─────────────▶  hold
  ⟲ nghỉ ◀───────────── ⟲ nghỉ
           bán (+p)

f_t(hold) = max(f_{t-1}(hold), f_{t-1}(free) - p[t])     nghỉ, hoặc mua hôm nay
f_t(free) = max(f_{t-1}(free), f_{t-1}(hold) + p[t])     nghỉ, hoặc bán hôm nay
```

Với `p = [3, 1, 4, 2, 5]`, trước ngày 0: `hold = -∞` (chưa thể đang giữ), `free = 0`:

```text
ngày  giá   hold                       free
0     3     max(-∞, 0 - 3) = -3        max(0, -∞ + 3) = 0
1     1     max(-3, 0 - 1) = -1        max(0, -3 + 1) = 0
2     4     max(-1, 0 - 4) = -1        max(0, -1 + 4) = 3
3     2     max(-1, 3 - 2) = 1         max(3, -1 + 2) = 3
4     5     max(1, 3 - 5) = 1          max(3, 1 + 5) = 6
```

Ngày 3, `hold = 1`: mua ở giá 2 bằng số tiền `free = 3` (đã bán ngày 2). Đáp án `free` ở ngày cuối: 6.

## Thuật toán {#algorithm}

1. Liệt kê các state và vẽ các cạnh hợp lệ giữa chúng, mỗi cạnh ghi lời / lỗ.
2. Khởi tạo giá trị "trước ngày 0": state xuất phát bằng 0, state chưa thể tới được bằng `-∞`.
3. Với mỗi ngày `t` từ 0 tới `n - 1`: tính **mọi** giá trị mới từ giá trị của ngày `t - 1`, mỗi state lấy `max` trên các cạnh đi vào nó; tính xong hết mới gán.
4. Đáp án là `max` trên các state được phép kết thúc.

```java
int maxProfit(int[] p) {
    int hold = Integer.MIN_VALUE / 2;            // -infinity: cannot hold before day 0
    int free = 0;                                // no share, nothing done yet
    for (int i = 0; i < p.length; i++) {
        int newHold = Math.max(hold, free - p[i]);   // keep holding, or buy today
        int newFree = Math.max(free, hold + p[i]);   // keep resting, or sell today
        hold = newHold;                          // switch days only after both are computed
        free = newFree;
    }
    return free;                                 // ending with a share is never better
}
```

`-∞` là `Integer.MIN_VALUE / 2`, không phải `Integer.MIN_VALUE`: cộng hay trừ một giá vào nó vẫn không tràn số.

## Tính đúng đắn {#correctness}

**Trạng thái.** `f_t(s)` với `0 ≤ t < n`, `s ∈ S`: lợi nhuận lớn nhất trên mọi dãy hành động hợp lệ của ngày `0..t` kết thúc ở state `s`; `-∞` nếu không dãy nào kết thúc ở `s`.

**Base case.** Trước ngày 0 (coi là `t = -1`): `f_{-1}(free) = 0` vì chưa làm gì; `f_{-1}(hold) = -∞` vì không thể đang giữ cổ phiếu khi chưa mua.

**Công thức truy hồi.** `f_t(s) = max` trên mọi cạnh `s' → s` với lời `g(s', s, t)` của `f_{t-1}(s') + g(s', s, t)`. Với hai state: hai công thức ở mục Ý tưởng.

**Optimal substructure.** Xét một dãy tối ưu kết thúc ngày `t` ở `s`; hành động ngày `t` đi theo một cạnh `s' → s`, và phần dãy của ngày `0..t-1` kết thúc ở `s'`. Nếu có dãy khác kết thúc ngày `t - 1` ở `s'` với lợi nhuận lớn hơn, nối nó với cùng hành động ngày `t` (vẫn hợp lệ, vì tính hợp lệ chỉ phụ thuộc state `s'`) sẽ được dãy tốt hơn: mâu thuẫn. Vậy phần đầu cũng tối ưu, và `f_t(s)` bằng max trên các cạnh vào. Công thức không bỏ sót dãy nào vì mọi dãy kết thúc ở `s` đều đi vào `s` bằng một cạnh nào đó.

Đây là chỗ khác với một số `dp[t]` duy nhất: tính hợp lệ của tương lai phụ thuộc state, nên chỉ được so hai dãy **cùng state**. Gộp "lời nhiều nhất tới ngày `t`" của mọi state làm một số sẽ so sánh hai thứ không thay thế được cho nhau (đang giữ cổ phiếu và không giữ).

**Thứ tự tính.** Đồ thị có đỉnh là các cặp `(t, s)` và cạnh chỉ đi từ ngày `t - 1` sang ngày `t`, nên là một DAG; tính theo `t` tăng dần là topological order. Trong cùng một ngày, mọi giá trị mới chỉ đọc giá trị **ngày trước**, nên phải tính xong hết rồi mới gán (biến `newHold`, `newFree`). Gán ngay sẽ cho phép đi hai cạnh trong một ngày.

**Kết thúc.** Quy nạp theo `t`, sau ngày `n - 1` các biến bằng `f_{n-1}(s)`. Đáp án lấy `free`: một dãy kết thúc khi đang giữ, nếu bỏ lần mua chưa bán đi, vẫn hợp lệ, kết thúc ở `free` và lời hơn đúng bằng giá mua (không âm). Vậy `f_{n-1}(free) ≥ f_{n-1}(hold)`.

## Độ phức tạp {#complexity}

- **Time.** `n · |S|` trạng thái, mỗi trạng thái lấy max trên tối đa `d` cạnh vào: O(n · |S| · d). Bài cổ phiếu có `|S|` và `d` là hằng số: O(n).
- **Space.** Mỗi ngày chỉ đọc ngày trước: O(|S|) biến, ở đây O(1). Muốn truy vết dãy hành động thì giữ cả bảng `n × |S|`.
- **Tối đa `k` giao dịch.** Thêm số giao dịch đã mở vào state: `|S| = 2k + 1`, O(n·k) time, O(k) space. Với `k ≥ n/2` thì giới hạn không còn tác dụng (một giao dịch chiếm ít nhất hai ngày), chạy bản không giới hạn O(n).

| Cách | Time | Space | n = 30 |
| --- | --- | --- | --- |
| Brute force: mọi dãy hành động | O(2^n · n) | O(n) | hơn 10⁹ dãy |
| State Machine DP, hai state | O(n) | O(1) | 30 × 2 giá trị |
| Tối đa `k` giao dịch | O(n·k) | O(k) | 30 × (2k + 1) giá trị |

## Các dạng {#variants}

### Không giới hạn số giao dịch, có luật giữa các lần {#unlimited}

- **Dấu hiệu:** mua bán bao nhiêu lần cũng được, nhưng mỗi lần bán tốn phí, hoặc bán xong phải nghỉ một ngày (cooldown).
- **Khác template:**
  - Phí giao dịch: chỉ đổi cạnh "bán": `newFree = Math.max(free, hold + p[i] - fee)`.
  - Cooldown: state `free` tách làm hai, `sold` (vừa bán hôm nay) và `rest` (không giữ, được phép mua ngày mai). Chỉ được mua từ `rest`; `sold` sang `rest` qua một ngày nghỉ bắt buộc. Xem Bài mẫu.

```text
          mua (-p)               bán (+p)
  rest ─────────────▶ hold ─────────────▶ sold
  ⟲ nghỉ              ⟲ nghỉ                │
    ▲                                       │
    └─────────── nghỉ bắt buộc ─────────────┘
```

- **Ví dụ** (phí 1): `p = [1, 4, 2, 7]`. Mua 1 bán 7: lời 6 - 1 = 5. Mua 1 bán 4, mua 2 bán 7: (3 - 1) + (5 - 1) = 6. Đáp án 6: phí nhỏ nên tách hai giao dịch vẫn lợi hơn.

### Tối đa k giao dịch {#k-transactions}

- **Dấu hiệu:** giới hạn số lần mua bán: một lần, hai lần, `k` lần.
- **Khác template:** mỗi `t` từ 1 tới `k` có hai biến `hold[t]` (đang giữ, đã mở giao dịch thứ `t`) và `free[t]` (đã xong `t` giao dịch). Lần mua thứ `t` đi từ `free[t-1]`. Duyệt `t` giảm dần để `free[t-1]` vẫn là giá trị hôm qua.

```java
int maxProfitK(int k, int[] p) {
    int[] hold = new int[k + 1], free = new int[k + 1];   // index t = the t-th transaction
    Arrays.fill(hold, Integer.MIN_VALUE / 2);
    for (int price : p)
        for (int t = k; t >= 1; t--) {                    // t descending: free[t-1] is still yesterday's
            free[t] = Math.max(free[t], hold[t] + price);     // sell, completing transaction t
            hold[t] = Math.max(hold[t], free[t - 1] - price); // buy, opening transaction t
        }
    return free[k];
}
```

- **Ví dụ:** `p = [2, 5, 1, 3, 8]`. Với `k = 1`: mua 1 bán 8, lời 7. Với `k = 2`: mua 2 bán 5, mua 1 bán 8, lời 3 + 7 = 10.

```text
ngày  giá   hold1   free1   hold2   free2
0     2     -2      0       -2      0
1     5     -2      3       -2      3
2     1     -1      3       2       3
3     3     -1      3       2       5
4     8     -1      7       2       10
```

Ngày 2, `hold2 = free1 - 1 = 3 - 1 = 2`: mở giao dịch thứ hai bằng tiền đã lời ở giao dịch thứ nhất. `k = 1` (Best Time to Buy and Sell Stock) chỉ là hai biến `hold1`, `free1`.

### State machine ngoài bài cổ phiếu {#general}

- **Dấu hiệu:** lựa chọn ở mỗi bước phụ thuộc vào vài điều về quá khứ, và chỉ vài điều đó thôi: dấu của phần tử vừa chọn, cặp phần tử trước có bị đổi chỗ không, đã vắng bao nhiêu buổi và đang trễ liên tiếp mấy buổi.
- **Khác template:** đặt state là **đúng những gì tương lai cần biết**, không hơn. Mỗi state một biến; mọi biến cập nhật đồng thời từ bước trước.
  - Maximum Alternating Subsequence Sum: `plus` (đã chọn số chẵn phần tử, phần tử chọn tiếp được cộng) và `minus` (đã chọn số lẻ, phần tử chọn tiếp bị trừ).
  - Minimum Swaps To Make Sequences Increasing: `keep[i]` và `swap[i]`, số lần đổi ít nhất cho prefix `0..i` khi index `i` giữ nguyên hay bị đổi.
  - Student Attendance Record II: state là (số buổi vắng 0..1, số buổi trễ liên tiếp ở cuối 0..2), 6 state, đếm số cách modulo 10⁹ + 7.
- **Ví dụ** (alternating sum), `a = [5, 2, 6, 1]`, `plus = 0`, `minus = -∞` lúc đầu:

```text
x    plus = max(plus, minus - x)   minus = max(minus, plus + x)
5    max(0, -∞) = 0                max(-∞, 0 + 5) = 5
2    max(0, 5 - 2) = 3             max(5, 0 + 2) = 5
6    max(3, 5 - 6) = 3             max(5, 3 + 6) = 9
1    max(3, 9 - 1) = 8             max(9, 3 + 1) = 9
```

Đáp án `max(plus, minus) = 9`: chọn 5, 2, 6, được 5 - 2 + 6.

### Trông giống nhưng không phải: max phía sau {#suffix-max}

- **Dấu hiệu:** mỗi ngày mua tối đa **một** cổ phiếu nhưng **bán bao nhiêu cũng được**, và được giữ nhiều cổ phiếu cùng lúc (Stock Maximize).
- **Khác template:** số cổ phiếu đang giữ không bị chặn, nên không có tập state hữu hạn. Nhưng bài có lời giải greedy: mỗi cổ phiếu mua ở ngày `i` nên bán ở ngày có giá lớn nhất từ `i` trở đi. Duyệt từ phải, giữ `max` của phần phía sau; ngày nào giá thấp hơn `max` thì mua và lời `max - p[i]`.
- **Ví dụ:** `p = [1, 1, 3]`: mua ngày 0 và ngày 1, bán cả hai ngày 2, lời 4. State machine "giữ tối đa một cổ phiếu" chỉ ra 2: sai mô hình.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Mỗi bước ở một trong vài tình huống (đang giữ / không giữ, đang cooldown, đã dùng mấy lượt), việc được làm phụ thuộc tình huống đó | State Machine DP |
| Mua bán không giới hạn, có phí hay cooldown | Không giới hạn, có luật giữa các lần |
| "Tối đa k giao dịch", "tối đa hai lần" | Tối đa k giao dịch, O(n·k) |
| Chuỗi hay dãy phải tránh một mẫu cục bộ (3 lần trễ liên tiếp), đếm modulo | State là phần đuôi cần nhớ |
| Được giữ nhiều cổ phiếu cùng lúc | Không phải state machine: greedy với max phía sau |
| n tới 10⁵ | O(n × số state) |

| Pattern | Trạng thái | Dùng khi | Vì sao pattern kia sai |
| --- | --- | --- | --- |
| State Machine DP | `(ngày, state)`, vài state | tương lai phụ thuộc tình huống hiện tại | — |
| 1D DP (`p4-dp`) | một số `dp[i]` | mọi tiền tố tối ưu đều thay thế được nhau | Ở bài cooldown, "lời nhiều nhất tới ngày `i`" gộp cả lúc vừa bán (không được mua ngày mai) với lúc đang rảnh: chọn theo số đó sẽ mua sai ngày. House Robber thực ra là state machine hai state (lấy / bỏ nhà `i`) viết gọn thành một số |
| Greedy (`p3-greedy`) | không có | không giới hạn giao dịch, không phí: cộng mọi chênh lệch dương | Có phí hay cooldown thì cộng từng chênh lệch dương bị trừ phí nhiều lần hay vi phạm ngày nghỉ |
| Kadane (`p1-kadane`) | max kết thúc tại `i` | một giao dịch: `max(p[j] - min p[0..j])` | Không mở rộng được sang hai giao dịch hay cooldown; state machine thì mở rộng bằng cách thêm state |

## Lỗi thường gặp {#pitfalls}

- **Gán ngay trong ngày.** Triệu chứng: bài cooldown với `p = [1, 3, 2, 4, 1, 5]` ra 8 thay vì 6. Nguyên nhân: cập nhật `rest` rồi dùng ngay để tính `hold` cùng ngày, tức được mua ngay sau khi bán. Cách sửa: tính `newHold`, `newSold`, `newRest` từ giá trị hôm qua rồi mới gán (Best Time to Buy and Sell Stock with Cooldown).
- **Khởi tạo `hold = 0`.** Triệu chứng: lời dương cả khi giá chỉ giảm; `p = [3, 1]` ra 3 thay vì 0. Nguyên nhân: coi như đang giữ một cổ phiếu mua với giá 0. Cách sửa: `hold = -∞` (Best Time to Buy and Sell Stock II).
- **`-∞` bằng `Integer.MIN_VALUE`.** Triệu chứng: kết quả là số dương rất lớn. Nguyên nhân: `Integer.MIN_VALUE - x` tràn số. Cách sửa: dùng `Integer.MIN_VALUE / 2` hay `long` (Maximum Alternating Subsequence Sum).
- **Trừ phí hai lần.** Triệu chứng: đáp án nhỏ hơn đáp án đúng mỗi khi phí lớn hơn 0. Nguyên nhân: trừ phí ở cả cạnh mua lẫn cạnh bán. Cách sửa: mỗi giao dịch trừ phí đúng một lần, ở một cạnh (Best Time to Buy and Sell Stock with Transaction Fee).
- **Sai mô hình số cổ phiếu.** Triệu chứng: `p = [1, 1, 3]` ra 2 thay vì 4. Nguyên nhân: dùng state "giữ tối đa một cổ phiếu" cho bài được giữ nhiều cổ phiếu. Cách sửa: duyệt từ phải với max phía sau (Stock Maximize).

## Tự kiểm tra {#self-check}

```quiz
q: Bài cooldown: cuối ngày 3 của `p = [1, 3, 2, 4, 1, 5]`, lợi nhuận lớn nhất trên mọi state là 3. Vì sao không thể chỉ nhớ một số `dp[3] = 3`?
- Vì số 3 có thể bị tràn
- Vì 3 đến từ việc vừa bán ở ngày 3, nên ngày 4 không được mua bằng số đó *
- Vì phải nhớ giá đã mua
- Vì `dp` phải là array hai chiều
why: Mua ngày 4 chỉ được dùng `rest` ngày 3, bằng 2. Hai dãy khác state có tương lai khác nhau nên chỉ so được hai dãy cùng state; vì vậy mỗi state cần một biến riêng.
q: Vì sao phải tính `newHold`, `newFree` từ giá trị hôm qua rồi mới gán?
- Để code dễ đọc hơn
- Vì mỗi ngày chỉ được đi một cạnh của state machine; gán ngay cho phép đi hai cạnh trong một ngày *
- Vì Java không cho gán hai biến trong một dòng
- Không cần: thứ tự gán không ảnh hưởng
why: Gán `rest` trước rồi dùng để tính `hold` là "bán xong mua ngay", bỏ qua ngày nghỉ bắt buộc; với `[1, 3, 2, 4, 1, 5]` ra 8 thay vì 6.
q: Tối đa `k` giao dịch, `n` ngày. Độ phức tạp của State Machine DP là bao nhiêu?
- O(n)
- O(n·k) time, O(k) space *
- O(n²·k)
- O(2^n)
why: Có `2k + 1` state, mỗi state hai cạnh vào, mỗi ngày tính lại tất cả từ ngày trước: O(n·k) time, chỉ giữ một ngày: O(k) space.
q: Bài có phí giao dịch thì sửa gì trong template hai state?
- Thêm một state mới
- Trừ `fee` ở đúng một cạnh, ví dụ cạnh bán: `hold + p[i] - fee` *
- Trừ `fee` ở cả cạnh mua và cạnh bán
- Đổi `max` thành `min`
why: Mỗi giao dịch gồm một lần mua và một lần bán; trừ phí ở một cạnh là đủ. Trừ ở cả hai cạnh là tính phí hai lần.
q: Mỗi ngày được mua tối đa một cổ phiếu, bán bao nhiêu cũng được, giữ bao nhiêu cũng được. Dùng gì?
- State machine hai state `hold`, `free`
- State machine `k` giao dịch
- Duyệt từ phải, giữ max phía sau, cộng `max - p[i]` *
- Two Pointers
why: Số cổ phiếu đang giữ không bị chặn nên không có tập state hữu hạn; mỗi cổ phiếu nên bán ở ngày giá lớn nhất phía sau, nên greedy từ phải là đúng.
```

# Thực hành {#practice}

## Bài mẫu: Best Time to Buy and Sell Stock with Cooldown {#worked-example}

**Đề (LeetCode 309, diễn đạt lại).** Cho giá cổ phiếu `prices` theo ngày, `1 ≤ n ≤ 5000`. Mua bán bao nhiêu lần cũng được, nhưng mỗi lúc giữ tối đa một cổ phiếu, và ngày ngay sau một lần bán không được mua. Trả về lợi nhuận lớn nhất.

**Phân tích đề.**

- Giao dịch không giới hạn, có một luật giữa các lần (cooldown): dạng Không giới hạn số giao dịch.
- Cuối mỗi ngày có ba tình huống với ba tương lai khác nhau: đang giữ (`hold`), vừa bán hôm nay (`sold`, ngày mai không được mua), đang rảnh và được mua (`rest`). Ba state.
- `n ≤ 5000`: O(n) là dư.

**Ba state và các cạnh.**

```text
hold = max(hold, rest - p)    giữ tiếp, hoặc mua hôm nay (chỉ từ rest)
sold = hold + p               bán cổ phiếu đang giữ từ hôm qua
rest = max(rest, sold)        nghỉ tiếp, hoặc hôm qua vừa bán nên hôm nay nghỉ
```

Trước ngày 0: `hold = -∞`, `sold = -∞` (chưa có gì để bán), `rest = 0`.

**Dry run** với `p = [1, 3, 2, 4, 1, 5]`. Không có cooldown thì đáp án là 8 (mua 1 bán 3, mua 2 bán 4, mua 1 bán 5); cooldown làm hai giao dịch đầu không thể đi liền nhau.

```text
ngày  giá   hold = max(hold, rest - p)   sold = hold + p   rest = max(rest, sold)
0     1     max(-∞, 0 - 1) = -1          -∞ + 1 = -∞       max(0, -∞) = 0
1     3     max(-1, 0 - 3) = -1          -1 + 3 = 2        max(0, -∞) = 0
2     2     max(-1, 0 - 2) = -1          -1 + 2 = 1        max(0, 2) = 2
3     4     max(-1, 2 - 4) = -1          -1 + 4 = 3        max(2, 1) = 2
4     1     max(-1, 2 - 1) = 1           -1 + 1 = 0        max(2, 3) = 3
5     5     max(1, 3 - 5) = 1            1 + 5 = 6         max(3, 0) = 3
```

Mỗi ô dùng giá trị **hàng trên** (hôm qua). Đáp án `max(sold, rest) = max(6, 3) = 6`.

**Truy vết:** `sold` ngày 5 = `hold` ngày 4 + 5; `hold` ngày 4 = `rest` ngày 3 - 1 (mua ngày 4); `rest` ngày 3 = 2 đến từ `rest` ngày 2, và `rest` ngày 2 = `sold` ngày 1 (ngày 2 là ngày nghỉ bắt buộc); `sold` ngày 1 = `hold` ngày 0 + 3, mua ngày 0. Dãy hành động: mua ngày 0 (giá 1), bán ngày 1 (giá 3), nghỉ ngày 2, nghỉ ngày 3, mua ngày 4 (giá 1), bán ngày 5 (giá 5): lời 2 + 4 = 6.

Ngày 3, `sold = 3` (mua ngày 0 bán ngày 3) lớn hơn `rest = 2`, nhưng ngày 4 chỉ được mua bằng `rest` ngày 3: nếu đã bán ngày 3 thì ngày 4 là ngày nghỉ. Đó là lý do `sold` và `rest` phải là hai state.

**Code.**

```java
class Solution {
    public int maxProfit(int[] prices) {
        int hold = Integer.MIN_VALUE / 2;        // -infinity: no share before day 0
        int sold = Integer.MIN_VALUE / 2;        // -infinity: nothing sold before day 0
        int rest = 0;
        for (int p : prices) {
            int newHold = Math.max(hold, rest - p);  // keep holding, or buy (only from rest)
            int newSold = hold + p;                  // sell the share held yesterday
            int newRest = Math.max(rest, sold);      // keep resting, or cool down after a sale
            hold = newHold;
            sold = newSold;
            rest = newRest;
        }
        return Math.max(sold, rest);             // end without a share
    }
}
```

**Độ phức tạp.** O(n) time, O(1) space.

**Edge case.**

- Một ngày: không có gì để bán, trả về 0.
- Giá giảm dần (`[5, 4, 3]`): không bao giờ lời, `rest` giữ 0, trả về 0.
- Hai ngày giá tăng (`[1, 2]`): mua ngày 0, bán ngày 1, trả về 1; cooldown sau ngày cuối không ảnh hưởng.

## Luyện template {#template-drill}

```parsons
title: Two-state stock machine, unlimited trades
---
int maxProfit(int[] p) {
    int hold = Integer.MIN_VALUE / 2;                // @key
    int free = 0;
    for (int i = 0; i < p.length; i++) {
        int newHold = Math.max(hold, free - p[i]);   // @key
        int newFree = Math.max(free, hold + p[i]);   // @key
        hold = newHold;
        free = newFree;
    }
    return free;
}
```

## Tài liệu tham khảo {#references}

- T. H. Cormen, C. E. Leiserson, R. L. Rivest, C. Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 15 "Dynamic Programming": mục 15.3 "Elements of dynamic programming" (optimal substructure); Problem 15-1 "Longest simple path in a directed acyclic graph" (State Machine DP là longest path trên DAG có đỉnh `(ngày, state)`); Problem 15-7 "Viterbi algorithm" (DP trên các cặp (thời điểm, state) của một đồ thị có nhãn, cùng cấu trúc với bài này).
- [Introduction to Dynamic Programming](https://cp-algorithms.com/dynamic_programming/intro-to-dp.html), cp-algorithms.com: memoization, bottom-up, và cách giảm space khi mỗi bước chỉ cần bước trước.
