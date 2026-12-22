# Lý thuyết {#theory}

## Bài toán {#problem}

**Định nghĩa.** Một **interval** `[s, e]` với `s ≤ e` là tập các điểm `x` thoả `s ≤ x ≤ e` trên trục số: một cuộc họp, một khoảng thời gian, một quả bóng trên trục hoành. Hai interval `[a, b]` và `[c, d]` **overlap** khi chúng có điểm chung:

```text
[a, b] và [c, d] overlap  ⇔  a ≤ d và c ≤ b  ⇔  max(a, c) ≤ min(b, d)
```

Hai interval **chạm nhau** ở đầu mút (`b = c`) có tính là overlap hay không là **quy ước của từng đề**: Merge Intervals coi `[1, 4]` và `[4, 5]` là overlap (gộp thành `[1, 5]`); Non-overlapping Intervals và Meeting Rooms coi interval là nửa mở `[s, e)`, chạm nhau không tính. Đọc kỹ ví dụ của đề trước khi chọn `<` hay `<=`.

**Ký hiệu dùng suốt bài.**

- `intervals[0..n-1]`, interval thứ `i` là `[sᵢ, eᵢ]`.
- `merged`: list kết quả; `last`: phần tử cuối của `merged`.
- `cur`: interval đang xét trong vòng quét.

**Bài đại diện (Merge Intervals).** Input: `n` interval (`n ≤ 10⁴`), thứ tự tuỳ ý. Output: các interval rời nhau có hợp đúng bằng hợp của input, sorted theo `start`.

Ví dụ: `[[1,3],[2,6],[8,10],[15,18]]` cho `[[1,6],[8,10],[15,18]]`; `[[1,4],[4,5]]` cho `[[1,5]]`.

Ngoài gộp, các bài interval còn hỏi giữ được nhiều interval rời nhau nhất, và có tối đa bao nhiêu interval mở cùng lúc. Phần Các dạng trình bày từng dạng: khác nhau trước hết ở **sort theo `start` hay theo `end`**.

## Ý tưởng {#idea}

**Brute force.** Lặp: tìm một cặp overlap, gộp, rồi tìm lại từ đầu vì interval mới gộp có thể overlap thêm. Mỗi lượt tìm là O(n²) cặp, có thể phải gộp `n − 1` lần: O(n³). Kể cả chỉ một lượt so mọi cặp, `n = 10⁵` đã là 5·10⁹ phép so sánh.

**Phần bị thừa.** Brute force so cả những cặp nằm xa nhau trên trục số, chắc chắn không overlap. Thứ tự input không nói gì về vị trí, nên nó không biết cặp nào đáng so.

**Quan sát then chốt.** Sort theo `start`. Khi đó mỗi interval chỉ cần so với **`last`**, interval cuối của kết quả:

- `cur.start ≤ last.end`: overlap (vì `last.start ≤ cur.start` do đã sort), kéo dài `last.end = max(last.end, cur.end)`;
- `cur.start > last.end`: mọi interval phía sau bắt đầu từ `cur.start` trở đi, tức sau `last.end`. `last` đã **đóng** hẳn, không bao giờ phải xét lại; thêm `cur` thành interval mới.

```text
        0  1  2  3  4  5  6  7  8  9  10 11 12 13 14 15 16
[1,3]      [-----]
[2,4]         [-----]
[6,8]                     [-----]
[7,9]                        [-----]
[10,15]                               [--------------]
[12,13]                                     [--]
[15,16]                                              [--]
gộp:       [--------]     [--------]  [-----------------]
```

```viz
scene: merge-intervals
input: 6-8 1-3 2-4 10-15 7-9 12-13 15-16
predict: true
```

## Thuật toán {#algorithm}

1. Sort `intervals` theo `start` tăng dần.
2. Với mỗi `cur` theo thứ tự đó:
   1. `merged` rỗng hoặc `cur.start > last.end`: thêm một bản sao của `cur` vào `merged`.
   2. Ngược lại: `last.end = max(last.end, cur.end)`.
3. Trả về `merged`.

