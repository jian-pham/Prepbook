# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Kafka là một **log** phân tán chỉ ghi thêm (append-only). Producer ghi record vào cuối log; consumer tự giữ vị trí đọc và đọc lần lượt. Broker không xoá record khi đã có người đọc: record ở lại tới hết retention, nên nhiều nhóm consumer độc lập đọc cùng một luồng event, và một nhóm có thể đọc lại từ đầu.

Câu hỏi thật sự của bài này: khi consumer chết, rebalance, hay xử lý chậm, **record nào được xử lý, bao nhiêu lần, theo thứ tự nào**. Trả lời được câu đó là hiểu offset, consumer group và cách listener container của Spring commit.

### Thuật ngữ dùng suốt bài

| Thuật ngữ | Nghĩa |
| --- | --- |
| topic, partition | Topic là tên luồng; mỗi topic chia thành nhiều partition, mỗi partition là một log có thứ tự riêng |
| record | Một phần tử của log: key, value, headers, timestamp |
| offset | Số thứ tự của record trong **một** partition, tăng dần từ 0 |
| consumer group | Các consumer cùng `group.id`; mỗi partition được giao cho đúng một consumer của group |
| group coordinator | Broker quản lý thành viên và offset của một group |
| assignment, rebalance | Bảng partition → consumer; rebalance là lúc bảng này được tính lại |
| position | Offset của record tiếp theo mà consumer sẽ nhận trong lần `poll()` sau |
| committed offset | Offset đã lưu vào topic nội bộ `__consumer_offsets`: offset của record **tiếp theo** cần đọc, không phải record cuối đã xử lý |
| lag | Log-end offset trừ committed offset, theo từng partition |
| delivery semantics | At-most-once (có thể mất, không lặp), at-least-once (không mất, có thể lặp), exactly-once |
| idempotent consumer | Consumer xử lý lặp một record mà kết quả không đổi |

**Đảm bảo thứ tự.** Kafka chỉ đảm bảo thứ tự **trong một partition**. Record cùng key luôn vào cùng partition (khi số partition không đổi), nên thứ tự theo key (theo đơn hàng, theo người nhận) giữ được nếu consumer xử lý mỗi partition tuần tự.

## Cơ chế hoạt động {#mechanism}

### Producer: key, partition và độ bền

- Record có key: partition = `murmur2(key) % số partition`. Record không có key được dồn theo batch vào một partition rồi đổi sang partition khác (sticky partitioning), nên **không** có thứ tự theo bất kỳ khái niệm nghiệp vụ nào.
- Mặc định từ Kafka 3.0 (bảng producer config của Kafka 4.0): `acks=all`, `enable.idempotence=true`, `max.in.flight.requests.per.connection=5`, `retries=2147483647`, `delivery.timeout.ms=120000`, `linger.ms=5`. Idempotent producer gắn producer id và số thứ tự cho từng batch; broker bỏ batch trùng khi producer gửi lại, và thứ tự trong partition được giữ dù có tới 5 request đang bay.
- `acks=all` chỉ bền như `min.insync.replicas` của topic cho phép: replication factor 3 với `min.insync.replicas=1` (mặc định của broker) vẫn có thể mất record đã ack khi leader chết. Cấu hình bền thường dùng: replication factor 3, `min.insync.replicas=2`.
- `KafkaTemplate.send(...)` là async và trả về `CompletableFuture<SendResult<K, V>>`. Lỗi gửi (hết `delivery.timeout.ms`, topic không tồn tại, record quá lớn) chỉ hiện ra trên future đó.

```java
kafkaTemplate.send("notification-requests", event.recipientId(), event)
        .whenComplete((result, ex) -> {
            if (ex != null) {
                // not in Kafka: fail the request, or rely on an outbox (see the Outbox lesson)
                log.error("send failed for event {}", event.eventId(), ex);
            }
        });
```

### Consumer group và partition assignment

```text
 topic notification-requests, 6 partitions          group.id = notification-dispatcher

    P0     P1     P2     P3     P4     P5
    |      |      |      |      |      |
    v      v      v      v      v      v
   a-0    a-1    a-2    b-0    b-1    b-2     pod-a, pod-b: @KafkaListener(concurrency = "3")
                                              one KafkaConsumer per thread, one partition each

   add pod-c (c-0, c-1, c-2): only 6 partitions exist, so three consumers sit idle
```

**Classic protocol** (mặc định, `group.protocol=classic`): consumer gửi JoinGroup tới coordinator; một consumer làm leader, tính assignment bằng **assignor phía client**, gửi lại qua SyncGroup. Mặc định `partition.assignment.strategy` là danh sách `[RangeAssignor, CooperativeStickyAssignor]`: dùng Range, và cho phép chuyển sang CooperativeSticky chỉ với một lần rolling restart.

