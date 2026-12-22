# Lý thuyết {#theory}

## Bài toán {#problem}

**Stack** là một abstract data type giữ một dãy phần tử và chỉ cho thao tác ở một đầu, gọi là **top**. Phần tử vào sau cùng ra đầu tiên: LIFO (last in, first out).

| Thao tác | Ý nghĩa | Java | Time |
| --- | --- | --- | --- |
| `push(x)` | đặt `x` lên top | `stack.push(x)` | O(1) amortized |
| `pop()` | lấy ra và bỏ phần tử ở top | `stack.pop()` | O(1) |
| `peek()` | xem top, không bỏ | `stack.peek()` | O(1) |
| `isEmpty()` | stack có rỗng không | `stack.isEmpty()` | O(1) |

Trong Java khai báo `Deque<Character> stack = new ArrayDeque<>();`. Javadoc của class `Stack` cũ khuyên dùng `Deque` thay nó. `ArrayDeque` là một circular array tự mở rộng theo tỉ lệ khi đầy, nên `push` là O(1) amortized.

Pattern Stack giải một lớp bài có chung hình dạng: input là dãy token `s[0..n-1]`, đọc từ trái sang phải; mỗi token hoặc **mở** một việc còn dang dở, hoặc **giải quyết việc dang dở mới nhất**. Bài gốc dùng suốt phần lý thuyết:

**Valid Parentheses.** Cho string `s` độ dài `n` (1 ≤ n ≤ 10⁴), mỗi ký tự thuộc `( ) [ ] { }`. Trả về `true` khi và chỉ khi `s` **balanced**, định nghĩa đệ quy:

1. empty string là balanced;
2. nếu `A` balanced thì `(A)`, `[A]` và `{A}` balanced;
3. nếu `A` và `B` balanced thì `AB` balanced.

Ký hiệu dùng suốt bài:

- `n = s.length()`; sau `i` bước, thuật toán đã đọc prefix `s[0..i-1]`.
- `S` là stack, viết từ bottom sang top: `S = ( {` nghĩa là `{` ở top.
- Ký tự mở là `( [ {`, ký tự đóng là `) ] }`. Hai ký tự là một **cặp khớp** khi chúng là `()`, `[]` hoặc `{}`, đúng thứ tự mở trước, đóng sau.

Ví dụ: `"([]{()})"` cho `true`. `"([)]"` cho `false`: mỗi loại có đủ một mở một đóng, nhưng `[` bị `)` cắt ngang. `"(("` cho `false`: còn ngoặc chưa đóng.

## Ý tưởng {#idea}

**Brute force.** Một string là balanced khi và chỉ khi ta xoá dần các cặp khớp **đứng sát nhau** (`()`, `[]`, `{}`) cho tới khi không xoá được nữa thì còn lại empty string. Cài trực tiếp: mỗi lượt quét cả string, xoá mọi cặp sát nhau, lặp tới khi string không đổi. Với `((((…))))` mỗi lượt chỉ xoá được cặp nằm trong cùng, nên cần n/2 lượt, mỗi lượt O(n): tổng **Θ(n²)**.

**Phần bị lặp lại.** Mỗi lượt quét lại từ đầu, kể cả đoạn bên trái đã biết chắc không còn cặp nào để xoá.

**Quan sát then chốt.** Giả sử đã xoá hết cặp khớp trong prefix `s[0..i-1]` mà prefix vẫn có thể là đầu của một string balanced. Phần còn lại chỉ gồm **ký tự mở** (một ký tự đóng còn sót thì không bao giờ được xoá nữa). Ký tự đóng tiếp theo `s[i]` chỉ có thể tạo cặp với ký tự đứng **ngay bên trái** nó, tức là ký tự mở **cuối cùng** còn lại. Vậy chỉ cần giữ phần còn lại đó trong một stack: ký tự mở thì push, ký tự đóng thì so với top. Mỗi ký tự được xét đúng một lần.

Bấm chạy để xem stack thay đổi theo từng ký tự:

```viz
scene: stack-brackets
input: ([]{()})
predict: true
```

## Thuật toán {#algorithm}

1. Tạo stack rỗng `S`.
2. Duyệt `i = 0, 1, …, n-1`, gọi `c = s[i]`.
3. Nếu `c` là ký tự mở: push `c`, sang ký tự tiếp theo.
4. Nếu `c` là ký tự đóng: `S` rỗng thì trả về `false`; ngược lại pop ra `o`, và nếu `o c` không phải cặp khớp thì trả về `false`.
5. Hết string: trả về `true` khi và chỉ khi `S` rỗng.

```java
boolean isValid(String s) {
    Deque<Character> stack = new ArrayDeque<>();      // unmatched openers, newest on top
    for (int i = 0; i < s.length(); i++) {
        char c = s.charAt(i);
        if (c == '(' || c == '[' || c == '{') {
            stack.push(c);                             // opener: wait for its closer
        } else {
            if (stack.isEmpty()) return false;         // closer with nothing to match
            char open = stack.pop();                   // the most recent unmatched opener
            if (open != pairOf(c)) return false;       // closes the wrong kind
        }
    }
    return stack.isEmpty();                            // openers left: never closed
}

char pairOf(char close) {
    return close == ')' ? '(' : close == ']' ? '[' : '{';
}
```

Mọi bài của pattern dùng cùng khung này: stack giữ **những thứ đang dang dở**, token mới hoặc thêm một thứ dang dở (push), hoặc giải quyết thứ mới nhất (pop). Các dạng ở dưới chỉ đổi stack chứa gì và pop xong thì làm gì.

## Tính đúng đắn {#correctness}

Gọi `red(w)` là string thu được khi xoá lặp lại các cặp khớp đứng sát nhau trong `w` tới khi hết. Ta dùng hai sự thật về string ngoặc: kết quả `red(w)` không phụ thuộc thứ tự xoá, và `w` balanced khi và chỉ khi `red(w)` là empty string.

**Bất biến.** Trước bước `i` (nếu thuật toán chưa trả về), nội dung `S` từ bottom lên top **bằng đúng** `red(s[0..i-1])`; vì vậy nó chỉ gồm ký tự mở.

- **Khởi tạo** (`i = 0`): prefix rỗng, `red` rỗng, `S` rỗng.
- **Duy trì, `c = s[i]` là ký tự mở.** Thêm một ký tự mở vào cuối không tạo cặp mới (cặp khớp luôn là mở rồi đóng), nên `red(s[0..i]) = red(s[0..i-1]) + c`: đúng là `S` sau khi push.
- **Duy trì, `c` đóng và khớp với top `o`.** Hai ký tự cuối của `red(s[0..i-1]) + c` là cặp `o c`; xoá cặp đó còn đúng `S` sau khi pop.
- **Duy trì, `c` đóng mà `S` rỗng hoặc top không khớp.** Bên trái `c` chỉ có các ký tự mở của `S`. Một ký tự mở chỉ bị xoá khi ghép với ký tự ngay bên phải nó, mà ký tự đó là `c` hoặc một ký tự mở khác. Nên ký tự ngay bên trái `c` không bao giờ đổi và `c` không bao giờ bị xoá, dù phần sau của string là gì: `s` không balanced, trả về `false` là đúng.
- **Kết thúc** (`i = n`): `S` bằng `red(s)`; `s` balanced khi và chỉ khi `S` rỗng.

Thuật toán chỉ trả về `false` khi đã chứng minh được `s` sai, và chỉ trả về `true` khi `red(s)` rỗng, nên không có kết luận sai và không bỏ sót trường hợp nào.

## Độ phức tạp {#complexity}

- **Time.** Mỗi ký tự gây ra O(1) việc và nhiều nhất một `push` hoặc một `pop`: tổng **Θ(n)** trong trường hợp xấu nhất (string balanced phải đọc hết).
- **Space.** Stack chứa nhiều nhất `n` ký tự, xảy ra với `"(((…"`: **O(n)**.

