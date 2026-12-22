# Lý thuyết {#theory}

## Bài toán {#problem}

**Trie** (prefix tree) là một cấu trúc dữ liệu lưu một tập string `S` để trả lời nhanh các câu hỏi theo **prefix** (phần đầu của một string: `ap` là prefix của `apple`, kể cả string rỗng và chính nó).

**Định nghĩa.** Trie của `S` là một rooted tree trong đó:

- mỗi edge mang **một ký tự**, và các edge đi ra từ cùng một node mang các ký tự khác nhau;
- mỗi node `v` ứng với đúng một string `str(v)`: các ký tự đọc dọc path từ root xuống `v` (`str(root)` là string rỗng);
- tập các `str(v)` đúng bằng tập **mọi prefix của mọi từ trong `S`**;
- node `v` có flag `isEnd` bật khi và chỉ khi `str(v) ∈ S`.

**Ký hiệu dùng suốt bài.**

- `S`: tập từ đã insert, `n = |S|`; `N`: tổng độ dài các từ trong `S`.
- `L`: độ dài từ hay prefix đang insert / tra.
- `σ`: kích thước alphabet, 26 với chữ thường `a`–`z`. Node lưu child trong array `children[σ]`, child của ký tự `c` ở `children[c - 'a']`.
- `node(s)`: node có `str = s`, nếu tồn tại.

**Bài đại diện (Implement Trie).** Cài ba thao tác: `insert(w)` thêm `w` vào `S`; `search(w)` trả về `w ∈ S`; `startsWith(p)` trả về "có từ nào trong `S` nhận `p` làm prefix không".

Ví dụ: insert `app`, `apple`, `bat`. Khi đó `search("app") = true`, `search("appl") = false` (không ai insert `appl`), `startsWith("appl") = true` (`apple` bắt đầu bằng `appl`), `search("ap") = false`.

Ngoài ba thao tác này, trie còn dùng để đếm từ theo prefix, tìm prefix của một từ trong từ điển, tìm kiếm có ký tự đại diện, và (với alphabet `{0, 1}`) tìm XOR lớn nhất. Phần Các dạng trình bày từng dạng.

## Ý tưởng {#idea}

**Brute force.** Giữ `S` trong một list. `search` và `startsWith` so với từng từ: O(n · L) mỗi truy vấn. Với `10⁵` từ và `10⁵` truy vấn, mỗi lần so khoảng 10 ký tự, là cỡ 10¹¹ phép so sánh.

`HashSet<String>` trả lời `search` trong O(L) kỳ vọng (băm `w`), nhưng không giúp gì cho `startsWith`: các từ cùng prefix nằm rải rác ở các bucket khác nhau, nên vẫn phải duyệt cả `S`.

**Phần bị thừa.** Mọi từ bắt đầu bằng `ap` đều so lại hai ký tự `a`, `p` ở mỗi truy vấn. Thông tin "prefix chung" có sẵn trong dữ liệu nhưng list và hash set vứt nó đi.

**Quan sát then chốt.** Gộp các từ có prefix chung thành **một path chung**. Khi đó tập các từ có prefix `p` chính là các từ nằm trong **subtree của `node(p)`**. Trả lời `startsWith(p)` chỉ cần đi `|p|` bước từ root; số từ trong `S` không xuất hiện trong chi phí.

Trie của `app`, `apple`, `apt`, `bat` (`*` là `isEnd`): 14 ký tự nhưng chỉ 9 node ngoài root, vì prefix chung được dùng lại.

```text
(root)
├─ a
│  └─ p
│     ├─ p *        app
│     │  └─ l
│     │     └─ e *  apple
│     └─ t *        apt
└─ b
   └─ a
      └─ t *        bat
```

```viz
scene: trie-insert-search
input: app apple apt bat ? ap
predict: true
```

## Thuật toán {#algorithm}

**insert(w).**

1. `node = root`.
2. Với mỗi ký tự `c` của `w`: nếu `node` chưa có child `c` thì tạo; `node = child c`.
3. Bật `node.isEnd`.

**walk(s)** (dùng chung cho hai truy vấn).

1. `node = root`.
2. Với mỗi ký tự `c` của `s`: `node = child c`; nếu không có thì trả về `null`.
3. Trả về `node`, chính là `node(s)`.

