# Lý thuyết {#theory}

## Bài toán {#problem}

Mục này giải một bài toán chung: trả lời nhiều **range query** trên một array **bị sửa xen kẽ**. Ba cấu trúc dữ liệu được dạy ở đây (segment tree, Fenwick tree, sparse table) khác nhau ở chỗ chúng chịu được loại update nào và phép gộp nào.

**Bài toán dynamic range query.** Cho array `a[0..n-1]` và một phép gộp `⊕` có tính **associative** (`(x ⊕ y) ⊕ z = x ⊕ (y ⊕ z)`) với **identity element** `e` (`x ⊕ e = e ⊕ x = x`). Xử lý lần lượt `q` thao tác:

- `update(i, x)`: gán `a[i] = x`;
- `query(l, r)`, `0 ≤ l ≤ r < n`: trả về `a[l] ⊕ a[l+1] ⊕ ... ⊕ a[r]`.

Phép gộp hay gặp: tổng (`+`, `e = 0`), min (`e = +∞`), max (`e = -∞`), gcd (`e = 0`). Ràng buộc điển hình: `n, q ≤ 2·10⁵`.

**Ký hiệu dùng suốt bài.**

- `[l, r]`: range được hỏi, hai đầu tính cả.
- Node `k` của segment tree **phụ trách** range `[lo, hi]`; `mid = (lo + hi) / 2`; `t[k] = a[lo] ⊕ ... ⊕ a[hi]`.
- `log n` là log cơ số 2.

**Ví dụ (⊕ là tổng).** `a = [5, 8, 6, 3, 2, 9, 4, 1]`. `query(2, 6) = 6 + 3 + 2 + 9 + 4 = 24`. Sau `update(5, 3)`, `query(2, 6) = 6 + 3 + 2 + 3 + 4 = 18`.

Segment tree là template chính vì nó chỉ cần `⊕` associative. Fenwick tree ngắn hơn nhưng cần phép ngược (tổng, đếm, xor). Sparse table trả lời O(1) nhưng chỉ cho array không đổi. Lazy propagation mở rộng segment tree cho update cả một range.

## Ý tưởng {#idea}

**Brute force.** Có hai cách hiển nhiên, mỗi cách nhanh ở một thao tác và chậm ở thao tác kia:

| Cách                                       | `update` | `query` | `q` thao tác, tệ nhất |
| ------------------------------------------ | -------- | ------- | --------------------- |
| Giữ nguyên array, query cộng từng phần tử  | O(1)     | O(n)    | O(q·n)                |
| Prefix sum `pre[j] = a[0] + ... + a[j-1]`  | O(n)     | O(1)    | O(q·n)                |

Với `n = q = 2·10⁵` là `4·10¹⁰` phép tính, trong khi máy chạy khoảng `10⁸` phép tính mỗi giây.

**Phần bị lặp.** Cách thứ nhất cộng lại từ đầu những đoạn đã cộng ở query trước (`query(2, 6)` rồi `query(2, 7)` cộng lại `6 + 3 + 2 + 9 + 4`). Cách thứ hai lưu sẵn kết quả, nhưng lưu theo prefix: phần tử `a[i]` nằm trong `n - i` prefix, nên một update làm hỏng tới `n` giá trị đã lưu.

**Quan sát then chốt.** Hãy lưu kết quả của một họ đoạn "chuẩn" có hai tính chất:

1. mọi `[l, r]` ghép được từ O(log n) đoạn chuẩn rời nhau, nên query chỉ gộp O(log n) giá trị;
2. mỗi index nằm trong O(log n) đoạn chuẩn, nên update chỉ sửa O(log n) giá trị.

Họ đoạn có cả hai tính chất: `[0, n-1]`, hai nửa của nó, bốn phần tư, ... cho tới từng phần tử. Xếp chúng thành binary tree, ta có **segment tree**. Mỗi node ghi `[range]=tổng`:

```text
                           [0..7]=38
               +---------------+---------------+
           [0..3]=22                       [4..7]=16
       +-------+-------+               +-------+-------+
   [0..1]=13        [2..3]=9       [4..5]=11        [6..7]=5
   +---+---+       +---+---+       +---+---+       +---+---+
 [0]=5   [1]=8   [2]=6   [3]=3   [4]=2   [5]=9   [6]=4   [7]=1
```

`query(2, 6)` ghép từ ba đoạn chuẩn `[2..3]`, `[4..5]`, `[6]`: `9 + 11 + 4 = 24`, ba giá trị thay vì năm phần tử. Index 5 nằm trong đúng bốn đoạn `[5]`, `[4..5]`, `[4..7]`, `[0..7]`, mỗi level một đoạn: `update(5, 3)` chỉ sửa bốn node đó.

## Thuật toán {#algorithm}

Root là node 1, phụ trách `[0, n-1]`. Node `k` phụ trách `[lo, hi]` với `lo < hi` có hai child: node `2k` phụ trách `[lo, mid]` và node `2k + 1` phụ trách `[mid + 1, hi]`. Leaf là node có `lo == hi`. Cả tree nằm trong một array `t[]` cỡ `4n`, không cần class Node.

