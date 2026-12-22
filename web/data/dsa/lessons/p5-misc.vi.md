# Lý thuyết {#theory}

## Bài toán {#problem}

Mục này gom bốn kỹ thuật ít gặp khi phỏng vấn nhưng hay gặp ở contest: **meet in the middle**, **sqrt decomposition**, **Mo's algorithm** và **max flow**. Phần lý thuyết chính (Bài toán, Ý tưởng, Thuật toán, Tính đúng đắn, Độ phức tạp) trình bày meet in the middle; ba kỹ thuật còn lại là ba thuật toán riêng, mỗi cái có invariant và độ phức tạp của nó ở phần Các dạng.

**Meet in the middle** dùng khi brute force phải duyệt `2ⁿ` lựa chọn, quá nhiều, nhưng `2^(n/2)` thì được: chia input làm **hai nửa**, brute force riêng từng nửa, rồi **ghép** kết quả hai nửa bằng sort và Binary Search (hoặc hash map). Kỹ thuật này do Horowitz và Sahni đưa ra năm 1974 cho bài subset sum.

**Ký hiệu dùng suốt bài.**

- `a[0..n-1]`: array input, có thể có số âm; `n ≤ 40`.
- `h = ⌊n/2⌋`; nửa trái `a[0..h-1]`, nửa phải `a[h..n-1]`.
- `sum(S)`: tổng các phần tử của một subset `S` (subset rỗng có tổng 0).
- `left[]`: tổng của mọi subset của nửa trái (`2^h` số); `right[]`: tương tự cho nửa phải, đã sort tăng dần.

**Bài đại diện (subset sum gần nhất).** Input: `a` và số nguyên `goal`. Output: giá trị nhỏ nhất của `|sum(S) - goal|` trên mọi subset `S` của `a`.

Ví dụ: `a = [5, -6, 17, 4, -13, 22]`, `goal = 19`. Đáp án 1: subset `{5, 4, -13, 22}` có tổng 18.

## Ý tưởng {#idea}

**Brute force.** Thử mọi subset: `2ⁿ` subset, mỗi subset cộng tối đa `n` số. Với `n = 40` là `2⁴⁰ ≈ 1,1·10¹²` subset, trong khi máy chạy khoảng 10⁸ phép tính mỗi giây.

**Phần bị thừa.** Mỗi subset `S` tách đúng một cách thành phần nằm ở nửa trái (tổng `s`) và phần nằm ở nửa phải (tổng `r`), và `sum(S) = s + r`. Brute force xét mọi cặp `(s, r)`: `2^h · 2^(n-h)` cặp. Nhưng với một `s` cố định, chỉ một `r` có ý nghĩa: số gần `goal - s` nhất. Mọi `r` khác bị thử thừa.

**Quan sát then chốt.** Sort `right[]` một lần. Với mỗi `s`, số gần `goal - s` nhất chỉ có thể là **số đầu tiên `≥ goal - s`** (lower bound) hoặc **số ngay trước nó**, tìm bằng Binary Search trong `O(log 2^(n-h)) = O(n)`. Số lượng việc từ `2ⁿ` còn khoảng `2^(n/2) · n`.

Ví dụ trên, nửa trái `[5, -6, 17]`, nửa phải `[4, -13, 22]`:

```text
left  (8 tổng):   0  5  -6  -1  17  22  11  16
right (đã sort): -13 -9  0   4   9  13  22  26

s     goal - s   lower bound   số trước   |s + r - goal| (hai ứng viên)
0     19         22            13         3, 6
5     14         22            13         8, 1   ← nhỏ nhất
-6    25         26            22         1, 3
-1    20         22            13         2, 7
17    2          4             0          2, 2
22    -3         0             -9         3, 6
11    8          9             4          1, 4
16    3          4             0          1, 3
```

Đáp án 1. Scene dưới chạy đúng bước Binary Search của hàng `s = 5` trên `right[]`: tìm index đầu tiên có giá trị `≥ 14`, được index 6 (giá trị 22); số ngay trước là 13.