**search(w)** = `walk(w) != null` và `isEnd`. **startsWith(p)** = `walk(p) != null`.

```java
class TrieNode {
    TrieNode[] children = new TrieNode[26];  // child for letter c sits at c - 'a'
    boolean isEnd;                           // a stored word ends exactly here
}
TrieNode root = new TrieNode();

void insert(String word) {
    TrieNode node = root;
    for (char c : word.toCharArray()) {
        if (node.children[c - 'a'] == null)
            node.children[c - 'a'] = new TrieNode();   // missing prefix: create it
        node = node.children[c - 'a'];
    }
    node.isEnd = true;
}

TrieNode walk(String s) {                    // node(s), or null if no stored word starts with s
    TrieNode node = root;
    for (char c : s.toCharArray()) {
        node = node.children[c - 'a'];
        if (node == null) return null;
    }
    return node;
}

boolean search(String word) {
    TrieNode node = walk(word);
    return node != null && node.isEnd;       // the word must END here, not just pass by
}

boolean startsWith(String prefix) {
    return walk(prefix) != null;
}
```

## Tính đúng đắn {#correctness}

**Invariant.** Sau mọi dãy thao tác insert:

- (I1) Mỗi node `v` có `str(v)` là prefix của ít nhất một từ trong `S`, và mỗi prefix của mỗi từ trong `S` có **đúng một** node.
- (I2) `v.isEnd` bật khi và chỉ khi `str(v) ∈ S`.

**Khởi tạo.** `S` rỗng, trie chỉ có root (`str = ""`, prefix của mọi string theo quy ước), `isEnd` tắt: cả hai đúng.

**Duy trì (insert w).** Vòng `for` đi lần lượt qua `node(w[0..0])`, `node(w[0..1])`, ..., `node(w)`. Node nào đã có (prefix đó đã là prefix của một từ cũ) thì đi tiếp; node nào chưa có thì tạo đúng một node. Các ký tự của edge ra từ một node vẫn khác nhau vì chỉ tạo child khi ô `children[c - 'a']` còn trống. Vậy sau insert, mọi prefix của `w` có đúng một node, không node thừa nào được tạo: (I1) giữ. Chỉ `node(w)` được bật `isEnd`, và `w` vừa vào `S`: (I2) giữ.

**Kết thúc (truy vấn).** `walk(s)` đi theo các ký tự của `s`; theo (I1), nó tới được cuối khi và chỉ khi `s` là prefix của một từ trong `S`, và khi đó trả về `node(s)`. Vậy `startsWith` đúng. `search(w)` đúng khi `walk(w)` có node **và** node đó có `isEnd`, tức (theo I2) `w ∈ S`. Thiếu điều kiện `isEnd` thì `search("app")` trả `true` chỉ vì `apple` đi qua `app`.

## Độ phức tạp {#complexity}

**Time.** Mỗi thao tác đi qua tối đa `L` node, mỗi bước O(1) (truy cập array theo index): **O(L)** cho `insert`, `search`, `startsWith`, không phụ thuộc `n`.

**Space.** Số node tối đa `N + 1` (mỗi ký tự tạo nhiều nhất một node), mỗi node một array `σ` tham chiếu: **O(N · σ)**. Prefix chung làm số node thực tế nhỏ hơn `N`: 14 ký tự ở ví dụ trên chỉ tạo 9 node.

| Cấu trúc (n từ, tổng N ký tự) | `search`       | `startsWith`    | Space      |
| ----------------------------- | -------------- | --------------- | ---------- |
| List, so từng từ              | O(n · L)       | O(n · L)        | O(N)       |
| `HashSet<String>`             | O(L) kỳ vọng   | O(N)            | O(N)       |
| Sorted array + Binary Search  | O(L log n)     | O(L log n)      | O(N)       |
| Trie, `children[26]`          | O(L)           | O(L)            | O(N · σ)   |
| Trie, `HashMap` children      | O(L) kỳ vọng   | O(L) kỳ vọng    | O(N)       |

Đổi `children[26]` thành `HashMap<Character, TrieNode>` bớt space khi alphabet lớn hay thưa, đổi lại hằng số chậm hơn.

## Các dạng {#variants}

Bốn dạng dưới đây giữ nguyên cách insert, chỉ khác **thông tin gắn vào node** và **cách đi xuống** khi truy vấn.

