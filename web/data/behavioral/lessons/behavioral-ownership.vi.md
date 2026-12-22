# Lý thuyết {#theory}

## Câu hỏi này kiểm tra gì {#assess}

Story ownership trả lời nhóm câu “Tell me about a project you owned end to end”, “What is the most complex system you've worked on?”, “Tell me about a time you took ownership of something outside your responsibilities”, “What are you most proud of?”. Ở vòng Senior, đây thường là story kỹ thuật đầu tiên bị đào sâu, nên nó đặt khung cho cách interviewer nghe các câu trả lời sau.

**Ownership** ở đây không có nghĩa là “được giao một service”. Nó là một hành vi: bạn coi kết quả của hệ thống là việc của mình, kể cả phần không ai giao (monitoring, runbook, nợ kỹ thuật, nói chuyện với các team phụ thuộc), và bạn nghĩ tới cách hệ thống chạy sau sáu tháng chứ không chỉ tới lúc đóng ticket. Leadership principle “Ownership” của Amazon diễn đạt đúng tinh thần này: nghĩ dài hạn, hành động vì cả công ty chứ không chỉ team mình, không bao giờ nói “that's not my job”.

### Các signal interviewer ghi lại

| Signal | Họ nghe gì trong story |
| --- | --- |
| End to end | Bạn chịu trách nhiệm từ thiết kế tới production và vận hành, không dừng ở lúc merge |
| Chủ động | Bạn **tự thấy** rủi ro từ dữ liệu, log, metrics, không chờ ticket hay sự cố |
| Scope | Có người phụ thuộc vào hệ thống: team downstream, khách hàng, tiền |
| Hiểu hệ thống của mình | Bạn biết kiến trúc, quy mô, failure mode và các con số của chính hệ thống đó |
| Judgement | Mỗi quyết định có lý do, phương án đã loại và cái giá chấp nhận |
| Vận hành | Bạn định nghĩa “khỏe” là gì (SLO, alert), có runbook, rollout an toàn |
| Leverage | Thứ bạn để lại giúp người khác: tài liệu, công cụ, on-call rotation, module dùng chung |

### Signal mạnh và signal yếu

| Khía cạnh | Mạnh | Yếu |
| --- | --- | --- |
| Phạm vi | “I owned the service that sent payment webhooks to every merchant.” | “I worked on the backend of a big project.” |
| Khởi đầu | “Nobody had defined what 'working' meant, so I set a target with support.” | “My lead gave me a ticket to fix it.” |
| Quyết định | “I considered adding workers, but chose per-merchant isolation because…” | “We used Kafka and it handled everything.” |
| Kết quả | Before → after có số, đo sau vài tháng | “It worked well and everyone was happy.” |
| Sau bạn | Người khác vận hành được mà không cần bạn | “I'm the only one who knows how it works.” |

Dòng cuối là bẫy hay gặp nhất. “Chỉ tôi biết sửa” nghe như ownership nhưng thực ra là **bus factor** bằng 1: chỉ cần một người vắng là không ai vận hành được hệ thống. Ở mức Senior, ownership được chấm ở việc hệ thống vẫn chạy tốt **khi bạn không có mặt**.

## Khung trả lời {#structure}

Dùng STAR+L (xem mục “STAR+L: khung kể một story”), 2–3 phút khi nói, rồi dừng để interviewer hỏi sâu.

| Phần | Thời lượng | Nói gì |
| --- | --- | --- |
| Headline | 1 câu | Hệ thống gì, bạn đã làm gì cho nó |
| Situation | 20–30 giây | Kiến trúc trong **một câu**, ai phụ thuộc, quy mô, tình trạng lúc bạn nhận |
| Task | 10–15 giây | Phần bạn sở hữu, mục tiêu đo được, ràng buộc, phần không ai giao mà bạn nhận |
| Action | 90–100 giây | 3–4 quyết định, mỗi cái có lý do, phương án đã loại và cái giá |
| Result | khoảng 20 giây | Before → after kèm khoảng thời gian, ai được lợi, thứ còn lại sau bạn |
| Learning | 10–15 giây | Một điều cụ thể bạn làm khác từ đó |

