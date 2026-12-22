# Lý thuyết {#theory}

## Câu hỏi này kiểm tra gì {#assess}

Không có câu hỏi nào tên là “quantify your impact”, nhưng gần như mọi Result và mọi follow-up về Result đều là câu hỏi về số. Trang chuẩn bị phỏng vấn SDE II của Amazon viết thẳng: câu trả lời nên có metrics hay dữ liệu khi có thể. Một con số cho interviewer thấy bốn điều.

### Bốn điều một con số cho thấy

1. **Bạn biết điều gì quan trọng.** Chọn metric nào để kể cho thấy bạn hiểu hệ thống phục vụ ai: p99 của checkout quan trọng hơn CPU của một batch job chạy đêm.
2. **Bạn đo nghiêm túc.** Baseline, cách đo, cách loại trừ nguyên nhân khác. Đây là sự chặt chẽ của một engineer, không chỉ là thói quen ghi số.
3. **Bạn nối được kỹ thuật với business.** p99 giảm thì checkout hết timeout; checkout hết timeout thì ít đơn bị bỏ.
4. **Bạn trung thực.** Ước lượng được gọi là ước lượng. Một con số bạn không giải thích được còn tệ hơn không có số, vì follow-up sẽ đào đúng chỗ đó.

### Signal mạnh và signal yếu

| Signal yếu | Signal mạnh |
| --- | --- |
| “Performance improved a lot.” | “p99 went from about 2.4 seconds to 380 milliseconds.” |
| “Average latency dropped.” | “p50 halved and p99 dropped six times.” |
| “Throughput improved by 300%.” | “Throughput went from 200 to 800 orders a second, four times higher.” |
| “Cost went down 37.42%.” | “Cost went down by about a third, measured over two months.” |
| “It saved a lot of time.” | “It removed a manual step that took on-call about two hours a week.” |

Câu mạnh có ba điểm chung: before và after, đơn vị rõ ràng, độ chính xác vừa phải.

## Khung trả lời {#structure}

### Câu khung

Khuôn câu trong ghi chú: “I did [action], which changed [metric] from [X] to [Y], so that [who benefits].” Bản đầy đủ thêm thời gian và cách đo: “…from X to Y over N weeks, measured on…”. Các bước dưới đây giúp điền từng chỗ trống.

### Bước 1: Chọn metric, rồi đi lên một bậc

Bảng các loại impact và đơn vị đo nằm trong ghi chú của mục này. Chọn xong metric kỹ thuật, đi lên một bậc tới người dùng hay business:

```text
kỹ thuật           người dùng                       business
p99 latency    ->  checkout không còn timeout   ->  ít đơn bị bỏ giữa chừng
error rate     ->  ít đơn bị lỗi                ->  ít ticket support
on-call pages  ->  on-call được ngủ             ->  ít người bỏ team, ít incident kéo dài
CI time        ->  merge nhanh hơn              ->  release nhiều lần hơn mỗi tuần
```

Đi lên một bậc là đủ. Đừng nhảy tới doanh thu nếu bạn không có số thật cho nó.

### Bước 2: Baseline và khung thời gian

“From X to Y” cần X đo **trước** thay đổi, trong cùng điều kiện với Y: cùng giờ cao điểm, cùng loại traffic. Rồi nói khoảng thời gian: “within two weeks”, “over the following quarter”. Một kết quả chỉ giữ được một ngày không phải kết quả.

### Bước 3: Đo latency bằng percentile, không bằng trung bình

Trung bình che mất **tail latency**: latency của số ít request chậm nhất. Mười request, tính bằng ms:

```text
40  42  45  45  48  50  52  55  60  2400

trung bình   284 ms     không request nào chậm cỡ này
p50           49 ms     request điển hình
p99         2400 ms     request chậm nhất mà người dùng thật gặp phải
```

Trung bình 284 ms không mô tả request nào: chín request dưới 61 ms, một request 2.4 giây. **p99** là giá trị mà 99% request nhanh hơn. Google SRE book giải thích: percentile cao cho thấy worst case hợp lý, p50 cho thấy trường hợp điển hình. Kể latency thì nói p50 và p95 hay p99, và nói đo ở đâu (server hay client) và lúc nào (cao điểm hay cả ngày).

### Bước 4: Chứng minh là do thay đổi của bạn