### Insert và truy vấn theo prefix {#prefix-query}

**Dấu hiệu.** Nhiều truy vấn "có từ nào bắt đầu bằng...", "bao nhiêu từ bắt đầu bằng...", autocomplete khi gõ từng chữ.

**Khác template.** Gắn thêm thông tin vào **mọi node trên path** lúc insert, để truy vấn chỉ cần `walk(p)` rồi đọc:

```java
// Contacts: how many stored words start with p
node = node.children[c - 'a'];
node.count++;                                  // every node on the path, not only the last one

// Search Suggestions System: insert products in sorted order, keep the first 3 at each node
if (node.top.size() < 3) node.top.add(product);
```

**Ví dụ.** Contacts: thêm `hack`, `hackerrank`; `find("hac") = 2`, `find("hak") = 0`. Search Suggestions System với `["mobile", "mouse", "moneypot", "monitor", "mousepad"]` và từ gõ `"mouse"`: sau `m` và `mo` gợi ý `[mobile, moneypot, monitor]`; sau `mou`, `mous`, `mouse` gợi ý `[mouse, mousepad]`.

```viz
scene: trie-insert-search
input: app apple bat ? appl
predict: true
```

### Tra prefix của một từ trong từ điển {#prefix-of-word}

**Dấu hiệu.** Có một từ điển; với một từ dài, hỏi từ điển có chứa một **prefix** của nó không: thay từ bằng gốc ngắn nhất, kiểm tra có từ nào là prefix của từ khác, chỉ đi qua những prefix là từ.

**Khác template.** Đi theo ký tự của từ và **dừng (hay kiểm tra) ở các node `isEnd` gặp trên đường**:

```java
// Replace Words: the first isEnd on the path is the shortest root
for (int i = 0; i < w.length(); i++) {
    node = node.children[w.charAt(i) - 'a'];
    if (node == null) break;                   // no root is a prefix of w
    if (node.isEnd) return w.substring(0, i + 1);
}

// No Prefix Set, while inserting w: bad if an earlier word ends on the path,
// or if w ends on a node that already has a child (w is a prefix of an earlier word)
```

**Ví dụ.** Replace Words với gốc `cat, bat, rat`: `"the cattle was rattled by the battery"` thành `"the cat was rat by the bat"`. Longest Word in Dictionary: DFS chỉ đi qua node `isEnd`; `["w", "wo", "wor", "worl", "world"]` cho `world`, `["a", "banana", "app", "appl", "ap", "apply", "apple"]` cho `apple` (cùng độ dài với `apply`, nhỏ hơn theo thứ tự từ điển). No Prefix Set: `["aab", "aac", "aacghgh", "aabghgh"]` dừng ở `aacghgh`, vì `aac` kết thúc trên path của nó.

### DFS trên trie: ký tự đại diện, sai một ký tự, grid {#trie-dfs}

**Dấu hiệu.** Truy vấn không đi theo một path duy nhất: `.` khớp mọi chữ; được sai đúng một ký tự; tìm **nhiều từ** cùng lúc trên một grid chữ.

**Khác template.** Ở chỗ có nhiều khả năng, thử mọi child (DFS, có thể quay lui):

```java
// Design Add and Search Words: '.' tries every child
boolean dfs(TrieNode node, String w, int i) {
    if (node == null) return false;
    if (i == w.length()) return node.isEnd;
    char c = w.charAt(i);
    if (c != '.') return dfs(node.children[c - 'a'], w, i + 1);
    for (TrieNode child : node.children)
        if (dfs(child, w, i + 1)) return true;
    return false;
}

// Word Search II: walk the board and the trie together; a missing child prunes the cell
TrieNode node = parent.children[board[r][c] - 'a'];
if (node == null) return;
if (node.word != null) { res.add(node.word); node.word = null; }   // report each word once
```

**Ví dụ.** Thêm `bad, dad, mad`: `search("pad") = false`, `search(".ad") = true`, `search("b..") = true`. Implement Magic Dictionary với `hello, leetcode`: `search("hhllo") = true` (đổi một chữ), `search("hello") = false` (phải đổi **đúng** một chữ). Word Search II trên grid `["oaan", "etae", "ihkr", "iflv"]` với `["oath", "pea", "eat", "rain"]` tìm được `oath` và `eat`: một lần duyệt grid cho mọi từ, thay vì chạy Word Search riêng cho từng từ.

