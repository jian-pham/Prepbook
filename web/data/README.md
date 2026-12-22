# Gợi ý theo module

Đây không phải nội dung chính của app: những gì bạn học nằm trong notebook do bạn tự viết.
Thư mục này chứa **gợi ý**, chia theo module, mỗi module gắn với một chủ đề. Trang chủ đề hiện gợi ý của mọi module gắn với nó:

- bấm **Thêm** thì một mục thành pattern trống của bạn;
- bài và tài liệu của mục hiện ở trang pattern, chỉ thêm khi bạn bấm;
- link bài bạn dán vào (Hộp thu, ô thêm bài) được nhận ra: lấy sẵn tên và mức;
- module `dsa` còn là nguồn để chuyển tiến độ của bản cũ (lần đầu mở bản mới, hoặc nút **Nhập dữ liệu**).

## Cấu trúc

```text
data/
  README.md
  dsa/                              1 module = 1 thư mục
    module.json                     gắn với chủ đề nào, tên hiện trên khung gợi ý
    00-language-fundamentals.json   1 file = 1 giai đoạn
    01-core-thinking.json
    ...
    lessons/                        bài giảng, 1 file Markdown cho 1 mục và 1 ngôn ngữ
      p1-window.vi.md
      p2-queue.en.md
    compare/                        trang so sánh các pattern dễ nhầm, 1 file cho 1 trang và 1 ngôn ngữ
      sliding-window-vs-prefix-sum.vi.md
  java/                             module sau này, cùng cách đặt
    module.json
    01-collections.json
```

## Quy tắc đặt tên

| Cái gì                | Quy tắc                                                                    | Ví dụ                              |
| --------------------- | -------------------------------------------------------------------------- | ---------------------------------- |
| Thư mục module        | Tiếng Anh, chữ thường, kebab-case                                          | `dsa`, `java`, `system-design`     |
| File giai đoạn        | `NN-ten.json`: 2 chữ số thứ tự, rồi tên tiếng Anh kebab-case               | `01-core-thinking.json`            |
| `id` giai đoạn và mục | Chữ thường kebab-case, **không trùng trong cả `data/`**, kể cả khác module | `java-collections`, `java-hashmap` |
| File bài giảng        | `lessons/<id của mục>.<ngôn ngữ>.md`, ngôn ngữ là `vi` hoặc `en`           | `lessons/p1-window.vi.md`          |
| File trang so sánh    | `compare/<id>.<ngôn ngữ>.md`; `id` kebab-case, không trùng giữa các module | `compare/bfs-vs-dfs.vi.md`         |

- Thứ tự giai đoạn lấy theo số đầu tên file, không khai báo ở đâu khác. Hai file trong một module không được trùng số.
  Muốn chèn giữa thì đổi số các file sau: đổi tên file không ảnh hưởng gì, vì `id` nằm trong file.
- Module xếp theo tên thư mục.
- File JSON phải nằm đúng `data/<module>/<file>.json`, file `.md` đúng `data/<module>/lessons/<file>.md` hoặc `data/<module>/compare/<file>.md` (trừ `data/README.md` này), không để file lẻ ở ngoài hay lồng thư mục.

App kiểm tra hết các quy tắc trên lúc nạp: sai thì báo tên file và chỗ sai.

## `id`: đặt 1 lần rồi đừng đổi

Pattern tạo từ một mục giữ `id` của mục (`pt_<id>`), giai đoạn cũng vậy (`ph_<id>`).
Nhờ đó trang pattern biết lấy gợi ý ở đâu, và 2 máy cùng thêm 1 mục thì ra 1 pattern. Đổi `id` là mất liên kết với thứ bạn đã thêm.

- Module mới: `id` bắt đầu bằng tên module để khỏi trùng, ví dụ `java-collections`, `java-hashmap`.
- Module `dsa` giữ `id` cũ (`p0`, `p0-lang`, ...) vì notebook và tiến độ bản cũ đã dùng chúng. Mục mới của `dsa` đặt `p<số giai đoạn>-<tên>`, ví dụ `p2-fast-slow`.
  Số đó là giai đoạn lúc tạo mục: chuyển mục sang giai đoạn khác thì giữ nguyên `id` (`p5-trie` giờ nằm ở giai đoạn 3).
- Đừng đổi tên thư mục `dsa`: code tìm tiến độ bản cũ theo tên này (`LEGACY_MODULE` trong `src/progress/legacy.ts`).

## module.json

```json
{
  "topic": "t_java",
  "title": { "vi": "Java Core cơ bản", "en": "Java Core basics" }
}
```

| Trường  | Ý nghĩa                                                                                                                                                        |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `topic` | Chủ đề hiện module này. Phải là 1 chủ đề mặc định (id cố định, xem `src/notebook/templates.ts`): `t_dsa`, `t_java`, `t_db`, `t_sd`, `t_spring`, `t_behavioral` |
| `title` | Tên module, hiện trên khung gợi ý: "Gợi ý: _title_". Nên ngắn (2–4 chữ) vì khung hẹp                                                                           |

Nhiều module cùng gắn 1 chủ đề thì trang chủ đề hiện nhiều khung gợi ý.

## File giai đoạn

```json
{
  "id": "java-collections",
  "name": { "vi": "Giai đoạn 1 · Collections", "en": "Phase 1 · Collections" },
  "items": [
    {
      "id": "java-hashmap",
      "title": { "vi": "HashMap hoạt động thế nào", "en": "How HashMap works" },
      "priority": "important",
      "requires": ["p1-hashing"],
      "minutes": 120,
      "problems": [
        { "title": "Design HashMap", "url": "https://leetcode.com/problems/design-hashmap/", "level": "Easy" }
      ],
      "resources": [
        { "type": "docs", "title": "HashMap (Java SE 21)", "url": "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html" }
      ],
      "notes": {
        "what": { "vi": ["Bảng băm: mảng các bucket, ..."], "en": ["A hash table: an array of buckets, ..."] }
      }
    }
  ]
}
```

