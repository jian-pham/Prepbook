# Lý thuyết {#theory}

## Bài toán {#problem}

**Longest Increasing Subsequence (LIS).** Input là một dãy `a[0..n-1]`. Một **subsequence** là dãy `a[i₁], a[i₂], ..., a[i_m]` với `i₁ < i₂ < ... < i_m`: bỏ đi một số phần tử, **giữ nguyên thứ tự** các phần tử còn lại (khác subarray, các index không cần liên tiếp). Subsequence **strictly increasing** khi `a[i₁] < a[i₂] < ... < a[i_m]`. Output là độ dài lớn nhất `L` của một subsequence như vậy; các bài cùng họ hỏi thêm chính dãy đó, số dãy dài nhất, hoặc đổi `<` thành `≤` (non-decreasing) hay một quan hệ khác.

| Ký hiệu | Nghĩa |
| --- | --- |
| `n`, `a[0..n-1]` | độ dài và dãy input |
| `dp[i]` | độ dài LIS **kết thúc tại** `a[i]` (phải dùng `a[i]` làm phần tử cuối) |
| `tails[k]` | phần tử cuối **nhỏ nhất** của một increasing subsequence dài `k + 1` trong phần đã xét |
| `L` | độ dài LIS của cả dãy |

**Ví dụ.** `a = [10, 9, 2, 5, 3, 7, 101, 18]`: `[2, 5, 7, 101]` và `[2, 3, 7, 18]` đều là increasing subsequence dài 4, không có dãy dài 5; `L = 4`. `[5, 2]` không phải subsequence của `a` theo thứ tự đó vì 2 đứng trước 5.

## Ý tưởng {#idea}

**Brute force.** Mỗi phần tử lấy hoặc bỏ: `2ⁿ` subsequence, kiểm tra mỗi dãy O(n). Với `n = 2500` là `2²⁵⁰⁰` dãy, không bao giờ chạy xong.

**Phần thừa.** Hai increasing subsequence khác nhau mà **cùng phần tử cuối** thì có đúng cùng những cách nối tiếp về sau: một phần tử `a[t]` nối được vào sau dãy khi và chỉ khi nó lớn hơn phần tử cuối. Brute force vẫn xét chúng như hai trường hợp riêng.

**Quan sát then chốt 1 (DP O(n²)).** Với mỗi index `i`, chỉ cần nhớ **độ dài lớn nhất** của một increasing subsequence kết thúc tại `a[i]`. Muốn tính `dp[i]`, xét mọi `j < i` với `a[j] < a[i]`: `a[i]` nối được vào sau dãy kết thúc tại `a[j]`.

**Quan sát then chốt 2 (O(n log n)).** Trong các increasing subsequence **cùng độ dài**, dãy có phần tử cuối **nhỏ hơn** luôn tốt hơn hoặc bằng: mọi phần tử nối được vào dãy kia cũng nối được vào dãy này. Vậy với mỗi độ dài chỉ cần nhớ phần tử cuối nhỏ nhất: array `tails`. Array này tăng ngặt, nên tìm chỗ cho phần tử mới bằng Binary Search.

Bảng `dp` cho ví dụ, cột giữa ghi các số đứng trước và **nhỏ hơn** `a[i]`, kèm `dp` của chúng trong ngoặc:

```text
i  a[i]  số trước nhỏ hơn (dp)           dp[i]  một dãy dài nhất kết thúc tại a[i]
0  10    (không có)                      1      [10]
1  9     (không có)                      1      [9]
2  2     (không có)                      1      [2]
3  5     2(1)                            2      [2, 5]
4  3     2(1)                            2      [2, 3]
5  7     2(1) 5(2) 3(2)                  3      [2, 5, 7]
6  101   10(1) 9(1) 2(1) 5(2) 3(2) 7(3)  4      [2, 5, 7, 101]
7  18    10(1) 9(1) 2(1) 5(2) 3(2) 7(3)  4      [2, 5, 7, 18]
```

