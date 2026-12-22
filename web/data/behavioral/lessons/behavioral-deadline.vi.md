# Lý thuyết {#theory}

## Câu hỏi này kiểm tra gì {#assess}

"Tell me about a time you had a tight deadline" nghe như hỏi bạn có chịu khó không. Ở vòng Senior, người hỏi chấm việc khác: khi thời gian cố định mà việc nhiều hơn thời gian, bạn **quản lý ràng buộc** thế nào. Thời gian không đổi thì phải đổi scope, và câu hỏi thật là: bạn thấy điều đó từ lúc nào, bạn làm gì, ai quyết định.

Cùng một slot trả lời được nhiều câu: "Tell me about a time you had to cut scope", "Tell me about a time you had to say no to a stakeholder", "How do you handle competing priorities?". Chúng chung một năng lực: đặt các lựa chọn và cái giá của chúng lên bàn, để người có quyền quyết định chọn.

Các signal interviewer ghi lại:

| Signal | Họ nghe gì trong story |
| --- | --- |
| Phát hiện sớm | Bạn biết không kịp từ lúc nào, nhờ đâu (chia nhỏ việc, estimate lại), và báo sau bao lâu |
| Hiểu ràng buộc | Deadline từ đâu ra (hợp đồng, quy định, sự kiện, lời hứa với khách), trễ thì mất gì, có dời được không |
| Đàm phán scope | Bạn mang tới phương án và cái giá của từng phương án, không chỉ báo tin xấu |
| Judgement về chất lượng | Bạn biết cái gì **không được cắt**: correctness của luồng tiền, security, monitoring, đường rollback |
| Follow-through | Phần làm tạm có kế hoạch trả, và đã được trả |
| Bền vững | Kế hoạch không dựa vào việc cả team làm thêm giờ |

Mạnh và yếu trong cùng một tình huống:

| Mạnh | Yếu |
| --- | --- |
| "On day three I re-estimated and told product the gap was two weeks." | "Near the end we realised it wasn't going to fit." |
| Ba phương án, mỗi phương án một cái giá, một đề xuất | "I told my manager it was impossible." |
| Cắt có chủ đích, giữ test cho luồng tiền | "We skipped tests to make it." |
| Phần dời lại đã ship sau đó | Không nhắc tới phần dời lại |
| Learning đổi cách bạn estimate | "I learned time management." |

**Lưu ý.** Làm thêm giờ, làm cuối tuần không phải signal Senior. Nếu nó đã xảy ra thì nói một câu, nhưng đừng để nó thành trọng tâm: kể nhiều về "heroics" làm người nghe hỏi vì sao kế hoạch hỏng mà không ai xử lý.

## Khung trả lời {#structure}

Dùng STAR+L, 2–3 phút. Khác một story thường ở chỗ Action xoay quanh **một quyết định về scope**, không phải danh sách việc đã code.

| Phần | Thời lượng | Nội dung |
| --- | --- | --- |
| Headline | 1 câu | "This is about the time we hit a partner's go-live by cutting scope, not corners." |
| Situation | khoảng 20 giây | Deadline từ đâu, vì sao không dời được, khoảng cách bằng số: cần X tuần, còn Y tuần |
| Task | khoảng 10 giây | Vai trò của bạn: người estimate, người đề xuất cắt, hay người dẫn nhóm |
| Action | khoảng 90 giây | Bốn bước dưới đây |
| Result | khoảng 20 giây | Ship gì đúng hạn; phần dời lại ship khi nào; chất lượng sau release |
| Learning | khoảng 15 giây | Một thay đổi cụ thể trong cách estimate hay cách báo rủi ro |

### Bốn bước của Action