1. **build(k, lo, hi).** Leaf: `t[k] = a[lo]`. Node trong: build hai child, rồi `t[k] = t[2k] ⊕ t[2k+1]`.
2. **update(k, lo, hi, i, x).** Đi xuống child có range chứa `i` cho tới leaf, gán `t[leaf] = x`, rồi trên đường quay lên tính lại `t[k] = t[2k] ⊕ t[2k+1]`.
3. **query(k, lo, hi, l, r).** Xét quan hệ giữa `[lo, hi]` và `[l, r]`:
   1. rời nhau (`r < lo` hoặc `hi < l`): trả `e`;
   2. `[lo, hi]` nằm trọn trong `[l, r]`: trả `t[k]`;
   3. giao một phần: gọi hai child, trả `trái ⊕ phải`.

```java
class SegmentTree {
    final int n;
    final long[] t;                                   // t[k] = sum of the range node k covers

    SegmentTree(int[] a) {
        n = a.length;
        t = new long[4 * n];                          // 4n nodes are always enough
        build(a, 1, 0, n - 1);
    }

    void build(int[] a, int k, int lo, int hi) {
        if (lo == hi) { t[k] = a[lo]; return; }       // leaf
        int mid = (lo + hi) / 2;
        build(a, 2 * k, lo, mid);
        build(a, 2 * k + 1, mid + 1, hi);
        t[k] = t[2 * k] + t[2 * k + 1];               // combine: +, min, max, gcd...
    }

    void update(int k, int lo, int hi, int i, int x) {    // a[i] = x: update(1, 0, n - 1, i, x)
        if (lo == hi) { t[k] = x; return; }
        int mid = (lo + hi) / 2;
        if (i <= mid) update(2 * k, lo, mid, i, x);
        else update(2 * k + 1, mid + 1, hi, i, x);
        t[k] = t[2 * k] + t[2 * k + 1];               // recompute on the way back up
    }

    long query(int k, int lo, int hi, int l, int r) {     // a[l..r]: query(1, 0, n - 1, l, r)
        if (r < lo || hi < l) return 0;               // disjoint: the identity
        if (l <= lo && hi <= r) return t[k];          // fully inside: the stored answer
        int mid = (lo + hi) / 2;                      // partial overlap: ask both children
        return query(2 * k, lo, mid, l, r) + query(2 * k + 1, mid + 1, hi, l, r);
    }
}
```

**Vì sao `4n`.** Tree có height `h = ⌈log n⌉`, index node lớn nhất nhỏ hơn `2^(h+1) < 4n`. Cấp `2n` là thiếu: với `n = 6`, node `[4]` mang index 13, lớn hơn `2n = 12`.

Query `query(2, 6)` trên array ví dụ đi qua 9 node:

```text
node      giá trị  quan hệ với [2, 6]   kết quả
[0..7]    38       một phần             hỏi hai child
[0..3]    22       một phần             hỏi hai child
[0..1]    13       rời nhau             0
[2..3]    9        nằm trọn             9
[4..7]    16       một phần             hỏi hai child
[4..5]    11       nằm trọn             11
[6..7]    5        một phần             hỏi hai child
[6]       4        nằm trọn             4
[7]       1        rời nhau             0
tổng: 9 + 11 + 4 = 24
```

`update(5, 3)` sửa đúng bốn node trên path từ leaf `[5]` lên root:

```text
[5]      9 → 3    leaf: gán giá trị mới
[4..5]  11 → 5    = [4] + [5] = 2 + 3
[4..7]  16 → 10   = [4..5] + [6..7] = 5 + 5
[0..7]  38 → 32   = [0..3] + [4..7] = 22 + 10
```

## Tính đúng đắn {#correctness}

**Invariant (I).** Với mọi node `k` phụ trách `[lo, hi]`: `t[k] = a[lo] ⊕ a[lo+1] ⊕ ... ⊕ a[hi]`.

**build thiết lập (I).** Quy nạp theo height của node. Leaf: `t[k] = a[lo]`. Node trong: theo giả thiết quy nạp hai child đúng, và vì `⊕` associative, `(a[lo] ⊕ ... ⊕ a[mid]) ⊕ (a[mid+1] ⊕ ... ⊕ a[hi]) = a[lo] ⊕ ... ⊕ a[hi]`.

**update giữ (I).** `t[k]` chỉ phụ thuộc vào `a[lo..hi]`, nên sau khi gán `a[i] = x`, chỉ những node có `lo ≤ i ≤ hi` có thể sai. Đó đúng là các node trên path từ root tới leaf `i`, và `update` đi qua đúng path đó. Nó tính lại theo post-order (child xong rồi mới tới parent), nên lúc tính `t[k]` hai child đã đúng; khi về tới root, (I) đúng lại cho mọi node.

**query trả đúng.** Mệnh đề: `query(k, lo, hi, l, r)` trả về `⊕` của `a` trên `[lo, hi] ∩ [l, r]` (là `e` nếu giao rỗng). Quy nạp theo height:

- giao rỗng: trả `e`, đúng;
- `[lo, hi] ⊆ [l, r]`: giao là `[lo, hi]`, trả `t[k]`, đúng theo (I);
- còn lại: giao bằng (giao với `[lo, mid]`) nối tiếp (giao với `[mid+1, hi]`); theo giả thiết quy nạp hai lời gọi trả đúng hai phần, và gộp trái trước phải đúng nhờ associative. Không cần commutative: thứ tự các phần tử được giữ.

Gọi ở root, `[0, n-1] ∩ [l, r] = [l, r]`: kết quả đúng.

**Vì sao query chỉ thăm O(log n) node.** Gọi một node là **một phần** nếu range của nó giao `[l, r]` mà không nằm trọn trong đó. Range như vậy phải chứa cả `l - 1` và `l`, hoặc cả `r` và `r + 1`: nó cắt ngang một biên của `[l, r]`. Các range trên cùng một level rời nhau, nên mỗi level có nhiều nhất một node cắt biên trái và một node cắt biên phải, tức **nhiều nhất 2 node một phần**. Chỉ node một phần mới gọi xuống, nên level sau có nhiều nhất 4 node được thăm. Height là `⌈log n⌉`, vậy mỗi query thăm O(log n) node. Đo thật: `n = 10⁵`, `2·10⁵` query ngẫu nhiên, nhiều nhất 67 node một query.

## Độ phức tạp {#complexity}

- **build**: mỗi node một lần, tree có `2n - 1` node: **O(n)**.
- **update**: một node mỗi level: **O(log n)**.
- **query**: nhiều nhất 4 node mỗi level: **O(log n)**.
- **Space**: array `t` cỡ `4n`: **O(n)**. Recursion sâu `⌈log n⌉ + 1`.

Tổng cho `q` thao tác: O(n + q log n), so với O(q·n) của hai cách brute force. Với `n = q = 2·10⁵`: khoảng `2·10⁵ × 4 × 18 ≈ 1.4·10⁷` node thay vì `4·10¹⁰` phép cộng.

| Cấu trúc       | Dựng       | Update một phần tử | Query range | Extra space | Điều kiện trên `⊕`          |
| -------------- | ---------- | ------------------ | ----------- | ----------- | --------------------------- |
| Array thô      | O(1)       | O(1)               | O(n)        | O(1)        | bất kỳ                      |
| Prefix sum     | O(n)       | O(n)               | O(1)        | O(n)        | có phép ngược (tổng, xor)   |
| Segment tree   | O(n)       | O(log n)           | O(log n)    | O(n)        | associative                 |
| Fenwick tree   | O(n log n) | O(log n)           | O(log n)    | O(n)        | có phép ngược               |
| Sparse table   | O(n log n) | không hỗ trợ       | O(1)        | O(n log n)  | idempotent (min, max, gcd)  |

Fenwick tree dựng bằng `n` lần `add` như template bên dưới; có cách dựng O(n) nhưng hiếm khi cần.

## Các dạng {#variants}

Năm dạng dưới đây khác nhau ở ba câu hỏi: phép gộp là gì, update một phần tử hay cả range, và array được index theo **vị trí** hay theo **giá trị**.

### Point update, range sum {#point-sum}

**Dấu hiệu.** Hai loại lệnh xen kẽ: sửa một phần tử, hỏi tổng một range (hoặc xor, đếm). Đây chính là template.

**Khác template: Fenwick tree, ngắn hơn.** Với phép gộp có phép ngược, Fenwick tree (Binary Indexed Tree, BIT) làm cùng việc trong khoảng 10 dòng. Nó đánh index **từ 1**. Gọi `lowbit(i) = i & -i`, bit 1 thấp nhất của `i`; ô `tree[i]` giữ tổng của `lowbit(i)` phần tử kết thúc tại `i`, tức `a[i - lowbit(i) + 1..i]`.

```java
class Fenwick {
    final long[] tree;                                // 1-indexed: tree[0] is unused
    Fenwick(int n) { tree = new long[n + 1]; }
    void add(int i, long delta) {                     // a[i] += delta
        for (; i < tree.length; i += i & -i) tree[i] += delta;
    }
    long prefix(int i) {                              // a[1] + ... + a[i]
        long s = 0;
        for (; i > 0; i -= i & -i) s += tree[i];
        return s;
    }
    long range(int l, int r) { return prefix(r) - prefix(l - 1); }
}
```

Cùng array ví dụ, đánh lại index từ 1 (`a[1] = 5`, ..., `a[8] = 1`):

```text
i   binary   i & -i   tree[i] giữ   giá trị
1   0001     1        a[1]          5
2   0010     2        a[1..2]       13
3   0011     1        a[3]          6
4   0100     4        a[1..4]       22
5   0101     1        a[5]          2
6   0110     2        a[5..6]       11
7   0111     1        a[7]          4
8   1000     8        a[1..8]       38

prefix(7): i = 7 → 6 → 4 → 0,  tree[7] + tree[6] + tree[4] = 4 + 11 + 22 = 37
add(3, v): i = 3 → 4 → 8, sửa tree[3], tree[4], tree[8]
```

