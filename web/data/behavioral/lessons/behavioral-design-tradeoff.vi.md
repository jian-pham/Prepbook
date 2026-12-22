# Lý thuyết {#theory}

## Câu hỏi này kiểm tra gì {#assess}

Story trade-off trả lời “Tell me about a technical decision you made and its trade-offs”, “Tell me about a time you chose a simpler solution over a more elegant one”, “Tell me about a decision you'd make differently today”, “How do you decide between building and buying?”. Ở vòng Senior, đây là câu đo **judgement** trực tiếp nhất: mọi Senior đều biết nhiều công nghệ, nhưng điều phân biệt họ là biết chọn cái nào, trong bối cảnh nào, và trả giá gì.

Một trade-off là một lựa chọn mà **phương án nào cũng có cái giá**. Nếu một phương án tốt hơn ở mọi mặt thì không có gì để kể. Interviewer muốn nghe bạn nhìn ra cái giá đó, cân nó với yêu cầu thật của bài toán, chọn, rồi giảm rủi ro của lựa chọn đó.

### Các signal interviewer ghi lại

| Signal | Họ nghe gì trong story |
| --- | --- |
| Phương án thật | 2–3 phương án mà một người hợp lý có thể chọn, không phải phương án bù nhìn |
| Tiêu chí từ yêu cầu | Correctness, latency, chi phí, khả năng vận hành, kỹ năng của team, thời hạn: lấy từ bài toán, không từ sở thích |
| Nói ra cái giá | “We gave up X”, “accepting that…” |
| Hiểu sâu lựa chọn | Biết failure mode của phương án đã chọn và cách giảm rủi ro |
| Thuyết phục và ghi lại | Design doc, review, ADR; ai phản đối và bạn xử lý thế nào |
| Tính thuận nghịch | Phân biệt quyết định khó đảo (cần cẩn thận) với quyết định dễ đảo (nên làm nhanh) |
| Nhìn lại | Quyết định có đứng được không; điều kiện để xem lại; hôm nay có chọn khác không |

Amazon gọi hai loại quyết định là “one-way door” và “two-way door”: quyết định đảo lại được thì nên làm nhẹ và nhanh, quyết định khó đảo (schema dữ liệu, contract API công khai, chọn database) mới cần quy trình kỹ. Nói được quyết định của bạn thuộc loại nào là một signal tốt.

### Signal mạnh và signal yếu

| Mạnh | Yếu |
| --- | --- |
| “I chose a lock in the database we already ran over a new Redis cluster: slower, but jobs ran a few times a day.” | “I picked Redis because it's the best.” |
| Phương án bị loại được nêu cả điểm mạnh thật | Phương án bị loại chỉ có điểm yếu |
| “We'd revisit this if any job ran every minute.” | “It was the right choice.” |
| “I prototyped on a copy of production data: p95 of 150 ms.” | “I was sure it would be fast enough.” |
| “The team reviewed the doc; the platform lead pushed back on…” | Không có ai khác trong quyết định |

Một bẫy hay gặp là **resume-driven design**: chọn công nghệ vì nó mới hay vì muốn ghi vào CV. Interviewer nhận ra rất nhanh, vì lý do đưa ra không gắn với yêu cầu nào của bài toán.

## Khung trả lời {#structure}

STAR+L, 2–3 phút, với Action trình bày như một **design doc thu nhỏ**: phương án, tiêu chí, lựa chọn, cái giá, cách giảm rủi ro, cách thống nhất.

| Phần | Thời lượng | Nói gì |
| --- | --- | --- |
| Headline | 1 câu | Quyết định gì, và hướng bạn chọn: “why I picked the boring option” |
| Situation | khoảng 20 giây | Vấn đề, kiến trúc liên quan trong một câu, vì sao quyết định này quan trọng (khó đảo, nhiều team, nhiều tiền) |
| Task | khoảng 10 giây | Yêu cầu và ràng buộc cụ thể; vai trò của bạn: người đề xuất, người quyết định, người viết design doc |
| Action | 90–100 giây | 2–3 phương án, tiêu chí, lựa chọn và cái giá, cách giảm rủi ro, cách thống nhất và ghi lại |
| Result | khoảng 20 giây | Vấn đề có hết không (số); sau một thời gian trade-off có đứng được không |
| Learning | 10–15 giây | Hôm nay có chọn khác không, và vì sao |

### Tiêu chí để so sánh