```viz
scene: binary-search-lower-bound
input: -13, -9, 0, 4, 9, 13, 22, 26
target: 14
predict: true
```

## Thuật toán {#algorithm}

1. `h = n / 2`. Liệt kê `left[]` = tổng mọi subset của `a[0..h-1]`, `right[]` = tổng mọi subset của `a[h..n-1]`.
2. Sort `right[]`.
3. Với mỗi `s` trong `left[]`: `i` = lower bound của `goal - s` trong `right[]`. Cập nhật đáp án bằng `right[i]` (nếu `i < length`) và `right[i - 1]` (nếu `i > 0`).
4. Trả về đáp án nhỏ nhất.

```java
int minAbsDifference(int[] a, int goal) {          // n <= 40
    int h = a.length / 2;
    int[] left = subsetSums(Arrays.copyOfRange(a, 0, h));
    int[] right = subsetSums(Arrays.copyOfRange(a, h, a.length));
    Arrays.sort(right);
    int best = Integer.MAX_VALUE;
    for (int s : left) {                           // want right[i] closest to goal - s
        int i = lowerBound(right, goal - s);       // first index with right[i] >= goal - s
        if (i < right.length) best = Math.min(best, Math.abs(s + right[i] - goal));
        if (i > 0) best = Math.min(best, Math.abs(s + right[i - 1] - goal));
    }
    return best;
}

int[] subsetSums(int[] a) {                        // all 2^len subset sums, no recursion
    int[] sums = new int[1 << a.length];
    for (int mask = 1; mask < sums.length; mask++) {
        int low = Integer.numberOfTrailingZeros(mask);
        sums[mask] = sums[mask & (mask - 1)] + a[low];   // the mask without its lowest bit, plus a[low]
    }
    return sums;
}

int lowerBound(int[] x, int target) {              // first index with x[i] >= target, or x.length
    int lo = 0, hi = x.length;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (x[mid] >= target) hi = mid; else lo = mid + 1;
    }
    return lo;
}
```

## Tính đúng đắn {#correctness}

**Bổ đề 1 (tách đôi là song ánh).** Ánh xạ `S ↦ (S ∩ trái, S ∩ phải)` là một song ánh giữa các subset của `a` và các cặp (subset nửa trái, subset nửa phải), và `sum(S) = sum(S ∩ trái) + sum(S ∩ phải)`. Vậy tập các tổng `{sum(S)}` đúng bằng tập `{s + r : s ∈ left, r ∈ right}`: không subset nào bị thiếu hay thừa.

**Bổ đề 2 (số gần nhất trong sorted array).** Cho `right[]` sorted và `t = goal - s`; `i` = index đầu tiên có `right[i] ≥ t`. Với mọi `j ≥ i`: `right[j] ≥ right[i] ≥ t` nên `|right[j] - t| ≥ |right[i] - t|`. Với mọi `j < i`: `right[j] ≤ right[i - 1] < t` nên `|right[j] - t| ≥ |right[i - 1] - t|`. Vậy `min_r |s + r - goal| = min_r |r - t|` đạt tại `right[i]` hoặc `right[i - 1]`.

**Kết luận.** Theo Bổ đề 1, đáp án là `min` trên mọi cặp `(s, r)`; theo Bổ đề 2, với mỗi `s` vòng lặp đã xét đúng cặp tốt nhất. Lấy `min` trên mọi `s` cho đáp án đúng.

**`subsetSums` đúng.** Gọi `low` là bit 1 thấp nhất của `mask`. `mask & (mask - 1)` là `mask` bỏ bit đó, nhỏ hơn `mask`, nên `sums` của nó đã được tính (invariant: khi xét `mask`, mọi `sums[m]` với `m < mask` đã đúng). Thêm phần tử `low` vào subset đó được đúng subset `mask`.

## Độ phức tạp {#complexity}

**Time.** Liệt kê: `2^h + 2^(n-h)` tổng, mỗi tổng O(1). Sort `right[]`: `O(2^(n/2) · n)`. Binary Search: `2^h` lần, mỗi lần `O(n)` bước. Tổng **O(2^(n/2) · n)**; `n = 40` là khoảng `2²⁰ · 40 ≈ 4·10⁷`.