`prefix(i)` mỗi bước xoá bit 1 thấp nhất của `i`, nên tách `[1, i]` thành các khối rời nhau, nhiều nhất `⌊log i⌋ + 1` khối. `add(i)` đi qua đúng các ô có khối chứa `i`. Cả hai O(log n). Range sum là hiệu hai prefix, nên Fenwick cần phép ngược: nó không làm được range min.

- Đề **gán** `a[i] = x`: Fenwick chỉ cộng, nên gọi `add(i, x - a[i])` và giữ array `a` để lần sau còn biết giá trị cũ.
- Đề **cộng `v` vào cả range** rồi hỏi **một phần tử**: dựng Fenwick trên difference array `d[i] = a[i] - a[i-1]`. Cộng `v` vào `a[l..r]` là `add(l, v)`, `add(r + 1, -v)`; `a[i] = prefix(i)`. Ví dụ cộng 5 vào `a[3..6]` (đánh từ 1) của array ví dụ cho `5 8 11 8 7 14 4 1`.

### Đổi phép gộp: min, max, gcd {#other-merge}

**Dấu hiệu.** Range min / max / gcd trên array có update; "tìm vị trí đầu tiên có giá trị ít nhất `x`" khi giá trị thay đổi dần.

**Khác template.** Chỉ hai dòng: dòng gộp và identity của nhánh rời nhau.

```java
t[k] = Math.min(t[2 * k], t[2 * k + 1]);              // combine (build and update)
if (r < lo || hi < l) return Integer.MAX_VALUE;        // identity of min (query)
```

Điều kiện để dùng được: giá trị của một node **tính được từ giá trị của hai child**. Tổng, min, max, gcd đều được; "số giá trị khác nhau trong range" thì không, vì biết số giá trị khác nhau của hai nửa chưa suy ra được của cả range. Khi phép gộp phức tạp hơn, mỗi node giữ một bộ giá trị (ví dụ max và vị trí của nó).

**Đi xuống theo giá trị (descent).** Với max tree, vị trí đầu tiên có `a[i] ≥ x` tìm được trong O(log n): ở mỗi node, nếu child trái còn giá trị đủ lớn thì đi trái, ngược lại đi phải.

```java
int firstAtLeast(int k, int lo, int hi, int x) {      // t is a max tree; -1 if none
    if (t[k] < x) return -1;                          // nothing in this range is big enough
    if (lo == hi) return lo;
    int mid = (lo + hi) / 2;
    if (t[2 * k] >= x) return firstAtLeast(2 * k, lo, mid, x);   // leftmost: try left first
    return firstAtLeast(2 * k + 1, mid + 1, hi, x);
}
```

**Ví dụ.** Trên array ví dụ: min tree cho `min(2, 6) = 2`. Max tree cho vị trí đầu tiên có giá trị ít nhất 7 là index 1 (`a[1] = 8`), ít nhất 9 là index 5, ít nhất 10 là `-1`. Bài đặt phòng khách sạn dùng đúng descent này rồi trừ số phòng đã đặt bằng một `update`.

Segment tree cũng dựng được trên **giá trị** thay vì vị trí: Longest Increasing Subsequence II giữ `best[v]` = độ dài subsequence tốt nhất kết thúc bằng giá trị `v`, mỗi phần tử hỏi max trên range giá trị `[v - k, v - 1]` rồi update tại `v`.

### Đếm theo giá trị: Fenwick trên giá trị {#count-by-value}

**Dấu hiệu.** "Bao nhiêu phần tử **phía sau / phía trước** nhỏ hơn (lớn hơn) phần tử này", đếm inversion, đếm cặp `i < j` thoả một điều kiện trên giá trị. Giá trị lớn hay âm thì phải **coordinate compression** trước.

**Khác template.** Index của Fenwick là **thứ hạng của giá trị**, không phải vị trí. Duyệt array theo thứ tự đề cần (từ phải sang để đếm "phía sau"); với mỗi phần tử, hỏi `prefix(rank - 1)` (số phần tử đã gặp nhỏ hơn nó) rồi mới `add(rank, 1)`.

```java
List<Integer> countSmaller(int[] nums) {
    int[] sorted = Arrays.stream(nums).distinct().sorted().toArray();   // compression
    Fenwick f = new Fenwick(sorted.length);
    Integer[] res = new Integer[nums.length];
    for (int i = nums.length - 1; i >= 0; i--) {                       // right to left
        int rank = Arrays.binarySearch(sorted, nums[i]) + 1;            // 1-indexed rank
        res[i] = (int) f.prefix(rank - 1);           // seen so far and strictly smaller
        f.add(rank, 1);                              // then record this value
    }
    return Arrays.asList(res);
}
```

**Ví dụ.** `nums = [5, 2, 6, 1]`, sorted không trùng `[1, 2, 5, 6]`:

```text
i   nums[i]   rank   prefix(rank - 1)   ghi nhận
3   1         1      0                  rank 1
2   6         4      1  (giá trị 1)     rank 4
1   2         2      1  (giá trị 1)     rank 2
0   5         3      2  (giá trị 1, 2)  rank 3
kết quả [2, 1, 1, 0]
```