| Trường      | Ý nghĩa                                                                                                                                                                                 |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`        | Id giai đoạn                                                                                                                                                                            |
| `name`      | Tên giai đoạn, thành tên giai đoạn trong notebook khi thêm mục đầu tiên của nó                                                                                                          |
| `items`     | Các mục. Mỗi mục có `id`, `title` (thành tên pattern khi được thêm), và `problems`, `resources` nếu có                                                                                  |
| `priority`  | Ưu tiên khi phỏng vấn: `must`, `important` hoặc `optional` (không ghi là chưa xếp loại), xem phần dưới                                                                                  |
| `requires`  | Các mục cần học trước (`id` của mục trong `data/`; mục cùng module phải nằm trước), xem phần dưới                                                                                       |
| `minutes`   | Số phút ước lượng để tới mức "Nắm được", xem phần dưới                                                                                                                                  |
| `problems`  | Bài gợi ý: `{ "title", "url", "level", "guides" }`. `level`: `Easy` / `Medium` / `Hard` (HackerRank có thêm `Advanced`, `Expert`). Mục không có bài nào thành pattern "lý thuyết thuần" |
| `resources` | Tài liệu gợi ý: `{ "type", "title", "url" }`. `type`: `article`, `video`, `course`, `docs`, `book`, `visual`, `practice`                                                                |
| `lesson`    | **Không viết ở đây.** Bài giảng nằm trong `lessons/<id>.<ngôn ngữ>.md`, xem phần dưới. Mục còn trường này thì app báo lỗi                                                               |
| `guide`     | Giải thích riêng cho từng bước của Lộ trình học (Nhận diện, Ý tưởng, Template, Bẫy), xem phần dưới                                                                                      |
| `quiz`      | Câu hỏi trắc nghiệm luyện nhận diện, xem phần dưới                                                                                                                                      |
| `notes`     | Lý thuyết mẫu cho các mục ghi chú của pattern, xem phần dưới                                                                                                                            |

Chỉ có các trường này, và trường nào cũng được app đọc. Gõ sai tên trường hay thêm trường lạ thì app báo lỗi, không bỏ qua.
URL phải là http(s). Tên là văn bản thuần; chỉ `guide`, `notes` và file bài giảng dùng Markdown.

Cùng 1 link bài ở nhiều mục (kể cả khác module) vẫn là 1 bài trong notebook (khớp theo link, bỏ qua `www.`, dấu `/` cuối và phần sau tên bài của LeetCode).

## Viết tiếng Việt: thuật ngữ giữ tiếng Anh

Câu viết bằng tiếng Việt, còn **thuật ngữ kỹ thuật giữ nguyên tiếng Anh**, đúng như trong đề LeetCode, tag, lời giải và lúc phỏng vấn. Đề bài viết "sorted array", "subarray", "in-place"; ghi chú dịch thành "mảng đã sắp xếp", "đoạn con", "tại chỗ" thì người đọc phải dịch ngược lại mới nhận ra trong đề, và nhiều từ dịch còn khó hiểu hơn từ gốc.

- Không kèm bản dịch trong ngoặc ("Two Pointers (hai con trỏ)"). Lần đầu gặp một thuật ngữ người mới có thể chưa biết, giải thích nghĩa của nó bằng lời thường: "subarray: một đoạn **liên tiếp** của array".
- Giữ tiếng Việt cho lời giải thích và các từ thường: phần tử, số, bước, biến, hàm, vòng `for`, tổng, dấu hiệu.
- Tên dạng của một pattern cũng giữ tiếng Anh: Opposite Direction, Same Direction, Fast & Slow.
- Áp dụng cho mọi chữ tiếng Việt trong `data/`: `title`, bài giảng, `guide`, `quiz`, `notes`, cả comment và bảng chạy tay trong khối code.

| Viết                                                                                       | Không viết                                                       |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| array, string, sorted / unsorted, index, in-place, duplicate                               | mảng, chuỗi, đã sắp xếp, vị trí, tại chỗ, trùng                  |
| subarray, substring, subsequence, subset, permutation, combination, prefix, suffix         | đoạn con, chuỗi con, dãy con, tập con, hoán vị, tổ hợp, tiền tố  |
| Two Pointers, pointer, Sliding Window, window, expand / shrink                             | hai con trỏ, con trỏ, cửa sổ trượt, nới rộng / co cửa sổ         |
| brute force, time / space complexity, extra space, constraints, edge case, dry run         | vét cạn, độ phức tạp, bộ nhớ thêm, giới hạn, trường hợp biên     |
| stack, queue, deque, heap, min-heap, priority queue, hash map, hash set, linked list, node | ngăn xếp, hàng đợi, đống, bảng băm, danh sách liên kết, nút      |
| tree, binary tree, BST, root, leaf, parent, child, subtree, level, depth, height           | cây, cây nhị phân, gốc, lá, cha, con, cây con, tầng, độ sâu      |
| graph, vertex, edge, neighbor, adjacency list, directed / undirected, weight, cycle        | đồ thị, đỉnh, cạnh, láng giềng, danh sách kề, trọng số, chu trình |
| connected component, shortest path, in-degree, spanning tree, grid, cell, matrix, interval | thành phần liên thông, đường đi ngắn nhất, bậc vào, lưới, khoảng |
| recursion, base case, backtracking, greedy, divide and conquer, Binary Search              | đệ quy, điều kiện dừng, quay lui, tham lam, chia để trị          |
| DP, state, transition, memoization, invariant, monotonic, median, overflow                 | quy hoạch động, trạng thái, chuyển trạng thái, bất biến, đơn điệu |
| prime, GCD, modulo, fast power, modular inverse                                            | số nguyên tố, ước chung lớn nhất, đồng dư, lũy thừa nhanh        |
| Template                                                                                   | khung code, khuôn                                                |

## Bài giảng (`lessons/`)

Bài giảng là bước đầu của Lộ trình học ("Hiểu pattern"): đọc để hiểu, trước khi viết lại Nhận diện, Ý tưởng, Template bằng lời của mình. App chỉ hiện nó, không chép vào notebook, nên sửa ở đây là thấy ngay.

Mỗi bài giảng là một file Markdown riêng, không viết trong JSON:

```text
data/dsa/lessons/p1-window.vi.md    bài giảng tiếng Việt của mục p1-window
data/dsa/lessons/p2-queue.en.md     bản tiếng Anh của mục p2-queue (không bắt buộc)
```

- Tên file là `<id của mục>.<ngôn ngữ>.md`, ngôn ngữ `vi` hoặc `en`. File nằm trong `lessons/` của **đúng module chứa mục đó**.
- Thiếu file `en` thì bản tiếng Anh hiện bản tiếng Việt.
- Viết Markdown như mọi file `.md`: xuống dòng thật, không cần mảng các dòng hay escape dấu `"`.
- Bài giảng từng viết trong JSON (trường `lesson`, mảng các dòng); bản đó còn trong git ở commit `17b3fcc`. Mục nào còn trường `lesson` thì app báo lỗi và chỉ ra file cần chuyển sang.

