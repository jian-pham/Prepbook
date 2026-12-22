# Lý thuyết {#theory}

## Câu hỏi này kiểm tra gì {#assess}

“Tell me about a time you took the initiative”, “Tell me about a time you improved a process”, “Tell me about something you automated”, “Tell me about a time you did something outside your job description”: các câu này cùng hỏi một điều. Không ai giao việc đó cho bạn; bạn thấy một nỗi đau mà mọi người đã quen sống chung, bạn chọn sửa nó, và bạn làm cho cả team đổi cách làm. Với vị trí Senior, interviewer chấm phần cuối nhiều nhất: một công cụ chỉ mình bạn dùng không phải impact của Senior.

### Mức Senior khác mức thấp hơn ở đâu

Rubric của Tech Interview Handbook gọi năng lực này là “Ability to be proactive” và chia level theo phạm vi thay đổi:

| Level | Story điển hình |
| --- | --- |
| Junior | Thay đổi cho mảng việc của mình, phần lớn tự làm |
| Senior | Thay đổi cho **cả team**, có từ 3 người trở lên tham gia hoặc chịu ảnh hưởng |
| Staff | Thay đổi cho cả tổ chức, từ 2 team trở lên |

Một script giúp riêng bạn nhanh hơn là story Junior. Story Senior kết thúc bằng việc team dùng nó hằng ngày, có người bảo trì ngoài bạn, và có thể lan sang team khác.

### Các signal interviewer ghi lại

