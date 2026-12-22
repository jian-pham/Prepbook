# Lý thuyết {#theory}

## Bài toán {#problem}

**Backtracking** là kỹ thuật **liệt kê** (hoặc tìm) mọi cấu hình thoả một tập ràng buộc, bằng cách dựng cấu hình **từng lựa chọn một** và bỏ ngay một hướng khi biết nó không thể dẫn tới đáp án.

**Định nghĩa.**

- Một cấu hình là một dãy lựa chọn `(x₁, x₂, ..., x_k)`. Dãy đang dựng dở gọi là **partial solution**, trong code là list dùng chung `path`.
- **State-space tree** (cây lựa chọn): root là `path` rỗng; mỗi node con là node cha cộng thêm một lựa chọn hợp lệ. Mỗi cấu hình đầy đủ là một node (thường là lá).
- Backtracking là **DFS trên cây này**, nhưng cây không được dựng sẵn: node con sinh ra lúc đi xuống và biến mất lúc quay lên. Đi xuống là **chọn** (thêm vào `path`), quay lên là **bỏ chọn** (xoá khỏi `path`).
- **Pruning**: bỏ qua cả một subtree khi chứng minh được nó không chứa đáp án (tổng đã vượt `target`, hai quân hậu ăn nhau).

**Ký hiệu dùng suốt bài.**

- `nums[0..n-1]`: các phần tử để chọn.
- `path`: partial solution hiện tại; `res`: list các kết quả (mỗi kết quả là một **copy** của `path`).
- `start`: index nhỏ nhất còn được chọn ở level hiện tại (dạng subset, combination).
- `used[i]`: `nums[i]` đã nằm trong `path` chưa (dạng permutation).

**Bài đại diện (Subsets).** Input: `nums` gồm `n` số **khác nhau**, `n ≤ 10`. Output: mọi subset của `nums` (subset: tập con bất kỳ, kể cả rỗng; thứ tự bên trong không quan trọng), mỗi subset đúng một lần.

Ví dụ: `nums = [1, 2, 3]` có `2³ = 8` subset: `[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]`.

Các bài backtracking khác nhau ở **lựa chọn ở mỗi level là gì** (lấy phần tử nào tiếp, điền gì vào vị trí kế, cắt mảnh tới đâu, đặt quân vào cột nào) và **ràng buộc nào cho phép prune**. Phần Các dạng trình bày từng cách.

## Ý tưởng {#idea}

**Brute force.** Với Subsets, một vòng `for` cho mỗi phần tử ("lấy hay không lấy"): `n` vòng lồng nhau. Nhưng `n` đổi theo input nên không viết được số vòng cố định. Cách vét cạn tổng quát hơn: sinh **mọi dãy** độ dài cố định rồi lọc dãy hợp lệ. Với permutation của 8 phần tử, đó là `8⁸ = 16 777 216` dãy để lấy ra `8! = 40 320` dãy hợp lệ; với 8 quân hậu đặt trên 64 ô là `C(64, 8) = 4 426 165 368` cách đặt.

**Phần bị thừa.** Vét cạn sinh trọn một dãy rồi mới kiểm tra. Một dãy bắt đầu bằng `[1, 1, ...]` không thể là permutation, hai quân hậu cùng cột ở hai hàng đầu thì mọi cách đặt sáu hàng còn lại đều hỏng; vét cạn vẫn sinh hết các phần đuôi đó.

**Quan sát then chốt.**

1. **Mỗi level của recursion đóng vai một vòng `for`.** Độ sâu recursion bằng số vòng cần lồng, nên `n` vòng lồng nhau viết được bằng một hàm.
2. **Kiểm tra trên partial solution.** Ràng buộc nào đã sai với `path` thì sai với mọi cách kéo dài `path`: bỏ cả subtree ngay, trước khi sinh nó.
3. **Một `path` dùng chung.** Chọn và bỏ chọn là O(1), thay vì copy cả dãy ở mỗi node; chỉ copy khi ghi kết quả.