App kiểm tra lúc nạp, sai thì báo tên file: file đặt sai chỗ, tên sai dạng, `id` không phải một mục của module đó, file rỗng.

### Đọc từng bước

App chia bài giảng thành các bước theo tiêu đề `## `: mỗi `## ` mở một bước, chữ đứng trước `## ` đầu tiên thuộc bước 1. Người đọc đi từng bước (danh sách các bước, Bước trước / Bước sau) hoặc bấm **Đọc liền một trang**. Vì vậy:

- Mỗi `## ` là một ý trọn vẹn, đọc trong vài phút. Tiêu đề ngắn, vì nó hiện trong danh sách các bước.
- Ý nhỏ bên trong một bước dùng `### `: không tách thành bước mới.
- `## ` nằm trong khối code không mở bước mới.
- Bài không có `## ` nào thì hiện liền một trang.

### Khuôn: lý thuyết rồi thực hành

Viết như giáo trình cho người biết lập trình (Java) nhưng chưa biết pattern: định nghĩa trước khi dùng, câu ngắn, chính xác, không nói chuyện phiếm. Mọi bài giảng của một pattern DSA theo đúng khung dưới đây (quyết định ngày 2026-11-16), để bài nào cũng đọc giống nhau và **tách rõ lý thuyết với thực hành**. Tiêu đề cấp 1 (`#`) chia hai phần, mỗi tiêu đề cấp 2 (`##`) là một bước của trình đọc; `id` trong `{#...}` cố định, đừng đổi.

```text
# Lý thuyết {#theory}
## Bài toán {#problem}
## Ý tưởng {#idea}
## Thuật toán {#algorithm}
## Tính đúng đắn {#correctness}
## Độ phức tạp {#complexity}
## Các dạng {#variants}
### <tên dạng> {#<id của dạng>}      mỗi dạng trong `variants` một mục, đúng thứ tự
## Nhận diện và phân biệt {#recognition}
## Lỗi thường gặp {#pitfalls}
## Tự kiểm tra {#self-check}
# Thực hành {#practice}
## Bài mẫu: <tên bài> {#worked-example}
## Luyện template {#template-drill}
## Tài liệu tham khảo {#references}
```

| Mục | Nội dung bắt buộc |
| --- | --- |
| Bài toán | Phát biểu tổng quát và chính xác: input, output, ràng buộc, ký hiệu dùng suốt bài (`n`, `a[0..n-1]`, `[l, r]`...). Một ví dụ nhỏ có đáp án. |
| Ý tưởng | Brute force và độ phức tạp của nó; phần tính toán bị lặp lại hay bị thừa; **quan sát then chốt** (key observation) cho phép bỏ phần đó. Một ví dụ cụ thể, kèm khối `viz` nếu có scene. |
| Thuật toán | Các bước đánh số, rồi template Java chuẩn (comment tiếng Anh), tên biến khớp phần Bài toán. |
| Tính đúng đắn | Phát biểu **bất biến** (invariant) chính xác; chứng minh ngắn theo ba ý khởi tạo, duy trì, kết thúc; vì sao không bỏ sót đáp án. Greedy: exchange argument. DP: định nghĩa trạng thái, công thức truy hồi, thứ tự tính, base case. |
| Độ phức tạp | Time và space có lập luận (đếm số lần mỗi phần tử được xử lý; amortized khi cần), bảng so sánh với brute force. |
| Các dạng | Mỗi dạng: dấu hiệu trong đề, **chỉ những dòng khác** so với template gốc, một ví dụ ngắn, khối `viz` nếu có. |
| Nhận diện và phân biệt | Bảng "dấu hiệu trong đề → kết luận"; bảng so sánh với 1–2 pattern dễ nhầm: khi nào dùng cái nào, vì sao cái kia sai. |
| Lỗi thường gặp | Mỗi lỗi: triệu chứng → nguyên nhân → cách sửa, kèm tên bài hay gặp. |
| Tự kiểm tra | Một khối `quiz` 4–6 câu: nhận diện, bất biến, độ phức tạp, phân biệt các dạng; câu nào cũng có `why`. |
| Bài mẫu | Một bài giải trọn vẹn: phân tích đề → chọn dạng → dry run (bảng `text` hoặc `viz`) → code → độ phức tạp → edge case. Là bài `role: "example"` của dạng đầu tiên. |
| Luyện template | Một khối `parsons` với template của pattern, 2–4 dòng then chốt đánh dấu `// @key`. |
| Tài liệu tham khảo | Chỉ nguồn có thật, ghi rõ chương hay mục: CLRS (3rd ed.) tên chương, Sedgewick _Algorithms_ (4th ed.), bài trên cp-algorithms.com (kèm link), tài liệu đã có trong `resources`. Không bịa số trang. |

- Danh sách bài luyện **không** viết trong bài giảng: app tự xếp bậc thang bài cho từng dạng từ `variants` và `problems`.
- Pattern chỉ có lý thuyết (`p0-lang`, `p1-bigo`...) bỏ các mục không hợp (Các dạng, Bài mẫu, Luyện template) nhưng giữ thứ tự các mục còn lại.
- Bảng dry run trong khối `text`: cột thẳng hàng, mỗi dòng một bước, ghi giá trị các biến và quyết định ở bước đó.
- Nhãn đầu đoạn: một đoạn mở bằng chữ đậm ngắn kết thúc bằng dấu chấm hoặc hai chấm (`**Ví dụ.** ...`, `**Dấu hiệu:** ...`, tối đa 32 ký tự) được app hiện thành nhãn nhỏ viết hoa phía trên đoạn. Dùng cho các ý lặp lại trong mỗi mục (Dấu hiệu, Khác template, Ví dụ, Độ phức tạp); câu có chữ đậm dài hơn thì vẫn hiện liền trong câu.
- Cấp tiêu đề: `##` cho bước, `###` cho mục con (mỗi dạng), `####` cho nhãn nhỏ. Đừng nhảy cấp (từ `##` xuống thẳng `####`).

