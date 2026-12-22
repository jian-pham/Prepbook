# Lý thuyết {#theory}

## Câu hỏi này kiểm tra gì {#assess}

“Tell me about yourself” mở đầu gần như mọi vòng. Nghe như câu làm quen, nhưng nó là câu đầu tiên được chấm, và nó đặt chương trình cho cả buổi: interviewer thường hỏi tiếp từ chính những gì bạn vừa nhắc tới.

### Năm điều interviewer nghe

1. **Giao tiếp.** Bạn tóm tắt được mình trong 2 phút có cấu trúc không? Người tóm tắt mình lan man thường cũng giải thích một thiết kế lan man.
2. **Tự hiểu mình.** Bạn biết thế mạnh của mình là gì, hay chỉ liệt kê việc đã làm?
3. **Level.** Việc bạn chọn kể là tín hiệu level đầu tiên: “I owned the checkout service” nghe khác “I worked on some APIs”.
4. **Động lực và độ hợp.** Vì sao bạn muốn **vị trí này**, không phải một việc bất kỳ?
5. **Móc cho phần sau.** Mỗi điểm bạn nhắc là một chủ đề interviewer có thể hỏi tiếp. Bạn chọn trước câu hỏi mình muốn được hỏi.

### Signal mạnh và signal yếu

| Signal mạnh | Signal yếu |
| --- | --- |
| Một câu nói rõ bạn là backend engineer kiểu gì | Bắt đầu từ năm tốt nghiệp |
| 2–3 việc nổi bật, mỗi việc có một con số | Danh sách công nghệ: Java, Spring, MySQL, Redis, Kafka, Docker… |
| Một mạch nối các việc với nhau | Từng công ty một, không có liên hệ |
| Câu cuối nói vì sao vị trí này | Kết thúc lửng: “…and that's it.” |
| Khoảng 2 phút | 5 phút, hoặc 20 giây |

### Mỗi người nghe một kiểu

Cùng một khung, đổi độ sâu theo người hỏi:

| Người hỏi | Họ cần gì | Điều chỉnh |
| --- | --- | --- |
| Recruiter | Độ hợp với vị trí, level, động lực | Ít thuật ngữ, nhấn kết quả và lý do ứng tuyển |
| Hiring manager | Impact, scope, cách bạn làm việc với team | Nhấn ownership và người, kết bằng điều bạn muốn làm ở team họ |
| Engineer ở vòng technical | Độ sâu kỹ thuật, bạn có tự tay làm không | Bản ngắn, móc kỹ thuật cụ thể (idempotency, outbox, p99) |

## Khung trả lời {#structure}

### Present → Past → Future

Khung trong ghi chú, với thời gian và nội dung của từng phần:

| Phần | Thời lượng | Nội dung | Câu mở dùng được |
| --- | --- | --- | --- |
| Present | Khoảng 20 giây | Vai trò, mảng chính, stack, đang làm gì | “I'm a backend engineer with about N years of experience…” |
| Past: điểm nổi bật | Khoảng 60 giây | 2–3 việc, mỗi việc một câu có số, thêm một câu nối | “A few things I'm proud of…” |
| Future | Khoảng 20 giây | Vì sao bạn tìm vị trí này, vì sao công ty này | “I'm now looking for a senior role where…” |

Tổng khoảng 1 phút 40 giây tới 2 phút. Giới hạn trên là 2 phút 15 giây khi nói to.

### Present: bạn là engineer kiểu gì

Hai câu. Câu đầu: vai trò, số năm, stack chính (tối đa ba công nghệ), mảng (payments, data pipeline, platform). Câu hai: hiện bạn own gì. Đừng mở bằng tên và tuổi: interviewer đã có CV.

### Past: 2–3 việc nổi bật

Chọn từ story bank. Một việc tốt cho phần này có bốn điều: khớp với job description; cho thấy ownership hay reliability; có một con số; bạn sẵn sàng bị hỏi sâu về nó trong 20 phút. Mỗi việc một câu theo khuôn của mục “Nói impact bằng con số”: việc bạn làm, và kết quả before → after.

