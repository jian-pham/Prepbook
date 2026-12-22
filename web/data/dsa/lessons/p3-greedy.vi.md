# Lý thuyết {#theory}

## Bài toán {#problem}

**Greedy** (thuật toán tham lam theo nghĩa kỹ thuật) dựng lời giải bằng một dãy lựa chọn; mỗi lựa chọn lấy phương án **tốt nhất theo một tiêu chí cố định ngay lúc đó**, và không bao giờ xem lại. Không thử mọi khả năng như backtracking, không lập bảng các bài con như DP.

Greedy chỉ đúng khi bài toán có hai tính chất (CLRS, mục 16.2):

- **Greedy-choice property**: tồn tại một lời giải tối ưu chứa lựa chọn greedy đầu tiên.
- **Optimal substructure**: sau lựa chọn đó, phần còn lại là một bài cùng dạng, và lời giải tối ưu của nó ghép với lựa chọn đầu cho lời giải tối ưu của bài lớn.

Cả hai phải được **chứng minh**; trực giác "chọn cái tốt nhất" thường sai (phần Tính đúng đắn có phản ví dụ).

**Ký hiệu dùng suốt bài.**

- `c[0..n-1]`: giá trị input (giá, độ dài bước, lượng xăng...).
- `G`: lời giải greedy; `O`: một lời giải tối ưu bất kỳ; `cost(·)`: hàm mục tiêu.
- **Exchange argument**: biến đổi `O` từng bước thành `G` mà `cost` không tăng.

**Bài đại diện (Greedy Florist).** `k` người mua hết `n` bông hoa, bông `i` có giá gốc `c[i]`. Một người mua bông thứ `x + 1` của **mình** (đã mua `x` bông trước đó) thì trả `(x + 1) · c[i]`. Tìm tổng tiền nhỏ nhất.

Ví dụ: `k = 2`, `c = [3, 9, 4, 7, 2]`. Đáp án **36**: bông 9 và 7 hệ số 1, bông 4 và 3 hệ số 2, bông 2 hệ số 3: `9 + 7 + 8 + 6 + 6 = 36`.

## Ý tưởng {#idea}

**Brute force.** Thử mọi cách gán bông cho người (`kⁿ`) và mọi thứ tự mua (`n!`). Với `k = 2`, `n = 5` đã có `2⁵ · 5! = 3 840` phương án; chạy hết cả 3 840 thì nhỏ nhất đúng là 36. Với `n = 30` riêng phần gán đã là `2³⁰ ≈ 10⁹`.

**Phần bị thừa.** Tổng tiền chỉ phụ thuộc **bông nào nhận hệ số nào**, không phụ thuộc ai mua hay mua theo thứ tự nào. Brute force liệt kê lại cùng một cách ghép (bông, hệ số) rất nhiều lần.

**Quan sát then chốt.**

1. **Tập hệ số tốt nhất là cố định.** Người `j` mua `a_j` bông thì dùng các hệ số `1, 2, ..., a_j`. Chia càng đều càng tốt: `k` hệ số 1, rồi `k` hệ số 2, ...
2. **Ghép giá lớn với hệ số nhỏ.** Với tập hệ số đã cố định, bông đắt nhất nhận hệ số nhỏ nhất (bất đẳng thức sắp xếp lại).

Vậy: sort giá giảm dần, bông thứ `i` (đếm từ 0) nhận hệ số `i / k + 1`.

```text
giá   người   hệ số   tiền         tổng
9     A       1       9 × 1 = 9    9
7     B       1       7 × 1 = 7    16
4     A       2       4 × 2 = 8    24
3     B       2       3 × 2 = 6    30
2     A       3       2 × 3 = 6    36
```

## Thuật toán {#algorithm}

1. Sort `c` tăng dần.
2. Duyệt từ bông đắt nhất về rẻ nhất, đếm `bought` là số bông cả nhóm đã mua.
3. Bông hiện tại nhận hệ số `bought / k + 1`; cộng `hệ số × giá` vào tổng.