**Space.** Hai array `2^(n/2)` số: **O(2^(n/2))**, với `n = 40` là hai array `2²⁰ = 1048576` phần tử.

| Cách giải, `n = 40`, giá trị tới 10⁷, có số âm | Time                           | Space             |
| ---------------------------------------------- | ------------------------------ | ----------------- |
| Brute force mọi subset                         | O(2ⁿ · n) ≈ 4·10¹³             | O(n)              |
| DP theo tổng (knapsack)                        | O(n · khoảng giá trị) ≈ 3·10¹⁰ | O(khoảng giá trị) |
| Meet in the middle                             | O(2^(n/2) · n) ≈ 4·10⁷         | O(2^(n/2))        |

DP theo tổng chỉ dùng được khi tổng nằm trong một khoảng nhỏ; ở đây tổng chạy từ `-4·10⁸` tới `4·10⁸`.

## Các dạng {#variants}

Dạng đầu tiên là meet in the middle với các cách ghép khác nhau. Ba dạng sau là ba thuật toán khác hẳn, đặt chung mục vì cùng ít gặp: mỗi dạng có template, invariant và độ phức tạp riêng.

### Meet in the middle {#meet-in-middle}

**Dấu hiệu.** `n` khoảng 30–40 (đôi khi bốn array mỗi array 200 phần tử); chọn subset hay bộ phần tử theo tổng; giá trị lớn hoặc âm nên DP theo tổng không dùng được.

**Khác template.** Chỉ đổi bước ghép:

```java
// Count subsets with sum exactly x: a hash map of right sums instead of sort + search.
// Values up to 1e9: subset sums (long[] left, right) and the count are long.
Map<Long, Integer> count = new HashMap<>();
for (long r : right) count.merge(r, 1, Integer::sum);
long res = 0;
for (long s : left) res += count.getOrDefault(x - s, 0);

// Exactly n of 2n elements: group sums by how many elements they use
// left.get(k) = sums using k elements of the left half; pair it with right.get(n - k)
```

4Sum II là cùng ý trên bốn array: ghép `A + B` thành `n²` tổng trong hash map, rồi tra `-(c + d)` cho mỗi cặp `C`, `D`: O(n²) thay vì O(n⁴).

**Ví dụ.** `[2, 4, 1, 3, 2]`, đếm subset có tổng 5: 4 subset (`{2, 3}` hai lần vì có hai số 2, `{4, 1}`, `{1, 2, 2}`). Chia `[5, 1, 8, 2, 9, 4]` thành hai nhóm ba phần tử: hiệu tổng nhỏ nhất là 1 (`{5, 8, 2}` và `{1, 9, 4}`).

### Sqrt decomposition {#sqrt-decomp}

**Dấu hiệu.** Xen kẽ update và range query trên array, `n`, `q` tới khoảng 10⁵, phép gộp khó đưa vào Segment Tree, hoặc muốn một lời giải ngắn, dễ đúng.

**Khác template.** Không dùng hai nửa. Chia array thành các **block** dài `B ≈ √n`; `block[b]` giữ tổng của block `b`. Invariant: sau mỗi thao tác, `block[b] = Σ a[i]` với `i / B = b`.

```java
void update(int i, int val) { block[i / B] += val - a[i]; a[i] = val; }   // keeps the invariant
int query(int l, int r) {
    int sum = 0;
    while (l <= r && l % B != 0) sum += a[l++];              // loose elements on the left
    while (l + B - 1 <= r) { sum += block[l / B]; l += B; }   // whole blocks
    while (l <= r) sum += a[l++];                             // loose elements on the right
    return sum;
}
```

Mỗi query đọc tối đa `2(B - 1)` phần tử lẻ và `n / B` block: chọn `B = √n` được **O(√n)** mỗi query, O(1) mỗi update.