Xếp việc liên quan nhất tới vị trí lên trước, không xếp theo thời gian.

### Câu nối: mạch phát triển

Sau các việc nổi bật, một câu nói điểm chung: “What connects these is…”. Câu này làm bạn dễ nhớ: interviewer ghi “strong on reliability and correctness” thay vì ba việc rời rạc.

### Future: vì sao vị trí này

Hai câu: bạn muốn làm gì nhiều hơn ở bước tiếp theo, và điều gì ở vị trí hay team này khớp với điều đó. Câu thứ hai phải riêng cho từng công ty: đọc job description, blog kỹ thuật, sản phẩm của họ. Phần “vì sao công ty này” chi tiết hơn nằm ở mục “Vì sao chọn công ty này”.

### Móc: chọn trước câu hỏi tiếp theo

Mỗi việc nổi bật là một móc. Interviewer gần như chắc chắn hỏi tiếp một trong số đó, nên:

- Mỗi móc phải trỏ tới một story trong bank, đã luyện bản 2 phút.
- Đừng nhắc điều bạn chưa sẵn sàng bị hỏi sâu: một từ khóa nghe hay mà bạn chỉ biết sơ qua sẽ thành 10 phút khó khăn.

### CV có nhiều công ty trong thời gian ngắn

Kể theo **chủ đề**, những gì bạn đã xây được, không kể từng công ty một. Nối các lần chuyển việc bằng một mạch phát triển (“each move was a step up in scale”). Không giải thích hay xin lỗi về các lần chuyển trong câu trả lời này; nếu interviewer hỏi, câu trả lời nằm ở mục “Vì sao rời công ty, vì sao đổi việc nhiều”.

### Hai độ dài

- **Bản 2 phút**: mặc định cho recruiter, hiring manager, vòng behavioral.
- **Bản 30 giây**: khi interviewer nói “briefly” hay ở đầu vòng coding và system design, nơi họ muốn vào bài nhanh. Một câu Present, một câu có hai việc nổi bật, một câu Future.

Không chắc người hỏi muốn bản nào thì dùng bản 2 phút nhưng sẵn sàng dừng sau phần Past.

## Câu trả lời mẫu {#sample}

Các câu trả lời dưới đây là của một backend engineer chung chung, không phải của bạn. Công ty, số năm và số liệu đều là ví dụ.

### Mẫu 1: bản 2 phút, Present → Past → Future

Khoảng 1 phút 40 giây.

**Present.** “I'm a backend engineer with about six years of experience, mostly in Java and Spring Boot, building the services behind online payments and orders. Right now I'm on the payments team of an e-commerce company, where I own the checkout and refund services.”

**Past.** “A few things I'm proud of. I made our payment flow safe to retry, which took double charges from a few a week to zero. I led the move of our billing module out of a shared database into its own service, over six weeks, with no customer-facing incident. And I brought our busiest read API's p99 from about 2.4 seconds to under 400 milliseconds, which took it off the top of our support complaints. What connects these is that I like the less glamorous side of backend work: correctness, reliability, and making systems safe to change.”

**Future.** “I'm now looking for a senior role where I can own the design of core services across team boundaries, not only inside one team. Your platform team is building a shared payment layer for several product lines, which is exactly the kind of problem I want to work on next.”

#### Vì sao câu trả lời này tốt

| Câu | Vai trò |
| --- | --- |
| “…backend engineer… Java and Spring Boot… payments and orders.” | Present: kiểu engineer, stack ngắn gọn, mảng |
| “…where I own the checkout and refund services.” | Tín hiệu level ngay câu thứ hai: own, không chỉ “work on” |
| “…double charges from a few a week to zero.” | Móc 1: story về idempotency, có số |
| “…its own service, over six weeks, with no customer-facing incident.” | Móc 2: story migration, cho thấy kiểm soát rủi ro |
| “…p99 from about 2.4 seconds to under 400 milliseconds…” | Móc 3: story performance, có kết quả cho người dùng |
| “What connects these is…” | Câu nối: một ấn tượng để nhớ |
| “Your platform team is building a shared payment layer…” | Future riêng cho công ty này, không dùng lại được ở công ty khác |