```java
long getMinimumCost(int k, int[] c) {
    int[] prices = c.clone();
    Arrays.sort(prices);                               // ascending
    long total = 0;                                    // long: the sum exceeds int
    int bought = 0;                                    // flowers bought by the whole group so far
    for (int i = prices.length - 1; i >= 0; i--) {     // most expensive first
        int multiplier = bought / k + 1;               // first k flowers: 1, next k: 2, ...
        total += (long) multiplier * prices[i];
        bought++;
    }
    return total;
}
```

**Khuôn chung của greedy:** (1) chọn **tiêu chí** (giá giảm dần, kết thúc sớm nhất, đi xa nhất); (2) sort hay dùng heap để lấy phần tử theo tiêu chí; (3) quét một lượt, mỗi bước quyết định dứt khoát; (4) **chứng minh** tiêu chí bằng exchange argument trước khi tin nó.

## Tính đúng đắn {#correctness}

**Exchange argument** cho Greedy Florist, hai bước. Cho `O` là một cách mua tối ưu bất kỳ.

**Bước 1: chia đều.** Giả sử trong `O` người `p` mua `a_p` bông, người `q` mua `a_q` bông với `a_p ≥ a_q + 2`. Chuyển bông cuối của `p` (hệ số `a_p`) sang làm bông thứ `a_q + 1` của `q`: hệ số của nó giảm từ `a_p` xuống `a_q + 1 < a_p`, các bông khác giữ nguyên hệ số, nên tổng không tăng. Lặp lại tới khi mọi `a_j` chênh nhau tối đa 1: tập hệ số của `O` thành đúng tập `M` của greedy (`k` số 1, `k` số 2, ...).

**Bước 2: ghép.** Giờ `O` và `G` dùng cùng tập hệ số `M`, chỉ khác cách ghép. Nếu trong `O` có hai bông giá `p > q` mà hệ số `x > y` (bông đắt nhận hệ số lớn), đổi hệ số của chúng:

```text
trước:  p·x + q·y
sau:    p·y + q·x
sau − trước = −(p − q)(x − y) < 0
```

Mỗi lần đổi bớt ít nhất một cặp "đắt hơn mà hệ số lớn hơn" và không làm tổng tăng. Khi hết cặp như vậy, giá giảm dần đi với hệ số tăng dần: đó chính là `G`. Vậy `cost(G) ≤ cost(O)`, mà `O` tối ưu, nên **`G` tối ưu**. Với ví dụ, cặp (2, hệ số 1) và (9, hệ số 3): `2·1 + 9·3 = 29`, đổi thành `9·1 + 2·3 = 15`.

**Dạng invariant của cùng lập luận.** Sau khi greedy đã quyết định `t` bông đắt nhất, luôn tồn tại một lời giải tối ưu trùng với greedy trên `t` bông đó. Khởi tạo `t = 0`: đúng hiển nhiên. Duy trì: hai bước trên biến lời giải tối ưu đó thành một lời giải tối ưu khớp thêm bông thứ `t + 1`. Kết thúc `t = n`: lời giải tối ưu đó chính là `G`.

**Greedy sai khi không có exchange argument.**

- Tiêu chí ngược, "mua bông rẻ trước": `2·1 + 3·1 + 4·2 + 7·2 + 9·3 = 54`, so với 36.
- Đổi tiền mệnh giá `{1, 3, 4}`, tổng 6, ít đồng nhất. Greedy "lấy đồng lớn nhất còn vừa": `4 + 1 + 1`, 3 đồng; tối ưu `3 + 3`, 2 đồng. Đổi đồng `4` trong lời giải greedy lấy gì cũng không giữ được tổng mà bớt số đồng, nên không có exchange argument; bài này cần DP.
- 0/1 knapsack sức chứa 50, đồ vật (nặng, giá trị) `(10, 60), (20, 100), (30, 120)`. Greedy theo giá trị trên mỗi đơn vị nặng lấy `(10, 60), (20, 100)`: 160; tối ưu `(20, 100), (30, 120)`: 220. Đây là ví dụ của CLRS mục 16.2.