- **Eager rebalance** (Range, RoundRobin): mọi consumer trả lại **mọi** partition rồi mới nhận assignment mới. Cả group ngừng xử lý trong lúc đó (stop-the-world).
- **Cooperative rebalance** (CooperativeSticky): chỉ partition phải đổi chủ bị thu hồi, qua hai vòng; các partition khác vẫn chạy.

**Consumer rebalance protocol mới (KIP-848).** GA từ Kafka 4.0, bật ở client bằng `group.protocol=consumer`. Assignment do **broker** tính (assignor `uniform` và `range`), từng bước (incremental), không còn rào đồng bộ của cả group. Khi bật, client không dùng `partition.assignment.strategy`, `session.timeout.ms`, `heartbeat.interval.ms` (thay bằng cấu hình `group.consumer.*` phía broker). Spring for Apache Kafka 4.0 hỗ trợ protocol này; tài liệu lưu ý `onPartitionsAssigned` có thể được gọi nhiều lần với từng nhóm partition nhỏ.

**Hai cơ chế phát hiện consumer chết** (classic protocol):

| Cơ chế | Cấu hình (mặc định) | Phát hiện cái gì |
| --- | --- | --- |
| Heartbeat từ thread nền | `session.timeout.ms` (45 s), `heartbeat.interval.ms` (3 s) | Process chết, mất mạng |
| Khoảng cách giữa hai lần `poll()` | `max.poll.interval.ms` (300 s), `max.poll.records` (500) | Process còn sống nhưng xử lý quá chậm hoặc bị treo |

Vượt `max.poll.interval.ms`, consumer bị coi là hỏng và rời group, partition của nó được giao cho consumer khác, và record chưa commit được xử lý lại. Với **static membership** (`group.instance.id` khác `null`), vượt timeout này không làm partition bị giao lại ngay; partition chỉ chuyển sau `session.timeout.ms`. Static membership cũng giúp pod restart nhanh (dưới session timeout) mà không gây rebalance.

### Offset, commit và delivery semantics

```text
 partition P3:   ... | 41 | 42 | 43 | 44 | 45 | 46 | 47 | ...
                           ^                   ^              ^
                    committed = 42      position = 46    log-end = 48
            (next record to read after   (next record     lag = 48 - 42 = 6
             a restart or a rebalance)    poll() returns)
```

Committed offset là offset **tiếp theo** cần đọc: xử lý xong record 41 thì commit 42. Thời điểm commit quyết định delivery semantics:

| Commit lúc nào | Consumer chết giữa chừng thì | Semantics |
| --- | --- | --- |
| Trước khi xử lý | Record đã commit nhưng chưa xử lý bị bỏ qua | at-most-once |
| Sau khi xử lý | Record đã xử lý nhưng chưa commit được xử lý lại | at-least-once |
| Lưu offset cùng chỗ với kết quả, trong một transaction | Không mất, không lặp | exactly-once (cho chính chỗ lưu đó) |

Hàng cuối là gợi ý trong tài liệu thiết kế của Kafka: hệ thống đích không có two-phase commit thì để consumer lưu offset **cùng chỗ với output**. Kafka transaction (bài Outbox) áp dụng ý này khi output là chính Kafka.

**Spring commit thế nào.** Client Kafka mặc định `enable.auto.commit=true` (commit 5 s một lần trong `poll()`). Listener container của Spring (từ 2.3) đặt nó thành `false` trừ khi bạn khai báo tường minh, và tự commit theo `AckMode`, bằng `commitSync()` (`syncCommits = true`).

| `AckMode` | Commit khi |
| --- | --- |
| `RECORD` | Listener xử lý xong từng record |
| `BATCH` (mặc định) | Xử lý xong mọi record của một lần `poll()` |
| `TIME`, `COUNT`, `COUNT_TIME` | Như `BATCH`, nhưng chỉ khi đã qua `ackTime` hoặc đủ `ackCount` record kể từ lần commit trước |
| `MANUAL` | Listener gọi `Acknowledgment.acknowledge()`; sau đó như `BATCH` |
| `MANUAL_IMMEDIATE` | Commit ngay khi listener gọi `acknowledge()` |

Khi bật transaction, offset được gửi vào transaction thay vì commit riêng. Khi partition bị thu hồi lúc rebalance, container commit các offset đang chờ; `ConsumerAwareRebalanceListener` có hai callback, `onPartitionsRevokedBeforeCommit` và `onPartitionsRevokedAfterCommit`, ở hai phía của lần commit đó.

**Khi không có committed offset** (group mới, hoặc offset đã hết hạn), consumer bắt đầu theo `auto.offset.reset`: mặc định `latest` (chỉ đọc record mới), hoặc `earliest`. Offset của một group không còn consumer nào hoạt động bị xoá sau `offsets.retention.minutes` của broker (mặc định 7 ngày).

### Bên trong listener container