Không có năm tốt nghiệp, không có danh sách công nghệ, không có tên công ty cũ. Ba móc đều là story đã có trong bank.

### Mẫu 2: CV nhiều công ty, kể theo chủ đề

Khoảng 1 phút 30 giây. Ứng viên này đã làm ở ba công ty trong khoảng bốn năm.

**Present.** “I'm a backend engineer with about four years of experience, mostly Java, Spring and Kafka. Across three companies, the common thread has been event-driven systems that have to stay correct when something fails.”

**Past.** “Three things I've built along the way. A ledger service, built from scratch at an early-stage fintech, that has reconciled to the cent since launch. An event-based booking confirmation flow that cut failed bookings during partner outages by about two thirds. And in my current role, an outbox-based pipeline that took lost order events to zero. Each move was a step up in scale, from one service with a few thousand users to a platform handling millions of events a day, and I've gone from building features to owning the design.”

**Future.** “That's why I'm applying for this senior role: I want to own reliability across services, and your team is rebuilding its event backbone this year, which is the problem I've been preparing for.”

#### Vì sao câu trả lời này tốt

- **Mạch được nói ngay câu thứ hai** (“event-driven systems that have to stay correct”), nên ba công ty nghe như một con đường, không như ba lần nhảy việc.
- **Việc nổi bật được kể theo những gì đã xây**, không theo tên công ty: interviewer nhớ ledger, booking flow, outbox.
- **Câu về scale** trả lời trước nỗi lo “vì sao đổi việc nhiều” mà không phải phòng thủ.
- **Future nối mạch với vị trí**: reliability across services, event backbone.

### Bản 30 giây

“I'm a backend engineer with about six years in Java and Spring, mostly payments. Recently I made our checkout safe to retry, which ended double charges, and I led a billing migration with no customer-facing incident. I'm looking for a senior role owning core service design, which is what drew me to this team.”

## Lỗi thường gặp {#pitfalls}

- **Đọc CV theo thời gian.** Triệu chứng: “I graduated in…, then I joined company A, then B…”. Vì sao hại: interviewer đã có CV; hai phút trôi qua mà không có điểm nào nổi bật. Sửa: Present → Past → Future, chọn lọc.
- **Danh sách công nghệ.** Triệu chứng: mười cái tên công nghệ liền nhau. Vì sao hại: không nói bạn đã làm được gì với chúng, và mỗi cái tên là một móc bạn có thể chưa sẵn sàng. Sửa: tối đa ba công nghệ ở Present; phần còn lại xuất hiện trong việc nổi bật.
- **Quá dài.** Triệu chứng: hơn 3 phút. Vì sao hại: lấy thời gian của các câu hỏi được chấm nặng hơn, và cho thấy bạn khó tóm tắt. Sửa: ghi âm, bấm giờ, cắt tới dưới 2 phút 15 giây.
- **Quá ngắn.** Triệu chứng: “I'm a backend developer with N years of Java experience.” rồi dừng. Vì sao hại: không có móc, interviewer phải tự đoán hỏi gì. Sửa: luôn có 2–3 việc nổi bật.
- **Không có lý do cho vị trí này.** Triệu chứng: kết bằng “…and now I'm looking for new opportunities.” Vì sao hại: nghe như đang nộp đơn khắp nơi. Sửa: câu Future nhắc một điều cụ thể của team hay sản phẩm.
- **Tự khen không bằng chứng.** Triệu chứng: “I'm passionate, hardworking and a fast learner.” Vì sao hại: ai cũng nói được, interviewer không ghi được gì. Sửa: để việc nổi bật nói thay: một con số thuyết phục hơn ba tính từ.
- **Nói xấu công ty cũ.** Triệu chứng: “My current company has a lot of legacy and bad management.” Vì sao hại: red flag về thái độ, ngay câu đầu tiên của buổi. Sửa: nói điều bạn muốn hướng tới, không nói điều bạn chạy trốn.
- **Móc không có story phía sau.** Triệu chứng: nhắc “I designed our microservices architecture” nhưng không kể sâu được. Vì sao hại: follow-up đầu tiên sẽ hỏi đúng điều đó. Sửa: chỉ nhắc việc đã có story trong bank.
- **Lệch với CV.** Triệu chứng: số năm, chức danh, mốc thời gian khác CV. Vì sao hại: interviewer đang cầm CV và sẽ thấy. Sửa: đọc lại CV ngay trước buổi phỏng vấn.

