# Lý thuyết {#theory}

## Câu hỏi này kiểm tra gì {#assess}

Mục này không phải một câu hỏi riêng. Nó là cách mọi story của bạn được chấm khi bạn ứng tuyển Senior. Ở vòng Senior, behavioral round thường quyết định **level**, không chỉ đậu hay rớt: cùng một story có thể được ghi “hire ở mid-level” hay “hire ở Senior”, tùy những gì bạn nói ra.

### Level khác nhau ở đâu

Tên level mỗi công ty một khác, nhưng các career framework công khai mô tả cùng một trục tăng dần. Ví dụ Dropbox Engineering Career Framework đi từ “I execute on defined projects” ở IC2, tới “I independently identify the right solutions to solve ambiguous, open-ended problems” ở IC3, tới mục tiêu nhiều năm, nhiều team ở Staff (IC5). Tóm lại theo bốn trục:

| Trục | Mid-level | Senior | Staff |
| --- | --- | --- | --- |
| Vấn đề | Đã được định nghĩa, có hướng dẫn | Mơ hồ, mở; tự tìm ra giải pháp đúng | Định nghĩa cả “làm gì” lẫn “làm thế nào” cho nhiều team |
| Ownership | Một task, một tính năng | Một project hay một hệ thống, từ thiết kế tới vận hành | Mục tiêu dài hạn của nhiều team |
| Tầm ảnh hưởng | Trong team, có lead định hướng | Team mình và các team liên quan tới project | Roadmap của các team khác |
| Khung thời gian | Vài tuần | Một quý tới một năm | Nhiều năm |

Interviewer nghe story của bạn và tự hỏi: story này nằm ở cột nào? Bạn ứng tuyển Senior thì story phải nằm ở cột giữa, và có độ sâu kỹ thuật để tin được.

### Bảy signal: mid-level nói thế nào, Senior nói thế nào

Các signal được liệt kê trong ghi chú của mục này. Điều quan trọng là chúng **nghe** khác nhau thế nào ở hai level:

| Signal | Câu kiểu mid-level | Câu kiểu Senior |
| --- | --- | --- |
| Ownership | “I fixed the bug in the ticket.” | “I fixed it, then added the alert and a runbook so on-call could handle it without me.” |
| Scope | “I built the endpoint.” | “Three teams called that endpoint, so I versioned it and wrote the migration guide for them.” |
| Ambiguity | “I waited for the final spec.” | “The spec was vague, so I listed the three questions that decided the design and got answers from product in one meeting.” |
| Influence | “My lead decided to use it.” | “I built a small prototype with real numbers, and the other team agreed to switch.” |
| Judgement | “We used Kafka because it's the standard.” | “I chose an outbox table over CDC because nobody could operate Debezium yet, accepting about a second of extra delay.” |
| Growing others | “I answered questions when people asked.” | “I paired with the new engineer on his first two tickets and turned his questions into an onboarding doc.” |
| Learning | “It went fine.” | “Since then I write the rollback plan before the rollout plan.” |

Câu kiểu Senior có ba điểm chung: một quyết định chủ động, một lý do, và một tác động vượt ra ngoài việc được giao.

### Red flag riêng của vòng Senior

Ngoài các red flag trong ghi chú (đổ lỗi, chỉ làm đúng ticket, không biết số liệu, không có phương án khác, learning chung chung), vòng Senior còn trừ điểm ba kiểu:

- **Anh hùng một mình.** “I stayed up all night and fixed it alone” cho thấy hệ thống phụ thuộc vào một người. Senior được kỳ vọng làm cho hệ thống không cần anh hùng.
- **Chỉ có chiến lược, không có kỹ thuật.** Senior backend vẫn phải chứng minh tự tay làm được: mỗi story cần một lớp kỹ thuật cụ thể.
- **Khiêm tốn tới mức mất bằng chứng.** “I just helped a little” được ghi đúng như vậy. Interviewer không tự suy ra phần đóng góp bạn không nói.

## Khung trả lời {#structure}

### Một lớp trên STAR+L, không phải khung mới

Vẫn kể theo STAR+L trong 2–3 phút. Thêm signal không làm câu trả lời dài hơn: bớt chi tiết công việc, thêm quyết định. Mỗi phần của STAR+L là chỗ tự nhiên cho một vài signal:

| Phần | Signal nên lộ ra | Câu dùng được |
| --- | --- | --- |
| Headline | Scope | “…a service that three teams depended on.” |
| Situation | Ambiguity, mức độ quan trọng | “Nobody knew yet how many orders were affected.” |
| Task | Ownership | “There was no ticket for the root cause, so I…” |
| Action | Judgement, influence, growing others | “I considered…”, “Their team was worried about…, so I…”, “I paired with…” |
| Result | Scope của impact, độ bền | “…and the reconciliation script was switched off.” |
| Learning | Learning | “Since then, I…” |

### Bước 1: Đọc câu hỏi ra signal chính

Mỗi câu hỏi dò 1–2 signal; danh sách câu hỏi theo signal có trong ghi chú. Đặt signal đó lên đầu story: câu hỏi về ambiguity thì Situation nhấn vào điều chưa rõ, câu hỏi về influence thì Action nhấn vào người cần thuyết phục. Đừng cố nhét đủ bảy signal vào một story: 2–3 signal rõ mạnh hơn bảy signal mờ.

Không chắc câu hỏi muốn gì, được phép hỏi lại: “Would you like a technical example, or one about working with other teams?”

### Bước 2: Chọn story có tầm Senior

Story tốt cho vòng Senior có ít nhất ba trong bốn điều: vấn đề lúc đầu chưa rõ; bạn là người dẫn dắt; công việc vượt ranh giới team; có một quyết định khó với cái giá thật. Chỉ có story tầm nhỏ thì kể phần bạn đã mở rộng nó: chia sẻ cho team khác, viết guideline, biến thành thư viện dùng chung.

### Bước 3: Kể quyết định, không kể công việc

Mỗi bước trong Action có hai câu: một câu bạn làm gì, một câu vì sao. Câu “vì sao” là chỗ judgement hiện ra; thiếu nó thì Action chỉ còn là danh sách việc. Với mỗi quyết định lớn, nêu phương án bị loại và cái giá bạn chấp nhận.

### Bước 4: Kết bằng điều còn lại sau bạn

Kết quả kiểu Senior bền: alert, test, tài liệu, process, thư viện vẫn chạy sau khi bạn chuyển sang việc khác. Nếu biết, nói chuyện gì xảy ra vài tháng sau: metric có giữ không, team khác có dùng lại không.

## Câu trả lời mẫu {#sample}

Câu hỏi: “Tell me about the most complex project you owned end to end.” Cùng một chuyện, kể ở hai level. Đây là chuyện chung chung của một backend engineer, không phải chuyện của bạn.

### Bản mid-level, để so sánh

“We had a problem where some orders didn't reach the warehouse system. My lead asked me to fix it, so I implemented the outbox pattern. I created an outbox table, wrote a scheduler that publishes the events to Kafka, and added unit tests. After we deployed it, the problem was solved and the warehouse got all the orders. I learned a lot about Kafka.”

Đúng STAR, nhưng: việc được giao sẵn, không có gì mơ hồ, không có phương án khác, không có người nào cần thuyết phục, kết quả không có số, learning chung chung. Interviewer sẽ ghi: làm tốt một task đã được định nghĩa.

### Bản Senior

Khoảng 2 phút 30 giây.

**Headline.** “I'd pick the project where I made order events reliable between our order service and the warehouse system, which three teams depended on.”

**Situation.** “Our order service saved an order, then published an event to Kafka as a separate step. If the service restarted or Kafka was unavailable in between, the event was lost and the warehouse never shipped the order. Operations ran a daily script to catch these, and still around thirty orders a week shipped a day late.”

**Task.** “There was a ticket for the script, but none for the root cause. I wrote up the problem with those numbers and asked my manager to let me own the fix for the quarter.”

**Action.** “First I measured it properly. Comparing the orders table with the consumed events showed the losses clustered around deployments, which pointed at the gap between the database commit and the publish.”