Với Subsets, quy tắc lựa chọn: từ một node, chỉ chọn thêm phần tử đứng **sau** phần tử vừa chọn (biến `start`). Cây lựa chọn của `[1, 2, 3]`, mỗi node là một subset:

```text
[]
├─ chọn 1 → [1]
│  ├─ chọn 2 → [1, 2]
│  │  └─ chọn 3 → [1, 2, 3]
│  └─ chọn 3 → [1, 3]
├─ chọn 2 → [2]
│  └─ chọn 3 → [2, 3]
└─ chọn 3 → [3]
```

```viz
scene: recursion-subsets
input: 1, 2, 3
predict: true
```

## Thuật toán {#algorithm}

Khuôn chung của mọi bài backtracking:

1. Nếu `path` là một cấu hình cần ghi: ghi **copy** của `path` (Subsets ghi ở mọi node; bài khác ghi ở lá).
2. Nếu `path` đã đầy đủ: quay về.
3. Với mỗi lựa chọn `c` hợp lệ ở level này:
   1. Nếu ràng buộc cho thấy subtree của `c` không có đáp án: bỏ qua (prune).
   2. **Chọn**: áp `c` vào state (`path.add`, `used[i] = true`, đánh dấu cell).
   3. **Đi tiếp**: gọi recursive cho level sau.
   4. **Bỏ chọn**: hoàn tác đúng thay đổi ở bước 2.

```java
List<List<Integer>> subsets(int[] nums) {
    List<List<Integer>> res = new ArrayList<>();
    dfs(nums, 0, new ArrayList<>(), res);
    return res;
}

void dfs(int[] nums, int start, List<Integer> path, List<List<Integer>> res) {
    res.add(new ArrayList<>(path));              // every node is a subset: record a COPY
    for (int i = start; i < nums.length; i++) {
        path.add(nums[i]);                       // choose
        dfs(nums, i + 1, path, res);             // explore: only indices after i
        path.remove(path.size() - 1);            // unchoose: remove the LAST element, by index
    }
}
```

Xoá bằng `path.remove(path.size() - 1)`: với `List<Integer>`, `path.remove(nums[i])` gọi bản `remove(int index)`, xoá theo **index** chứ không theo giá trị.

## Tính đúng đắn {#correctness}

Hai mệnh đề: `path` luôn được trả lại nguyên vẹn, và mỗi subset được ghi đúng một lần.

**Invariant 1 (hoàn tác).** Khi `dfs(start, path)` trả về, `path` y như lúc nó được gọi. Chứng minh bằng quy nạp theo `n - start`:

- *Base case* `start = n`: vòng `for` không chạy, `path` không đổi.
- *Bước quy nạp*: mỗi vòng lặp thêm `nums[i]` vào cuối, gọi `dfs(i + 1)` (theo giả thiết quy nạp, `n - (i + 1) < n - start`, lời gọi này trả `path` nguyên vẹn), rồi xoá phần tử cuối, chính là `nums[i]`. Vậy sau mỗi vòng `path` quay về như trước vòng đó; sau cả vòng `for` cũng vậy.

Nhờ invariant này, mỗi nhánh bắt đầu từ đúng state của node cha. Quên bỏ chọn thì nhánh sau thừa hưởng rác của nhánh trước.

**Invariant 2 (tương ứng một-một).** Ở một node, `path = [nums[i₁], ..., nums[i_k]]` với `i₁ < i₂ < ... < i_k` và `start = i_k + 1` (`start = 0` ở root). Đúng ở root; khi chọn `i ≥ start` thì index mới lớn hơn mọi index cũ, nên dãy index vẫn tăng hẳn.

**Không bỏ sót.** Một subset bất kỳ, viết theo index tăng dần `i₁ < ... < i_k`, được sinh bởi đúng một đường từ root: chọn `i₁` ở level 1 (hợp lệ vì `i₁ ≥ 0`), `i₂` ở level 2 (hợp lệ vì `i₂ > i₁`), ... Mỗi node ghi `path` của nó, nên subset đó được ghi.

