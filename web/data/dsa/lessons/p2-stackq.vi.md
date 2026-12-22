# Lý thuyết {#theory}

## Bài toán {#problem}

**Monotonic Stack** là một stack mà giá trị của các phần tử bên trong luôn **monotonic** (không tăng, hoặc không giảm) từ bottom lên top. Trước khi push phần tử mới, ta pop mọi phần tử làm hỏng thứ tự đó; đúng lúc bị pop, mỗi phần tử biết được đáp án của nó. **Monotonic Deque** (hay Monotonic Queue) dùng cùng ý tưởng trên một deque, bỏ được phần tử ở cả hai đầu.

Bài gốc của pattern là bài **nearest greater element**. Cho array `a[0..n-1]` (1 ≤ n ≤ 10⁵). Với mỗi index `i`, tìm

`next(i) = min { j > i : a[j] > a[i] }`, hoặc `n` nếu không có `j` nào như vậy.

Ký hiệu dùng suốt bài:

- `next(i)`: index của phần tử **lớn hơn hẳn** gần nhất bên phải `i`; giá trị `n` đóng vai "không có".
- Ba câu hỏi đối xứng: next smaller (nhỏ hơn, bên phải), previous greater (lớn hơn, bên trái), previous smaller (nhỏ hơn, bên trái).
- `S` là stack chứa **index**, viết từ bottom sang top; trong bảng, `2:75` nghĩa là index 2, giá trị 75.

Bài cụ thể dùng xuyên suốt, **Daily Temperatures**: `t[i]` là nhiệt độ ngày `i` (30 ≤ t[i] ≤ 100); với mỗi ngày, phải chờ bao nhiêu ngày mới có ngày **ấm hơn**, không có thì ghi 0. Đáp án là `next(i) - i`, hoặc 0 khi `next(i) = n`.

Ví dụ: `t = [73, 74, 75, 71, 69, 72, 76, 73]` có `next = [1, 2, 6, 5, 5, 6, 8, 8]`, nên đáp án là `[1, 1, 4, 2, 1, 1, 0, 0]`.

## Ý tưởng {#idea}

**Brute force.** Với mỗi `i`, dò sang phải tới khi gặp phần tử lớn hơn. Array giảm dần thì `i` nào cũng dò tới cuối: n(n-1)/2 phép so, **Θ(n²)**. Với n = 10⁵ là cỡ 5·10⁹ phép so, quá chậm.

**Phần bị lặp lại.** Khi dò từ `i`, ta đi qua các phần tử nằm giữa; lúc dò từ `i + 1`, `i + 2`… ta lại đi qua chúng lần nữa.

**Quan sát then chốt.** Đi từ trái sang phải và giữ tập `U` các index **chưa tìm được đáp án**. Nếu `j < k` đều thuộc `U` thì `a[j] ≥ a[k]`: nếu `a[j] < a[k]` thì `k` đã là đáp án của `j`. Vậy giá trị của `U` theo thứ tự index là **không tăng**. Khi `a[i]` tới, các index mà `a[i]` trả lời (giá trị nhỏ hơn `a[i]`) là một **đoạn cuối** của `U`: giữ `U` trong stack thì đó là các phần tử ở top. Pop chúng, ghi đáp án, rồi push `i`. Mỗi index vào và ra stack nhiều nhất một lần.

```viz
scene: monotonic-stack
input: 73, 74, 75, 71, 69, 72, 76, 73
predict: true
```

## Thuật toán {#algorithm}

1. Gán `next[i] = n` cho mọi `i`; tạo stack rỗng `S` chứa index.
2. Duyệt `i = 0, 1, …, n-1`.
3. Trong khi `S` không rỗng và `a[top] < a[i]`: pop `top`, gán `next[top] = i`.
4. Push `i`.
5. Hết array: các index còn trong `S` giữ `next = n`.

```java
int[] nextGreater(int[] a) {
    int n = a.length;
    int[] next = new int[n];
    Arrays.fill(next, n);                              // n: no greater element to the right
    Deque<Integer> stack = new ArrayDeque<>();         // unresolved indices, values non-increasing
    for (int i = 0; i < n; i++) {
        while (!stack.isEmpty() && a[stack.peek()] < a[i]) {
            next[stack.pop()] = i;                     // a[i] is the first greater for the top
        }
        stack.push(i);                                 // i waits for its own answer
    }
    return next;
}
```