Chọn 2–4 tiêu chí **từ yêu cầu của bài toán**, nói chúng ra trước khi so sánh. Người nghe thấy bạn so bằng thước đo nào thì mới tin được kết luận.

| Tiêu chí | Câu hỏi |
| --- | --- |
| Correctness | Phương án có bảo đảm đúng yêu cầu (không trùng, không mất, nhất quán) trong mọi trường hợp lỗi? |
| Performance | Latency, throughput so với tải thật, không phải tải tưởng tượng |
| Vận hành | Ai trực nó lúc 3 giờ sáng? Cần học thêm gì, theo dõi thêm gì? |
| Kỹ năng của team | Team có làm chủ được không, hay chỉ một người hiểu? |
| Thời hạn và chi phí | Bao lâu thì xong, tốn bao nhiêu hạ tầng |
| Thuận nghịch | Sai thì đổi lại tốn bao nhiêu? |
| Blast radius | Khi hỏng thì hỏng tới đâu? |

### Nói cái giá thành một câu

Khuôn câu: “We optimized for **X** at the cost of **Y**, because in our context **Z**.” Ví dụ: “We optimized for operational simplicity at the cost of lock latency, because the jobs ran a few times a day.” Câu này là lõi của cả story; viết nó ra trước khi viết phần còn lại.

### Giảm rủi ro của lựa chọn

Mọi phương án được chọn đều có failure mode. Kể bạn đã làm gì với nó: timeout, giới hạn, test, prototype trên dữ liệu thật, một lớp phòng thủ thứ hai, và **điều kiện để xem lại quyết định** (trigger). Trigger viết sẵn trong ADR là một chi tiết rất mạnh: nó cho thấy bạn biết quyết định đúng **trong bối cảnh**, và bối cảnh sẽ đổi.

### Câu nối dùng được

- “I compared three options against two criteria: … and …”
- “Option A was strong on…, but…”
- “I chose B, accepting that…”
- “To reduce the risk of that choice, I…”
- “This was a two-way door, so I optimized for speed.” / “This was hard to reverse, so I prototyped first.”
- “We wrote down when we'd revisit it: …”

## Câu trả lời mẫu {#sample}

Hai mẫu dưới đây là chuyện bịa của một backend engineer chung chung; số liệu cũng bịa để minh hoạ. Mẫu 1 trả lời “chose a simpler solution”, mẫu 2 trả lời “build or buy” và “made a decision with incomplete data”. Mỗi mẫu khoảng 3 phút khi nói.

### Mẫu 1: job chạy trùng và một cái lock “nhàm chán”

Câu hỏi: “Tell me about a time you chose a simpler solution over a more elegant one.”

**Headline.** “This is about choosing how to stop our scheduled jobs from running twice, and why I picked the boring option.”

**Situation.** “We ran a Spring Boot notification service with about a dozen scheduled jobs, like the nightly digest email. When we scaled it from one instance to three for availability, every instance started running every job, and customers got the digest two or three times. Support tickets about duplicate emails went from almost none to around fifty a day.”

**Task.** “I was asked to propose the fix. The constraints were exactly one run per schedule, nothing new for the on-call rotation to learn, and a fix within the sprint, because duplicates were going out every night.”

**Action.** “I wrote a two-page design doc with three options. A Redis-based lock was fast and popular, but we didn't run Redis, so it meant a new cluster, new alerts, and lock-expiry behavior most of the team hadn't worked with. Leader election, where one instance runs every job, avoided coordinating per job, but failover depended on detecting a dead leader, and one instance would carry all the load. The third was a lock row in the PostgreSQL database we already ran, using the ShedLock library: each job takes a named lock before it starts.”

“I chose the database lock. It's slower, a few milliseconds per acquisition, but our jobs ran a few times a day, so that cost didn't matter, and there was nothing new to operate. I was explicit about what we gave up: a lock with an expiry can't guarantee one run if an instance pauses longer than the expiry, for example in a long GC pause. So I set the maximum lock time well above the longest run we'd ever seen, and added a second line of defense: a unique constraint on customer and digest date in the sent-emails table, so even a duplicate run couldn't send twice.”

“The team reviewed the doc, and I recorded the decision in an ADR, including when to revisit it: if any job needed to run every minute, or the lock table became a hot spot.”

**Result.** “Duplicate emails dropped to zero the night it shipped, and the tickets stopped within the week. About a year later a new job needed to run every minute. The ADR made that trigger obvious, so instead of stretching the lock, we moved that one job to a queue-based design.”