**Không ghi trùng.** Hai node khác nhau có hai dãy index tăng dần khác nhau. Vì các `nums` khác nhau, hai dãy index khác nhau là hai subset khác nhau. `[2, 1]` không bao giờ xuất hiện vì dãy index của nó không tăng.

**Dừng.** Trên mỗi đường từ root, `start` tăng hẳn và không vượt `n`: độ sâu tối đa `n`, cây hữu hạn.

**Pruning đúng khi nào.** Bỏ một subtree chỉ đúng nếu **chứng minh** được subtree đó không chứa đáp án. Ví dụ Combination Sum với candidate đã sort tăng: `c[i] > remain` thì mọi `c[j]`, `j ≥ i`, cũng `> remain`, nên `break` cả vòng là an toàn.

## Độ phức tạp {#complexity}

**Time = số node của cây × việc ở mỗi node.** Backtracking không nhanh hơn kích thước output: nó chỉ tránh sinh những node chắc chắn vô ích.

- **Subsets.** Mỗi node là một subset: `2ⁿ` node (đo thật: 1 024 node với `n = 10`, 1 048 576 với `n = 20`). Mỗi node copy `path` mất O(n): **O(n · 2ⁿ)** time.
- **Permutations.** Level `k` có `n!/(n-k)!` node; tổng nhỏ hơn `e · n!`. Đo thật: `n = 3` có 16 node, `n = 8` có 109 601 node (40 320 lá), `n = 10` có 9 864 101 node (3 628 800 lá). Copy ở lá: **O(n · n!)**.
- **Tổng quát.** Cây có branching factor (số lựa chọn mỗi level) tối đa `b` và độ sâu `d` có tối đa `b^d` lá. Pruning làm branching thực tế nhỏ hơn nhiều: 8 quân hậu, mỗi hàng một quân, có `8⁸ = 16 777 216` cách đặt, nhưng backtracking kiểm tra cột và đường chéo chỉ đi 2 057 node để tìm đủ 92 lời giải.

**Space.** Call stack sâu tối đa `d` (`n` với Subsets) và `path` dài tối đa `d`: **O(n)** extra space, không tính output. Output tự nó là O(n · 2ⁿ) hay O(n · n!).

| Bài (n phần tử)     | Brute force sinh rồi lọc   | Backtracking     |
| ------------------- | -------------------------- | ---------------- |
| Subsets             | `2ⁿ` mask × O(n)           | `2ⁿ` node × O(n) |
| Permutations, n = 8 | `8⁸` = 16 777 216 dãy      | 109 601 node     |
| 8 quân hậu          | `8⁸` = 16 777 216 cách đặt | 2 057 node       |

Vì output đã exponential, đề backtracking luôn cho `n` nhỏ: khoảng `n ≤ 20` cho `2ⁿ`, `n ≤ 10` cho `n!`.

## Các dạng {#variants}

Năm dạng dưới đây khác nhau ở **lựa chọn của một level** và **lúc ghi kết quả**. Phần chọn, đi tiếp, bỏ chọn giữ nguyên.

### Subset và combination: chọn từ `start` {#subsets}

**Dấu hiệu.** Chọn một **nhóm** phần tử, thứ tự trong nhóm không quan trọng: mọi subset, mọi nhóm `k` phần tử, mọi nhóm có tổng bằng `target`.

**Khác template.** Lúc ghi và chỉ số gọi tiếp:

```java
// Combinations (k numbers from 1..n): record only at size k; leave room for the rest
if (path.size() == k) { res.add(new ArrayList<>(path)); return; }
for (int i = start; i <= n - (k - path.size()) + 1; i++) { ... dfs(i + 1) ... }

// Combination Sum (reuse allowed): record at remain == 0; recurse with i, not i + 1
if (remain == 0) { res.add(new ArrayList<>(path)); return; }
for (int i = start; i < c.length; i++) {
    if (c[i] > remain) break;                    // c sorted: every later candidate is too big
    path.add(c[i]);
    dfs(c, i, remain - c[i], path, res);         // i: the same number may be taken again
    path.remove(path.size() - 1);
}
```

**Ví dụ.** Combinations `n = 4`, `k = 2`: `[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]`. Với `n = 20`, `k = 10` (184 756 kết quả), cận `n - (k - path.size()) + 1` giảm số node từ 616 666 xuống 352 716. Combination Sum `[2, 3, 6, 7]`, `target = 7`: `[[2, 2, 3], [7]]`; gọi tiếp với `i + 1` thì mất `[2, 2, 3]`, gọi lại từ `0` thì sinh thêm `[2, 3, 2]` và `[3, 2, 2]`.

```text
[] còn 7
├─ 2 → [2] còn 5
│  ├─ 2 → [2, 2] còn 3
│  │  ├─ 2 → [2, 2, 2] còn 1
│  │  │  └─ 2 > 1: break
│  │  ├─ 3 → [2, 2, 3] còn 0: ghi
│  │  └─ 6 > 3: break
│  ├─ 3 → [2, 3] còn 2
│  │  └─ 3 > 2: break
│  └─ 6 > 5: break
├─ 3 → [3] còn 4
│  ├─ 3 → [3, 3] còn 1
│  │  └─ 3 > 1: break
│  └─ 6 > 4: break
├─ 6 → [6] còn 1
│  └─ 6 > 1: break
└─ 7 → [7] còn 0: ghi
```

### Điền từng vị trí: permutation, tích Descartes {#sequence}

**Dấu hiệu.** Output là một **dãy** độ dài cố định, thứ tự có nghĩa: mọi permutation, mọi string tạo từ các phím điện thoại, mọi chuỗi ngoặc hợp lệ độ dài `2n`.

**Khác template.** Level `k` quyết định phần tử ở vị trí `k`; không có `start`, vì phần tử nhỏ index vẫn được đứng sau. Ghi khi dãy đủ dài:

```java
// Permutations: any unused element may fill the next position
if (path.size() == nums.length) { res.add(new ArrayList<>(path)); return; }
for (int i = 0; i < nums.length; i++) {
    if (used[i]) continue;
    used[i] = true; path.add(nums[i]);           // choose: two pieces of state
    dfs(nums, used, path, res);
    path.remove(path.size() - 1); used[i] = false;   // unchoose both
}

// Generate Parentheses: the constraint decides which characters are allowed
if (open < n)     { sb.append('('); dfs(n, open + 1, close, sb, res); sb.deleteCharAt(sb.length() - 1); }
if (close < open) { sb.append(')'); dfs(n, open, close + 1, sb, res); sb.deleteCharAt(sb.length() - 1); }
```

**Ví dụ.** `[1, 2, 3]` có 6 permutation, cây 16 node. Letter Combinations `"23"`: `ad, ae, af, bd, be, bf, cd, ce, cf` (mỗi vị trí chọn một chữ của phím đó: tích Descartes). Generate Parentheses `n = 3`: `((())), (()()), (())(), ()(()), ()()()`; ràng buộc `close < open` loại mọi prefix có nhiều `)` hơn `(`, nên cây chỉ có 22 node thay vì `2⁶ = 64` dãy.

### Input có duplicate: sort rồi bỏ nhánh trùng {#duplicates}

**Dấu hiệu.** Như hai dạng trên nhưng input **có giá trị lặp** và đề đòi "không chứa kết quả trùng".

**Khác template.** Sort, rồi trong **cùng một level** chỉ thử mỗi giá trị một lần:

```java
// Subsets II, Combination Sum II: skip a value already tried at THIS level
if (i > start && nums[i] == nums[i - 1]) continue;

// Permutations II: an equal value may only be used after its left twin is in the path
if (i > 0 && nums[i] == nums[i - 1] && !used[i - 1]) continue;
```