**Đếm subarray có tổng trong `[lower, upper]`.** Với prefix sum `P[0] = 0`, `P[j] = nums[0] + ... + nums[j-1]`, subarray `nums[i..j-1]` có tổng `P[j] - P[i]`. Cần đếm cặp `i < j` với `P[j] - upper ≤ P[i] ≤ P[j] - lower`: duyệt `P` từ trái sang, Fenwick trên giá trị của các `P[i]` đã gặp trả lời "bao nhiêu giá trị nằm trong một range". `nums = [-2, 5, -1]`, `[lower, upper] = [-2, 2]`: `P = [0, -2, 3, 2]`, số cặp tìm được ở từng bước là `0, 1, 0, 2`, tổng 3. Prefix sum vượt `int`, dùng `long`.

Khi `lower = upper = k`, mỗi bước chỉ tra đúng một giá trị `P[j] - k` nên hash map là đủ: đó là bài đếm subarray có tổng bằng `k`. Khi là một **range** giá trị, hash map phải tra từng giá trị trong range, nên cần Fenwick (hoặc merge sort).

```viz
scene: prefix-sum-count
input: -2, 5, -1
k: 2
predict: true
```

Reverse Pairs (đếm `i < j` với `nums[i] > 2·nums[j]`) cùng cách làm: compression cả `x` lẫn `2x`, và tính `2x` bằng `long`.

### Sparse table: array không đổi {#sparse-table}

**Dấu hiệu.** Không có update; rất nhiều query min / max / gcd, cần O(1) mỗi query.

**Khác template.** `st[j][i]` = min của `2^j` phần tử bắt đầu ở `i`. Hàng `j` dựng từ hàng `j - 1`: `st[j][i] = min(st[j-1][i], st[j-1][i + 2^(j-1)])`. Query `[l, r]` dài `len = r - l + 1`: lấy `j = ⌊log len⌋`, trả `min(st[j][l], st[j][r - 2^j + 1])`: hai đoạn dài `2^j` phủ kín `[l, r]` và chồng lên nhau.

```java
int[][] st = new int[LOG][];                          // LOG = floor(log2 n) + 1
st[0] = a.clone();
for (int j = 1; j < LOG; j++) {
    st[j] = new int[n - (1 << j) + 1];
    for (int i = 0; i + (1 << j) <= n; i++)
        st[j][i] = Math.min(st[j - 1][i], st[j - 1][i + (1 << (j - 1))]);
}
// query [l, r]
int j = 31 - Integer.numberOfLeadingZeros(r - l + 1);   // floor(log2 len)
int answer = Math.min(st[j][l], st[j][r - (1 << j) + 1]);
```

**Ví dụ.** Array ví dụ:

```text
i:         0   1   2   3   4   5   6   7
st[0] = a: 5   8   6   3   2   9   4   1
st[1]:     5   6   3   2   2   4   1        min 2 phần tử
st[2]:     3   2   2   2   1                min 4 phần tử

min(0..6): len 7, j = 2, hai đoạn [0..3] và [3..6]
  min(st[2][0], st[2][3]) = min(3, 2) = 2
```

Chồng lên nhau ở `a[3]` không sao vì min là **idempotent**: `x ⊕ x = x`. Với tổng thì sai: `[0..3] + [3..6] = 22 + 18 = 40`, đúng ra là 37. Vì vậy sparse table chỉ dùng cho min, max, gcd, và array không được sửa (sửa một phần tử làm hỏng O(n log n) ô).

### Lazy propagation: update cả range {#lazy}

**Dấu hiệu.** "Cộng `v` vào mọi phần tử của `[l, r]`" hay "gán cả range", xen với query tổng / max; đặt lịch các khoảng thời gian rồi hỏi số khoảng chồng nhau nhiều nhất.

**Khác template.** Sửa từng leaf của range tốn O(n log n). Thay vào đó, update cũng tách `[l, r]` thành O(log n) node nằm trọn như query, và chỉ sửa các node đó. Mỗi node giữ thêm `lazy[k]`: khoản cộng đã tính vào `t[k]` nhưng **chưa** chuyển xuống hai child. Trước khi đi xuyên qua một node (ở cả update lẫn query), đẩy khoản nợ đó xuống:

```java
void apply(int k, int lo, int hi, long v) {           // add v to every element of [lo, hi]
    t[k] += v * (hi - lo + 1);                        // a sum grows by v per element
    lazy[k] += v;                                     // the children still owe v
}
void push(int k, int lo, int hi) {                    // call before going below node k
    if (lazy[k] == 0) return;
    int mid = (lo + hi) / 2;
    apply(2 * k, lo, mid, lazy[k]);
    apply(2 * k + 1, mid + 1, hi, lazy[k]);
    lazy[k] = 0;
}
void addRange(int k, int lo, int hi, int l, int r, long v) {
    if (r < lo || hi < l) return;
    if (l <= lo && hi <= r) { apply(k, lo, hi, v); return; }   // stop here, owe the rest
    push(k, lo, hi);
    int mid = (lo + hi) / 2;
    addRange(2 * k, lo, mid, l, r, v);
    addRange(2 * k + 1, mid + 1, hi, l, r, v);
    t[k] = t[2 * k] + t[2 * k + 1];
}
```

