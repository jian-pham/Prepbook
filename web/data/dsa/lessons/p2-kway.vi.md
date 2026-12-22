# Lý thuyết {#theory}

## Bài toán {#problem}

**K-way merge.** Input là `k` dãy đã sorted tăng dần `L₀, L₁, ..., L_{k-1}`; dãy `Lᵢ` dài `nᵢ` (có thể bằng 0), tổng số phần tử là `N = n₀ + n₁ + ... + n_{k-1}`. Output là một trong hai thứ:

- **merge**: một dãy sorted gồm đủ `N` phần tử (duplicate giữ nguyên);
- **phần tử nhỏ thứ t** (`1 ≤ t ≤ N`) của toàn bộ, hoặc `t` phần tử nhỏ nhất: không cần merge hết.

| Ký hiệu | Nghĩa |
| --- | --- |
| `k` | số dãy |
| `N` | tổng số phần tử của mọi dãy |
| `Lᵢ[j]` | phần tử ở index `j` của dãy `i` |
| `pᵢ` | index của phần tử **đầu tiên chưa lấy** của dãy `i` (head của dãy) |
| `H` | min-heap chứa các phần tử `(Lᵢ[pᵢ], i, pᵢ)`, so theo giá trị |

Các "dãy" không nhất thiết có sẵn: một hàng của matrix sorted, các tổng `nums1[i] + nums2[j]` với `i` cố định, các bội `p × u` của một dãy, ... đều là dãy sorted mà phần tử kế tiếp tính được bằng công thức.

**Ví dụ.** `A = [1, 4, 5]`, `B = [1, 3, 4]`, `C = [2, 6]`: `k = 3`, `N = 8`, merge ra `[1, 1, 2, 3, 4, 4, 5, 6]`; phần tử nhỏ thứ 4 là 3.

## Ý tưởng {#idea}

**Brute force.**

- Dồn hết vào một array rồi sort: O(N log N) time, O(N) space; bỏ phí việc các dãy đã sorted, và phải chứa hết dữ liệu cùng lúc.
- Mỗi bước nhìn head của cả `k` dãy, lấy head nhỏ nhất: O(k) mỗi bước, O(N·k) tổng. Với k = 1 000 và N = 10⁶ là 10⁹ phép so, khoảng 10 giây ở tốc độ 10⁸ phép mỗi giây.
- Merge lần lượt từng dãy vào kết quả: dãy thứ `i` phải đi qua mọi phần tử đã merge trước nó, tổng cũng O(N·k).

**Phần thừa.** Ở cách thứ hai, sau khi lấy một head ra, chỉ **một** head thay đổi (head của dãy vừa bị lấy); `k - 1` head còn lại vẫn như cũ, vậy mà bước sau lại so lại cả `k` head.

**Quan sát then chốt.** Mỗi dãy đã sorted, nên phần tử nhỏ nhất chưa lấy của dãy `i` chính là head `Lᵢ[pᵢ]`. Phần tử nhỏ nhất còn lại của **tất cả** là head nhỏ nhất. Giữ `k` head trong một min-heap: lấy min là `poll` O(log k), và vì chỉ head của dãy vừa bị lấy thay đổi, chỉ cần `offer` **phần tử kế tiếp của cùng dãy**, O(log k). Mỗi phần tử tốn O(log k) thay vì O(k).

Chạy tay với `A`, `B`, `C` ở trên. `1A` nghĩa là số 1 của dãy A; bằng giá trị thì ở đây lấy dãy đứng trước (A trước B), lấy cái nào trước cũng cho cùng kết quả:

```text
bước  poll   offer    heap sau bước    kết quả
đầu                   1A 1B 2C
1     1A     4A       1B 2C 4A         1
2     1B     3B       2C 3B 4A         1 1
3     2C     6C       3B 4A 6C         1 1 2
4     3B     4B       4A 4B 6C         1 1 2 3
5     4A     5A       4B 5A 6C         1 1 2 3 4
6     4B     B hết    5A 6C            1 1 2 3 4 4
7     5A     A hết    6C               1 1 2 3 4 4 5
8     6C     C hết    (rỗng)           1 1 2 3 4 4 5 6
```

8 bước cho 8 phần tử; heap không bao giờ quá `k = 3` phần tử.

```viz
scene: kway-merge
input: 1 4 5 | 1 3 4 | 2 6
predict: true
```