**Ví dụ.** Subsets II `[1, 2, 2]`: `[], [1], [1, 2], [1, 2, 2], [2], [2, 2]` (template thường cho 8 kết quả, `[1, 2]` và `[2]` mỗi cái hai lần). Combination Sum II `[10, 1, 2, 7, 6, 1, 5]`, `target = 8`: `[[1, 1, 6], [1, 2, 5], [1, 7], [2, 6]]`. Permutations II `[1, 1, 2]`: `[1, 1, 2], [1, 2, 1], [2, 1, 1]`.

Vì sao `i > start` mà không phải `i > 0`: hai số `2` ở **hai level khác nhau** của cùng một đường (`[2, 2]`) là hợp lệ; chỉ hai số `2` làm **anh em** ở cùng level mới sinh hai subtree giống hệt nhau.

### Cắt string thành các mảnh {#partition}

**Dấu hiệu.** Chia một string thành các đoạn liền nhau, đoạn nào cũng thoả một điều kiện: mọi đoạn là palindrome, bốn đoạn là số 0–255, mọi đoạn là một từ trong danh sách.

**Khác template.** Lựa chọn ở mỗi level là **điểm kết thúc** của mảnh kế tiếp; ghi khi đã cắt tới cuối string:

```java
if (start == s.length()) { res.add(new ArrayList<>(path)); return; }
for (int end = start + 1; end <= s.length(); end++) {
    if (!valid(s, start, end)) continue;         // the piece s[start..end) must qualify
    path.add(s.substring(start, end));
    dfs(s, end, path, res);
    path.remove(path.size() - 1);
}
```

**Ví dụ.** Palindrome Partitioning `"aab"`: `[["a", "a", "b"], ["aa", "b"]]`. Restore IP Addresses `"25525511135"`: `"255.255.11.135"` và `"255.255.111.35"`; mảnh dài 1–3, không có số 0 đứng đầu, không quá 255, và prune khi số chữ số còn lại không chia đủ cho các phần còn lại (cây 19 node). Password Cracker chỉ cần **một** cách cắt nên dừng ở đáp án đầu tiên, và phải nhớ các vị trí đã thử mà thất bại: với các mật khẩu `a, aa, ..., a¹⁰` và login `a²⁵b`, không nhớ là 33 308 752 lời gọi, nhớ thì 206.

### Ràng buộc trên bàn cờ và grid {#board}

**Dấu hiệu.** Đặt quân lên bàn cờ không ăn nhau; tìm một đường trên grid mà mỗi cell dùng tối đa một lần; điền từ vào ô chữ.

**Khác template.** "Chọn" là **đánh dấu** cell, cột hay đường chéo; "bỏ chọn" là gỡ dấu. Kiểm tra ràng buộc trong O(1) nhờ các array đánh dấu:

```java
// N-Queens, one queen per row: columns and both diagonals in O(1)
for (int c = 0; c < n; c++) {
    if (col[c] || d1[row + c] || d2[row - c + n - 1]) continue;   // attacked: prune
    col[c] = d1[row + c] = d2[row - c + n - 1] = true;
    place(row + 1);
    col[c] = d1[row + c] = d2[row - c + n - 1] = false;
}

// Word Search: mark the cell, try 4 neighbours, restore the cell
char saved = b[r][c];
b[r][c] = '#';
boolean found = dfs(k + 1, r + 1, c) || dfs(k + 1, r - 1, c) || dfs(k + 1, r, c + 1) || dfs(k + 1, r, c - 1);
b[r][c] = saved;
```