Query thêm đúng một dòng `push(k, lo, hi)` trước khi gọi hai child.

**Ví dụ.** Cộng 5 vào `a[0..5]` của array ví dụ: chỉ hai node nằm trọn được sửa, `[0..3]` từ 22 thành 42 (cộng `5 × 4`) và `[4..5]` từ 11 thành 21 (cộng `5 × 2`); root thành 68. Hỏi `sum(4, 6)` thì đi qua `[4..7]`, đẩy nợ xuống, ra `(2 + 5) + (9 + 5) + 4 = 25`.

Với max thay cho tổng, `apply` cộng `v` một lần (`t[k] += v`), không nhân độ dài. Đặt lịch My Calendar III: mỗi lần đặt `[start, end)` là cộng 1 vào range `[start, end - 1]` rồi hỏi max của cả trục; tọa độ tới `10⁹` nên node chỉ được tạo khi cần (dynamic segment tree). Ví dụ đặt lần lượt `[10, 20)`, `[50, 60)`, `[10, 40)`, `[5, 15)`, `[5, 10)`, `[25, 55)` cho các đáp án `1, 1, 2, 3, 3, 3`. Phỏng vấn hiếm khi đòi phần này; bài đó còn giải được bằng sweep line trên TreeMap vì số lần đặt nhỏ.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                         | Kết luận                                   |
| ------------------------------------------------------------------------- | ------------------------------------------ |
| Array không đổi, chỉ hỏi range sum                                        | Prefix sum, không cần mục này              |
| Sửa một phần tử xen với range sum, `n, q` tới `10⁵`                       | Fenwick tree hoặc segment tree             |
| Sửa một phần tử xen với range min / max / gcd                             | Segment tree, đổi phép gộp                 |
| "Vị trí đầu tiên có giá trị ít nhất `x`", giá trị thay đổi                | Segment tree max + descent                 |
| "Bao nhiêu phần tử phía sau nhỏ hơn", đếm inversion, đếm cặp theo giá trị | Fenwick trên giá trị + compression         |
| Đếm subarray có tổng nằm trong một range                                  | Prefix sum + Fenwick trên giá trị          |
| Array không đổi, rất nhiều query min / max                                | Sparse table                               |
| Cộng / gán cả một range rồi hỏi tổng / max                                | Segment tree + lazy propagation            |
| Query biết trước, kết quả không gộp từ hai nửa (số giá trị khác nhau)     | Mo's algorithm (mục khác)                  |

**Chọn cấu trúc nào?**

| Câu hỏi             | Prefix sum                  | Fenwick tree                   | Segment tree                    | Sparse table                    |
| ------------------- | --------------------------- | ------------------------------ | ------------------------------- | ------------------------------- |
| Có update không     | Không (update O(n))         | Có, một phần tử                | Có, một phần tử hoặc cả range   | Không                           |
| Phép gộp            | Có phép ngược               | Có phép ngược                  | Associative bất kỳ              | Idempotent                      |
| Query               | O(1)                        | O(log n)                       | O(log n)                        | O(1)                            |
| Vì sao cái khác sai | Update làm hỏng O(n) prefix | Không trừ được min / max       | Dài hơn, hằng số lớn hơn        | Đoạn chồng nhau cộng trùng      |

## Lỗi thường gặp {#pitfalls}

- **Fenwick đánh index từ 0.** Triệu chứng: vòng lặp không dừng. Nguyên nhân: với `i = 0`, `i & -i = 0` nên `i += i & -i` đứng yên. Sửa: luôn dời sang 1-indexed, `add(i + 1, ...)` (Range Sum Query - Mutable).
- **Gán bằng `add(i, x)`.** Triệu chứng: sau vài update tổng sai dần. Nguyên nhân: Fenwick chỉ cộng thêm; `add(i, x)` cộng `x` lên giá trị cũ. Sửa: `add(i, x - a[i])` rồi `a[i] = x` (Range Sum Query - Mutable).
- **Array `t` cỡ `2n`.** Triệu chứng: `ArrayIndexOutOfBoundsException` với một số `n`. Nguyên nhân: khi `n` không phải power of 2, index node vượt `2n` (`n = 6` cần index 13). Sửa: cấp `4n`.
- **Identity sai.** Triệu chứng: range min luôn ra 0 hay số âm. Nguyên nhân: nhánh rời nhau trả 0 như bài tổng. Sửa: trả `Integer.MAX_VALUE` cho min, `Integer.MIN_VALUE` cho max (Dynamic Range Minimum Queries).
- **Overflow.** Triệu chứng: kết quả âm hay sai với giá trị lớn. Nguyên nhân: prefix sum của `10⁵` số cỡ `2³¹` vượt `int`; `2 * nums[j]` vượt `int`. Sửa: `long` (Count of Range Sum, Reverse Pairs).
- **Compression trên array còn trùng.** Triệu chứng: rank lệch, đếm sai. Nguyên nhân: `Arrays.binarySearch` trên array có giá trị trùng trả về một vị trí bất kỳ trong nhóm trùng. Sửa: `distinct()` trước khi sort (Count of Smaller Numbers After Self).
- **Dùng sparse table cho tổng.** Triệu chứng: tổng lớn hơn đáp án. Nguyên nhân: hai đoạn chồng nhau cộng phần chung hai lần. Sửa: sparse table chỉ cho min, max, gcd; tổng dùng prefix sum.
- **Lazy quên `push`.** Triệu chứng: query sau một range update trả giá trị cũ. Nguyên nhân: đi xuống child khi child chưa nhận khoản nợ của parent. Sửa: `push` trước mọi lần gọi xuống child, ở cả update lẫn query (Range Updates and Sums).