### Khuôn cho các chủ đề khác DSA

Cùng tinh thần (giáo trình, hai phần lý thuyết và thực hành, id cố định), mục theo loại chủ đề của module (quyết định ngày 2026-11-17). Viết cho người đã đi làm backend vài năm, nhắm phỏng vấn Senior: đi vào cơ chế bên trong, đánh đổi và lỗi khi chạy thật, không dừng ở định nghĩa.

**`concept`** (Java Core, Spring Boot, Database & SQL):

```text
# Lý thuyết {#theory}
## Vấn đề và định nghĩa {#concept}
## Cơ chế hoạt động {#mechanism}
## Khi nào dùng, khi nào không {#when}
## Đánh đổi và giới hạn {#tradeoffs}
## Lỗi thường gặp {#pitfalls}
## Câu hỏi phỏng vấn {#interview}
## Tự kiểm tra {#self-check}
# Thực hành {#practice}
## Ví dụ thực tế {#worked-example}
## Bài tập {#exercises}
## Tài liệu tham khảo {#references}
```

| Mục | Nội dung bắt buộc |
| --- | --- |
| Vấn đề và định nghĩa | Vấn đề nó giải quyết, định nghĩa chính xác, thuật ngữ dùng suốt bài. |
| Cơ chế hoạt động | Bên trong chạy thế nào (cấu trúc dữ liệu, luồng gọi, vòng đời), sơ đồ khối `text` khi giúp được, code Java / SQL / cấu hình ngắn. |
| Khi nào dùng, khi nào không | Tình huống nên dùng, tình huống không, bảng so sánh với lựa chọn thay thế. |
| Đánh đổi và giới hạn | Hiệu năng, bộ nhớ, tính nhất quán, độ phức tạp vận hành; con số cụ thể khi có. |
| Lỗi thường gặp | Mỗi lỗi: triệu chứng → nguyên nhân → cách sửa (lỗi chạy thật trên production, không chỉ lỗi cú pháp). |
| Câu hỏi phỏng vấn | 5–8 câu hay gặp ở vòng Senior, mỗi câu kèm ý chính của câu trả lời tốt và 1–2 câu hỏi nối tiếp interviewer hay hỏi. |
| Tự kiểm tra | Một khối `quiz` 4–6 câu, câu nào cũng có `why`. |
| Ví dụ thực tế | Một tình huống backend thật giải trọn vẹn (code hoặc SQL đã chạy thử, kết quả đúng như bài viết). |
| Bài tập | 3–5 bài tự làm: viết code, đọc execution plan, tìm lỗi trong một đoạn code, chọn cấu hình; mỗi bài có tiêu chí "làm đúng là thế nào". |
| Tài liệu tham khảo | Chỉ nguồn có thật (tài liệu chính thức, JLS/JEP, sách ghi tên chương), link đã kiểm tra mở được. |

**`design`** (System Design):

```text
# Lý thuyết {#theory}
## Vấn đề và yêu cầu {#requirements}
## Ước lượng {#estimates}
## Thiết kế tổng thể {#design}
## Đi sâu {#deep-dive}
## Đánh đổi {#tradeoffs}
## Lỗi thường gặp {#pitfalls}
## Câu hỏi phỏng vấn {#interview}
## Tự kiểm tra {#self-check}
# Thực hành {#practice}
## Bài tập thiết kế {#design-exercise}
## Tài liệu tham khảo {#references}
```

Với một building block (cache, Kafka, rate limiter...), "Vấn đề và yêu cầu" là vấn đề nó giải quyết, "Ước lượng" là các con số cần nhớ, "Đi sâu" là cơ chế bên trong và cách hỏng. Với một case study, đi đúng trình tự một buổi phỏng vấn. "Bài tập thiết kế" là một đề tự làm có bấm giờ, các bước gợi ý và dàn ý đáp án mẫu để tự so.

**`story`** (Hành vi):

```text
# Lý thuyết {#theory}
## Câu hỏi này kiểm tra gì {#assess}
## Khung trả lời {#structure}
## Câu trả lời mẫu {#sample}
## Lỗi thường gặp {#pitfalls}
## Câu hỏi nối tiếp {#follow-ups}
## Tự kiểm tra {#self-check}
# Thực hành {#practice}
## Viết câu chuyện của bạn {#your-story}
## Tài liệu tham khảo {#references}
```

Câu trả lời mẫu là chuyện chung chung (không phải chuyện của người học), viết tiếng Anh vì phỏng vấn có thể bằng tiếng Anh, kèm ghi chú tiếng Việt vì sao nó tốt. Chuyện thật của người học viết trong notebook, **không** viết vào `data/`.

### Tiêu đề có id: `{#id}`

Thêm `{#id}` vào cuối một tiêu đề (cấp nào cũng được) để app mở thẳng tới đoạn đó:

```markdown
## Các dạng thường gặp

### Window ngắn nhất {#shortest}
```

- App hiện "Window ngắn nhất", không hiện `{#shortest}`. `id` viết chữ thường kebab-case; sai dạng thì app hiện nguyên chữ để bạn thấy mà sửa.
- Dùng cho dạng bài: phần giảng của một dạng (`variants` trong file giai đoạn) đặt dưới tiêu đề mang **đúng `id` của dạng đó**. Từ một dạng, app mở bước chứa tiêu đề ấy và cuộn tới nó.
- Trong một bài giảng, mỗi `id` chỉ dùng một lần.

### Khối tương tác: `viz` và `quiz`

Khối code có tên ngôn ngữ `viz`, `quiz` hoặc `parsons` không hiện thành code mà thành một khối tương tác. Tên khác (`java`, `text`, ...) vẫn là code như cũ. Khối viết sai thì app hiện một ô báo lỗi ngay chỗ đó; phần còn lại của bài vẫn hiện.

**`viz`**: animation chạy thuật toán từng bước, mỗi bước có hình, câu giải thích và dòng code đang chạy. Mỗi dòng là `tên: giá trị`:

````markdown
```viz
scene: sliding-window-longest
input: abcbdab
predict: true
```
````

| Dòng       | Ý nghĩa                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------- |
| `scene:`   | `id` của scene. Danh sách scene nằm trong `src/viz/scenes`, mỗi scene là một tracer TypeScript |
| `input:`   | Input scene chạy lúc mở, viết theo dạng scene đó nhận (string, array `2 1 5 1 3 2`, ...)       |
| `predict:` | `true`: tới bước quan trọng, player dừng lại hỏi người đọc đoán trước khi cho xem              |