```java
int[][] merge(int[][] intervals) {
    // Integer.compare, not a[0] - b[0]: the subtraction can overflow
    Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
    List<int[]> merged = new ArrayList<>();
    for (int[] cur : intervals) {
        int[] last = merged.isEmpty() ? null : merged.get(merged.size() - 1);
        if (last == null || cur[0] > last[1]) {
            merged.add(new int[]{cur[0], cur[1]});     // no overlap: last is closed for good
        } else {
            last[1] = Math.max(last[1], cur[1]);       // overlap: extend, never shrink
        }
    }
    return merged.toArray(new int[0][]);
}
```

## Tính đúng đắn {#correctness}

Gọi `I₁, I₂, ..., Iₙ` là các interval sau khi sort theo `start`.

**Invariant.** Sau khi xử lý `I₁..Iᵢ`:

- (I1) Hợp của các interval trong `merged` bằng đúng hợp của `I₁..Iᵢ`.
- (I2) Các interval trong `merged` sorted theo `start` và rời nhau hẳn: interval sau bắt đầu **sau** khi interval trước kết thúc.
- (I3) `last.start ≤ s_{i+1}` (do sort), và mọi interval trước `last` trong `merged` kết thúc trước `last.start`.

**Khởi tạo.** `i = 0`: `merged` rỗng, hợp rỗng; (I2), (I3) đúng hiển nhiên.

**Duy trì.** Xét `cur = I_{i+1}`.

- `cur.start ≤ last.end`. Vì `last.start ≤ cur.start ≤ last.end`, hai interval có điểm chung, hợp của chúng là `[last.start, max(last.end, cur.end)]`: đúng thứ code gán. Các interval trước `last` kết thúc trước `last.start ≤ cur.start`, nên `cur` không chạm chúng: (I1), (I2) giữ.
- `cur.start > last.end`. `cur` rời `last`, và rời mọi interval trước `last` (chúng kết thúc còn sớm hơn). Thêm `cur` vào cuối giữ (I1); `cur.start > last.end` giữ (I2).

Trong cả hai trường hợp, interval kế tiếp có `start ≥ cur.start ≥ last.start`: (I3) giữ.

**Kết thúc.** Sau `I_n`, theo (I1) và (I2), `merged` là các interval rời nhau, sorted, hợp đúng bằng hợp của input. Không cặp nào trong kết quả còn gộp được, nên kết quả là duy nhất.

**Vì sao cần sort.** Bước "overlap ⇔ `cur.start ≤ last.end`" dùng `last.start ≤ cur.start`. Không sort thì sai: quét thẳng `[[6,8],[1,3],[2,4],[10,15],[7,9],[12,13],[15,16]]` cho `[[6,8],[10,16]]`, mất hẳn đoạn `1..4`.

## Độ phức tạp {#complexity}

**Time.** Sort O(n log n); vòng quét O(n), mỗi interval O(1). Tổng **O(n log n)**.

**Space.** `merged` tối đa `n` interval: O(n) cho output; sort object array của Java (TimSort) dùng thêm tới O(n).

| Cách giải                         | Time        | Extra space |
| --------------------------------- | ----------- | ----------- |
| Lặp gộp từng cặp tới khi hết      | O(n³)       | O(1)        |
| Graph overlap + đếm component     | O(n²)       | O(n²)       |
| Sort theo `start` rồi quét        | O(n log n)  | O(n)        |

## Các dạng {#variants}

Ba dạng dưới đây khác nhau ở **khoá sort** và **thứ được giữ** khi quét.

### Sort theo start rồi gộp {#merge}

**Dấu hiệu.** Gộp các interval overlap, chèn một interval vào danh sách đã sorted, kiểm tra có hai interval nào overlap không.

**Khác template.** Input đã sorted và rời nhau (Insert Interval) thì không sort lại, chia ba đoạn trong O(n):

```java
// Insert Interval: before, absorb, after
int i = 0, s = add[0], e = add[1];
while (i < n && intervals[i][1] < s) res.add(intervals[i++]);      // ends before: keep as is
while (i < n && intervals[i][0] <= e) {                            // overlaps: absorb into [s, e]
    s = Math.min(s, intervals[i][0]);
    e = Math.max(e, intervals[i][1]);
    i++;
}
res.add(new int[]{s, e});
while (i < n) res.add(intervals[i++]);                             // starts after: keep as is

// Meeting Rooms: after sorting by start, any overlap shows between neighbours
for (int i = 1; i < a.length; i++) if (a[i][0] < a[i - 1][1]) return false;
```