“I compared three designs. A distributed transaction across the database and Kafka was not realistic with our stack. Change data capture with Debezium was the cleanest, but nobody on the team could operate it yet. So I chose a transactional outbox: the event is written in the same transaction as the order, and a relay publishes it afterwards. I accepted up to a second of extra delay and some extra database load, and wrote down CDC as the next step if the load grew.”

“An outbox delivers at least once, so the warehouse consumer had to handle duplicates. Their team was worried about the extra work, so I wrote the deduplication change for their consumer myself and they reviewed it. I also paired with a junior engineer on the relay, and he went on to own it. We rolled out one event type at a time, with a dashboard comparing the old and new paths.”

**Result.** “Over the next two months lost events went to zero, the daily script was switched off, and late shipments from this cause stopped. Later, two other teams reused the outbox module for their own events.”

**Learning.** “What I took away is that the hard part of a reliability fix is usually the contract with the consumers, not the code. Now I talk to the consuming teams before I choose a design, not after.”

#### Signal nằm ở đâu trong câu trả lời

| Câu trong câu trả lời | Signal |
| --- | --- |
| “…which three teams depended on.” | Scope |
| “…none for the root cause. I wrote up the problem… and asked… to own the fix.” | Ownership, ambiguity |
| “First I measured it properly… clustered around deployments” | Ambiguity: biến triệu chứng thành nguyên nhân có bằng chứng |
| “I compared three designs… accepted up to a second of extra delay… CDC as the next step” | Judgement on trade-offs |
| “Their team was worried… so I wrote the deduplication change… they reviewed it.” | Influence without authority |
| “I paired with a junior engineer… he went on to own it.” | Growing others |
| “…the daily script was switched off… two other teams reused the outbox module.” | Scope của impact, độ bền |
| “Now I talk to the consuming teams before I choose a design” | Learning |

Lưu ý: bản Senior không dài gấp đôi bản mid-level vì có nhiều việc hơn. Nó dài hơn vì có **lý do** và **người**.

## Lỗi thường gặp {#pitfalls}

- **Đúng STAR nhưng tầm mid-level.** Triệu chứng: task được giao sẵn, spec rõ, không ai phản đối. Vì sao hại: kể hay vẫn bị chấm mid-level. Sửa: chọn story có điều chưa rõ, có người cần thuyết phục, có quyết định khó; hoặc nói phần bạn đã mở rộng.
- **Nhận quá phần.** Triệu chứng: “I led the migration” trong khi bạn làm một phần. Vì sao hại: follow-up hỏi chi tiết phần không phải của bạn, và cả story mất độ tin. Sửa: nói đúng vai trò; tầm Senior đến từ quyết định của bạn, không từ chức danh.
- **Khiêm tốn quá mức.** Triệu chứng: “I just helped a bit”, “it was nothing special”. Vì sao hại: interviewer chỉ ghi điều bạn nói, nên phần đóng góp biến mất khỏi ghi chép. Sửa: nói sự thật về phần của bạn bằng giọng trung tính, có số; không cần tô vẽ, chỉ cần không giấu.
- **Đổ lỗi.** Triệu chứng: “Management didn't listen”, “QA missed it”. Vì sao hại: thấy thiếu ownership và khó làm việc cùng. Sửa: nói ràng buộc một cách trung tính, rồi nói bạn đã làm gì trong ràng buộc đó.
- **Anh hùng một mình.** Triệu chứng: story kết thúc ở lúc bạn sửa xong lúc 3 giờ sáng. Vì sao hại: thấy hệ thống và team phụ thuộc vào bạn. Sửa: thêm phần ngăn lặp lại và phần chia sẻ kiến thức.
- **Chỉ có kỹ thuật, không có người.** Triệu chứng: Action toàn cơ chế, không ai khác xuất hiện. Vì sao hại: không có bằng chứng influence hay collaboration, hai thứ được kỳ vọng ở Senior. Sửa: mỗi story ít nhất một bước về người.
- **Trade-off không có giá.** Triệu chứng: “We chose X because it's the best.” Vì sao hại: không có lựa chọn nào miễn phí; nói vậy là chưa nghĩ tới cái giá. Sửa: nêu phương án bị loại và điều bạn chấp nhận mất.

## Câu hỏi nối tiếp {#follow-ups}

Follow-up ở vòng Senior dò xem quyết định là của bạn và bạn hiểu cái giá của nó.