Đáp án là `max dp[i] = 4`.

```viz
scene: dp-lis
input: 10 9 2 5 3 7 101 18
predict: true
```

## Thuật toán {#algorithm}

**DP O(n²).**

1. Với `i` từ 0 tới `n - 1`: `dp[i] = 1` (chỉ mình `a[i]`).
2. Với mọi `j < i` mà `a[j] < a[i]`: `dp[i] = max(dp[i], dp[j] + 1)`.
3. Đáp án là `max` của mọi `dp[i]`, **không** phải `dp[n - 1]`.

**Patience sorting O(n log n).**

1. `tails` rỗng, `size = 0`.
2. Với mỗi `x`: tìm index nhỏ nhất `pos` trong `tails[0..size-1]` có `tails[pos] ≥ x` (lower bound). Ghi `tails[pos] = x`; nếu `pos = size` thì đó là nối thêm, tăng `size`.
3. Đáp án là `size`.

```java
// O(n^2): dp[i] = longest increasing subsequence ending at a[i]
int lengthOfLIS(int[] a) {
    int n = a.length, best = 0;
    int[] dp = new int[n];
    for (int i = 0; i < n; i++) {
        dp[i] = 1;                                       // a[i] alone
        for (int j = 0; j < i; j++)
            if (a[j] < a[i]) dp[i] = Math.max(dp[i], dp[j] + 1);   // a[i] extends one ending at a[j]
        best = Math.max(best, dp[i]);                    // the answer may end anywhere
    }
    return best;
}

// O(n log n): tails[k] = smallest tail of an increasing subsequence of length k + 1
int lengthOfLISFast(int[] a) {
    int[] tails = new int[a.length];
    int size = 0;
    for (int x : a) {
        int lo = 0, hi = size;                           // first index with tails[idx] >= x
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (tails[mid] < x) lo = mid + 1; else hi = mid;
        }
        tails[lo] = x;                                   // replace, or append when lo == size
        if (lo == size) size++;
    }
    return size;
}
```

Chạy `tails` trên ví dụ:

```text
x      pos   tails sau bước       ghi chú
10     0     [10]                 rỗng: nối vào cuối
9      0     [9]                  9 thay 10
2      0     [2]                  2 thay 9
5      1     [2, 5]               lớn hơn mọi đuôi: nối, dài 2
3      1     [2, 3]               3 thay 5
7      2     [2, 3, 7]            nối, dài 3
101    3     [2, 3, 7, 101]       nối, dài 4
18     3     [2, 3, 7, 18]        18 thay 101
```

`size = 4`. Lưu ý `tails` **không** phải một LIS thật: với `[3, 4, 1]`, cuối cùng `tails = [1, 4]` trong khi 1 đứng sau 4. Muốn in dãy thì dùng bản O(n²) với `parent[i]`, hoặc lưu thêm index ở mỗi ô của `tails`.

## Tính đúng đắn {#correctness}

### DP O(n²)

**State:** `dp[i]` = độ dài lớn nhất của một increasing subsequence có phần tử cuối là `a[i]`.

**Công thức:** `dp[i] = 1 + max{ dp[j] : j < i, a[j] < a[i] }`, và `dp[i] = 1` nếu không có `j` nào.

**Chứng minh (cut-and-paste).** Lấy một increasing subsequence dài nhất `S` kết thúc tại `a[i]`. Nếu `S` chỉ có `a[i]` thì độ dài 1. Ngược lại, phần tử đứng ngay trước `a[i]` trong `S` là `a[j]` với `j < i` và `a[j] < a[i]`, và `S` bỏ `a[i]` là một increasing subsequence kết thúc tại `a[j]`. Nếu nó không dài nhất trong các dãy kết thúc tại `a[j]`, thay nó bằng một dãy dài hơn rồi nối `a[i]` sẽ được dãy dài hơn `S`: mâu thuẫn. Vậy `|S| = dp[j] + 1` với một `j` hợp lệ; ngược lại mọi `dp[j] + 1` với `j` hợp lệ đều đạt được bằng cách nối `a[i]`. Nên `dp[i]` bằng `max` trong công thức.