```text
 ConcurrentMessageListenerContainer (concurrency = 3)
   ├─ KafkaMessageListenerContainer #0 ── consumer thread ── KafkaConsumer #0
   ├─ KafkaMessageListenerContainer #1 ── consumer thread ── KafkaConsumer #1
   └─ KafkaMessageListenerContainer #2 ── consumer thread ── KafkaConsumer #2

 each consumer thread loops:
   records = consumer.poll(pollTimeout)             pollTimeout defaults to 5 s
   for record in records:
       your @KafkaListener method(record)           on the same thread, one record at a time
       exception -> CommonErrorHandler              (next lesson)
       AckMode.RECORD -> commit(offset + 1)
   AckMode.BATCH -> commit the offsets of this poll
```

- `KafkaConsumer` không thread-safe: mọi thao tác với nó phải trên consumer thread. Đó là lý do mỗi đơn vị concurrency là một container con với consumer riêng.
- `concurrency` lớn hơn số partition thì consumer thừa ngồi không. Tài liệu Spring nêu một bẫy khác của `RangeAssignor`: 3 topic, mỗi topic 5 partition, `concurrency = 15` chỉ có 5 consumer làm việc, vì Range chia **theo từng topic**, mỗi topic cho cùng 5 consumer đầu. Sửa bằng `RoundRobinAssignor` (hay CooperativeSticky).
- Record của một partition luôn được xử lý tuần tự trên một thread, theo đúng thứ tự offset. Đẩy record sang thread pool khác là phá cả thứ tự lẫn ý nghĩa của commit.

## Khi nào dùng, khi nào không {#when}

### Chọn AckMode

| Tình huống | Chọn | Vì sao |
| --- | --- | --- |
| Xử lý rẻ, idempotent, cần throughput | `BATCH` | Một commit cho cả lần poll; lặp tối đa một lần poll khi sự cố |
| Mỗi record có side effect người dùng thấy (SMS, email) | `RECORD` | Cửa sổ xử lý lặp còn một record; đổi lại một `commitSync` mỗi record |
| Listener tự quyết định khi nào record là "xong" (gom nhiều record rồi ghi một lần) | `MANUAL` / `MANUAL_IMMEDIATE` | Commit theo logic nghiệp vụ |
| Pipeline đọc Kafka → ghi Kafka cần exactly-once | Transaction | Offset đi cùng transaction (bài Outbox) |

### Kafka consumer group so với lựa chọn khác

| | Kafka consumer group | Kafka share group (KIP-932) | RabbitMQ / SQS |
| --- | --- | --- | --- |
| Thứ tự | Theo partition | Không | Gần như không, khi có nhiều consumer |
| Song song tối đa | Bằng số partition | Nhiều consumer cùng một partition | Theo số consumer |
| Ack | Theo offset (một vị trí cho cả partition) | Từng record | Từng message |
| Replay, nhiều group độc lập | Có | Có (log vẫn là log) | Không (message bị xoá khi ack) |
| Delay, priority từng message | Không | Không | Có (tuỳ broker) |

Kafka hợp với luồng event cần thứ tự theo key, nhiều consumer độc lập, replay; không hợp với hàng đợi tác vụ cần delay hay priority riêng cho từng message, hoặc cần song song vượt số partition. Kafka 4.0 có share group ở dạng early access, và Spring for Apache Kafka 4 có share consumer cho nhu cầu "hàng đợi" đó.

## Đánh đổi và giới hạn {#tradeoffs}

### Số partition

- Số partition là **trần song song** của một group. Định cỡ: số partition ≥ throughput lúc cao điểm / throughput của một consumer thread, cộng biên tăng trưởng.
- Không giảm được số partition của topic đang chạy. Tăng thì được, nhưng key được map lại: một key giữ partition cũ chỉ khi `h % n_cũ == h % n_mới`. Từ 6 lên 8 partition, xét `h` theo modulo 24 (bội chung nhỏ nhất), chỉ `h % 24` thuộc `0..5` thỏa, tức 6/24 = 25% key ở lại, **75% key đổi partition**, với bất kỳ hàm hash nào phân bố đều.

`KeyRemap.java` (JDK 17) tính `murmur2(key) % n` cho 10.000 key, với murmur2 viết lại theo thuật toán của partitioner mặc định (chưa đối chiếu từng key với thư viện kafka-clients; tỉ lệ ở trên không phụ thuộc điều đó):

```text
recipient-0: partition 1 -> 7
recipient-1: partition 3 -> 1
recipient-2: partition 1 -> 1
recipient-3: partition 3 -> 5
moved: 7561 of 10000 keys (75.6%)
```

Trong lúc chuyển, record cũ của một key còn nằm ở partition cũ chưa xử lý xong trong khi record mới đã vào partition mới: thứ tự theo key bị phá. Tăng partition cần kế hoạch: tạo trước dư partition, hoặc dừng producer cho tới khi consumer đọc hết partition cũ rồi mới đổi.