### Binary trie: XOR lớn nhất {#binary-trie}

**Dấu hiệu.** Tìm `max(a XOR b)` với `a` hay `b` lấy từ một tập số; nhiều truy vấn "XOR lớn nhất với `x`", có thể kèm điều kiện `≤ m`.

**Khác template.** Alphabet là `{0, 1}`, mỗi số là một "từ" 31 bit đọc từ bit cao xuống. Truy vấn **greedy**: ở mỗi bit, đi sang child có bit **ngược** với bit của `x` nếu có (bit đó của XOR thành 1):

```java
int bestXor(int x) {                           // assumes at least one number is stored
    int v = 0, res = 0;
    for (int b = 30; b >= 0; b--) {
        int want = ((x >> b) & 1) ^ 1;          // the opposite bit makes bit b of the XOR a 1
        if (kids[v][want] != 0) { res |= 1 << b; v = kids[v][want]; }
        else v = kids[v][want ^ 1];
    }
    return res;
}
```

Greedy đúng vì so hai số không âm là so **bit cao nhất khác nhau**: lấy được 1 ở bit `b` thì tốt hơn mọi cách để 0 ở bit `b`, bất kể các bit thấp hơn.

**Ví dụ.** `[3, 10, 5, 25, 2, 8]`: XOR lớn nhất là `5 XOR 25 = 28` (`00101 XOR 11001 = 11100`). Maximum XOR With an Element From Array: sort số và sort truy vấn theo `m`, chỉ insert các số `≤ m` trước khi trả lời; `nums = [0, 1, 2, 3, 4]`, truy vấn `[3, 1], [1, 3], [5, 6]` cho `[3, 3, 7]`, và truy vấn không có số nào `≤ m` trả `-1`.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề                                                      | Kết luận                               |
| ---------------------------------------------------------------------- | -------------------------------------- |
| Nhiều truy vấn "bắt đầu bằng...", đếm theo prefix, autocomplete         | Trie, thông tin gắn ở mọi node         |
| Thay từ bằng gốc ngắn nhất; có từ nào là prefix của từ khác            | Trie, dừng ở `isEnd` trên path         |
| Ký tự đại diện `.`, sai đúng một chữ                                   | DFS trên trie                          |
| Tìm **nhiều từ** cùng lúc trên grid chữ                                 | Trie + backtracking trên grid          |
| XOR lớn nhất của hai số, hay với `x` dưới điều kiện `≤ m`               | Binary trie, greedy từ bit cao         |
| Chỉ hỏi "có đúng từ này không"                                          | `HashSet` là đủ, không cần trie        |
| Một pattern tìm trong một text dài                                      | String matching (KMP, pattern riêng)   |

**Trie, `HashSet` hay sorted array?**

| Câu hỏi            | Trie                              | `HashSet<String>`               | Sorted array + Binary Search            |
| ------------------ | --------------------------------- | ------------------------------- | --------------------------------------- |
| Truy vấn theo prefix | O(L), đi một path               | Không hỗ trợ: duyệt cả tập       | O(L log n): tìm khoảng có prefix         |
| Thêm từ sau khi dựng | O(L)                            | O(L) kỳ vọng                     | O(n) mỗi lần chèn                        |
| Ký tự đại diện, grid | DFS, prune theo `children`      | Phải sinh mọi biến thể           | Không hợp                               |
| Vì sao cái kia sai   | Tốn space O(N · σ) nếu chỉ cần tra đúng từ | Mất cấu trúc prefix | Chèn chậm, không prune được khi DFS |

## Lỗi thường gặp {#pitfalls}