### Situation: kiến trúc trong một câu

Câu kiến trúc nêu luồng dữ liệu và chỗ lưu state, đủ để người nghe tự vẽ lại: “Payment events went into a queue, a pool of workers sent them as HTTP webhooks to merchants' servers, and every attempt was logged in PostgreSQL.” Thêm một câu quy mô (requests mỗi giây, số team, số bản ghi; số là bí mật thì dùng tỷ lệ) và một câu về hậu quả khi hệ thống hỏng, nói bằng ngôn ngữ của người dùng. Không giới thiệu công ty, không liệt kê stack.

### Task: ranh giới của “I”

Ownership story rất dễ bị nghe thành chuyện của team. Vạch ranh giới ngay ở Task: “The team built the service; I owned its reliability for two years”, hoặc “My assignment was new features; nobody had asked me to do this part”. Đặt một mục tiêu đo được: “99% of first attempts within one minute”, “recover a failed run without manual SQL”.

### Action: bốn loại quyết định

Một ownership story mạnh thường đi qua bốn loại quyết định. Chọn 3–4, mỗi cái 2–3 câu:

1. **Tìm rủi ro lớn nhất bằng dữ liệu**: thêm metric, đối chiếu số liệu, đọc log, hỏi team dùng hệ thống. Câu “I added a per-merchant delay metric, and within a day the pattern was clear” cho thấy bạn đo trước khi sửa.
2. **Chọn thiết kế**: 2–3 phương án thật, vì sao chọn cái này **trong bối cảnh đó**, cái giá chấp nhận.
3. **Thay đổi an toàn**: feature flag, chạy song song, canary, kế hoạch rollback, làm việc với team bị ảnh hưởng.
4. **Làm cho người khác vận hành được**: SLO và alert, dashboard, runbook, công cụ tự phục vụ, đưa vào on-call rotation, buổi hướng dẫn.

Loại 4 là chỗ phân biệt Senior với mid-level rõ nhất: mid-level dừng ở “nó chạy”, Senior kể cách nó **tiếp tục chạy** khi không có mình.

### Result và Learning

Result trả lời “so what?” bằng số và khoảng thời gian (“over the next quarter”), kể cả cái giá đã trả. Thêm ai được lợi và thứ còn lại: công cụ, alert, runbook, module team khác dùng lại. Learning là một thay đổi trong cách bạn làm việc, tốt nhất kèm chỗ bạn đã áp dụng nó sau đó.

### Câu nối dùng được

- “I owned X end to end, from design to on-call.”
- “Nobody owned Y, so I raised it with my manager and took it on.”
- “The biggest risk was…, and I found it by…”
- “I considered A and B, and chose B because…, accepting that…”
- “To make it operable without me, I…”
- “Over the next quarter, …”

## Câu trả lời mẫu {#sample}

Hai mẫu dưới đây là chuyện bịa của một backend engineer chung chung; số liệu cũng bịa để minh hoạ. Đọc để thấy cấu trúc và mật độ thông tin, đừng học thuộc: story của bạn phải là chuyện thật của bạn. Mỗi mẫu khoảng 3 phút khi nói.

### Mẫu 1: một hệ thống bạn được giao

Câu hỏi: “Tell me about a system you owned end to end.”

**Headline.** “This is about the webhook delivery service I owned, and how I stopped a few slow merchants from delaying everyone's notifications.”

**Situation.** “Our payments platform sent a webhook to the merchant's server whenever a payment or refund changed state, about two million a day. Events went into a queue, a pool of workers delivered them over HTTP, and every attempt was logged in PostgreSQL. Merchants used these webhooks to release orders, so a late webhook meant a customer waiting. When I inherited the service, its author had moved teams, and support was getting around twenty-five tickets a week about late or missing webhooks, each one investigated by hand by an engineer.”