| Cách | Time | Extra space | n = 10⁴ |
| --- | --- | --- | --- |
| Xoá cặp sát nhau, lặp | Θ(n²) | O(n) cho bản sao string | cỡ 2,5·10⁷ phép so |
| Stack | Θ(n) | O(n) | cỡ 10⁴ phép so |

`push` của `ArrayDeque` là O(1) **amortized**: thỉnh thoảng array đầy phải chép sang array lớn hơn theo tỉ lệ, nhưng n lần push tốn tổng cộng O(n) (CLRS, chương 17 "Amortized Analysis", mục Dynamic tables). Cùng lập luận amortized áp dụng cho dạng Queue from Two Stacks bên dưới.

## Các dạng {#variants}

Mỗi dạng giữ khung của template, chỉ đổi **stack chứa gì** và **pop xong làm gì**. Phần dưới chỉ ghi những dòng khác.

### Bracket Matching {#matching}

**Dấu hiệu:** cặp mở/đóng lồng nhau; đề hỏi "valid", "balanced", hoặc "xoá/thêm ít nhất bao nhiêu ký tự để hợp lệ".

**Khác template:** Valid Parentheses và Balanced Brackets dùng nguyên template. Khi đề cần **vị trí** của ký tự sai (Minimum Remove to Make Valid Parentheses), stack giữ **index** thay vì ký tự: `)` không có gì để khớp thì đánh dấu xoá, hết string thì mọi `(` còn trong stack cũng bị xoá.

```java
Deque<Integer> open = new ArrayDeque<>();          // indices of unmatched '('
boolean[] drop = new boolean[s.length()];
for (int i = 0; i < s.length(); i++) {
    char c = s.charAt(i);
    if (c == '(') open.push(i);
    else if (c == ')') {
        if (open.isEmpty()) drop[i] = true;        // ')' with no partner
        else open.pop();
    }
}
while (!open.isEmpty()) drop[open.pop()] = true;   // '(' never closed
```

Ví dụ: `"lee(t(c)o)de)"` bỏ `)` cuối, còn `"lee(t(c)o)de"`; `"))(("` bỏ hết. Số ký tự bị xoá là ít nhất có thể: ghép mỗi `)` với `(` gần nhất còn trống cho số cặp lớn nhất, nên số ký tự thừa là nhỏ nhất.

Animation với một ký tự đóng không có gì để khớp:

```viz
scene: stack-brackets
input: (()))(
predict: true
```

### Expression Evaluation {#expression}

**Dấu hiệu:** tính giá trị biểu thức: postfix (RPN, Reverse Polish Notation), hoặc infix có `+ - * /` và quy tắc ưu tiên.

**Khác template:** stack giữ **số** (operand) chưa dùng tới, không giữ ngoặc. Gặp operator thì pop ra `b` **trước** (operand bên phải), rồi `a`, push `a op b`. Ví dụ RPN `5 1 2 + 4 * + 3 -`:

```text
token  việc làm                      stack (bottom → top)
5      số: push                      5
1      số: push                      5 1
2      số: push                      5 1 2
+      b = 2, a = 1: 1 + 2 = 3       5 3
4      số: push                      5 3 4
*      b = 4, a = 3: 3 * 4 = 12      5 12
+      b = 12, a = 5: 5 + 12 = 17    17
3      số: push                      17 3
-      b = 3, a = 17: 17 - 3 = 14    14
```

Infix không ngoặc (Basic Calculator II): stack giữ các **số hạng có dấu** còn chờ cộng. Gặp số kèm dấu `+` thì push số, dấu `-` thì push số đối, dấu `*` hay `/` thì tính ngay với top (nhân chia làm trước). Cuối cùng cộng cả stack. Với `"2*3-8/2+1"`: push 2; `*3` thay top thành 6; push −8; `/2` thay top thành −4; push 1; stack là `6 -4 1`, tổng **3**. Có ngoặc (Basic Calculator) thì ghép thêm dạng Nested Context: gặp `(` push kết quả và dấu đang có, gặp `)` pop ra và gộp. Sedgewick (mục 1.3) trình bày cách tổng quát hơn: thuật toán hai stack của Dijkstra, một stack cho operand, một cho operator.