Quy tắc thực hành: trước khi code greedy, viết exchange argument; không viết được thì thử 2–3 input nhỏ tìm phản ví dụ.

## Độ phức tạp {#complexity}

**Time.** Sort O(n log n), một vòng O(n): **O(n log n)**. Greedy không sort (Jump Game, Gas Station) chỉ một vòng: O(n).

**Space.** Bản sao để sort: O(n) (sort tại chỗ thì O(1) ngoài phần của sort).

| Cách giải Greedy Florist               | Time           | Ghi chú                           |
| -------------------------------------- | -------------- | --------------------------------- |
| Brute force gán và thứ tự              | O(kⁿ · n! · n) | `n = 5`, `k = 2`: 3 840 phương án |
| Greedy: sort giảm dần, hệ số `i/k + 1` | O(n log n)     | Một lần sort, một vòng            |

## Các dạng {#variants}

Bốn dạng đầu khác nhau ở **đại lượng greedy theo dõi**; dạng cuối được dạy kỹ ở pattern Intervals.

### Sort rồi chọn theo thứ tự {#sort-pick}

**Dấu hiệu.** Chọn hay ghép phần tử để tối ưu một tổng; "nhỏ nhất", "lớn nhất"; sau khi sort, quyết định cho từng phần tử là hiển nhiên.

**Khác template.** Đổi tiêu chí sort và việc làm trong vòng quét:

```java
// Minimum Absolute Difference: after sorting, the closest pair is adjacent
Arrays.sort(a);
for (int i = 1; i < a.length; i++) best = Math.min(best, a[i] - a[i - 1]);

// Luck Balance: lose the k important contests with the most luck, win the other important ones
important.sort(Collections.reverseOrder());
for (int i = 0; i < important.size(); i++) total += i < k ? important.get(i) : -important.get(i);
```

**Ví dụ.** Minimum Absolute Difference `[3, -7, 0]`: sort thành `[-7, 0, 3]`, hiệu kề nhau 7 và 3, đáp án 3. Luck Balance, `k = 3`, các trận (may, quan trọng) `[5,1], [2,1], [1,1], [8,1], [10,0], [5,0]`: thua 8, 5, 2 (quan trọng) và mọi trận không quan trọng, thắng trận 1: `15 + 15 − 1 = 29`. Grid Challenge: sort từng hàng rồi kiểm tra mọi cột tăng dần; `["ebacd", "fghij", "olmkn", "trpqs", "xywuv"]` cho `YES`.

### Phạm vi với tới {#reach}

**Dấu hiệu.** Mảng các bước nhảy hay khoảng phủ; hỏi tới được cuối không, ít bước nhất là bao nhiêu, cắt string thành nhiều đoạn nhất sao cho mỗi chữ chỉ nằm trong một đoạn.

**Khác template.** Không sort. Giữ một biến **xa nhất tới được** (`reach`, `far`, `end`) và cập nhật nó bằng `max` khi quét:

```java
// Jump Game: can the last index be reached
int reach = 0;
for (int i = 0; i < nums.length; i++) {
    if (i > reach) return false;                       // i is unreachable, so is everything after it
    reach = Math.max(reach, i + nums[i]);
}
return true;

// Jump Game II: count a jump when the current jump's range is used up
for (int i = 0; i < nums.length - 1; i++) {
    far = Math.max(far, i + nums[i]);
    if (i == end) { jumps++; end = far; }
}
```

Vì sao chỉ cần nhớ chỗ **xa nhất**: tới được `reach` thì tới được mọi index nhỏ hơn (đi từng bước từ chỗ đã tới), nên tập index tới được luôn là đoạn `[0, reach]`.

**Ví dụ.** Jump Game `[2, 3, 1, 1, 4]`: tới được; `[3, 2, 1, 0, 4]`: kẹt ở index 3 (`reach = 3`, index 4 > 3). Jump Game II `[2, 3, 1, 1, 4]`: 2 bước. Partition Labels `"ababcbacadefegdehijhklij"`: `[9, 7, 8]`, với `end` là vị trí xuất hiện **cuối cùng** xa nhất của các chữ đã gặp.