**Thứ tự tính:** `i` tăng dần, vì `dp[i]` chỉ đọc `dp[j]` với `j < i`. **Base case:** `dp[i] ≥ 1` cho mọi `i`. **Đáp án:** một LIS của cả dãy kết thúc tại **một** index nào đó, nên `L = max dp[i]`. Ví dụ `[1, 2, 3, 0]` có `dp = [1, 2, 3, 1]`: ô cuối là 1, đáp án là 3.

**Vì sao state phải là "kết thúc tại `a[i]`".** Muốn biết `a[i]` nối được vào một dãy hay không, phải biết **phần tử cuối** của dãy đó. Nếu định nghĩa "`dp[i]` = LIS của `i` phần tử đầu", thì với prefix `[10, 9, 2]` ta biết độ dài 1 nhưng không biết dãy đó là `[10]`, `[9]` hay `[2]`; là `[10]` thì 5 không nối được, là `[2]` thì được. State thiếu thông tin cần cho transition.

### Patience sorting

**Invariant** (sau khi xét prefix `a[0..t]`):

- **(T1)** với mỗi `k < size`, `tails[k]` là phần tử cuối nhỏ nhất của một increasing subsequence dài `k + 1` trong prefix; không có dãy nào dài `size + 1`;
- **(T2)** `tails[0] < tails[1] < ... < tails[size - 1]`.

(T2) suy từ (T1): `k + 1` phần tử đầu của một dãy dài `k + 2` kết thúc bằng `tails[k+1]` là một dãy dài `k + 1` có phần tử cuối `< tails[k+1]`, nên `tails[k] < tails[k+1]`.

**Khởi tạo.** Prefix rỗng: `size = 0`, (T1) và (T2) đúng hiển nhiên.

**Duy trì.** Xét `x = a[t]` và `pos` là index nhỏ nhất có `tails[pos] ≥ x` (`pos = size` nếu không có). Các increasing subsequence của prefix mới là các dãy cũ cộng thêm các dãy kết thúc bằng `x`.

- `x` kết thúc được một dãy dài `ℓ + 1` khi và chỉ khi `ℓ = 0` hoặc có dãy cũ dài `ℓ` với phần tử cuối `< x`, tức `tails[ℓ - 1] < x`. Theo (T2) và cách chọn `pos`, điều này đúng khi và chỉ khi `ℓ ≤ pos`. Vậy `x` kết thúc các dãy dài `1, ..., pos + 1`, không dài hơn.
- Độ dài `k + 1` với `k < pos`: đuôi nhỏ nhất mới là `min(tails[k], x) = tails[k]` vì `tails[k] < x`: không đổi.
- Độ dài `pos + 1`: đuôi nhỏ nhất mới là `min(tails[pos], x) = x` (hoặc là độ dài mới nếu `pos = size`): đúng phép gán `tails[pos] = x`.
- Độ dài lớn hơn `pos + 1`: không có dãy mới, không đổi.

Vậy chỉ ô `pos` thay đổi, và `tails[pos - 1] < x ≤ tails[pos]` cũ `< tails[pos + 1]`: (T2) vẫn đúng.

**Kết thúc.** Theo (T1), `size` là độ dài lớn nhất có thể: đúng `L`. Mỗi bước giữ (T2), nên Binary Search luôn hợp lệ.

## Độ phức tạp {#complexity}

- DP: `n` state, transition đọc tối đa `i` ô: tổng `n(n - 1)/2` phép so: **O(n²)** time, **O(n)** space. `n = 2500` là khoảng 3·10⁶ phép so.
- Patience sorting: mỗi phần tử một lần Binary Search trên `tails` dài `≤ n`: **O(n log n)** time, **O(n)** space. `n = 10⁵` là khoảng 1,7·10⁶ bước.

