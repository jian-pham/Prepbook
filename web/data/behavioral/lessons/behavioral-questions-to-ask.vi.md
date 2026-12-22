# Lý thuyết {#theory}

## Câu hỏi này kiểm tra gì {#assess}

Cuối gần như mọi vòng: "Do you have any questions for us?" Năm phút này có hai việc cùng lúc:

- **Interviewer đánh giá bạn.** Câu hỏi của bạn cho thấy bạn nghĩ về công việc ở mức nào. Ứng viên junior hỏi về công nghệ và phúc lợi; ứng viên Senior hỏi về cách team ra quyết định, vận hành production, nợ kỹ thuật, ai sở hữu cái gì. Đây cũng là ấn tượng cuối cùng của buổi, thường được nhớ rõ nhất.
- **Bạn đánh giá họ.** Đây là lúc duy nhất bạn hỏi được người sẽ làm việc cùng: team có hợp không, việc có thật sự ở mức Senior không, on-call có chịu được không. Trả lời ở đây giúp bạn so các offer, và tránh lặp lại một lần chọn sai.

Bốn điều interviewer nghe trong câu hỏi của bạn:

- **Curiosity**: bạn quan tâm thật tới bài toán của họ, không chỉ tới offer.
- **Seniority**: câu hỏi chạm tới trade-off, ownership, vận hành, cách ra quyết định.
- **Listening**: câu hỏi nối với điều họ vừa nói trong buổi, không phải đọc từ danh sách.
- **Preparation**: không hỏi điều đã có trên website hay trong job description.

| Mạnh | Yếu |
| --- | --- |
| "You mentioned splitting the monolith. How do you decide which piece goes first, and how do you check the new service behaves like the old one?" | "No, I think you covered everything." |
| "What does a typical incident look like, and what happens after it?" | "What tech stack do you use?" (đã ghi trong job description) |
| "What would success look like in the first six months?" | "How many days of holiday do I get?" (ở vòng kỹ thuật) |
| Câu mở: "how", "what", "tell me about the last time" | Câu có / không: "Do you do code review?" |

## Khung trả lời {#structure}

### Bao nhiêu câu, hỏi câu nào trước

- Chuẩn bị **2–3 câu cho mỗi loại người phỏng vấn** (engineer, hiring manager, recruiter, người quản lý cấp trên), và một danh sách dự phòng khoảng 10 câu.
- Thường chỉ có khoảng 5 phút: hỏi 2–3 câu, câu quan trọng nhất trước.
- Thứ tự gợi ý: **một câu nối với điều vừa nghe** (cho thấy bạn lắng nghe), **một câu về công việc** (team, kiến trúc, on-call), **một câu về thành công hay phát triển**.
- Luôn giữ một câu dự phòng cho lúc họ đã trả lời hết những gì bạn định hỏi.

### Chọn theo người phỏng vấn

| Người | Hỏi về | Không hỏi |
| --- | --- | --- |
| Engineer | Việc hằng ngày, code review, on-call, incident, kiến trúc, nợ kỹ thuật, họ thích và không thích gì | Lương, đánh giá hiệu suất của bạn |
| Hiring manager | Kỳ vọng, thành công trong 6–12 tháng, thách thức lớn nhất, cách đặt ưu tiên, con đường phát triển | Chi tiết kỹ thuật quá hẹp |
| Người quản lý cấp trên | Hướng đi của công ty, vai trò của team trong đó, rủi ro lớn nhất năm nay | Chi tiết quy trình hằng ngày |
| Recruiter | Quy trình, thời gian, cấu trúc team, khoảng lương, phúc lợi, chính sách remote | Câu hỏi kỹ thuật sâu |

Hỏi **cùng một câu quan trọng** (ví dụ về on-call) với hai người khác nhau là cách tốt để so câu trả lời. Khác với hỏi một câu chung chung cho mọi người mà không nghĩ tới vai trò của họ.

### Cách tạo một câu hỏi nối với điều vừa nghe

Ghi chú ngắn trong buổi. Tới cuối, chọn một điều họ đã nhắc và hỏi về **cách** hay **vì sao**: "You mentioned X. How do you...?", "You said Y was hard. What made it hard, and what did you try?". Câu này khó soạn trước, nên nó là tín hiệu lắng nghe mạnh nhất.

### Nghe câu trả lời

Câu hỏi chỉ có giá trị nếu bạn nghe kỹ câu trả lời. Ghi lại ngay sau buổi: câu trả lời, ai nói, và điều làm bạn lo. Dấu hiệu nên để ý:

| Dấu hiệu tốt | Red flag |
| --- | --- |
| Câu trả lời cụ thể, có ví dụ gần đây | Mơ hồ, toàn nói chung chung, không có ví dụ |
| Thừa nhận khó khăn và nói đang làm gì với nó | "We don't really have problems." |
| On-call có rotation, có runbook, sau incident có postmortem không đổ lỗi | "Everyone just jumps in when something breaks." |
| Nói được thành công trong 6 tháng là gì | Không ai nói được kỳ vọng với vị trí này |
| Các interviewer nói giống nhau về cùng một chuyện | Mỗi người nói một kiểu về cùng một quy trình |

## Câu trả lời mẫu {#sample}

Phần này là một kho câu hỏi cho ứng viên Senior backend, xếp theo chủ đề. Đừng hỏi hết: chọn 2–3 câu hợp với người phỏng vấn và với điều bạn cần biết để quyết định. Câu nào đã có câu trả lời trên website thì bỏ.

### Team

| Câu hỏi | Hỏi ai | Câu trả lời cho bạn biết gì |
| --- | --- | --- |
| "How is the team structured, and who would I work with most closely day to day?" | Hiring manager | Quy mô, tỷ lệ senior, bạn có phải senior duy nhất không |
| "Why is this position open? Is it a new role or a backfill?" | Hiring manager, recruiter | Team đang lớn hay đang mất người; nếu thay người, vì sao người cũ đi |
| "How long have people on the team been here?" | Engineer | Tỷ lệ nghỉ việc; kiến thức có tập trung vào một hai người không |
| "Tell me about a recent technical disagreement on the team. How was it resolved?" | Engineer | Cách ra quyết định, mức an toàn khi nói khác ý, vai trò của senior |
| "What does a typical week look like for an engineer here?" | Engineer | Tỷ lệ họp và thời gian tập trung; việc vặt chiếm bao nhiêu |

### Kiến trúc và việc kỹ thuật

| Câu hỏi | Hỏi ai | Câu trả lời cho bạn biết gì |
| --- | --- | --- |
| "What's the hardest technical problem the team is working on this year?" | Engineer, hiring manager | Việc có đúng mức Senior không; bạn sẽ làm gì trong năm đầu |
| "Which part of the system are you least happy with, and why hasn't it been fixed yet?" | Engineer | Mức thật thà; nợ kỹ thuật lớn nhất; cách ưu tiên trả nợ |
| "How are design decisions made and recorded? Do you write design docs or ADRs?" | Engineer | Mức trưởng thành về engineering; senior có ảnh hưởng được tới thiết kế không |
| "How is tech debt handled: is there time set aside, or does it compete with features every sprint?" | Engineer, hiring manager | Hệ thống có bền vững không, hay chỉ chạy theo feature |
| "How long does a change take from merge to production, and how often do you deploy?" | Engineer | Tốc độ và độ an toàn khi release (deployment frequency, change lead time trong DORA metrics) |
| "How do you test a change that crosses service boundaries?" | Engineer | Contract test, môi trường staging, hay test bằng production |

### On-call và vận hành

| Câu hỏi | Hỏi ai | Câu trả lời cho bạn biết gì |
| --- | --- | --- |
| "How is on-call organised: how many people in the rotation, how often are you paged, and is it the team that builds the service?" | Engineer | Tải on-call thật; ai xây thì người đó vận hành, hay một team khác gánh |
| "What does a typical incident look like, and what happens after it?" | Engineer | Có postmortem không, có đổ lỗi không, action item có được làm không |
| "When did an incident last really hurt, and what changed afterwards?" | Engineer, hiring manager | Team có học từ incident không, hay sửa xong là quên |
| "Do you have SLOs or error budgets, and do they ever change what the team works on?" | Engineer | Reliability có được đo và có trọng lượng khi đặt ưu tiên không |

Để so sánh: SRE book của Google (chương "Being On-Call") đặt mục tiêu không quá 25% thời gian cho on-call, và tính rằng mỗi incident tốn trung bình khoảng 6 giờ (tìm nguyên nhân, sửa, viết postmortem), nên tối đa khoảng 2 incident mỗi ca 12 giờ. Đó là mục tiêu của một công ty cụ thể, không phải chuẩn chung, nhưng là mốc tốt để biết câu trả lời bạn nghe nặng hay nhẹ.

### Phát triển và kỳ vọng