### Nested Context {#nested}

**Dấu hiệu:** cấu trúc lồng nhau mà mỗi lớp có **state riêng**: `k[...]` trong encoded string, công thức hoá học có ngoặc và hệ số, điểm của ngoặc lồng nhau.

**Khác template:** gặp ký tự mở thì push **state hiện tại** của lớp ngoài rồi bắt đầu state mới; gặp ký tự đóng thì pop state lớp ngoài ra và gộp kết quả lớp trong vào. Decode String với `"3[a2[c]]"` (kết quả `"accaccacc"`), `cur` là string đang dựng của lớp hiện tại, `k` là số lần lặp vừa đọc:

```text
ký tự  việc làm                   stack (bottom → top)  cur
3      k = 3                      (rỗng)                ""
[      push ("", 3), cur = ""     ("", 3)               ""
a      cur += "a"                 ("", 3)               "a"
2      k = 2                      ("", 3)               "a"
[      push ("a", 2), cur = ""    ("", 3) ("a", 2)      ""
c      cur += "c"                 ("", 3) ("a", 2)      "c"
]      pop: "a" + "c" × 2         ("", 3)               "acc"
]      pop: "" + "acc" × 3        (rỗng)                "accaccacc"
```

Các dòng khác so với template:

```java
else if (c == '[') {                       // enter a level: save the outer state
    counts.push(k);
    strs.push(cur);
    cur = new StringBuilder();
    k = 0;
} else if (c == ']') {                     // leave it: restore and combine
    StringBuilder outer = strs.pop();
    outer.append(cur.toString().repeat(counts.pop()));
    cur = outer;
}
```

Score of Parentheses cùng cách: mỗi lớp giữ một điểm tạm; đóng một lớp có điểm `x` thì cộng `max(2x, 1)` vào lớp ngoài. `"(()(()))"` cho 6.

### Undo / History {#history}

**Dấu hiệu:** "undo", "back", `..` (lên parent directory), ký tự backspace `#`: một thao tác huỷ **thao tác gần nhất** còn hiệu lực.

**Khác template:** stack giữ các state (hoặc các thao tác) còn hiệu lực; token "quay lại" chỉ pop, không cần so khớp. Simplify Path với `"/a/./b/../../c/"`: tên directory thì push, `..` thì pop (stack rỗng thì bỏ qua: đang ở root), `.` và phần rỗng thì bỏ qua.

```text
phần  việc làm                   stack (bottom → top)
a     vào a: push                a
.     current directory: bỏ qua  a
b     vào b: push                a b
..    lên parent directory: pop  a
..    lên parent directory: pop  (rỗng)
c     vào c: push                c
```

Kết quả `"/c"`. Path được ghép từ **bottom lên top**, mà vòng for-each trên `ArrayDeque` dùng làm stack đi từ top xuống: phải dùng `descendingIterator()`. Backspace String Compare: `#` là pop. Simple Text Editor: trước mỗi thao tác sửa, push state cũ (hoặc thao tác ngược của nó); undo là pop.

### Queue from Two Stacks {#two-stacks}

**Dấu hiệu:** đề bắt cài queue (FIFO) chỉ bằng stack, hoặc ngược lại; yêu cầu "amortized O(1)".

**Khác template:** hai stack. `in` nhận mọi `push`; `out` trả mọi `pop`/`peek`. Chỉ khi `out` **rỗng** mới đổ hết `in` sang `out`; việc đổ đảo ngược thứ tự, nên phần tử vào sớm nhất lên top của `out`.

```java
class MyQueue {
    private final Deque<Integer> in = new ArrayDeque<>(), out = new ArrayDeque<>();
    void push(int x) { in.push(x); }
    int pop() { peek(); return out.pop(); }
    int peek() {
        if (out.isEmpty())                       // refill only when out is empty
            while (!in.isEmpty()) out.push(in.pop());
        return out.peek();
    }
    boolean empty() { return in.isEmpty() && out.isEmpty(); }
}
```