- Mỗi partition tốn file handle, bộ nhớ batch ở producer và thời gian bầu leader; hàng chục nghìn partition trên một cluster nhỏ là quá nhiều.

### Thời gian xử lý một lần poll

Điều kiện an toàn: `max.poll.records × thời gian xấu nhất của một record < max.poll.interval.ms`. Listener gọi provider với timeout và retry có thể mất 2 s cho một record: 500 × 2 s = 1.000 s, vượt xa 300 s. Kết quả là rebalance liên tục, mỗi lần xử lý lại cả lần poll. Hạ `max.poll.records` (ví dụ 50 × 2 s = 100 s) rẻ hơn nhiều so với tăng `max.poll.interval.ms`, vì timeout lớn làm consumer treo thật lâu mới bị phát hiện.

### Commit, lặp và độ trễ

- `BATCH` có tối đa `max.poll.records` record bị xử lý lặp khi sự cố; `RECORD` có tối đa một, đổi lại một lần commit đồng bộ (một round trip tới broker) mỗi record.
- Rebalance eager dừng cả group; cooperative và KIP-848 chỉ dừng partition phải chuyển. Rolling deploy 10 pod với eager là 10 lần dừng toàn bộ.
- **Lag là chỉ số chính**: lag theo số record và theo thời gian (tuổi của record cũ nhất chưa xử lý). Lag tăng ở một partition duy nhất thường là hot key hoặc một record kẹt; tăng đều mọi partition là thiếu throughput.

## Lỗi thường gặp {#pitfalls}

- **Rebalance liên tục, xử lý lặp.** Triệu chứng: log liên tục "partitions revoked/assigned", lag không giảm, side effect lặp. Nguyên nhân: một lần poll xử lý lâu hơn `max.poll.interval.ms` (provider chậm, `max.poll.records` 500). Sửa: tính lại theo công thức ở phần Đánh đổi, hạ `max.poll.records`, đặt timeout cho lời gọi ngoài.
- **Mất message khi app chết.** Triệu chứng: record có trong topic nhưng không bao giờ được xử lý. Nguyên nhân: listener `executor.submit(...)` rồi trả về ngay, container commit offset trong khi việc thật còn trong hàng đợi bộ nhớ. Sửa: xử lý đồng bộ trong listener; cần song song hơn thì tăng partition.
- **Gửi email, trừ tiền hai lần.** Triệu chứng: khách nhận hai SMS sau một lần deploy. Nguyên nhân: at-least-once là mặc định, rebalance hay crash làm record được giao lại; consumer không idempotent. Sửa: inbox với unique key theo `eventId`, idempotency key cho side effect bên ngoài.
- **Service mới bỏ lỡ event cũ.** Triệu chứng: deploy consumer group mới, event phát ra trước lúc nó chạy lần đầu không được xử lý. Nguyên nhân: `auto.offset.reset=latest` (mặc định). Sửa: `earliest` cho group mới khi cần đọc lịch sử; khai báo tường minh trong cấu hình.
- **Event của một đơn bị xử lý sai thứ tự.** Triệu chứng: `SHIPPED` xử lý trước `PAID`. Nguyên nhân: key `null` hoặc key ngẫu nhiên, hoặc tăng partition khi đang chạy, hoặc xử lý song song trong listener. Sửa: key = id của aggregate; không đổi số partition khi chưa có kế hoạch.
- **Thread thừa ngồi không.** Triệu chứng: `concurrency = 15` mà chỉ 5 thread có việc. Nguyên nhân: số partition nhỏ hơn concurrency, hoặc `RangeAssignor` với nhiều topic. Sửa: concurrency × số pod ≤ số partition; RoundRobin/CooperativeSticky khi nghe nhiều topic.
- **Producer "gửi được" mà record không có.** Triệu chứng: không có lỗi trong log, consumer không nhận gì. Nguyên nhân: không xử lý kết quả của `send()`; lỗi nằm trong `CompletableFuture` không ai đọc. Sửa: luôn xử lý kết quả, hoặc gửi qua outbox.
- **Consumer chết lâu hơn retention.** Triệu chứng: sau sự cố dài, consumer báo offset out of range rồi nhảy tới đầu hoặc cuối log. Nguyên nhân: record đã bị xoá theo `retention.ms`, hoặc offset của group hết hạn theo `offsets.retention.minutes`. Sửa: retention dài hơn thời gian sự cố tệ nhất có thể chấp nhận; alert theo lag theo thời gian.

## Câu hỏi phỏng vấn {#interview}

### 1. Kafka đảm bảo thứ tự thế nào? Làm sao giữ thứ tự theo từng đơn mà vẫn scale?