**Ví dụ.** N-Queens `n = 4` có 2 lời giải, `n = 8` có 92. Word Search trên `["ABCE", "SFCS", "ADEE"]`: `"ABCCED"` và `"SEE"` có, `"ABCB"` không (không được dùng lại cell `B`). Crossword Puzzle: mỗi level chọn một từ cho một ô trống ngang hay dọc, kiểm tra các chữ giao nhau, ghi vào grid và xoá đi khi quay lui.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                       | Kết luận                                  |
| ----------------------------------------------------------------------- | ----------------------------------------- |
| "Liệt kê mọi..." subset, combination, nhóm có tổng `target`              | Subset / combination, dùng `start`        |
| Mọi permutation, mọi string sinh từ các lựa chọn cho từng vị trí        | Điền từng vị trí, dùng `used` hoặc luật   |
| Input có duplicate, "không có kết quả trùng"                            | Sort + bỏ anh em trùng giá trị            |
| Chia string thành các đoạn thoả điều kiện, liệt kê mọi cách chia        | Cắt string                                |
| Đặt quân không ăn nhau, đường trên grid không dùng lại cell             | Bàn cờ / grid, đánh dấu rồi gỡ            |
| `n` nhỏ (≤ 20 với `2ⁿ`, ≤ 10 với `n!`)                                   | Output exponential: backtracking hợp lý   |
| Chỉ hỏi **số cách** hay giá trị tốt nhất, `n` lớn                        | DP, không liệt kê (pattern riêng)         |

**Backtracking, DP hay DFS trên graph?**

| Câu hỏi                 | Backtracking                         | DP                                | DFS trên graph                      |
| ----------------------- | ------------------------------------ | --------------------------------- | ----------------------------------- |
| Đề hỏi                  | **Liệt kê** cấu hình                  | **Đếm** hay tối ưu                 | Đi tới được đâu, có path không       |
| State đánh dấu           | Theo **đường đi**: gỡ khi quay lui    | Bảng kết quả, không gỡ            | `visited` **toàn cục**, không gỡ     |
| Time                     | Số node của cây (exponential)         | Số state × việc mỗi state          | O(V + E)                             |
| Vì sao cái kia sai       | Đếm bằng liệt kê thì chậm khi `n` lớn | Không cho ra danh sách cấu hình    | Không gỡ `visited` thì mất những path đi lại cell theo thứ tự khác |

## Lỗi thường gặp {#pitfalls}

- **Ghi `path` thay vì copy.** Triệu chứng: `[1, 2, 3]` cho tám list rỗng `[[], [], ..., []]`. Nguyên nhân: `res.add(path)` ghi cùng một object, cuối cùng nó rỗng. Sửa: `res.add(new ArrayList<>(path))` (Subsets).
- **Quên bỏ chọn.** Triệu chứng: `[1, 2, 3]` cho `[1, 2, 3, 3]`, `[1, 2, 3, 3, 2]`... Nguyên nhân: nhánh sau bắt đầu từ state của nhánh trước. Sửa: mỗi thay đổi ở bước chọn có đúng một lệnh hoàn tác sau lời gọi recursive (Subsets, Permutations).
- **`path.remove(nums[i])`.** Triệu chứng: `IndexOutOfBoundsException` với `[1, 2, 3]`. Nguyên nhân: tham số `int` chọn bản `remove(int index)`. Sửa: `path.remove(path.size() - 1)` (mọi bài).
- **Bỏ trùng bằng `i > 0`.** Triệu chứng: Subsets II `[1, 2, 2]` chỉ còn `[], [1], [1, 2], [2]`, mất `[1, 2, 2]` và `[2, 2]`. Nguyên nhân: bỏ cả số `2` ở level sâu hơn. Sửa: `i > start` (Subsets II, Combination Sum II).
- **Sai chỉ số gọi tiếp.** Triệu chứng: Combination Sum mất `[2, 2, 3]` (gọi `i + 1`) hoặc có thêm `[2, 3, 2]`, `[3, 2, 2]` (gọi `0`). Sửa: được dùng lại thì gọi `i`, không thì `i + 1` (Combination Sum).
- **Không khôi phục cell.** Triệu chứng: grid `["BB", "AB", "AB"]`, từ `"BBAB"` báo không có, dù có đường `(0,1) → (0,0) → (1,0) → (1,1)`. Nguyên nhân: lần thử thất bại bắt đầu từ `(0, 0)` để lại `#` ở `(0, 0)` và `(0, 1)`. Sửa: `b[r][c] = saved` sau bốn lời gọi (Word Search).
- **Không nhớ vị trí thất bại.** Triệu chứng: TLE trên login kiểu `aaaa...ab`. Nguyên nhân: cùng một vị trí bị thử lại theo exponential cách cắt. Sửa: đánh dấu `failed[start]` (Password Cracker).
- **Index đường chéo âm.** Triệu chứng: `ArrayIndexOutOfBoundsException`. Nguyên nhân: `row - c` có thể âm. Sửa: cộng `n - 1` (N-Queens).