## Thuật toán {#algorithm}

1. Với mỗi dãy `i` khác rỗng, `offer` `(Lᵢ[0], i, 0)` vào `H`.
2. Chừng nào `H` còn phần tử: `poll` ra `(v, i, j)`; ghi `v` vào kết quả; nếu `j + 1 < nᵢ` thì `offer` `(Lᵢ[j + 1], i, j + 1)`.
3. Bản "phần tử nhỏ thứ t": dừng sau `t` lần `poll`; lần `poll` thứ `t` cho đáp án (tương đương: `poll` `t - 1` lần, đáp án là `peek()`).

Phần tử trong heap phải nhớ **nó thuộc dãy nào và ở index nào**; chỉ lưu giá trị thì không biết `offer` phần tử nào tiếp theo.

```java
// Merge k sorted arrays into one sorted array
int[] mergeK(int[][] lists) {
    // heap entry: {value, list i, index j}, ordered by value
    PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> Integer.compare(x[0], y[0]));
    int total = 0;
    for (int i = 0; i < lists.length; i++) {
        total += lists[i].length;
        if (lists[i].length > 0) heap.offer(new int[] {lists[i][0], i, 0});   // skip empty lists
    }
    int[] out = new int[total];
    int w = 0;
    while (!heap.isEmpty()) {
        int[] e = heap.poll();                           // the smallest element left
        out[w++] = e[0];
        int i = e[1], j = e[2] + 1;                      // its successor, same list
        if (j < lists[i].length) heap.offer(new int[] {lists[i][j], i, j});
    }
    return out;
}
```

Với linked list (Merge k Sorted Lists), phần tử heap chính là `ListNode` và phần tử kế tiếp là `node.next`; xem Bài mẫu.

## Tính đúng đắn {#correctness}

**Invariant** (trước mỗi lần kiểm tra `H` rỗng ở bước 2):

- **(I1)** `H` chứa đúng một phần tử cho mỗi dãy còn phần tử chưa lấy, và đó là head `Lᵢ[pᵢ]` của dãy đó;
- **(I2)** dãy kết quả là các phần tử đã lấy, theo thứ tự không giảm, và mọi phần tử đã lấy `≤` mọi phần tử chưa lấy.

**Khởi tạo.** Bước 1 đưa vào head của mọi dãy khác rỗng (`pᵢ = 0`); kết quả rỗng: (I1), (I2) đúng.

**Duy trì.** Gọi `(v, i, j)` là phần tử bị `poll`.

- Theo (I1), mọi phần tử chưa lấy của dãy `r` nằm ở index `≥ p_r`, và vì `L_r` sorted nên `≥ L_r[p_r]`. Vậy phần tử nhỏ nhất chưa lấy của mọi dãy là head nhỏ nhất, tức `v` (root của min-heap là phần tử nhỏ nhất). Ghi `v` vào cuối kết quả: theo (I2) nó `≥` mọi phần tử đã ghi, và `≤` mọi phần tử còn lại: (I2) đúng.
- Lấy `v` chỉ làm `pᵢ` tăng 1; head của các dãy khác không đổi. `offer` `Lᵢ[j + 1]` (nếu có) đặt lại head mới của dãy `i`; nếu dãy `i` hết thì nó không còn phần tử nào trong `H`: (I1) đúng.

**Kết thúc.** Mỗi vòng lấy đúng một phần tử, nên sau `N` vòng mọi dãy đều hết và `H` rỗng (theo (I1)). Theo (I2), kết quả là cả `N` phần tử theo thứ tự không giảm. Với bản "nhỏ thứ t", (I2) cho biết phần tử lấy ra lần thứ `t` là phần tử nhỏ thứ `t`.

## Độ phức tạp {#complexity}

- Bước 1: `k` lần `offer`, O(k log k) (hoặc O(k) nếu build-heap).
- Bước 2: mỗi phần tử bị `poll` đúng một lần và được `offer` nhiều nhất một lần; heap không bao giờ quá `k` phần tử: O(log k) mỗi phần tử.
- Tổng **O(N log k)** time (cộng O(k log k) ban đầu); **O(k)** extra space cho heap, chưa tính output. Bản "nhỏ thứ t": O((k + t) log k).