**Ý chính.** Thứ tự chỉ trong một partition. Key = id của aggregate để mọi event của một đơn vào cùng partition; producer idempotent giữ thứ tự dù retry; consumer xử lý mỗi partition tuần tự. Scale bằng số partition: các đơn khác nhau chạy song song trên các partition khác nhau.

**Hỏi tiếp.** Cần song song hơn số partition thì sao? (tăng partition có kế hoạch, hoặc song song theo key trong một consumer với thư viện chuyên dụng và commit cẩn thận.) Một key quá nóng thì sao?

### 2. Chuyện gì xảy ra khi rebalance? Eager, cooperative và KIP-848 khác nhau thế nào?

**Ý chính.** Assignment được tính lại; partition đổi chủ phải dừng, commit offset đang chờ, chủ mới đọc tiếp từ committed offset nên record chưa commit được xử lý lại. Eager: mọi partition bị thu hồi, cả group dừng. Cooperative: chỉ partition phải chuyển bị thu hồi, hai vòng. KIP-848: broker tính assignment từng bước, không rào đồng bộ, bật bằng `group.protocol=consumer` từ Kafka 4.0.

**Hỏi tiếp.** Làm sao rolling deploy mà không rebalance mỗi lần? (static membership, cooperative/KIP-848.) Bạn làm gì trong `onPartitionsRevoked`?

### 3. At-most-once, at-least-once, exactly-once: Spring commit thế nào?

**Ý chính.** Phân biệt theo thời điểm commit so với xử lý. Spring tắt auto commit của client, commit sau khi listener trả về theo `AckMode` (mặc định `BATCH`), nên là at-least-once. Exactly-once chỉ khi offset và kết quả nằm trong cùng một transaction: Kafka transaction cho output là Kafka, hoặc lưu offset trong DB cùng kết quả.

**Hỏi tiếp.** Consumer ghi DB xong, chết trước khi commit: điều gì xảy ra? Sửa thế nào? (record giao lại; inbox hoặc unique constraint làm lần ghi thứ hai vô hại.)

### 4. `max.poll.interval.ms` và `session.timeout.ms` khác nhau thế nào?

**Ý chính.** Session timeout bắt process chết (heartbeat chạy trên thread nền, vẫn đập khi listener đang bận). Max poll interval bắt process sống nhưng không tiến (listener treo hay chậm). Vượt cái sau thì consumer rời group và lần poll đó bị xử lý lại.

**Hỏi tiếp.** Listener gọi một provider đôi khi treo 30 s: bạn chỉnh gì? (timeout của lời gọi, `max.poll.records`, không tăng `max.poll.interval.ms` lên hàng giờ.)

### 5. Một topic nên có bao nhiêu partition?

**Ý chính.** Từ throughput lúc cao điểm chia throughput của một consumer thread, cộng biên tăng trưởng 1–2 năm, và số dễ chia cho số pod. Không giảm được; tăng thì phá thứ tự theo key trong lúc chuyển (75% key đổi partition khi từ 6 lên 8). Quá nhiều partition tốn tài nguyên broker và làm rebalance lâu hơn.

**Hỏi tiếp.** Đã lỡ ít partition, cần tăng mà không phá thứ tự: làm thế nào? (topic mới, dừng producer, đọc hết topic cũ, chuyển consumer.)

### 6. Lag tăng: bạn chẩn đoán thế nào?

**Ý chính.** Xem lag theo từng partition và theo thời gian. Mọi partition cùng tăng: thiếu throughput (downstream chậm, thiếu consumer, `concurrency` bị giới hạn bởi partition). Một partition tăng: hot key hoặc record kẹt trong retry. Lag răng cưa cùng log rebalance: vượt `max.poll.interval.ms`. Kiểm tra thêm thời gian xử lý mỗi record và tỉ lệ lỗi.

**Hỏi tiếp.** Thêm pod mà lag không giảm: vì sao? (consumer thừa ngồi không vì đã bằng số partition.)

### 7. Vì sao không đẩy record sang thread pool để xử lý nhanh hơn?

**Ý chính.** Container commit khi listener trả về, không biết việc trong thread pool đã xong chưa: app chết là mất record. Hai record cùng key chạy song song thì mất thứ tự. `KafkaConsumer` không thread-safe nên không thể commit từ thread khác một cách đơn giản.

**Hỏi tiếp.** Nếu vẫn cần song song trong một partition thì làm sao cho đúng? (song song theo key, theo dõi offset nhỏ nhất chưa xong và chỉ commit tới đó.)

## Tự kiểm tra {#self-check}

