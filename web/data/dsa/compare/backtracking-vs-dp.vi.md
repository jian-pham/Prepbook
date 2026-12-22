---
items: p3-backtrack, p4-neet-dp
---
# Backtracking vs DP

Cả hai xuất phát từ cùng một cây quyết định: ở mỗi bước chọn một trong vài khả năng rồi đi tiếp bằng recursion. Backtracking đi hết cây (cắt bớt nhánh hỏng); DP nhận ra rằng nhiều nhánh dẫn về **cùng một bài con** và chỉ giải bài con đó một lần. Câu hỏi để chọn: đề cần **mọi lời giải**, hay chỉ cần **một con số** (có / không, min / max, đếm số cách)?

## Tóm tắt

| Tiêu chí | Backtracking | DP |
| --- | --- | --- |
| Dùng khi | Liệt kê mọi lời giải (mọi subset, permutation, combination, cách đặt N-Queens), hoặc ràng buộc phức tạp mà state không tóm tắt được | Hỏi một con số (có / không, min / max, đếm số cách) và các bài con lặp lại |
| Invariant / tính chất then chốt | Path hiện tại luôn là một lời giải dở dang hợp lệ; chọn, đi tiếp, rồi bỏ chọn (undo) trả path về như cũ | State tóm tắt đủ phần đã đi để quyết định phần còn lại; mỗi state chỉ giải một lần (memoization hoặc bảng) |
| Time | Thường theo cấp số mũ: Subsets O(n · 2ⁿ), Permutations O(n · n!) | Số state × chi phí một transition: Word Break O(n²) lần kiểm tra substring |
| Space | O(depth) cho path hiện tại, chưa kể output | O(số state) |

## Dấu hiệu phân biệt

| Dấu hiệu trong đề | Chọn | Vì sao |
| --- | --- | --- |
| "Return all", "liệt kê mọi …" | Backtracking | Output có thể lớn theo cấp số mũ; không thuật toán nào nhanh hơn kích thước output |
| "Có cách nào không", "ít nhất / nhiều nhất", "đếm số cách" | DP (hoặc backtracking + memoization) | Chỉ cần một con số, nên các nhánh về cùng một bài con gộp lại được |
| Phần đã chọn tóm tắt được bằng vài số (index hiện tại, tổng còn lại) | DP | Số state nhỏ: n, hoặc n × target |
| Phần đã chọn phải nhớ nguyên (những cột đã có queen, những chữ đã dùng) | Backtracking có pruning | State quá lớn để làm bảng; hầu như không nhánh nào gặp lại state cũ |
| n khoảng 15–20 và phải thử mọi khả năng | Backtracking (hoặc bitmask DP) | 2²⁰ ≈ 10⁶ vẫn chạy kịp |
| n tới 10³–10⁵ | DP (hoặc greedy) | Cấp số mũ theo n không chạy nổi |
| Đã có lời giải bằng recursion nhưng TLE, và tham số recursion lặp lại | Thêm memoization: backtracking thành DP top-down | Memoization không đổi kết quả, chỉ bỏ phần tính lại |

## Một bài, hai cách

### Bài: Word Break

Đề (tóm tắt): cho string `s` và danh sách từ `wordDict`; hỏi `s` có cắt được thành các từ trong danh sách không (mỗi từ dùng bao nhiêu lần cũng được).

**Cách chậm: backtracking.** Thử mọi từ khớp ở đầu phần còn lại, rồi đi tiếp với phần sau.

```java
// Tries every way to cut s[start..]: exponential in the worst case
static boolean canSplit(String s, int start, Set<String> dict) {
    if (start == s.length()) return true;
    for (int end = start + 1; end <= s.length(); end++)
        if (dict.contains(s.substring(start, end)) && canSplit(s, end, dict)) return true;
    return false;
}
```

Phản ví dụ: `s` gồm n chữ `a` rồi một chữ `b`, `wordDict = ["a", "aa", "aaa"]`. Không có cách cắt nào (không từ nào chứa `b`), nên backtracking thử **mọi** cách cắt phần `a…a` trước khi chịu thua, và số cách đó tăng theo cấp số mũ. Đếm thật:

```text
n (số chữ a)   backtracking (lần gọi)   DP (lần kiểm tra)   memoization (lần gọi)
10             600                      49                  28
20             266 079                  194                 58
30             117 897 840              439                 88
```

Lý do: `canSplit(s, 7, dict)` được gọi lại từ rất nhiều cách cắt khác nhau của 7 chữ đầu, và lần nào cũng tính lại từ đầu. Tham số chỉ là `start`, nên chỉ có n + 2 bài con khác nhau.

**Cách đúng: DP.** State `ok[i]`: prefix `s[0..i)` cắt được. Transition: `ok[i]` đúng khi có `j < i` với `ok[j]` đúng và `s[j..i)` là một từ trong danh sách. Base case `ok[0] = true` (prefix rỗng). Tính theo `i` tăng dần.