```text
thao tác  trả về  in (bottom → top)  out (bottom → top)  số phần tử đã đổ
push 1    —       1                  (rỗng)              0
push 2    —       1 2                (rỗng)              0
push 3    —       1 2 3              (rỗng)              0
pop       1       (rỗng)             3 2                 3
push 4    —       4                  3 2                 3
pop       2       4                  3                   3
pop       3       4                  (rỗng)              3
pop       4       (rỗng)             (rỗng)              4
```

**Amortized O(1)** (aggregate method): mỗi phần tử chịu đúng bốn thao tác stack trong đời của nó: push vào `in`, pop khỏi `in`, push vào `out`, pop khỏi `out`. Vậy m thao tác của queue tốn tổng O(m), dù một lần `pop` riêng lẻ có thể tốn O(n). Bất biến giữ thứ tự FIFO: mọi phần tử trong `out` vào queue sớm hơn mọi phần tử trong `in`, và `out` có phần tử sớm nhất ở top. Ngược lại (Implement Stack using Queues): sau mỗi lần thêm, xoay `size − 1` phần tử ở đầu queue ra cuối để phần tử mới lên đầu, `push` là O(n).

### Augmented Stack (min/max) {#augmented}

**Dấu hiệu:** stack phải trả lời "min / max hiện tại" sau mỗi `push`, `pop`, trong O(1).

**Khác template:** mỗi phần tử push kèm max của nó và mọi phần tử bên dưới: `push(new int[] {x, Math.max(x, top max)})`. Pop thì max cũ tự lộ ra ở top mới. Dạng này được giảng kỹ trong pattern Data Structure Design (Min Stack).

### Stack Simulation {#simulation}

**Dấu hiệu:** đề mô tả trực tiếp vài chồng vật và luật lấy ra từ đỉnh (chồng xi lanh, chồng đĩa đánh số).

**Khác template:** không có cặp để khớp; làm đúng luật đề cho trên một hoặc vài stack. Equal Stacks: giữ tổng chiều cao từng chồng; trong khi ba tổng còn khác nhau, bỏ xi lanh ở đỉnh của chồng **cao nhất**. Với ba chồng (đỉnh viết trước) `3 2 1 1 1`, `4 3 2`, `1 1 4 1`, chiều cao chung lớn nhất là **5**. Waiter: mỗi lượt chia một stack thành hai theo số nguyên tố thứ i, đúng như đề tả.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Cặp mở/đóng lồng nhau, "valid", "balanced" | Bracket Matching |
| Postfix, RPN, `+ - * /`, ưu tiên nhân chia | Expression Evaluation |
| `k[...]`, ngoặc kèm hệ số, mỗi lớp có kết quả riêng | Nested Context |
| undo, back, `..`, backspace | Undo / History |
| "implement queue using stacks", amortized O(1) | Queue from Two Stacks |
| min/max hiện tại sau mỗi push/pop | Augmented Stack |
| Thứ mới nhất phải được giải quyết trước thứ cũ | Stack nói chung (LIFO) |

| Pattern dễ nhầm | Khi nào dùng | Vì sao cái kia sai |
| --- | --- | --- |
| Stack (pattern này) | pop vì token mới **khớp** hoặc **huỷ** top | Monotonic Stack không có khái niệm khớp cặp |
| Monotonic Stack | pop vì **so giá trị**: tìm phần tử lớn hơn / nhỏ hơn gần nhất | Stack thường không giữ thứ tự giá trị nên không trả lời được "gần nhất lớn hơn" trong O(n) |
| Queue | việc **cũ nhất** được xử lý trước (FIFO): hàng chờ, BFS | Stack trả ra việc mới nhất, sai thứ tự |
| Recursion | cấu trúc lồng nhau nhưng code đệ quy tự nhiên hơn | Recursion dùng call stack ngầm; sâu cỡ 10⁵ lớp có thể StackOverflowError, khi đó stack tường minh an toàn hơn |