Bốn câu hỏi chỉ khác **chiều so sánh** và **lúc đọc đáp án**:

| Câu hỏi | Điều kiện pop | Đáp án của ai, đọc lúc nào |
| --- | --- | --- |
| next greater | `a[top] < a[i]` | của `top`, lúc nó bị pop: `i` |
| next smaller | `a[top] > a[i]` | của `top`, lúc nó bị pop: `i` |
| previous greater | `a[top] <= a[i]` | của `i`, sau vòng pop: top còn lại (rỗng thì -1) |
| previous smaller | `a[top] >= a[i]` | của `i`, sau vòng pop: top còn lại (rỗng thì -1) |

## Tính đúng đắn {#correctness}

**Bất biến.** Trước bước `i`: (1) `S` chứa đúng các index `j < i` chưa có phần tử lớn hơn trong `a[j+1..i-1]`, index tăng từ bottom lên top; (2) giá trị của chúng không tăng từ bottom lên top; (3) mọi index đã bị pop có `next` đúng.

- **Khởi tạo** (`i = 0`): `S` rỗng, chưa index nào bị pop.
- **Duy trì, các phần tử bị pop.** Gọi `j` là top với `a[j] < a[i]`. Theo (1), mọi `k` trong `(j, i)` có `a[k] ≤ a[j] < a[i]`. Vậy `i` là index **đầu tiên** sau `j` có giá trị lớn hơn: `next[j] = i` đúng.
- **Duy trì, dừng pop.** Vòng `while` dừng khi `S` rỗng hoặc `a[top] ≥ a[i]`. Theo (2), mọi phần tử bên dưới có giá trị `≥ a[top] ≥ a[i]`, nên `i` không trả lời được ai trong số đó: dừng là đúng, chúng vẫn chưa có đáp án.
- **Duy trì, push `i`.** `i` lớn hơn mọi index trong `S`, và `a[i] ≤ a[top]` (nếu còn top), nên (1) và (2) vẫn đúng.
- **Kết thúc** (`i = n`): các index còn trong `S` không có phần tử lớn hơn nào bên phải, giữ `next = n` là đúng.

Không bỏ sót: index nào cũng được push, và nó bị pop đúng ở index đầu tiên lớn hơn nó (nếu có).

## Độ phức tạp {#complexity}

- **Time.** Vòng `while` nằm trong vòng `for`, nhưng mỗi index được push **đúng một lần** và pop **nhiều nhất một lần**. Tổng số lần pop của cả chương trình không quá `n`, nên tổng thời gian **Θ(n)**: amortized O(1) mỗi phần tử. Đây đúng là phép phân tích aggregate của CLRS cho stack có thao tác MULTIPOP (mục 17.1).
- **Space.** Array giảm dần giữ mọi index trong stack: **O(n)**.

| Cách | Time | Extra space | n = 10⁵ |
| --- | --- | --- | --- |
| Dò sang phải từ mỗi `i` | Θ(n²) | O(1) | cỡ 5·10⁹ phép so |
| Monotonic Stack | Θ(n) | O(n) | cỡ 2·10⁵ thao tác stack |

## Các dạng {#variants}

Khung chung: stack (hay deque) giữ index theo thứ tự giá trị monotonic; phần tử mới pop những phần tử nó "che khuất". Các dạng khác nhau ở **câu hỏi** (bên nào, lớn hay nhỏ) và **thứ được lưu thêm**.

### Next Greater / Next Smaller {#next-greater}

**Dấu hiệu:** "phần tử lớn hơn (nhỏ hơn) đầu tiên bên phải", "bao nhiêu ngày nữa thì…", "giá tiếp theo thấp hơn".

