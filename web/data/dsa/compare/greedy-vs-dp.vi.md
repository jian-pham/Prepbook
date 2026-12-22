---
items: p3-greedy, p4-neet-dp
---
# Greedy vs DP

Cả hai giải bài tối ưu (min / max) bằng cách đưa về một bài nhỏ hơn. Greedy chọn **một** lựa chọn tốt nhất ngay lúc đó rồi không bao giờ xét lại; DP thử **mọi** lựa chọn và nhớ kết quả của từng bài con. Greedy ngắn và nhanh, nhưng chỉ đúng khi chứng minh được. Chưa chứng minh được thì tìm phản ví dụ nhỏ trước khi viết code: tìm ra một cái là phải chuyển sang DP.

## Tóm tắt

| Tiêu chí | Greedy | DP |
| --- | --- | --- |
| Dùng khi | Có một lựa chọn "an toàn" chứng minh được: luôn tồn tại một lời giải tối ưu chứa nó | Lựa chọn tốt nhất phụ thuộc vào kết quả các bài con, và các bài con lặp lại |
| Invariant / tính chất then chốt | Greedy-choice property + optimal substructure; chứng minh bằng exchange argument | Optimal substructure + overlapping subproblems; định nghĩa state, công thức truy hồi, thứ tự tính, base case |
| Time | Thường O(n log n) (sort) hoặc O(n) | Số state × số lựa chọn mỗi state: House Robber O(n), Coin Change O(amount × số mệnh giá) |
| Space | O(1) ngoài phần sort | O(số state); thường giảm còn vài biến hoặc một hàng của bảng |

## Dấu hiệu phân biệt

| Dấu hiệu trong đề | Chọn | Vì sao |
| --- | --- | --- |
| Chọn nhiều interval không giao nhau nhất | Greedy: sort theo điểm kết thúc | Exchange argument: interval kết thúc sớm nhất luôn thay được vào một lời giải tối ưu |
| Interval có weight, tối đa tổng weight | DP | Interval kết thúc sớm có thể có weight nhỏ: không còn lựa chọn an toàn |
| Fractional knapsack (được lấy một phần vật) | Greedy theo giá trị / khối lượng | Lấp túi bằng vật có tỉ lệ cao nhất luôn tối ưu |
| 0/1 knapsack (lấy cả vật hoặc bỏ) | DP | Chỗ trống còn thừa làm greedy theo tỉ lệ sai |
| Đổi tiền ít đồng nhất với mệnh giá bất kỳ | DP | Mệnh giá `[1, 3, 4]`, số tiền 6: greedy ra 3 đồng, tối ưu là 2 |
| "Đếm số cách" | DP | Greedy chỉ cho một lời giải, không đếm được |
| "Có tới được index cuối không" (Jump Game) | Greedy: giữ index xa nhất tới được | DP cũng đúng nhưng O(n²) |
| Chọn các phần tử không kề nhau, tối đa tổng (House Robber) | DP | Mọi greedy dễ nghĩ ra đều có phản ví dụ (bài dưới) |

## Một bài, hai cách

### Bài: House Robber

Đề (tóm tắt): array `nums` gồm các số không âm, là tiền ở từng nhà theo hàng; không được lấy hai nhà kề nhau; tìm tổng lớn nhất lấy được.

**Cách đúng: DP.** State: `best[i]` là tổng lớn nhất lấy được từ các nhà `0..i`. Công thức truy hồi: ở nhà `i` hoặc bỏ nó (giữ `best[i-1]`), hoặc lấy nó, khi đó nhà `i - 1` phải bị bỏ (`best[i-2] + nums[i]`):

`best[i] = max(best[i-1], best[i-2] + nums[i])`, base case `best[-1] = best[-2] = 0`, tính theo `i` tăng dần. Chỉ cần hai giá trị trước, nên giữ hai biến:

```java
// best[i] = max(best[i-1], best[i-2] + nums[i]), kept in two variables
static int rob(int[] nums) {
    int prev2 = 0, prev1 = 0;                  // best[i-2], best[i-1]
    for (int x : nums) {
        int cur = Math.max(prev1, prev2 + x);  // skip house i, or rob it on top of best[i-2]
        prev2 = prev1;
        prev1 = cur;
    }
    return prev1;
}
```

Dry run với `nums = [2, 3, 2]`:

```text
i   nums[i]   best[i-2]   best[i-1]   best[i] = max(best[i-1], best[i-2] + nums[i])
0   2         0           0           max(0, 0 + 2) = 2
1   3         0           2           max(2, 0 + 3) = 3
2   2         2           3           max(3, 2 + 2) = 4
```

Time O(n), space O(1).

**Cách sai: hai kiểu greedy dễ nghĩ ra.**

1. "Lấy nhà nhiều tiền nhất còn được phép": với `[2, 3, 2]` nó lấy 3, hai nhà bên cạnh bị chặn, được 3; tối ưu là 2 + 2 = 4.
2. "So tổng các nhà ở index chẵn với tổng các nhà ở index lẻ": với `[2, 1, 1, 2]` cả hai tổng đều là 3; tối ưu là 2 + 2 = 4 (index 0 và 3, cách nhau hai nhà).

Lý do gốc: lấy nhà `i` hay không ảnh hưởng tới lựa chọn ở nhà `i + 1`, và lựa chọn "tốt nhất lúc này" không phải lúc nào cũng nằm trong một lời giải tối ưu. Không có exchange argument nào cứu được, nên phải giữ kết quả của cả hai nhánh (lấy, bỏ) cho từng nhà: đó là DP.