**Ví dụ.** Insert Interval: chèn `[4, 8]` vào `[[1,2],[3,5],[6,7],[8,10],[12,16]]` cho `[[1,2],[3,10],[12,16]]`; chèn `[5, 7]` vào list rỗng cho `[[5,7]]`. Meeting Rooms: `[[0,30],[5,10],[15,20]]` không dự hết được; `[[1,5],[5,10]]` dự được (chạm nhau không tính).

### Sort theo end: giữ nhiều interval rời nhau nhất {#earliest-end}

**Dấu hiệu.** Bỏ ít interval nhất để hết overlap; bắn ít mũi tên nhất để nổ hết bóng; chuỗi dài nhất các cặp `[a, b]` nối nhau với `b < c`.

**Khác template.** Sort theo **end**, giữ interval kết thúc sớm nhất còn tương thích với cái vừa giữ:

```java
// Non-overlapping Intervals: count what must be removed (touching is fine)
Arrays.sort(a, (x, y) -> Integer.compare(x[1], y[1]));
long lastEnd = Long.MIN_VALUE;
for (int[] x : a) {
    if (x[0] >= lastEnd) lastEnd = x[1];            // compatible: keep it
    else removed++;                                 // overlaps the kept one: drop it
}

// Minimum Number of Arrows: a shared end point counts, so the test is start > arrow
if (b[0] > arrow) { count++; arrow = b[1]; }
```

**Exchange argument.** Gọi `x` là interval kết thúc sớm nhất, `O` một tập tối ưu các interval rời nhau, `y` interval kết thúc sớm nhất trong `O`. Thay `y` bằng `x`: `x` kết thúc không muộn hơn `y`, nên vẫn rời mọi interval khác của `O` (chúng bắt đầu sau khi `y` kết thúc). Số interval giữ nguyên: có một tập tối ưu chứa `x`. Bỏ `x` và mọi interval overlap với nó, phần còn lại là bài cùng dạng (CLRS mục 16.1).

**Greedy sai khi đổi khoá.**

- Bắt đầu sớm nhất: `[[1,10],[2,3],[4,5]]` giữ `[1,10]`, phải bỏ 2; tối ưu bỏ 1 (giữ `[2,3]`, `[4,5]`).
- Ngắn nhất trước: `[[1,5],[4,7],[6,10]]` giữ `[4,7]` (ngắn nhất), phải bỏ 2; tối ưu bỏ 1 (giữ `[1,5]`, `[6,10]`).

**Ví dụ.** Non-overlapping Intervals `[[1,2],[2,3],[3,4],[1,3]]`: bỏ 1; `[[1,2],[1,2],[1,2]]`: bỏ 2. Minimum Number of Arrows `[[10,16],[2,8],[1,6],[7,12]]`: 2 mũi tên (tại 6 và 12); `[[1,2],[2,3],[3,4],[4,5]]`: 2, vì mũi tên tại 2 làm nổ cả `[1,2]` và `[2,3]`. Maximum Length of Pair Chain `[[1,2],[7,8],[4,5]]`: 3 (`[1,2] → [4,5] → [7,8]`).

### Đếm interval mở cùng lúc: heap và sweep line {#sweep}

**Dấu hiệu.** Cần ít nhất bao nhiêu phòng, bao nhiêu xe, sức chứa có bị vượt không; tại một điểm có tối đa bao nhiêu interval phủ lên; với mỗi truy vấn, interval nhỏ nhất chứa nó.

**Khác template.** Số phòng cần đúng bằng **depth**: số interval phủ lên một điểm nhiều nhất (ít hơn thì hai cuộc họp phủ cùng một điểm phải chung phòng). Hai cách tính:

```java
// Min-heap of end times (Meeting Rooms II): reuse the room that frees up first
Arrays.sort(a, (x, y) -> Integer.compare(x[0], y[0]));
PriorityQueue<Integer> ends = new PriorityQueue<>();
for (int[] m : a) {
    if (!ends.isEmpty() && ends.peek() <= m[0]) ends.poll();   // that room is free again
    ends.offer(m[1]);
}
return ends.size();

// Sweep line / difference array (Car Pooling): +k at pick-up, -k at drop-off
for (int[] t : trips) { diff[t[1]] += t[0]; diff[t[2]] -= t[0]; }
for (int x = 0; x <= 1000; x++) { load += diff[x]; if (load > capacity) return false; }
```

Sweep line bằng danh sách sự kiện phải xử lý **kết thúc trước bắt đầu** khi cùng thời điểm: `[[1,5],[5,10]]` cần 1 phòng, xử lý bắt đầu trước thì đếm thành 2.

**Ví dụ.** Meeting Rooms II `[[0,30],[5,10],[15,20]]`: 2 phòng; `[[1,5],[2,6],[5,8],[7,9]]`: 2 phòng. Car Pooling `[[2,1,5],[3,3,7]]`: sức chứa 4 thì không chở được (từ điểm 3 tới 5 có 5 người), sức chứa 5 thì được. Minimum Interval to Include Each Query: sort truy vấn, đưa các interval có `start ≤ q` vào min-heap theo độ dài, bỏ những interval có `end < q`; `[[1,4],[2,4],[3,6],[4,4]]` với truy vấn `[2, 3, 4, 5]` cho `[3, 3, 1, 4]`.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                       | Kết luận                                  |
| ----------------------------------------------------------------------- | ----------------------------------------- |
| Gộp các khoảng chồng nhau, hợp của các khoảng                          | Sort theo `start`, so với `last`          |
| Chèn một khoảng vào danh sách đã sorted, rời nhau                      | Ba đoạn: trước, gộp, sau, O(n)            |
| Có hai khoảng nào chồng nhau không                                     | Sort theo `start`, so hai khoảng kề nhau  |
| Bỏ ít khoảng nhất, giữ nhiều khoảng rời nhau nhất, ít mũi tên nhất     | Sort theo `end`, greedy                   |
| Ít phòng nhất, sức chứa tại mọi thời điểm                              | Heap giờ kết thúc hoặc sweep line         |
| Interval nhỏ nhất chứa mỗi truy vấn                                     | Sort truy vấn offline + heap              |
| Tổng trên **mọi** đoạn con liên tiếp của array, không phải interval cho sẵn | Prefix sum (pattern riêng)            |

**Sort theo start, sort theo end hay heap?**

| Câu hỏi             | Sort theo `start`              | Sort theo `end`                         | Heap / sweep line                        |
| ------------------- | ------------------------------ | --------------------------------------- | ---------------------------------------- |
| Đề hỏi              | Hợp, chèn, có overlap không    | Nhiều khoảng rời nhau nhất              | Bao nhiêu khoảng mở cùng lúc             |
| Giữ khi quét        | `last` (interval đang mở rộng) | `lastEnd` của khoảng đã chọn            | Giờ kết thúc của mọi khoảng đang mở     |
| Vì sao cái kia sai  | Sort theo `end` thì `last` có thể bị gộp ngược về trước | Sort theo `start` giữ `[1,10]` và chặn hết | Chỉ nhìn `last` không đếm được độ chồng |

## Lỗi thường gặp {#pitfalls}

