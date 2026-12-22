# Lý thuyết {#theory}

## Câu hỏi này kiểm tra gì {#assess}

Story incident trả lời “Tell me about a time production went down”, “Describe the most difficult incident you've handled”, “Tell me about a time you worked under pressure”, và cả câu kỹ thuật “How do you debug an issue in a distributed system?”. Với backend Senior, gần như vòng nào cũng có một câu thuộc nhóm này: ai từng sở hữu hệ thống production thì từng có sự cố, và cách bạn xử lý sự cố cho thấy rất nhiều điều mà một bài code không cho thấy.

Interviewer không chấm sự cố to hay nhỏ. Họ chấm **cách bạn suy nghĩ khi hệ thống đang hỏng và có người đang chờ**: bạn ưu tiên gì trước, khoanh vùng thế nào, quyết định với thông tin chưa đủ ra sao, nói chuyện với ai, và sau đó bạn làm gì để nó không lặp lại.

### Các signal interviewer ghi lại

| Signal | Họ nghe gì trong story |
| --- | --- |
| Ưu tiên đúng | **Mitigate trước**, root cause sau; bạn biết “dừng thiệt hại” khác “sửa lỗi” |
| Phương pháp debug | Đi từ triệu chứng tới nguyên nhân bằng metrics, traces, logs; có giả thuyết và cách kiểm chứng, không đoán mò |
| Judgement dưới áp lực | Chọn mitigation có lý do (rollback, feature flag, circuit breaker, scale), biết rủi ro của từng cách |
| Phối hợp | Ai làm gì, ai quyết định, ai báo cho stakeholder; bạn gọi đúng người vào |
| Prevent | Postmortem blameless, action item cụ thể có owner, thay đổi ở mức hệ thống |
| Theo tới cùng | Action item đã được làm, và đã chặn được sự cố tương tự |

### Signal mạnh và signal yếu

| Khía cạnh | Mạnh | Yếu |
| --- | --- | --- |
| Phát hiện | “The error-rate alert fired three minutes after it started.” | “One day the system had a problem.” |
| Khoanh vùng | “Busy threads were at the max; a trace showed the time was in one outbound call.” | “I checked everything.” |
| Mitigation | “Rollback wouldn't help, nothing was deployed that day, so I…” | “I restarted the server and it was fine.” |
| Root cause | Giả thuyết → kiểm chứng → nguyên nhân thật | “It was a bug.” |
| Prevent | “Timeouts, a bulkhead and a circuit breaker; they absorbed two later outages.” | “We'll be more careful.” |
| Người khác | “Their change was valid; our contract was implicit.” | “The other team broke it.” |

Một chi tiết hay bị bỏ qua: **vai trò của bạn**. Bạn là người trực, là owner của service, hay được gọi vào giúp? Nói đúng ngay từ đầu. Một phần việc nhỏ nhưng có quyết định rõ vẫn là story tốt; phóng đại vai trò thì follow-up sẽ lộ ra.

## Khung trả lời {#structure}

Vẫn là STAR+L, 2–3 phút, nhưng Action đi theo bốn bước của một sự cố: **Detect → Mitigate → Root cause → Prevent**. Kể theo dòng thời gian, dùng mốc tương đối (“within three minutes”, “about twelve minutes in”) để người nghe theo được nhịp.

| Phần | Thời lượng | Nói gì |
| --- | --- | --- |
| Headline | 1 câu | Sự cố gì, bạn làm gì: “a slow provider took down checkout, and what I changed so it couldn't happen again” |
| Situation | khoảng 20 giây | Kiến trúc một câu, triệu chứng, impact (bao nhiêu user hay request, mất gì), vai trò của bạn |
| Task | khoảng 10 giây | Mitigate trước; ràng buộc: không mất dữ liệu, không lan sang hệ thống khác |
| Action: Detect | khoảng 20 giây | Tín hiệu nào; khoanh vùng bằng gì |
| Action: Mitigate | khoảng 30 giây | Các lựa chọn, chọn cái nào, vì sao |
| Action: Root cause | khoảng 30 giây | Giả thuyết, cách kiểm chứng, nguyên nhân thật |
| Action: Prevent | khoảng 20 giây | Thay đổi hệ thống, postmortem, ai nhận action item |
| Result | khoảng 20 giây | Time to detect, time to mitigate, impact thật, bằng chứng sau đó |
| Learning | 10–15 giây | Một thay đổi trong cách bạn thiết kế hay vận hành |