Scene có thể nhận thêm dòng riêng của nó (ví dụ `k: 3` cho window dài k). Dòng nào bắt buộc, giá trị nào hợp lệ do scene quyết định: xem file scene trong `src/viz/scenes`.

Các scene hiện có. Tham số luôn là **số nguyên** trong khoảng ghi ở cột cuối (viết `order: 2`, không viết `order: in`); không ghi thì scene dùng giá trị mặc định. Số trong input cách nhau bằng dấu phẩy hoặc dấu cách đều được.

| `scene:` | `input:` (dạng, mặc định) | Tham số (mặc định, khoảng) |
| --- | --- | --- |
| `sliding-window-longest` | một string không dấu cách: `abcbdab` | không có |
| `sliding-window-shortest` | số nguyên dương: `1, 2, 4, 3, 1, 5` | `target` (7, 1..999) |
| `sliding-window-fixed` | số nguyên: `2, 1, 5, 1, 3, 2` | `k` (3, 1..12) |
| `two-pointers-opposite` | số nguyên sorted tăng dần: `1, 2, 4, 7, 11, 15` | `target` (15, -999..999) |
| `two-pointers-same` | số nguyên sorted, có thể lặp: `1, 1, 2, 3, 3` | không có |
| `hashmap-complement` | số nguyên: `8, 5, 11, 6, 3, 4` | `target` (10, -999..999) |
| `prefix-sum-count` | số nguyên: `1, 2, -1, 2, 1` | `k` (3, -999..999) |
| `binary-search-lower-bound` | số nguyên sorted: `1, 3, 5, 7, 9, 11, 13` | `target` (8, -999..999) |
| `stack-brackets` | string chỉ gồm `( ) [ ] { }`: `([]{()})` | không có |
| `monotonic-stack` | số nguyên: `73, 74, 75, 71, 69, 72, 76, 73` | không có |
| `linked-list-reverse` | giá trị các node: `1, 2, 3, 4, 5` | không có |
| `fast-slow-cycle` | giá trị các node: `1, 2, 3, 4, 5, 6, 7` | `pos` (2, -1..7; -1 là không có cycle) |
| `queue-bfs-grid` | các hàng cách nhau bằng `/`, `S` đầu, `E` đích, `.` trống, `#` tường: `S..#./##.#./...../.###E` | không có |
| `matrix-spiral` | các hàng cách nhau bằng `/`: `1 2 3 4 / 5 6 7 8 / 9 10 11 12` | không có |
| `tree-dfs-order` | binary tree theo level order như LeetCode, `null` cho chỗ trống: `3 9 20 null null 15 7` (tối đa 15 node, cao tối đa 4 edge) | `order` (2; 1 pre-order, 2 in-order, 3 post-order) |
| `tree-bfs-levels` | level order: `3 9 20 null null 15 7` | không có |
| `bst-search` | level order của một BST, không duplicate: `8 3 10 1 6 null 14` | `x` (7, -99..99): search x, chưa có thì insert |
| `tree-bottom-up` | level order: `3 9 20 null null 15 7` | không có |
| `heap-top-k` | số nguyên, tối đa 9 số: `3, 2, 1, 5, 6, 4` | `k` (2, 1..5, không quá số phần tử) |
| `two-heaps-median` | stream số nguyên, tối đa 9 số: `5, 15, 1, 3` | không có |
| `kway-merge` | các array sorted cách nhau bằng `\|` (tối đa 4 array, mỗi array 5 số, tổng 12): `1 4 5 \| 1 3 4 \| 2 6` | không có |
| `recursion-subsets` | 1–4 số khác nhau: `1, 2, 3` | không có |
| `trie-insert-search` | các từ chữ thường để insert, rồi `?` và một từ để tìm: `app apple bat ? appl` (tối đa 5 từ, mỗi từ 6 chữ) | không có |
| `graph-bfs` | các edge undirected `u-v` cách nhau bằng dấu cách, node 0–9, tối đa 12 edge: `0-1 0-2 1-3 2-3 3-4` | `start` (0, 0..9, phải là một node có trong input) |
| `graph-dfs` | như `graph-bfs`: `0-1 0-2 1-3 2-3 3-4` | `start` (0, 0..9) |
| `grid-flood-fill` | Number of Islands: các hàng `1` (đất) và `0` (nước) cách nhau bằng `/`, tối đa 6×8: `11000/11000/00100/00011` | không có |
| `topo-sort-kahn` | các edge directed `u>v` (u phải đứng trước v): `0>1 0>2 1>3 2>3`. Có cycle thì scene chỉ ra các node bị kẹt | không có |
| `union-find` | các cặp union `a-b` (tối đa 10), thêm `a?b` để hỏi a, b có cùng nhóm không (tối đa 4; không ghi thì scene tự hỏi hai câu): `0-1 2-3 1-3 4-5` | không có |
| `dijkstra` | các edge undirected có weight `u-v:w`, weight 0–999: `0-1:4 0-2:1 2-1:2 1-3:1 2-3:5` | `start` (0, 0..9) |
| `dp-1d` | House Robber, tiền mỗi nhà (0–999, tối đa 10 nhà): `2 7 9 3 1` | không có |
| `dp-knapsack-01` | các món `weight:value` (tối đa 5 món, weight 1–12): `1:15 3:20 4:30` | `capacity` (4, 1..12) |
| `dp-lcs` | **cả hai** string trên một dòng `input:`, cách nhau bằng dấu cách (chữ và số, mỗi string tối đa 8 ký tự): `abcde ace`. Không có dòng `a:` / `b:` | không có |
| `dp-lis` | số nguyên, tối đa 10 số: `10 9 2 5 3 7 101 18` | không có |
| `binary-search-answer` | Koko Eating Bananas, số chuối mỗi đống (1–20, tối đa 8 đống): `3 6 7 11` | `h` (8, 1..99, không nhỏ hơn số đống) |
| `kadane` | số nguyên (-99..99, tối đa 12 số): `-2 1 -3 4 -1 2 1 -5 4` | không có |
| `merge-intervals` | các interval `start-end` (0–20, tối đa 8): `1-3 2-6 8-10 15-18` | không có |