| Cách | Time | Space | Cho được gì |
| --- | --- | --- | --- |
| Thử mọi subsequence | O(2ⁿ · n) | O(n) | mọi thứ, nhưng không chạy nổi |
| DP `dp[i]` kết thúc tại i | O(n²) | O(n) | độ dài, dãy (qua `parent`), số dãy, quan hệ "đứng sau được" tuỳ ý |
| Patience sorting (`tails`) | O(n log n) | O(n) | độ dài, độ dài kết thúc tại từng i; quan hệ phải là thứ tự toàn phần |

| So sánh | DP O(n²) | Patience sorting |
| --- | --- | --- |
| Khi nào | `n` tới khoảng vài nghìn, hoặc cần đếm, hoặc quan hệ không phải `<` (chia hết) | `n` tới 10⁵ – 10⁶ |
| Đổi `<` thành `≤` | `a[j] <= a[i]` | Binary Search tìm phần tử **đầu tiên `> x`** (upper bound) |

## Các dạng {#variants}

### dp[i] kết thúc tại i {#ending-at}

**Dấu hiệu:** "longest increasing subsequence", `n` không quá vài nghìn, hoặc cần thêm thông tin cho mỗi index: số dãy dài nhất, phía trái và phía phải của một đỉnh. **Template:** DP O(n²) ở trên.

- **Đếm số LIS** (Number of Longest Increasing Subsequence): thêm `cnt[i]` = số dãy dài nhất kết thúc tại `i`. Khi `len[j] + 1 > len[i]` thì **gán** `cnt[i] = cnt[j]`; khi bằng thì **cộng** `cnt[i] += cnt[j]`. Đáp án là tổng `cnt[i]` của mọi `i` có `len[i]` bằng max.

```java
if (len[j] + 1 > len[i]) { len[i] = len[j] + 1; cnt[i] = cnt[j]; }   // a longer one: reset the count
else if (len[j] + 1 == len[i]) cnt[i] += cnt[j];                    // just as long: add its ways
```

`[1, 3, 5, 4, 7]`: `len = [1, 2, 3, 3, 4]`, `cnt = [1, 1, 1, 1, 2]`; hai dãy dài 4 là `[1, 3, 5, 7]` và `[1, 3, 4, 7]`.

- **Hai phía** (Minimum Number of Removals to Make Mountain Array): `up[i]` là LIS kết thúc tại `i` từ trái, `down[i]` là LIS kết thúc tại `i` khi đi từ phải; đỉnh `i` hợp lệ khi cả hai `> 1`, mountain dài `up[i] + down[i] - 1`, đáp án là `n` trừ độ dài lớn nhất. `[2, 1, 1, 5, 6, 2, 3, 1]` cho 3.

```viz
scene: dp-lis
input: 10 9 2 5 3 7 101 18
predict: false
```

### tails và Binary Search, O(n log n) {#tails}

**Dấu hiệu:** `n` tới 10⁵ hoặc hơn; "longest non-decreasing", "at each position"; bài trông như so hai dãy nhưng một dãy có phần tử khác nhau. **Template:** patience sorting. Các thay đổi thường gặp:

- **Non-decreasing:** đổi điều kiện Binary Search thành tìm phần tử đầu tiên `> x`, tức `tails[mid] <= x` thì đi phải. Find the Longest Valid Obstacle Course at Each Position còn hỏi độ dài **kết thúc tại mỗi index**: đó chính là `pos + 1` lúc chèn. `[3, 1, 5, 6, 4, 2]` cho `[1, 1, 2, 3, 2, 2]`.
- **Chỉ cần biết có dãy dài 3** (Increasing Triplet Subsequence): `tails` chỉ cần hai ô, giữ bằng hai biến, O(1) space.

```java
int first = Integer.MAX_VALUE, second = Integer.MAX_VALUE;   // tails[0], tails[1]
for (int x : a) {
    if (x <= first) first = x;
    else if (x <= second) second = x;
    else return true;                                        // x extends a length-2 subsequence
}
return false;
```