**Learning.** “I took away that 'simple' has to be judged against the actual load and the people who'll operate it, and that writing down when to revisit a decision is as useful as the decision itself.”

#### Vì sao câu trả lời này tốt

- **Situation nói cái giá của vấn đề bằng số** (khoảng năm mươi ticket mỗi ngày) và nguyên nhân bằng cơ chế (ba instance cùng chạy mọi job).
- **Task liệt kê ràng buộc thật**, và chính các ràng buộc đó quyết định lựa chọn sau này (không thêm hạ tầng mới, xong trong sprint).
- **Mỗi phương án bị loại có điểm mạnh thật** (Redis nhanh và phổ biến; leader election không cần phối hợp từng job), không phải phương án bù nhìn.
- **Cái giá được nói thẳng** (chậm hơn vài millisecond; không bảo đảm tuyệt đối khi instance bị pause), và có **lớp phòng thủ thứ hai**: unique constraint làm lần chạy trùng còn sót trở nên vô hại.
- **ADR có trigger để xem lại**, và Result kể đúng lúc trigger xảy ra: bằng chứng quyết định dựa trên bối cảnh.
- **Learning trả lời trước** câu follow-up “would you choose differently today?”.

### Mẫu 2: full-text search trong database hay một search engine

Câu hỏi: “Tell me about a technical decision you made and its trade-offs.”

**Headline.** “This is about choosing PostgreSQL full-text search over Elasticsearch for our internal order search, and the conditions under which I said we should switch.”

**Situation.** “About two hundred support agents searched orders by customer name, email, address or product. The existing search used LIKE with wildcards on an orders table of around thirty million rows. It took eight to fifteen seconds, and at peak it also slowed the primary database for customers.”

**Task.** “I owned the design. The requirements were results in under a second, partial matches on email and names, and no extra load on the primary. The constraints were a team of three with no Elasticsearch experience, and a deadline before the holiday season, about two months away.”

**Action.** “I compared three options against those requirements. Elasticsearch gives the best relevance and typo tolerance, but we'd have to run a cluster and keep it in sync with the database through change data capture, and every sync bug becomes 'the order exists but search can't find it'. A hosted search service removed the operations work, but sending customer addresses to a third party needed a privacy review that alone would take longer than our deadline. PostgreSQL full-text search with a GIN index, plus trigram indexes for partial email matches, needed no new system and no sync at all.”

“Before deciding, I built a quick prototype on a copy of production data: typical queries ran at a p95 of about 150 milliseconds. That settled it. What we gave up was relevance ranking and typo tolerance. And because I pointed search at a read replica to protect the primary, results could lag a few seconds behind. I checked with the support lead that both were acceptable for agents, then wrote it up as an ADR with explicit triggers to revisit: customer-facing search, more than about a hundred queries per second, or a need for facets.”

**Result.** “We shipped in five weeks. Search went from eight to fifteen seconds down to under 300 milliseconds at p95, and the slow-query alerts on the primary disappeared. A year later, when product planned customer-facing search, the ADR's triggers fired; the team introduced a search engine for that use case only and kept the admin search as it was.”

**Learning.** “What I'd keep is prototyping on real data before arguing: the 150 milliseconds ended a debate that opinions couldn't. What I'd change is involving the privacy team earlier; I learned about the review requirement almost by accident.”

#### Vì sao câu trả lời này tốt

- **Yêu cầu và ràng buộc được nói trước khi so sánh**, nên người nghe thấy phương án được chấm bằng thước đo nào.
- **Ba phương án, ba lý do khác loại**: vận hành và tính nhất quán (Elasticsearch cần đồng bộ), pháp lý và thời gian (dịch vụ bên ngoài cần privacy review), đơn giản (PostgreSQL).
- **Quyết định dựa trên số đo**, không dựa trên niềm tin: prototype trên dữ liệu thật, p95 150 ms.
- **Hai cái giá được nói rõ** (mất ranking và typo tolerance; replica có độ trễ) và được **người dùng thật xác nhận** (support lead).
- **Trigger cụ thể**, đo được, và Result cho thấy quyết định được xem lại đúng như đã viết, chỉ cho đúng use case cần nó.
- **Learning có hai chiều**: một điều giữ lại, một điều làm khác.

## Lỗi thường gặp {#pitfalls}