Interviewer biết rằng nhiều thứ thay đổi cùng lúc: traffic, release của team khác, hạ tầng. Cách chứng minh, từ mạnh tới yếu:

- Feature flag hay canary: một phần traffic chạy code mới, so hai nhóm trong cùng khoảng thời gian.
- Before → after với log deploy cho thấy không có thay đổi lớn nào khác trong khoảng đó.
- Before → after tính trên mỗi request (latency, lỗi trên mỗi nghìn request) thay vì số tổng, để loại ảnh hưởng của traffic.

Có yếu tố gây nhiễu thì nói ra: “Traffic also dropped that week, so I compared per-request numbers.” Nói ra trước làm bạn đáng tin hơn.

### Bước 5: Không có số chính xác thì ước lượng có phương pháp

Ước lượng bằng phép nhân đơn giản và nói rõ cách tính: “The manual reconciliation took about 30 minutes a day, so roughly two and a half hours of an engineer's week.” Khuôn: “roughly X, based on Y”. Không bao giờ bịa số: câu hỏi tiếp theo gần như chắc chắn là “How did you measure that?”.

### Bước 6: Số mật thì dùng tỷ lệ

Doanh thu, số khách hàng, chi phí cloud của công ty cũ thường là thông tin mật. Dùng tỷ lệ, phần trăm hay số lần: “cut the service's cloud cost by about 40%” thay vì số tiền. Quy mô thì nói theo bậc: “thousands of requests per second”, “tens of millions of rows”.

### Đặt số ở đâu trong story

- Situation: một số về quy mô và baseline (“about 300 requests per second at peak, p99 around 2.4 seconds”).
- Result: một hoặc hai số after, cộng người hưởng lợi.

Tổng cộng 2–3 con số cho một story. Nhiều hơn thì người nghe không nhớ con số nào quan trọng.

### Impact không phải performance

Việc về người và process cũng đo được:

| Việc | Đo bằng |
| --- | --- |
| Mentoring, onboarding | Thời gian tới PR đầu tiên, tới lần on-call đầu tiên |
| Runbook, tài liệu | Số lần phải gọi người viết, MTTR của loại incident đó |
| Cải tiến process, CI | Thời gian pipeline, số lần chạy lại, lead time tới production |
| Refactor | Thời gian thêm một tính năng loại đó, số bug của module |
| Reliability | Số lần on-call bị gọi mỗi tuần, số incident mỗi quý |

## Câu trả lời mẫu {#sample}

Hai câu trả lời dưới đây là chuyện chung chung của một backend engineer, không phải chuyện của bạn. Mọi con số là ví dụ.

### Mẫu 1: một cải thiện performance

Câu hỏi: “Tell me about a performance improvement you made.” Khoảng 2 phút 30 giây.

**Headline.** “I'll talk about the time I brought our order-history API's p99 latency from about 2.4 seconds down to under 400 milliseconds.”

**Situation.** “The order-history endpoint served the ‘My orders’ screen in our mobile app, about 300 requests a second at peak. Its p99 had crept up to around 2.4 seconds, and at peak roughly one request in two hundred passed the app's 3-second timeout and showed an error. ‘Orders not loading’ had become the top support category that month.”

**Task.** “My team owned the service, and I took the investigation with a target we agreed with product up front: p99 under 500 milliseconds at peak.”

**Action.** “I started from the traces rather than guessing. The slow requests came from customers with long histories, and each one ran over a hundred SQL queries: Hibernate loaded every order's items lazily, one query per order, the classic N+1 problem. The main query also sorted by date without a matching index, so Postgres sorted those rows in memory.”

“I changed the repository to load the items for a whole page of orders in one batched query instead of one per order, and added a composite index on customer ID and creation date, so the database could read a page already in order. I checked both with EXPLAIN ANALYZE on a copy of production data before shipping.”

“To be sure the gain came from my change, I released it behind a flag to ten percent of traffic for two days and compared the two groups on the same dashboard.”

**Result.** “In the flagged group, p99 dropped from about 2.4 seconds to 380 milliseconds, and p50 from 120 to 60. After the full rollout, timeouts at peak went from one request in two hundred to almost none, and ‘orders not loading’ dropped out of the top ten support categories the next month. Database CPU for the service also fell by about a quarter.”