| Câu hỏi | Hỏi ai | Câu trả lời cho bạn biết gì |
| --- | --- | --- |
| "What would success look like in this role after six months? After a year?" | Hiring manager | Kỳ vọng có rõ không; họ đã nghĩ về vị trí này chưa |
| "What separates the senior engineers who do well here from those who struggle?" | Hiring manager, engineer | Tiêu chuẩn thật của họ, thường khác với chữ trong job description |
| "How do senior engineers grow here: technical track, tech lead, management?" | Hiring manager | Có career ladder không; có lên được staff mà không phải làm quản lý không |
| "Can you tell me about someone who grew from senior to staff here? What did they do?" | Hiring manager | Con đường đó có thật, hay chỉ có trên giấy |
| "How is performance reviewed, and who gives input?" | Hiring manager | Quy trình đánh giá có minh bạch không |

### Ưu tiên và cách làm việc

| Câu hỏi | Hỏi ai | Câu trả lời cho bạn biết gì |
| --- | --- | --- |
| "How are priorities set, and how much say do engineers have in the roadmap?" | Hiring manager | Engineer có được tham gia quyết định làm gì không |
| "When was a deadline last moved, and how was it handled?" | Hiring manager, engineer | Văn hoá lập kế hoạch; trễ hạn thì đổ lỗi hay điều chỉnh scope |
| "What happens when an engineer pushes back on an estimate or a request?" | Engineer | Có được nói "không" kèm lý do không |

### Công ty và hướng đi

| Câu hỏi | Hỏi ai | Câu trả lời cho bạn biết gì |
| --- | --- | --- |
| "What are the company's priorities for the next year, and how does this team contribute to them?" | Hiring manager, người quản lý cấp trên | Team có quan trọng với công ty không; ngân sách và người có ổn định không |
| "What's the biggest risk to the team's plans this year?" | Hiring manager, người quản lý cấp trên | Mức thẳng thắn; điều có thể làm việc của bạn thay đổi |

### Câu dự phòng

Dùng khi họ đã trả lời hết những gì bạn định hỏi. Hợp nhất với engineer:

- "What made you join, and what has kept you here?": cho biết điều người trong cuộc thật sự quý.
- "What do you wish you'd known before you joined?": cho biết điều không ai viết ra.
- "What's something you'd change about how the team works, if you could?": cho biết chỗ đang khó.

### Quy trình (cho recruiter)

- "What are the next steps, and what's the timeline?"
- "Which team would I join, or is there team matching after the interviews?"
- "Is there anything else I can share to help with the decision?"

## Lỗi thường gặp {#pitfalls}

- **Không có câu hỏi nào.** "No, you covered everything." Hại vì: nghe như thiếu quan tâm, và bạn bỏ lỡ lần duy nhất được hỏi người trong team. Sửa: luôn giữ một câu dự phòng; nếu thật sự đã được trả lời hết, nói rõ điều bạn đã nghe rồi hỏi câu dự phòng.
- **Hỏi điều có sẵn trên website hay job description.** Hại vì: chứng minh bạn chưa tìm hiểu. Sửa: tìm trước; hỏi tiếp điều bạn đọc được: "I read that..., how is that going?"
- **Hỏi lương, ngày nghỉ ở vòng kỹ thuật.** Hại vì: sai người, engineer thường không biết và không được nói. Sửa: hỏi recruiter; đó là câu hỏi hợp lý, chỉ sai chỗ.
- **Câu hỏi để khoe.** Mở bằng một đoạn dài về kiến thức của bạn, rồi mới hỏi. Hại vì: tốn thời gian của họ và nghe như thiếu tự tin. Sửa: một câu dẫn ngắn, rồi hỏi.
- **Câu hỏi vặn.** "I read online that your on-call is terrible. Why is that?" Hại vì: người nghe phải phòng thủ, bạn nhận một câu trả lời đã gọt giũa. Sửa: hỏi trung tính về cùng chủ đề: "How is on-call organised?"
- **Câu có / không.** "Do you do code review?" Hại vì: nhận một chữ "yes" và không biết thêm gì. Sửa: "What does a code review look like here?"
- **Hỏi quá nhiều, kéo dài buổi.** Hại vì: không tôn trọng thời gian của họ. Sửa: 2–3 câu; còn câu thì nói sẽ gửi qua recruiter.
- **Hỏi rồi không nghe.** Hại vì: mất thông tin bạn cần để quyết định, và một câu nối tiếp tốt. Sửa: ghi chú, hỏi tiếp một câu ngắn nếu câu trả lời mơ hồ.
- **"How did I do?"** Hại vì: đặt người phỏng vấn vào thế khó; nhiều công ty không cho họ nói kết quả. Sửa: hỏi về bước tiếp theo, hoặc với hiring manager: "Is there anything about my background you'd like me to clarify?", chỉ khi buổi đó đi tốt và bạn chịu được câu trả lời thẳng.