- **`search` quên kiểm tra `isEnd`.** Triệu chứng: chỉ insert `apple` mà `search("app")` trả `true`. Nguyên nhân: tới được node chỉ có nghĩa là có từ **đi qua**. Sửa: `node != null && node.isEnd` (Implement Trie).
- **Chỉ đếm ở node cuối.** Triệu chứng: Contacts với `hack`, `hackerrank` cho `find("hac") = 0` và `find("hack") = 1` thay vì 2. Nguyên nhân: `count++` chỉ ở node kết thúc từ. Sửa: tăng `count` ở mọi node trên path (Contacts).
- **Kiểm tra prefix một chiều.** Triệu chứng: No Prefix Set với `["abcd", "ab"]` báo `GOOD SET`. Nguyên nhân: chỉ xét "một từ cũ là prefix của từ mới", quên chiều "từ mới là prefix của một từ cũ". Sửa: sau khi đi hết từ mới, node cuối đã có child (hoặc đã `isEnd`) cũng là xấu (No Prefix Set).
- **Báo một từ nhiều lần.** Triệu chứng: Word Search II với grid `["aa"]` và từ `"a"` trả `[a, a]`. Nguyên nhân: tìm thấy cùng từ từ hai cell. Sửa: gán `node.word = null` sau khi ghi (Word Search II).
- **Sai đúng một ký tự nhưng cho phép sai 0.** Triệu chứng: Magic Dictionary trả `true` cho `"hello"` khi `hello` có trong từ điển. Nguyên nhân: không ép phải đã đổi một chữ khi tới cuối. Sửa: tới cuối thì trả `changed && node.isEnd` (Implement Magic Dictionary).
- **Ký tự ngoài `a`–`z`.** Triệu chứng: `ArrayIndexOutOfBoundsException` ở `children[c - 'a']`. Nguyên nhân: chữ hoa, chữ số, `.`. Sửa: xử lý `.` riêng trước khi index, hoặc đổi sang `HashMap` children (Design Add and Search Words).
- **Truy vấn XOR trên trie rỗng.** Triệu chứng: kết quả sai hay `NullPointerException`. Nguyên nhân: với điều kiện `≤ m`, có truy vấn không có số nào hợp lệ. Sửa: kiểm tra trước và trả `-1` (Maximum XOR With an Element From Array).

## Tự kiểm tra {#self-check}

```quiz
q: "Cho `10⁵` từ, rồi `10⁵` truy vấn: bao nhiêu từ bắt đầu bằng `p`?" Chọn gì?
- `HashSet<String>` chứa các từ
- Trie, mỗi node giữ số từ đi qua nó *
- Sort các từ rồi duyệt hết cho mỗi truy vấn
- Hash map từ từ sang số lần xuất hiện
why: Đếm theo prefix: tăng `count` ở mọi node trên path khi insert, truy vấn chỉ đi `|p|` bước rồi đọc `count`. Hash set không có cấu trúc prefix.
q: Chỉ insert `apple`. `search("app")` và `startsWith("app")` trả gì?
- `true`, `true`
- `false`, `true` *
- `false`, `false`
- `true`, `false`
why: `walk("app")` tới được node vì `apple` đi qua, nhưng node đó không có `isEnd` (invariant I2): không có từ nào kết thúc ở đó.
q: Time của `startsWith(p)` trên trie chứa `n` từ, `|p| = L`?
- O(n · L)
- O(L log n)
- O(L) *
- O(n)
why: `walk` đi đúng `L` bước, mỗi bước một truy cập array; `n` không xuất hiện.
q: Design Add and Search Words: vì sao gặp `.` phải thử mọi child?
- Vì `.` là ký tự kết thúc từ
- Vì `.` khớp mọi chữ, nên từ cần tìm có thể nằm trong subtree của bất kỳ child nào *
- Vì trie không lưu chữ `.`
- Để đếm số từ
why: Truy vấn không còn một path duy nhất; DFS thử từng child và dừng ngay khi một nhánh khớp.
q: Binary trie tìm XOR lớn nhất với `x`: vì sao chọn bit ngược ở bit cao nhất trước là đúng?
- Vì bit cao luôn bằng 1
- Vì XOR có bit `b` bằng 1 luôn lớn hơn mọi XOR có bit `b` bằng 0 khi các bit cao hơn đã bằng nhau *
- Vì trie đã sort các số
- Vì mỗi số chỉ có 31 bit
why: So hai số không âm là so bit cao nhất khác nhau; các bit thấp cộng lại cũng không bù được một bit cao.
q: "Mỗi từ trong câu thay bằng từ gốc **ngắn nhất** trong từ điển là prefix của nó." Dạng nào?
- DFS trên trie với `.`
- Tra prefix của từ: đi theo từ, dừng ở node `isEnd` đầu tiên *
- Binary trie
- Đếm theo prefix
why: Node `isEnd` đầu tiên trên path của từ là gốc ngắn nhất; không cần đi hết từ.
```