- **Quy LCS về LIS** (Minimum Operations to Make a Subsequence): `target` có phần tử khác nhau, nên đổi mỗi phần tử của `arr` thành **index** của nó trong `target` (bỏ phần tử không có trong `target`). Một common subsequence chính là một dãy index tăng ngặt: LCS = LIS của dãy index, O(n log n) thay vì O(n·m). Đáp án là `target.length` trừ LIS đó. `target = [5, 1, 3]`, `arr = [9, 4, 2, 3, 4]`: dãy index là `[2]`, LIS 1, đáp án 2.

### Chain theo một quan hệ, sort trước {#chain}

**Dấu hiệu:** các phần tử (số, cặp, phong bì) phải xếp thành một **chain** theo quan hệ "đứng sau được": chia hết, lồng nhau theo cả rộng lẫn cao. Thứ tự trong input không quan trọng. **Khác template:** sort trước để mọi chain đi theo thứ tự đã sort, rồi chạy LIS với điều kiện mới.

- Largest Divisible Subset: sort tăng; điều kiện `a[i] % a[j] == 0` thay cho `a[j] < a[i]`; cần in dãy nên lưu `parent[i]`. Sau khi sort, chia hết có tính bắc cầu (`a | b` và `b | c` thì `a | c`), nên chỉ cần kiểm cặp kề nhau trong chain. `[3, 4, 16, 8]` cho `[4, 8, 16]`.
- Russian Doll Envelopes: phong bì `(rộng, cao)` lồng vào nhau khi cả hai chiều lớn hơn ngặt. Sort rộng **tăng**, và khi rộng bằng nhau thì cao **giảm**; rồi LIS O(n log n) trên chiều cao. Sort cao giảm khi rộng bằng nhau để hai phong bì cùng rộng không bao giờ tạo thành dãy tăng trên chiều cao.

```java
Arrays.sort(env, (p, q) -> p[0] != q[0] ? Integer.compare(p[0], q[0]) : Integer.compare(q[1], p[1]));
return lengthOfLISFast(Arrays.stream(env).mapToInt(e -> e[1]).toArray());
```

`[[5, 4], [6, 4], [6, 7], [2, 3]]` sort thành `[[2, 3], [5, 4], [6, 7], [6, 4]]`, chiều cao `[3, 4, 7, 4]`, LIS dài 3.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| "longest increasing subsequence", n ≤ vài nghìn | DP O(n²) (`ending-at`) |
| "number of longest increasing subsequences" | DP O(n²) + `cnt[i]` (`ending-at`) |
| Tăng rồi giảm (mountain) dạng subsequence | LIS hai phía (`ending-at`) |
| n tới 10⁵, "non-decreasing", "at each position" | `tails` + Binary Search (`tails`) |
| Cần dãy con chung của hai dãy, một dãy phần tử khác nhau | Đổi sang index rồi LIS (`tails`) |
| Chain theo chia hết, lồng nhau, chồng lên nhau | Sort rồi LIS với điều kiện mới (`chain`) |

| So với | Khi nào dùng cái kia | Khác ở đâu |
| --- | --- | --- |
| Sliding Window / Kadane | Đề nói **subarray** (liên tiếp) | LIS được nhảy qua phần tử |
| LCS | So **hai** dãy bất kỳ | LIS chạy trên một dãy; LCS O(n·m), chỉ quy về LIS khi một dãy có phần tử khác nhau |
| Greedy | Có chứng minh lựa chọn cục bộ an toàn | Lấy "số tiếp theo lớn hơn gần nhất" sai: `[1, 5, 2, 3]` lấy 5 thì mất `[1, 2, 3]` |

## Lỗi thường gặp {#pitfalls}