## Lỗi thường gặp {#pitfalls}

- **`pop()` ném `NoSuchElementException`.** Nguyên nhân: gặp ký tự đóng khi stack rỗng (string bắt đầu bằng `)`). Sửa: kiểm tra `isEmpty()` trước khi pop (Valid Parentheses).
- **`"(("` được báo là hợp lệ.** Nguyên nhân: quên kiểm tra stack rỗng sau vòng lặp. Sửa: `return stack.isEmpty()`, không `return true` (Valid Parentheses, Balanced Brackets).
- **Phép trừ, chia ra kết quả sai dấu.** Nguyên nhân: đảo operand; pop ra `b` trước nên phải tính `a - b`, `a / b`. Sửa: đặt tên `b` cho lần pop đầu (Evaluate Reverse Polish Notation).
- **Số nhiều chữ số hoặc số cuối bị mất.** Nguyên nhân: đọc từng chữ số như một số, hoặc không áp operator đang treo khi tới ký tự cuối. Sửa: gom `num = num * 10 + d` và xử lý thêm khi `i == n - 1` (Basic Calculator II).
- **Path ra ngược.** Nguyên nhân: for-each trên `ArrayDeque` đi từ top xuống. Sửa: `descendingIterator()`, hoặc dùng `addLast`/`pollLast` (Simplify Path).
- **Queue trả sai thứ tự.** Nguyên nhân: đổ `in` sang `out` cả khi `out` chưa rỗng. Sửa: chỉ đổ khi `out` rỗng (Implement Queue using Stacks).

## Tự kiểm tra {#self-check}