**`quiz`**: câu hỏi trắc nghiệm trả lời ngay trong bài, app không lưu kết quả.

````markdown
```quiz
q: Vì sao code có while trong for mà vẫn O(n)?
- Vì while hiếm khi chạy
- Mỗi phần tử vào window 1 lần, ra nhiều nhất 1 lần *
why: left và right chỉ tiến, tổng cộng tối đa 2n bước.
```
````

- Mỗi câu bắt đầu bằng `q:`, rồi các lựa chọn `- ` (ít nhất 2), rồi một dòng `why:` giải thích vì sao đáp án đúng.
- Lựa chọn đúng có ` *` ở cuối (dấu cách rồi `*`), **đúng một** lựa chọn mỗi câu.
- Một khối có nhiều câu: viết tiếp `q:` của câu sau. Dòng trống được bỏ qua; dòng không thuộc ba loại trên là lỗi, app báo số dòng.
- Câu hỏi, lựa chọn và `why` dùng được `code`, **đậm** và link.
- Khác trường `quiz` trong file giai đoạn (luyện nhận diện ở bước Nhận diện): khối này nằm giữa bài giảng, ngay sau phần nó hỏi.

**`parsons`**: luyện viết lại template. Dòng trước `---` là thông số (`title`), sau `---` là code Java đúng thứ tự; dòng then chốt có `// @key` ở cuối (không hiện ra).

````markdown
```parsons
title: Longest window without repeats
---
int left = 0, best = 0;
for (int right = 0; right < s.length(); right++) {
    count[s.charAt(right)]++;                       // @key
    while (count[s.charAt(right)] > 1) {            // @key
        count[s.charAt(left++)]--;                  // @key
    }
    best = Math.max(best, right - left + 1);        // @key
}
return best;
```
````

App cho luyện ba nấc, người đọc chọn (mặc định nấc 1): sắp lại các dòng bị xáo bằng nút lên / xuống, điền các dòng `@key` bị che, rồi tự viết cả đoạn và so từng dòng với bản gốc. Kết quả không được lưu.

- Thông số duy nhất là `title` (không bắt buộc). Dòng trước `---` không có dạng `tên: giá trị`, hoặc tên khác `title`, là lỗi.
- Thiếu `---`, không có code, hay không dòng nào có `// @key` thì app báo lỗi ngay chỗ khối.
- Dòng trống trong code bị bỏ qua; phần thụt lề chung của cả đoạn bị bỏ, tab tính là 4 dấu cách. Thụt lề còn lại hiện nguyên ở nấc 1, nên nó là một gợi ý.
- Khi so (nấc 2 và 3), khoảng trắng và comment `//` cuối dòng không tính: `a+b` khớp với `a + b`.

## Trang so sánh (`compare/`)

Một trang so sánh đặt hai (hoặc nhiều) pattern dễ nhầm cạnh nhau: khi nào dùng cái nào, dấu hiệu trong đề, một bài giải bằng cái đúng kèm phản ví dụ cho cái sai. App hiện nó ở `#/compare/<id>`, thuộc chủ đề của module chứa file; trang pattern (tab "Thẻ & tài liệu", mục "So sánh với") và trang chủ đề (khung "Pattern dễ nhầm") có link tới nó.

```text
data/dsa/compare/sliding-window-vs-prefix-sum.vi.md    bản tiếng Việt
data/dsa/compare/sliding-window-vs-prefix-sum.en.md    bản tiếng Anh (không bắt buộc)
```

- Tên file là `<id của trang>.<ngôn ngữ>.md`. `id` viết chữ thường kebab-case, thường là `<pattern 1>-vs-<pattern 2>`, và **không trùng với trang so sánh nào khác**, kể cả ở module khác (link `#/compare/<id>` không ghi module). Đặt rồi đừng đổi: đổi là hỏng link.
- Thiếu file `en` thì bản tiếng Anh hiện bản tiếng Việt.

File mở đầu bằng một khối `---`, dòng duy nhất trong đó là `items:`, liệt kê `id` của các mục được so sánh, cách nhau dấu phẩy:

```markdown
---
items: p1-window, p1-prefix
---
# Sliding Window vs Prefix Sum

Một đoạn mở đầu: hai pattern giống nhau ở đâu, khác nhau ở câu hỏi nào.

## Tóm tắt
...
```

- `items`: ít nhất 2 mục, không lặp, mỗi `id` là một **mục** có trong `data/` (module nào cũng được, không phải `id` giai đoạn). Bản `vi` và `en` của một trang phải ghi cùng các mục, cùng thứ tự. Thứ tự này là thứ tự các nút pattern trên đầu trang.
- Dòng đầu tiên sau khối `---`, nếu là tiêu đề `#` (hoặc `##`), thành tên trang; không có thì app ghép tên các pattern bằng "vs". Vì vậy mở đầu bằng `# <tên>`, đừng mở đầu bằng `## Tóm tắt`.
- Phần còn lại là Markdown như bài giảng: bảng, khối code, khối `quiz`. App hiện liền một trang, không chia bước.

App kiểm tra lúc nạp, sai thì báo tên file: file đặt sai chỗ, tên sai dạng, thư mục không phải module, thiếu khối `---` hay dòng `items:`, trường lạ trong khối, `id` không phải một mục, mục bị lặp, ít hơn 2 mục, hai ngôn ngữ ghi khác mục, `id` trang trùng với module khác, trang không có chữ nào sau khối `---`.

### Khuôn của một trang so sánh

Giọng văn như bài giảng (giáo trình, câu ngắn, chính xác), thuật ngữ giữ tiếng Anh. Mọi trang theo đúng thứ tự các tiêu đề `##` dưới đây (`src/content/compares.test.ts` kiểm tra thứ tự này, khối `quiz` và tên bài luyện):