- **Chỉ có một phương án.** Triệu chứng: “We used Kafka for this.” Vì sao hại: không có lựa chọn thì không có trade-off, và không có gì để chấm judgement. Sửa: nêu 2–3 phương án thật; “giữ nguyên, không làm gì” cũng là một phương án hợp lệ.
- **Phương án bù nhìn.** Triệu chứng: các phương án bị loại đều rõ ràng tệ. Vì sao hại: interviewer nhận ra ngay, và nghi bạn chưa thật sự cân nhắc. Sửa: nêu điểm mạnh thật của mỗi phương án bị loại, rồi lý do cụ thể nó thua **trong bối cảnh đó**.
- **“X is the best.”** Triệu chứng: lý do là độ phổ biến, độ mới, hay sở thích. Vì sao hại: không gắn với yêu cầu nào, nghe như resume-driven design. Sửa: mọi lý do phải trỏ về một yêu cầu hay ràng buộc đã nói ở Task.
- **Không nói cái giá.** Triệu chứng: phương án được chọn không có nhược điểm nào. Vì sao hại: hoặc bạn không thấy nó, hoặc bạn đang giấu; cả hai đều mất điểm. Sửa: một câu “accepting that…”, kèm cách giảm rủi ro.
- **Tự tin tuyệt đối khi nhìn lại.** Triệu chứng: “It was definitely the right choice.” Vì sao hại: Senior biết quyết định đúng trong bối cảnh, và bối cảnh đổi. Sửa: nói trigger để xem lại, điều đã phải điều chỉnh, hoặc điều hôm nay bạn làm khác.
- **Giảng công nghệ.** Triệu chứng: hai phút giải thích cách Raft hay inverted index hoạt động. Vì sao hại: lấy thời gian của phần quyết định, mà quyết định mới là thứ được chấm. Sửa: chỉ giải thích vừa đủ để hiểu lựa chọn, để chi tiết cho follow-up.
- **Quyết định một mình.** Triệu chứng: không có review, không ai phản đối, không ai được hỏi. Vì sao hại: quyết định kiến trúc ở mức Senior ảnh hưởng người khác; thiếu phần này là thiếu signal influence. Sửa: kể design doc, ai review, ai phản đối điều gì, bạn trả lời ra sao.
- **Không biết failure mode của chính lựa chọn.** Triệu chứng: lúng túng khi bị hỏi “what if the lock holder dies?”. Vì sao hại: cho thấy bạn chọn mà không hiểu. Sửa: chuẩn bị 2–3 failure mode và cách giảm cho mỗi cái.
- **Nhận quyết định của team là của mình.** Vì sao hại: follow-up “who made the final call?” sẽ lộ ra. Sửa: nói đúng vai trò; người đề xuất và viết design doc vẫn là vai trò mạnh.

## Câu hỏi nối tiếp {#follow-ups}

Với story trade-off, interviewer thường đóng vai người ủng hộ phương án bạn đã loại. Đó là cách kiểm tra bạn hiểu lựa chọn sâu tới đâu, không phải dấu hiệu họ cho là bạn sai. Giữ bình tĩnh, công nhận điểm mạnh của phương án kia, rồi quay về tiêu chí.

### Đào kỹ thuật

- **“What else did you consider? Why not X?”** Mỗi phương án bị loại cần một câu điểm mạnh và một câu lý do thua. Nếu interviewer nêu một phương án bạn chưa nghĩ tới, nói thật, rồi đánh giá nó ngay bằng chính các tiêu chí của bạn.
- **“What happens if the lock holder pauses or dies in the middle of the job?”** Kiểm tra hiểu biết về distributed lock. Lock có expiry không thể bảo đảm loại trừ tuyệt đối: một instance bị pause (GC, mạng) lâu hơn expiry sẽ tưởng mình vẫn giữ lock trong khi instance khác đã lấy. Cách chống: fencing token (một số tăng dần cấp cùng lock, storage từ chối thao tác mang số cũ), hoặc làm side effect idempotent như unique constraint trong Mẫu 1.
- **“What would make you change that decision?”** Kiểm tra bạn biết quyết định đúng trong bối cảnh nào. Trả lời bằng trigger cụ thể, đo được.
- **“How does it behave at ten times the load?”** Chỉ ra phần nào của lựa chọn hỏng trước, và đó có phải lúc nên đổi phương án không.
- **“How did you validate it before committing?”** Prototype, benchmark trên dữ liệu thật, test tải, chạy song song.
- **“What about consistency? What if the replica lags?”** Với Mẫu 2: kết quả có thể chậm vài giây; nói ai đã chấp nhận điều đó và vì sao nó ổn cho use case này.
- **“How expensive would it be to reverse?”** Kiểm tra bạn nghĩ về one-way và two-way door. Ước lượng công sức chuyển sang phương án kia.