- **Không sort.** Triệu chứng: `[[6,8],[1,3],[2,4],[10,15],[7,9],[12,13],[15,16]]` cho `[[6,8],[10,16]]`. Nguyên nhân: phép thử `cur.start ≤ last.end` chỉ đúng khi `last.start ≤ cur.start`. Sửa: sort theo `start` trước (Merge Intervals).
- **Gán `last.end = cur.end`.** Triệu chứng: cùng input cho `[[1,4],[6,9],[10,13],[15,16]]`. Nguyên nhân: `[12,13]` nằm trong `[10,15]` làm interval co lại. Sửa: `Math.max(last[1], cur[1])` (Merge Intervals).
- **Comparator bằng phép trừ.** Triệu chứng: `[[-2147483646,-2147483645],[2147483646,2147483647]]` cho 1 mũi tên thay vì 2. Nguyên nhân: `a[1] - b[1]` tràn `int`, đảo dấu, sort sai. Sửa: `Integer.compare(a[1], b[1])` (Minimum Number of Arrows to Burst Balloons).
- **Sai quy ước chạm đầu mút.** Triệu chứng: Non-overlapping Intervals `[[1,2],[2,3]]` báo bỏ 1 thay vì 0, hoặc Arrows `[[1,2],[2,3]]` báo 2 mũi tên thay vì 1. Nguyên nhân: dùng nhầm `<` và `<=`. Sửa: đọc ví dụ của đề; interval nửa mở thì giữ khi `start >= lastEnd`, mũi tên dùng chung đầu mút thì bắn mới khi `start > arrow`.
- **Sai khoá sort cho greedy.** Triệu chứng: `[[1,10],[2,3],[4,5]]` báo bỏ 2 thay vì 1. Nguyên nhân: sort theo `start` khi cần giữ nhiều interval nhất. Sửa: sort theo `end` (Non-overlapping Intervals).
- **Sự kiện cùng thời điểm.** Triệu chứng: `[[1,5],[5,10]]` báo 2 phòng. Nguyên nhân: sweep line xử lý bắt đầu trước kết thúc ở cùng thời điểm. Sửa: kết thúc trước, hoặc dùng heap với `peek() <= start` (Meeting Rooms II).
- **Quên trường hợp biên khi chèn.** Triệu chứng: Insert Interval mất `newInterval` khi list rỗng hay khi nó nằm sau mọi interval. Sửa: luôn `res.add(new int[]{s, e})` sau vòng gộp (Insert Interval).

## Tự kiểm tra {#self-check}

```quiz
q: "Cho lịch các cuộc họp `[start, end]`, tìm số phòng ít nhất." Chọn gì?
- Sort theo `start` rồi gộp
- Sort theo `end`, đếm số cuộc giữ được
- Sort theo `start`, min-heap giờ kết thúc *
- Binary Search trên số phòng
why: Số phòng là số cuộc họp mở cùng lúc nhiều nhất; heap giữ giờ kết thúc của các phòng đang dùng và dùng lại phòng trống sớm nhất.
q: Sau khi sort theo `start`, `cur.start > last.end`. Vì sao `last` không bao giờ phải xét lại?
- Vì `last` là interval dài nhất
- Vì mọi interval phía sau bắt đầu từ `cur.start` trở đi, tức sau `last.end` *
- Vì `merged` đã đủ phần tử
- Vì `cur` chứa `last`
why: Sort theo `start` bảo đảm không interval nào phía sau bắt đầu trước `cur.start`; không cái nào chạm được `last` nữa (invariant I3).
q: Vì sao gộp phải dùng `max(last.end, cur.end)`?
- Để sort ổn định
- Vì `cur` có thể nằm trọn trong `last`, gán thẳng sẽ làm `last` co lại *
- Vì `cur.end` luôn nhỏ hơn
- Để tránh overflow
why: `[10,15]` rồi `[12,13]`: gán `end = 13` làm mất đoạn `13..15`.
q: Muốn giữ nhiều interval rời nhau nhất. Vì sao chọn interval **kết thúc** sớm nhất là an toàn?
- Vì nó ngắn nhất
- Vì thay interval đầu của một lời giải tối ưu bằng nó vẫn rời phần còn lại, số interval không đổi *
- Vì nó bắt đầu sớm nhất
- Vì sau khi sort nó luôn đứng đầu
why: Exchange argument: kết thúc sớm nhất thì chừa nhiều chỗ nhất; "ngắn nhất" và "bắt đầu sớm nhất" đều có phản ví dụ.
q: Time của Merge Intervals trên `n` interval?
- O(n)
- O(n log n) *
- O(n²)
- O(n³)
why: Sort O(n log n), rồi một vòng quét O(n) với mỗi interval so một lần với `last`.
q: Minimum Number of Arrows: hai quả bóng `[1,2]` và `[2,3]`. Cần mấy mũi tên?
- 1, vì một mũi tên tại `x = 2` chạm cả hai *
- 2, vì chúng chỉ chạm nhau
- 0
- Tuỳ thứ tự sort
why: Ở bài này đầu mút chung vẫn là điểm chung; điều kiện bắn mũi tên mới là `start > arrow`, không phải `>=`.
```