**Ví dụ.** `a = 2 5 1 | 4 3 6 | 7 2 8`, `B = 3`, `block = [8, 13, 17]`. `sum(1..7) = a[1] + a[2] + block[1] + a[6] + a[7] = 5 + 1 + 13 + 7 + 2 = 28`. Gán `a[4] = 10` thì `block[1]` thành 20 và `sum(1..7)` thành 35.

### Mo's algorithm {#mo}

**Dấu hiệu.** Nhiều range query `[l, r]` **biết trước hết** (offline), không có update, và kết quả **không gộp được** từ hai nửa (số giá trị khác nhau trong range); nhưng thêm hay bớt một phần tử ở đầu window thì cập nhật được trong O(1).

**Khác template.** Sort query theo `(l / B, r)`, giữ một window `[curL, curR]` và dời hai đầu sang query kế tiếp, mỗi bước gọi `add` hoặc `remove`:

```java
Arrays.sort(order, (x, y) -> q[x][0] / B != q[y][0] / B ? q[x][0] / B - q[y][0] / B : q[x][1] - q[y][1]);
for (int id : order) {
    int l = q[id][0], r = q[id][1];
    while (curR < r) add(a[++curR]);
    while (curL > l) add(a[--curL]);
    while (curR > r) remove(a[curR--]);
    while (curL < l) remove(a[curL++]);
    ans[id] = distinct;                      // add / remove keep cnt[] and distinct up to date
}
```

Vì sao nhanh: trong một block của `l`, `r` tăng dần nên `curR` đi tổng cộng O(n) mỗi block, tức `O(n · n/B)`; `curL` chỉ dịch trong phạm vi một block, `O(B)` mỗi query. Với `B = √n`: **O((n + q) · √n)** lần `add` / `remove`.

**Ví dụ.** `a = [1, 2, 1, 3, 2, 2, 4, 1, 3]`, `B = 3`, năm query `[0, 4]`, `[5, 8]`, `[1, 3]`, `[2, 7]`, `[0, 8]`. Thứ tự sau khi sort: `[1, 3]`, `[0, 4]`, `[2, 7]`, `[0, 8]` (block 0), rồi `[5, 8]` (block 1); tổng cộng 20 lần `add` / `remove`. Đáp án theo thứ tự ban đầu: 3, 4, 3, 4, 4.

### Max flow và min cut {#max-flow}

**Dấu hiệu.** Directed graph có **capacity** trên edge, hỏi lượng lớn nhất truyền được từ `s` tới `t`; ghép cặp tối đa giữa hai nhóm (người – việc, nam – nữ); số đường đi không chung edge nhiều nhất; cắt ít edge nhất để tách `s` khỏi `t`.

**Khác template.** Một thuật toán khác hẳn. **Ford–Fulkerson**: lặp lại việc tìm một **augmenting path** từ `s` tới `t` trên **residual graph** (edge còn capacity dư), đẩy thêm lượng bằng capacity dư nhỏ nhất trên path, và **tăng capacity của reverse edge** tương ứng. **Edmonds–Karp** là Ford–Fulkerson với path tìm bằng BFS (ít edge nhất):

```java
while (true) {
    int[] parent = bfs(cap, s, t);                     // shortest augmenting path, or null
    if (parent == null) break;
    long push = Long.MAX_VALUE;
    for (int v = t; v != s; v = parent[v]) push = Math.min(push, cap[parent[v]][v]);
    for (int v = t; v != s; v = parent[v]) {
        cap[parent[v]][v] -= push;
        cap[v][parent[v]] += push;                     // reverse edge: the push can be undone later
    }
    flow += push;
}
```

**Max-flow min-cut theorem** (CLRS chương 26): flow là cực đại khi và chỉ khi residual graph không còn augmenting path, và khi đó giá trị flow bằng tổng capacity của **cut** nhỏ nhất tách `s` khỏi `t`. Edmonds–Karp chạy **O(V · E²)**.