**Task.** “The service was formally mine, but nobody had defined what 'working' meant. I agreed a target with the support lead: 99% of first delivery attempts within one minute of the event, and no engineer needed to answer a 'where is my webhook' ticket.”

**Action.** “I started with data. I added a metric for the delay between the event and the first attempt, per merchant, and within a day the pattern was clear: delays spiked whenever a handful of merchants had slow or dead endpoints. All deliveries shared one worker pool, and each attempt to a dead endpoint held a worker for the full thirty-second timeout, so a few broken merchants blocked everyone else.”

“I considered two fixes. Adding workers was cheap, but it only raised the threshold; one larger merchant outage would block the pool again. I chose isolation instead: each merchant got a concurrency limit, and retries moved to a separate delayed queue with exponential backoff, so a failing merchant could only use its own share. I also cut the timeout to ten seconds, after checking that 99.9% of successful calls finished in under two. The cost was more moving parts and a per-merchant setting to maintain, which I documented.”

“Then I worked on the support half of the goal. I built a small admin page where support could see every attempt for a webhook, with the response code, and replay it with one click. Finally I put an alert on the one-minute target itself, wrote a runbook, and walked the team through it before adding the service to our shared on-call rotation.”

**Result.** “Over the next quarter the one-minute target held at about 99.6%, including during two large merchant outages that would previously have delayed everyone. Webhook tickets dropped from about twenty-five a week to three or four, and support resolved most of them through the replay page without an engineer.”

**Learning.** “The lesson I took is to define 'healthy' from the customer's side before fixing anything. The per-merchant metric took a day to build and showed me the real problem; without it I would probably just have added workers.”

#### Vì sao câu trả lời này tốt

- **Headline** nói ngay hệ thống, vai trò và kết quả; interviewer biết sẽ chấm ownership và độ sâu kỹ thuật.
- **Situation** có kiến trúc một câu (queue → worker pool → HTTP, log trong PostgreSQL), quy mô (hai triệu mỗi ngày) và hậu quả nói bằng ngôn ngữ người dùng (khách phải chờ).
- **Task** cho thấy ownership thật: service đã là của mình nhưng chưa ai định nghĩa “chạy tốt”, và bạn tự đặt mục tiêu đo được cùng support.
- **Action** đo trước khi sửa, rồi nêu nguyên nhân bằng cơ chế (worker bị giữ trọn timeout 30 giây), không bằng cảm giác.
- **Phương án bị loại có lý do thật**: thêm worker rẻ nhưng chỉ nâng ngưỡng. Cái giá của lựa chọn được nói thẳng (thêm thành phần, thêm cấu hình).
- **Con số chọn timeout có căn cứ** (99.9% call thành công dưới 2 giây): loại chi tiết làm follow-up khó bắt bẻ.
- **Loại quyết định thứ 4** rõ ràng: trang replay cho support, alert trên chính mục tiêu, runbook, on-call rotation.
- **Result** đo sau một quý, gồm cả bằng chứng chịu tải thật (hai sự cố lớn của merchant).

### Mẫu 2: một thứ không ai sở hữu

Câu hỏi: “Tell me about a time you took ownership of something outside your responsibilities.”

**Headline.** “This is about a settlement job that nobody owned, and how I turned it into something any on-call engineer could run.”

**Situation.** “Every night a batch job calculated what we owed each merchant and wrote the payout files for the bank. Its author had left, it ran on a single VM, and it wasn't on any team's on-call rotation. About twice a month it failed silently, and finance usually noticed two or three days later, when merchants complained about late payouts.”

**Task.** “It wasn't my team's system; we owned the payment API next to it. After the third escalation in a quarter, I offered my manager to take it over, on one condition: it would end up owned by the team, not by me personally. The goals were to detect a failure within minutes and to recover without anyone writing SQL by hand.”