### Detect: từ triệu chứng tới chỗ hỏng

Kể **thứ tự bạn nhìn**, vì đó chính là phương pháp debug mà interviewer muốn nghe. Một thứ tự hợp lý: triệu chứng người dùng thấy (error rate, latency) → thay đổi gần nhất (deploy, config, traffic, dependency) → bão hoà tài nguyên (thread pool, connection pool, CPU, queue lag) → một trace của request chậm → log của đúng chỗ đó. Bốn “golden signals” trong Google SRE Book (latency, traffic, errors, saturation) là một khung tốt để nói phần này.

### Mitigate: chọn cách dừng thiệt hại

Phần này là chỗ thấy judgement rõ nhất. Nêu ít nhất một lựa chọn bạn đã loại, và vì sao.

| Lựa chọn | Hợp khi | Rủi ro |
| --- | --- | --- |
| Rollback | Sự cố bắt đầu ngay sau một deploy | Migration không đảo được; rollback cũng là một lần deploy |
| Tắt feature flag | Thay đổi nằm sau flag | Nhánh code cũ có thể đã lâu không chạy |
| Scale out | Thiếu capacity thật | Vô ích nếu nghẽn ở DB hay dependency; còn đẩy thêm tải vào đó |
| Circuit breaker, fallback | Một dependency chậm hay chết | Fallback phải được thiết kế từ trước, và có cái giá business |
| Load shedding, rate limit | Quá tải, retry storm | Chủ động từ chối một phần request |
| Failover | Một zone hay primary hỏng | Mất dữ liệu chưa replicate, nguy cơ split brain |

### Root cause và Prevent

Root cause thường không phải giả thuyết đầu tiên, và thường có nhiều tầng: một nguyên nhân kích hoạt (provider chậm) cộng một điểm yếu của hệ thống (không có timeout) làm nó lan rộng. Kể cả hai tầng. Phần Prevent sửa **điểm yếu của hệ thống**, không chỉ nguyên nhân kích hoạt: nguyên nhân kích hoạt sẽ đến lại dưới dạng khác.

Action item tốt thì cụ thể, kiểm chứng được và có owner: “a per-partition alert on the age of the oldest unprocessed message”, không phải “improve monitoring”.

### Các con số cần có

- **Time to detect** (TTD): từ lúc sự cố bắt đầu tới lúc có người biết.
- **Time to mitigate** (TTM): từ lúc biết tới lúc người dùng hết bị ảnh hưởng.
- **Impact**: phần trăm request lỗi, số đơn hàng, số user, khoảng thời gian; tiền nếu nói được.
- **Bằng chứng sau đó**: thay đổi của bạn đã chặn được sự cố tương tự nào.

### Câu nối dùng được

- “I declared an incident and took the incident-commander role.”
- “My first goal was to stop the damage; the root cause could wait.”
- “Rolling back wouldn't help, because…”
- “My first hypothesis was X; the traces ruled it out, because…”
- “In the postmortem we agreed four action items; I owned three.”
- “Since then, the same failure has happened twice with no user impact.”

## Câu trả lời mẫu {#sample}

Hai mẫu dưới đây là chuyện bịa của một backend engineer chung chung; số liệu cũng bịa để minh hoạ. Mẫu 1 là sự cố về availability, mẫu 2 là sự cố về dữ liệu bị kẹt: hai dạng hay gặp nhất ở backend. Mỗi mẫu khoảng 3 phút khi nói.

### Mẫu 1: một dependency chậm kéo sập checkout

Câu hỏi: “Tell me about the most difficult production incident you've handled.”

**Headline.** “This is about the evening a slow fraud-check provider took down our checkout API during a sale, and what I changed so it couldn't happen again.”