**Ví dụ.** `s = 0`, `t = 3`, edge `0→1 (3)`, `0→2 (2)`, `1→2 (1)`, `1→3 (2)`, `2→3 (3)`. BFS tìm lần lượt `0→1→3` (đẩy 2), `0→2→3` (đẩy 2), `0→1→2→3` (đẩy 1): max flow 5, bằng cut `{0}` có capacity `3 + 2`. Vì sao cần reverse edge: graph `s→a, s→b, a→b, a→t, b→t`, mọi capacity 1. Nếu path đầu tiên là `s→a→b→t`, không có reverse edge thì không còn path nào (flow 1), trong khi max flow là 2; reverse edge `b→a` cho path `s→b→a→t`.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                      | Kết luận                               |
| ---------------------------------------------------------------------- | -------------------------------------- |
| `n` khoảng 30–40, chọn subset theo tổng, giá trị lớn hoặc âm           | Meet in the middle                     |
| Bốn array, đếm bộ bốn có tổng 0                                        | Meet in the middle: hai cặp, hash map  |
| `n ≤ 20`, state cần biết phần tử nào đã dùng                           | Bitmask DP (pattern riêng)             |
| Update xen kẽ range query, muốn cài nhanh, `n` tới 10⁵                 | Sqrt decomposition (hoặc Segment Tree) |
| Nhiều range query offline, kết quả không gộp được từ hai nửa           | Mo's algorithm                         |
| Query sau phụ thuộc đáp án query trước (online)                        | Không dùng được Mo                     |
| Capacity trên edge, ghép cặp tối đa, cắt ít edge nhất để tách hai node | Max flow / min cut                     |

**Meet in the middle, Bitmask DP hay DP theo tổng?**

| Câu hỏi            | Meet in the middle                   | Bitmask DP                     | DP theo tổng (knapsack)               |
| ------------------ | ------------------------------------ | ------------------------------ | ------------------------------------- |
| `n` hợp lý         | 30–40                                | ≤ 20                           | Tới vài nghìn                         |
| Cần gì ở bài       | Ghép được hai nửa bằng sort / hash   | Lời giải phụ thuộc set đã dùng | Tổng nằm trong khoảng nhỏ             |
| Time               | O(2^(n/2) · n)                       | O(2ⁿ · n) trở lên              | O(n · S)                              |
| Vì sao cái kia sai | `n = 20` thì bitmask DP đơn giản hơn | `n = 40` thì `2⁴⁰` quá lớn     | Giá trị 10⁷ hay số âm làm `S` quá lớn |

## Lỗi thường gặp {#pitfalls}

- **Liệt kê bằng recursion và `List<Integer>`.** Triệu chứng: TLE với `n = 40`. Nguyên nhân: `2²⁰` lần boxing và gọi hàm. Sửa: `int[1 << k]`, dựng mỗi tổng từ mask bỏ bit thấp nhất (Closest Subsequence Sum).
- **Chỉ xét insertion point.** Triệu chứng: đáp án lớn hơn đúng. Nguyên nhân: số gần nhất có thể là số **ngay trước** lower bound (hàng `s = 5` ở ví dụ: 13, không phải 22). Sửa: xét cả `right[i]` và `right[i - 1]`, kiểm tra biên `i < length`, `i > 0` (Closest Subsequence Sum).
- **Ghép hai nửa không khớp số phần tử.** Triệu chứng: nhóm có nhiều hơn `n` phần tử. Nguyên nhân: lấy `k` phần tử bên trái phải đi với đúng `n - k` bên phải. Sửa: nhóm tổng theo số phần tử trước khi tìm (Partition Array Into Two Arrays to Minimize Sum Difference).
- **Overflow khi đếm.** Triệu chứng: số đếm âm. Nguyên nhân: số subset có thể tới `2⁴⁰`, vượt `int`; tổng tới `40 · 10⁹` cũng vượt `int`. Sửa: đếm và cộng bằng `long` (Meet in the Middle trên CSES).
- **Quên reverse edge.** Triệu chứng: max flow nhỏ hơn đúng. Nguyên nhân: không "rút lại" được flow đã đẩy theo path xấu. Sửa: `cap[v][u] += push` mỗi lần đẩy (Download Speed).
- **Capacity tràn `int`.** Triệu chứng: flow âm. Nguyên nhân: capacity tới 10⁹, cộng nhiều path. Sửa: `long` (Download Speed).
- **Mo cho query online, hoặc block sai cỡ.** Triệu chứng: không sort được, hoặc chạy O(n·q). Sửa: Mo chỉ dùng offline; `B ≈ √n`.