**Action.** “I started with the failure history. Of the last eight failures, six were timeouts on one huge query, and two were partial runs that, when rerun, paid some merchants twice, so people were afraid to rerun it at all. That made restartability the first job. I split the run into chunks per merchant batch, recorded a checkpoint after each chunk, and made the writes idempotent with an upsert keyed on merchant and settlement date, so a rerun skips finished work and cannot pay twice. I considered moving the whole job to Spring Batch, but that meant rewriting logic finance had already audited, so I kept the calculation and changed only how it ran.”

“Then visibility: the job now emits metrics per chunk, and an alert fires if there is no successful run by 6 a.m. I wrote a runbook for the three failure modes we had seen, added the job to our team's rotation, registered the team as its owner in the service catalog, and ran a thirty-minute session where each teammate did a practice rerun.”

**Result.** “In the next six months it failed four times. The alert caught each failure within ten minutes, and three of them were fixed by colleagues on call, without me. Recovery went from about half a day of manual work to a ten-minute rerun, and finance had no more late-payout escalations.”

**Learning.** “I learned that ownership isn't being the person who always fixes it. If I had been the only one who could rerun the job, I would just have become its new single point of failure. Now when I take something over, the handover plan is part of the plan from day one.”

#### Vì sao câu trả lời này tốt

- **Đúng dạng “outside your responsibilities”**: nói rõ không phải việc của team mình, và nhận việc qua manager chứ không tự ý.
- **Điều kiện “owned by the team, not by me”** đặt từ đầu cho thấy bạn hiểu rủi ro bus factor trước khi bị hỏi.
- **Dữ liệu chọn thứ tự việc**: phân loại tám lần lỗi, thấy nỗi sợ chạy lại mới là vấn đề, nên làm restartability trước.
- **Chi tiết kỹ thuật vừa đủ để đào sâu**: chunk và checkpoint, upsert theo business key để chạy lại không trả tiền hai lần.
- **Phương án bị loại có lý do thật**: viết lại bằng Spring Batch đụng vào logic đã được audit.
- **Alert theo kết quả** (“không có lần chạy thành công trước 6 giờ”), không theo log lỗi: bắt được cả lỗi im lặng.
- **Result đo việc người khác xử lý được** (3 trên 4 lần), đúng thứ một story ownership ở mức Senior cần chứng minh.

## Lỗi thường gặp {#pitfalls}

- **Kể “we” từ đầu tới cuối.** Vì sao hại: interviewer chấm bạn, không chấm team; nghe xong họ không biết phần nào là của bạn và ghi “unclear contribution”. Sửa: vạch ranh giới ở Task (“the team built…; my part was…”), rồi dùng “I” cho mọi quyết định của bạn.
- **Ownership thành chuyện hero.** Triệu chứng: “I worked every weekend”, “I was the only one who could fix it”. Vì sao hại: nghe như bus factor 1 và một kế hoạch dựa vào sức một người. Sửa: kể runbook, alert, buổi hướng dẫn, và lần người khác xử lý được mà không cần bạn.
- **Kể feature, không kể hệ thống.** Triệu chứng: liệt kê các ticket đã làm trong một dự án lớn. Vì sao hại: không thấy end to end (thiết kế → production → vận hành → cải tiến). Sửa: chọn chuyện có cả phần sau release: sự cố, SLO, on-call, số liệu vài tháng sau.
- **Không biết số của chính hệ thống mình.** Triệu chứng: lúng túng khi bị hỏi traffic, latency, error rate. Vì sao hại: Senior được kỳ vọng biết các con số này; không biết thì câu “I owned it” mất trọng lượng. Sửa: chuẩn bị 3–5 số (quy mô, before → after, thời gian); số là bí mật thì dùng tỷ lệ.
- **Bối cảnh quá dài.** Triệu chứng: một phút giới thiệu công ty và domain. Vì sao hại: Action, phần được chấm nhiều nhất, bị ép; người nghe mất mạch. Sửa: kiến trúc một câu, quy mô một câu, vấn đề một câu.
- **Action không có “vì sao”.** Triệu chứng: “We used Kafka, added Redis, deployed on Kubernetes.” Vì sao hại: danh sách công nghệ không phải judgement. Sửa: mỗi quyết định một câu “I chose X over Y because…, accepting that…”.
- **Ownership thành tự ý.** Triệu chứng: sửa thẳng hệ thống của team khác mà không báo ai. Vì sao hại: red flag về collaboration, át cả phần chủ động. Sửa: kể lúc bạn thống nhất với manager hay team chủ sở hữu trước khi làm.
- **Kết thúc ở lúc deploy.** Triệu chứng: Result là “we released it on Friday”. Vì sao hại: ownership kéo dài sau release, và interviewer muốn biết quyết định có đứng được không. Sửa: số liệu sau vài tháng, điều đã phải chỉnh, ai dùng lại.
- **Lộ thông tin mật.** Triệu chứng: tên khách hàng, doanh thu thật, tên hệ thống nội bộ. Vì sao hại: interviewer tự hỏi bạn sẽ kể gì về công ty họ. Sửa: gọi theo chức năng (“the settlement job”), dùng tỷ lệ thay số tuyệt đối.