1. **Đo khoảng cách có căn cứ.** Chia việc còn lại thành task nhỏ (một ngày trở xuống), estimate lại, đếm số ngày làm việc thật còn lại (trừ review, test, thời gian chờ deploy). Có thể nhờ một người estimate độc lập phần rủi ro nhất để kiểm tra con số.
2. **Báo sớm, kèm phương án.** Báo ngay khi thấy không kịp, không đợi tới khi chắc chắn trễ. Mang tới 2–3 phương án, mỗi phương án nói rõ cái giá.
3. **Để người sở hữu ưu tiên quyết định.** Bạn đề xuất; product, lead hay khách hàng quyết định vì đó là quyết định business. Ghi lại quyết định ở chỗ mọi người thấy.
4. **Giữ cái không được cắt, ghi lại khoản nợ.** Test cho luồng tiền, idempotency, monitoring, feature flag hay đường rollback ở lại. Phần làm tạm có ticket, owner và mốc thời gian.

### Bảng phương án

Khi kể, bạn nói bảng này thành lời. Có nó trong đầu thì follow-up "what were the alternatives?" trả lời ngay được.

| Phương án | Kịp ngày? | Cái giá |
| --- | --- | --- |
| A. Làm đủ scope | Không, trễ khoảng hai tuần | Đối tác trễ go-live, vi phạm hợp đồng |
| B. Ship luồng chính, ca hiếm xử lý tay | Có | Ops làm tay vài ca mỗi ngày cho tới khi phần tự động ship |
| C. Đủ scope, bỏ test và alert | Có, trên giấy | Sai tiền mà không ai biết cho tới khi khách khiếu nại |