```quiz
q: Đề cho string gồm `(`, `)` và chữ cái, hỏi xoá ít nhất bao nhiêu ký tự để ngoặc hợp lệ. Stack nên chứa gì?
- Các chữ cái đã đọc
- Index của các `(` chưa được đóng *
- Tổng số `(` trừ số `)`
why: Cần biết **ký tự nào** bị xoá, nên giữ index; `(` còn trong stack lúc hết string và `)` gặp stack rỗng là các ký tự phải xoá.
q: Bất biến của template Valid Parentheses trước bước `i` là gì?
- Stack chứa mọi ký tự của `s[0..i-1]`
- Stack từ bottom lên top bằng `s[0..i-1]` sau khi xoá hết cặp khớp sát nhau *
- Số ký tự mở bằng số ký tự đóng trong `s[0..i-1]`
why: Phần còn lại sau khi xoá hết cặp khớp chỉ gồm ký tự mở; ký tự đóng tiếp theo chỉ có thể khớp với ký tự mở cuối cùng, tức top.
q: Trong RPN, gặp `-` thì lần pop đầu ra `b`, lần sau ra `a`. Push gì?
- `b - a`
- `a - b` *
- `abs(a - b)`
why: `b` vào stack sau nên là operand bên phải: `7 2 -` là 7 − 2.
q: Queue from Two Stacks: một lần `pop` có thể tốn O(n). Vì sao m thao tác vẫn chỉ tốn O(m)?
- Vì `ArrayDeque` chạy nhanh
- Mỗi phần tử chỉ được đổ từ `in` sang `out` nhiều nhất một lần *
- Vì người ta ít khi gọi `pop`
why: Mỗi phần tử chịu đúng bốn thao tác stack trong đời của nó, nên tổng chi phí tỉ lệ với số phần tử: amortized O(1) mỗi thao tác.
q: Đề cho mảng nhiệt độ, hỏi mỗi ngày phải chờ bao lâu mới có ngày ấm hơn. Đây là dạng nào?
- Bracket Matching
- Undo / History
- Monotonic Stack, pattern khác *
why: Pop vì so giá trị (ngày ấm hơn), không vì khớp cặp hay huỷ thao tác: đó là Monotonic Stack.
```

# Thực hành {#practice}

## Bài mẫu: Valid Parentheses {#worked-example}

**Phân tích đề.** Input là string ngoặc ba loại, độ dài tới 10⁴; output đúng/sai. Đề nhấn mạnh "đóng bằng **cùng loại**" và "đóng **đúng thứ tự**": ngoặc mở sau phải đóng trước, đúng LIFO.

**Chọn dạng.** Cặp mở/đóng lồng nhau: Bracket Matching, dùng nguyên template.

**Dry run** với `"([]{()})"`:

```text
i  c  việc làm                 stack (bottom → top)
0  (  mở: push                 (
1  [  mở: push                 ( [
2  ]  đóng, top [ khớp: pop    (
3  {  mở: push                 ( {
4  (  mở: push                 ( { (
5  )  đóng, top ( khớp: pop    ( {
6  }  đóng, top { khớp: pop    (
7  )  đóng, top ( khớp: pop    (rỗng)

hết string, stack rỗng → true
```

Với `"([)]"`:

```text
i  c  việc làm                 stack (bottom → top)
0  (  mở: push                 (
1  [  mở: push                 ( [
2  )  đóng, top [ khác loại    → false, dừng
```

Ở bước 2, nếu `)` đóng cái `(` ở bottom thì `[` nằm giữa bị cắt ngang: đúng lý do bất biến chỉ cho phép khớp với top.

**Code.** Một cách viết gọn hơn: gặp ký tự mở thì push **ký tự đóng mong đợi**, gặp ký tự đóng thì chỉ cần so bằng.

```java
boolean isValid(String s) {
    if (s.length() % 2 == 1) return false;           // odd length can never balance
    Deque<Character> stack = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (c == '(') stack.push(')');               // remember the closer we expect
        else if (c == '[') stack.push(']');
        else if (c == '{') stack.push('}');
        else if (stack.isEmpty() || stack.pop() != c) return false;
    }
    return stack.isEmpty();
}
```

**Độ phức tạp.** Θ(n) time, O(n) space; dòng kiểm tra độ dài lẻ chỉ là cắt sớm, không đổi bậc.

**Edge case.**

- `")"`: stack rỗng khi gặp ký tự đóng → `false`.
- `"(("`: hết string còn hai ký tự mở → `false`.
- `"(]"`: khác loại → `false`.
- 10⁴ ký tự `(`: stack chứa 10⁴ phần tử, vẫn O(n); không có đệ quy nên không lo StackOverflowError.

## Luyện template {#template-drill}

```parsons
title: Valid Parentheses (unmatched openers on a stack)
---
boolean isValid(String s) {
    Deque<Character> stack = new ArrayDeque<>();
    for (int i = 0; i < s.length(); i++) {
        char c = s.charAt(i);
        if (c == '(' || c == '[' || c == '{') {
            stack.push(c);                             // @key
        } else {
            if (stack.isEmpty()) return false;         // @key
            char open = stack.pop();
            if (open != pairOf(c)) return false;       // @key
        }
    }
    return stack.isEmpty();                            // @key
}

char pairOf(char close) {
    return close == ')' ? '(' : close == ']' ? '[' : '{';
}
```

## Tài liệu tham khảo {#references}

- CLRS (Cormen, Leiserson, Rivest, Stein), Introduction to Algorithms, 3rd ed., chương 10 "Elementary Data Structures", mục 10.1 "Stacks and queues"; chương 17 "Amortized Analysis" cho lập luận amortized của dynamic array và của queue từ hai stack.
- Sedgewick, Wayne, Algorithms, 4th ed., mục 1.3 "Bags, Queues, and Stacks": cài stack bằng array và linked list, thuật toán hai stack của Dijkstra để tính biểu thức.
- cp-algorithms: [Expression parsing](https://cp-algorithms.com/string/expression_parsing.html), [Balanced bracket sequences](https://cp-algorithms.com/combinatorics/bracket_sequences.html).
- [Tech Interview Handbook: Stack](https://www.techinterviewhandbook.org/algorithms/stack/)
- [VisuAlgo: Linked List, Stack, Queue, Deque](https://visualgo.net/en/list)
- [Java 21: ArrayDeque](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayDeque.html)