## Câu hỏi nối tiếp {#follow-ups}

Story ownership bị đào sâu nhiều hơn mọi story khác, vì interviewer dùng nó để đo độ sâu kỹ thuật thật. Chuẩn bị theo ba lớp: bản 30 giây (headline và kết quả), bản 2–3 phút (STAR+L), bản 10 phút (vẽ kiến trúc, đi qua từng failure mode).

### Đào kỹ thuật

- **“Draw the architecture. Where could it fail?”** Kiểm tra bạn hiểu hệ thống, không chỉ phần code của mình. Chuẩn bị vẽ được trong một phút: các khối, luồng dữ liệu, chỗ lưu state; rồi 3 failure mode và cách bạn phát hiện từng cái.
- **“What delivery guarantee did you give, and how did consumers handle duplicates?”** Kiểm tra hiểu biết về at-least-once và idempotency. Với Mẫu 1: retry nghĩa là merchant có thể nhận một webhook hai lần, nên mỗi webhook có id ổn định để merchant dedupe; thứ tự không được bảo đảm, nên payload mang trạng thái và thời điểm.
- **“What happens if a merchant is down for three days?”** Kiểm tra bạn nghĩ tới ca biên. Chuẩn bị: lịch retry có giới hạn, sau đó tắt endpoint và báo merchant, cho replay khi họ sửa xong.
- **“What would break first at ten times the traffic?”** Kiểm tra tư duy capacity. Chỉ ra nút cổ chai cụ thể (bảng log attempt phình nhanh, connection pool, throughput của queue) và cách bạn biết điều đó.
- **“How did you know it was healthy?”** Kiểm tra operational maturity. Nói SLI, SLO, alert đặt trên triệu chứng người dùng cảm nhận, dashboard bạn mở đầu tiên khi có sự cố.
- **“How did you roll it out safely?”** Kiểm tra quản lý rủi ro. Feature flag, rollout từng nhóm merchant, chỉ số so sánh trước và sau, đường rollback.

### Đào hành vi

- **“What exactly was your part, versus the team's?”** Trả lời bằng tên việc cụ thể, không nhận phần của người khác: câu hỏi tiếp theo sẽ hỏi chi tiết đúng phần đó.
- **“Who pushed back, and how did you handle it?”** Ownership đụng tới người khác (support, team downstream, manager). Chuẩn bị một chỗ có bất đồng và cách bạn thuyết phục.
- **“What did you hand over when you left?”** Kiểm tra leverage. Kể runbook, alert, người đã nhận lại hệ thống.
- **“What didn't you get to? What tech debt remains?”** Kiểm tra trung thực và ưu tiên. Nêu 1–2 việc còn lại và vì sao chúng xếp sau.
- **“What would you do differently?”** “Nothing” là red flag. Kể một việc nên làm sớm hơn hoặc đo từ đầu.