## Câu hỏi nối tiếp {#follow-ups}

Ở phần này, "nối tiếp" chạy theo cả hai chiều: bạn hỏi tiếp sau câu trả lời của họ, và họ hỏi ngược lại bạn.

- **Câu trả lời mơ hồ.** Hỏi tiếp một lần, lịch sự, xin một ví dụ: "Could you give me an example from the last few months?" Vẫn mơ hồ thì ghi lại và hỏi người khác ở vòng sau; đừng ép.
- **Câu trả lời lộ ra một red flag.** Đừng tranh luận hay tỏ ra thất vọng. Hỏi tiếp để hiểu ("How is the team planning to change that?"), ghi lại, và quyết định sau khi nghe đủ các vòng.
- **Họ hỏi ngược: "Why do you ask?"** Nói thật điều bạn coi trọng, kèm một ví dụ ngắn: "In my last team, on-call was shared by everyone and nobody owned the alerts, and I learned how much that matters."
- **Họ hỏi ngược: "What would you do about it?"** Trả lời ngắn như một giả thuyết, rồi hỏi về ràng buộc: "I'd probably start by measuring which alerts page most often, but I'd want to know first what's been tried."
- **"Is there anything else you'd like to know about the role?"** Đây là cơ hội thứ hai: hỏi câu quan trọng nhất còn lại, hoặc nói ngắn bạn quan tâm tới vị trí thế nào.
- **Hết giờ mà còn câu hỏi.** "I have a couple more; could I send them through the recruiter?" Sau đó gửi thật.
- **Đã có offer mà còn câu hỏi.** Xin thêm một buổi nói chuyện với một engineer trong team hay với hiring manager. Câu hỏi sau offer thường được trả lời thẳng hơn.

## Tự kiểm tra {#self-check}

```quiz
q: Cuối buổi, bạn thấy interviewer đã nói gần hết những gì bạn định hỏi. Cách nào tốt nhất?
- "No, I think you covered everything."
- Hỏi lại một câu họ đã trả lời để cho có
- Nói ngắn điều bạn đã nghe và thấy hay, rồi hỏi một câu dự phòng như "What do you wish you'd known before you joined?" *
- Hỏi về lương và ngày nghỉ
why: Không hỏi gì nghe như thiếu quan tâm; hỏi lại điều đã nghe cho thấy bạn không nghe. Câu dự phòng luôn hỏi được và cho bạn thông tin thật.
q: Câu hỏi nào cho thấy rõ nhất cách nghĩ của một Senior backend?
- "What programming languages do you use?"
- "Do you have a free lunch?"
- "What does a typical incident look like, and what happens after it?" *
- "Do you use microservices?"
why: Câu này hỏi về vận hành production và vòng học sau sự cố: ownership, postmortem, action item. Ba câu kia hoặc có sẵn trong job description, hoặc là câu có / không.
q: Câu nào nên để dành cho recruiter, không hỏi engineer ở vòng kỹ thuật?
- "How is on-call organised?"
- "What's the salary range and the holiday policy?" *
- "How are design decisions recorded?"
- "What's the hardest problem the team is working on?"
why: Lương và phúc lợi là câu hỏi hợp lý, nhưng recruiter là người biết và được phép trả lời. Ba câu còn lại engineer trả lời tốt nhất.
q: Bạn hỏi về on-call và nghe: "We don't have a rotation, everyone just jumps in when something breaks." Điều đó gợi ý gì?
- Team rất đoàn kết, không cần quy trình
- On-call không có người sở hữu rõ, có thể dựa vào heroics; nên hỏi tiếp về alert, runbook và incident gần nhất *
- Hệ thống không bao giờ hỏng
- Công ty sẽ trả thêm tiền cho on-call
why: Không có rotation thường nghĩa là không ai chịu trách nhiệm alert và việc sau sự cố, và gánh nặng rơi vào vài người. Đây là red flag cần hỏi tiếp, không phải để kết luận ngay.
q: Vì sao nên đổi "Do you do code review?" thành "What does a code review look like here?"
- Vì câu thứ hai lịch sự hơn
- Vì câu mở cho câu trả lời có nội dung (ai review, mất bao lâu, review cái gì), còn câu có / không chỉ nhận về "yes" *
- Vì interviewer không được phép trả lời câu có / không
- Vì câu thứ hai ngắn hơn
why: Gần như mọi team đều trả lời "yes" cho câu thứ nhất. Câu mở cho thấy thực tế: review có kỹ không, có bị nghẽn không, senior đóng vai trò gì.
q: "Why is this position open?" giúp bạn biết điều gì?
- Mức lương của vị trí
- Team đang lớn lên hay đang thay người, và nếu thay người thì vì sao người cũ đi *
- Công nghệ team đang dùng
- Bạn có qua vòng này không
why: Vị trí mới thường đi kèm việc mới và kỳ vọng còn đang định hình; vị trí thay người có thể kể cho bạn về tỷ lệ nghỉ việc hay một vấn đề trong team.
```