**Learning.** “I learned to agree on the target and the measurement before touching the code. ‘p99 under 500 at peak’ made it obvious when we were done, and the flag gave us a clean comparison instead of a before-and-after argument.”

#### Vì sao câu trả lời này tốt

- **Mỗi con số có một vai trò**: quy mô (300 request mỗi giây), baseline (2.4 giây, một trên hai trăm request timeout), mục tiêu (dưới 500 ms), kết quả (380 ms).
- **Mục tiêu được thống nhất trước**, nên “done” có định nghĩa rõ, không phải cảm giác.
- **Cách đo nằm trong câu chuyện**: trace, EXPLAIN ANALYZE, dashboard. Follow-up “How did you measure that?” đã được trả lời một nửa.
- **Có bằng chứng nguyên nhân**: flag 10% traffic so sánh hai nhóm cùng lúc.
- **Kết quả đi lên một bậc**: từ latency tới timeout của người dùng tới ticket support, thêm một kết quả phụ về chi phí (CPU).
- **Số được làm tròn** (“about”, “roughly”): nghe như người đã đo thật, không như đọc từ slide.

### Mẫu 2: impact cho tốc độ của team

Câu hỏi: “Tell me about something you did to make your team more productive.” Khoảng 1 phút 45 giây.

**Headline.** “I cut our CI pipeline from about 25 minutes to 9, and I had to prove it was worth doing first.”

**Situation.** “Our main service had a 25-minute pipeline, and about one run in five failed on flaky tests, so people re-ran it and waited again. On a team of eight, that waiting added up.”

**Task.** “It wasn't on the roadmap, so I needed a case for a sprint. I pulled three months of CI history: around forty runs a day, eight of them re-runs. Eight re-runs of 25 minutes is more than three hours of waiting every working day, and that number got me the sprint.”

**Action.** “I moved the eight flakiest tests into a separate non-blocking job and fixed them one by one with their authors. Most of them shared database state between tests, so I gave each test class its own clean database with Testcontainers. Then I split the suite into four parallel jobs and cached dependencies between runs.”

**Result.** “Measured over the following month, the pipeline went from 25 to 9 minutes and re-runs from one in five to about one in fifty. That gave the team back roughly three hours of waiting a day, and it was one of the things that let us move from two releases a week to daily.”

**Learning.** “Engineering work needs a business case too. Three months of CI data turned a ‘nice to have’ into a one-sprint ask that was easy to approve.”

#### Vì sao câu trả lời này tốt

- **Số được dùng hai lần**: một lần để xin nguồn lực (Task), một lần để chứng minh kết quả (Result). Đó là cách Senior dùng dữ liệu.
- **Ước lượng có phép tính rõ ràng**: tám lần chạy lại nhân 25 phút. Interviewer tự kiểm tra được.
- **Không nhận quá phần**: “one of the things that let us move to daily” thay vì nói release hằng ngày là nhờ một mình bạn.

## Lỗi thường gặp {#pitfalls}

- **Tính từ thay cho số.** Triệu chứng: “much faster”, “more reliable”. Vì sao hại: không biết là 2% hay 20 lần. Sửa: before → after với đơn vị.
- **Số không có baseline.** Triệu chứng: “p99 is now 200 ms.” Vì sao hại: không biết đó là cải thiện hay vẫn vậy. Sửa: luôn “from X to Y”.
- **Phần trăm gây hiểu lầm.** Triệu chứng: “improved by 300%”, “reduced by 200%”. Vì sao hại: người nghe không biết là gấp 3 hay gấp 4 lần; giảm hơn 100% là vô nghĩa. Sửa: nói X và Y, hoặc “four times higher”.
- **Nhầm phần trăm với percentage point.** Triệu chứng: error rate từ 3% xuống 1%, nói “reduced by 2%”. Vì sao hại: thực tế là giảm 2 percentage points, tức khoảng 67%; interviewer chú ý số sẽ thấy ngay. Sửa: “from 3% to 1%”.
- **Dùng latency trung bình.** Triệu chứng: “average response time dropped”. Vì sao hại: trung bình che tail latency, và interviewer backend sẽ hỏi “what about p99?”. Sửa: p50 và p95 hay p99.
- **Độ chính xác giả.** Triệu chứng: “reduced by 37.42%”. Vì sao hại: nghe như bịa hay chép từ slide. Sửa: làm tròn, “about a third”.
- **Quá nhiều số.** Triệu chứng: sáu con số trong một Result. Vì sao hại: người nghe không nhớ con số nào. Sửa: 2–3 số cho cả story.
- **Nhận số của cả team.** Triệu chứng: “I increased revenue by 10%” cho một tính năng cả team làm. Vì sao hại: follow-up sẽ hỏi phần của bạn đóng góp bao nhiêu. Sửa: nói số chung và phần của bạn trong đó.
- **Vanity metric.** Triệu chứng: số dòng code, số ticket đã đóng, “100% test coverage”. Vì sao hại: không ai được lợi từ những con số đó. Sửa: đổi sang metric người dùng hay team cảm nhận được.
- **Lộ số mật.** Triệu chứng: doanh thu, số khách hàng của công ty cũ. Vì sao hại: interviewer tự hỏi bạn sẽ giữ bí mật của họ thế nào. Sửa: tỷ lệ, số lần, bậc độ lớn.