Không nhớ một con số thì nói thật: “I don't remember the exact figure; it was roughly…, and we measured it with…”. Đừng bịa: follow-up kế tiếp sẽ hỏi bạn đo bằng gì.

## Tự kiểm tra {#self-check}

```quiz
q: Interviewer hỏi “Tell me about a system you owned end to end”. Câu mở đầu nào tốt nhất?
- “Let me first give you some background on the company and its products.”
- “This is about the webhook service I owned, and how I stopped slow merchants from delaying everyone.” *
- “We had a big project with many teams and a lot of technologies.”
- “I'm a very responsible person, so I always take ownership.”
why: Headline nói ngay hệ thống, vai trò và kết quả, nên interviewer biết sẽ nghe gì và chấm gì. Bối cảnh công ty và tự khen đều không phải bằng chứng về hành vi.
q: Chi tiết nào làm một ownership story **yếu đi** ở mức Senior?
- Bạn viết runbook và đưa service vào on-call rotation của team
- Bạn là người duy nhất biết chạy lại job, nên luôn bị gọi lúc nửa đêm *
- Bạn thêm metric để tìm rủi ro lớn nhất trước khi sửa
- Bạn nói rõ cái giá của phương án đã chọn
why: Bus factor bằng 1 là một rủi ro vận hành, không phải thành tích. Ownership ở mức Senior là làm cho hệ thống chạy được khi không có mình.
q: “We moved to per-merchant queues and it fixed everything.” Sửa câu này theo hướng nào?
- Thêm tên công nghệ: RabbitMQ, PostgreSQL, Kubernetes
- Tách phần của bạn, nêu phương án đã loại và cái giá chấp nhận *
- Kể thêm bối cảnh công ty
- Đổi “we” thành “I”, giữ nguyên phần còn lại
why: Interviewer chấm quyết định của bạn: bạn làm gì, vì sao chọn cách đó, mất gì. Chỉ đổi “we” thành “I” mà không có lý do và phương án khác thì vẫn không thấy judgement.
q: Một merchant có endpoint chết làm chậm webhook của mọi merchant khác vì tất cả dùng chung worker pool. Vì sao “thêm worker” không phải cách sửa tận gốc?
- Vì thêm worker luôn làm hệ thống chậm hơn
- Vì nó chỉ nâng ngưỡng: một sự cố lớn hơn của merchant lại chiếm hết pool *
- Vì worker pool không thể lớn hơn số CPU
- Thêm worker là cách sửa tận gốc
why: Nguyên nhân là thiếu cô lập: một tenant hỏng giữ tài nguyên chung. Giới hạn concurrency cho từng merchant và đưa retry sang queue riêng chặn được cả sự cố lớn hơn; thêm worker chỉ đẩy ngưỡng lên.
q: Story của bạn kết thúc ở “We deployed it on Friday.” Thiếu gì?
- Không thiếu gì: deploy là kết quả
- Số before → after sau một khoảng thời gian, và thứ còn lại cho team *
- Tên những người đã review code
- Danh sách mọi ticket đã làm
why: Ownership kéo dài sau release: hệ thống chạy thế nào vài tháng sau, ai được lợi, cái gì người khác dùng lại. Đó là bằng chứng quyết định của bạn đứng được.
q: Bạn thấy một job không ai sở hữu, thuộc phạm vi team khác, hay hỏng. Cách nào thể hiện ownership mà không thành red flag?
- Sửa thẳng code của team kia vì việc gấp
- Báo manager và team liên quan, thống nhất ai sở hữu, rồi nhận việc *
- Mở ticket cho team kia và chờ họ xử lý
- Sửa ban đêm cho nhanh, không cần báo ai
why: Ownership không có nghĩa là tự ý. Thống nhất trước cho thấy bạn vừa chủ động vừa biết làm việc với người; chỉ mở ticket rồi chờ là thụ động.
```

# Thực hành {#practice}

## Viết câu chuyện của bạn {#your-story}

Story thật của bạn chỉ viết trong notebook của app (các mục ghi chú của pattern này), không viết vào `data/`.