## Tự kiểm tra {#self-check}

```quiz
q: `n = 36`, chọn subset có tổng gần `goal` nhất, giá trị tới 10⁸ và có số âm. Chọn gì?
- Bitmask DP trên 2³⁶ mask
- DP theo tổng (knapsack)
- Meet in the middle: hai nửa 2¹⁸ tổng, sort một nửa, Binary Search *
- Greedy lấy số lớn trước
why: 2³⁶ ≈ 6,9·10¹⁰ quá lớn; khoảng giá trị của tổng quá rộng cho knapsack; hai nửa chỉ có 2 · 2¹⁸ tổng.
q: Vì sao mỗi subset của cả array được xét đúng một lần khi ghép hai nửa?
- Vì `left[]` đã sort
- Vì mỗi subset tách đúng một cách thành phần trái và phần phải, và tổng của nó là tổng hai phần *
- Vì Binary Search không bỏ sót
- Vì hai nửa có cùng độ dài
why: Đây là song ánh `S ↦ (S ∩ trái, S ∩ phải)` ở Bổ đề 1.
q: Sau lower bound `i` của `goal - s` trong `right[]` đã sort, cần xét những ứng viên nào?
- Chỉ `right[i]`
- `right[i]` và `right[i - 1]` *
- `right[i - 1]` và `right[i + 1]`
- Mọi phần tử của `right[]`
why: Mọi số từ `i` trở đi không gần hơn `right[i]`, mọi số trước `i` không gần hơn `right[i - 1]` (Bổ đề 2).
q: Time của meet in the middle với `n` phần tử là bao nhiêu?
- O(2ⁿ)
- O(2^(n/2) · n) *
- O(n²)
- O(n · 2ⁿ)
why: Mỗi nửa có 2^(n/2) tổng; sort và 2^(n/2) lần Binary Search, mỗi lần O(n).
q: Đếm số giá trị khác nhau trong 10⁵ range query biết trước, không có update. Kỹ thuật nào trong mục này hợp?
- Meet in the middle
- Sqrt decomposition với tổng mỗi block
- Mo's algorithm *
- Max flow
why: Số giá trị khác nhau không gộp được từ hai nửa, nhưng thêm / bớt một phần tử cập nhật được trong O(1); query offline nên sort được.
q: Trong Edmonds–Karp, reverse edge dùng để làm gì?
- Để graph thành undirected
- Để sau này có thể rút lại flow đã đẩy theo một path xấu *
- Để BFS chạy nhanh hơn
- Để đếm số path
why: Không có reverse edge, ví dụ `s→a→b→t` đẩy trước làm flow kẹt ở 1 thay vì 2.
```

# Thực hành {#practice}

## Bài mẫu: Closest Subsequence Sum {#worked-example}

**Đề.** Cho array số nguyên `nums` (`1 ≤ n ≤ 40`, giá trị tới `±10⁷`) và `goal` (tới `±10⁹`). Chọn một subsequence (được chọn rỗng); trả về giá trị nhỏ nhất của `|tổng - goal|`.

**Phân tích.** Subsequence ở đây chỉ là một subset (tổng không phụ thuộc thứ tự). `n ≤ 40`: brute force `2⁴⁰` quá chậm; giá trị âm và lớn nên DP theo tổng không dùng được; `2²⁰` thì được. Dạng **meet in the middle**, đúng template. Tổng một nửa không vượt `20 · 10⁷ = 2·10⁸`, và `goal - s` không vượt `1,2·10⁹`: vẫn vừa `int`.

**Dry run** với `nums = [3, -8, 10, 6, -4]`, `goal = 14`. `h = 2`: nửa trái `[3, -8]`, nửa phải `[10, 6, -4]`.