### Đào hành vi

- **“How did you get the team to agree? Who disagreed?”** Chuẩn bị một người phản đối thật, lý lẽ của họ, và cách bạn trả lời (dữ liệu, prototype, điều kiện xem lại).
- **“Who made the final call?”** Nói đúng: bạn quyết, lead quyết theo đề xuất của bạn, hay cả team.
- **“How did you document it?”** Design doc, ADR, nơi lưu; người mới vào team đọc ở đâu.
- **“Would you choose differently today?”** Cần một câu trả lời thật: cùng ràng buộc thì vẫn chọn vậy, nhưng sẽ làm khác chi tiết nào; ràng buộc khác thì chọn gì.
- **“Tell me about a decision that turned out wrong.”** Chuyển sang story thất bại; có thể dùng chính quyết định này nếu nó có phần sai.

## Tự kiểm tra {#self-check}

```quiz
q: Câu nào thể hiện judgement tốt nhất?
- “I chose Redis because it's the industry standard for locks.”
- “I chose the database lock: slower, but jobs ran a few times a day and we had nothing new to operate.” *
- “I chose the database lock because I'm more comfortable with SQL.”
- “We chose whatever the architect suggested.”
why: Lý do gắn với yêu cầu và bối cảnh (tần suất job, khả năng vận hành), và nói rõ cái giá (chậm hơn). Các câu còn lại dựa vào độ phổ biến, sở thích hay quyền của người khác.
q: Interviewer hỏi “What would make you change that decision?”. Họ đang kiểm tra gì?
- Bạn có hối hận về quyết định không
- Quyết định của bạn dựa trên bối cảnh, và bạn biết điều kiện để xem lại *
- Bạn có biết công nghệ mới nhất không
- Bạn có bảo vệ được quyết định trước mọi phản biện không
why: Một quyết định tốt đúng trong một bối cảnh. Nêu được trigger cụ thể (tải, tần suất, use case mới) cho thấy bạn hiểu ranh giới của lựa chọn đó.
q: Một job dùng lock có expiry; instance giữ lock bị GC pause lâu hơn expiry. Chuyện gì có thể xảy ra, và cách chống?
- Không có gì: lock vẫn được giữ trong lúc pause
- Hai instance cùng chạy job; chống bằng fencing token hoặc làm side effect idempotent *
- Database tự rollback lần chạy thứ hai
- Chỉ xảy ra với Redis, lock trong database thì không bị
why: Lock hết hạn trong lúc instance đầu bị pause, instance thứ hai lấy lock, rồi instance đầu chạy tiếp mà không biết. Lock trong database có expiry cũng bị như vậy. Fencing token hay side effect idempotent làm lần chạy trùng trở nên vô hại.
q: Phương án bị loại nên được trình bày thế nào?
- Nêu điểm yếu của nó thật ngắn để phương án được chọn nổi bật
- Nêu điểm mạnh thật của nó, rồi lý do cụ thể nó thua trong bối cảnh đó *
- Không cần nhắc, chỉ kể phương án được chọn
- Nói nó đã lỗi thời
why: Phương án bù nhìn làm người nghe nghi bạn chưa thật sự cân nhắc. Công nhận điểm mạnh rồi chỉ ra vì sao nó thua theo tiêu chí của bài toán mới cho thấy judgement.
q: Với một story trade-off 3 phút, phân bổ nào hợp lý?
- 1 phút bối cảnh công ty, 1 phút giới thiệu công nghệ, 1 phút kết quả
- Khoảng 30 giây Situation và Task, gần 2 phút cho phương án và quyết định, khoảng 30 giây Result và Learning *
- Toàn bộ thời gian cho Action, bỏ Result
- 2 phút giải thích cơ chế bên trong của công nghệ được chọn
why: Phần được chấm là cách bạn so sánh và quyết định. Bối cảnh chỉ cần đủ để hiểu yêu cầu; giải thích công nghệ để dành cho follow-up.
q: ADR (Architecture Decision Record) cho quyết định này nên có gì?
- Chỉ phương án được chọn
- Bối cảnh, quyết định, hệ quả (cả cái mất), và điều kiện để xem lại *
- Toàn bộ code của giải pháp
- Danh sách những người đã phản đối
why: Khuôn ADR của Nygard gồm Context, Decision, Status, Consequences; hệ quả phải ghi cả cái mất. Thêm trigger để xem lại giúp người sau biết khi nào quyết định hết đúng.
```