**Khác template:** next smaller đổi `<` thành `>`. Next Greater Element I hỏi theo **giá trị** trên array các số khác nhau: chạy template trên `nums2`, lưu `HashMap` giá trị → giá trị lớn hơn kế tiếp, rồi tra cho từng phần tử của `nums1` (`[4,1,2]`, `[1,3,4,2]` cho `[-1,3,-1]`). Next Greater Element II là **circular array**: duyệt `i` từ 0 tới `2n - 1`, đọc `a[i % n]`, chỉ push ở vòng đầu:

```java
for (int i = 0; i < 2 * n; i++) {
    int x = a[i % n];
    while (!stack.isEmpty() && a[stack.peek()] < x) res[stack.pop()] = x;
    if (i < n) stack.push(i);                      // the second lap only answers
}
```

`[1,2,1]` cho `[2,-1,2]`: số 1 cuối tìm được 2 ở vòng thứ hai. Input giảm dần rồi tăng vọt cho thấy một lần pop cả chuỗi:

```viz
scene: monotonic-stack
input: 75, 74, 73, 72, 71, 76
predict: true
```

### Previous Greater / Previous Smaller {#previous-greater}

**Dấu hiệu:** "bao nhiêu phần tử liên tiếp ngay trước đó nhỏ hơn hoặc bằng", "phần tử gần nhất bên trái lớn hơn", các đội nhập vào đội phía trước.

**Khác template:** sau vòng pop, **top còn lại** là đáp án của chính `i`. Online Stock Span: span của ngày `i` là số ngày liên tiếp tính tới hôm nay có giá ≤ giá hôm nay, tức `i - prevGreater(i)`. Pop khi `<=` vì span tính cả giá bằng.

```text
ngày  giá  pop (≤ hôm nay)  stack sau bước (bottom → top)  span
0     100  —                0:100                          1
1     80   —                0:100 1:80                     1
2     60   —                0:100 1:80 2:60                1
3     70   60               0:100 1:80 3:70                2
4     60   —                0:100 1:80 3:70 4:60           1
5     75   60, 70           0:100 1:80 5:75                4
6     85   75, 80           0:100 6:85                     6
```

Vì đề đưa giá từng ngày qua `next(price)` mà không có index, stack lưu cặp (giá, span) và cộng dồn span của các phần tử bị pop:

```java
int span = 1;
while (!stack.isEmpty() && stack.peek()[0] <= price) span += stack.pop()[1];
stack.push(new int[] {price, span});
```

Car Fleet: sort xe theo vị trí giảm dần (gần đích trước), tính thời gian tới đích bằng `double`. Một xe nhập vào fleet phía trước khi có xe phía trước tới đích **không sớm hơn** nó; stack giữ thời gian các fleet, tăng dần, và chỉ push khi thời gian mới lớn hơn top. Poisonous Plants dùng previous smaller và mang theo "ngày chết" của các cây bị pop.

### Two-sided Boundaries {#boundaries}

**Dấu hiệu:** "với mỗi phần tử, đoạn rộng nhất mà nó là min (max)"; hình chữ nhật lớn nhất trong histogram; tổng min (max) của mọi subarray.

**Khác template:** mỗi phần tử cần **cả hai** biên: `left` là previous smaller, `right` là next smaller; trên `(left, right)` phần tử đó là min. Largest Rectangle in Histogram làm cả hai trong một lần: stack tăng dần; khi cột `top` bị pop tại `i`, biên phải là `i`, biên trái là top mới (rỗng thì -1), rộng `i - left - 1`. Cho `i` chạy tới `n` với chiều cao 0 để pop hết. Với `[2, 1, 5, 6, 2, 3]`:

```text
i  pop cột (cao)  left  rộng  diện tích
1  0 (2)          -1    1     2
4  3 (6)          2     1     6
4  2 (5)          1     2     10
6  5 (3)          4     1     3
6  4 (2)          1     4     8
6  1 (1)          -1    6     6
```

Đáp án **10**. Hai cột bằng nhau: cột bị pop trước có thể bị tính hẹp hơn thực tế, nhưng cột cùng chiều cao pop sau cùng được tính đủ rộng, nên max vẫn đúng.