| Cách | Time | Extra space |
| --- | --- | --- |
| Dồn lại rồi sort | O(N log N) | O(N) |
| So `k` head mỗi bước | O(N·k) | O(1) |
| Merge lần lượt từng dãy vào kết quả | O(N·k) | O(N) |
| Divide and conquer: merge từng cặp, `⌈log₂ k⌉` vòng | O(N log k) | O(N) |
| Min-heap `k` head | O(N log k) | O(k) |

Với k = 1 000, N = 10⁶: N·log₂ k ≈ 10⁶ × 10 = 10⁷ phép, so với 10⁹ của cách so `k` head.

## Các dạng {#variants}

### Merge k nguồn sorted {#merge-k}

**Dấu hiệu:** "merge k sorted lists / arrays", hoặc phải sinh ra một dãy tăng dần từ nhiều nguồn đã sorted. Template gốc ở trên.

Nguồn có thể **sinh bằng công thức**. Ugly Number II: dãy ugly `U = 1, 2, 3, 4, 5, 6, 8, ...` (chỉ có ước nguyên tố 2, 3, 5) là merge của ba dãy `2·U`, `3·U`, `5·U` cộng với số 1. Khác template ở hai dòng: phần tử kế tiếp là `x * p` thay vì `L[i][j + 1]`, và phải bỏ duplicate (6 = 2·3 = 3·2) bằng một `HashSet`; giá trị dùng `long` vì `x * p` có thể vượt `int`.

```java
PriorityQueue<Long> heap = new PriorityQueue<>();
Set<Long> seen = new HashSet<>();
heap.offer(1L); seen.add(1L);
long x = 1;
for (int t = 0; t < n; t++) {
    x = heap.poll();                                     // the t-th ugly number (from 0)
    for (int p : primes) if (seen.add(x * p)) heap.offer(x * p);   // successors, no duplicates
}
return (int) x;
```

Với `primes = [2, 3, 5]`, 10 số đầu là `1 2 3 4 5 6 8 9 10 12`: số thứ 10 là 12. Super Ugly Number dùng đúng đoạn trên với `k` số nguyên tố tuỳ ý: `primes = [2, 7, 13, 19]` cho 12 số đầu `1 2 4 7 8 13 14 16 19 26 28 32`.

```viz
scene: kway-merge
input: 1 4 5 | 1 3 4 | 2 6
predict: false
```

### Phần tử nhỏ thứ t trên các dãy ngầm {#kth-smallest}

**Dấu hiệu:** "k-th smallest" trên một cấu trúc mà mỗi hàng (hay mỗi phần tử cố định) sinh ra một dãy sorted: matrix có hàng sorted, các pair ghép từ hai sorted array, các phân số `arr[i] / arr[j]`. **Khác template:** dừng sau `t` lần `poll`; dãy không có sẵn mà là "hàng" `i` với phần tử kế tiếp `(i, j + 1)`.

Kth Smallest Element in a Sorted Matrix, `t = 8`:

```text
         cột 0  cột 1  cột 2
hàng 0   1      5      9
hàng 1   10     11     13
hàng 2   12     13     15
```

Heap khởi đầu với `matrix[r][0]` của mỗi hàng: 1, 10, 12. Poll lần lượt 1, 5, 9, 10, 11, 12, 13 (7 lần); top lúc đó là 13, nên phần tử nhỏ thứ 8 là 13. Phần tử heap lưu `{giá trị, hàng, cột}` để biết phần tử kế tiếp là `matrix[hàng][cột + 1]`.

Find K Pairs with Smallest Sums, `nums1 = [1, 7, 11]`, `nums2 = [2, 4, 6]`, `k = 3`: hàng `i` là các tổng `nums1[i] + nums2[j]`, tăng theo `j`.

```text
i = 0 (1):   1+2 = 3    1+4 = 5    1+6 = 7
i = 1 (7):   7+2 = 9    7+4 = 11   7+6 = 13
i = 2 (11):  11+2 = 13  11+4 = 15  11+6 = 17
```

Heap khởi đầu với `(i, 0)` cho `i < min(k, n1)`; poll `(i, j)` thì **chỉ** offer `(i, j + 1)`. Ba lần poll cho tổng 3, 5, 7: các pair `[1, 2]`, `[1, 4]`, `[1, 6]`.