```quiz
q: Consumer vừa xử lý xong record offset 41 của partition P3. Spring commit giá trị nào?
- 41
- 42 *
- 40
- Log-end offset của partition
why: Committed offset là offset của record tiếp theo cần đọc. Sau restart, consumer bắt đầu đọc từ 42.
q: Topic có 6 partition. Hai pod, mỗi pod `concurrency = 4`. Bao nhiêu consumer thread có việc?
- 8
- 6 *
- 4
- 2
why: Mỗi partition chỉ giao cho một consumer của group; 8 consumer, 6 partition, nên 2 consumer ngồi không.
q: Listener mất tới 2 s cho một record, `max.poll.records = 500`, `max.poll.interval.ms = 300000`. Điều gì có thể xảy ra?
- Không sao, heartbeat vẫn chạy nên consumer vẫn sống
- Một lần poll có thể mất 1.000 s, consumer bị coi là hỏng, rebalance và record bị xử lý lại *
- Kafka tự giảm `max.poll.records`
- Record bị mất vì đã commit trước
why: Heartbeat chỉ giữ `session.timeout.ms`. `max.poll.interval.ms` đo khoảng giữa hai lần `poll()`; vượt nó là rời group dù process vẫn sống.
q: AckMode mặc định là `BATCH`. Consumer chết sau khi xử lý xong 3 trong 4 record của một lần poll. Khi partition được giao lại, record nào chạy lại?
- Không record nào
- Chỉ record thứ 4
- Cả 4 record của lần poll đó *
- Toàn bộ partition từ đầu
why: Offset chỉ được commit khi xử lý xong mọi record của lần poll, nên committed offset vẫn ở đầu lần poll đó.
q: Tăng topic từ 6 lên 8 partition, hash phân bố đều. Khoảng bao nhiêu key đổi partition?
- 25%
- 33%
- 75% *
- 0%, Kafka giữ nguyên partition cho key cũ
why: Key giữ partition khi `h % 6 == h % 8`; xét modulo 24 chỉ 6 giá trị thỏa, nên 75% key đổi chỗ.
q: Vì sao Spring đặt `enable.auto.commit=false` khi bạn không khai báo?
- Vì auto commit chậm hơn
- Để container commit theo `AckMode`, sau khi listener đã xử lý xong *
- Vì Kafka 4.0 bỏ auto commit
- Để bật exactly-once
why: Auto commit của client commit theo chu kỳ trong `poll()`, không biết listener đã xử lý xong chưa. Container commit theo `AckMode` nên giữ được at-least-once.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

### Đề bài

Service `notification-dispatcher` đọc topic `notification-requests` (event `NotificationRequested`: `eventId`, `recipientId`, kênh, nội dung) và gọi SMS/email provider. Khoảng 300.000 event mỗi ngày, cao điểm 50 event/s lúc chạy chiến dịch buổi sáng. Lời gọi provider: trung bình 120 ms, có timeout và một lần retry nên xấu nhất khoảng 2 s. Yêu cầu: event của một người nhận theo đúng thứ tự (OTP trước, xác nhận sau), không gửi trùng, deploy không làm dừng lâu.

### Bước 1: định cỡ

- Một thread xử lý tuần tự được khoảng 1 / 0,12 ≈ 8 event/s. Cao điểm 50 event/s cần 7 thread.
- Chọn **12 partition**: đủ cho gần gấp đôi cao điểm hiện tại, chia đều cho 2 pod × 6 thread hoặc 3 pod × 4 thread.
- Key = `recipientId`: thứ tự theo người nhận, và các người nhận khác nhau chạy song song.
- `max.poll.records`: xấu nhất 2 s mỗi record, muốn một lần poll dưới 100 s: 50 record.

### Bước 2: cấu hình

```yaml
spring:
  kafka:
    consumer:
      group-id: notification-dispatcher
      auto-offset-reset: earliest      # a brand-new group reads from the start, not only new events
      max-poll-records: 50             # 50 x 2 s worst case = 100 s, well below max.poll.interval.ms
      properties:
        partition.assignment.strategy: org.apache.kafka.clients.consumer.CooperativeStickyAssignor
        # with brokers on Kafka 4.0+, the KIP-848 protocol instead: group.protocol: consumer
    listener:
      ack-mode: record                 # each record is a message a person sees: smallest replay window
      concurrency: 6                   # 2 pods x 6 = 12 consumers for 12 partitions