## Câu hỏi nối tiếp {#follow-ups}

Follow-up về số kiểm tra con số là thật và bạn hiểu nó. Mỗi câu nên trả lời được trong khoảng 20 giây.

- **“How did you measure that?”** Nói công cụ, định nghĩa metric, khoảng thời gian: “From our Prometheus histograms, server-side p99 at peak hour, averaged over the two weeks before and after.”
- **“What was the baseline?”** Giá trị trước, đo trong điều kiện nào, bao lâu. Nếu baseline là ước lượng, nói ước lượng từ đâu.
- **“How do you know it was your change and not something else?”** Flag hay canary, hay log deploy cho thấy không có gì khác thay đổi. Có yếu tố nhiễu thì nói nó và cách bạn loại nó ra.
- **“Was the improvement worth the cost?”** Đặt công sức (người, tuần) cạnh lợi ích (thời gian tiết kiệm, rủi ro giảm). Nếu bây giờ thấy chưa đáng, nói thật: đó là một learning.
- **“What happened to that metric later?”** Có giữ không? Bạn có thêm alert hay test để giữ nó không? Metric bị tụt lại là một câu chuyện tốt nếu bạn nói được vì sao.
- **“Why p99 and not the average?”** Trung bình che tail latency; người dùng gọi nhiều request sẽ gặp tail thường xuyên; timeout và SLO được đặt theo percentile.
- **“That number seems high. Can you walk me through it?”** Đọc lại phép tính từng bước: số lần, nhân thời gian, nhân số người. Đây là lý do mọi ước lượng phải có cách tính.

## Tự kiểm tra {#self-check}

```quiz
q: Error rate giảm từ 3% xuống 1%. Câu nào nói đúng?
- “Error rate dropped by 2%.”
- “Error rate dropped by 2 percentage points, about two thirds.” *
- “Error rate dropped by 300%.”
- “Error rate dropped by 1%.”
why: 3% − 1% là 2 percentage points; tính theo tỷ lệ thì giảm (3 − 1) / 3 ≈ 67%. Nói “from 3% to 1%” là cách an toàn nhất.
q: Vì sao kể latency bằng p99 thay vì trung bình?
- Vì p99 luôn nhỏ hơn trung bình nên nghe đẹp hơn
- Vì trung bình bị vài request rất chậm kéo lệch và không mô tả được request nào, còn percentile cho thấy cả trường hợp điển hình lẫn tail latency *
- Vì trung bình khó tính hơn
- Vì p99 là chuẩn của mọi công ty
why: Trong ví dụ mười request, trung bình 284 ms trong khi chín request dưới 61 ms và một request 2.4 giây. p50 cho trường hợp điển hình, p99 cho tail latency mà người dùng thật gặp.
q: Bạn không có số chính xác cho thời gian team tiết kiệm được. Nên làm gì?
- Đưa ra một con số tròn nghe hợp lý
- Không nói gì về kết quả
- Ước lượng và nói cách tính: “roughly X, based on Y” *
- Nói “a lot of time”
why: Ước lượng có phép tính rõ ràng là trung thực và kiểm tra được. Số bịa sẽ lộ ở câu “How did you measure that?”.
q: Bằng chứng nào mạnh nhất cho thấy p99 giảm là nhờ thay đổi của bạn?
- p99 tháng này thấp hơn tháng trước
- Team đồng ý rằng hệ thống nhanh hơn
- Bật thay đổi bằng feature flag cho 10% traffic và so hai nhóm trong cùng khoảng thời gian *
- p99 giảm ngay sau ngày bạn deploy
why: So hai nhóm cùng lúc loại được các yếu tố khác thay đổi theo thời gian: traffic, release của team khác, hạ tầng.
q: Câu Result nào theo đúng khuôn “action, metric from X to Y, who benefits”?
- “I optimized the database and it became much faster.”
- “I added a composite index, which cut the search endpoint's p99 from 1.8 seconds to 300 ms, so the timeout alerts at peak stopped.” *
- “The search endpoint is now 300 ms.”
- “I improved performance by 500%.”
why: Câu đúng có hành động của bạn, metric có before và after, và người hưởng lợi (hết alert lúc cao điểm). Ba câu kia thiếu ít nhất một phần.
```