K-th Smallest Prime Fraction: với mỗi mẫu `arr[j]`, các phân số `arr[0]/arr[j] < arr[1]/arr[j] < ...` là một dãy sorted. So hai phân số bằng nhân chéo trong `long` (`a·d` so với `c·b`), không dùng `double`. `arr = [1, 2, 3, 5]`, `k = 3`: các phân số nhỏ nhất là 1/5, 1/3, 2/5, đáp án `[2, 5]`.

### Range nhỏ nhất phủ mọi dãy {#smallest-range}

**Dấu hiệu:** cần một range `[lo, hi]` chứa ít nhất một phần tử của **mỗi** dãy, hoặc chọn một phần tử mỗi dãy sao cho `max - min` nhỏ nhất. **Khác template:** heap giữ đúng một phần tử mỗi dãy, thêm biến `max` là phần tử lớn nhất đang có trong heap; `[top, max]` luôn phủ mọi dãy. Poll top, offer phần tử kế của cùng dãy, và dừng ngay khi **một** dãy hết.

```java
int[] best = {heap.peek()[0], max};
while (true) {
    int[] e = heap.poll();                               // [e[0], max] covers every list
    if (max - e[0] < best[1] - best[0]) best = new int[] {e[0], max};
    int i = e[1], j = e[2] + 1;
    if (j == nums.get(i).size()) return best;            // list i ran out: no full cover any more
    int v = nums.get(i).get(j);
    heap.offer(new int[] {v, i, j});
    max = Math.max(max, v);
}
```

`A = [1, 5, 8]`, `B = [4, 12]`, `C = [7, 8, 10]`:

```text
heap        max   range     rộng  poll → offer
1A 4B 7C    7     [1, 7]    6     1A → 5A
4B 5A 7C    7     [4, 7]    3     4B → 12B
5A 7C 12B   12    [5, 12]   7     5A → 8A
7C 8A 12B   12    [7, 12]   5     7C → 8C
8A 8C 12B   12    [8, 12]   4     8A → A hết: dừng
```

Range hẹp nhất gặp được là `[4, 7]`.

**Vì sao không bỏ sót.** Gọi `[lo, hi]` là một range tối ưu và `c_r` là phần tử nhỏ nhất của dãy `r` mà `≥ lo`; mọi `c_r ≤ hi`. Xét lần poll đầu tiên lấy ra một `c_r` nào đó. Trước đó chưa `c_r` nào bị lấy, nên head của mỗi dãy `r` đứng trước hoặc tại `c_r`: mọi phần tử trong heap `≤ hi`, tức `max ≤ hi`. Phần tử bị poll là `c_r ≥ lo`. Vậy range `[top, max]` ở lần đó nằm trong `[lo, hi]`, không rộng hơn tối ưu. Thuật toán cũng không dừng trước lần đó: một dãy chỉ hết sau khi phần tử cuối của nó, tức không trước `c_r` của dãy đó, bị lấy.

Minimize Deviation in Array là cùng bài đi theo chiều ngược: mỗi số sinh ra một dãy các giá trị nó đạt được (số lẻ nhân 2 một lần; số chẵn chia 2 tới khi lẻ). Đưa mỗi số lên dạng lớn nhất, dùng **max-heap** và biến `min`; mỗi bước giảm phần tử lớn nhất (chia 2), dừng khi phần tử lớn nhất là số lẻ. `[4, 1, 5, 20, 3]` cho 3.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| "merge k sorted lists / arrays" | Min-heap k head (`merge-k`) |
| Dãy tăng sinh từ nhiều "nguồn" nhân với hệ số (ugly numbers) | Merge các nguồn sinh bằng công thức, bỏ duplicate (`merge-k`) |
| "k-th smallest" trên matrix có hàng sorted, pair từ hai sorted array, phân số | Mỗi hàng là một dãy ngầm, dừng sau t lần poll (`kth-smallest`) |
| "smallest range that includes at least one number from each list" | Heap một phần tử mỗi dãy + `max` (`smallest-range`) |
| Tổng N lớn, k nhỏ | O(N log k) thay vì O(N log N) hay O(N·k) |

