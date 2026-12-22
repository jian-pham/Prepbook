# Lý thuyết {#theory}

## Câu hỏi này kiểm tra gì {#assess}

“Tell me about a time you worked with unclear requirements” và các biến thể của nó (“Tell me about a time you made a decision without all the information”, “How do you approach a project when you don't know where to start?”) kiểm tra một năng lực mà vị trí Senior cần hằng ngày. Việc tới tay một Senior hiếm khi là một ticket đã viết sẵn: thường chỉ là một câu từ product, một con số cần cải thiện, hay một hệ thống cũ không ai hiểu hết. Interviewer muốn biết bạn biến đầu bài đó thành một kế hoạch **làm được và kiểm tra được** thế nào, mà không ngồi chờ người khác làm rõ hộ, cũng không lao vào code theo giả định của riêng mình.

### Mức Senior khác mức thấp hơn ở đâu

Tech Interview Handbook liệt kê năng lực này trong rubric với tên “Ability to work in an unstructured environment”, và chia level theo phạm vi:

| Level | Story điển hình |
| --- | --- |
| Junior | Một task mơ hồ, đồng thuận với vài người trong team, phần lớn tự làm |
| Senior | Một **project** mơ hồ, đồng thuận với stakeholder trong team hoặc tổ chức, từ 3 người trở lên |
| Staff | Project mơ hồ cần đồng thuận giữa nhiều team |

Vì vậy một story về “ticket không rõ, hỏi PM một câu là xong” nghe như mức Junior. Story Senior có nhiều người với nhu cầu khác nhau, và bạn là người dựng ra sự rõ ràng cho cả nhóm.

### Các signal interviewer ghi lại

| Signal | Họ nghe gì trong story |
| --- | --- |
| Làm rõ vấn đề, không chỉ chi tiết | Bạn hỏi ai dùng, để làm gì, thành công đo bằng gì; không chỉ hỏi “field này kiểu gì” |
| Giả định thành văn bản | Bạn viết giả định ra, kèm ví dụ cụ thể và edge case, rồi xin người có quyền xác nhận |
| Biết khi nào đủ để bắt đầu | Bạn tách điều phải biết trước (khó đảo ngược) với điều học được trong lúc làm |
| Học bằng bản nhỏ | Prototype, MVP, pilot với vài khách hàng, chạy thử trên một phần dữ liệu thật |
| Thiết kế cho chỗ chưa chắc | Phần chưa chắc nằm sau config, feature flag hay một interface dễ thay |
| Giữ mọi người cùng hướng | Cập nhật đều, ghi lại quyết định, không ai bất ngờ khi yêu cầu đổi |

Mạnh và yếu trong cùng một tình huống:

| Mạnh | Yếu |
| --- | --- |
| “The brief was one sentence, so I turned it into eight concrete questions a user would ask.” | “The requirements were not clear.” |
| “I asked what success would look like, and the answer was fewer support tickets.” | “I waited for the PM to send the full spec.” |
| “Two of my assumptions were wrong, and we found out before writing any code.” | “We built it, then rebuilt it twice.” |
| “The limit was unknown, so I made it a config value and measured it in production.” | “I guessed and hoped it would be fine.” |

### Ba loại mơ hồ

Gọi đúng loại mơ hồ giúp bạn kể bước đầu tiên cho đúng:

| Loại | Ví dụ | Việc đầu tiên |
| --- | --- | --- |
| Mơ hồ về vấn đề (what, why) | “We need an audit log.” “Make reports faster.” | Hỏi ai dùng, để làm gì, thành công là gì |
| Mơ hồ về cách làm (how) | Biết cần gì, chưa biết cách nào chạy được, hay một thông số bên ngoài chưa ai biết | Spike có giới hạn thời gian, prototype, đo thử |
| Mơ hồ về hiện trạng | Thay một hệ thống cũ mà không ai biết hết nó đang làm gì | Đọc code và dữ liệu, chạy song song để so kết quả |

Yêu cầu **mâu thuẫn** (finance muốn một điều, sales muốn điều ngược lại) là một dạng mơ hồ về vấn đề: đằng sau hai yêu cầu thường là hai nhu cầu khác nhau, và việc của bạn là tìm ra chúng rồi đưa người có quyền quyết định.

## Khung trả lời {#structure}

Dùng STAR+L, 2–3 phút. Khác một story kỹ thuật thường ở chỗ Action là một **vòng lặp học**: hỏi, viết giả định, xác nhận, làm bản nhỏ, học, điều chỉnh. Interviewer muốn nghe vòng lặp đó, không chỉ kết quả cuối.

| Phần | Thời lượng | Nội dung |
| --- | --- | --- |
| Headline | 1 câu | “This is about the time I turned a one-line brief into a feature that cut support tickets by a third.” |
| Situation | khoảng 20 giây | Đầu bài là gì, cái gì chưa rõ, vì sao không thể chờ rõ hết rồi mới làm |
| Task | khoảng 10 giây | Phần của bạn; ràng buộc: thời gian, ai có quyền trả lời |
| Action | khoảng 90 giây | Năm bước dưới đây; ít nhất một giả định bị sai và bị bắt sớm |
| Result | khoảng 20 giây | Đã giao gì, có đúng nhu cầu thật không, việc làm rõ sớm tiết kiệm được gì |
| Learning | khoảng 15 giây | Cách bạn bắt đầu một việc mơ hồ từ đó |

### Năm bước của Action

1. **Làm rõ vấn đề trước chi tiết.** Ai dùng, họ đang làm gì thay thế, thành công đo bằng gì, ai có quyền chốt khi các bên khác ý. Một câu hỏi về vấn đề tiết kiệm mười câu hỏi về chi tiết.
2. **Viết giả định thành ví dụ cụ thể.** Một trang: các kịch bản input → output mong đợi, các edge case, những gì **không** làm (non-goals). Ví dụ cụ thể làm lộ hiểu lầm mà một đoạn mô tả che đi: Shape Up gọi một đầu bài vài chữ là “too abstract”, nhưng mockup chi tiết ngay từ đầu là “too concrete”.
3. **Quyết định khi nào đủ để bắt đầu.** Tách quyết định khó đảo ngược (data model, contract với đối tác, luồng tiền, dữ liệu cá nhân) với quyết định dễ đổi (giao diện, ngưỡng, kênh thông báo). Loại đầu cần xác nhận trước; loại sau cứ bắt đầu với một giả định hợp lý rồi đo.
4. **Làm bản nhỏ nhất để học.** Prototype, pilot với vài khách hàng sau feature flag, chạy trên một phần dữ liệu thật. Phần còn chưa chắc nằm sau config hay interface để đổi rẻ.
5. **Cập nhật đều và ghi quyết định.** Mỗi lần giả định đổi, người liên quan biết trong ngày. Quyết định ghi ở chỗ mọi người thấy, kèm ai quyết và vì sao.

### Khi nào đủ để bắt đầu

Bảng này là câu trả lời có sẵn cho follow-up “How did you decide you knew enough to start?”:

| Quyết định | Đảo ngược được? | Cần gì trước khi làm |
| --- | --- | --- |
| Data model, schema lưu tiền hay dữ liệu cá nhân | Khó | Xác nhận bằng văn bản từ người sở hữu nghiệp vụ |
| Contract API với đối tác hay team khác | Khó | Thống nhất trước, có version |
| Giao diện, bộ lọc, kênh gửi thông báo | Dễ | Bắt đầu với giả định, đưa cho người dùng thật, sửa |
| Ngưỡng, quota, timeout, thời gian lưu | Dễ nếu là config | Giá trị mặc định có lý do, đo trên production, ghi lại ai sẽ chốt |

Amazon gọi hai loại này là “one-way door” và “two-way door”. Thư gửi cổ đông năm 2016 của Jeff Bezos viết rằng phần lớn quyết định nên được đưa ra với khoảng 70% thông tin bạn muốn có; chờ tới 90% thường là chậm. Con số đó không phải luật, nhưng nó cho bạn một cách nói rõ ràng trong phỏng vấn: bạn đầu tư thời gian làm rõ vào đúng những quyết định khó đảo ngược.

### Câu hỏi làm rõ dùng được

- “Who will use this, and what are they doing today instead?”
- “What would make this a success in three months, and how would we measure it?”
- “What happens if we do nothing?”
- “What is explicitly out of scope for the first release?”
- “If product and finance disagree on this, who makes the call?”

## Câu trả lời mẫu {#sample}

Hai câu trả lời của những ứng viên giả định, chi tiết và con số đều bịa cho hợp lý, không phải chuyện của bạn. Đọc để thấy khung, rồi viết câu của bạn bằng sự thật của bạn.

### Mẫu 1: một đầu bài một câu

Câu hỏi: “Tell me about a time you worked with unclear requirements.” Khoảng 2 phút 40 giây.

**Headline.** “This is about the time a large customer asked for ‘an audit log’, and I turned that one sentence into a feature we shipped in five weeks instead of the ten we first estimated.”

**Situation.** “I was a senior backend engineer at a B2B HR software company. Sales had told a large prospect we would have ‘an audit log’ before their contract renewal, about two months away. That was the whole brief. Product's first idea was to log every action in the system, and our rough estimate for that was ten weeks, which didn't fit.”

**Task.** “I owned the backend design. My goal was to find out what ‘audit log’ actually had to mean for this customer and for us, and to deliver that before the renewal, without building something we'd have to tear down later.”

**Action.** “I started with the problem, not the feature. Through our account manager I got thirty minutes with two of the customer's admins and their security lead, and I asked them what questions they wanted the log to answer. I wrote their answers down as eight concrete questions, like ‘Who removed this person's admin rights last Tuesday?’ and ‘Which settings changed in the week before payroll ran?’.”

“That page changed the scope. Two of our assumptions were wrong: they didn't need read events at all, only changes, and they cared more about exporting the log to their own security tool than about a screen in our app. Product and the customer's security lead confirmed the page in writing, with a short list of what we would not do in the first release.”

“Then I separated what was hard to change from what was easy. The event format was the one-way door: once customers export events, we can't change them freely. So I spent most of the first week on it: who did it, what action, on which object, values before and after, time, and request ID, stored in an append-only table. The screen, the filters and the export format were two-way doors, so we built the simplest version and let feedback shape them.”

“We released permission changes only, behind a feature flag, to two pilot customers in week three. Their feedback added one field we had missed, a free-text reason for sensitive changes. I sent product and the account manager a short update every Friday, so the renewal conversation never had surprises.”

**Result.** “We shipped in five weeks, covering about ninety percent of what the customer had asked for, and they renewed. Support tickets asking ‘who changed this?’ went from about sixty a month to around fifteen. And the event format hasn't needed a breaking change in the year since.”

**Learning.** “What I took away is to start from the questions a user will ask the system before designing the system. I now write that list first for any vague feature, and product uses the same template for new briefs.”

#### Vì sao câu trả lời này tốt

- **Mơ hồ có thật và có hạn chót**: một câu từ sales, ước tính ban đầu 10 tuần không vừa 2 tháng. Interviewer hiểu ngay vì sao không thể chờ.
- **Hỏi vấn đề trước giải pháp**: “what questions do you want the log to answer” biến một khái niệm thành tám câu hỏi kiểm tra được.
- **Có giả định sai và bị bắt sớm**: không cần read event, export quan trọng hơn màn hình. Story có giả định sai nghe thật hơn story mọi thứ đều đúng.
- **Phân biệt one-way door và two-way door** bằng lời của chính ứng viên: dồn công cho event format, làm nhanh phần dễ đổi. Đây là judgement mức Senior.
- **Pilot sau feature flag** là bản nhỏ nhất để học; feedback thật thêm một field bị thiếu.
- **Đồng thuận nhiều bên**: khách hàng, product, account manager, có xác nhận bằng văn bản và cập nhật hằng tuần. Đúng mô tả “consensus among stakeholders, 3+ people” của mức Senior.
- **Result đo theo nhu cầu thật** (ticket “who changed this?”, gia hạn hợp đồng), không chỉ “we shipped”.

### Mẫu 2: quyết định khi chưa đủ thông tin

Câu hỏi: “Tell me about a time you had to make a decision without all the information.” Khoảng 1 phút 40 giây.

**Câu trả lời:** “This is about launching an integration with a partner whose rate limits nobody could tell us. We were connecting our booking service to a new hotel supplier's API, with a launch date three weeks out. Their documentation had no rate limits, and their support said limits depended on the account and would be set after launch. If we sent too much traffic we'd be throttled during peak; if we were too careful, bookings would queue up and customers would wait.”

“I owned the integration, so I split the decision in two. The parts that were hard to undo were the booking data we exchanged and how we handled a failed booking, so I got those confirmed in writing with the partner's engineers first. The rate limit was easy to change, as long as it wasn't hard-coded. I put all calls behind a client-side rate limiter and a queue, made the limit a runtime config value, and picked a conservative starting point: about half of the highest rate their sandbox accepted before returning errors. I also added a dashboard for throttled responses and queue wait time, and wrote down who would tune the value and when.”

“We launched on the date. In the first week we saw almost no throttling and queue waits of a few seconds at peak, so we doubled the limit in two steps without a deploy, and waits dropped under a second. When the partner finally published our account's limit a month later, we were already within ten percent of it.”

“What I learned is to spend my research time on the decisions that are hard to reverse, and to make the rest cheap to change and easy to measure.”

#### Vì sao câu trả lời này tốt

- **Nói rõ thông tin nào thiếu và cái giá của việc đoán sai ở cả hai phía**: quá nhiều thì bị throttle, quá ít thì khách chờ.
- **Tách quyết định theo khả năng đảo ngược**: phần data và xử lý lỗi được chốt trước, giới hạn tốc độ để thành config.
- **Giả định có căn cứ**: lấy một nửa mức sandbox chịu được, không phải con số tùy ý.
- **Đo để học**: dashboard cho throttle và thời gian chờ, có người chịu trách nhiệm chỉnh. Quyết định ban đầu được sửa bằng dữ liệu, không bằng tranh luận.
- **Ngắn hơn mẫu 1**: hợp với câu hỏi “decision without all the information”, nơi interviewer quan tâm cách bạn suy nghĩ hơn quy mô project.

## Lỗi thường gặp {#pitfalls}

- **Kể như lời than về product.** “The PM never knew what they wanted.” Hại vì: nghe như đổ lỗi, và cho thấy bạn coi việc làm rõ là việc của người khác. Sửa: nói trung tính đầu bài là gì, rồi kể bạn đã làm gì để nó rõ ra.
- **Chờ spec.** “I waited for the full requirements before starting.” Hại vì: đây chính là signal yếu mà câu hỏi muốn tìm. Sửa: kể bước bạn chủ động làm (hỏi, viết giả định, làm prototype) trong lúc chờ.
- **Lao vào code theo giả định riêng.** Không hỏi ai, làm xong mới đưa cho người dùng. Hại vì: rework, và cho thấy bạn không biết khi nào cần xác nhận. Sửa: giả định viết ra và được xác nhận trước những phần khó đảo ngược.
- **Phân tích mãi không bắt đầu.** Ba tuần họp để mọi thứ rõ 100%. Hại vì: chậm, và mức Senior phải biết “đủ để bắt đầu” là bao nhiêu. Sửa: nói rõ bạn bắt đầu khi nào và vì sao lúc đó đã đủ.
- **Story quá nhỏ.** Một ticket mơ hồ, hỏi một câu là xong. Hại vì: đó là phạm vi Junior. Sửa: chọn một project có nhiều stakeholder với nhu cầu khác nhau.
- **Không có giả định nào sai.** Mọi thứ đoán đúng ngay từ đầu. Hại vì: nghe không thật, và bỏ lỡ phần hay nhất của story. Sửa: kể giả định nào sai, bạn phát hiện thế nào, sớm ra sao.
- **Tự chốt quyết định nghiệp vụ.** Tự quyết finance cần gì vì không ai trả lời. Hại vì: đổi phạm vi là quyết định của người sở hữu nghiệp vụ. Sửa: bạn đề xuất kèm ví dụ, người có quyền chốt; không ai trả lời thì nâng lên đúng người, có hạn.
- **Result chỉ là “we shipped”.** Hại vì: câu hỏi là về việc làm đúng thứ cần làm. Sửa: nói kết quả có giải đúng nhu cầu thật không, và việc làm rõ sớm tránh được gì.
- **Learning chung chung.** “Communication is important.” Sửa: một thói quen cụ thể bạn dùng từ đó: trang giả định, danh sách câu hỏi của người dùng, phân loại one-way và two-way door.

## Câu hỏi nối tiếp {#follow-ups}

- **“What assumptions did you make, and which turned out wrong?”** Nêu một giả định sai cụ thể, cách bạn phát hiện (ví dụ cụ thể, pilot, dữ liệu) và nó tốn bao nhiêu khi phát hiện. Phát hiện sớm là điểm cộng, không phải điểm trừ.
- **“How did you decide you knew enough to start?”** Dùng bảng “khi nào đủ để bắt đầu”: phần khó đảo ngược đã được xác nhận, phần còn lại dễ đổi và có cách đo.
- **“What would you have done if product never answered?”** Hỏi lại với một đề xuất cụ thể và hạn chót (“If I don't hear back by Thursday, I'll go with option A”), báo cho lead, và chọn phương án dễ đảo ngược nhất. Không im lặng chờ, cũng không tự quyết phần nghiệp vụ quan trọng.
- **“What if two stakeholders wanted opposite things?”** Tìm nhu cầu đằng sau mỗi yêu cầu, đưa cả hai phương án kèm cái giá lên người có quyền chốt, ghi lại quyết định.
- **“How did you keep everyone aligned as things changed?”** Một kênh và một nhịp cố định (cập nhật hằng tuần, trang quyết định), và báo ngay trong ngày khi một giả định đổi.
- **“What did you build that you later threw away?”** Thật thà: prototype hay một phần bị bỏ, và vì sao cái giá đó chấp nhận được (rẻ, học được điều cần học).
- **“How do you handle requirements that change in the middle of a project?”** Phân biệt thay đổi làm lệch mục tiêu với thay đổi chi tiết; nói cái giá (thời gian, scope) và để người sở hữu chọn; thiết kế phần dễ đổi từ đầu.

## Tự kiểm tra {#self-check}

```quiz
q: Ở mức Senior, story nào hợp nhất cho câu “Tell me about a time you worked with unclear requirements”?
- Một ticket mô tả thiếu một field, hỏi PM một câu là rõ
- Một project chỉ có một câu đầu bài, nhiều stakeholder với nhu cầu khác nhau, bạn dựng ra sự rõ ràng cho cả nhóm *
- Một lần bạn tự đoán yêu cầu và đoán đúng
- Một lần bạn chờ spec đầy đủ rồi làm rất nhanh
why: Rubric mức Senior mô tả một project mơ hồ cần đồng thuận giữa nhiều stakeholder, từ 3 người trở lên. Một ticket thiếu field là phạm vi Junior; chờ spec là signal yếu.
q: Đầu bài là “We need an audit log.” Câu hỏi đầu tiên nào tốt nhất?
- “Which database should we use?”
- “How many columns should the table have?”
- “Who will read this log, and what questions do they need it to answer?” *
- “When is the deadline?”
why: Hỏi về vấn đề (ai dùng, để làm gì) định nghĩa phạm vi; các câu hỏi chi tiết chỉ có ý nghĩa sau khi biết vấn đề. Deadline quan trọng nhưng không làm đầu bài rõ hơn.
q: Quyết định nào cần xác nhận trước khi bắt đầu, thay vì làm theo giả định rồi sửa?
- Màu sắc và bộ lọc của màn hình xem log
- Format của event mà khách hàng sẽ export sang hệ thống của họ *
- Ngưỡng cảnh báo đặt trong config
- Thứ tự các cột trong bảng hiển thị
why: Khi khách hàng đã dùng format event, đổi nó là breaking change: đó là one-way door. Các lựa chọn còn lại là two-way door, đổi được rẻ sau khi có feedback.
q: Không ai biết giới hạn tốc độ của API đối tác. Cách làm nào tốt nhất?
- Chờ đối tác công bố rồi mới làm integration
- Hard-code một con số lớn để không bị chậm
- Đặt giới hạn thành config với giá trị khởi đầu có căn cứ, đo throttle và thời gian chờ, chỉnh sau khi có dữ liệu *
- Không giới hạn, để đối tác tự chặn
why: Giới hạn tốc độ dễ đảo ngược nếu nó là config. Giá trị khởi đầu có lý do cộng với đo đạc biến một giả định thành một quyết định được kiểm chứng; chờ thì trễ launch, đoán bừa thì rủi ro.
q: Câu Learning nào tốt nhất cho story này?
- “I learned that communication is important.”
- “I learned to always ask for a full spec before starting.”
- “I now write down the questions users will ask the system before designing it, and product uses that template for new briefs.” *
- “I learned that product managers are often unclear.”
why: Learning tốt là một hành vi cụ thể đã thay đổi, có bằng chứng được dùng lại. “Always ask for a full spec” đi ngược bài học; câu cuối đổ lỗi cho người khác.
```

# Thực hành {#practice}

## Viết câu chuyện của bạn {#your-story}

Viết chuyện thật của bạn trong notebook, không viết vào đây. Bỏ tên khách hàng và đối tác; số tuyệt đối là bí mật thì dùng tỷ lệ.

### Tìm ứng viên

Trả lời nhanh, mỗi câu một dòng, rồi chọn chuyện mạnh nhất:

- Lần nào bạn nhận một việc chỉ có một câu mô tả?
- Lần nào hai bên muốn hai điều ngược nhau, và bạn là người làm rõ?
- Lần nào bạn phải thay một hệ thống cũ mà không ai biết hết nó làm gì?
- Lần nào bạn quyết định khi thiếu một thông tin quan trọng (giới hạn, traffic, quy định chưa ban hành)?
- Lần nào một giả định của bạn sai, và bạn phát hiện nó trước khi quá muộn?

Story tốt có: nhiều người với nhu cầu khác nhau, ít nhất một giả định sai bị bắt sớm, một quyết định về khả năng đảo ngược, và kết quả đo theo nhu cầu thật.

### Điền vào notebook

| Mục ghi chú | Viết gì |
| --- | --- |
| Situation | Đầu bài nguyên văn (một câu), cái gì chưa rõ, vì sao không thể chờ, có những ai liên quan |
| Task | Phần của bạn; ràng buộc: thời gian, ai có quyền trả lời, cái gì không được sai |
| Action | Câu hỏi bạn đã hỏi; trang giả định và ai xác nhận; giả định nào sai; phần khó đảo ngược và phần dễ đổi; bản nhỏ nhất bạn làm; cách cập nhật mọi người |
| Result | Đã giao gì, có giải đúng nhu cầu thật không (số), việc làm rõ sớm tránh được gì; Learning là thói quen bạn dùng từ đó |
| Dùng cho câu hỏi | unclear requirements, decision without all the information, don't know where to start, conflicting requirements, requirements changed mid-project |

### Checklist trước khi tập nói

- Có headline một câu
- Nói được đầu bài nguyên văn và cái gì chưa rõ
- Có ít nhất một câu hỏi về vấn đề, không chỉ về chi tiết
- Có ít nhất một giả định sai, kèm lúc phát hiện
- Nói rõ phần nào cần xác nhận trước và vì sao
- Tách “I” với “we”, tách “I proposed” với “they decided”
- Result có số và nói về nhu cầu thật
- Không câu nào chê product hay khách hàng

### Tập nói

1. Viết thành 6–8 gạch đầu dòng, không viết thành bài văn để đọc.
2. Nói to bằng tiếng Anh, ghi âm, bấm giờ. Mục tiêu 2–3 phút.
3. Nghe lại: vòng lặp hỏi → giả định → xác nhận → bản nhỏ → điều chỉnh có nghe rõ không? Giả định sai có được nói ra không?
4. Nhờ một người hỏi ba follow-up ở mục Câu hỏi nối tiếp, nhất là “What if product never answered?”.
5. Làm bản 90 giây cho câu “decision without all the information”: giữ Situation, dồn trọng tâm vào phần tách one-way và two-way door.
6. Sau một tuần, kể lại không nhìn ghi chú. Chỗ nào quên là chỗ chưa rõ trong chính câu chuyện của bạn.

## Tài liệu tham khảo {#references}

- [Tech Interview Handbook: Behavioral interview rubrics](https://www.techinterviewhandbook.org/behavioral-interview-rubrics/): mục “Ability to work in an unstructured environment”, với bảng phân biệt Junior, Senior, Staff theo phạm vi và số người cần đồng thuận.
- [Tech Interview Handbook: The 30 most common behavioral questions](https://www.techinterviewhandbook.org/behavioral-interview-questions/): có “Tell me about a time you needed information from someone who wasn't responsive. What did you do?”, một follow-up hay đi cùng story này.
- [Shape Up, chương “Principles of Shaping”](https://basecamp.com/shapeup/1.1-chapter-02) (Basecamp): đầu bài vài chữ là “too abstract”, wireframe chi tiết là “too concrete”; việc đã được định hình thì “rough, solved, bounded”, có nói rõ cái không làm.
- [Amazon: 2016 Letter to Shareholders](https://www.aboutamazon.com/news/company-news/2016-letter-to-shareholders): mục “High-Velocity Decision Making”: quyết định đảo ngược được (“two-way doors”) dùng quy trình nhẹ; phần lớn quyết định nên đưa ra với khoảng 70% thông tin bạn muốn có.
- [Amazon Leadership Principles](https://www.amazon.jobs/content/en/our-workplace/leadership-principles): “Bias for Action” (nhiều quyết định đảo ngược được, không cần nghiên cứu quá lâu) và “Customer Obsession”, hai principle mà câu hỏi này hay được dùng để chấm.
- [Design Docs at Google](https://www.industrialempathy.com/posts/design-docs-at-google/) (Malte Ubl): mục “Goals and non-goals”: viết ra cái sẽ làm và cái cố ý không làm, một cách khác của trang giả định.