**Situation.** “Our checkout API is a Spring Boot service; before confirming an order, it calls an external fraud-scoring provider over HTTP. During a sales campaign, at about eight in the evening, our error-rate alert fired: around 30% of checkout requests were timing out. I was the on-call engineer for checkout.”

**Task.** “Every minute meant lost orders at our busiest hour, so my first job was to stop the damage, without letting through orders we hadn't checked for fraud. The root cause could wait.”

**Action.** “I declared an incident, took the incident-commander role, and asked a teammate to post updates to support every fifteen minutes so I could focus.”

“CPU and database looked normal, but the Tomcat busy-thread count was pinned at its maximum of two hundred. One trace of a slow request showed almost all its time in the fraud-provider call. Their status page was green, but our own client metrics showed their p99 had gone from about three hundred milliseconds to over twenty seconds.”

“I had three options. Rolling back wouldn't help: nothing had been deployed that day. Scaling out would only give the provider more requests to hang on. So I used the feature flag we had on the fraud check: orders below a low amount skipped the synchronous call and went to a queue for asynchronous review, while larger orders kept the call with its timeout cut to two seconds through config. Accepting unchecked orders was a business risk, so I agreed the threshold with the payments product owner on the call first. The error rate fell below 1% within about five minutes.”

“The next morning I found the root cause on our side: the HTTP client had no read timeout at all, and it retried three times immediately. Each slow call held a thread for over a minute and tripled the load on a provider that was already struggling.”

“I wrote the postmortem, and we agreed four action items; I owned three: explicit connect and read timeouts on every outbound client, a separate thread pool for this provider as a bulkhead, and a Resilience4j circuit breaker that falls back to the async-review path, with retries using exponential backoff and jitter. The fourth, an alert on outbound-dependency latency for every service, went to the platform team.”

**Result.** “We detected it in about three minutes and mitigated it in about twelve. Roughly 4% of that evening's orders failed. In the following quarter the same provider slowed down twice more; both times the circuit breaker opened by itself, and customers didn't notice.”

**Learning.** “A call without a timeout means sharing your fate with someone else's system. Since then, the first thing I review in any outbound call is its timeout, retries and fallback, and I added those three questions to our code review checklist.”

#### Vì sao câu trả lời này tốt

- **Vai trò rõ ngay** (người trực, rồi incident commander), và bạn **giao việc thông báo** cho người khác để tập trung: dấu hiệu phối hợp, không phải hero.
- **Task nói đúng thứ tự** mitigate trước, root cause sau, kèm một ràng buộc thật (không để lọt đơn chưa kiểm tra fraud).
- **Detect có phương pháp**: loại CPU và DB, thấy thread pool bão hoà, một trace chỉ đúng chỗ, số đo từ phía client thay vì tin status page.
- **Mitigate có hai phương án bị loại kèm lý do** (rollback vô ích vì không có deploy; scale out đẩy thêm tải vào dependency) và một quyết định business được **thống nhất với product owner**.
- **Root cause hai tầng**: provider chậm là nguyên nhân kích hoạt; thiếu timeout và retry dồn dập là điểm yếu của hệ thống.
- **Prevent sửa điểm yếu của hệ thống** (timeout, bulkhead, circuit breaker, backoff có jitter), có phân công rõ ai nhận việc nào.
- **Result có TTD, TTM, impact và bằng chứng** (hai lần provider chậm sau đó không ai nhận ra).

### Mẫu 2: một message lạ làm kẹt cả partition

Câu hỏi: “Tell me about a time production went down. What did you do?”

**Headline.** “This is about an incident where one unexpected message stopped payment confirmations for part of our orders, and why our 'never lose a message' rule caused it.”

**Situation.** “Our order service consumed payment-status events from a Kafka topic with twelve partitions, produced by the payments team. One afternoon, customer support reported a jump in tickets: customers had paid, but their orders still showed 'payment pending'. No alert had fired. I owned the consumer, so I picked it up.”

**Task.** “I had to get the stuck orders moving without losing a single payment update, because a lost 'paid' event means an order that never ships. And customers who saw 'pending' were paying again, so every minute created refunds to clean up.”