# Thực hành {#practice}

## Viết câu chuyện của bạn {#your-story}

Bài tập: làm một bảng số liệu cho các story của bạn, rồi viết lại câu Result của từng story. Số thật chỉ viết trong notebook của app, không viết vào `data/`. Số tuyệt đối là thông tin mật của công ty thì ghi tỷ lệ ngay từ notebook.

### Viết vào notebook

| Mục ghi chú | Viết gì |
| --- | --- |
| Situation | Danh sách story (tên ngắn) và loại impact của mỗi story: performance, reliability, correctness, cost, team speed, business. |
| Task | Bảng số liệu: story, metric, before, after, khoảng thời gian, nguồn, đo thật hay ước lượng. |
| Action | Với mỗi số: bạn đo hay ước lượng thế nào, trong 1–2 câu. Đây là câu trả lời cho “How did you measure that?”. |
| Result | Câu Result cuối cùng của mỗi story, theo khuôn “I did…, which changed… from… to…, so that…”. |
| Dùng cho câu hỏi | Follow-up về số mà bạn sợ nhất cho từng story, và câu trả lời 20 giây. |

### Câu hỏi để tìm số

- Trước khi bạn làm, ai phàn nàn, và bao nhiêu lần mỗi tuần?
- Có alert hay on-call page nào ngừng kêu sau thay đổi?
- Bạn bỏ được bước làm tay nào? Mỗi lần mất bao lâu, bao nhiêu lần mỗi tuần, bao nhiêu người làm?
- Có gì bị tắt hay xoá được: script, job, server, license?
- Có số nào trong postmortem, design doc, ticket, review cuối năm?
- Thay đổi chạm tới bao nhiêu request, người dùng, team?

Không tìm được số nào cho một story thì ghi before và after bằng lời rõ ràng, và đánh dấu story đó là yếu ở Result trong story bank.

### Luyện nói

1. Đọc to câu Result của từng story trong một hơi. Không nói được trong một hơi thì cắt.
2. Luyện đọc số bằng tiếng Anh cho trôi: “p ninety-nine”, “two point four seconds”, “three hundred eighty milliseconds”, “one in two hundred”, “two percentage points”.
3. Nhờ một người (hoặc một chatbot) hỏi ba follow-up ở trên cho mỗi story. Ghi âm, bấm giờ: mỗi câu dưới 20 giây.
4. Nghe lại và gạch mọi con số bạn ngập ngừng khi giải thích: hoặc tìm lại nguồn, hoặc đổi thành ước lượng có cách tính.

## Tài liệu tham khảo {#references}

- [Tech Interview Handbook: Resume guide](https://www.techinterviewhandbook.org/resume/): phần viết thành tích có số liệu; cùng cách nghĩ dùng cho Result của story.
- [Amazon: SDE II interview prep](https://www.amazon.jobs/content/en/how-we-hire/sde-ii-interview-prep): phần “How to prepare”: câu trả lời nên có metrics hay dữ liệu khi có thể.
- [Google SRE book, chương 4: Service Level Objectives](https://sre.google/sre-book/service-level-objectives/): vì sao dùng percentile (p50, p99) thay cho trung bình khi đo latency.
- [Google SRE book, chương 6: Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/): bốn golden signal (latency, traffic, errors, saturation), gợi ý metric nên kể cho một service backend.