## Tự kiểm tra {#self-check}

```quiz
q: "Cho `n ≤ 10` số khác nhau, trả về mọi cách sắp xếp chúng thành một dãy." Dạng nào?
- Subset, dùng `start`
- Điền từng vị trí với `used[]` *
- DP đếm số cách
- Two Pointers
why: Thứ tự có nghĩa nên phần tử index nhỏ vẫn được đứng sau: không dùng `start`, mà thử mọi phần tử chưa dùng cho vị trí kế tiếp.
q: Vì sao template Subsets không sinh `[2, 1]` khi đã sinh `[1, 2]`?
- Vì `res` là một `Set`
- Vì index được chọn luôn tăng dần (`i ≥ start`), nên mỗi subset có đúng một đường từ root *
- Vì có `if` kiểm tra trùng trước khi ghi
- Vì `path` được sort trước khi ghi
why: Đây là invariant 2: dãy index trên `path` tăng hẳn, và mỗi subset có đúng một dãy index tăng hẳn.
q: Sau `path.add(x); dfs(...);`, vì sao phải `path.remove(path.size() - 1)`?
- Để giải phóng bộ nhớ
- Để `path` trở về đúng state của node cha trước khi thử lựa chọn kế *
- Vì Java không tự xoá phần tử
- Để ghi kết quả đúng thứ tự
why: Invariant hoàn tác: mỗi nhánh anh em phải bắt đầu từ cùng một state; thiếu bước này các nhánh sau dính phần tử của nhánh trước.
q: Time của Subsets trên `n` phần tử?
- O(n²)
- O(2ⁿ)
- O(n · 2ⁿ) *
- O(n!)
why: Cây có `2ⁿ` node (mỗi node một subset), mỗi node copy `path` dài tới `n`.
q: Subsets II với `[1, 2, 2]`: điều kiện bỏ qua nào đúng?
- `if (i > 0 && nums[i] == nums[i - 1]) continue;`
- `if (i > start && nums[i] == nums[i - 1]) continue;` *
- Không cần sort, chỉ cần `HashSet` cho `path`
- `if (path.contains(nums[i])) continue;`
why: Chỉ bỏ anh em cùng level có cùng giá trị; `i > 0` bỏ cả số `2` thứ hai ở level sâu hơn và mất `[1, 2, 2]`, `[2, 2]`.
q: Combination Sum (được dùng lại một số nhiều lần), `candidates` đã sort. Vì sao `break` khi `c[i] > remain` là pruning đúng?
- Vì sau đó `remain` sẽ âm
- Vì mọi `c[j]` với `j ≥ i` cũng lớn hơn `remain`, nên subtree của chúng không có đáp án *
- Vì đã tìm đủ đáp án
- Vì `break` nhanh hơn `continue`
why: Pruning chỉ đúng khi chứng minh được phần bị bỏ không chứa đáp án; ở đây nhờ array đã sort.
```

# Thực hành {#practice}

## Bài mẫu: Subsets {#worked-example}