```

### Bước 3: listener và inbox

Lời gọi provider không thể nằm trong cùng transaction DB với inbox, nên inbox ở đây là một state machine theo `eventId` cộng idempotency key gửi cho provider. Đoạn code cần Spring Kafka và một repository nên không chạy trong bài này:

```java
@KafkaListener(id = "dispatcher", topics = "notification-requests")
public void on(NotificationRequested event) {
    // INSERT ... ON CONFLICT (event_id) DO NOTHING, then read the row: one row per event, ever
    Delivery delivery = deliveries.claim(event.eventId(), event.recipientId());
    if (delivery.status() == DeliveryStatus.SENT) {
        return;                                            // redelivered after a crash: skip
    }
    // PENDING: first attempt, or a crash between the provider call and markSent below.
    // The provider deduplicates on the key, so calling it again sends nothing new.
    Receipt receipt = provider.send(event, delivery.idempotencyKey());
    deliveries.markSent(delivery.id(), receipt.providerMessageId());
}
```

Provider không hỗ trợ idempotency key thì còn một khe hở: chết giữa lúc provider gửi xong và `markSent` vẫn gửi trùng một lần. Đó là giới hạn thật của at-least-once khi side effect nằm ngoài DB; nói rõ với nghiệp vụ thay vì hứa "exactly-once".

### Bước 4: chạy thử ngữ nghĩa commit

`OffsetCommitSim.java` (plain Java, JDK 17) mô hình một partition 10 record, `max.poll.records = 4`, consumer chết ngay sau khi xử lý offset 5 (lần poll thứ hai), trước khi lần poll đó được commit; consumer mới đọc tiếp từ committed offset. Ba cách commit, cùng một sự cố:

```java
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class OffsetCommitSim {
    enum Mode { COMMIT_AFTER, COMMIT_BEFORE, COMMIT_AFTER_WITH_INBOX }

    static final int RECORDS = 10, MAX_POLL_RECORDS = 4, CRASH_AFTER_OFFSET = 5;

    public static void main(String[] args) {
        for (Mode mode : Mode.values()) run(mode);
    }

    static void run(Mode mode) {
        long committed = 0;                       // what __consumer_offsets holds
        List<Integer> sent = new ArrayList<>();    // side effects, e.g. notifications sent
        Set<String> inbox = new HashSet<>();       // processed event ids (same DB transaction)
        int skipped = 0;
        boolean crashed = false;
        long position = committed;
        while (position < RECORDS) {
            long end = Math.min(position + MAX_POLL_RECORDS, RECORDS);    // one poll()
            if (mode == Mode.COMMIT_BEFORE) committed = end;              // commit first
            boolean crashNow = false;
            for (long offset = position; offset < end; offset++) {
                String eventId = "evt-" + offset;
                if (mode == Mode.COMMIT_AFTER_WITH_INBOX && !inbox.add(eventId)) skipped++;
                else sent.add((int) offset);
                if (!crashed && offset == CRASH_AFTER_OFFSET) { crashNow = true; break; }
            }
            if (crashNow) {                        // process dies; a new consumer takes over
                crashed = true;
                position = committed;
                continue;
            }
            if (mode != Mode.COMMIT_BEFORE) committed = end;              // AckMode.BATCH
            position = end;
        }
        Set<Integer> distinct = new HashSet<>(sent);
        System.out.printf("%-24s sent=%s%n", mode, sent);
        System.out.printf("%-24s side effects=%d duplicates=%d lost=%d skipped by inbox=%d%n", "",
                sent.size(), sent.size() - distinct.size(), RECORDS - distinct.size(), skipped);
    }
}
```

Kết quả chạy:

```text
COMMIT_AFTER             sent=[0, 1, 2, 3, 4, 5, 4, 5, 6, 7, 8, 9]
                         side effects=12 duplicates=2 lost=0 skipped by inbox=0
COMMIT_BEFORE            sent=[0, 1, 2, 3, 4, 5, 8, 9]
                         side effects=8 duplicates=0 lost=2 skipped by inbox=0