### Số dư chạy: reset khi âm {#balance}

**Dấu hiệu.** Đi vòng qua các trạm, mỗi trạm được thêm và mất một lượng; tìm điểm xuất phát; chuỗi ngoặc có ký tự `*` đóng vai gì cũng được.

**Khác template.** Giữ một **số dư** cộng dồn. Số dư âm tại `i` thì mọi điểm xuất phát trong đoạn hiện tại đều hỏng: bắt đầu lại từ `i + 1`:

```java
// Gas Station
int total = 0, tank = 0, start = 0;
for (int i = 0; i < gas.length; i++) {
    total += gas[i] - cost[i];
    tank += gas[i] - cost[i];
    if (tank < 0) { start = i + 1; tank = 0; }         // no start in [start, i] can work
}
return total >= 0 ? start : -1;

// Valid Parenthesis String: track the range [lo, hi] of possible open counts
if (c == '(') { lo++; hi++; } else if (c == ')') { lo--; hi--; } else { lo--; hi++; }
if (hi < 0) return false;
lo = Math.max(lo, 0);
```

Vì sao bỏ được cả đoạn: xuất phát từ `s`, số dư lần đầu âm tại `i`. Với `t` bất kỳ trong `(s, i]`, số dư từ `s` tới `t − 1` là `≥ 0`; xuất phát từ `t` là bỏ đi phần không âm đó, nên tới `i` số dư càng âm. Còn `total ≥ 0` bảo đảm điểm xuất phát cuối cùng đi hết được vòng.

**Ví dụ.** Gas Station `gas = [1, 2, 3, 4, 5]`, `cost = [3, 4, 5, 1, 2]`: xuất phát ở trạm 3; `gas = [2, 3, 4]`, `cost = [3, 4, 3]`: tổng âm, `-1`. Truck Tour (cùng bài, xăng `[1, 10, 3]`, quãng đường `[5, 3, 4]`): trạm 1. Valid Parenthesis String: `"(*))"` hợp lệ (`*` là `(`), `")("` không.

### Lựa chọn bị ép buộc {#forced}

**Dấu hiệu.** Chia phần tử thành nhóm liên tiếp; gộp các bộ sao cho ra đúng mục tiêu; kiểm tra một thứ tự có thể sinh ra từ các phép đổi chỗ giới hạn.

**Khác template.** Không có lựa chọn nào để cân nhắc: một phần tử **chỉ có một chỗ** hợp lệ (lá nhỏ nhất phải mở một nhóm), hoặc một phần tử **không bao giờ** được dùng (bộ vượt mục tiêu). Lập luận đúng là "mọi lời giải đều phải làm vậy":

```java
// Hand of Straights: the smallest card left cannot sit inside a group, so it starts one
while (!count.isEmpty()) {
    int first = count.firstKey();
    for (int v = first; v < first + groupSize; v++) { /* take one v, or fail */ }
}

// Merge Triplets: a triplet above the target in any coordinate can never be merged in
if (t[0] > target[0] || t[1] > target[1] || t[2] > target[2]) continue;
```

**Ví dụ.** Hand of Straights `[1, 2, 3, 6, 2, 3, 4, 7, 8]`, nhóm 3: `[1,2,3], [2,3,4], [6,7,8]`; `[1, 2, 3, 4, 5]`, nhóm 4: không chia được. Merge Triplets `[[2,5,3],[1,8,4],[1,7,5]]`, mục tiêu `[2,7,5]`: bỏ `[1,8,4]` (8 > 7), gộp hai bộ còn lại được đúng `[2,7,5]`. New Year Chaos: duyệt từ cuối, người số `i + 1` phải đang ở `i`, `i − 1` (1 lần hối lộ) hoặc `i − 2` (2 lần), xa hơn là `Too chaotic`; `[2, 1, 5, 3, 4]` cho 3, `[2, 5, 1, 3, 4]` cho `Too chaotic`.

### Chọn interval kết thúc sớm nhất {#intervals}

