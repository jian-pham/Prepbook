# Lý thuyết {#theory}

## Câu hỏi này kiểm tra gì {#assess}

Story thất bại trả lời “Tell me about a time you failed”, “Tell me about a mistake you made and how you handled it”, “Tell me about a time you received critical feedback”, “Tell me about a project that didn't go as planned”, và cả “What is your biggest weakness?”. Đây là câu nhiều người sợ nhất, nhưng cũng là câu dễ ghi điểm nhất nếu chuẩn bị đúng, vì phần lớn ứng viên trả lời né.

Interviewer không tìm người chưa từng sai: người như vậy hoặc chưa làm gì khó, hoặc không nhìn ra lỗi của mình. Họ tìm bằng chứng cho bốn điều: bạn **thấy và nhận** lỗi của mình, bạn **phản ứng có trách nhiệm** khi nó xảy ra, bạn **hiểu vì sao** nó lọt qua, và bạn **thật sự thay đổi** sau đó.

### Các signal interviewer ghi lại

| Signal | Họ nghe gì trong story |
| --- | --- |
| Tự nhận thức | Lỗi thật, của chính bạn, nói không vòng vo |
| Accountability | “It was my change and my call”; không đẩy cho team, reviewer hay process |
| Phản ứng | Báo ai, giảm thiệt hại thế nào, trong bao lâu; không che giấu |
| Tư duy hệ thống | Phân tích vì sao lỗi lọt qua theo tinh thần blameless: process, công cụ, giả định nào thiếu |
| Thay đổi thật | Thói quen mới của bạn và thay đổi cho cả team, kèm bằng chứng nó có tác dụng |
| Bình thản | Kể như kể sự thật, không tự trách quá mức, không giảm nhẹ |

### Blameless và nhận lỗi không mâu thuẫn