Sum of Subarray Minimums: phần tử `i` là min của `(i - left) × (right - i)` subarray, đóng góp `a[i]` nhân số đó. Với giá trị bằng nhau phải **lệch một phía**: `left` là previous **strictly** smaller (pop khi `>=`), `right` là next smaller **or equal** (pop khi `>`); nhờ vậy mỗi subarray được tính đúng một lần, cho vị trí min bên phải nhất. `[3, 1, 2, 4]` cho 17. Min Max Riddle: đoạn dài `len = right - left - 1` có min ít nhất `a[i]`, lấy max theo từng `len` rồi lan từ dài sang ngắn.

### Monotonic Deque {#window-extremum}

**Dấu hiệu:** max hay min của **mọi window** dài k; window co giãn mà cần max − min; tối ưu trên prefix sum có số âm.

**Khác template:** deque giữ index, giá trị **giảm dần** từ đầu tới cuối. Mỗi bước: bỏ ở **cuối** các phần tử ≤ phần tử mới (chúng không bao giờ là max nữa, vì phần tử mới vừa lớn hơn vừa ở lại lâu hơn); thêm phần tử mới vào cuối; bỏ ở **đầu** index đã ra khỏi window. Đầu deque là max. Sliding Window Maximum với `[5, 3, 4, 1, 2, 6, 0]`, `k = 3`:

```text
i  a[i]  việc làm              deque (đầu → cuối)  max
0  5     thêm 5                0:5
1  3     thêm 3                0:5 1:3
2  4     bỏ cuối 3; thêm 4     0:5 2:4             5
3  1     thêm 1; bỏ đầu 5      2:4 3:1             4
4  2     bỏ cuối 1; thêm 2     2:4 4:2             4
5  6     bỏ cuối 2, 4; thêm 6  5:6                 6
6  0     thêm 0                5:6 6:0             6
```

```java
while (!dq.isEmpty() && a[dq.peekLast()] <= a[i]) dq.pollLast();   // never the max again
dq.offerLast(i);
if (dq.peekFirst() <= i - k) dq.pollFirst();                       // the front left the window
if (i >= k - 1) res[i - k + 1] = a[dq.peekFirst()];
```

Bất biến: deque chứa đúng các index trong window mà không có phần tử nào **lớn hơn hoặc bằng** đứng sau nó trong window; giá trị giảm ngặt từ đầu tới cuối, nên đầu là max. Mỗi index vào và ra deque nhiều nhất một lần: O(n) time, O(k) space. Longest Continuous Subarray With Absolute Diff ≤ Limit giữ **hai** deque (max và min) trong một Sliding Window co giãn. Shortest Subarray with Sum at Least K chạy deque **tăng dần** trên prefix sum `p[0..n]`: bỏ ở đầu khi `p[j] - p[front] ≥ K` (ghi đáp án), bỏ ở cuối các prefix ≥ `p[j]`.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| "Đầu tiên lớn hơn / nhỏ hơn bên phải", "bao nhiêu ngày nữa" | Next Greater / Next Smaller |
| "Bao nhiêu phần tử liên tiếp ngay trước đó ≤", "gần nhất bên trái" | Previous Greater / Previous Smaller |
| "Đoạn rộng nhất mà nó là min/max", histogram, tổng min mọi subarray | Two-sided Boundaries |
| Max/min của mọi window dài k, hoặc window cần max − min | Monotonic Deque |
| n tới 10⁵ và cách nghĩ ra đầu tiên là hai vòng lặp lồng nhau | Nghĩ tới pattern này |

| Pattern dễ nhầm | Khi nào dùng | Vì sao cái kia sai |
| --- | --- | --- |
| Monotonic Stack | pop vì **so giá trị**: phần tử mới che khuất phần tử cũ | Stack thường (ngoặc, undo) pop vì khớp cặp, không giữ thứ tự giá trị |
| Heap | cần k phần tử lớn nhất, hoặc max khi phần tử ra **không theo thứ tự vị trí** | Heap tốn O(log n) mỗi thao tác và không bỏ được phần tử hết hạn ngay; với window trượt, deque cho O(1) amortized |
| Sliding Window (Two Pointers) | điều kiện của window là tổng hay số đếm, cập nhật O(1) khi thêm bớt | Khi điều kiện là max/min, thêm bớt không cập nhật được max/min trong O(1): cần thêm Monotonic Deque |