### Chọn chuyện

Một story ứng viên tốt khi nó thỏa phần lớn các điều sau:

- Bạn là người chịu trách nhiệm chính cho một hệ thống hay một phần tách bạch của nó, và có người phụ thuộc vào nó
- Có một vấn đề thật mà bạn tự thấy, không chỉ là ticket được giao
- Có ít nhất một quyết định với 2 phương án trở lên
- Có số before → after, hoặc ít nhất before/after rõ ràng
- Có phần vận hành: alert, runbook, on-call, bàn giao
- Kể được mà không cần thông tin mật

Không có hệ thống lớn cũng không sao: một thành phần nhỏ mà bạn sở hữu trọn (một consumer, một batch job, một thư viện nội bộ, CI pipeline) mạnh hơn một hệ thống lớn mà bạn chỉ làm vài ticket.

### Viết vào notebook

Thay bản mẫu trong từng mục ghi chú bằng story của bạn. Viết bằng tiếng Anh, dạng gạch đầu dòng: bạn sẽ nói, không đọc.

| Mục ghi chú | Câu hỏi để viết |
| --- | --- |
| Situation | Dòng đầu là headline. Hệ thống làm gì (kiến trúc một câu)? Ai phụ thuộc, quy mô bao nhiêu? Tình trạng lúc bạn nhận? |
| Task | Ranh giới giữa phần của bạn và của team? Mục tiêu đo được? Ràng buộc? Phần nào không ai giao? |
| Action | 3–4 quyết định, mỗi cái một dòng “I did X because Y; I considered Z but…”. Thêm một dòng “deep dive”: failure mode, delivery guarantee, con số dùng để chọn |
| Result | Before → after và trong bao lâu; ai được lợi; thứ còn lại sau bạn. Rồi Learning: một thay đổi cụ thể và nơi bạn đã áp dụng nó |
| Dùng cho câu hỏi | Các câu story này trả lời (owned end to end, most complex system, outside your responsibilities, most proud of) và góc kể khác của nó (trade-off, incident, influence) |

Viết xong, tự hỏi: nếu bị hỏi “draw it”, bạn vẽ được trong một phút không? Nếu không, thêm sơ đồ dạng chữ vào Action.

### Luyện nói

1. Nói to bằng tiếng Anh, ghi âm, bấm giờ. Mục tiêu 2–3 phút; Action chiếm hơn nửa.
2. Nghe lại: đếm số lần “we” ở chỗ đáng ra là “I”, và số quyết định có “because”.
3. Làm đủ ba bản: 30 giây, 2–3 phút, 10 phút có vẽ kiến trúc. Bản 10 phút luyện bằng cách vẽ lên giấy trong lúc nói.
4. Nhờ một người (hoặc một chatbot) hỏi các follow-up ở mục trên. Chỗ nào bí thì ghi câu trả lời vào notebook rồi luyện lại.
5. Vài ngày sau nói lại mà không nhìn ghi chú. Đừng học thuộc từng chữ: nhớ headline, 3–4 quyết định và 2–3 con số.

## Tài liệu tham khảo {#references}

- [Amazon Leadership Principles](https://www.amazon.jobs/content/en/our-workplace/leadership-principles): principle “Ownership” (nghĩ dài hạn, hành động vì cả công ty, “never say that's not my job”).
- [Tech Interview Handbook: Behavioral interview rubrics](https://www.techinterviewhandbook.org/behavioral-interview-rubrics/): các tiêu chí interviewer dùng để chấm, theo từng cấp.
- [Google SRE Book: Service Level Objectives](https://sre.google/sre-book/service-level-objectives/): SLI, SLO; cách định nghĩa “khỏe” từ phía người dùng như trong Mẫu 1.
- [Google SRE Book: Being On-Call](https://sre.google/sre-book/being-on-call/): on-call bền vững, vì sao một hệ thống phải vận hành được bởi cả rotation chứ không bởi một người.