Hai ý này hay bị hiểu nhầm là ngược nhau. **Nhận lỗi** là việc của bạn trong story: bạn nói rõ phần của mình (“I didn't check where the name was used”). **Blameless** là cách phân tích: thay vì tìm người để trách, tìm lỗ hổng trong hệ thống đã cho phép một người làm việc cẩn thận vẫn mắc lỗi đó (không có test, không có tài liệu, review không nhìn tới chỗ đó). Story mạnh có cả hai, theo đúng thứ tự: nhận phần mình trước, rồi mới phân tích hệ thống. Dùng “the process failed” để né phần của mình là sai cách dùng blameless.

### Chọn một thất bại cỡ nào

Amy Edmondson (Harvard Business Review, 2011) chia thất bại thành ba loại: thất bại có thể tránh trong công việc quen thuộc, thất bại khó tránh trong hệ thống phức tạp, và thất bại “thông minh” khi thử nghiệm điều chưa ai biết trước. Story phỏng vấn tốt thường thuộc loại một hoặc hai: một sai lầm về phán đoán hay kỹ thuật có hậu quả thật, nhưng phục hồi được.

| Cỡ | Ví dụ | Dùng được? |
| --- | --- | --- |
| Quá nhỏ | Quên một dấu chấm phẩy, một test fail ở local | Không: không có gì để học |
| Vừa | Deploy làm khách nhận thông báo trùng, estimate sai làm trễ release, migration khoá bảng vài phút | Có |
| Lớn nhưng phục hồi được | Sự cố kéo dài vài giờ, dự án phải đổi kế hoạch | Có, nếu bạn kể rõ phần sửa và học |
| Về integrity | Cố ý bỏ qua quy trình bảo mật, che giấu lỗi, làm lộ dữ liệu cá nhân | Không: red flag không gỡ được |

### Signal mạnh và signal yếu

| Mạnh | Yếu |
| --- | --- |
| “I renamed a service and re-sent about ninety thousand old notifications.” | “My biggest failure is that I'm a perfectionist.” |
| “It was my change, so stopping and explaining it was on me.” | “Nobody told me it was risky.” |
| “I posted in the incident channel that it was my deploy.” | Không nhắc tới việc báo ai |
| “Nothing documented that the name was an identity.” | “The reviewer should have caught it.” |
| “Before any rename I check where the name acts as an identity; it caught a cache-key rename since.” | “I learned to be more careful.” |

## Khung trả lời {#structure}

STAR+L, 2–3 phút, nhưng **chia thời gian khác** các story khác: kể lỗi và hậu quả ngắn (khoảng 30%), kể phản ứng, phân tích, thay đổi và bằng chứng dài (khoảng 70%). Interviewer đã biết bạn sai; điều họ chấm là phần sau đó.

| Phần | Thời lượng | Nói gì |
| --- | --- | --- |
| Headline | 1 câu | Nhận lỗi ngay: “This is about a refactor of mine that re-sent ninety thousand old notifications.” |
| Situation | khoảng 25 giây | Bạn đang làm gì, lỗi là gì, hậu quả cho ai, bao nhiêu |
| Task | khoảng 10 giây | Câu nhận trách nhiệm: “It was my change and my call, so…” |
| Action | khoảng 70 giây | Phản ứng ngay (dừng, báo, sửa) → phân tích vì sao lọt qua → thay đổi cho bạn và cho team |
| Result | khoảng 20 giây | Thiệt hại thật bằng số; thay đổi đã chặn được gì sau đó |
| Learning | khoảng 20 giây | Thói quen mới, cụ thể; bằng chứng bạn đã thay đổi |

### Action: ba lớp

1. **Phản ứng ngay.** Dừng thiệt hại, báo đúng người, nói rõ đó là thay đổi của bạn. Nói thời gian: “within a couple of minutes”. Nếu bạn đã chậm báo, nói thẳng điều đó như một phần của lỗi; follow-up sẽ lộ ra nếu bạn giấu.
2. **Phân tích vì sao lọt qua.** Ba câu hỏi blameless: vì sao lỗi xảy ra được, vì sao không bị chặn (review, test, staging), vì sao hậu quả lớn tới vậy (thiếu một lớp phòng thủ nào).
3. **Thay đổi ở hai mức.** Một thói quen của bạn, và một thay đổi trong hệ thống (test, công cụ, checklist, thiết kế) để người khác cũng không mắc lại. Thay đổi hệ thống là signal Senior; thói quen cá nhân cho thấy bạn đã thật sự học.

### Learning: ba phần

Learning là trái tim của story thất bại. Learning tốt có ba phần: **thói quen cụ thể** (“before any rename, I search for where the name acts as an identity”), **thay đổi cho team** (“I added that question to our pull request template”), và **bằng chứng** (“it has since caught a cache-key rename”). “I learned to be more careful” không có phần nào trong ba phần đó.

### Biến thể: critical feedback và weakness

- **“Tell me about a time you received critical feedback.”** Cùng khung: feedback là gì (trích gần đúng lời người nói), phản ứng đầu tiên của bạn (thật, ngắn), bạn đã đổi gì, bằng chứng đổi được. Mẫu 2 dưới đây dùng được cho câu này.
- **“What is your biggest weakness?”** Một điểm yếu thật, liên quan công việc nhưng không phải kỹ năng cốt lõi của vị trí, kèm việc bạn đang làm để sửa và tiến bộ tới đâu. Không dùng điểm yếu giả (“I work too hard”).

### Câu nối dùng được

- “That was my mistake: I didn't…”
- “My first priority was to stop it, so I…”
- “I told the team straight away that it was my change.”
- “Looking at why it got through, …”
- “The feedback was hard to hear, but it was fair.”
- “Since then I…, and it has already caught…”

## Câu trả lời mẫu {#sample}

Hai mẫu dưới đây là chuyện bịa của một backend engineer chung chung; số liệu cũng bịa để minh hoạ. Mẫu 1 là một sai lầm kỹ thuật, mẫu 2 là một thất bại về estimate và cách báo rủi ro, kèm critical feedback. Mỗi mẫu khoảng 3 phút khi nói.

### Mẫu 1: đổi một cái tên, gửi lại chín mươi nghìn thông báo

Câu hỏi: “Tell me about a mistake you made and how you handled it.”

**Headline.** “This is about a refactor I shipped that re-sent about ninety thousand old push notifications to our customers, and what I changed afterwards.”

**Situation.** “I worked on the notification service, which consumes order events from Kafka and sends push notifications and emails. During a cleanup, I renamed the service's application name to match our naming convention. It looked cosmetic and passed review. What I hadn't realized was that our Kafka consumer group ID was derived from the application name, and that we had configured new consumer groups to start from the earliest offset, so a new consumer would never miss events. After the deploy, the service joined as a brand-new group and started replaying the last seven days of events.”

**Task.** “It was my change, and I had approved the rollout myself, so stopping it, fixing it and explaining it were on me.”

**Action.** “Twelve minutes after the deploy, support posted that customers were getting 'your order has shipped' for orders delivered days ago. I scaled the consumer to zero within a couple of minutes, posted in the incident channel that it was my deploy and what I had done, and asked support to hold their replies until we knew the scope. Then I moved the new group's offsets to the deploy time and restarted it, so no current event was lost or replayed again. I also worked with support on a short apology message for the affected customers.”

“In the postmortem, which I wrote, I said plainly what I had missed: I didn't check where the name was used. Then we looked at why the system let it through. Nothing documented that the name was an identity, staging had too few events to show the replay, and the sender had no deduplication, so any replay at all reached customers.”

“We made three changes: an explicit, fixed group ID with a test that fails if it changes; deduplication on event ID in the notification sender, which removed the whole class of problem; and an alert when the send rate goes above three times its baseline.”

**Result.** “About ninety thousand duplicate notifications went out over roughly fifteen minutes, and we got a few hundred support tickets. Four months later, a broker failover caused a consumer rebalance that redelivered a batch of events; the deduplication dropped them, and no customer saw anything.”

**Learning.** “My personal habit now is that before any rename, I search for where that name acts as an identity: consumer groups, cache keys, queue names, metric names. I added that question to our pull request template, and it has since caught a cache-key rename in someone else's change.”

#### Vì sao câu trả lời này tốt

- **Headline nhận lỗi ngay, có số**: không vòng vo, không giảm nhẹ.
- **Situation giải thích cơ chế** (group ID lấy từ tên ứng dụng, cấu hình bắt đầu từ offset sớm nhất), nên lỗi nghe như sai lầm của một người hiểu việc, không phải sự cẩu thả.
- **Task là một câu accountability rõ ràng**, không có “but”.
- **Phản ứng có thứ tự đúng**: dừng thiệt hại trong vài phút, tự báo đó là deploy của mình, đưa offset về đúng chỗ để không mất hay phát lại thêm, rồi lo cho khách hàng.
- **Phân tích blameless đi sau phần nhận lỗi**: ba lỗ hổng của hệ thống (không có tài liệu, staging quá ít dữ liệu, không có dedupe), không đổ cho reviewer.
- **Thay đổi sửa cả lớp lỗi** (dedupe theo event ID), không chỉ lần này (cố định group ID).
- **Result có bằng chứng** thay đổi hoạt động (rebalance bốn tháng sau), và **Learning có cả ba phần**: thói quen, thay đổi cho team, lần nó đã chặn được lỗi.

### Mẫu 2: một migration trễ tám tuần

Câu hỏi: “Tell me about a project that didn't go as planned.” Dùng được cho “Tell me about a time you received critical feedback.”

**Headline.** “This is about a migration I led that finished eight weeks late, and why the bigger failure was how long I waited to say so.”

**Situation.** “I led a three-person effort to move our reporting service off a database that was being decommissioned. I estimated six weeks. A product launch depended on the new reports, so the product manager planned a customer announcement around our date.”

**Task.** “The estimate and the status updates were mine. By week three I could see that backfilling historical data was much slower than I had assumed, but I kept reporting 'on track', hoping we would catch up.”

**Action.** “By week five it was clear we wouldn't. I went to my manager and the product manager the same day. I told them I had seen the risk two weeks earlier and should have raised it then, and I brought a new plan rather than just bad news: ship the twelve reports the launch needed first, and move four rarely used ones to a second phase, with a new date and a confidence level for each milestone.”

“My manager's feedback was direct: she would rather hear 'I'm not sure' on day one than 'we're late' in week five. It was fair. I changed how I reported: every weekly update had a confidence level and the top risk, not just percent done. And for the remaining work I ran a two-day spike on the backfill before re-estimating, which is what I should have done at the start.”

**Result.** “The launch moved by three weeks instead of the eight it would otherwise have slipped, and the announcement went out with the reduced scope. The full migration finished in fourteen weeks.”

**Learning.** “Two habits stuck. I estimate with ranges and spike the riskiest unknown before committing to a date, and I raise a risk the week I see it. On my next project of a similar size we landed inside the range I gave, and my manager asked me to share my status format with the rest of the team.”

#### Vì sao câu trả lời này tốt

- **Nhận đúng lỗi lớn hơn**: không phải estimate sai (chuyện thường gặp), mà là **biết mà không báo**. Tự nói ra điều này trước khi bị hỏi tạo lòng tin rất mạnh.
- **Không đổ cho hoàn cảnh**: dữ liệu backfill chậm là sự thật, nhưng story không dùng nó làm lý do.
- **Mang kế hoạch tới cùng tin xấu**: cắt scope có chủ đích, có mốc mới và độ tự tin cho từng mốc.
- **Critical feedback được trích gần đúng lời**, phản ứng ngắn và thật (“it was fair”), rồi chuyển ngay sang thay đổi cụ thể.
- **Result trung thực**: vẫn trễ, nhưng thiệt hại cho launch giảm từ tám tuần xuống ba tuần.
- **Bằng chứng thay đổi đến từ người khác**: dự án sau nằm trong khoảng estimate, manager nhờ chia sẻ cách báo cáo.

## Lỗi thường gặp {#pitfalls}

- **Thất bại giả.** Triệu chứng: “I'm a perfectionist”, “I work too hard”, “I care too much about quality”. Vì sao hại: né câu hỏi, và interviewer nhận ra ngay; mất lòng tin cho cả buổi. Sửa: một lỗi thật, có hậu quả thật.
- **Lỗi của người khác.** Triệu chứng: “The project failed because the PM kept changing requirements.” Vì sao hại: câu hỏi hỏi về bạn; kể lỗi của người khác là thiếu accountability. Sửa: kể phần của bạn, kể cả trong một thất bại chung.
- **Lỗi quá nhỏ.** Triệu chứng: một typo, một test fail ở local. Vì sao hại: không có hậu quả thì không có gì để học, nghe như né. Sửa: chọn lỗi có ảnh hưởng tới người dùng, team hay deadline.
- **Lỗi về integrity.** Triệu chứng: cố ý bỏ qua quy trình bảo mật, che giấu lỗi, làm lộ dữ liệu cá nhân. Vì sao hại: red flag không gỡ được bằng learning nào. Sửa: chọn sai lầm về phán đoán hay kỹ thuật.
- **Kể lỗi quá dài.** Triệu chứng: hai phút dựng lại hoàn cảnh, 30 giây cho phần sửa. Vì sao hại: phần được chấm bị cắt. Sửa: 30% lỗi, 70% phản ứng, phân tích, thay đổi.
- **Learning chung chung.** Triệu chứng: “I learned to be more careful”, “communication is important”. Vì sao hại: không kiểm chứng được, không ai biết bạn đã đổi gì. Sửa: thói quen cụ thể, thay đổi cho team, bằng chứng.
- **Dùng blameless để né.** Triệu chứng: “the process failed”, “there was a gap in our tooling”, không câu nào có “I”. Vì sao hại: nghe như đẩy lỗi cho hệ thống. Sửa: câu nhận lỗi trước, phân tích hệ thống sau.
- **Tự trách quá mức.** Triệu chứng: “I'm just terrible at estimates”, giọng nặng nề. Vì sao hại: interviewer cần thấy bạn phục hồi và tiếp tục được. Sửa: kể như kể sự thật, rồi chuyển sang thay đổi.
- **Chuyện quá mới.** Triệu chứng: lỗi xảy ra tháng trước, chưa có gì thay đổi. Vì sao hại: không có bằng chứng bạn đã học. Sửa: chọn chuyện đủ lâu (thường từ sáu tháng) để có bằng chứng.
- **Giấu một phần.** Triệu chứng: bỏ qua việc bạn đã chậm báo hay đã thử che. Vì sao hại: follow-up “when did you first notice?” sẽ lộ ra, và lúc đó mất điểm nặng hơn. Sửa: nói thẳng phần đó như một phần của lỗi, như Mẫu 2.

## Câu hỏi nối tiếp {#follow-ups}

Follow-up của story thất bại kiểm tra hai điều: lỗi có thật như bạn kể không, và bạn có thật sự thay đổi không.

### Đào hành vi

- **“What would you do differently?”** Chỉ ra đúng thời điểm bạn đã có thể quyết khác (“at week three, when I first saw the backfill numbers”), không trả lời chung chung.
- **“How did your manager react?”** Kể thật, kể cả khi phản ứng gay gắt; rồi nói bạn đã làm gì với phản ứng đó.
- **“How do you know you've actually changed?”** Câu hỏi quan trọng nhất. Chuẩn bị một lần cụ thể thói quen mới đã chặn được lỗi tương tự, hoặc một kết quả đo được của dự án sau.
- **“When did you first notice something was wrong?”** Kiểm tra bạn có giấu gì không. Trả lời đúng mốc thời gian.
- **“Have you made a similar mistake since?”** Trả lời thật. Nếu có, nói lần sau phát hiện nhanh hơn và hậu quả nhỏ hơn thế nào.
- **“How did you feel?”** Một câu thật (“I felt terrible for the customers”), rồi chuyển sang việc bạn làm.
- **“Tell me about a time you received critical feedback.”** Có sẵn một story như Mẫu 2: feedback, phản ứng, thay đổi, bằng chứng.

### Đào kỹ thuật

Với lỗi kỹ thuật, interviewer sẽ kiểm tra bạn có hiểu tận gốc không.

- **“Why didn't review or tests catch it?”** Trả lời bằng phân tích hệ thống, không bằng “the reviewer missed it”.
- **“How does the deduplication work? Where do you store event IDs, for how long?”** Với Mẫu 1: lưu ID đã xử lý với unique constraint và thời hạn lưu dài hơn khoảng có thể phát lại; nói được cái giá của việc ghi ID trước hay sau khi gửi (ghi trước thì crash giữa chừng có thể mất một thông báo, ghi sau thì có thể gửi trùng một lần).
- **“What does a consumer group do, and why did a new one replay everything?”** Kiểm tra bạn hiểu cơ chế dẫn tới lỗi: offset được lưu theo group; group mới chưa có offset nên đi theo cấu hình offset reset.
- **“What was the blast radius, and how did you measure it?”** Số liệu và nguồn: log của sender, dashboard, ticket.

## Tự kiểm tra {#self-check}

```quiz
q: Câu trả lời nào cho “Tell me about a time you failed” là tốt nhất?
- “I'm a perfectionist, so I sometimes spend too long on details.”
- “I renamed a service and re-sent about ninety thousand old notifications; here's what I did and what I changed.” *
- “My team missed a deadline because the PM changed the scope.”
- “I honestly can't think of a real failure.”
why: Một lỗi thật của chính bạn, có hậu quả đo được, rồi phần sửa và thay đổi. Thất bại giả và lỗi của người khác đều là né câu hỏi; “không có” thì không ai tin.
q: Phân bổ thời gian nào hợp với story thất bại?
- 70% kể lỗi thật chi tiết, 30% phần sửa và học
- Khoảng 30% cho lỗi và hậu quả, 70% cho phản ứng, phân tích, thay đổi và bằng chứng *
- Chỉ kể learning, bỏ qua phần lỗi
- Chia đều cho năm phần của STAR+L
why: Interviewer đã biết bạn sai; điều họ chấm là bạn làm gì sau đó. Kể lỗi ngắn nhưng đủ rõ, dành phần lớn thời gian cho phản ứng và thay đổi.
q: “Blameless” và “nhận lỗi” liên quan với nhau thế nào trong story?
- Mâu thuẫn: blameless nghĩa là không ai phải nhận lỗi
- Không mâu thuẫn: bạn nhận phần của mình trước, rồi phân tích lỗ hổng của hệ thống thay vì tìm người để trách *
- Blameless chỉ dùng khi lỗi là của người khác
- Nhận lỗi là đủ, không cần phân tích hệ thống
why: Accountability là việc của bạn trong story; blameless là cách phân tích để sửa hệ thống. Dùng “the process failed” để né phần của mình là dùng sai blameless.
q: Learning nào mạnh nhất?
- “I learned to be more careful.”
- “I learned that communication is important.”
- “Before any rename I check where the name acts as an identity; it's in our PR template and has caught a cache-key rename since.” *
- “I learned that failures happen to everyone.”
why: Learning tốt có thói quen cụ thể, thay đổi cho cả team, và bằng chứng nó đã có tác dụng. Ba câu còn lại không kiểm chứng được.
q: Story thất bại nào nên **tránh** kể?
- Một migration làm chậm production vài phút
- Một estimate sai làm trễ release ba tuần
- Cố ý bỏ qua quy trình bảo mật để kịp deadline, làm lộ dữ liệu khách hàng *
- Một lần deploy thiếu config phải rollback
why: Sai lầm về phán đoán hay kỹ thuật thì học được và sửa được. Cố ý vi phạm quy trình bảo mật là chuyện integrity, một red flag mà learning nào cũng không gỡ được.
q: Interviewer hỏi “How do you know you've actually changed?”. Câu trả lời nào tốt nhất?
- “I feel much more confident now.”
- Một lần cụ thể thói quen mới đã chặn được lỗi tương tự, hoặc kết quả đo được của dự án sau *
- “My manager hasn't complained since.”
- “I haven't failed since then.”
why: Bằng chứng thay đổi phải quan sát được từ bên ngoài. Cảm giác không kiểm chứng được, và “chưa sai lại” thường không thật.
```

# Thực hành {#practice}

## Viết câu chuyện của bạn {#your-story}

Story thật của bạn chỉ viết trong notebook của app (các mục ghi chú của pattern này), không viết vào `data/`.

### Chọn chuyện

- Một lỗi thật của bạn, hoặc phần rõ ràng của bạn trong một lỗi chung
- Có hậu quả đo được: người dùng, team, deadline, tiền
- Không phải chuyện integrity, cố ý vi phạm bảo mật hay che giấu
- Bạn đã phản ứng có trách nhiệm: báo, giảm thiệt hại
- Có thay đổi cụ thể, và đã đủ lâu để có bằng chứng nó hoạt động
- Kể được mà không đổ lỗi cho ai

Nguồn để nhớ lại: postmortem, ghi chú retro, feedback trong review cuối năm, ghi chú 1:1 với manager. Một feedback khó nghe mà bạn đã sửa cũng là một ứng viên tốt.

### Viết vào notebook

Viết bằng tiếng Anh, dạng gạch đầu dòng. Câu nhận lỗi ở Task thì viết trọn câu, vì đó là câu bạn cần nói trôi chảy nhất.

| Mục ghi chú | Câu hỏi để viết |
| --- | --- |
| Situation | Dòng đầu là headline có nhận lỗi. Bạn đang làm gì; lỗi là gì (cơ chế, một câu); hậu quả cho ai, bao nhiêu |
| Task | Câu nhận trách nhiệm, viết trọn: “It was my…, so…”. Không có “but” |
| Action | Phản ứng ngay và mất bao lâu; ba câu “why did it get through?”; thay đổi cho bạn và cho team |
| Result | Thiệt hại thật bằng số; thay đổi đã chặn được gì sau đó. Rồi Learning: thói quen, thay đổi cho team, bằng chứng |
| Dùng cho câu hỏi | Failed, mistake, critical feedback, didn't go as planned, biggest weakness; góc khác: incident (nếu là sự cố production) |

Viết thêm một dòng cho biến thể “biggest weakness”: điểm yếu thật đứng sau lỗi này, bạn đang làm gì với nó, và tiến bộ tới đâu.

### Luyện nói

1. Nói to bằng tiếng Anh, ghi âm, bấm giờ: 2–3 phút. Kiểm tra lỗi chiếm khoảng 30%, phần còn lại khoảng 70%.
2. Nghe lại và tìm hai loại từ: từ giảm nhẹ (“just”, “only a few”, “a small issue”) và từ biện hộ (“but”, “because they”, “nobody told me”). Bỏ hoặc thay chúng.
3. Luyện riêng câu nhận lỗi cho tới khi nói ra tự nhiên, không ngập ngừng. Nghe ngập ngừng ở câu này làm cả story yếu đi.
4. Nhờ một người hỏi “how do you know you've changed?” và “when did you first notice?”; câu trả lời phải có thời điểm và bằng chứng cụ thể.
5. Kể bằng giọng bình thản. Nếu thấy khó chịu khi kể, kể thêm vài lần cho tới khi nó chỉ còn là một chuyện đã qua mà bạn học được.

## Tài liệu tham khảo {#references}

- [Atlassian: How to run a blameless postmortem](https://www.atlassian.com/incident-management/postmortem/blameless): blameless là gì, vì sao nó không có nghĩa là không ai chịu trách nhiệm.
- [Google SRE Book: Postmortem Culture](https://sre.google/sre-book/postmortem-culture/): postmortem blameless, cách viết và review, văn hoá học từ thất bại.
- [Amy C. Edmondson: Strategies for Learning from Failure (Harvard Business Review, 2011)](https://hbr.org/2011/04/strategies-for-learning-from-failure): ba loại thất bại (có thể tránh, phức tạp, thông minh) và vì sao không phải thất bại nào cũng đáng trách.
- [GitLab: Postmortem of database outage of January 31](https://about.gitlab.com/blog/2017/02/10/postmortem-of-database-outage-of-january-31/): một postmortem công khai về việc xoá nhầm dữ liệu trên primary database, có timeline, phần nhận lỗi và danh sách action item; mẫu tốt về cách kể một thất bại thật.