# Thực hành {#practice}

## Bài mẫu: Implement Trie (Prefix Tree) {#worked-example}

**Đề.** Cài class `Trie` có `insert(word)`, `search(word)` (đúng từ này đã được insert chưa) và `startsWith(prefix)` (có từ nào đã insert bắt đầu bằng `prefix` không). Từ gồm chữ thường, dài tới 2000; tổng số lời gọi tới `3·10⁴`.

**Phân tích.** Có truy vấn theo **prefix** lẫn truy vấn đúng từ, xen kẽ với insert: dạng **insert và truy vấn theo prefix**, đúng template. Chữ thường nên `children[26]`.

**Dry run** với insert `app`, `apple`, `bat`, rồi tra `appl`:

```text
thao tác            đi qua (tạo mới đánh dấu +)         kết quả
insert "app"        a+  p+  p+          → isEnd tại "app"
insert "apple"      a   p   p   l+  e+  → isEnd tại "apple"
insert "bat"        b+  a+  t+          → isEnd tại "bat"
search "appl"       a   p   p   l       → tới node "appl", isEnd = false   false
startsWith "appl"   a   p   p   l       → tới được node                    true
search "app"        a   p   p           → node "app", isEnd = true         true
search "bad"        b   a   (không có d) → null                            false
```

Sau ba lần insert trie có 8 node ngoài root (`a, ap, app, appl, apple, b, ba, bat`) cho 11 ký tự.

**Code.**

```java
class Trie {
    private static class Node {
        Node[] children = new Node[26];
        boolean isEnd;
    }

    private final Node root = new Node();

    public void insert(String word) {
        Node node = root;
        for (char c : word.toCharArray()) {
            if (node.children[c - 'a'] == null) node.children[c - 'a'] = new Node();
            node = node.children[c - 'a'];
        }
        node.isEnd = true;
    }

    public boolean search(String word) {
        Node node = walk(word);
        return node != null && node.isEnd;
    }

    public boolean startsWith(String prefix) {
        return walk(prefix) != null;
    }

    private Node walk(String s) {
        Node node = root;
        for (char c : s.toCharArray()) {
            node = node.children[c - 'a'];
            if (node == null) return null;
        }
        return node;
    }
}
```

**Độ phức tạp.** Mỗi thao tác O(L) time; tổng space O(N · 26) với `N` là tổng độ dài các từ đã insert.

**Edge case.**

- Insert cùng một từ hai lần: không tạo node mới, `isEnd` vẫn `true`.
- Một từ là prefix của từ khác (`app` và `apple`): node `app` vừa có `isEnd` vừa có child; thứ tự insert không quan trọng.
- `startsWith` với chính một từ đã insert (`startsWith("bat")`): `true`, vì mỗi từ là prefix của chính nó.

## Luyện template {#template-drill}

```parsons
title: Trie insert and lookup
---
void insert(String word) {
    TrieNode node = root;
    for (char c : word.toCharArray()) {
        if (node.children[c - 'a'] == null)
            node.children[c - 'a'] = new TrieNode();   // @key
        node = node.children[c - 'a'];                 // @key
    }
    node.isEnd = true;                                 // @key
}
boolean search(String word) {
    TrieNode node = walk(word);
    return node != null && node.isEnd;                 // @key
}
```

## Tài liệu tham khảo {#references}

- Sedgewick, Wayne, _Algorithms_ (4th ed.), mục 5.2 "Tries": R-way trie, `get`, `put`, `keysWithPrefix`, phân tích số node và số tham chiếu.
- Cormen, Leiserson, Rivest, Stein, _Introduction to Algorithms_ (3rd ed.), chương 12 "Binary Search Trees", bài toán cuối chương 12-2 "Radix trees": trie trên string bit và sort theo thứ tự từ điển.
- [cp-algorithms: Aho-Corasick algorithm](https://cp-algorithms.com/string/aho_corasick.html), mục "Construction of the trie": dựng trie cho một tập string trong thời gian tuyến tính theo tổng độ dài.
- [Tech Interview Handbook: Trie](https://www.techinterviewhandbook.org/algorithms/trie/)
- [LeetCode tag: Trie](https://leetcode.com/problem-list/trie/)