- **Đáp án nhỏ hơn đúng.** Nguyên nhân: trả `dp[n - 1]` thay vì `max dp[i]`. Sửa: cập nhật `best` sau mỗi `i` (Longest Increasing Subsequence).
- **Đếm thừa số LIS.** Nguyên nhân: gặp độ dài mới lớn hơn mà vẫn cộng dồn `cnt[i] += cnt[j]`. Sửa: lớn hơn thì gán, bằng thì cộng; đáp án cộng `cnt` của mọi `i` có độ dài max (Number of Longest Increasing Subsequence).
- **Strict hay non-strict nhầm nhau.** Nguyên nhân: Binary Search tìm `≥ x` cho bài non-decreasing hoặc ngược lại. Sửa: strictly increasing tìm phần tử đầu tiên `≥ x`; non-decreasing tìm phần tử đầu tiên `> x` (Find the Longest Valid Obstacle Course at Each Position).
- **Hai phong bì cùng rộng bị tính là lồng nhau.** Nguyên nhân: khi rộng bằng nhau sort cao tăng. Sửa: sort cao giảm (Russian Doll Envelopes).
- **Dãy in ra không hợp lệ.** Nguyên nhân: in `tails`. Sửa: dùng `parent[i]` (Largest Divisible Subset).
- **Chain chia hết sai.** Nguyên nhân: quên sort trước, chia hết chỉ bắc cầu khi số nhỏ đứng trước (Largest Divisible Subset).
- **Đỉnh mountain nằm ở đầu hay cuối.** Nguyên nhân: không bắt `up[i] > 1` và `down[i] > 1` (Minimum Number of Removals to Make Mountain Array).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao `dp[i]` được định nghĩa là LIS "kết thúc tại `a[i]`"?
- Để code ngắn hơn
- Vì transition cần biết phần tử cuối của dãy để quyết định `a[i]` nối được hay không *
- Vì đáp án luôn kết thúc tại phần tử cuối
why: "Kết thúc tại a[j]" cho biết phần tử cuối là a[j]; định nghĩa theo prefix thì mất thông tin đó. Cái giá là đáp án phải lấy max của mọi dp[i].
q: Trong bảng của `[10, 9, 2, 5, 3, 7, 101, 18]`, vì sao `dp[5] = 3` (số 7)?
- Vì 7 là số thứ 6
- Vì trước 7 có 2(1), 5(2), 3(2) nhỏ hơn nó; lớn nhất là 2, cộng 1 được 3 *
- Vì có ba số nhỏ hơn 7
why: dp[5] = 1 + max(dp của các số đứng trước và nhỏ hơn 7) = 1 + 2.
q: Bản `tails`: vì sao thay 101 bằng 18 không làm sai đáp án?
- Vì 18 < 101 nên dãy dài 4 kết thúc bằng 18 nối tiếp được ít nhất mọi thứ dãy kết thúc bằng 101 nối được *
- Vì 18 đứng sau 101
- Vì độ dài không đổi nên không quan trọng
why: Với cùng độ dài, đuôi nhỏ hơn không bao giờ kém hơn: số 50 đến sau nối được vào sau 18 nhưng không nối được vào sau 101.
q: Time của DP và của patience sorting?
- O(n) và O(n log n)
- O(n²) và O(n log n) *
- O(n log n) và O(n²)
- O(2ⁿ) và O(n²)
why: DP so mỗi cặp j < i một lần; patience sorting làm một lần Binary Search cho mỗi phần tử.
q: Bài cần subsequence **non-decreasing** dài nhất với n = 10⁵. Đổi gì trong bản tails?
- Không đổi gì
- Binary Search tìm phần tử đầu tiên `> x` thay vì `≥ x` *
- Sort input trước
why: Phần tử bằng x giờ được đứng trước x, nên x phải đặt sau mọi phần tử ≤ x: upper bound.
q: Russian Doll Envelopes: vì sao khi rộng bằng nhau phải sort cao giảm?
- Để Binary Search nhanh hơn
- Để hai phong bì cùng rộng không thể tạo thành dãy tăng trên chiều cao, vì chúng không lồng được vào nhau *
- Vì đề yêu cầu
why: Cao giảm trong cùng một độ rộng thì LIS trên chiều cao lấy nhiều nhất một phong bì của mỗi độ rộng.
```

# Thực hành {#practice}

## Bài mẫu: Longest Increasing Subsequence {#worked-example}

**Đề (tóm tắt).** Cho array số nguyên `nums`, trả về độ dài của increasing subsequence (tăng ngặt) dài nhất. Follow-up của đề hỏi một cách O(n log n).

**Phân tích.** "Subsequence" nghĩa là được bỏ phần tử nhưng giữ thứ tự; "strictly increasing" nghĩa là `<`, không phải `≤`. Chỉ hỏi độ dài. Đề cho `n` tới vài nghìn, nên O(n²) chạy được; follow-up cần `tails`.

**Chọn dạng.** `ending-at`. Bốn bước:

1. **State:** `dp[i]` = độ dài LIS kết thúc tại `nums[i]`.
2. **Transition:** `dp[i] = 1 + max dp[j]` với `j < i`, `nums[j] < nums[i]`.
3. **Base case:** `dp[i] = 1`. Thứ tự: `i` tăng dần.
4. **Đáp án:** `max dp[i]`.

**Dry run** với `[10, 9, 2, 5, 3, 7, 101, 18]`: đúng bảng ở phần Ý tưởng, `dp = [1, 1, 1, 2, 2, 3, 4, 4]`, đáp án 4. Lưu `parent[i]` (index `j` đầu tiên cho max) rồi đi ngược từ index 6 thì in được `[2, 5, 7, 101]`. Bản `tails` cho cùng đáp án qua bảng ở phần Thuật toán.

Thêm hai input nhỏ:

```text
[0, 1, 0, 3, 2, 3]   dp = [1, 2, 1, 3, 3, 4]   đáp án 4: [0, 1, 2, 3]
[7, 7, 7, 7]         dp = [1, 1, 1, 1]         đáp án 1: strictly increasing, các số bằng nhau không nối được
```

**Code.**

```java
public int lengthOfLIS(int[] nums) {
    int n = nums.length, best = 0;
    int[] dp = new int[n];                               // dp[i] = LIS ending at nums[i]
    for (int i = 0; i < n; i++) {
        dp[i] = 1;
        for (int j = 0; j < i; j++)
            if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
        best = Math.max(best, dp[i]);
    }
    return best;
}
```

**Độ phức tạp.** O(n²) time, O(n) space; bản `tails` O(n log n) time, O(n) space.

**Edge case.**

- Một phần tử: đáp án 1.
- Dãy giảm dần (`[5, 4, 3, 2, 1]`): mọi `dp[i] = 1`.
- Dãy toàn số bằng nhau: 1 (vì `<` ngặt); bài non-decreasing thì sẽ là `n`.
- Số âm: không ảnh hưởng, chỉ so sánh.

## Luyện template {#template-drill}

```parsons
title: LIS in O(n log n) with tails and binary search
---
int[] tails = new int[a.length];
int size = 0;
for (int x : a) {
    int lo = 0, hi = size;
    while (lo < hi) {
        int mid = (lo + hi) >>> 1;
        if (tails[mid] < x) lo = mid + 1; else hi = mid;   // @key
    }
    tails[lo] = x;                                         // @key
    if (lo == size) size++;                                // @key
}
return size;
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), Chapter 15 "Dynamic Programming": 15.3 Elements of dynamic programming; 15.4 Longest common subsequence, với bài tập 15.4-5 (LIS trong O(n²)) và 15.4-6 (LIS trong O(n lg n)).
- cp-algorithms: [Longest increasing subsequence](https://cp-algorithms.com/dynamic_programming/longest_increasing_subsequence.html) (O(n²), O(n log n), khôi phục dãy, đếm số LIS, non-decreasing).
- [Java docs: Arrays.binarySearch](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Arrays.html): khi không tìm thấy trả `-(insertion point) - 1`; với duplicate không bảo đảm trả index nào, nên LIS non-decreasing thường tự viết Binary Search.