**Action.** “Consumer-lag metrics showed eleven partitions near zero and one partition whose lag had been growing for about twenty-five minutes. Its logs repeated one exception: the payments team had added a new status value, and our mapping to our own enum threw on it. Our error handler was configured to retry forever, a deliberate choice to never drop a payment event, so one record blocked everything behind it in that partition.”

“Asking payments to roll back wouldn't remove the records already in the topic. A code fix needed a build and a review, about forty minutes. Skipping the records by moving the offset was fast, but would lose those updates unless I kept them. So I chose the last option, done carefully: I copied the three bad records to a file, scaled the consumer to zero, moved that partition's offset past them, and scaled it back up. The backlog drained in about eight minutes. Then I shipped a fix that maps unknown statuses to UNKNOWN and routes them to manual review, and replayed the three saved records through it.”

“I wrote the postmortem together with an engineer from payments, blameless on both sides: their change was valid, but the contract between us existed only in our heads.”

**Result.** “Detection took twenty-five minutes, because support noticed before we did; the partition was blocked for about fifty minutes in total. Around eighteen hundred orders were delayed and about forty customers paid twice; we refunded them the same day. The action items were bounded retries with a dead-letter topic and an alert on it, a per-partition alert on the age of the oldest unprocessed message, and a schema-compatibility check in the payments team's pipeline. The next quarter, the dead-letter topic caught two more unknown values, with no orders blocked.”

**Learning.** “I learned that 'never lose a message' had quietly become 'stop processing every message'. Any retry policy I design now has a ceiling and a place for what fails, and I alert on what customers feel, here how stale the data is, not only on errors.”

#### Vì sao câu trả lời này tốt

- **Thừa nhận điểm yếu ngay trong Situation**: không alert nào kêu, support phát hiện trước. Sự thật này làm story đáng tin và dẫn tới learning.
- **Khoanh vùng nhanh bằng đúng metric** (lag theo partition: 11 partition ổn, 1 partition kẹt), rồi log của đúng partition đó.
- **Hiểu cơ chế**: một record lỗi với retry vô hạn chặn mọi record phía sau trong cùng partition, vì Kafka giữ thứ tự theo partition.
- **Ba lựa chọn, mỗi cái có cái giá**, và lựa chọn nhanh được làm **an toàn** (lưu record trước khi bỏ qua, phát lại sau khi sửa): không đánh đổi tốc độ lấy dữ liệu.
- **Blameless với team khác**: không đổ lỗi cho payments, gọi đúng tên vấn đề là contract ngầm.
- **Result trung thực**: TTD kém được nói thẳng, có số đơn bị chậm và số khách bị trừ tiền hai lần, có action item và bằng chứng chúng hoạt động.
- **Learning là một nguyên tắc thiết kế** (retry phải có trần và có chỗ chứa lỗi; alert theo triệu chứng người dùng), không phải “be more careful”.

## Lỗi thường gặp {#pitfalls}