| Mục | Nội dung bắt buộc |
| --- | --- |
| `## Tóm tắt` | Bảng so sánh, mỗi pattern một cột, bốn hàng: Dùng khi; Invariant / tính chất then chốt; Time; Space. |
| `## Dấu hiệu phân biệt` | Bảng "dấu hiệu trong đề → chọn gì → vì sao", gồm cả những trường hợp cả hai đều sai (cần pattern thứ ba). |
| `## Một bài, hai cách` | Một bài (`### Bài: <tên>`, đề tóm tắt bằng lời của mình): lời giải bằng pattern đúng (code Java, dry run trong khối `text`, độ phức tạp), rồi pattern kia sai hay chậm ở đâu, với **một input cụ thể** làm phản ví dụ hoặc số đo được. Thêm một đoạn ngắn cho chiều ngược lại nếu có. |
| `## Bài để luyện phân biệt` | 3–4 dòng `- **<tên bài>** (<pattern> · <level>): <vì sao dùng pattern đó>`. Tên bài phải **đúng y** tên một bài trong `problems` của các mục ở `items`. |
| `## Tự kiểm tra` | Một khối `quiz` 4–5 câu: nhận diện, invariant, độ phức tạp, phản ví dụ. |
| `## Tài liệu tham khảo` | Chỉ nguồn có thật: CLRS (3rd ed.) tên chương và mục, bài trên cp-algorithms.com kèm link, tài liệu đã có trong `resources`. Không bịa số trang. |

- Mọi đoạn code và mọi phản ví dụ phải được biên dịch và chạy thật (`javac`, `java`) trước khi viết vào; số đo (số vòng lặp, số lần gọi) ghi đúng số chương trình in ra.
- Mỗi đoạn văn viết trên **một dòng**: hai dòng liền nhau trong một đoạn hiện thành hai dòng.

## Giải thích từng bước (`guide`) và trắc nghiệm (`quiz`)

`guide` có cùng tên mục như `notes` (`recognition`, `idea`, `template`, `pitfalls`). Mỗi bước của Lộ trình học hiện phần giải thích của nó trước, rồi mới tới ghi chú của người dùng. Viết như khi trả lời đúng một câu hỏi hẹp: bảng (dấu hiệu → dạng), các câu hỏi để tự quyết định, brute force và cách tối ưu đặt cạnh nhau, đọc từng dòng code, lỗi hay gặp. Mẫu: `p1-twoptr`.

`quiz` hiện ở bước Nhận diện: mỗi câu `{ "question", "options", "answer", "why" }`, `answer` là vị trí đáp án đúng trong `options` (đếm từ 0), `why` hiện ra sau khi người dùng chọn. App không lưu kết quả: đây là luyện tập, không tính mức.

## Lý thuyết mẫu (`notes`)

Mỗi mục có thể kèm lý thuyết cho từng mục ghi chú của pattern. Thêm mục thành pattern là lý thuyết này được chép vào mục ghi chú cùng tên; người dùng viết lại bằng lời của mình (để nguyên bản mẫu thì app không tính là đã học). Mục ghi chú nào bị xoá trắng thì khung Gợi ý ở trang pattern cho chép lại. Sửa `notes` ở đây không đổi gì trong notebook đã có.

Sửa chữ của `notes` đã có thì chạy `npm run samples:legacy` trước khi commit. Lệnh lưu hash của bản cũ vào `src/notebook/legacy-samples.json`, để bản cũ đã chép vào notebook vẫn được nhận là bản mẫu. Thiếu bước này thì bản cũ bị tính là lời của người dùng, và các bước của Lộ trình học hiện là đã xong dù họ chưa viết gì.

Tên các mục theo loại chủ đề của module (`src/notebook/templates.ts`); dùng sai tên thì app báo lỗi:

| Loại chủ đề                  | Các mục                                                        |
| ---------------------------- | -------------------------------------------------------------- |
| `dsa` (DSA)                  | `recognition`, `idea`, `template`, `pitfalls`                  |
| `concept` (Java, DB, Spring) | `what`, `how`, `when`, `pitfalls`                              |
| `design` (System Design)     | `requirements`, `estimates`, `design`, `deepDive`, `tradeoffs` |
| `story` (Hành vi)            | `situation`, `task`, `action`, `result`, `questions`           |

- Giá trị là Markdown, viết thành mảng các dòng (app nối bằng xuống dòng). App hiện được: đoạn văn, tiêu đề `## `, danh sách `- ` và `1. ` (không lồng nhau), `code`, **đậm**, link, bảng `| a | b |` (dòng thứ hai là `| --- | --- |`), khối code (`text` thì không có số dòng, hợp để vẽ bảng dry run).
- Chữ thì viết `{ "vi": [...], "en": [...] }`. Code (`template`) viết một lần, không chia ngôn ngữ, comment tiếng Anh.
- Template của DSA viết bằng Java. Bẫy (`pitfalls`) ở đây là bẫy hay gặp, ghi kèm tên bài trong ngoặc; bẫy của riêng bạn thì bạn tự ghi thêm.
- Mục chỉ là bộ bài luyện (CSES, AtCoder, Codeforces, contest) thì không cần `notes`.

Lý thuyết của lộ trình cũ đã được viết lại theo từng dạng bài trong `notes`. Bản cũ (mô tả, ý chính, ví dụ, code Python, độ phức tạp, checklist) còn trong git ở commit `52e11c1`.

## Ưu tiên, học trước và thời gian (`priority`, `requires`, `minutes`)

Ba trường này đặt ngay sau `title`, không trường nào bắt buộc. App đọc chúng qua pattern tạo từ mục (`src/notebook/roadmap.ts`), không chép vào notebook: sửa ở đây thì pattern đã thêm cũng đổi theo. Chỉ ghi ở đây, code không giữ danh sách riêng.

### `priority`: ưu tiên khi phỏng vấn

| Giá trị     | Nghĩa                                                                                                                 |
| ----------- | --------------------------------------------------------------------------------------------------------------------- |
| `must`      | Phải biết: buổi phỏng vấn nào cũng hay gặp, học trước hết                                                             |
| `important` | Quan trọng: hay gặp, học sau nhóm `must`                                                                              |
| `optional`  | Có thời gian mới học: mục ghi "tùy chọn", bộ bài luyện (CSES, AtCoder, Codeforces, contest), cả giai đoạn 5 của `dsa` |
| không ghi   | Chưa xếp loại, ví dụ nền tảng ở giai đoạn 0                                                                           |

### `requires`: học trước

Mảng `id` của các mục cần nắm trước, thường 0–2 mục. Chỉ ghi điều kiện **trực tiếp**: Sliding Window ghi Two Pointers và hash map, không ghi thêm Big-O vì Two Pointers đã cần nó.

App kiểm tra lúc nạp, sai thì báo tên file và mục:

- `id` phải là một **mục** có trong `data/` (không phải `id` giai đoạn), ở module nào cũng được.
- Không trỏ vào chính mục đó.
- Mục cùng module phải nằm **trước**: ở giai đoạn trước (số đầu tên file nhỏ hơn), hoặc cùng giai đoạn nhưng đứng trên trong `items`. Mục khác module thì không xét thứ tự.

Vì sao phải nằm trước: phần "học gì tiếp" của trang Hôm nay đi theo roadmap từ trên xuống, lấy pattern đầu tiên chưa tới "Nắm được" mà mọi mục học trước của nó đã tới "Nắm được". Mục học trước luôn nằm trên nên đã được xét trước, lượt đi không bao giờ kẹt vì chờ một mục ở dưới. Muốn đưa một mục lên trên mục nó cần thì đưa cả mục kia lên, hoặc bỏ điều kiện đó.

- Mục học trước chưa được thêm vào notebook (hoặc đã xoá) thì không chặn gì.
- Mục lý thuyết thuần (như `p1-bigo`) tới "Nắm được" khi người dùng tự đánh dấu xong.
- App chưa kiểm tra vòng giữa hai module (mục A của module này cần mục B của module kia, B lại cần A): đừng viết như vậy.

### `minutes`: thời gian ước lượng

Số phút để tới "Nắm được": đọc bài giảng, viết ghi chú bằng lời của mình, giải 3 bài một mình. Chỉ là ước lượng thô, nhưng mọi mục tính theo cùng một công thức để so được với nhau:

1. Mục có bài giảng (file trong `lessons/`) hoặc `notes`: **60 phút** cho phần lý thuyết.
2. Cộng thời gian của **3 bài dễ nhất** trong `problems`, đúng 3 bài Lộ trình học chọn (theo `level`, cùng mức thì theo thứ tự trong file): Easy 20, Medium 40, Hard (cả `Advanced`, `Expert`) 60, bài không ghi `level` 40.
3. Có ít hơn 3 bài thì mỗi bài còn thiếu tính bằng bài khó nhất đang có.

Ví dụ: `p1-twoptr` có bài giảng, 3 bài dễ nhất là Easy, Medium, Medium: 60 + 20 + 40 + 40 = 160 phút. Từ đó:

- Mục lý thuyết thuần (không có bài) là 60 phút.
- Bộ bài luyện không có bài giảng hay `notes` chỉ tính phần bài: `p1-cses` có 5 bài không ghi `level`, 3 × 40 = 120 phút.
- Mục không có bài giảng, `notes` lẫn `problems` (chỉ có link, như `p4-cf`) thì không ghi `minutes`.
- Thêm hay bớt bài làm đổi 3 bài dễ nhất thì tính lại.

Công thức trên dành cho module có bài luyện (`dsa`). Các chủ đề khác không có bài để đếm, nên ước lượng theo độ nặng của mục, mỗi module dùng một thang cho mọi mục của nó:

| Loại chủ đề | Thang |
| --- | --- |
| `concept` (Java, Spring, Database) | 60 mục nhẹ, 90 mục thường, 120–180 mục đi sâu vào cơ chế bên trong |
| `design` (System Design) | 60 một building block, 90–120 một pattern, 120–180 một case study |
| `story` (Hành vi) | 30 mục phương pháp hay câu hỏi ngắn, 45 câu chuyện về người và cách làm việc, 60 câu chuyện kỹ thuật bị hỏi sâu, 90 buổi phỏng vấn thử |

## Thêm một module

1. Tạo thư mục `data/<module>/`.
2. Tạo `module.json` với `topic` và `title`.
3. Mỗi giai đoạn một file `01-<ten>.json`, `02-<ten>.json`, ...; `id` bắt đầu bằng `<module>-`.
4. Bài giảng (nếu có) đặt trong `data/<module>/lessons/`, mỗi mục một file `<id>.vi.md`.
5. Chạy `npm test`, hoặc mở app: sai chỗ nào app báo chỗ đó.

## Hai ngôn ngữ (vi / en)

Mọi trường chữ đều viết được theo 2 cách:

- Chuỗi thường: hiện giống nhau ở mọi ngôn ngữ, ví dụ `"title": "Two Sum"`.
- Theo ngôn ngữ: `"title": { "vi": "Dạng bài Stack", "en": "Stack problems" }`. Thiếu `en` thì app dùng `vi`.

Khi một gợi ý được thêm vào notebook, tên được chép theo ngôn ngữ đang chọn lúc đó; sau đó là chữ của bạn, không đổi theo ngôn ngữ nữa.
Chữ trên nút và nhãn của app nằm trong `src/i18n/locales/`.

## Gợi ý khi bí

Trang của mỗi bài có phần **Bí? Xem gợi ý**, app tự tạo từ link của bài: link lời giải (LeetCode, HackerRank, AtCoder; trang khác thì tìm Google), video trên YouTube, và câu hỏi soạn sẵn để mở Claude hoặc ChatGPT. Nội dung câu hỏi nằm trong `src/i18n/locales/` (key `prompt.hint`, `prompt.explain`).

`guides` của một bài (không bắt buộc) là link hướng dẫn riêng, hiện đầu tiên:

```json
{ "title": "Two Sum", "url": "https://leetcode.com/problems/two-sum/", "level": "Easy",
  "guides": [{ "title": { "vi": "Giải thích bằng hash map", "en": "Hash map walkthrough" }, "url": "https://..." }] }
```

Bài bạn tự thêm cũng có các link này khi link của nó trùng một bài ở đây.

## Sửa và kiểm tra

- Đang chạy `npm run dev`: lưu file JSON hay file bài giảng là trang tự cập nhật.
- Chạy bằng `start.sh`: chạy lại `start.sh` (nó build lại mỗi lần).
- Lúc nạp, app kiểm tra từng file theo `src/content/schema.ts`, các quy tắc đặt tên, `requires` và chỗ đặt bài giảng ở `src/content/load.ts`. `npm test` cũng kiểm tra toàn bộ thư mục này.
- Prettier bỏ qua thư mục này để giữ kiểu viết tay: mỗi bài hay tài liệu nằm trên một dòng.

## Dữ liệu của bạn

Pattern, bài, lần làm, ghi chú và thẻ của bạn không nằm trong các file này: chúng ở trong trình duyệt và trong file `interview-prep-notebook.json` trên Google Drive. Cách đồng bộ xem [README.md](../../README.md).