## Câu hỏi nối tiếp {#follow-ups}

- **“You mentioned X. Tell me more about it.”** Đây là móc bạn đã đặt. Kể bản 2 phút của story đó theo STAR+L, mở bằng headline.
- **“Which of those are you most proud of?”** Chọn một, nói vì sao nó quan trọng với bạn (cái khó, điều bạn học được), không chỉ kể lại kết quả.
- **“Why did you move between those roles?”** Trả lời ngắn, tích cực, theo mạch đã nói: mỗi lần chuyển để có điều gì. Chi tiết ở mục “Vì sao rời công ty, vì sao đổi việc nhiều”.
- **“Why are you looking now?”** Nối với câu Future: điều bạn muốn làm nhiều hơn, không phải điều bạn không thích ở chỗ cũ.
- **“What are you looking for in your next role?”** Hai hoặc ba điều cụ thể: loại vấn đề, mức ownership, kiểu team. Chi tiết ở mục “Mục tiêu nghề nghiệp”.
- **“What should I know about you that isn't on your resume?”** Một cách làm việc có bằng chứng: “I write the runbook before a service goes live, and I'll usually volunteer for the first on-call week.” Một câu về sở thích là đủ, nếu có.

## Tự kiểm tra {#self-check}

```quiz
q: Đầu vòng coding, interviewer nói “Briefly introduce yourself.” Nên dùng bản nào?
- Bản 2 phút đầy đủ, vì đã luyện kỹ
- Bản khoảng 30 giây: một câu Present, một câu có hai việc nổi bật, một câu Future *
- Chỉ nói tên và số năm kinh nghiệm
- Đọc lại phần tóm tắt trong CV
why: “Briefly” và vòng technical cho thấy họ muốn vào bài nhanh. Bản 30 giây vẫn có móc và lý do ứng tuyển.
q: Chọn việc nổi bật cho phần Past thế nào?
- Việc gần nhất, dù nhỏ
- Việc dùng nhiều công nghệ nhất
- 2–3 việc khớp job description, có con số, và bạn sẵn sàng bị hỏi sâu *
- Tất cả các project, mỗi project một câu
why: Mỗi việc nổi bật là một móc. Nó phải liên quan tới vị trí, có impact đo được, và có một story đã luyện phía sau.
q: CV có ba công ty trong bốn năm. Cách kể nào tốt nhất?
- Kể từng công ty theo thứ tự thời gian và giải thích vì sao rời mỗi nơi
- Kể theo chủ đề những gì đã xây, nối bằng một mạch phát triển *
- Chỉ nói về công ty hiện tại
- Bỏ qua phần kinh nghiệm, nói về mục tiêu
why: Kể theo chủ đề làm các lần chuyển nghe như một con đường. Giải thích lý do rời là việc của follow-up, nếu interviewer hỏi.
q: Câu kết nào tốt nhất?
- “…and now I'm looking for new opportunities.”
- “…and that's about it.”
- “I'm looking for a senior role owning core service design, and your team is building a shared payment layer, which is the problem I want to work on.” *
- “I'm passionate about technology and always eager to learn.”
why: Câu kết tốt nói bạn muốn gì và vì sao vị trí này khớp, với một chi tiết riêng của công ty. Ba câu kia dùng được ở bất kỳ đâu.
q: Vì sao không nên nhắc một công nghệ bạn chỉ biết sơ qua trong phần giới thiệu?
- Vì phần giới thiệu không được chấm
- Vì interviewer thường hỏi tiếp từ chính những gì bạn nhắc, và đó sẽ là đoạn bạn yếu nhất *
- Vì nhắc nhiều công nghệ làm câu trả lời dài
- Vì công nghệ không quan trọng ở vòng Senior
why: Mỗi điều bạn nhắc là một móc. Móc không có story sâu phía sau sẽ đưa buổi phỏng vấn tới chỗ bạn khó trả lời nhất.
```