- **Nhảy thẳng vào root cause.** Triệu chứng: kể 20 phút debug trong khi người dùng vẫn đang lỗi. Vì sao hại: cho thấy ưu tiên sai dưới áp lực, đúng thứ câu hỏi này kiểm tra. Sửa: nói rõ bạn dừng thiệt hại trước, và điều tra khi hệ thống đã ổn.
- **“I restarted it and it was fine.”** Vì sao hại: không có giả thuyết, không có root cause, không có prevent; sự cố sẽ quay lại. Sửa: nếu restart là mitigation thật, nói vì sao chọn nó, rồi kể phần tìm nguyên nhân và thay đổi sau đó.
- **Kể như hero chữa cháy một mình.** Triệu chứng: không có ai khác trong story. Vì sao hại: sự cố lớn là việc nhóm; ở mức Senior, điều phối quan trọng ngang debug. Sửa: nói vai trò (incident commander, người debug, người liên lạc), ai làm gì, bạn đã gọi ai vào.
- **Đổ lỗi.** Triệu chứng: “The other team pushed a bad change”, “the provider was terrible”. Vì sao hại: trái tinh thần blameless, và là red flag về collaboration. Sửa: nói về lỗ hổng của hệ thống cho phép lỗi lan rộng, và phần của bạn trong đó.
- **Không có số.** Triệu chứng: “it was down for a while, some users were affected”. Vì sao hại: không biết sự cố lớn hay nhỏ, cũng không biết bạn xử lý nhanh hay chậm. Sửa: TTD, TTM, phần trăm request lỗi hay số đơn hàng, khoảng thời gian.
- **Action item chung chung.** Triệu chứng: “add more monitoring”, “be more careful when deploying”. Vì sao hại: không ai thực hiện hay kiểm chứng được; nghe như postmortem chỉ làm cho có. Sửa: thay đổi cụ thể, có owner, và kết quả của nó sau đó.
- **Chọn sự cố mà bạn chỉ đứng xem.** Vì sao hại: không có quyết định nào của bạn để chấm. Sửa: chọn sự cố nhỏ hơn nhưng bạn có quyết định thật, hoặc kể đúng phần bạn đã làm trong sự cố lớn.
- **Lạc vào chi tiết kỹ thuật.** Triệu chứng: hai phút về cấu hình thread pool. Vì sao hại: người nghe mất mạch, phần prevent và learning bị cắt. Sửa: mỗi bước một hai câu, giữ chi tiết cho follow-up.
- **Lộ thông tin nhạy cảm.** Triệu chứng: tên khách hàng, lỗ hổng bảo mật chưa vá, số tiền thật. Sửa: mô tả theo chức năng và tỷ lệ.

## Câu hỏi nối tiếp {#follow-ups}

Story incident bị hỏi sâu theo dòng thời gian. Chuẩn bị một timeline chi tiết của **mười phút đầu tiên**: lúc đó bạn nhìn gì, nghĩ gì, quyết định gì. Đây là đoạn interviewer hay xin kể chậm lại.

### Đào kỹ thuật

- **“How did you know where to look first?”** Kiểm tra phương pháp. Trả lời bằng thứ tự: triệu chứng → thay đổi gần nhất → bão hoà tài nguyên → trace → log. Nói cả cái bạn đã loại trừ và vì sao.
- **“Why mitigate that way instead of rolling back?”** Kiểm tra judgement. Dùng bảng lựa chọn ở phần Khung trả lời: vì sao cách bạn chọn hợp với nguyên nhân này, và cách kia sai ở đâu.
- **“How did you choose the timeout value?”** Kiểm tra bạn không chọn số bừa. Timeout dựa trên latency thật của dependency (ví dụ trên p99.9 của call thành công) và nằm trong ngân sách thời gian của caller; tổng các lần retry cũng phải nằm trong ngân sách đó.
- **“Why did the retries make it worse?”** Kiểm tra hiểu về retry storm. Retry nhân tải lên đúng chỗ đang quá tải; cần backoff có jitter, giới hạn số lần (hay retry budget), và circuit breaker để ngừng hẳn khi dependency chết.
- **“What if the fallback had failed too?”** Kiểm tra bạn nghĩ tới tầng tiếp theo. Chuẩn bị: fallback cuối cùng là gì (từ chối có kiểm soát, xếp hàng xử lý sau), và ai quyết định chấp nhận nó.
- **“How did you confirm the fix worked?”** Metric quay về baseline, dựng lại lỗi ở staging, test tải, hay chờ sự cố thật tiếp theo.
- **“How would you detect it earlier next time?”** Alert theo triệu chứng người dùng cảm nhận (SLO burn rate, tuổi của message cũ nhất) thay vì chỉ theo nguyên nhân (CPU, log lỗi).

### Đào hành vi

- **“Who did what? How did you communicate with stakeholders?”** Nói vai trò của từng người, kênh thông báo, nhịp cập nhật.
- **“What was in the postmortem? Were the action items done?”** Biết từng action item, ai nhận, cái nào đã xong, cái nào bị bỏ và vì sao.
- **“How did you handle the pressure?”** Trả lời bằng hành vi, không bằng cảm xúc: chia việc, giữ một kênh duy nhất, cập nhật theo nhịp cố định.
- **“Was anyone blamed? How did you work with the other team?”** Kiểm tra blameless. Kể cách bạn viết postmortem chung với team kia.
- **“What would you do differently in the first ten minutes?”** Luôn có câu trả lời: khai báo incident sớm hơn, gọi thêm người sớm hơn, nhìn vào dependency trước.