**Dấu hiệu.** Chọn nhiều interval không overlap nhất, bỏ ít interval nhất để hết overlap, bắn ít mũi tên nhất.

**Khác template.** Sort theo **end**, giữ interval kết thúc sớm nhất còn tương thích. Exchange argument: trong một lời giải tối ưu, thay interval đầu tiên bằng interval kết thúc sớm nhất vẫn tương thích với phần còn lại (nó kết thúc không muộn hơn), nên số interval không giảm. Đây là bài activity selection của CLRS mục 16.1; dạng này được dạy đầy đủ ở pattern Intervals.

**Ví dụ.** `[1,3], [2,4], [3,5]` (chạm đầu mút không tính là overlap): giữ `[1,3]` rồi `[3,5]`, bỏ 1 interval.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                     | Kết luận                                   |
| --------------------------------------------------------------------- | ------------------------------------------ |
| Ghép phần tử với hệ số / vị trí để tối ưu tổng                         | Sort rồi ghép, chứng minh bằng hoán đổi    |
| "Tới được cuối không", "ít bước nhất", phủ một đoạn                    | Phạm vi với tới                            |
| Đi vòng qua các trạm, số dư không được âm                              | Số dư chạy, reset khi âm                   |
| Phần tử nhỏ nhất chỉ có một chỗ đứng; bộ vượt mục tiêu vô dụng        | Lựa chọn bị ép buộc                        |
| Chọn nhiều interval không overlap nhất                                 | Kết thúc sớm nhất (pattern Intervals)      |
| Đổi tiền ít đồng nhất với mệnh giá tuỳ ý, 0/1 knapsack                | **Không** greedy: DP                       |
| Liệt kê mọi cách                                                       | Backtracking                               |

**Greedy, DP hay Backtracking?**

| Câu hỏi             | Greedy                                    | DP                                    | Backtracking                     |
| ------------------- | ----------------------------------------- | ------------------------------------- | -------------------------------- |
| Mỗi bước            | Một lựa chọn, không xem lại               | Xét mọi lựa chọn, lưu kết quả bài con | Thử mọi lựa chọn, quay lui       |
| Cần chứng minh gì   | Exchange argument                          | Công thức truy hồi đúng               | Không (vét cạn có prune)         |
| Time điển hình      | O(n) hoặc O(n log n)                      | Số state × số lựa chọn                | Exponential                      |
| Vì sao cái kia sai  | Thiếu chứng minh thì có thể sai (`{1,3,4}`, tổng 6) | Chậm hơn khi greedy đã đúng  | Quá chậm khi `n` lớn             |

## Lỗi thường gặp {#pitfalls}

- **Tin greedy mà không chứng minh.** Triệu chứng: sai trên test ẩn. Nguyên nhân: tiêu chí "lớn nhất trước" không có exchange argument; mệnh giá `{1, 3, 4}`, tổng 6 cho 3 đồng thay vì 2. Sửa: viết exchange argument hoặc thử input nhỏ; không chứng minh được thì chuyển sang DP (Coin Change).
- **Tiêu chí sort ngược.** Triệu chứng: Greedy Florist `k = 2`, `[3, 9, 4, 7, 2]` cho 54 thay vì 36. Nguyên nhân: bông rẻ nhận hệ số nhỏ. Sửa: đắt nhất trước (Greedy Florist).
- **Overflow.** Triệu chứng: 100 bông giá `10⁶`, `k = 1` cho 755 032 704 thay vì 5 050 000 000. Nguyên nhân: tổng vượt `int`. Sửa: `long` và nhân bằng `(long) multiplier * price` (Greedy Florist).
- **Đếm bước ở cả index cuối.** Triệu chứng: Jump Game II `[2, 3, 1, 1, 4]` cho 3 thay vì 2. Nguyên nhân: vòng chạy tới `n - 1` nên `i == end` tại index cuối đếm thêm một bước thừa. Sửa: `i < nums.length - 1` (Jump Game II).
- **Quên kiểm tra tổng.** Triệu chứng: Gas Station `gas = [2, 3, 4]`, `cost = [3, 4, 3]` trả 2 thay vì -1. Nguyên nhân: điểm xuất phát cuối cùng chỉ đúng khi tổng xăng đủ cho cả vòng. Sửa: `total >= 0 ? start : -1` (Gas Station, Truck Tour).
- **Đếm hối lộ bằng độ dời.** Triệu chứng: New Year Chaos `[1, 2, 5, 3, 7, 8, 6, 4]` cho 6 thay vì 7. Nguyên nhân: cộng `q[i] − (i + 1)` bỏ qua người bị đẩy lùi rồi lại hối lộ. Sửa: mô phỏng ngược từ cuối, hoặc đếm số người có số lớn hơn đứng trước trong 2 ô (New Year Chaos).
- **Không chặn `lo` ở 0.** Triệu chứng: Valid Parenthesis String sai với `"(*)"`. Nguyên nhân: `lo` âm nghĩa là dùng `*` như `)` khi không còn `(` nào để đóng. Sửa: `lo = Math.max(lo, 0)` sau mỗi ký tự (Valid Parenthesis String).