## Lỗi thường gặp {#pitfalls}

- **Đáp án sai khi có giá trị bằng nhau.** Nguyên nhân: chọn sai `<` và `<=`. Sửa: next greater "lớn hơn hẳn" pop khi `a[top] < a[i]` (Next Greater Element I); span tính cả giá bằng nên pop khi `<=` (Online Stock Span).
- **Mất khoảng cách, hoặc không biết phần tử ở đầu deque đã hết hạn chưa.** Nguyên nhân: lưu giá trị thay vì index. Sửa: lưu index, đọc giá trị qua `a[index]` (Daily Temperatures, Sliding Window Maximum).
- **Thiếu diện tích của các cột cuối.** Nguyên nhân: hết array mà stack còn cột. Sửa: cho `i` chạy tới `n` với chiều cao 0 (Largest Rectangle in Histogram).
- **Bỏ sót đáp án nằm ở đầu array.** Nguyên nhân: circular array mà chỉ duyệt một vòng. Sửa: duyệt `2n` lần với `i % n`, chỉ push khi `i < n` (Next Greater Element II).
- **Đếm sai số fleet.** Nguyên nhân: tính thời gian bằng integer division, hoặc quên sort theo vị trí. Sửa: `(double) (target - pos) / speed`, sort vị trí giảm dần (Car Fleet).
- **Tổng bị tính trùng hoặc tràn số.** Nguyên nhân: cả hai biên cùng strict (hoặc cùng không strict) khi có giá trị bằng nhau; nhân `int`. Sửa: một biên strict, một biên không strict; tính bằng `long` và lấy modulo (Sum of Subarray Minimums).

## Tự kiểm tra {#self-check}

```quiz
q: Code có vòng `while` nằm trong vòng `for`. Vì sao tổng time vẫn là Θ(n)?
- Vì vòng `while` thường chỉ chạy một lần
- Mỗi index được push một lần và pop nhiều nhất một lần *
- Vì stack không bao giờ dài quá k
why: Tổng số lần pop của cả chương trình không quá số lần push, tức `n`: phân tích aggregate cho amortized O(1) mỗi phần tử.
q: Tìm next greater, gặp `a[i]` và dừng pop vì `a[top] ≥ a[i]`. Vì sao không cần xét các index nằm dưới top?
- Vì các index đó đã có đáp án
- Vì giá trị trong stack không tăng từ bottom lên top, nên chúng đều `≥ a[top] ≥ a[i]` *
- Vì stack chỉ cho xem top
why: Bất biến (2): giá trị không tăng từ bottom lên top. `a[i]` không lớn hơn top thì càng không lớn hơn các phần tử bên dưới.
q: Online Stock Span đếm cả những ngày có giá **bằng** hôm nay. Điều kiện pop là gì?
- `stack.peek()[0] < price`
- `stack.peek()[0] <= price` *
- `stack.peek()[0] > price`
why: Ngày có giá bằng cũng thuộc span, nên phải bị pop; top còn lại là ngày gần nhất có giá lớn hơn hẳn.
q: Sliding Window Maximum: vì sao được bỏ ở cuối deque các phần tử ≤ phần tử mới?
- Vì chúng đã ra khỏi window
- Vì phần tử mới vừa lớn hơn hoặc bằng vừa ở lại trong window lâu hơn, nên chúng không bao giờ là max nữa *
- Vì deque chỉ chứa được k phần tử
why: Mọi window sau còn chứa phần tử cũ thì cũng chứa phần tử mới, mà phần tử mới không nhỏ hơn: phần tử cũ vô dụng.
q: Đề hỏi, với mỗi cột của histogram, hình chữ nhật cao bằng cột đó rộng được bao nhiêu. Dạng nào?
- Next Greater
- Two-sided Boundaries *
- Monotonic Deque
why: Cần cả previous smaller lẫn next smaller của từng cột: hai biên của đoạn mà cột đó là min.
```

# Thực hành {#practice}