## Tự kiểm tra {#self-check}

```quiz
q: Array `n = 10⁵` phần tử, `10⁵` lệnh sửa một phần tử xen với `10⁵` lệnh hỏi range sum. Chọn gì?
- Prefix sum dựng lại sau mỗi lệnh sửa
- Fenwick tree hoặc segment tree *
- Sparse table
- Cộng từng phần tử mỗi lần hỏi
why: Prefix sum mất O(n) mỗi update, cộng từng phần tử mất O(n) mỗi query: cả hai cỡ `10¹⁰`. Fenwick và segment tree làm cả hai thao tác trong O(log n). Sparse table không cho sửa.
q: Vì sao query trên segment tree chỉ thăm O(log n) node?
- Vì nó dừng ngay khi gặp node đầu tiên nằm trọn trong `[l, r]`
- Vì mỗi level có nhiều nhất 2 node giao một phần với `[l, r]`, và chỉ chúng được đi xuống *
- Vì tree có đúng `log n` node
- Vì mỗi node được thăm nhiều nhất một lần trong cả chương trình
why: Node giao một phần phải cắt ngang biên trái hoặc biên phải của `[l, r]`; các range cùng level rời nhau nên mỗi biên chỉ bị một node cắt. Mỗi level thăm nhiều nhất 4 node.
q: Sparse table trả lời `min(0..6)` bằng hai đoạn dài 4 chồng lên nhau. Đổi min thành tổng thì sao?
- Vẫn đúng vì phép cộng associative
- Sai, phần chồng nhau bị cộng hai lần *
- Đúng nếu array không có số âm
- Sai, vì tổng không gộp được từ hai nửa
why: Sparse table cần phép gộp idempotent (`x ⊕ x = x`). Ở array ví dụ, `22 + 18 = 40` trong khi tổng thật là 37.
q: Đếm, với mỗi phần tử, số phần tử **phía sau** nhỏ hơn nó; giá trị trong `[-10⁴, 10⁴]`. Cách nào đúng?
- Fenwick trên vị trí, duyệt từ trái sang
- Fenwick trên thứ hạng của giá trị, duyệt từ phải sang, `prefix(rank - 1)` rồi `add(rank, 1)` *
- Sparse table trên giá trị
- Prefix sum trên array gốc
why: Duyệt từ phải sang thì Fenwick chỉ chứa các phần tử phía sau; index theo giá trị nên `prefix(rank - 1)` đếm đúng những giá trị nhỏ hơn hẳn.
q: Muốn dùng Fenwick cho `update(i, x)` kiểu **gán** `a[i] = x`. Gọi gì?
- `add(i, x)`
- `add(i, x - a[i])`, rồi cập nhật `a[i] = x` *
- `add(i, -x)`
- Dựng lại cả Fenwick
why: Fenwick chỉ cộng thêm một lượng. Lượng cần cộng là hiệu giữa giá trị mới và cũ, nên phải giữ array `a` để biết giá trị cũ.
q: Lệnh "cộng `v` vào mọi phần tử của `[l, r]`" xen với range sum. Vì sao không update từng leaf?
- Vì leaf không lưu giá trị
- Vì sửa từng leaf tốn O(n log n) mỗi lệnh; lazy propagation chỉ sửa O(log n) node nằm trọn và ghi nợ cho child *
- Vì segment tree không cho sửa leaf
- Vì sẽ sai kết quả
why: Sửa từng leaf vẫn đúng nhưng chậm. Lazy dừng ở các node nằm trọn trong `[l, r]`, cộng `v × độ dài` vào chúng và chỉ đẩy xuống khi sau này cần đi qua.
```

# Thực hành {#practice}

## Bài mẫu: Range Sum Query - Mutable {#worked-example}

**Đề.** Viết class `NumArray` nhận array `nums`, có hai method: `update(index, val)` gán `nums[index] = val`, và `sumRange(left, right)` trả về tổng `nums[left..right]`. `n ≤ 3·10⁴`, tổng số lần gọi tới `3·10⁴`, giá trị trong `[-100, 100]`.

**Phân tích.** Sửa **một phần tử** xen với hỏi **tổng một range**: dạng Point update, range sum. Prefix sum dựng lại sau mỗi update tốn `3·10⁴ × 3·10⁴ = 9·10⁸` phép tính, quá chậm. Segment tree đúng template, mỗi lệnh O(log n). Tổng lớn nhất `3·10⁴ × 100 = 3·10⁶`, vừa `int`, nhưng template dùng `long` không tốn gì thêm.