- **“What was the alternative?”** Nêu 1–2 phương án thật đã cân nhắc, tiêu chí so sánh và vì sao loại. Không có phương án nào thì nói lúc đó vì sao không cần, và bây giờ bạn sẽ cân nhắc gì.
- **“Who disagreed, and why?”** Kể nỗi lo của họ một cách công bằng, như thể họ đang nghe. Rồi nói bạn đã đáp lại bằng gì: dữ liệu, prototype, thay đổi thiết kế, hay chấp nhận ý của họ.
- **“What did it cost?”** Thời gian của bạn và team, độ phức tạp vận hành, điều bị hoãn lại. Senior biết mọi lựa chọn đều có giá.
- **“What happened six months later?”** Kiểm tra độ bền. Nói metric còn giữ không, ai đang own, có gì phải sửa lại. Không biết vì đã chuyển việc thì nói thật và nói bạn đã bàn giao thế nào.
- **“Why was this the right thing to work on?”** Kiểm tra cách ưu tiên. Nối với chi phí hay rủi ro cho business: “Thirty late shipments a week, plus an engineer's time on the script every day.”
- **“What did your manager do, and what did you do?”** Kiểm tra mức tự chủ. Nói rõ manager giúp ở đâu (ưu tiên, kết nối người), còn quyết định kỹ thuật là của bạn.
- **“What would a more senior engineer have done differently?”** Kiểm tra bạn thấy bước tiếp theo của mình. Một câu trả lời tốt: nhìn rộng hơn một bước, ví dụ biến giải pháp thành chuẩn chung cho mọi service ngay từ đầu.

## Tự kiểm tra {#self-check}

```quiz
q: Hai ứng viên kể cùng một project, cùng kết quả. Điều gì làm một người được chấm ở mức Senior?
- Người đó dùng nhiều thuật ngữ kỹ thuật hơn
- Người đó kể dài hơn và chi tiết hơn
- Người đó tự phát hiện vấn đề, nêu các phương án và cái giá, và kéo team khác đi cùng *
- Người đó có chức danh lead
why: Level được chấm theo ownership, ambiguity, judgement và influence lộ ra trong story, không theo độ dài hay chức danh.
q: “Nobody owned alerting for this flow, so I wrote the runbook and set up the alerts before I closed the ticket.” Câu này cho signal nào rõ nhất?
- Ownership *
- Influence without authority
- Growing others
- Ambiguity
why: Bạn nhận phần việc không ai giao và đi tới cùng, kể cả phần vận hành sau khi code xong.
q: Bạn chỉ có story tầm nhỏ: một bug trong một service. Cách nào tốt nhất?
- Nói rằng bạn dẫn dắt cả project để story nghe lớn hơn
- Kể đúng vai trò, và nói phần bạn đã mở rộng: guideline, kiểm tra tự động, chia sẻ cho team khác *
- Không kể story đó, chỉ kể chuyện của team
- Kể thật ngắn để interviewer hỏi sang chuyện khác
why: Phóng đại sẽ lộ ở follow-up. Phần mở rộng là bằng chứng scope thật, dù story bắt đầu nhỏ.
q: Câu nào thể hiện judgement on trade-offs?
- “We used Kafka because it's the industry standard.”
- “I chose an outbox table over CDC because nobody could operate Debezium yet, accepting about a second of extra delay.” *
- “I used the best tool for the job.”
- “My lead told me to use an outbox, so I did.”
why: Có phương án bị loại, lý do gắn với bối cảnh thật, và cái giá được chấp nhận. Ba câu kia không có lựa chọn nào.
q: Ứng viên nói “I just helped a little, the team did most of it” dù thực ra đã thiết kế giải pháp. Hệ quả là gì?
- Interviewer đánh giá cao sự khiêm tốn và tự hiểu đóng góp thật
- Interviewer không ghi được bằng chứng về phần đóng góp đó *
- Không ảnh hưởng gì vì interviewer sẽ hỏi lại
- Được cộng điểm teamwork
why: Interviewer chỉ ghi điều bạn nói ra. Không phải lúc nào cũng còn thời gian để hỏi lại, và người chấm ở hiring committee chỉ đọc ghi chép.
q: Follow-up “What happened six months later?” chủ yếu kiểm tra điều gì?
- Trí nhớ của bạn
- Kết quả có bền không, và bạn có own nó sau khi ra mắt không *
- Bạn có còn làm ở công ty đó không
- Bạn có biết dùng dashboard không
why: Kết quả kiểu Senior còn đứng sau khi bạn chuyển việc: metric giữ được, có người own, có thể đã được team khác dùng lại.
```