Nếu sự cố chưa tìm ra root cause, nói thật: bạn đã loại trừ những gì, đã thêm gì để lần sau bắt được (log, metric, trace), và hệ thống đã được bảo vệ ra sao trong lúc chờ.

## Tự kiểm tra {#self-check}

```quiz
q: Alert kêu, 30% request lỗi. Một feature được deploy 10 phút trước. Interviewer muốn nghe bạn làm gì trước?
- Đọc code của feature để tìm bug, sửa tận gốc
- Tắt feature hoặc rollback để dừng thiệt hại, rồi mới tìm root cause *
- Chờ team viết feature xác nhận
- Restart mọi instance rồi theo dõi
why: Người dùng đang lỗi, và sự cố bắt đầu ngay sau một thay đổi nên đảo thay đổi đó là cách dừng thiệt hại nhanh nhất. Restart mà không có giả thuyết chỉ là thử vận may.
q: Sự cố bắt đầu khi một dependency bên ngoài chậm hẳn đi; cả ngày không có deploy nào. Mitigation nào hợp nhất?
- Rollback bản deploy gần nhất
- Scale out gấp ba số instance
- Mở circuit breaker hoặc chuyển sang fallback cho dependency đó *
- Tăng timeout để request kịp hoàn thành
why: Không có deploy thì rollback không đổi gì. Scale out chỉ tăng số request treo vào dependency, tăng timeout giữ thread lâu hơn. Cắt dependency và phục vụ fallback mới chặn được sự lan rộng.
q: Vì sao retry ngay lập tức 3 lần làm sự cố nặng hơn?
- Vì retry làm mất dữ liệu
- Vì mỗi request thành tới 4 lần gọi vào dependency đang quá tải, và giữ thread lâu hơn *
- Vì retry bỏ qua timeout
- Retry không bao giờ làm sự cố nặng hơn
why: Retry nhân tải lên đúng chỗ đang hỏng (retry storm). Cần backoff có jitter, giới hạn số lần retry, và circuit breaker để ngừng gọi khi dependency chết.
q: Action item nào tốt nhất cho postmortem?
- “Be more careful when deploying.”
- “Improve monitoring.”
- “Add a per-partition alert on the age of the oldest unprocessed message; owner and due date set.” *
- “The payments team should test their changes better.”
why: Action item tốt thì cụ thể, kiểm chứng được, có owner và hạn. Hai câu đầu không ai thực hiện được; câu cuối đổ lỗi, trái tinh thần blameless.
q: Bạn không phải người trực, chỉ được gọi vào giúp debug. Kể story này thế nào?
- Kể như mình dẫn dắt cả sự cố cho ấn tượng
- Không nên kể vì không phải vai chính
- Nói đúng vai trò, rồi tập trung vào quyết định và phần việc của bạn *
- Kể phần của cả team bằng “we” để tránh nói về vai trò
why: Follow-up sẽ lộ vai trò thật. Interviewer chấm hành động của bạn; một phần việc nhỏ nhưng có quyết định rõ vẫn là một story tốt.
q: Support phát hiện sự cố trước mọi alert. Learning nào ở mức Senior?
- “I learned to check the logs more often.”
- “We alerted on errors, but customers felt staleness; I now alert on symptoms like message age.” *
- “Support should report problems faster.”
- “Incidents are unavoidable in distributed systems.”
why: Learning tốt giải thích vì sao cơ chế cũ bỏ sót (alert theo lỗi, trong khi người dùng cảm nhận độ trễ của dữ liệu) và đổi cách làm từ đó.
```

# Thực hành {#practice}

## Viết câu chuyện của bạn {#your-story}

Story thật của bạn chỉ viết trong notebook của app (các mục ghi chú của pattern này), không viết vào `data/`.

### Chọn chuyện