| Signal | Họ nghe gì trong story |
| --- | --- |
| Thấy vấn đề | Bạn nhận ra một nỗi đau người khác coi là bình thường (“that's just how releases are”) |
| Chọn đúng việc | Bạn đo nỗi đau trước: tốn bao nhiêu giờ, lỗi gì lặp lại; không phải việc bạn thấy vui |
| Xin nguồn lực đúng cách | Bạn nói với lead, đặt giới hạn thời gian, việc chính không bị trễ |
| Bắt đầu nhỏ | Bản nhỏ nhất giải phần đau nhất, tự dùng trước, chứng minh bằng dữ liệu |
| Adoption | Team dùng thật: feedback, tài liệu, đưa vào CI hay quy trình để cách đúng là cách dễ nhất |
| Bền vững | Có owner ngoài bạn; bạn không thành single point of failure |
| Judgement | Bạn biết khi nào **không** nên tự động hoá |

Mạnh và yếu trong cùng một tình huống:

| Mạnh | Yếu |
| --- | --- |
| “Two incidents in one quarter came from migrations that passed review.” | “I like automation.” |
| “I asked my lead for one day a week for a month, with sprint work first.” | “I had some free time, so I built a tool.” |
| “I ran it against a year of old migrations first: it caught both incidents.” | “I built it and shared it in Slack.” |
| “Nine months with no migration incidents, and two other teams adopted it.” | “The team liked it.” |

### Việc nào đáng chọn

StaffEng (“Work on what matters”) gọi tên hai cái bẫy: **snacking**, làm việc dễ và vui nhưng ít giá trị, và **preening**, làm việc ít giá trị nhưng được cấp trên nhìn thấy. Story initiative tốt tránh cả hai: nỗi đau có số, ảnh hưởng nhiều người, và không ai khác đang làm.

## Khung trả lời {#structure}

Dùng STAR+L, 2–3 phút. Action của story này có hình dạng riêng: **đo → xin → làm nhỏ → chứng minh → cho team dùng → làm cho bền**.

| Phần | Thời lượng | Nội dung |
| --- | --- | --- |
| Headline | 1 câu | “This is about how I turned a review checklist nobody followed into a check that runs on every pull request.” |
| Situation | khoảng 20 giây | Nỗi đau bằng số: bao nhiêu giờ, bao nhiêu lỗi, bao lâu một lần, ai chịu |
| Task | khoảng 15 giây | Vì sao bạn nhận (không ai sở hữu), bạn xin ai, giới hạn thời gian, mục tiêu |
| Action | khoảng 90 giây | Các bước dưới đây; ít nhất một phương án đã loại |
| Result | khoảng 20 giây | Before → after nhân với tần suất; mức team dùng; lan sang đâu; ai bảo trì |
| Learning | khoảng 10 giây | Điều làm một thay đổi được dùng thật |

### Đo nỗi đau trước khi sửa

Không đo trước thì không có before/after, và cũng không có lý do để xin thời gian. Một phép tính đơn giản là đủ: thời gian mỗi lần × số lần × số người. Ví dụ: một bước làm tay tốn 20 phút, chạy 15 lần một tuần, là 5 giờ mỗi tuần, khoảng 250 giờ một năm. Bỏ ra hai tuần (khoảng 80 giờ) để tự động hoá thì hoà vốn sau khoảng 16 tuần. Đọc phép tính này to lên trong phỏng vấn: interviewer tự kiểm tra được.

Google SRE gọi loại việc này là **toil**: làm tay, lặp lại, tự động hoá được, phản ứng theo sự kiện, không để lại giá trị lâu dài, và tăng tuyến tính theo quy mô hệ thống. Gọi đúng tên nó trong câu trả lời cho thấy bạn có một cách chọn việc, không chỉ một sở thích.

### Xin nguồn lực, không làm lén

- Nói với lead trước, kèm con số và một giới hạn thời gian: “one day a week for a month, and sprint work comes first”.
- Đặt nó như một **thử nghiệm** có tiêu chí thành công, dễ đồng ý hơn một thay đổi vĩnh viễn.
- Làm thêm giờ để làm lén nghe như heroics, và người nghe sẽ hỏi việc chính của bạn thì sao.

### Adoption: công cụ không ai dùng là không có impact

1. **Tự dùng trước**, trên dữ liệu thật, để sửa lỗi trước khi người khác thấy.
2. **Chứng minh bằng quá khứ**: chạy công cụ trên dữ liệu cũ (release cũ, incident cũ) để cho thấy nó đã có thể bắt được gì.
3. **Đưa vào đường đi bắt buộc**: CI, template của service mới, checklist release. Cách đúng phải là cách dễ nhất.
4. **Có lối thoát có kiểm soát**: một cách bỏ qua có ghi lý do, để người dùng không phải chống lại công cụ.
5. **Chuyển giao**: tài liệu, người thứ hai biết sửa, owner là team chứ không phải bạn.

### Khi nào không tự động hoá

- Việc hiếm: làm mỗi quý một lần thì một checklist tốt rẻ hơn một công cụ.
- Việc còn đổi liên tục: tự động hoá một quy trình chưa ổn định là đóng băng nó.
- Việc cần phán đoán: tự động hoá phần thu thập dữ liệu, để con người quyết định.
- Bỏ hẳn bước đó: đôi khi câu hỏi đúng là “vì sao còn bước này?”.

Bảng “Is It Worth the Time?” của xkcd tính sẵn: tiết kiệm bao nhiêu mỗi lần, làm bao nhiêu lần, thì đáng bỏ ra tối đa bao lâu trong năm năm.

## Câu trả lời mẫu {#sample}

Hai câu trả lời của những ứng viên giả định, chi tiết và con số đều bịa cho hợp lý, không phải chuyện của bạn. Mẫu 1 là một công cụ; mẫu 2 là một thay đổi quy trình, không cần viết dòng code nào.

### Mẫu 1: biến checklist thành một check tự động

Câu hỏi: “Tell me about something you did that improved how your team works.” Khoảng 2 phút 45 giây.

**Headline.** “This is about how I stopped database migrations from causing incidents, by turning a review checklist nobody followed into a check that runs on every pull request.”

**Situation.** “Our team of seven ran an order service on Spring Boot and Postgres, and schema migrations shipped with each release. In one quarter we had two incidents caused by migrations. One created an index on a table of about two hundred million rows without CONCURRENTLY, which blocked writes for around nine minutes. The other changed a column type, which rewrote a large table during peak hours. Both had passed code review: the reviewers just didn't know which statements are dangerous on big tables.”

**Task.** “Nobody owned migration safety; the rule was ‘be careful in review’. After the second incident I offered to take it on, and I asked my lead for about one day a week for a month, with sprint work first. My goal was that a dangerous migration couldn't reach production by accident.”

**Action.** “I started with data, not with a tool. I read the last year of migrations, about a hundred and forty, and the risky ones fell into four patterns: indexes without CONCURRENTLY, column type changes on large tables, adding a NOT NULL constraint that scans the whole table, and long data backfills inside the migration.”

“I considered three options. A longer checklist: we already had one, and it had failed twice. A commercial schema-review tool: it needed a budget approval that would take a quarter. Or a small linter of our own. I chose the linter, about three hundred lines in our build plugin, which fails the pull request when a new migration matches one of the four patterns, and explains the safe alternative with a link to a one-page guide.”

“Before asking anyone to use it, I ran it against the whole year of old migrations. It flagged both incidents and eleven other risky statements, with two false positives that I fixed. That replay is what convinced the team: it showed the check would have caught exactly what had hurt us.”

“I added an escape hatch: a comment in the migration can skip one rule, but it needs a reason, so every exception is visible in review. I also set a lock timeout for migrations, so a migration waiting on a lock fails fast instead of queuing every write behind it. Finally I made it the team's, not mine: two teammates reviewed and extended it, and it's part of onboarding.”

**Result.** “In the nine months after, we had no migration incidents, against two in the quarter before. The check fired about twenty times, mostly on new joiners' first migrations, and each one was a five-minute fix in review instead of an incident at night. Two other teams on Postgres adopted it, and one of them added a rule I hadn't thought of, for foreign keys.”

**Learning.** “For anything people do rarely, a check beats a checklist. A reviewer who sees one risky migration a year can't be expected to remember the rule; a build step remembers every time. Now when we write a postmortem action item, I first ask whether it can be a check instead of a guideline.”

#### Vì sao câu trả lời này tốt

- **Nỗi đau có số và có hậu quả thật**: hai incident trong một quý, chín phút chặn ghi. Interviewer hiểu ngay vì sao việc này đáng làm.
- **Xin phép đúng cách**: nói với lead, có giới hạn thời gian, việc chính đi trước. Không phải làm lén cuối tuần.
- **Dữ liệu chọn thiết kế**: đọc 140 migration, gom thành bốn pattern. Công cụ nhắm đúng những gì đã gây hại.
- **Ba phương án, mỗi cái có lý do bị loại**: checklist đã thất bại, tool thương mại chờ ngân sách quá lâu.
- **Chứng minh bằng quá khứ trước khi xin người khác dùng**: chạy trên một năm migration cũ. Đây là cách thuyết phục mạnh nhất cho một công cụ.
- **Thiết kế cho adoption**: chạy trong CI, có thông báo giải thích cách sửa, có lối thoát ghi lý do.
- **Chuyển giao**: người khác review và mở rộng; team sở hữu, không phải ứng viên.
- **Result nhiều tầng**: incident về 0, số lần check bắt được, lan sang hai team khác. Đúng phạm vi “change for the entire team” của mức Senior, chạm tới mức Staff.
- **Chi tiết kỹ thuật vừa đủ để bị hỏi sâu**: CONCURRENTLY, rewrite bảng khi đổi kiểu cột, lock timeout.

### Mẫu 2: một thay đổi quy trình

Câu hỏi: “Tell me about a time you improved a process.” Khoảng 2 phút.

**Headline.** “This is about how I proposed a weekly ‘interrupt shield’ rotation that took our sprint completion from about sixty percent to over eighty-five.”

**Situation.** “I was on a team of six backend engineers owning the catalog and search APIs. Every day we got questions from support and other teams in our channel, plus small production bugs, and everyone answered whatever they saw. Our sprints kept slipping, and in every retro someone said ‘too many interruptions’, but nobody knew how many.”

**Task.** “Nobody had asked me to fix it. I wanted to find out whether interruptions were really the cause, and if they were, to fix it in a way the team would actually keep.”

**Action.** “First I measured. For two weeks I tagged every request in our channel and every small bug with a label and a timestamp. It came to about thirty-five interruptions a week, roughly twelve hours of engineering time, spread across all six of us, and almost half were the same five kinds of questions.”

“Then I proposed a one-sprint experiment rather than a new rule. Each week, one person is the shield: they take every question and small bug, and everyone else can mute the channel. I wrote down what we'd measure: our sprint completion, and also the time for other teams to get a first answer, because I didn't want to buy our focus by making them wait.”

“One teammate worried the shield week would be miserable. That was fair, so we agreed the shield also writes an FAQ entry for each repeated question, so the load would shrink over time, and the shield's sprint commitment is cut in half that week.”

**Result.** “After three sprints, completion went from about sixty percent to eighty-seven. The median time to a first answer for other teams went from about three hours to under forty minutes, because someone was always watching. The FAQ answered roughly a quarter of questions before they reached us. The team kept the rotation, and our manager later used it for our sister team.”

**Learning.** “Measure the complaint before proposing the fix. ‘Too many interruptions’ had been in five retros, but two weeks of numbers got the experiment approved in one. And calling it an experiment we could undo made it easy for people to say yes.”

#### Vì sao câu trả lời này tốt

- **Initiative không cần code**: interviewer muốn thấy bạn đổi cách cả team làm việc, và quy trình là một cách.
- **Biến một lời than thành dữ liệu**: hai tuần gắn nhãn, 35 lần mỗi tuần, khoảng 12 giờ.
- **Đặt thành thử nghiệm có tiêu chí**, dễ đồng ý hơn một luật mới, và có thể dừng nếu không hiệu quả.
- **Nghĩ cho phía bị ảnh hưởng**: đo cả thời gian phản hồi cho team khác, không chỉ lợi ích của team mình.
- **Lắng nghe phản đối và đổi thiết kế**: FAQ và giảm cam kết sprint cho người làm shield. Đây là signal về người, rất được chú ý ở vòng Senior.
- **Result có hai phía**: team hoàn thành sprint tốt hơn, team khác được trả lời nhanh hơn; cách làm được dùng lại ở team khác.

## Lỗi thường gặp {#pitfalls}

- **Result là “I built it”.** Hại vì: không ai biết nó có được dùng không. Sửa: nói mức team dùng (bao nhiêu người, bao nhiêu lần), và nỗi đau ban đầu giảm bao nhiêu.
- **Không đo trước.** “It made releases much faster.” Hại vì: không có before thì after không có nghĩa. Sửa: đo nỗi đau trước khi sửa; không đo kịp thì ước lượng và nói rõ cách ước lượng.
- **Chọn việc mình thích, không phải việc đau nhất.** Viết lại build script bằng ngôn ngữ mới vì nó hay. Hại vì: interviewer nghe thấy snacking. Sửa: nói vì sao việc này quan trọng hơn những việc khác lúc đó.
- **Làm lén hay làm bằng heroics.** “I did it over three weekends without telling anyone.” Hại vì: nghe như thiếu minh bạch, và việc chính có thể đã bị ảnh hưởng. Sửa: nói bạn xin thời gian với ai, giới hạn thế nào.
- **Ép team dùng.** “I made it mandatory.” Hại vì: thay đổi không có đồng thuận thường bị bỏ khi bạn quay đi. Sửa: kể bạn thuyết phục bằng gì (dữ liệu, thử nghiệm), và đã sửa gì theo feedback.
- **Bạn thành single point of failure.** Chỉ mình bạn biết sửa công cụ. Hại vì: bạn vừa tạo thêm một rủi ro. Sửa: kể phần chuyển giao: tài liệu, người thứ hai, owner là team.
- **Tự động hoá việc không đáng.** Một tuần để tự động hoá việc làm mỗi năm hai lần. Hại vì: cho thấy thiếu judgement về cái giá. Sửa: có phép tính hoà vốn, và có một ví dụ việc bạn đã chọn không tự động hoá.
- **Kể như chê team.** “Everyone was too lazy to follow the checklist.” Hại vì: người nghe thấy thái độ, không thấy vấn đề hệ thống. Sửa: nói vấn đề nằm ở quy trình (“reviewers can't remember rules they use once a year”), không ở con người.
- **Story quá nhỏ.** Một alias trong shell giúp riêng bạn. Hại vì: phạm vi Junior. Sửa: chọn thay đổi ảnh hưởng cả team, từ 3 người trở lên.

## Câu hỏi nối tiếp {#follow-ups}

- **“How did you find time for it?”** Nói bạn xin ai, giới hạn thời gian ra sao, việc chính có bị trễ không. Nếu làm một phần ngoài giờ, nói một câu, đừng biến nó thành trọng tâm.
- **“How did you get the team to actually use it?”** Dữ liệu chứng minh (chạy trên quá khứ, thử nghiệm), feedback đã làm bạn đổi gì, và cách bạn đưa nó vào đường đi bắt buộc (CI, template).
- **“What would you not automate, and why?”** Một ví dụ cụ thể: việc hiếm, việc còn đổi, việc cần phán đoán. Nói phép tính hoà vốn.
- **“Did anyone push back? How did you handle it?”** Một phản đối thật và hợp lý, và thiết kế đã thay đổi vì nó. Không có phản đối nào thì story nghe như chưa ai bị ảnh hưởng.
- **“Who maintains it now?”** Team, hay một người khác ngoài bạn, kèm cách bạn chuyển giao. “Still me” là câu trả lời yếu.
- **“How did you know it was worth doing?”** Con số nỗi đau trước khi làm, và so với những việc khác đang cạnh tranh thời gian.
- **“Have you ever worked on something without your manager's approval?”** Câu này có trong danh sách câu hỏi của Amazon. Trả lời thật: bạn có thể làm một prototype nhỏ để kiểm tra ý tưởng, nhưng dùng thời gian đáng kể của team thì bạn xin trước.
- **“What would you do differently?”** Thường là: chuyển giao sớm hơn, đo kỹ hơn trước khi làm, hay hỏi người dùng sớm hơn.

## Tự kiểm tra {#self-check}

```quiz
q: Theo rubric “Ability to be proactive”, điều gì phân biệt story Senior với story Junior?
- Story Senior dùng công nghệ khó hơn
- Thay đổi của story Senior ảnh hưởng cả team, từ 3 người trở lên, không chỉ mảng việc của mình *
- Story Senior phải tiết kiệm được tiền cho công ty
- Story Senior luôn làm ngoài giờ
why: Rubric chia level theo phạm vi: Junior thay đổi cho mảng việc của mình, Senior cho cả team, Staff cho nhiều team. Độ khó công nghệ không phải tiêu chí.
q: Bạn muốn xin thời gian để tự động hoá một bước làm tay. Bước đầu tiên tốt nhất là gì?
- Làm xong vào cuối tuần rồi mới báo, để tạo bất ngờ
- Đo nỗi đau: tốn bao nhiêu thời gian, bao nhiêu lần, gây lỗi gì, rồi đưa con số và một giới hạn thời gian cho lead *
- Viết một tài liệu thiết kế dài trước khi nói với ai
- Đợi tới retro để đề xuất trước cả team
why: Con số cho bạn lý do để xin và baseline để chứng minh sau này; giới hạn thời gian làm lead dễ đồng ý. Làm lén nghe như heroics và thiếu minh bạch.
q: Một bước làm tay tốn 20 phút, làm 15 lần mỗi tuần. Tự động hoá mất khoảng 80 giờ. Bao lâu thì hoà vốn?
- Khoảng 4 tuần
- Khoảng 16 tuần *
- Khoảng 1 năm
- Không bao giờ hoà vốn
why: 20 phút × 15 lần = 300 phút, tức 5 giờ mỗi tuần. 80 giờ chia 5 giờ mỗi tuần là 16 tuần. Nói phép tính này to lên giúp interviewer tự kiểm tra con số.
q: Cách nào thuyết phục team dùng một công cụ mới tốt nhất?
- Bắt buộc dùng bằng một quy định
- Gửi link trong channel của team
- Chạy nó trên dữ liệu cũ để cho thấy nó đã có thể bắt được những lỗi từng gây incident, rồi đưa vào CI *
- Trình bày công cụ trong một buổi demo dài
why: Bằng chứng từ chính lịch sử của team thuyết phục hơn mọi lời giới thiệu; đưa vào CI làm cách đúng thành cách dễ nhất. Bắt buộc mà không có đồng thuận thường bị bỏ.
q: Việc nào ít đáng tự động hoá nhất?
- Một bước release làm tay mỗi ngày
- Một bước kiểm tra cấu hình chạy mỗi lần deploy
- Một quy trình làm mỗi năm hai lần và còn thay đổi mỗi lần làm *
- Việc tạo dữ liệu test cho mỗi pull request
why: Việc hiếm thì thời gian tiết kiệm nhỏ; việc còn thay đổi thì tự động hoá là đóng băng một quy trình chưa ổn định. Một checklist tốt rẻ hơn.
q: Câu Result nào tốt nhất cho một story initiative?
- “I built a tool and shared it with the team.”
- “The team liked it a lot.”
- “No migration incidents in nine months, against two in the quarter before; two other teams adopted it, and a teammate now maintains it.” *
- “It was a great learning experience for me.”
why: Câu này có before → after, mức độ được dùng, sự lan rộng và người bảo trì ngoài bạn. Ba câu còn lại không cho biết thay đổi có thật sự xảy ra không.
```

# Thực hành {#practice}

## Viết câu chuyện của bạn {#your-story}

Viết chuyện thật của bạn trong notebook, không viết vào đây. Bỏ tên công cụ nội bộ và tên khách hàng.

### Tìm ứng viên

Trả lời nhanh, mỗi câu một dòng, rồi chọn chuyện có phạm vi lớn nhất:

- Bước làm tay nào bạn đã thay bằng script, check hay template?
- Lỗi nào cứ lặp lại cho tới khi bạn làm gì đó để nó không lặp lại nữa?
- Thay đổi nào trong cách team họp, review, release, trực on-call là do bạn đề xuất?
- Bạn đã dùng công cụ nào (kể cả AI tool) để tự động hoá việc reproduce hay kiểm tra bug cho cả team?
- Có việc nào bạn đã chọn **không** tự động hoá? Vì sao?

Story tốt có: nỗi đau đo được, không ai giao, bạn xin nguồn lực đúng cách, team dùng thật, có người khác ngoài bạn bảo trì.

### Điền vào notebook

| Mục ghi chú | Viết gì |
| --- | --- |
| Situation | Nỗi đau bằng số: thời gian mỗi lần, số lần, số người chịu, lỗi gì lặp lại |
| Task | Vì sao bạn nhận, bạn xin ai, giới hạn thời gian, mục tiêu đo được |
| Action | Các phương án và lý do chọn; bản nhỏ nhất; cách chứng minh; ai phản đối và bạn đã đổi gì; cách đưa vào quy trình; chuyển giao |
| Result | Before → after nhân tần suất; mức dùng; lan sang đâu; ai bảo trì. Learning: điều làm thay đổi được dùng thật |
| Dùng cho câu hỏi | took the initiative, improved a process, automated something, outside your job description, made the team more productive |

### Checklist trước khi tập nói

- Có headline một câu
- Nỗi đau có số trước khi sửa
- Nói được bạn xin thời gian với ai
- Có ít nhất một phương án đã loại, kèm lý do
- Có một phản đối thật và cách bạn xử lý
- Result có before → after và mức team dùng
- Có người khác ngoài bạn bảo trì hay dùng nó
- Không câu nào chê team hay người khác

### Tập nói

1. Viết thành 6–8 gạch đầu dòng, đọc lại phép tính nỗi đau cho chắc nó đúng.
2. Nói to bằng tiếng Anh, ghi âm, bấm giờ. Mục tiêu 2–3 phút.
3. Nghe lại: phần adoption (thuyết phục, đưa vào quy trình, chuyển giao) có chiếm ít nhất một phần ba Action không? Nếu Action chỉ là chi tiết kỹ thuật, cắt bớt và thêm phần người.
4. Nhờ một người hỏi “Who maintains it now?” và “What would you not automate?”: hai câu hay làm ứng viên bí nhất.
5. Làm bản 60 giây cho vòng recruiter: headline, nỗi đau, kết quả, một câu về adoption.
6. Đổi góc: kể lại cùng chuyện cho câu “outside your job description”, nhấn vào vì sao không ai sở hữu nó và bạn xin nhận thế nào.

## Tài liệu tham khảo {#references}

- [StaffEng: Work on what matters](https://staffeng.com/guides/work-on-what-matters) (Will Larson): chọn việc có giá trị thay vì “snacking” (việc dễ, vui, ít giá trị) hay “preening” (việc ít giá trị nhưng được nhìn thấy); tìm chỗ quan trọng mà chưa ai làm.
- [Google SRE Book, chương 5 “Eliminating Toil”](https://sre.google/sre-book/eliminating-toil/): định nghĩa toil (manual, repetitive, automatable, tactical, no enduring value, tăng theo quy mô) và mục tiêu giữ toil dưới 50% thời gian của mỗi SRE.
- [xkcd 1205: Is It Worth the Time?](https://xkcd.com/1205/): bảng tính sẵn bao nhiêu thời gian đáng bỏ ra để tối ưu một việc lặp lại, theo tần suất và thời gian tiết kiệm mỗi lần, trong năm năm.
- [Tech Interview Handbook: Behavioral interview rubrics](https://www.techinterviewhandbook.org/behavioral-interview-rubrics/): mục “Ability to be proactive”, với bảng phân biệt Junior, Senior, Staff theo phạm vi thay đổi.
- [Tech Interview Handbook: The 30 most common behavioral questions](https://www.techinterviewhandbook.org/behavioral-interview-questions/): có “What is something that you had to push for in your previous projects?” và câu của Amazon “have you worked on something without getting approval from your manager?”.
- [Amazon Leadership Principles](https://www.amazon.jobs/content/en/our-workplace/leadership-principles): “Ownership” và “Invent and Simplify”, hai principle mà câu hỏi initiative hay được dùng để chấm.