# Thực hành {#practice}

## Viết câu chuyện của bạn {#your-story}

Ở mục này "câu chuyện" của bạn là danh sách câu hỏi của bạn, và bảng ghi câu trả lời để so các công ty. Viết trong notebook.

### Bước 1: điều bạn cần biết để quyết định

Viết 3–5 điều quyết định bạn có nhận offer hay không: ví dụ phạm vi ownership, tải on-call, cách ra quyết định thiết kế, con đường phát triển, độ ổn định của team. Nếu bạn từng rời một nơi vì một lý do nào đó, đó là điều phải hỏi đầu tiên ở nơi mới.

### Bước 2: mỗi điều thành 1–2 câu hỏi

Viết câu mở ("how", "what", "tell me about the last time"), không viết câu có / không. Ghi bên cạnh: hỏi ai, câu trả lời tốt nghe thế nào, red flag nghe thế nào.

### Bước 3: câu riêng cho mỗi công ty

Từ lúc tìm hiểu (blog, talk, job description), viết 1–2 câu chỉ hỏi được ở công ty đó. Dùng chung khối công ty với mục "Vì sao chọn công ty này".

### Bước 4: bảng so sánh

Sau mỗi vòng, điền câu trả lời vào bảng: mỗi hàng một câu hỏi quan trọng, mỗi cột một công ty. Lúc có hai offer, bảng này giúp bạn quyết định bằng thông tin, không bằng cảm giác.

### Điền vào notebook

- **Situation:** 3–5 điều bạn cần biết để quyết định.
- **Task:** 2–3 câu cho mỗi loại người phỏng vấn.
- **Action:** danh sách câu hỏi theo chủ đề, kèm câu dự phòng.
- **Result:** bảng so sánh câu trả lời giữa các công ty, và các red flag đã nghe.
- **Dùng cho câu hỏi:** do you have any questions for us, anything else you'd like to know.

### Checklist

- Có câu cho engineer, hiring manager và recruiter
- Mọi câu là câu mở
- Không câu nào có sẵn trên website
- Có ít nhất một câu về on-call hay incident
- Có ít nhất một câu về thành công hay phát triển
- Có một câu dự phòng
- Không hỏi lương, ngày nghỉ ở vòng kỹ thuật

### Tập nói

1. Đọc to từng câu bằng tiếng Anh tới khi nói tự nhiên, không phải đọc.
2. Luyện câu nối tiếp: xem một tech talk hay đọc một bài engineering blog, rồi viết một câu "You mentioned X. How do you...?" trong một phút.
3. Trong mock interview, nhờ người hỏi trả lời mơ hồ một câu, để bạn tập xin ví dụ một cách lịch sự.
4. Bấm giờ: 2–3 câu và câu trả lời của họ vừa trong 5 phút.

## Tài liệu tham khảo {#references}

- [Tech Interview Handbook: Best end of interview questions to ask](https://www.techinterviewhandbook.org/final-questions/): câu hỏi xếp theo việc kỹ thuật, vai trò, văn hoá, quản lý và hướng đi của công ty.
- [Reverse interview](https://github.com/viraptor/reverse-interview): danh sách dài câu hỏi cho công ty (The Role, Tech, The Team, The Company...), kèm lời khuyên đừng hỏi hết và tự tìm trước những gì đã công khai.
- [Julia Evans: Questions I'm asking in interviews](https://jvns.ca/blog/2013/12/30/questions-im-asking-in-interviews/): câu hỏi về engineering practices, quản lý, văn hoá; có lời khuyên hỏi cùng một câu với nhiều người, và hỏi thêm sau khi có offer.
- [Google SRE book, chương 11 "Being On-Call"](https://sre.google/sre-book/being-on-call/): mục tiêu không quá 25% thời gian cho on-call, khoảng 6 giờ cho mỗi incident, tối đa 2 incident mỗi ca 12 giờ.
- [DORA: software delivery performance metrics](https://dora.dev/guides/dora-metrics-four-keys/): deployment frequency, change lead time, change fail rate, failed deployment recovery time, deployment rework rate; dùng để hiểu câu trả lời về release.