**Đề.** Cho array `nums` gồm các số nguyên **khác nhau** (`1 ≤ n ≤ 10`). Trả về mọi subset, không có subset trùng, thứ tự tuỳ ý.

**Phân tích.** "Mọi subset" là **liệt kê**: output có `2ⁿ` phần tử, `n ≤ 10` nên tối đa 1 024 subset. Thứ tự trong subset không quan trọng: dạng **subset / combination** với `start`. Số đã khác nhau nên không cần bỏ trùng. Subset nào cũng là đáp án (không có ràng buộc), nên ghi ở **mọi node**, không ghi riêng ở lá.

**Dry run** với `nums = [1, 2, 3]`:

```text
bước  việc         path        ghi vào res
1     bắt đầu      []          []
2     chọn 1       [1]         [1]
3     chọn 2       [1, 2]      [1, 2]
4     chọn 3       [1, 2, 3]   [1, 2, 3]
5     bỏ chọn 3    [1, 2]
6     bỏ chọn 2    [1]
7     chọn 3       [1, 3]      [1, 3]
8     bỏ chọn 3    [1]
9     bỏ chọn 1    []
10    chọn 2       [2]         [2]
11    chọn 3       [2, 3]      [2, 3]
12    bỏ chọn 3    [2]
13    bỏ chọn 2    []
14    chọn 3       [3]         [3]
15    bỏ chọn 3    []
```

Bước 6 → 7: nhánh `[1, 2]` xong, `path` về đúng `[1]` nên lựa chọn kế (`3`) ra `[1, 3]`. Kết quả đủ 8 subset, mỗi cái một lần.

**Code.**

```java
class Solution {
    public List<List<Integer>> subsets(int[] nums) {
        List<List<Integer>> res = new ArrayList<>();
        dfs(nums, 0, new ArrayList<>(), res);
        return res;
    }

    private void dfs(int[] nums, int start, List<Integer> path, List<List<Integer>> res) {
        res.add(new ArrayList<>(path));
        for (int i = start; i < nums.length; i++) {
            path.add(nums[i]);
            dfs(nums, i + 1, path, res);
            path.remove(path.size() - 1);
        }
    }
}
```

**Độ phức tạp.** O(n · 2ⁿ) time (`2ⁿ` node, mỗi node copy O(n)); O(n) extra space cho call stack và `path`, không tính output.

**Edge case.**

- `n = 1`, `[0]`: `[[], [0]]`; subset rỗng luôn có, nhờ ghi ở root.
- Số âm (`[-1, 5]`): không ảnh hưởng, thuật toán chỉ dùng index.
- Nếu input có duplicate thì đây đã là bài khác (Subsets II): sort và bỏ anh em trùng.

## Luyện template {#template-drill}

```parsons
title: Subsets by backtracking
---
void dfs(int[] nums, int start, List<Integer> path, List<List<Integer>> res) {
    res.add(new ArrayList<>(path));                 // @key
    for (int i = start; i < nums.length; i++) {     // @key
        path.add(nums[i]);
        dfs(nums, i + 1, path, res);                // @key
        path.remove(path.size() - 1);               // @key
    }
}
```

## Tài liệu tham khảo {#references}

- Skiena, _The Algorithm Design Manual_ (2nd ed.), chương 7 "Combinatorial Search and Heuristic Methods", mục 7.1 "Backtracking" và 7.2 "Search Pruning": khuôn backtracking tổng quát, sinh subset và permutation, pruning.
- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 22 "Elementary Graph Algorithms", mục 22.3 "Depth-first search": backtracking là DFS trên cây lựa chọn sinh dần.
- [cp-algorithms: Generating all K-combinations](https://cp-algorithms.com/combinatorics/generating_combinations.html): sinh combination theo thứ tự từ điển, so sánh với cách recursive.
- [USACO Guide: Complete Search with Recursion](https://usaco.guide/bronze/complete-rec)
- [LeetCode tag: Backtracking](https://leetcode.com/problem-list/backtracking/)