**Một phản ví dụ kinh điển nữa: Coin Change.** Mệnh giá `[1, 3, 4]`, số tiền 6: greedy lấy đồng lớn nhất trước được 4 + 1 + 1 (3 đồng), DP tìm ra 3 + 3 (2 đồng). Mệnh giá `[2, 5]`, số tiền 6: greedy lấy 5, còn 1 không đổi được nên báo -1, trong khi 2 + 2 + 2 là đáp án. Với mệnh giá `[1, 5, 10, 25]` greedy lại đúng (CLRS, Problem 16-1): đúng hay sai phụ thuộc vào bộ mệnh giá, nên phải chứng minh, không đoán.

**Ngược lại, khi Greedy thắng: Jump Game.** Mỗi `nums[i]` là bước nhảy dài nhất từ index `i`; hỏi có tới được index cuối không.

```java
// Jump Game: can the last index be reached?
static boolean canJump(int[] nums) {
    int reach = 0;                             // farthest index reachable so far
    for (int i = 0; i < nums.length; i++) {
        if (i > reach) return false;           // i itself cannot be reached
        reach = Math.max(reach, i + nums[i]);
    }
    return true;
}
```

Invariant: các index tới được luôn là một đoạn liên tục `[0, reach]`, vì tới được `i` thì tới được mọi index từ `i` tới `i + nums[i]`. DP "`ok[i]` đúng khi có `j < i` với `ok[j]` đúng và `j + nums[j] ≥ i`" cũng đúng nhưng O(n²): với n = 10 000 (toàn số 1, riêng `nums[n-2] = 0`), DP chạy 49 995 000 lần kiểm tra, greedy chạy 10 000 vòng.

## Bài để luyện phân biệt

- **Jump Game** (Greedy · Medium): tập index tới được luôn là một đoạn `[0, reach]` → greedy O(n).
- **Jump Game II** (Greedy · Medium): ít lần nhảy nhất; greedy theo từng "lớp" index tới được (giống BFS) đúng và O(n); DP O(n²) cũng đúng nhưng chậm.
- **House Robber** (1D DP · Medium): bài ở trên.
- **Word Break** (1D DP · Medium): greedy "cắt từ dài nhất có trong danh sách" sai: `s = "abcd"`, `wordDict = ["ab", "abc", "cd"]`, greedy cắt `"abc"` rồi kẹt ở `"d"`, còn `"ab" + "cd"` là đáp án.

## Tự kiểm tra

```quiz
q: House Robber với `[2, 3, 2]`. Greedy "lấy nhà nhiều tiền nhất còn được phép" cho bao nhiêu, đáp án đúng là bao nhiêu?
- Greedy 3, đúng là 4 *
- Greedy 4, đúng là 4
- Greedy 2, đúng là 3
why: Greedy lấy 3 và chặn cả hai nhà bên cạnh. Lấy hai nhà ở hai đầu được 2 + 2 = 4.

q: Khi nào được dùng Greedy thay cho DP?
- Khi code ngắn hơn
- Khi chứng minh được greedy-choice property, thường bằng exchange argument *
- Khi chạy đúng trên các ví dụ của đề
why: Greedy không xét lại lựa chọn, nên chỉ đúng khi luôn có một lời giải tối ưu chứa lựa chọn đó. Chạy đúng trên ví dụ không chứng minh gì: Coin Change với `[1, 5, 10, 25]` đúng nhưng với `[1, 3, 4]` thì sai.

q: Đổi số tiền 6 bằng các mệnh giá `[1, 3, 4]` sao cho ít đồng nhất. Greedy (đồng lớn nhất trước) cho kết quả nào?
- 2 đồng (3 + 3)
- 3 đồng (4 + 1 + 1) *
- Không đổi được
why: Greedy lấy 4 trước, còn 2 chỉ đổi được bằng 1 + 1. DP xét cả lựa chọn lấy 3 trước và tìm ra 3 + 3.

q: Fractional knapsack và 0/1 knapsack giải thế nào?
- Cả hai đều greedy theo giá trị / khối lượng
- Fractional: greedy theo giá trị / khối lượng; 0/1: DP *
- Cả hai đều phải DP
why: Được cắt vật thì lấp túi bằng vật có tỉ lệ cao nhất luôn tối ưu. Không được cắt thì chỗ trống còn thừa làm greedy theo tỉ lệ sai (CLRS 16.2).

q: Jump Game: vì sao chỉ cần một biến `reach` mà không cần array DP?
- Vì các index tới được luôn là một đoạn liên tục `[0, reach]` *
- Vì `nums` đã sorted
- Vì từ mỗi index chỉ có một cách nhảy
why: Tới được `i` thì tới được mọi index từ `i` tới `i + nums[i]`, nên tập index tới được không có lỗ hổng; chỉ cần biết đầu mút phải của nó.
```

## Tài liệu tham khảo

- CLRS (3rd ed.), Chương 16 "Greedy Algorithms": 16.1 "An activity-selection problem" (interval, chứng minh bằng exchange argument), 16.2 "Elements of the greedy strategy" (greedy-choice property; 0-1 knapsack và fractional knapsack); Problem 16-1 "Coin changing".
- CLRS (3rd ed.), Chương 15 "Dynamic Programming": 15.3 "Elements of dynamic programming" (optimal substructure, overlapping subproblems).
- cp-algorithms: [Introduction to Dynamic Programming](https://cp-algorithms.com/dynamic_programming/intro-to-dp.html), [Knapsack Problem](https://cp-algorithms.com/dynamic_programming/knapsack.html).
- USACO Guide: [Greedy Algorithms with Sorting](https://usaco.guide/silver/greedy-sorting) (có trong tài liệu của mục Greedy).