**Dry run** với `nums = [1, 3, 5]`. Tree sau `build`:

```text
            [0..2]=9          node 1
           /        \
     [0..1]=4      [2]=5      node 2, node 3
      /    \
   [0]=1  [1]=3               node 4, node 5
```

```text
lệnh            node đi qua                        kết quả
sumRange(0, 2)  [0..2] nằm trọn                    9 (thăm 1 node)
update(1, 2)    [1]: 3 → 2
                [0..1]: 4 → 3   = 1 + 2
                [0..2]: 9 → 8   = 3 + 5
sumRange(0, 2)  [0..2] nằm trọn                    8
sumRange(1, 2)  [0..2] một phần, [0..1] một phần,
                [0] rời nhau → 0, [1] → 2, [2] → 5  7 (thăm 5 node)
```

**Code.**

```java
class NumArray {
    private final int n;
    private final long[] t;

    public NumArray(int[] nums) {
        n = nums.length;
        t = new long[4 * n];
        build(nums, 1, 0, n - 1);
    }

    public void update(int index, int val) { update(1, 0, n - 1, index, val); }

    public int sumRange(int left, int right) { return (int) query(1, 0, n - 1, left, right); }

    private void build(int[] a, int k, int lo, int hi) {
        if (lo == hi) { t[k] = a[lo]; return; }
        int mid = (lo + hi) / 2;
        build(a, 2 * k, lo, mid);
        build(a, 2 * k + 1, mid + 1, hi);
        t[k] = t[2 * k] + t[2 * k + 1];
    }

    private void update(int k, int lo, int hi, int i, int x) {
        if (lo == hi) { t[k] = x; return; }
        int mid = (lo + hi) / 2;
        if (i <= mid) update(2 * k, lo, mid, i, x);
        else update(2 * k + 1, mid + 1, hi, i, x);
        t[k] = t[2 * k] + t[2 * k + 1];
    }

    private long query(int k, int lo, int hi, int l, int r) {
        if (r < lo || hi < l) return 0;
        if (l <= lo && hi <= r) return t[k];
        int mid = (lo + hi) / 2;
        return query(2 * k, lo, mid, l, r) + query(2 * k + 1, mid + 1, hi, l, r);
    }
}
```

**Độ phức tạp.** Constructor O(n); mỗi `update`, `sumRange` O(log n). Space O(n) cho array `t`.

**Edge case.**

- `n = 1`: root là leaf; `update` gán thẳng, `sumRange(0, 0)` trả `t[1]`.
- `left == right`: query đi xuống tới đúng một leaf, vẫn O(log n).
- Update về đúng giá trị cũ: các node trên path được tính lại ra cùng giá trị, không sai.
- Số âm: không ảnh hưởng, vì lập luận chỉ dùng tính associative của phép cộng.

## Luyện template {#template-drill}

```parsons
title: Segment tree: point update, range sum
---
void update(int k, int lo, int hi, int i, int x) {
    if (lo == hi) { t[k] = x; return; }
    int mid = (lo + hi) / 2;
    if (i <= mid) update(2 * k, lo, mid, i, x);
    else update(2 * k + 1, mid + 1, hi, i, x);
    t[k] = t[2 * k] + t[2 * k + 1];                   // @key
}
long query(int k, int lo, int hi, int l, int r) {
    if (r < lo || hi < l) return 0;                   // @key
    if (l <= lo && hi <= r) return t[k];              // @key
    int mid = (lo + hi) / 2;
    return query(2 * k, lo, mid, l, r) + query(2 * k + 1, mid + 1, hi, l, r);   // @key
}
```

## Tài liệu tham khảo {#references}

- [cp-algorithms: Segment Tree](https://cp-algorithms.com/data_structures/segment_tree.html): template, các phép gộp khác, tìm vị trí đầu tiên thoả điều kiện, lazy propagation.
- [cp-algorithms: Fenwick Tree](https://cp-algorithms.com/data_structures/fenwick.html): định nghĩa qua `i & -i`, chứng minh O(log n), range update.
- [cp-algorithms: Sparse Table](https://cp-algorithms.com/data_structures/sparse-table.html): dựng O(n log n), query O(1) cho phép gộp idempotent.
- Peter M. Fenwick, "A New Data Structure for Cumulative Frequency Tables", _Software: Practice and Experience_, 1994: bài báo gốc của Fenwick tree.
- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 14 "Augmenting Data Structures": thêm thông tin vào mỗi node của một balanced BST (order-statistic tree, interval tree) và điều kiện để giữ thông tin đó khi tree thay đổi; cùng ý "node lưu kết quả gộp của subtree" như segment tree, dù sách không trình bày segment tree.
- [USACO Guide: Point Update Range Sum](https://usaco.guide/gold/PURS) và [USACO Guide: Range Update Range Query](https://usaco.guide/plat/RURQ).
- [VisuAlgo: Segment Tree](https://visualgo.net/en/segmenttree), [LeetCode tag: Binary Indexed Tree](https://leetcode.com/problem-list/binary-indexed-tree/), [LeetCode tag: Segment Tree](https://leetcode.com/problem-list/segment-tree/).