# Thực hành {#practice}

## Viết câu chuyện của bạn {#your-story}

Bài tập: kiểm tra signal cho story bạn đã viết ở mục STAR+L, rồi viết lại các câu yếu nhất. Story thật chỉ viết trong notebook của app, không viết vào `data/`.

### Viết vào notebook

| Mục ghi chú | Viết gì |
| --- | --- |
| Situation | Story được kiểm tra: tên ngắn và headline. Story này nằm ở cột nào của bảng level? Vì sao? |
| Task | Bảng kiểm tra signal: mỗi dòng một signal, câu trong story chứng minh nó, hoặc “thiếu”. |
| Action | 2–3 câu yếu nhất, viết lại thành câu kiểu Senior (mỗi câu có quyết định, lý do, tác động). |
| Result | Red flag bạn tìm thấy và đã sửa. Thời gian trước và sau khi viết lại. |
| Dùng cho câu hỏi | Các câu hỏi dò signal mà story này phục vụ tốt nhất. |

### Câu hỏi để đào signal

- Việc gì trong chuyện này bạn làm mà không ai giao?
- Lúc bắt đầu, điều gì chưa ai biết? Bạn làm rõ nó bằng cách nào?
- Ai không đồng ý, và họ lo điều gì?
- Bạn đã loại phương án nào, vì sao? Lựa chọn cuối cùng có giá gì?
- Ai giỏi lên nhờ project này?
- Điều gì vẫn chạy sau khi bạn rời project: alert, tài liệu, thư viện, process?
- Nếu làm lại, bạn sẽ làm khác ở đâu?

Câu nào trả lời “không có” là chỗ story đang ở tầm mid-level. Hoặc đào thêm sự thật bạn chưa kể, hoặc chọn story khác cho slot đó. Đừng thêm điều không xảy ra.

### Luyện nói

1. Ghi âm story bản cũ, rồi bản đã viết lại. Bấm giờ: bản mới vẫn phải trong 2–3 phút.
2. Nghe bản mới với một bảng đếm: mỗi lần nghe một signal thì đánh dấu. Mục tiêu: 2–3 signal rõ, ít nhất một trade-off và một bước về người.
3. Đếm “we” ở chỗ đáng ra là “I”, và những câu khiêm tốn làm mất phần đóng góp.
4. Luyện các follow-up ở trên, mỗi câu trả lời dưới 30 giây.
5. Lặp lại với mọi story trong story bank trước buổi phỏng vấn đầu tiên.

## Tài liệu tham khảo {#references}

- [Tech Interview Handbook: Behavioral interview rubrics](https://www.techinterviewhandbook.org/behavioral-interview-rubrics/): mục “How behavioral interviews are evaluated” và ví dụ trả lời theo từng tiêu chí (proactive, unstructured environment, conflict resolution, growth).
- [Amazon Leadership Principles](https://www.amazon.jobs/content/en/our-workplace/leadership-principles): một ví dụ công khai về các signal được viết thành tiêu chí chấm. Đọc “Ownership”, “Are Right, A Lot”, “Earn Trust”, “Have Backbone; Disagree and Commit” và “Hire and Develop the Best”.
- [Dropbox Engineering Career Framework](https://dropbox.github.io/dbx-career-framework/): so sánh mục Scope và Collaborative Reach của Software Engineer qua các level IC2, IC3, IC4, IC5 để thấy trục tăng dần của ownership, ambiguity và tầm ảnh hưởng.
- [Amazon: SDE II interview prep](https://www.amazon.jobs/content/en/how-we-hire/sde-ii-interview-prep): mô tả kỳ vọng SDE II (tự chủ, đánh đổi giữa tính năng và vận hành) và cách chuẩn bị behavioral.