```text
left  (theo mask):  0  3  -8  -5
right (đã sort):   -4  0   2   6   6  10  12  16      (8 số, index 0..7)

s    goal - s  i  right[i]           right[i - 1]        best
0    14        7  16: |16 - 14| = 2  12: |12 - 14| = 2   2
3    11        6  12: |15 - 14| = 1  10: |13 - 14| = 1   1
-8   22        8  (i = 8: hết array) 16: |8 - 14| = 6    1
-5   19        8  (i = 8: hết array) 16: |11 - 14| = 3   1
```

Đáp án 1, ví dụ `{3, 10}` có tổng 13 hoặc `{3, 10, 6, -4}` có tổng 15. Brute force cả 32 subset cũng ra 1. Hai hàng cuối cho thấy vì sao phải kiểm tra `i < right.length`.

**Code.**

```java
class Solution {
    public int minAbsDifference(int[] nums, int goal) {
        int h = nums.length / 2;
        int[] left = subsetSums(Arrays.copyOfRange(nums, 0, h));
        int[] right = subsetSums(Arrays.copyOfRange(nums, h, nums.length));
        Arrays.sort(right);
        int best = Integer.MAX_VALUE;
        for (int s : left) {
            int i = lowerBound(right, goal - s);
            if (i < right.length) best = Math.min(best, Math.abs(s + right[i] - goal));
            if (i > 0) best = Math.min(best, Math.abs(s + right[i - 1] - goal));
            if (best == 0) return 0;                   // cannot do better
        }
        return best;
    }

    private int[] subsetSums(int[] a) {
        int[] sums = new int[1 << a.length];
        for (int mask = 1; mask < sums.length; mask++) {
            int low = Integer.numberOfTrailingZeros(mask);
            sums[mask] = sums[mask & (mask - 1)] + a[low];
        }
        return sums;
    }

    private int lowerBound(int[] x, int target) {
        int lo = 0, hi = x.length;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (x[mid] >= target) hi = mid; else lo = mid + 1;
        }
        return lo;
    }
}
```

**Độ phức tạp.** O(2^(n/2) · n) time, O(2^(n/2)) extra space.

**Edge case.**

- `n = 1`: nửa trái rỗng (`left = [0]`), nửa phải có 2 tổng. `[5]`, `goal = 3`: đáp án 2.
- Mọi tổng đều lớn hơn `goal` (`[1, 2, 3]`, `goal = -7`): lower bound luôn là `i = 0`, chỉ xét `right[0]`; subset rỗng cho 7.
- Có subset trúng `goal`: trả 0 ngay, không cần duyệt tiếp.

## Luyện template {#template-drill}

```parsons
title: Meet in the middle: closest subset sum
---
int[] left = subsetSums(Arrays.copyOfRange(a, 0, h));
int[] right = subsetSums(Arrays.copyOfRange(a, h, a.length));
Arrays.sort(right);                                                          // @key
int best = Integer.MAX_VALUE;
for (int s : left) {
    int i = lowerBound(right, goal - s);                                     // @key
    if (i < right.length) best = Math.min(best, Math.abs(s + right[i] - goal));
    if (i > 0) best = Math.min(best, Math.abs(s + right[i - 1] - goal));     // @key
}
return best;
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 26 "Maximum Flow": mục 26.1 "Flow networks", 26.2 "The Ford-Fulkerson method" (residual network, augmenting path, max-flow min-cut theorem, Edmonds–Karp), 26.3 "Maximum bipartite matching".
- [USACO Guide: Meet In The Middle](https://usaco.guide/gold/meet-in-the-middle)
- [cp-algorithms: Sqrt Decomposition](https://cp-algorithms.com/data_structures/sqrt_decomposition.html): cả sqrt decomposition lẫn Mo's algorithm và phân tích O((N + Q)√N).
- [cp-algorithms: Maximum flow, Ford-Fulkerson and Edmonds-Karp](https://cp-algorithms.com/graph/edmonds_karp.html)