- Bạn có vai trò thật: người trực, owner của service, hay người debug chính
- Có quyết định mitigation, và ít nhất một lựa chọn đã bị loại
- Bạn biết root cause, hoặc giải thích được vì sao chưa tìm ra và đã làm gì trong lúc chờ
- Có thay đổi để ngăn lặp lại, và tốt nhất là bằng chứng nó đã có tác dụng
- Có số: TTD, TTM, impact

Không có sự cố lớn cũng được: một bug dữ liệu bắt được sớm, một queue bị dồn, một lần deploy phải rollback, miễn là bạn có quyết định thật. Đừng phóng đại quy mô.

### Dựng lại dòng thời gian

Trí nhớ về sự cố thường sai thứ tự. Trước khi viết, dựng lại timeline từ những gì còn giữ được: postmortem, tin nhắn trong incident channel, lịch sử alert, ảnh chụp dashboard, ticket. Viết thành các dòng `T+0 alert fired`, `T+3 …`, `T+12 mitigated` ở đầu mục Action.

### Viết vào notebook

Viết bằng tiếng Anh, dạng gạch đầu dòng.

| Mục ghi chú | Câu hỏi để viết |
| --- | --- |
| Situation | Dòng đầu là headline. Kiến trúc một câu; triệu chứng; impact có số; vai trò của bạn |
| Task | Mục tiêu trước mắt (khôi phục trong bao lâu); ràng buộc (không mất dữ liệu, không lan rộng); ai cần được báo |
| Action | Timeline, rồi bốn dòng Detect / Mitigate / Root cause / Prevent, mỗi dòng 1–2 câu. Thêm dòng “rejected”: lựa chọn đã loại và vì sao |
| Result | TTD, TTM, impact; action item và kết quả của chúng sau đó. Rồi Learning: một nguyên tắc thiết kế hay vận hành bạn giữ từ đó |
| Dùng cho câu hỏi | Production went down, most difficult incident, under pressure, debugging distributed systems; góc khác: ownership, failure (nếu lỗi do bạn) |

Nếu sự cố do chính thay đổi của bạn gây ra, story này cũng là ứng viên cho slot “Thất bại, sai lầm và điều thay đổi sau đó”; khi đó kể nặng về phần nhận lỗi và thay đổi.

### Luyện nói

1. Nói to bằng tiếng Anh, ghi âm, bấm giờ: 2–3 phút. Kiểm tra bốn bước Detect / Mitigate / Root cause / Prevent đều có mặt.
2. Nghe lại và tìm các câu đổ lỗi (“they just…”, “obviously…”); thay bằng mô tả hệ thống.
3. Luyện riêng bản “mười phút đầu” thật chậm: mỗi phút bạn nhìn gì và quyết định gì.
4. Nhờ một người đóng vai interviewer, hỏi các follow-up ở mục trên, nhất là “why not roll back?” và “how did you choose the timeout?”.
5. Vẽ đường đi của một request qua hệ thống trong một phút: interviewer hay yêu cầu điều này khi nghe story incident.

## Tài liệu tham khảo {#references}

- [Google SRE Book: Managing Incidents](https://sre.google/sre-book/managing-incidents/): các vai trò khi xử lý sự cố (incident commander, operations, communication), một sự cố được quản lý tốt và không tốt.
- [Google SRE Book: Postmortem Culture](https://sre.google/sre-book/postmortem-culture/): postmortem blameless, khi nào cần viết, cách review.
- [Google SRE Book: Example Postmortem](https://sre.google/sre-book/example-postmortem/): một postmortem mẫu đầy đủ, có timeline và action item.
- [Google SRE Workbook: Incident Response](https://sre.google/workbook/incident-response/): các case study thật về điều phối sự cố.
- [Google SRE Book: Addressing Cascading Failures](https://sre.google/sre-book/addressing-cascading-failures/): vì sao một dependency chậm kéo sập cả hệ thống (cơ chế trong Mẫu 1), retry, deadline, load shedding.
- [AWS Builders' Library: Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/): chọn timeout, vì sao retry làm quá tải, backoff có jitter.
- [PagerDuty Incident Response](https://response.pagerduty.com/): tài liệu quy trình xử lý sự cố công khai, gồm vai trò Incident Commander và cách liên lạc trong lúc xử lý.