## Bài mẫu: Daily Temperatures {#worked-example}

**Phân tích đề.** Input `temperatures` dài tới 10⁵, giá trị 30..100. Với mỗi ngày, đáp án là khoảng cách tới ngày **ấm hơn hẳn** đầu tiên bên phải, không có thì 0. Hai vòng lặp lồng nhau là Θ(n²), quá chậm.

**Chọn dạng.** "Ngày đầu tiên ấm hơn bên phải": Next Greater. Cần khoảng cách nên stack giữ **index**; "ấm hơn hẳn" nên pop khi `t[top] < t[i]`.

**Dry run** với `[73, 74, 75, 71, 69, 72, 76, 73]`:

```text
i  t[i]  pop, ghi đáp án          stack sau bước (bottom → top)
0  73    —                        0:73
1  74    ans[0] = 1               1:74
2  75    ans[1] = 1               2:75
3  71    —                        2:75 3:71
4  69    —                        2:75 3:71 4:69
5  72    ans[4] = 1, ans[3] = 2   2:75 5:72
6  76    ans[5] = 1, ans[2] = 4   6:76
7  73    —                        6:76 7:73

hết array: ngày 6, 7 còn trong stack → ans = 0
ans = [1, 1, 4, 2, 1, 1, 0, 0]
```

Ở ngày 6 (76°), ngày 2 (75°) còn trong stack nghĩa là các ngày 3, 4, 5 đều không ấm hơn 75°; nên ngày 6 là ngày ấm hơn **đầu tiên**, ans[2] = 6 − 2 = 4. Nhìn cột cuối: nhiệt độ trong stack luôn giảm dần từ bottom lên top.

**Code.**

```java
int[] dailyTemperatures(int[] t) {
    int n = t.length;
    int[] ans = new int[n];                            // 0 by default: no warmer day
    Deque<Integer> stack = new ArrayDeque<>();         // indices, temperatures non-increasing
    for (int i = 0; i < n; i++) {
        while (!stack.isEmpty() && t[stack.peek()] < t[i]) {
            int j = stack.pop();
            ans[j] = i - j;                            // day i is the first warmer day for j
        }
        stack.push(i);
    }
    return ans;
}
```

**Độ phức tạp.** Θ(n) time, O(n) space (nhiệt độ giảm dần giữ cả n ngày trong stack).

**Edge case.**

- Một ngày: stack còn ngày đó, đáp án `[0]`.
- Nhiệt độ bằng nhau `[70, 70, 71]`: ngày bằng không phải "ấm hơn", không pop; đáp án `[2, 1, 0]`.
- Giảm dần: không pop lần nào cho tới cuối, mọi đáp án là 0.
- Tăng dần: mỗi ngày pop đúng ngày trước nó, mọi đáp án là 1 trừ ngày cuối.

## Luyện template {#template-drill}

```parsons
title: Next greater element (monotonic stack of indices)
---
int[] nextGreater(int[] a) {
    int n = a.length;
    int[] next = new int[n];
    Arrays.fill(next, n);
    Deque<Integer> stack = new ArrayDeque<>();
    for (int i = 0; i < n; i++) {
        while (!stack.isEmpty() && a[stack.peek()] < a[i]) {   // @key
            next[stack.pop()] = i;                             // @key
        }
        stack.push(i);                                         // @key
    }
    return next;
}
```

## Tài liệu tham khảo {#references}

- CLRS (Cormen, Leiserson, Rivest, Stein), Introduction to Algorithms, 3rd ed., chương 17 "Amortized Analysis", mục 17.1 "Aggregate analysis": ví dụ stack có MULTIPOP, đúng lập luận "mỗi phần tử pop nhiều nhất một lần" ở trên.
- cp-algorithms: [Minimum stack / Minimum queue](https://cp-algorithms.com/data_structures/stack_queue_modification.html), cách giữ min của queue bằng deque, cơ sở của Monotonic Deque.
- [LeetCode tag: Monotonic Stack](https://leetcode.com/problem-list/monotonic-stack/)
- [LeetCode tag: Monotonic Queue](https://leetcode.com/problem-list/monotonic-queue/)