# Thực hành {#practice}

## Viết câu chuyện của bạn {#your-story}

Bài tập: viết, cắt và luyện phần giới thiệu của bạn, bản 2 phút và bản 30 giây. Làm sau khi đã có story bank, vì các việc nổi bật lấy từ đó. Nội dung thật chỉ viết trong notebook của app, không viết vào `data/`.

### Viết vào notebook

| Mục ghi chú | Viết gì |
| --- | --- |
| Situation | Present: vai trò, số năm, stack chính (tối đa ba), mảng, điều bạn own hiện tại. Hai câu. |
| Task | Ba điều bạn muốn interviewer nhớ, mỗi điều trỏ tới một story trong bank. Đây là các móc. |
| Action | Kịch bản Present → Past → Future dạng 5–6 ý, không viết thành văn xuôi. Bên dưới: bản 30 giây, ba ý. |
| Result | Nhật ký luyện: thời gian mỗi lần ghi âm, những gì đã cắt, câu nào còn vấp. |
| Dùng cho câu hỏi | Các biến thể của câu hỏi, follow-up dự kiến cho từng móc, và câu Future riêng cho từng công ty đang ứng tuyển. |

### Câu hỏi để viết

- Một đồng nghiệp sẽ mô tả bạn là kiểu engineer gì, trong một câu?
- Ba việc nào bạn **muốn** được hỏi nhất? Mỗi việc có một con số chưa?
- Điểm chung nào nối ba việc đó?
- Ở việc tiếp theo, bạn muốn làm gì nhiều hơn? Job description của công ty này cho điều đó ở đâu?
- Có điều gì trong kịch bản bạn chưa sẵn sàng bị hỏi 10 phút không? Nếu có, bỏ nó.

### Luyện nói

1. Nói to bản 5–6 ý bằng tiếng Anh, ghi âm, bấm giờ. Ghi thời gian vào mục Result.
2. Cắt tới dưới 2 phút 15 giây. Thường phải cắt ở Present (quá nhiều công nghệ) và ở Past (quá nhiều chi tiết mỗi việc).
3. Nghe lại với checklist trong ghi chú: dưới 2 phút 15 giây, ít nhất 2 con số, câu cuối nói vì sao bạn ở đây, không có điều gì bạn chưa sẵn sàng bị hỏi sâu.
4. Luyện riêng câu đầu tiên năm lần: câu mở trôi chảy làm phần còn lại dễ hơn.
5. Rút gọn thành bản 30 giây và luyện cả hai bản liên tiếp.
6. Luyện như phỏng vấn online: nhìn vào camera, không để kịch bản trên màn hình. Nhớ ý, không nhớ từng chữ.
7. Trước mỗi công ty: viết lại câu Future và cân nhắc đổi thứ tự việc nổi bật theo job description.

## Tài liệu tham khảo {#references}

- [Tech Interview Handbook: Self introduction](https://www.techinterviewhandbook.org/self-introduction/): elevator pitch, giữ ngắn gọn, nói vì sao họ cần bạn, kèm ví dụ giới thiệu của software engineer.
- [Tech Interview Handbook: Behavioral interviews](https://www.techinterviewhandbook.org/behavioral-interview/): mục “Prepare answers to the Big Three Questions”, trong đó “Tell me about yourself” là câu đầu tiên.
- Gayle Laakmann McDowell, Cracking the Coding Interview (6th ed.): chương “Behavioral Questions”, mục “So, tell me about yourself…”: một khung theo thời gian có chọn lọc, đọc để so với Present → Past → Future.