Ba "cần gạt" khi trễ là scope, thời gian và người. Chất lượng không phải cần gạt để kéo âm thầm. Thêm người vào cuối dự án hiếm khi giúp: người mới cần thời gian làm quen và làm tăng chi phí phối hợp (Brooks's law, xem tài liệu tham khảo).

### Câu dùng được khi đàm phán

- "Here's what we can ship by the date with confidence, and here's what we can't."
- "If the date is fixed, scope has to flex. Which of these matters most for the launch?"
- "I'm not comfortable cutting the reconciliation tests; that's where a bug costs real money."
- "Can we decide by Thursday? After that, even the smaller option gets tight."

## Câu trả lời mẫu {#sample}

Hai câu trả lời của một ứng viên giả định, không phải chuyện của bạn. Đọc để thấy khung, đừng học thuộc.

### Mẫu 1: cắt scope để kịp go-live của đối tác

**Câu hỏi:** "Tell me about a time you had a tight deadline."

**Câu trả lời:** This is about the time we hit a partner's go-live date by cutting scope rather than corners.

I was the backend engineer responsible for integrating our payment platform with a new bank partner. The go-live date was in the contract and tied to the partner's own marketing launch, so it couldn't move. Two weeks before that date, when I broke the remaining work into tasks of a day or less, it added up to about four weeks for the two engineers on it.

My job was to make sure we went live on the date with something correct, and to agree with product on what "done" meant for that date.

First, I checked the estimate instead of trusting my gut. I asked the other engineer to estimate the riskiest parts independently, and we landed within two days of each other, so I trusted the gap.

That same afternoon I went to the product manager with three options rather than just the bad news. One: full scope, two weeks late, which breached the contract. Two: launch with the main payment flow fully automated, and handle the rare cases, partial refunds and currency mismatches, under one percent of volume, through the manual reconciliation screen our operations team already used. That roughly halved the remaining work. Three: full scope on time by dropping the reconciliation tests and alerts. I recommended option two, and I said plainly I wouldn't support option three, because a silent reconciliation bug means wrong money that we'd find weeks later.

Product chose option two after operations confirmed they could absorb a handful of manual cases a day. I put the deferred automation in the backlog with an owner and a target sprint, so it wouldn't quietly become permanent. We kept the idempotency checks, the end-to-end tests on the money flow, and a feature flag to switch the partner off without a deploy. I posted a short status in the project channel every day, so nobody was surprised.

We went live on the contract date with no incidents. Operations handled about a dozen manual cases in the first two weeks, and the automation shipped two sprints later, as promised.

Looking back, the gap was visible a week earlier: the partner had changed their API spec and nobody re-estimated. Since then I re-estimate whenever an external dependency changes, not only at sprint planning.

**Vì sao nó tốt:**

- **Headline** nói luôn ý chính: "cutting scope rather than corners". Người nghe biết story đi về đâu từ câu đầu.
- **Deadline có nguồn gốc** (hợp đồng, launch của đối tác), nên câu "vì sao không dời?" đã được trả lời. **Khoảng cách có số**: còn hai tuần, cần bốn.
- **Estimate có căn cứ**: chia task một ngày, có người estimate độc lập. Interviewer tin con số vì biết nó từ đâu ra.
- **Báo trong ngày, kèm ba phương án và cái giá**: đây là signal đàm phán scope rõ nhất của cả câu trả lời.
- **Tách đề xuất và quyết định**: "I recommended", "Product chose". Ứng viên biết ai sở hữu quyết định business.
- **Nói rõ cái không cắt và vì sao**: judgement về chất lượng, đúng chỗ nguy hiểm nhất (tiền).
- **Nợ có owner, có mốc, và đã trả**: chặn trước follow-up "did you pay it back?".
- **Learning cụ thể** và đã thành thói quen, kèm một chút tự nhận phần thiếu sót của team.
- Nói to khoảng 2 phút 30 giây.

### Mẫu 2: hai việc gấp cùng lúc, nói "không" theo cách khác

**Câu hỏi:** "How do you handle competing priorities? Give me an example."

**Câu trả lời:** This is about a week when two urgent requests landed in the same sprint and I had to say no to one of them, at least in the form it was asked.

Our team had a fixed date to ship audit logging for account changes; it was a finding from an external compliance audit. Midway through the sprint, a sales lead asked us to build a custom data export for a large prospect's demo the following week. Building it properly was about a week of work, and there wasn't a week to spare.

I owned the audit logging, and my lead asked me whether we could fit the export in.

I didn't want to answer with just "no", so I first asked the sales lead what the prospect actually needed to see. It turned out they needed their own sample data to come out in a format their finance tool could import, once, during the demo. So I proposed a script that produced that file from a staging copy of their sample data, which took me half a day, and a proper self-service export on the roadmap if the deal went ahead. I wrote both options and their costs in one message to my lead and the sales lead, so the people who owned the priorities made the call, rather than me quietly dropping something.

They agreed. The audit logging shipped on the compliance date, the demo ran on the scripted file, and when the deal closed, the real export was planned as normal work the next month.

What I took from it: ask what problem a request solves before estimating it as written. The cheapest version that solves the real problem is often a fraction of the size.

**Vì sao nó tốt:**

- "Say no" ở đây là "**not like this**": ứng viên không từ chối người khác, mà tìm một phiên bản nhỏ hơn giải đúng vấn đề.
- **Hỏi vấn đề thật trước khi estimate**: đây là hành vi Senior, và nó làm scope giảm từ một tuần xuống nửa ngày.
- **Quyết định ưu tiên được đẩy lên đúng người**, bằng văn bản, kèm cái giá: không ai bị bất ngờ.
- **Result cho cả hai phía**: deadline compliance giữ được, sales vẫn có demo, việc thật được lên kế hoạch.
- Ngắn hơn mẫu 1 (khoảng 1 phút 30 giây): hợp khi câu hỏi là "competing priorities" và interviewer còn nhiều câu khác.

## Lỗi thường gặp {#pitfalls}

- **Story là chuyện làm thêm giờ.** "We worked late every day and made it." Hại vì: người nghe thấy một kế hoạch hỏng mà không ai xử lý; sức bền không phải là signal Senior. Sửa: kể quyết định về scope và phương án; overtime, nếu có, chỉ một câu.
- **Báo tin xấu muộn.** Story có câu "two days before the deadline, we told them". Hại vì: nó chứng minh bạn giữ rủi ro tới lúc không còn lựa chọn. Sửa: nói rõ bạn biết khi nào và báo sau bao lâu. Nếu thực tế báo muộn, kể thật và biến nó thành learning.
- **Chỉ mang vấn đề, không mang phương án.** "I told my manager it was impossible." Hại vì: bạn đẩy phần suy nghĩ sang người khác. Sửa: 2–3 phương án, mỗi phương án một cái giá, và một đề xuất của bạn.
- **Cắt chất lượng ở chỗ nguy hiểm rồi kể như chiến thắng.** "We skipped tests to make it." Hại vì: Senior phải biết cái gì không được cắt. Sửa: nói cái đã cắt (scope, giao diện admin, tự động hoá ca hiếm) và cái đã giữ (test luồng tiền, monitoring, rollback).
- **Tự quyết thay stakeholder.** Lặng lẽ bỏ một feature rồi báo sau. Hại vì: đổi scope là quyết định business; làm thay là mất trust. Sửa: bạn đề xuất, người sở hữu ưu tiên quyết định, quyết định được ghi lại.
- **Nợ không có kế hoạch trả.** "We'd clean it up later." Hại vì: follow-up "did you pay it back?" sẽ lộ ra. Sửa: ticket, owner, mốc; nói nó đã được trả khi nào. Chưa trả thì nói thật vì sao và ai biết điều đó.
- **Không có số.** "We had a lot of work." Hại vì: không ai đánh giá được độ gấp hay độ khó. Sửa: cần bao nhiêu, còn bao nhiêu, phần cắt chiếm khoảng bao nhiêu phần scope.
- **Đổ lỗi cho người đặt deadline.** "Sales promised an impossible date." Hại vì: nghe như than phiền, trong khi deadline thường là ràng buộc business có lý do. Sửa: nói trung tính deadline từ đâu ra và trễ thì mất gì.
- **Learning chung chung.** "Communication is important." Sửa: một thay đổi cụ thể và bạn đã làm lại nó: re-estimate khi dependency đổi, thêm buffer cho phần tích hợp, có checkpoint giữa sprint để quyết định cắt.

## Câu hỏi nối tiếp {#follow-ups}

Chuẩn bị trước các câu dưới đây; mỗi câu là một chỗ interviewer đào để xem story có thật và bạn có hiểu vì sao mình làm vậy.

- **"What did you refuse to cut, and why?"** Nêu một thứ cụ thể và cái giá nếu cắt nó: "the reconciliation tests, because a bug there means wrong money that we'd only find at month-end". Có nguyên tắc chung thì nói thêm: cắt phần ít người dùng, không cắt phần không thể sửa lại sau.
- **"What technical debt did you take on, and did you pay it back?"** Gọi đúng tên khoản nợ, nói nó được ghi ở đâu, ai giữ, trả khi nào. Đây là nợ chọn có chủ đích và biết cái giá (Fowler gọi là deliberate, prudent), khác nợ do làm ẩu.
- **"What if product had refused to cut scope?"** Nêu rủi ro bằng văn bản, kèm các cách giảm rủi ro (feature flag, rollout theo từng nhóm khách, thêm giám sát), và nhờ người có quyền cao hơn quyết định nếu cần. Nếu quyết định cuối khác ý bạn: nói rõ bạn không đồng ý, rồi cam kết làm tốt nhất phương án đã chọn ("disagree and commit").
- **"Why wasn't this caught earlier?"** Nhận phần của bạn, ngắn gọn, không đổ cho ai. Nối sang learning: thay đổi nào giúp lần sau thấy sớm hơn.
- **"Have you ever missed a deadline?"** Trả lời "yes" với một story thật. Điểm cần có: bạn báo sớm, người bị ảnh hưởng có thời gian điều chỉnh, và bạn đã đổi cách làm. Nói "never" nghe như chưa từng nhận việc khó, hoặc không thật.
- **"How do you estimate?"** Chia nhỏ, estimate theo khoảng (best / likely / worst) cho phần chưa rõ, tách rõ phần đã biết và phần rủi ro, đặt sẵn mốc để estimate lại (dependency đổi, spike xong).
- **"Why not just add more people?"** Người mới cần thời gian làm quen và làm tăng chi phí phối hợp; chỉ giúp khi có phần việc tách rời, giao được ngay. Ví dụ đúng chỗ: nhờ một người ở team khác viết test cho phần họ hiểu rõ.
- **"How did the team feel? Did anyone burn out?"** Nói thật về áp lực, và bạn đã làm gì để nó không kéo dài: cắt scope chính là cách giữ team không phải làm thêm giờ.

## Tự kiểm tra {#self-check}

```quiz
q: Kể story "tight deadline" trong khoảng 2 phút 30 giây. Phần nào nên chiếm nhiều thời gian nhất?
- Situation: bối cảnh dự án và vì sao nó quan trọng
- Action: cách bạn đo khoảng cách, các phương án và quyết định về scope *
- Result: mọi con số sau release
- Learning: những gì bạn rút ra
why: Interviewer chấm cách bạn xử lý ràng buộc, và phần đó nằm trong Action (khoảng 60% thời gian). Bối cảnh chỉ cần đủ để hiểu vì sao deadline không dời được.
q: Ngày thứ ba của một sprint hai tuần, bạn thấy việc cần gần gấp đôi thời gian còn lại. Bước nào tốt nhất?
- Làm thêm giờ và chưa nói với ai, để tránh làm mọi người lo
- Báo lead ngay: "this is impossible"
- Chia nhỏ và estimate lại để chắc con số, rồi báo ngay trong ngày kèm 2–3 phương án và cái giá *
- Đợi tới cuối tuần để chắc chắn trước khi báo
why: Báo sớm cho người khác thời gian chọn; con số có căn cứ làm lời báo đáng tin; phương án biến tin xấu thành một quyết định. Im lặng hay chờ đều làm mất lựa chọn.
q: Deadline gấp cho một tính năng thanh toán. Thứ nào **không** nên cắt?
- Giao diện admin đẹp
- Tự động hoá cho các ca hiếm (dưới 1% giao dịch)
- Test cho luồng tiền, monitoring và đường rollback *
- Tài liệu nội bộ chi tiết
why: Bug ở luồng tiền gây thiệt hại thật và khó phát hiện; thiếu monitoring và rollback thì khi hỏng không biết và không lùi được. Các thứ còn lại làm sau được mà không gây hại.
q: Product từ chối cắt scope, và ngày không dời được. Câu trả lời nào cho thấy mức Senior?
- "I did what they asked and worked weekends."
- "I escalated to my manager to overrule product."
- "I wrote down the risks and options, proposed a feature flag and a staged rollout, and once the decision was made, I committed to it." *
- "I quietly dropped the least important feature."
why: Rủi ro được ghi lại, có cách giảm rủi ro, quyết định để người có quyền đưa ra; không đồng ý thì nói rõ rồi cam kết làm. Lặng lẽ cắt là tự quyết thay business; leo thang chỉ để thắng là phá quan hệ.
q: Câu Result nào tốt nhất?
- "We met the deadline."
- "Everyone was very happy with the result."
- "We went live on the date with no incidents, and the deferred automation shipped two sprints later, as promised." *
- "We worked hard and delivered a lot of features."
why: Câu này nói rõ cái gì ship đúng hạn, chất lượng sau release, và số phận của phần bị dời. "We met the deadline" giấu đi phần đã đánh đổi.
q: Vì sao "thêm hai engineer vào tuần cuối" hiếm khi là phương án tốt?
- Vì công ty không bao giờ có ngân sách
- Vì người mới cần thời gian làm quen và làm tăng chi phí phối hợp, thường lớn hơn phần việc họ gánh được trong thời gian ngắn *
- Vì engineer mới viết code kém hơn
- Vì làm vậy vi phạm quy trình Scrum
why: Đây là Brooks's law: người mới chưa hiểu hệ thống và phải được người cũ giúp. Chỉ có lợi khi có phần việc tách rời giao được ngay.
```

# Thực hành {#practice}

## Viết câu chuyện của bạn {#your-story}

Viết chuyện thật của bạn trong notebook (mục này trong notebook là riêng của bạn), không viết vào đây. Bỏ tên khách hàng, đối tác; số tuyệt đối là bí mật thì dùng tỷ lệ.

### Tìm ứng viên

Trả lời nhanh, mỗi câu một dòng, rồi chọn chuyện mạnh nhất:

- Lần nào estimate của team sai nhiều nhất? Bạn phát hiện thế nào?
- Lần nào bạn đề xuất bỏ hay dời một phần việc?
- Lần nào ngày go-live do bên ngoài đặt: đối tác, quy định, một sự kiện?
- Lần nào hai yêu cầu gấp đến cùng lúc và bạn phải chọn?
- Lần nào bạn trễ deadline? Bạn báo khi nào?

Story tốt có: deadline có nguồn gốc rõ, bạn giữ vai chính trong ít nhất một quyết định, có cái giá rõ ràng, có kết quả kiểm chứng được.

### Điền vào notebook

- **Situation:** deadline từ đâu, vì sao không dời được, khoảng cách bằng số.
- **Task:** vai trò của bạn, và "done" cần nghĩa là gì vào ngày đó.
- **Action:** bảng phương án (2–3 dòng, mỗi dòng một cái giá), phương án bạn đề xuất và vì sao, ai quyết định, cái bạn giữ không cắt, khoản nợ và kế hoạch trả.
- **Result:** cái gì ship đúng hạn, phần dời lại ship khi nào, chất lượng sau release, learning.
- **Dùng cho câu hỏi:** tight deadline, cut scope, say no to a stakeholder, competing priorities.

### Checklist trước khi tập nói

- Có headline một câu
- Nói được nguồn gốc deadline và trễ thì mất gì
- Khoảng cách có số
- Nói được bạn phát hiện khi nào và báo sau bao lâu
- Có ít nhất một phương án đã loại, kèm lý do
- Nói rõ cái không cắt
- Tách rõ "I recommended" với "they decided"
- Phần dời lại có kết cục (đã ship, hoặc lý do chưa)
- Learning là một hành vi bạn đã đổi
- Không có câu nào chê người đặt deadline

### Tập nói

1. Viết thành 6–8 gạch đầu dòng, không viết thành bài văn để đọc.
2. Nói to bằng tiếng Anh, ghi âm, bấm giờ. Mục tiêu 2–3 phút.
3. Nghe lại: Action có chiếm hơn nửa thời gian không? Chỗ nào bạn nói "we" mà đáng ra là "I"?
4. Nhờ một người hỏi ba follow-up ở mục Câu hỏi nối tiếp, hoặc tự rút ngẫu nhiên ba câu và trả lời không chuẩn bị.
5. Làm thêm bản 60 giây (chỉ headline, khoảng cách, phương án đã chọn, kết quả) cho vòng recruiter.
6. Đổi góc: kể lại cùng chuyện cho câu "say no to a stakeholder", giữ Situation, dồn trọng tâm vào đoạn đàm phán.

## Tài liệu tham khảo {#references}

- [Tech Interview Handbook: The 30 most common behavioral questions](https://www.techinterviewhandbook.org/behavioral-interview-questions/): có "Tell me about a time you met a tight deadline" và "How do you deal with a failed deadline?".
- [Shape Up, chương "Set Boundaries"](https://basecamp.com/shapeup/1.2-chapter-03) (Basecamp): nguyên tắc "fixed time, variable scope" và khái niệm appetite, ngân sách thời gian đặt trước rồi mới định scope.
- [Shape Up, chương "Decide When to Stop"](https://basecamp.com/shapeup/3.5-chapter-14) (Basecamp): tách must-have và nice-to-have trong lúc làm, mà họ gọi là "scope hammering".
- [Martin Fowler: Technical Debt Quadrant](https://martinfowler.com/bliki/TechnicalDebtQuadrant.html): nợ kỹ thuật theo hai trục reckless / prudent và deliberate / inadvertent; nợ chọn có chủ đích để kịp release.
- Frederick P. Brooks Jr., "The Mythical Man-Month" (Anniversary ed., 1995): chương 2 "The Mythical Man-Month", nơi phát biểu Brooks's law: thêm người vào một dự án phần mềm đang trễ làm nó trễ hơn.
- [Amazon Leadership Principles](https://www.amazon.jobs/content/en/our-workplace/leadership-principles): "Deliver Results" và "Have Backbone; Disagree and Commit", hai principle mà câu hỏi deadline hay được dùng để chấm.