| So với | Khi nào dùng cái kia | Khác ở đâu |
| --- | --- | --- |
| Top-K một heap | Một tập **chưa sorted**, cần k phần tử lớn nhất | Ở Top-K heap giữ k **ứng viên tốt nhất**; ở đây heap giữ **một head mỗi dãy** |
| Two Pointers merge | Chỉ có **hai** dãy | Hai head thì so trực tiếp, O(N), không cần heap |
| Binary Search on answer | t-th smallest trên matrix sorted cả hàng lẫn cột, giá trị nguyên | Đếm số phần tử `≤ mid` bằng hai pointer: O(n log(max - min)), không phụ thuộc t |
| Sort | Dữ liệu chưa sorted, hoặc chỉ làm một lần với N nhỏ | Sort không tận dụng được việc các dãy đã sorted |

## Lỗi thường gặp {#pitfalls}

- **NullPointerException khi khởi tạo.** Nguyên nhân: đưa dãy rỗng (`null`) vào heap; `PriorityQueue` không nhận `null`. Sửa: bỏ qua dãy rỗng (Merge k Sorted Lists).
- **Không biết offer phần tử nào tiếp theo.** Nguyên nhân: heap chỉ lưu giá trị. Sửa: lưu `{giá trị, dãy, index}` hoặc chính `ListNode` (Kth Smallest Element in a Sorted Matrix).
- **Một pair xuất hiện nhiều lần.** Nguyên nhân: từ `(i, j)` offer cả `(i + 1, j)` lẫn `(i, j + 1)`. Sửa: khởi tạo mọi `(i, 0)` và chỉ offer `(i, j + 1)`, hoặc dùng `visited` (Find K Pairs with Smallest Sums).
- **Range "nhỏ hơn" mà không phủ đủ dãy.** Nguyên nhân: tiếp tục sau khi một dãy đã hết, dừng khi heap rỗng. Sửa: dừng ngay khi dãy vừa bị poll hết phần tử (Smallest Range Covering Elements from K Lists).
- **Số ugly bị lặp hoặc âm.** Nguyên nhân: không bỏ duplicate (6 = 2·3 = 3·2), hoặc `x * p` overflow `int`. Sửa: `HashSet` và `long` (Ugly Number II, Super Ugly Number).
- **So phân số sai.** Nguyên nhân: so bằng `double` hoặc nhân chéo trong `int`. Sửa: `Long.compare((long) a * d, (long) c * b)` (K-th Smallest Prime Fraction).
- **Chậm O(N·k).** Nguyên nhân: merge lần lượt từng dãy vào kết quả. Sửa: heap, hoặc merge từng cặp theo divide and conquer (Merge k Sorted Lists).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao top của heap luôn là phần tử nhỏ nhất trong mọi phần tử chưa lấy?
- Vì heap sort lại mọi phần tử sau mỗi bước
- Vì mỗi dãy sorted nên phần tử nhỏ nhất chưa lấy của nó là head, và heap chứa đúng các head *
- Vì các dãy có cùng độ dài
why: Phần tử chưa lấy của dãy i đều đứng sau hoặc tại head nên ≥ head; phần tử nhỏ nhất của tất cả là head nhỏ nhất, chính là root của min-heap.
q: Sau khi poll phần tử `(v, i, j)`, cần offer gì?
- Head của mọi dãy
- Phần tử kế tiếp của cùng dãy, `L[i][j + 1]`, nếu có *
- Phần tử nhỏ nhất của dãy kế tiếp `i + 1`
why: Chỉ head của dãy i thay đổi; head các dãy khác vẫn nằm trong heap.
q: Time và extra space của k-way merge với tổng N phần tử?
- O(N log N) và O(N)
- O(N log k) và O(k) *
- O(N·k) và O(1)
- O(k log N) và O(k)
why: Mỗi phần tử một poll và nhiều nhất một offer trên heap không quá k phần tử.
q: Heap ở K-way Merge khác heap ở Top-K thế nào?
- Không khác
- K-way giữ một head mỗi dãy (cỡ ≤ k dãy); Top-K giữ k ứng viên tốt nhất của một tập chưa sorted *
- K-way dùng max-heap, Top-K dùng min-heap
why: Ở K-way, k là số dãy; ở Top-K, k là số phần tử cần giữ. Cùng PriorityQueue nhưng nội dung khác hẳn.
q: Smallest Range: vì sao dừng ngay khi một dãy hết?
- Vì heap rỗng
- Vì từ đó heap không còn phần tử nào của dãy đó, nên range `[top, max]` không còn phủ mọi dãy *
- Vì range chỉ có thể rộng ra
why: Mọi range ứng viên phải chứa một phần tử của mỗi dãy; khi một dãy đã bị lấy hết, các range sau không hợp lệ.
q: Find K Pairs: từ `(i, j)` chỉ offer `(i, j + 1)`. Vì sao không bỏ sót pair `(i + 1, j)`?
- Vì `(i + 1, j)` không bao giờ là đáp án
- Vì mọi `(i, 0)` đã được đưa vào từ đầu, nên hàng i + 1 tự đi tiếp trong dãy của nó *
- Vì nums1 tăng dần
why: Mỗi hàng i là một dãy riêng có head trong heap từ đầu; đi theo cột chỉ làm một pair được thêm nhiều lần.
```

# Thực hành {#practice}

## Bài mẫu: Merge k Sorted Lists {#worked-example}

**Đề (tóm tắt).** Cho một array gồm `k` linked list, mỗi list đã sorted tăng dần. Merge tất cả thành một linked list sorted và trả về head của nó.

**Phân tích.** Có `k` nguồn đã sorted, output là toàn bộ phần tử theo thứ tự: đúng định nghĩa k-way merge. List có thể rỗng (`null`), và array có thể rỗng. Không cần tạo node mới: nối lại các node có sẵn.

**Chọn dạng.** `merge-k`: min-heap các `ListNode` đang là head, so theo `val`; phần tử kế tiếp là `node.next`.

**Dry run** với `[[1, 4, 5], [1, 3, 4], [2, 6]]`, gọi ba list là A, B, C: đúng bảng ở phần Ý tưởng. Kết quả `1 → 1 → 2 → 3 → 4 → 4 → 5 → 6`. Ở bước 6, poll `4B` mà `4B.next == null`: không offer gì, B coi như hết.

**Code.**

```java
public ListNode mergeKLists(ListNode[] lists) {
    PriorityQueue<ListNode> heap = new PriorityQueue<>((a, b) -> Integer.compare(a.val, b.val));
    for (ListNode head : lists) if (head != null) heap.offer(head);   // skip empty lists
    ListNode dummy = new ListNode(), tail = dummy;
    while (!heap.isEmpty()) {
        ListNode node = heap.poll();                     // the smallest head left
        tail.next = node;
        tail = node;
        if (node.next != null) heap.offer(node.next);    // its successor takes its place
    }
    return dummy.next;
}
```

`dummy` là node giả đứng trước kết quả, để khỏi xử lý riêng node đầu tiên.

**Độ phức tạp.** O(N log k) time với N là tổng số node; O(k) extra space cho heap. Không tạo node mới.

**Edge case.**

- `lists = []` hoặc `lists = [null]`: heap rỗng từ đầu, trả `dummy.next = null`.
- Một list: heap luôn có tối đa 1 phần tử, trả lại đúng list đó.
- Giá trị bằng nhau ở nhiều list: thứ tự giữa chúng không quan trọng, kết quả vẫn sorted.
- `tail.next` của node cuối: node cuối được poll là node có `next == null` (nó là cuối list của nó), nên list kết quả tự kết thúc đúng.

## Luyện template {#template-drill}

```parsons
title: Merge k sorted arrays with a min-heap
---
PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> Integer.compare(x[0], y[0]));
for (int i = 0; i < lists.length; i++)
    if (lists[i].length > 0) heap.offer(new int[] {lists[i][0], i, 0});   // @key
int w = 0;
while (!heap.isEmpty()) {
    int[] e = heap.poll();                                                // @key
    out[w++] = e[0];
    int i = e[1], j = e[2] + 1;
    if (j < lists[i].length) heap.offer(new int[] {lists[i][j], i, j});   // @key
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 6 "Heapsort", mục 6.5 Priority queues; bài tập 6.5-9 yêu cầu merge k sorted list trong O(n lg k) bằng min-heap.
- CLRS (3rd ed.), Chapter 2 "Getting Started", mục 2.3 Designing algorithms: thủ tục MERGE hai dãy sorted, trường hợp k = 2.
- Sedgewick, Wayne, _Algorithms_ (4th ed.), Section 2.4 "Priority Queues": index priority queue và client Multiway, merge nhiều input stream đã sorted.
- [Java docs: PriorityQueue](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/PriorityQueue.html).