# Thực hành {#practice}

## Bài mẫu: Merge Intervals {#worked-example}

**Đề.** Cho array `intervals` (`1 ≤ n ≤ 10⁴`), `intervals[i] = [startᵢ, endᵢ]`. Gộp mọi interval overlap nhau và trả về các interval rời nhau phủ đúng phần input phủ.

**Phân tích.** Hỏi **hợp** của các interval, chạm đầu mút cũng gộp (`[1,4]`, `[4,5]` thành `[1,5]`): dạng **sort theo start rồi gộp**, đúng template, điều kiện overlap `cur.start ≤ last.end`.

**Dry run** với `[[6,8],[1,3],[2,4],[10,15],[7,9],[12,13],[15,16]]`, sau khi sort:

```text
cur       so với last.end                   merged
[1,3]     merged rỗng: thêm                 [1,3]
[2,4]     2 <= 3: end = max(3, 4) = 4       [1,4]
[6,8]     6 > 4: thêm                       [1,4] [6,8]
[7,9]     7 <= 8: end = max(8, 9) = 9       [1,4] [6,9]
[10,15]   10 > 9: thêm                      [1,4] [6,9] [10,15]
[12,13]   12 <= 15: end = max(15, 13) = 15  [1,4] [6,9] [10,15]
[15,16]   15 <= 15: end = max(15, 16) = 16  [1,4] [6,9] [10,16]
```

Dòng `[12,13]` là chỗ `max` cứu kết quả; dòng `[15,16]` là chỗ `<=` (chạm đầu mút) quyết định gộp.

**Code.**

```java
class Solution {
    public int[][] merge(int[][] intervals) {
        Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
        List<int[]> merged = new ArrayList<>();
        for (int[] cur : intervals) {
            int[] last = merged.isEmpty() ? null : merged.get(merged.size() - 1);
            if (last == null || cur[0] > last[1]) merged.add(new int[]{cur[0], cur[1]});
            else last[1] = Math.max(last[1], cur[1]);
        }
        return merged.toArray(new int[0][]);
    }
}
```

**Độ phức tạp.** O(n log n) time; O(n) extra space cho kết quả và sort.

**Edge case.**

- Một interval: trả về chính nó.
- Một interval chứa mọi interval khác (`[[1,10],[2,3],[4,5]]`): tất cả gộp vào `[1,10]` nhờ `max`.
- Interval một điểm `[4,4]` chạm `[1,4]`: gộp, vì `4 <= 4`.
- Thêm **bản sao** `new int[]{cur[0], cur[1]}` thay vì chính `cur`: sửa `last[1]` không làm hỏng array input.

## Luyện template {#template-drill}

```parsons
title: Merge intervals
---
int[][] merge(int[][] intervals) {
    Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));   // @key
    List<int[]> merged = new ArrayList<>();
    for (int[] cur : intervals) {
        int[] last = merged.isEmpty() ? null : merged.get(merged.size() - 1);
        if (last == null || cur[0] > last[1]) {                        // @key
            merged.add(new int[]{cur[0], cur[1]});
        } else {
            last[1] = Math.max(last[1], cur[1]);                       // @key
        }
    }
    return merged.toArray(new int[0][]);
}
```

## Tài liệu tham khảo {#references}

- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 16 "Greedy Algorithms", mục 16.1 "An activity-selection problem": chọn interval kết thúc sớm nhất và exchange argument; bài tập 16.1-4 về xếp các hoạt động vào ít giảng đường nhất (interval-graph coloring).
- Kleinberg, Tardos, _Algorithm Design_, mục 4.1 "Interval Scheduling: The Greedy Algorithm Stays Ahead": interval scheduling và interval partitioning, số phòng bằng depth.
- [Tech Interview Handbook: Interval](https://www.techinterviewhandbook.org/algorithms/interval/)