## Tự kiểm tra {#self-check}

```quiz
q: "`k` người mua `n` bông; bông thứ `x + 1` của một người tốn `(x + 1) × giá`. Tổng nhỏ nhất?" Chọn gì?
- DP trên số bông mỗi người đã mua
- Sort giá giảm dần, bông thứ `i` nhận hệ số `i / k + 1` *
- Backtracking mọi cách chia
- Sort giá tăng dần, mua rẻ trước
why: Tập hệ số tốt nhất là chia đều; với tập đó, bông đắt nhận hệ số nhỏ (hoán đổi một cặp ngược thứ tự làm tổng giảm `(p − q)(x − y)`).
q: Exchange argument chứng minh điều gì?
- Greedy chạy nhanh hơn DP
- Một lời giải tối ưu bất kỳ biến đổi được thành lời giải greedy mà không tệ đi *
- Greedy thử hết mọi khả năng
- Mọi bài tối ưu đều giải được bằng greedy
why: Nếu mọi `O` tối ưu đều đổi được thành `G` với `cost` không tăng thì `cost(G) ≤ cost(O)`: `G` cũng tối ưu.
q: Mệnh giá `{1, 3, 4}`, tổng 6. Greedy "đồng lớn nhất trước" cho mấy đồng, tối ưu mấy đồng?
- 2 và 2
- 3 và 2 *
- 3 và 3
- 2 và 3
why: Greedy lấy `4 + 1 + 1`; tối ưu `3 + 3`. Không có exchange argument bảo vệ lựa chọn `4`, nên bài này cần DP.
q: Jump Game: vì sao chỉ cần nhớ `reach`, index xa nhất tới được?
- Vì chỉ có một đường đi
- Vì tập index tới được luôn là đoạn liên tục `[0, reach]` *
- Vì `nums` đã sorted
- Vì mỗi bước luôn nhảy xa nhất
why: Tới được `reach` thì tới được mọi index nhỏ hơn, nên không cần nhớ từng index.
q: Gas Station: tank âm lần đầu tại trạm `i` khi xuất phát từ `s`. Vì sao bỏ luôn mọi điểm xuất phát trong `(s, i]`?
- Vì các trạm đó có `gas < cost`
- Vì xuất phát muộn hơn chỉ bỏ đi một phần số dư không âm, nên tới `i` vẫn âm *
- Vì đề cho biết đáp án duy nhất
- Vì phải đi theo chiều kim đồng hồ
why: Từ `s` tới trước `t` số dư `≥ 0`; bỏ phần đó thì số dư tại `i` chỉ nhỏ hơn hoặc bằng, vẫn âm.
q: Hand of Straights: vì sao lá nhỏ nhất còn lại phải **mở** một nhóm?
- Vì nó xuất hiện nhiều lần nhất
- Vì không còn lá nào nhỏ hơn để đứng trước nó trong một nhóm liên tiếp *
- Vì sort làm nó đứng đầu
- Vì nhóm nào cũng có lá nhỏ nhất
why: Một lá chỉ đứng giữa hay cuối nhóm khi có lá nhỏ hơn đi trước; lá nhỏ nhất không có, nên lựa chọn bị ép buộc.
```