# Thực hành {#practice}

## Viết câu chuyện của bạn {#your-story}

Story thật của bạn chỉ viết trong notebook của app (các mục ghi chú của pattern này), không viết vào `data/`.

### Chọn chuyện

- Một quyết định có ít nhất 2 phương án mà người hợp lý có thể chọn
- Bạn đề xuất, quyết định, hoặc viết design doc cho nó
- Bạn nói được tiêu chí so sánh, và tiêu chí đến từ yêu cầu thật
- Phương án được chọn có một cái giá rõ ràng
- Đã đủ lâu để biết quyết định có đứng được không
- Tốt nhất là có design doc, ADR, hay ít nhất một cuộc review

Nguồn tốt để tìm: design doc, ADR, pull request lớn, các cuộc tranh luận trong review. Quyết định nhỏ cũng được (unique constraint hay distributed lock, retry hay không, cache hay không) nếu bạn cân nhắc thật.

### Bảng phương án

Trước khi viết, điền bảng này cho story của bạn. Interviewer sẽ hỏi đúng các ô trong bảng.

| Phương án | Điểm mạnh thật | Cái giá | Vì sao thắng hay thua trong bối cảnh đó |
| --- | --- | --- | --- |
| A | | | |
| B | | | |
| C (có thể là “không làm gì”) | | | |

### Viết vào notebook

Viết bằng tiếng Anh, dạng gạch đầu dòng.

| Mục ghi chú | Câu hỏi để viết |
| --- | --- |
| Situation | Dòng đầu là headline. Vấn đề, cái giá của nó bằng số; vì sao quyết định này quan trọng (khó đảo, nhiều team) |
| Task | Yêu cầu và ràng buộc; vai trò của bạn trong quyết định |
| Action | Bảng phương án ở trên; câu “we optimized for X at the cost of Y because Z”; cách giảm rủi ro; ai review, ai phản đối; trigger để xem lại |
| Result | Vấn đề có hết không (số); sau một thời gian trade-off có đứng được không, điều đã phải chỉnh. Rồi Learning: hôm nay chọn gì, vì sao |
| Dùng cho câu hỏi | Decision and its trade-offs, simpler over elegant, differently today, build or buy; góc khác: influence (nếu phải thuyết phục), disagreement |

### Luyện nói

1. Nói to bằng tiếng Anh, ghi âm, bấm giờ: 2–3 phút, phần phương án và quyết định chiếm gần hai phút.
2. Nghe lại: mỗi phương án bị loại có một điểm mạnh không? Câu về cái giá có nằm ở đó không?
3. Luyện “devil's advocate”: nhờ một người (hoặc một chatbot) bảo vệ phương án bạn đã loại trong năm phút. Bạn phải công nhận điểm đúng của họ mà vẫn giữ được lý do của mình, hoặc thừa nhận khi họ có lý.
4. Vẽ bảng phương án ra giấy trong một phút: ở vòng onsite bạn có thể được đưa bút.
5. Chuẩn bị trả lời “what would you do today?” cho hai trường hợp: cùng ràng buộc và ràng buộc khác (tải gấp mười, team lớn hơn).

## Tài liệu tham khảo {#references}

- [Michael Nygard: Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions): bài gốc của ADR, khuôn Context, Decision, Status, Consequences.
- [Malte Ubl: Design Docs at Google](https://www.industrialempathy.com/posts/design-docs-at-google/): design doc gồm những gì, nhất là phần “Alternatives considered”, và khi nào không cần viết.
- [ADR GitHub organization](https://adr.github.io/): các khuôn ADR và công cụ để ghi quyết định kiến trúc.
- [Martin Kleppmann: How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html): vì sao lock có expiry không đủ khi process bị pause, và fencing token (follow-up của Mẫu 1).
- [Jeff Bezos: 2016 Letter to Shareholders](https://www.aboutamazon.com/news/company-news/2016-letter-to-shareholders): phần “high-velocity decision making”: quyết định “two-way door” và việc ra quyết định khi mới có khoảng 70% thông tin.