COMMIT_AFTER_WITH_INBOX  sent=[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
                         side effects=10 duplicates=0 lost=0 skipped by inbox=2
```

Đọc kết quả:

- **Commit sau khi xử lý** (at-least-once, như `AckMode.BATCH`): committed offset vẫn là 4, nên offset 4 và 5 chạy lại: 2 side effect trùng, không mất gì.
- **Commit trước khi xử lý** (at-most-once): committed offset đã là 8 lúc chết, nên offset 6 và 7 không bao giờ được xử lý.
- **Commit sau + inbox**: vẫn giao lại 4 và 5, nhưng inbox nhận ra `evt-4`, `evt-5` và bỏ qua: đúng 10 side effect. Đây là "exactly-once về hiệu ứng" dựng trên at-least-once.
- Với `AckMode.RECORD` ở Bước 2, cửa sổ lặp còn một record (offset 5) thay vì cả lần poll; Bài tập 1 kiểm chứng điều đó.

### Bước 5: những gì cần theo dõi

- Lag theo partition và theo thời gian; alert khi tuổi record cũ nhất chưa xử lý vượt SLA gửi thông báo.
- Số lần rebalance mỗi giờ; tăng đột biến là dấu hiệu vượt `max.poll.interval.ms`.
- Số lần inbox bỏ qua bản trùng: tăng sau mỗi deploy là bình thường, tăng liên tục là có rebalance hay retry bất thường.

## Bài tập {#exercises}

### Bài 1: AckMode.RECORD

Thêm chế độ `COMMIT_EACH_RECORD` vào `OffsetCommitSim.java`: commit `offset + 1` ngay sau mỗi record.

**Làm đúng.** Với cùng sự cố (chết sau khi xử lý offset 5, trước khi commit nó), chương trình in đúng 1 side effect trùng (offset 5), 0 mất; giải thích được vì sao vẫn còn đúng một bản trùng và vì sao `RECORD` không thay được inbox.

### Bài 2: tăng partition mà không phá thứ tự

Chạy `KeyRemap.java` với 12 lên 16 partition, rồi tính bằng tay tỉ lệ key ở lại.

**Làm đúng.** Tỉ lệ tính tay: bội chung nhỏ nhất 48, các `h % 48` thỏa `h % 12 == h % 16` là `0..11`, tức 12/48 = 25% ở lại; con số chạy được gần 25%. Viết được kế hoạch chuyển giữ thứ tự theo key (dừng producer hoặc chuyển qua topic mới, chờ lag về 0 rồi mới cho consumer đọc phần mới).

### Bài 3: đọc cấu hình

```yaml
spring:
  kafka:
    consumer:
      max-poll-records: 500
      properties:
        max.poll.interval.ms: 3600000
    listener:
      concurrency: 20
```

Topic có 8 partition; listener gọi một API mất trung bình 1 s, có lúc treo.

**Làm đúng.** Chỉ ra: 12 thread ngồi không (20 > 8 trên mỗi pod); 500 × 1 s là 500 s một lần poll; tăng `max.poll.interval.ms` lên 1 giờ làm consumer treo thật mất cả giờ mới bị phát hiện; API không có timeout. Đề xuất số cụ thể và giải thích.

### Bài 4: tìm lỗi

```java
@KafkaListener(topics = "orders", groupId = "billing")
public void on(OrderPlaced event) {
    executor.submit(() -> billing.createInvoice(event));
}
```

**Làm đúng.** Nêu ít nhất ba lỗi: offset được commit khi việc còn trong hàng đợi (mất khi app chết); hai event cùng đơn có thể chạy song song, sai thứ tự; `createInvoice` không idempotent nên giao lại là tạo hoá đơn trùng; exception trong thread pool không tới error handler. Viết lại bản xử lý đồng bộ có inbox.

### Bài 5: RangeAssignor với nhiều topic

Một listener nghe 3 topic, mỗi topic 4 partition, `concurrency = 12`, một pod.

**Làm đúng.** Tính ra chỉ 4 consumer có việc (mỗi consumer 3 partition, mỗi topic một), 8 ngồi không; với RoundRobin mỗi consumer một partition. Giải thích bằng cách Range chia theo từng topic.

## Tài liệu tham khảo {#references}

- [@KafkaListener Annotation (Spring for Apache Kafka)](https://docs.spring.io/spring-kafka/reference/kafka/receiving-messages/listener-annotation.html): khai báo listener, `concurrency`, `id`.
- [Message Listener Containers (Spring for Apache Kafka)](https://docs.spring.io/spring-kafka/reference/kafka/receiving-messages/message-listener-container.html): `ConcurrentMessageListenerContainer`, bảng `AckMode`, `enable.auto.commit`, `syncCommits`, ví dụ `RangeAssignor` với nhiều topic.
- [Rebalancing Listeners (Spring for Apache Kafka)](https://docs.spring.io/spring-kafka/reference/kafka/receiving-messages/rebalance-listeners.html): `ConsumerAwareRebalanceListener`, commit khi thu hồi partition, cấu hình KIP-848.
- [Sending Messages (Spring for Apache Kafka)](https://docs.spring.io/spring-kafka/reference/kafka/sending-messages.html): `KafkaTemplate`, kết quả `CompletableFuture`.
- [Apache Kafka Support (Spring Boot)](https://docs.spring.io/spring-boot/reference/messaging/kafka.html): auto-configuration, các bean được nối vào container factory.
- [Apache Kafka Documentation](https://kafka.apache.org/documentation/): mục Design, phần "The Consumer" và "Message Delivery Semantics".
- [Consumer Configs (Apache Kafka 4.0)](https://kafka.apache.org/40/configuration/consumer-configs/) và [Producer Configs (Apache Kafka 4.0)](https://kafka.apache.org/40/configuration/producer-configs/): giá trị mặc định dùng trong bài.
- [Consumer Rebalance Protocol (Apache Kafka 4.0)](https://kafka.apache.org/40/operations/consumer-rebalance-protocol/): KIP-848, assignor phía server, cấu hình không còn dùng, cách nâng cấp.
- [Design (Apache Kafka 4.0)](https://kafka.apache.org/40/design/design/): "Consumer Position", "Static Membership", "Message Delivery Semantics" (lưu offset cùng chỗ với output).
- Martin Kleppmann, _Designing Data-Intensive Applications_, chương 11 "Stream Processing": log-based message broker, consumer offset, fault tolerance.