# Thực hành {#practice}

## Bài mẫu: Greedy Florist {#worked-example}

**Đề.** Một nhóm `k` người muốn mua `n` bông hoa (`1 ≤ n, k ≤ 100`), bông `i` giá gốc `c[i]` (tới `10⁶`). Người bán tính bông thứ `x + 1` mà một người mua với giá `(x + 1) · c[i]`, `x` là số bông người đó đã mua trước. Tìm tổng tiền nhỏ nhất để mua hết.

**Phân tích.** Tối ưu một tổng `hệ số × giá`, hệ số phụ thuộc thứ tự mua của từng người: dạng **sort rồi chọn theo thứ tự**. Hai quan sát (chia đều, ghép đắt với hệ số nhỏ) đã chứng minh ở phần Tính đúng đắn. Tổng tới cỡ `5·10⁹` nên dùng `long`.

**Dry run** với `k = 2`, `c = [3, 9, 4, 7, 2]`, sort tăng dần thành `[2, 3, 4, 7, 9]`, duyệt từ cuối:

```text
i  giá  bought  hệ số = bought/k + 1  tiền         total
4  9    0       1                     9 × 1 = 9    9
3  7    1       1                     7 × 1 = 7    16
2  4    2       2                     4 × 2 = 8    24
1  3    3       2                     3 × 2 = 6    30
0  2    4       3                     2 × 3 = 6    36
```

Brute force trên cả 3 840 phương án (mọi cách gán và mọi thứ tự) cũng cho nhỏ nhất 36.

**Code.**

```java
class Result {
    static long getMinimumCost(int k, int[] c) {
        int[] prices = c.clone();
        Arrays.sort(prices);
        long total = 0;
        int bought = 0;
        for (int i = prices.length - 1; i >= 0; i--) {
            total += (long) (bought / k + 1) * prices[i];
            bought++;
        }
        return total;
    }
}
```

**Độ phức tạp.** O(n log n) time cho sort; O(n) extra space cho bản sao.

**Edge case.**

- `k ≥ n`: mỗi người một bông, mọi hệ số bằng 1, đáp án là tổng giá (`k = 3`, `[2, 5, 6]` cho 13).
- `k = 1`: một người mua hết, hệ số `1, 2, ..., n` theo giá giảm dần.
- Giá bằng nhau: thứ tự giữa chúng không ảnh hưởng tổng.
- `n = 100`, `k = 1`, mọi giá `10⁶`: 5 050 000 000, vượt `int`.

## Luyện template {#template-drill}

```parsons
title: Greedy Florist: most expensive first
---
long getMinimumCost(int k, int[] c) {
    int[] prices = c.clone();
    Arrays.sort(prices);
    long total = 0;
    int bought = 0;
    for (int i = prices.length - 1; i >= 0; i--) {    // @key
        int multiplier = bought / k + 1;              // @key
        total += (long) multiplier * prices[i];       // @key
        bought++;
    }
    return total;
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 16 "Greedy Algorithms": mục 16.1 "An activity-selection problem" (exchange argument cho kết thúc sớm nhất), mục 16.2 "Elements of the greedy strategy" (greedy-choice property, optimal substructure, phản ví dụ 0/1 knapsack so với fractional knapsack).
- Kleinberg, Tardos, _Algorithm Design_, chương 4 "Greedy Algorithms": hai kiểu chứng minh "greedy stays ahead" và exchange argument.
- [cp-algorithms: Scheduling jobs on one machine](https://cp-algorithms.com/schedules/schedule_one_machine.html): đổi chỗ hai việc kề nhau để suy ra thứ tự tối ưu, cùng kỹ thuật với phần Tính đúng đắn.
- [USACO Guide: Greedy Algorithms with Sorting](https://usaco.guide/silver/greedy-sorting)
- [LeetCode tag: Greedy](https://leetcode.com/problem-list/greedy/)