```java
static boolean wordBreak(String s, List<String> wordDict) {
    Set<String> dict = new HashSet<>(wordDict);
    int n = s.length();
    boolean[] ok = new boolean[n + 1];      // ok[i]: s[0..i) splits into words
    ok[0] = true;                            // the empty prefix
    for (int i = 1; i <= n; i++)
        for (int j = 0; j < i && !ok[i]; j++)
            if (ok[j] && dict.contains(s.substring(j, i))) ok[i] = true; // last word s[j..i)
    return ok[n];
}
```

Time: O(n²) lần kiểm tra; mỗi lần tạo một substring dài tới n, nên O(n³) nếu tính cả việc đó (giới hạn `i - j` bằng độ dài từ dài nhất để giảm). Space O(n). Thêm memoization theo `start` vào hàm backtracking cũng cho cùng độ phức tạp: đó là DP top-down, cột cuối của bảng trên.

**Khi backtracking mới đúng:** nếu đề đòi in ra **mọi** cách cắt (dạng Word Break II), thời gian không thể nhỏ hơn số cách cắt. Với cùng danh sách từ, `s = "aaaa"` đã có 7 cách (`a a a a`, `a a aa`, `a aa a`, `a aaa`, `aa a a`, `aa aa`, `aaa a`), còn 30 chữ `a` có 53 798 080 cách. Ở đây backtracking (chọn, đi tiếp, bỏ chọn) là đúng việc; DP chỉ giúp cắt sớm những nhánh không thể hoàn thành.

## Bài để luyện phân biệt

- **Subsets** (Backtracking · Medium): output có 2ⁿ subset → backtracking; không DP nào rút ngắn được việc in ra chúng.
- **Combination Sum** (Backtracking · Medium): liệt kê mọi combination → backtracking. Nếu đề chỉ hỏi **số** combination thì là DP (giống Coin Change II).
- **Word Break** (1D DP · Medium): bài ở trên.
- **Decode Ways** (1D DP · Medium): đếm số cách giải mã → DP O(n); liệt kê mọi cách giải mã mới cần backtracking.

## Tự kiểm tra

```quiz
q: Đề: "trả về **mọi** subset của `nums`". Chọn gì?
- DP theo index
- Backtracking: chọn hoặc không chọn từng phần tử *
- Greedy
why: Output có 2ⁿ subset, nên thời gian ít nhất cũng tỉ lệ với nó. Backtracking sinh lần lượt từng subset với O(n) space cho path hiện tại.

q: `s` gồm 30 chữ `a` rồi chữ `b`, danh sách từ `["a", "aa", "aaa"]`. Vì sao Word Break bằng backtracking chạy rất lâu?
- Vì `substring` chậm
- Vì cùng một `start` được giải lại từ rất nhiều cách cắt khác nhau của phần trước *
- Vì recursion trong Java chậm hơn vòng lặp
why: Chỉ có vài chục giá trị `start` khác nhau, nhưng số cách đi tới chúng tăng theo cấp số mũ (khoảng 1,2 × 10⁸ lần gọi). Memoization theo `start` giảm xuống còn 88 lần gọi.

q: Thêm memoization theo `start` vào hàm backtracking `canSplit` thì được gì?
- Kết quả khác đi nhưng nhanh hơn
- Kết quả giữ nguyên, mỗi `start` chỉ tính một lần: thành DP top-down *
- Không đổi gì
why: Kết quả của hàm chỉ phụ thuộc vào `start`, nên lưu theo `start` là đủ. Bảng `ok[i]` là cùng ý tưởng, tính từ dưới lên.

q: Khi nào thêm memoization vào backtracking gần như không giúp gì?
- Khi phần đã chọn phải nhớ nguyên (ví dụ những cột đã có queen trong N-Queens), nên hầu như không nhánh nào gặp lại state cũ *
- Khi array có số âm
- Khi n nhỏ hơn 10
why: Memoization chỉ có ích khi nhiều nhánh gặp lại cùng một state. State phải chứa cả path thì số state gần bằng số nhánh.

q: Decode Ways hỏi **số** cách giải mã một string chữ số. Chọn gì?
- Backtracking liệt kê mọi cách rồi đếm
- DP: `ways[i]` là số cách giải mã prefix dài `i` *
- Greedy lấy hai chữ số mỗi khi được
why: Chỉ cần một con số, và `ways[i]` chỉ phụ thuộc vào `ways[i-1]` và `ways[i-2]`: O(n). Liệt kê thì số cách có thể tăng theo cấp số mũ.
```

## Tài liệu tham khảo

- CLRS (3rd ed.), Chương 15 "Dynamic Programming": 15.1 "Rod cutting" (recursion trực tiếp tốn thời gian theo cấp số mũ; memoization và cách tính bottom-up), 15.3 "Elements of dynamic programming" (optimal substructure, overlapping subproblems).
- cp-algorithms: [Introduction to Dynamic Programming](https://cp-algorithms.com/dynamic_programming/intro-to-dp.html) (memoization, top-down và bottom-up).
- USACO Guide: [Complete Search with Recursion](https://usaco.guide/bronze/complete-rec) (có trong tài liệu của mục Backtracking).
