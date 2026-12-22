# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Hai transaction chạy đồng thời thì các thao tác đọc, ghi của chúng xen kẽ nhau. Có những cách xen kẽ cho ra kết quả mà **không thứ tự chạy lần lượt nào** cho ra được: tiền bị trừ một lần dù hai người cùng rút, ca trực không còn bác sĩ nào dù mỗi người nghỉ đều đã kiểm tra. Isolation (chữ I trong ACID) là phần của database quyết định những cách xen kẽ nào được phép xảy ra.

**Schedule.** Thứ tự thật của mọi thao tác đọc, ghi, commit của các transaction đồng thời. Ký hiệu dùng suốt bài: `r1[x]` là T1 đọc item `x`, `w2[y]` là T2 ghi `y`, `c1` là T1 commit, `a1` là T1 abort; `P` là một predicate (điều kiện `WHERE`).

**Serializable.** Một schedule là serializable khi kết quả của nó bằng kết quả của **một** thứ tự chạy lần lượt nào đó của cùng các transaction. Đây là chuẩn vàng: nếu từng transaction đúng khi chạy một mình thì cả hệ đúng.

**Isolation level.** Một hợp đồng giữa database và ứng dụng: database chấp nhận cho xảy ra một số anomaly để đổi lấy ít chờ đợi hơn. Level càng thấp càng nhiều anomaly, càng ít block hay abort.

**Anomaly.** Một hiện tượng quan sát được mà không schedule tuần tự nào sinh ra (chuẩn SQL gọi là phenomenon).

### Chuẩn SQL: bốn level định nghĩa qua ba phenomena

Chuẩn SQL-92 định nghĩa Serializable bằng câu "kết quả như chạy lần lượt theo một thứ tự nào đó", còn ba level dưới bằng các phenomena bị cấm:

| Phenomenon | Định nghĩa | Dạng schedule |
| --- | --- | --- |
| Dirty read (P1) | Đọc dữ liệu do một transaction chưa commit ghi | `w1[x] ... r2[x] ... (a1 hoặc c1)` |
| Non-repeatable read (P2) | Đọc lại một row đã đọc, thấy giá trị khác do transaction khác vừa commit | `r1[x] ... w2[x] ... c2 ... r1[x]` |
| Phantom (P3) | Chạy lại cùng một điều kiện, tập row thỏa điều kiện đã khác | `r1[P] ... w2[y thuộc P] ... c2 ... r1[P]` |

| Level (chuẩn) | Dirty read | Non-repeatable read | Phantom |
| --- | --- | --- | --- |
| Read Uncommitted | có thể | có thể | có thể |
| Read Committed | không | có thể | có thể |
| Repeatable Read | không | không | có thể |
| Serializable | không | không | không |

Chuẩn chỉ quy định **mức tối thiểu**: một database được phép chặn nhiều hơn. Vì vậy cùng tên "Repeatable Read" có thể là hai cơ chế khác hẳn nhau ở PostgreSQL và SQL Server.

### Các anomaly chuẩn không nhắc tới

Bài "A Critique of ANSI SQL Isolation Levels" (Berenson và cộng sự, 1995) chỉ ra định nghĩa bằng phenomena vừa mơ hồ vừa thiếu, và bổ sung các anomaly mà người làm backend gặp hằng ngày:

| Anomaly | Dạng schedule | Ví dụ nghiệp vụ |
| --- | --- | --- |
| Dirty write (P0) | `w1[x] ... w2[x] ...` trước khi T1 kết thúc | Hai transaction cùng ghi một row chưa commit; mọi database thật đều chặn bằng write lock giữ tới cuối transaction |
| Lost update (P4) | `r1[x] ... r2[x] ... w1[x] ... c1 ... w2[x] ... c2` | Hai người cùng sửa invoice, người lưu sau ghi đè người lưu trước |
| Read skew (A5A) | `r1[x] ... w2[x] ... w2[y] ... c2 ... r1[y]` | Báo cáo đọc tài khoản A trước khi chuyển tiền, đọc tài khoản B sau khi chuyển: tổng hai tài khoản sai |
| Write skew (A5B) | `r1[x] r1[y] ... r2[x] r2[y] ... w1[x] ... w2[y] ... c1 c2` | Hai bác sĩ cùng thấy "còn 2 người trực", cùng xin nghỉ, ca trực còn 0 người |

Bài báo đó cũng định nghĩa **Snapshot Isolation** (SI): mỗi transaction đọc từ một snapshot chụp lúc bắt đầu, và khi hai transaction cùng ghi một row thì chỉ một bên được commit (first-committer-wins hoặc first-updater-wins). SI chặn dirty read, non-repeatable read, phantom theo nghĩa hẹp, lost update và read skew, nhưng **không chặn write skew**: hai transaction ghi hai row khác nhau thì không có xung đột ghi nào để phát hiện. Ngược lại, Repeatable Read cài bằng lock chặn được write skew trên row đã đọc nhưng để lọt phantom. Hai level này không so sánh được với nhau, nên câu "Repeatable Read mạnh hơn hay yếu hơn Snapshot?" không có một đáp án chung.

## Cơ chế hoạt động {#mechanism}

### Hai họ cài đặt: lock và snapshot

**Locking (two-phase locking).** Đọc lấy shared lock (S), ghi lấy exclusive lock (X); S và X loại trừ nhau. X luôn giữ tới cuối transaction (chặn dirty write, dirty read). Level được quyết định bởi **thời gian giữ S lock và phạm vi của nó**:

| Level theo locking | S lock khi đọc | Hệ quả |
| --- | --- | --- |
| Read Committed | Nhả ngay sau khi đọc xong row | Không dirty read; đọc lại có thể thấy khác |
| Repeatable Read | Giữ tới cuối transaction trên các row đã đọc | Row đã đọc không đổi được; row **mới** vẫn chen vào (phantom) |
| Serializable | Giữ tới cuối, thêm range lock trên khoảng key của predicate | Không chen được row mới vào khoảng đã đọc |

Cái giá: reader block writer và ngược lại, nhiều lock thì nhiều deadlock.

**Snapshot (MVCC).** Đọc không lấy lock: đọc version của row theo snapshot (xem bài MVCC). Ghi vẫn lấy row lock. Khi hai transaction cùng ghi một row, transaction sau phải chờ transaction trước kết thúc, rồi tùy level: chạy tiếp trên version mới (Read Committed của PostgreSQL) hoặc bị abort (Repeatable Read của PostgreSQL, SNAPSHOT của SQL Server). Reader không bao giờ block writer.

**Serializable Snapshot Isolation (SSI).** Cách PostgreSQL cài Serializable từ bản 9.1: chạy y như Snapshot Isolation, cộng thêm việc theo dõi các **rw-antidependency**. T1 đọc một version của `x`, T2 (đồng thời) ghi version mới hơn của `x`: trong mọi thứ tự tuần tự tương đương, T1 phải đứng trước T2, ký hiệu `T1 -rw-> T2`. Write skew chính là một vòng `T1 -rw-> T2 -rw-> T1`. PostgreSQL ghi lại dữ liệu đã đọc bằng **predicate lock** (mode `SIReadLock` trong `pg_locks`): loại lock này **không block ai**, chỉ dùng để phát hiện. Khi thấy cấu trúc nguy hiểm (hai cạnh rw liên tiếp quanh một transaction "pivot"), nó abort một bên với SQLSTATE `40001`. Vì chỉ xét cấu trúc này chứ không dựng đủ đồ thị, SSI có **false positive**: đôi khi abort cả những schedule thật ra vẫn serializable.

### PostgreSQL: từng level

PostgreSQL chỉ cài ba level: yêu cầu Read Uncommitted thì được Read Committed.

**Read Committed (mặc định).** Mỗi **câu lệnh** lấy một snapshot mới. `UPDATE`, `DELETE`, `SELECT ... FOR UPDATE` tìm row theo snapshot của câu lệnh; nếu row đó đang bị transaction khác sửa thì chờ. Transaction kia commit thì câu lệnh **đánh giá lại `WHERE` trên version mới** của row và áp thao tác lên version đó. Nhờ vậy `UPDATE item SET stock = stock - 1 WHERE id = 1` chạy đồng thời vẫn đúng; còn đọc vào app, tính, rồi ghi giá trị tuyệt đối thì mất update.

**Repeatable Read.** Snapshot chụp **một lần**, ở câu lệnh đầu tiên không phải lệnh điều khiển transaction (không phải ở `BEGIN`). Các `SELECT` sau thấy đúng dữ liệu đó. Nếu transaction cần sửa hay lock một row đã bị transaction khác sửa và commit sau khi snapshot được chụp, nó bị rollback với `ERROR: could not serialize access due to concurrent update`. Tài liệu PostgreSQL ghi rõ ứng dụng dùng level này **phải sẵn sàng retry**; transaction chỉ đọc thì không bao giờ gặp lỗi này. Level này chính là Snapshot Isolation: không phantom, không lost update, **có write skew**.

**Serializable.** Repeatable Read cộng SSI. Mọi tập transaction Serializable commit thành công đều tương đương một thứ tự tuần tự. Lỗi trả về là `ERROR: could not serialize access due to read/write dependencies among transactions`, vẫn SQLSTATE `40001`. Hai giới hạn cần nhớ: bảo đảm này chỉ áp dụng **giữa các transaction Serializable** với nhau (một writer chạy Read Committed phá được nó), và chưa áp dụng cho hot standby hay logical replica.

### SQL Server: từng level

| Level | Đọc thế nào | Ghi đè nhau thế nào |
| --- | --- | --- |
| READ UNCOMMITTED | Không lấy S lock, không bị X lock chặn: có dirty read (giống hint `NOLOCK`) | X lock tới cuối transaction |
| READ COMMITTED, `READ_COMMITTED_SNAPSHOT OFF` (mặc định SQL Server) | S lock nhả ngay sau mỗi row; reader chờ writer | Update lock rồi X lock; không phát hiện lost update |
| READ COMMITTED, `READ_COMMITTED_SNAPSHOT ON` (RCSI; mặc định Azure SQL Database) | Snapshot cho mỗi câu lệnh từ version store; reader không chờ writer | Như trên: tìm row trên dữ liệu hiện tại bằng update lock, không báo xung đột |
| REPEATABLE READ | S lock giữ tới cuối transaction | Hai bên cùng giữ S rồi cùng xin X: deadlock, một bên bị chọn làm victim (lỗi 1205) |
| SNAPSHOT (cần `ALLOW_SNAPSHOT_ISOLATION ON`) | Snapshot cho cả transaction, chụp ở lần truy cập dữ liệu đầu tiên | Sửa row đã bị transaction khác sửa sau khi mình bắt đầu: lỗi 3960, transaction bị hủy |
| SERIALIZABLE | S lock giữ tới cuối, cộng key-range lock (giống hint `HOLDLOCK`) | Như REPEATABLE READ, phantom bị chặn bằng chờ |

RCSI và SNAPSHOT đều dùng row versioning nhưng khác ở hai điểm: RCSI là snapshot **cho mỗi câu lệnh** và không bao giờ báo update conflict; SNAPSHOT là snapshot **cho cả transaction** và ứng dụng phải bắt lỗi 3960 để retry.

### Bảng tổng hợp: level nào chặn anomaly nào

Bảng dưới gộp tài liệu chính thức hiện hành của hai database và kết quả kiểm thử của Hermitage (kịch bản hai session, chạy trên PostgreSQL 9.3 và SQL Server 2012; tài liệu hiện hành mô tả cùng hành vi cho các level này). "Chặn (lỗi)" là một transaction bị abort và phải retry; "chặn (chờ)" là bên sau bị block, kết thúc bằng chờ hoặc deadlock.

| Database, level | Dirty read | Non-repeatable read | Phantom | Lost update | Read skew | Write skew |
| --- | --- | --- | --- | --- | --- | --- |
| PostgreSQL Read Committed | chặn | có | có | **có** | có | có |
| PostgreSQL Repeatable Read | chặn | chặn | chặn | chặn (lỗi 40001) | chặn | **có** |
| PostgreSQL Serializable | chặn | chặn | chặn | chặn (lỗi 40001) | chặn | chặn (lỗi 40001) |
| SQL Server Read Committed (lock) | chặn | có | có | **có** | có | có |
| SQL Server RCSI | chặn | có | có | **có** | có | có |
| SQL Server Repeatable Read | chặn | chặn (chờ) | có | chặn (deadlock 1205) | một số trường hợp | chặn trên row đã đọc (deadlock) |
| SQL Server Snapshot | chặn | chặn | chặn | chặn (lỗi 3960) | chặn | **có** |
| SQL Server Serializable | chặn | chặn (chờ) | chặn (chờ) | chặn (deadlock 1205) | chặn | chặn |

Hai dòng đáng nhớ nhất: **Read Committed ở cả hai database đều để mất update**, và **mọi level dựa trên snapshot (trừ Serializable của PostgreSQL) đều để lọt write skew**.

### Timeline hai session

Mỗi timeline đọc từ trên xuống, mỗi dòng là một thời điểm; cột trái là session A, cột phải là session B. Bảng dùng chung: `test(id, value)` có hai row `(1, 10)` và `(2, 20)`. Kết quả ghi trong timeline là hành vi tài liệu PostgreSQL mô tả và Hermitage đã ghi lại; Bài tập 1 yêu cầu bạn tự chạy lại.

**Non-repeatable read.** PostgreSQL, Read Committed:

```text
     A (READ COMMITTED)                        B (READ COMMITTED)
t1   BEGIN;
t2   SELECT value FROM test WHERE id = 1;
       -> 10
t3                                             BEGIN;
t4                                             UPDATE test SET value = 12 WHERE id = 1;
t5                                             COMMIT;
t6   SELECT value FROM test WHERE id = 1;
       -> 12      (new statement, new snapshot)
t7   COMMIT;
```

Cùng kịch bản với A ở `REPEATABLE READ`: ở t6 A vẫn thấy `10`, vì snapshot của A chụp ở t2.

**Lost update.** Hai session cùng đọc rồi ghi giá trị tính trong app (đúng như code `entity.setValue(entity.getValue() + 1)`):

```text
     A (READ COMMITTED)                        B (READ COMMITTED)
t1   BEGIN;                                    BEGIN;
t2   SELECT value FROM test WHERE id = 1;
       -> 10
t3                                             SELECT value FROM test WHERE id = 1;
                                                 -> 10
t4   UPDATE test SET value = 11 WHERE id = 1;
t5                                             UPDATE test SET value = 11 WHERE id = 1;
                                                 (waits for A's row lock)
t6   COMMIT;
t7                                               (unblocked, writes 11 over A's 11)
t8                                             COMMIT;
     final value = 11, two increments expected 12
```

Cùng kịch bản ở `REPEATABLE READ`: tới t7, B nhận `ERROR: could not serialize access due to concurrent update`; B phải `ROLLBACK` rồi chạy lại cả transaction, lần này đọc được `11` và ghi `12`. Ở SQL Server SNAPSHOT, B nhận lỗi 3960 ("Snapshot isolation transaction aborted due to update conflict"); ở SQL Server REPEATABLE READ, cả hai cùng giữ S lock nên t4 của A bị block và t5 của B tạo deadlock; một bên bị chọn làm victim (lỗi 1205, trong kịch bản Hermitage là B).

**Phantom.** PostgreSQL, Read Committed:

```text
     A (READ COMMITTED)                        B (READ COMMITTED)
t1   BEGIN;
t2   SELECT count(*) FROM test WHERE value > 5;
       -> 2
t3                                             INSERT INTO test VALUES (3, 30);
                                                 (autocommit)
t4   SELECT count(*) FROM test WHERE value > 5;
       -> 3       (a phantom row appeared)
t5   COMMIT;
```

Ở `REPEATABLE READ` của PostgreSQL, t4 vẫn trả về `2`. Ở `REPEATABLE READ` của SQL Server, t4 trả về `3`: S lock chỉ khóa các row đã đọc, không khóa "khoảng trống" mà row mới chen vào.

## Khi nào dùng, khi nào không {#when}

Phần lớn hệ OLTP chạy **Read Committed**, và dùng công cụ đúng chỗ cho từng loại xung đột thay vì nâng level cho mọi transaction:

| Tình huống | Chọn | Vì sao |
| --- | --- | --- |
| Trừ tồn kho, cộng số dư, đếm | `UPDATE ... SET x = x - :n WHERE id = :id AND x >= :n` ở Read Committed | Một câu lệnh atomic, database tự đánh giá lại trên version mới nhất; không cần level cao |
| Người dùng mở form sửa invoice vài phút rồi lưu | Optimistic locking: column `version`, `UPDATE ... WHERE id = :id AND version = :v` | Không transaction nào được kéo dài theo thời gian suy nghĩ của người dùng (xem bài optimistic và pessimistic locking) |
| Đọc rồi quyết định ghi trên **cùng row** trong một request | `SELECT ... FOR UPDATE` ở Read Committed | Lock row trước khi đọc, transaction khác chờ |
| Luật nghiệp vụ trên **nhiều row** (ít nhất một người trực, tổng hạn mức tín dụng) | Serializable + retry, hoặc lock một row đại diện cho luật | Snapshot Isolation để lọt write skew |
| Không trùng (email, số chứng từ, lịch phòng không chồng nhau) | `UNIQUE`, `EXCLUDE` constraint | Constraint đúng ở mọi level và mọi đường ghi, kể cả script sửa tay |
| Báo cáo cần nhiều query nhất quán với nhau | PostgreSQL `REPEATABLE READ READ ONLY`; SQL Server `SNAPSHOT` | Một snapshot cho cả báo cáo, không block writer, transaction chỉ đọc không bị lỗi serialization |
| SQL Server bị reader và writer block nhau | Bật RCSI | Đọc theo version, không còn S lock; phải test lại code dựa vào việc đọc bị block |

Không nên:

- Dùng `READ UNCOMMITTED` hay `WITH (NOLOCK)` để "hết block": đổi blocking lấy dữ liệu sai (dirty read, đọc trùng hay sót row khi row đổi key trong lúc scan).
- Đặt Serializable cho cả hệ thống khi chưa có cơ chế retry chung: người dùng sẽ thấy lỗi ngẫu nhiên lúc tải cao.
- Nâng level để sửa một lost update mà một câu `UPDATE` atomic đã sửa được.

So sánh các cách chặn lost update và write skew:

| Cách | Chặn lost update | Chặn write skew | Khi xung đột | Chi phí |
| --- | --- | --- | --- | --- |
| `UPDATE` atomic | có, nếu cả logic nằm trong một câu lệnh | không | bên sau chờ rồi chạy tiếp | thấp nhất |
| `SELECT ... FOR UPDATE` | có | có, nếu lock đủ các row của luật (row phải tồn tại) | bên sau chờ | blocking, deadlock nếu lock khác thứ tự |
| Column `version` | có | không | `UPDATE` trả về 0 row, app báo người dùng | một column, logic ở app |
| Repeatable Read (PostgreSQL), SNAPSHOT (SQL Server) | có (lỗi) | **không** | abort, retry | retry |
| Serializable (PostgreSQL) | có (lỗi) | có (lỗi) | abort, retry | theo dõi predicate lock, false positive |
| Serializable (SQL Server) | có (deadlock) | có | chờ hoặc deadlock | blocking nhiều nhất |
| Constraint | không áp dụng | chỉ luật diễn đạt được bằng constraint | lỗi `23505` hay `23P01` | index |

## Đánh đổi và giới hạn {#tradeoffs}

**Chờ hay retry.** Họ lock trả giá bằng blocking và deadlock; họ snapshot trả giá bằng abort và retry. Với tải ghi tập trung vào ít row (một counter nóng), retry có thể lặp nhiều lần: tài liệu PostgreSQL nói rõ khi tranh chấp rất cao, một transaction có thể cần nhiều lần thử mới xong. Khi đó lock tường minh (chờ theo hàng) thường ổn định hơn.

**Chi phí của Serializable trong PostgreSQL.** Predicate lock không block nhưng tốn bộ nhớ; khi thiếu, nhiều lock mức tuple được gộp thành lock mức page rồi mức relation, làm tăng tỉ lệ false positive (chỉnh `max_pred_locks_per_transaction`, `max_pred_locks_per_relation`, `max_pred_locks_per_page`). Một sequential scan luôn lấy predicate lock trên cả relation. Tài liệu khuyên: khai báo `READ ONLY` khi có thể, giữ transaction ngắn, giới hạn số connection bằng pool, không để session `idle in transaction`.

**Chi phí của row versioning trong SQL Server.** Bật RCSI hay `ALLOW_SNAPSHOT_ISOLATION` thì **mọi** thao tác sửa trong database đều sinh version, kể cả khi không transaction nào đang đọc theo snapshot. Mỗi row có thể thêm tới 14 byte thông tin version: row trung bình 100 byte thì table có thể lớn thêm tới 14%. Version store nằm trong `tempdb`, hoặc trong chính database khi bật Accelerated Database Recovery; transaction dài giữ version store không dọn được.

**Retry đúng cách.** Phải chạy lại **cả transaction**, gồm cả logic quyết định ghi gì, vì dữ liệu đã đọc trong lần thử thất bại không còn đúng. Tài liệu PostgreSQL khuyên retry vô điều kiện lỗi `40001`, cân nhắc retry `40P01` (deadlock), còn `23505` chỉ retry khi chắc đó là xung đột tạm thời. Side effect ra ngoài database (gửi email, gọi API) không được nằm trong phần bị retry.

**Replica.** Bảo đảm Serializable của PostgreSQL chưa áp dụng cho hot standby: query đọc trên replica không được tính vào việc phát hiện xung đột.

## Lỗi thường gặp {#pitfalls}

### Lost update qua ORM

**Triệu chứng.** Hai người sửa cùng invoice, sau khi lưu chỉ còn thay đổi của người lưu sau; log không có lỗi nào.

**Nguyên nhân.** JPA nạp entity, app sửa field, `save` sinh `UPDATE invoice SET ... WHERE id = ?` với giá trị tuyệt đối. Ở Read Committed, cả PostgreSQL và SQL Server đều để transaction thứ hai ghi đè.

**Cách sửa.** Thêm `@Version` (optimistic locking): `UPDATE ... WHERE id = ? AND version = ?`, 0 row thì báo người dùng tải lại. Với phép cộng trừ thuần, dùng câu `UPDATE` atomic.

### Nghĩ Repeatable Read giống nhau ở mọi database

**Triệu chứng.** Code chạy đúng trên PostgreSQL, chuyển sang SQL Server hay MySQL thì mất update hoặc deadlock.

**Nguyên nhân.** PostgreSQL Repeatable Read là Snapshot Isolation và báo lỗi `40001` khi ghi đè; SQL Server Repeatable Read giữ S lock nên kết thúc bằng deadlock; theo Hermitage, Repeatable Read của MySQL InnoDB không chặn lost update.

**Cách sửa.** Không dựa vào tên level. Viết logic chống xung đột tường minh (`UPDATE` atomic, `FOR UPDATE`, `version`) hoặc test lại kịch bản hai session trên đúng database đang dùng.

### Serializable không có retry

**Triệu chứng.** Lúc tải cao, người dùng thấy lỗi "could not serialize access" ngẫu nhiên; không tái hiện được trên máy dev.

**Nguyên nhân.** Serializable và Repeatable Read của PostgreSQL abort transaction khi có xung đột; đó là thiết kế, không phải bug.

**Cách sửa.** Một lớp retry chung bọc **ngoài** ranh giới transaction (ví dụ bọc ngoài proxy `@Transactional`), bắt SQLSTATE `40001` và `40P01`, có backoff và số lần tối đa.

### Trộn level

**Triệu chứng.** Đã chuyển các transaction quan trọng sang Serializable mà luật nghiệp vụ vẫn bị vi phạm.

**Nguyên nhân.** SSI chỉ bảo đảm giữa các transaction Serializable. Một job batch hay một màn hình admin vẫn ghi ở Read Committed thì không được tính vào việc phát hiện.

**Cách sửa.** Đặt `default_transaction_isolation = 'serializable'` cho database hoặc role của ứng dụng; tài liệu PostgreSQL còn gợi ý kiểm tra level trong trigger để không ai lách được.

### Check-then-insert tạo bản trùng

**Triệu chứng.** Hai customer cùng email dù code đã `SELECT` kiểm tra trước khi `INSERT`.

**Nguyên nhân.** Hai transaction cùng không thấy row (row chưa tồn tại thì không có gì để lock), cùng insert. Đây là phantom, `FOR UPDATE` không giúp được.

**Cách sửa.** `UNIQUE` constraint, rồi xử lý lỗi `23505` hoặc `INSERT ... ON CONFLICT DO NOTHING` (PostgreSQL), `MERGE` có `HOLDLOCK` (SQL Server).

### Isolation trong `@Transactional` bị bỏ qua

**Triệu chứng.** Method có `@Transactional(isolation = Isolation.SERIALIZABLE)` nhưng log của database cho thấy transaction chạy Read Committed.

**Nguyên nhân.** Method được gọi bên trong một transaction đã mở (propagation `REQUIRED` mặc định): theo tài liệu Spring, transaction tham gia sẽ lặng lẽ bỏ qua isolation, timeout và read-only của chính nó.

**Cách sửa.** Đặt isolation ở method mở transaction ngoài cùng, hoặc bật `validateExistingTransaction` trên transaction manager để Spring báo lỗi khi level không khớp.

## Câu hỏi phỏng vấn {#interview}

### 1. Kể tên các isolation level và anomaly mỗi level cho phép. Định nghĩa của chuẩn SQL thiếu gì?

**Ý chính.** Bốn level định nghĩa qua dirty read, non-repeatable read, phantom; Serializable định nghĩa bằng "tương đương một thứ tự tuần tự". Berenson (1995) chỉ ra chuẩn thiếu dirty write, lost update, read skew, write skew, và định nghĩa Snapshot Isolation, level không nằm trong bậc thang của chuẩn: chặn phantom nhưng để lọt write skew. Kết luận cho thực tế: phải biết database **cài** level thế nào, không chỉ tên của nó.

**Hỏi nối tiếp.** Serializable có nghĩa là các transaction chạy tuần tự thật không? (Không: chỉ kết quả tương đương một thứ tự tuần tự; chúng vẫn chạy song song.) Read Uncommitted trong PostgreSQL làm gì? (Chạy như Read Committed.)

### 2. Repeatable Read của PostgreSQL khác SQL Server thế nào?

**Ý chính.** PostgreSQL: Snapshot Isolation, snapshot chụp ở câu lệnh đầu tiên, không phantom, ghi đè row đã bị sửa thì lỗi `40001`. SQL Server: S lock giữ tới cuối transaction, có phantom, xung đột ghi kết thúc bằng chờ hoặc deadlock 1205. Một bên là optimistic (abort khi commit xung đột), một bên là pessimistic (chờ).

**Hỏi nối tiếp.** Cái nào chặn write skew? (SQL Server Repeatable Read chặn write skew trên row đã đọc bằng deadlock; PostgreSQL Repeatable Read không chặn.) Vì sao transaction chỉ đọc ở Repeatable Read của PostgreSQL không bao giờ lỗi serialization? (Lỗi chỉ phát sinh khi ghi hay lock row đã bị sửa.)

### 3. Bạn từng sửa lost update khi sửa invoice đồng thời. Bạn chọn cách nào, vì sao?

**Ý chính.** Nêu đúng cơ chế gây lỗi: read-modify-write trong app ở Read Committed. Liệt kê lựa chọn và tiêu chí: thao tác là phép tính trên một column thì `UPDATE` atomic; người dùng giữ form lâu thì optimistic locking với `version` (không giữ lock qua thời gian suy nghĩ, xung đột thì báo người dùng); đọc rồi ghi trong cùng request ngắn với tranh chấp cao thì `SELECT ... FOR UPDATE`; nâng level thì cần retry. Kết thúc bằng số đo hay cách kiểm chứng (test hai thread, log `version` conflict).

**Hỏi nối tiếp.** Nếu invoice có nhiều line và hai người sửa hai line khác nhau thì `version` đặt ở đâu? (Ở aggregate root `invoice`, mọi thay đổi line đều tăng version của invoice, nếu luật nghiệp vụ trải trên cả invoice như tổng tiền.) Optimistic locking có chặn write skew không? (Chỉ khi hai bên cùng ghi vào row mang `version`.)

### 4. Write skew là gì? Cho một ví dụ và cách chặn

**Ý chính.** Hai transaction đọc cùng một tập dữ liệu, mỗi bên ghi một row **khác nhau** dựa trên điều đã đọc; từng bên hợp lệ, cộng lại vi phạm luật. Không có xung đột ghi nên Snapshot Isolation không thấy. Chặn bằng: Serializable (PostgreSQL SSI) + retry; `SELECT ... FOR UPDATE` các row của luật; lock một row đại diện (materialize the conflict); constraint khi luật diễn đạt được (`EXCLUDE` cho lịch chồng nhau).

**Hỏi nối tiếp.** Nếu luật là "không có booking nào chồng giờ" thì `FOR UPDATE` có đủ không? (Không: xung đột là một row chưa tồn tại; dùng `EXCLUDE` constraint, lock row của phòng, hoặc Serializable.)

### 5. PostgreSQL cài Serializable thế nào? Nó có làm transaction chờ nhau không?

**Ý chính.** SSI: Snapshot Isolation cộng theo dõi rw-antidependency bằng predicate lock `SIReadLock`; lock này không block nên không gây deadlock. Khi phát hiện hai cạnh rw liên tiếp quanh một pivot, abort một transaction với `40001`. Có false positive, nhất là khi predicate lock bị gộp lên mức page hay relation (sequential scan luôn lock cả relation).

**Hỏi nối tiếp.** Trường hợp duy nhất Serializable chờ là gì? (`SERIALIZABLE READ ONLY DEFERRABLE`: chờ tới khi lấy được snapshot chắc chắn không dính anomaly, sau đó dữ liệu đọc được là đúng ngay và transaction không bị hủy vì lỗi serialization; hợp cho báo cáo dài.) Làm sao giảm tỉ lệ abort? (Transaction ngắn, `READ ONLY`, index để tránh seq scan, tăng `max_pred_locks_*`.)

### 6. RCSI và SNAPSHOT trong SQL Server khác nhau thế nào? Bật RCSI có rủi ro gì?

**Ý chính.** RCSI: Read Committed đọc theo version, snapshot mỗi câu lệnh, bật ở mức database, không báo update conflict, gần như không cần sửa code. SNAPSHOT: level riêng, snapshot cả transaction, phải bật `ALLOW_SNAPSHOT_ISOLATION` và chọn trong session, update conflict báo lỗi 3960. Rủi ro của RCSI: code cũ dựa vào việc reader bị writer block (đọc trạng thái rồi quyết định) giờ đọc version cũ ngay lập tức; version store trong `tempdb` lớn lên; mỗi row thêm tới 14 byte.

**Hỏi nối tiếp.** Muốn một câu lệnh cụ thể vẫn đọc bằng lock khi đã bật RCSI? (Hint `READCOMMITTEDLOCK`.) Bật RCSI có cần đóng mọi connection khác không? (Có: `ALTER DATABASE ... SET READ_COMMITTED_SNAPSHOT ON` chỉ chạy khi không còn connection nào khác vào database.)

### 7. Thiết kế cơ chế retry cho lỗi serialization trong một service Spring

**Ý chính.** Retry bọc ngoài ranh giới transaction (mỗi lần thử là một transaction mới, một snapshot mới); nhận diện bằng SQLSTATE `40001`, `40P01` trong chuỗi cause; giới hạn số lần, backoff có jitter; side effect ra ngoài đặt sau commit hoặc qua outbox; ghi metric số lần retry để thấy tranh chấp.

**Hỏi nối tiếp.** Vì sao không retry trong cùng transaction? (Transaction đã bị abort; PostgreSQL từ chối mọi câu lệnh tới khi `ROLLBACK`.) Retry có thể làm gì tệ hơn? (Thundering herd khi nhiều request cùng retry; không backoff thì tranh chấp càng tăng.)

## Tự kiểm tra {#self-check}

```quiz
q: Hai request cùng đọc `stock = 10` rồi ghi `stock = 9` (giá trị tính trong Java), cả hai ở Read Committed của PostgreSQL. Kết quả?
- Request thứ hai bị lỗi `40001`
- `stock = 9`: một update bị mất *
- `stock = 8`, vì Read Committed đánh giá lại trên version mới
- Deadlock, một request bị hủy
why: Read Committed chỉ đánh giá lại `WHERE` trên version mới; giá trị `9` là hằng số do app tính từ lần đọc cũ, nên request sau ghi đè. Viết `SET stock = stock - 1` thì mới ra 8.
q: Level nào của PostgreSQL chặn lost update nhưng vẫn để lọt write skew?
- Read Committed
- Repeatable Read *
- Serializable
- Read Uncommitted
why: Repeatable Read là Snapshot Isolation: ghi đè row đã bị sửa thì lỗi `40001`, nhưng hai transaction ghi hai row khác nhau thì không có xung đột ghi nào để phát hiện.
q: Bật `READ_COMMITTED_SNAPSHOT` trong SQL Server thay đổi điều gì?
- Mọi transaction thành Snapshot Isolation, có lỗi 3960
- Câu lệnh đọc ở Read Committed dùng version, không chờ writer; ghi vẫn lấy lock và không báo update conflict *
- Writer không còn lấy exclusive lock
- Chặn được lost update ở Read Committed
why: RCSI chỉ đổi cách đọc của Read Committed (snapshot mỗi câu lệnh). Ghi vẫn lấy lock tới cuối transaction, và Hermitage cho thấy RCSI vẫn để mất update.
q: Vì sao `SELECT ... FOR UPDATE` không chặn được hai booking chồng giờ của cùng một phòng?
- Vì `FOR UPDATE` chỉ lock khi chạy ở Serializable
- Vì xung đột nằm ở một row chưa tồn tại, không có gì để lock *
- Vì `FOR UPDATE` nhả lock sau mỗi câu lệnh
- Vì PostgreSQL không hỗ trợ row lock
why: Hai transaction cùng thấy "không có booking nào chồng giờ" rồi cùng insert. Cần `EXCLUDE` constraint, lock một row đại diện (row của phòng) hoặc Serializable.
q: Trong PostgreSQL, predicate lock `SIReadLock` của Serializable gây ra điều gì?
- Block transaction khác ghi vào vùng đã đọc
- Không block ai; chỉ dùng để phát hiện rw-antidependency rồi abort một bên *
- Gây deadlock khi hai transaction đọc cùng vùng
- Chuyển transaction sang Repeatable Read khi hết bộ nhớ
why: Tài liệu PostgreSQL nói rõ predicate lock không block nên không gây deadlock; khi thiếu bộ nhớ chúng được gộp lên mức page hay relation, làm tăng false positive chứ không đổi level.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Bài toán.** Hệ thống xếp lịch trực: mỗi ca phải còn **ít nhất một** bác sĩ trực. Bác sĩ bấm "xin nghỉ", service kiểm tra số người đang trực của ca, còn từ hai người trở lên thì cho nghỉ. Một hôm Alice và Bob, hai người trực duy nhất của ca 1, bấm gần như cùng lúc; cả hai được duyệt và ca 1 không còn ai.

Kết quả trong timeline là hành vi tài liệu PostgreSQL mô tả, cùng dạng với kịch bản write skew (G2-item) của Hermitage; Bài tập 1 yêu cầu bạn tự chạy lại bằng hai cửa sổ `psql`.

### Dữ liệu và code ban đầu

```sql
CREATE TABLE shift (
  id   int  PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE on_call (
  shift_id int     NOT NULL REFERENCES shift (id),
  doctor   text    NOT NULL,
  on_call  boolean NOT NULL,
  PRIMARY KEY (shift_id, doctor)
);
INSERT INTO shift VALUES (1, 'night 2026-11-20');
INSERT INTO on_call VALUES (1, 'alice', true), (1, 'bob', true);

-- what the service runs for one doctor
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT count(*) FROM on_call WHERE shift_id = 1 AND on_call;   -- app: proceed if >= 2
UPDATE on_call SET on_call = false WHERE shift_id = 1 AND doctor = 'alice';
COMMIT;
```

### Tái hiện

```text
     A: alice goes off call (REPEATABLE READ)  B: bob goes off call (REPEATABLE READ)
t1   BEGIN ISOLATION LEVEL REPEATABLE READ;    BEGIN ISOLATION LEVEL REPEATABLE READ;
t2   SELECT count(*) ... AND on_call;
       -> 2    (app: allowed)
t3                                             SELECT count(*) ... AND on_call;
                                                 -> 2    (app: allowed)
t4   UPDATE on_call SET on_call = false
       WHERE shift_id = 1 AND doctor = 'alice';
t5                                             UPDATE on_call SET on_call = false
                                                 WHERE shift_id = 1 AND doctor = 'bob';
                                                 (no wait: a different row)
t6   COMMIT;
t7                                             COMMIT;   (succeeds)
     SELECT count(*) FROM on_call WHERE shift_id = 1 AND on_call;  -> 0
```

**Phân tích.** A và B ghi hai row khác nhau, nên không có write-write conflict: Repeatable Read không có gì để báo. Mỗi bên đọc từ snapshot không chứa thay đổi của bên kia: A đọc row của Bob mà B ghi (`A -rw-> B`), B đọc row của Alice mà A ghi (`B -rw-> A`). Hai cạnh tạo thành vòng, không thứ tự tuần tự nào cho ra kết quả 0 người trực. Ở Read Committed kết quả giống hệt: lúc mỗi bên đếm, bên kia chưa commit.

### Cách sửa 1: Serializable và retry

Giữ nguyên SQL, đổi level thành `SERIALIZABLE`. Cùng timeline, PostgreSQL phát hiện vòng rw-antidependency; theo tài liệu và kịch bản Hermitage, A commit được còn B nhận lỗi khi commit:

```text
t7                                             COMMIT;
                                                 ERROR:  could not serialize access due to
                                                 read/write dependencies among transactions
                                                 (SQLSTATE 40001)
t8                                             ROLLBACK;  -- then retry from BEGIN
t9                                             SELECT count(*) ... -> 1   (app: refused)
```

Tùy thời điểm phát hiện, lỗi có thể đến ở câu `UPDATE` thay vì `COMMIT`; code retry phải xử lý được cả hai. Retry đặt ngoài ranh giới transaction và nhận diện bằng SQLSTATE:

```java
public void goOffCall(int shiftId, String doctor) {
    for (int attempt = 1; ; attempt++) {
        try {
            serializableTx.executeWithoutResult(status -> doGoOffCall(shiftId, doctor));
            return;
        } catch (RuntimeException e) {
            if (!isSerializationFailure(e) || attempt == 5) throw e;
            sleepWithJitter(attempt);              // e.g. 20ms * 2^attempt, randomized
        }
    }
}

static boolean isSerializationFailure(Throwable e) {
    for (Throwable t = e; t != null; t = t.getCause())
        if (t instanceof SQLException sql
                && ("40001".equals(sql.getSQLState()) || "40P01".equals(sql.getSQLState())))
            return true;
    return false;
}
```

`serializableTx` là một `TransactionTemplate` đặt `setIsolationLevel(TransactionDefinition.ISOLATION_SERIALIZABLE)`; mỗi lần gọi `executeWithoutResult` là một transaction mới với snapshot mới.

### Cách sửa 2: lock các row của luật

Ở Read Committed, đọc bằng `FOR UPDATE` thay vì `count(*)`. PostgreSQL không cho locking clause đi cùng aggregate, nên lấy danh sách row rồi đếm ở app:

```sql
BEGIN;
SELECT doctor FROM on_call WHERE shift_id = 1 AND on_call FOR UPDATE;
-- app: proceed only if at least 2 rows came back
UPDATE on_call SET on_call = false WHERE shift_id = 1 AND doctor = 'alice';
COMMIT;
```

```text
     A (READ COMMITTED)                        B (READ COMMITTED)
t1   BEGIN;                                    BEGIN;
t2   SELECT doctor ... FOR UPDATE;
       -> alice, bob   (both rows locked)
t3                                             SELECT doctor ... FOR UPDATE;
                                                 (waits for A's row locks)
t4   UPDATE ... doctor = 'alice';
t5   COMMIT;
t6                                               (unblocked; WHERE re-checked on the
                                                  new versions: alice no longer matches)
                                                 -> bob
                                                 (app: only 1 left, refused)
t7                                             ROLLBACK;
```

Ở t6, Read Committed đánh giá lại điều kiện `on_call` trên version mới của row Alice nên B chỉ còn thấy Bob. Nếu B chạy Repeatable Read, ở t6 B nhận `could not serialize access due to concurrent update` thay vì kết quả mới, và phải retry.

### Cách sửa 3: lock một row đại diện

Cách 2 chỉ đúng khi mọi row liên quan đã tồn tại. Nếu thao tác khác có thể **thêm** bác sĩ vào ca hay xóa khỏi ca, lock row của chính ca trực để mọi thay đổi trên ca đó đi qua một điểm:

```sql
BEGIN;
SELECT id FROM shift WHERE id = 1 FOR UPDATE;    -- every change to shift 1 queues here
SELECT count(*) FROM on_call WHERE shift_id = 1 AND on_call;
UPDATE on_call SET on_call = false WHERE shift_id = 1 AND doctor = 'alice';
COMMIT;
```

Đây là kỹ thuật **materialize the conflict**: biến xung đột trên một predicate thành xung đột trên một row cụ thể. Điều kiện để đúng: **mọi** đường ghi vào `on_call` của ca đều lấy lock này trước.

Cách này phải chạy ở **Read Committed**. Ở Repeatable Read, snapshot đã chụp ngay ở câu `SELECT ... FOR UPDATE` đầu tiên, trước khi lock được cấp; A chỉ lock chứ không sửa row `shift` nên B không bị lỗi, và câu `count(*)` của B vẫn đọc snapshot cũ, thấy 2 người trực. Tài liệu PostgreSQL (mục 13.4.2) cảnh báo đúng trường hợp này: ở Repeatable Read, lock lấy sau khi snapshot đã chụp không bảo vệ được những gì snapshot không thấy.

### Chọn cách nào

| Tiêu chí | Serializable + retry | `FOR UPDATE` các row | Lock row `shift` |
| --- | --- | --- | --- |
| Đúng khi có insert row mới | có | không | có, nếu mọi đường ghi đều lock |
| Phụ thuộc kỷ luật của mọi đường ghi | có (mọi writer phải Serializable) | có | có |
| Khi tranh chấp cao | retry nhiều lần | chờ theo hàng | chờ theo hàng |
| Code thêm | lớp retry chung | ít | ít |

Với một service đã có lớp retry chung, Serializable là cách ít phải suy nghĩ nhất cho các luật trên nhiều row. Với luật nóng, ít transaction và đường ghi rõ ràng, lock row đại diện cho hành vi dễ đoán hơn.

## Bài tập {#exercises}

### Bài 1: tự chạy các timeline

Chạy PostgreSQL bản bất kỳ từ 13 trở lên (ví dụ `docker run -d --name pg-iso -e POSTGRES_PASSWORD=x postgres:17`), mở hai session bằng `docker exec -it pg-iso psql -U postgres`. Chạy lại bốn timeline của bài: non-repeatable read, lost update, phantom, write skew; mỗi timeline ở Read Committed, Repeatable Read và Serializable.

**Làm đúng là.** Bạn có một bảng 4 × 3 ghi kết quả thật (giá trị cuối, lỗi nếu có, câu lệnh nào bị chờ), khớp bảng tổng hợp trong bài; với ô nào không khớp, bạn chỉ ra được vì sao (thường do thứ tự câu lệnh khác timeline).

### Bài 2: tìm lỗi trong service

```java
@Transactional
public void addPayment(long invoiceId, BigDecimal amount) {
    Invoice inv = invoiceRepository.findById(invoiceId).orElseThrow();
    BigDecimal paid = inv.getPaidAmount().add(amount);
    if (paid.compareTo(inv.getTotal()) > 0) throw new OverpaymentException();
    inv.setPaidAmount(paid);
}
```

Hai khoản thanh toán của cùng invoice đến cùng lúc. Chỉ ra anomaly nào xảy ra ở Read Committed, hậu quả với số liệu cụ thể (total 1000, đã trả 600, hai khoản 300 và 300), và đưa ra hai cách sửa.

**Làm đúng là.** Gọi đúng tên lost update (và hệ quả: vượt kiểm tra overpayment), tính ra paid cuối cùng là 900 thay vì phát hiện 1200 vượt total; hai cách sửa hợp lệ, ví dụ `@Version` trên `Invoice`, hoặc `UPDATE invoice SET paid_amount = paid_amount + :a WHERE id = :id AND paid_amount + :a <= total` rồi kiểm tra số row bị ảnh hưởng.

### Bài 3: chọn level cho từng tình huống

Với mỗi tình huống, chọn cơ chế (level, lock, constraint) cho PostgreSQL và cho SQL Server: (a) báo cáo cuối ngày gồm 12 query phải khớp số với nhau; (b) không cho hai lô hàng cùng đặt một container trong cùng khoảng thời gian; (c) tổng công nợ chưa thanh toán của một customer không vượt hạn mức, công nợ là nhiều invoice; (d) đếm lượt xem trang.

**Làm đúng là.** (a) `REPEATABLE READ READ ONLY` hoặc `SNAPSHOT`; (b) `EXCLUDE` constraint trên khoảng thời gian (PostgreSQL), lock row container hoặc Serializable (SQL Server); (c) lock row customer hoặc Serializable + retry, giải thích vì sao Repeatable Read không đủ; (d) `UPDATE` atomic hoặc gom theo lô, không cần level cao. Mỗi lựa chọn có một câu lý do.

### Bài 4: bật RCSI an toàn

Một hệ SQL Server có nhiều blocking giữa màn hình list và nhập liệu. Viết kế hoạch bật RCSI: câu lệnh, điều kiện chạy, những đoạn code nào cần rà lại, theo dõi gì sau khi bật.

**Làm đúng là.** Có `ALTER DATABASE ... SET READ_COMMITTED_SNAPSHOT ON` và lưu ý cần không còn connection khác; liệt kê loại code cần rà (đọc trạng thái rồi quyết định ghi dựa vào việc bị block, queue tự chế bằng table); kế hoạch theo dõi dung lượng version store trong `tempdb` và transaction chạy lâu; phương án dùng `READCOMMITTEDLOCK` cho câu lệnh cần đọc bằng lock.

## Tài liệu tham khảo {#references}

- PostgreSQL Documentation, Chapter 13 "Concurrency Control", mục 13.2 "Transaction Isolation" (bảng 13.1, các level và thông báo lỗi): [postgresql.org/docs/current/transaction-iso.html](https://www.postgresql.org/docs/current/transaction-iso.html)
- PostgreSQL Documentation, mục 13.4 "Data Consistency Checks at the Application Level" (Serializable cho luật nghiệp vụ, lock tường minh, cảnh báo về hot standby): [postgresql.org/docs/current/applevel-consistency.html](https://www.postgresql.org/docs/current/applevel-consistency.html)
- PostgreSQL Documentation, mục 13.5 "Serialization Failure Handling" (SQLSTATE nào nên retry): [postgresql.org/docs/current/mvcc-serialization-failure-handling.html](https://www.postgresql.org/docs/current/mvcc-serialization-failure-handling.html)
- Microsoft Learn, "SET TRANSACTION ISOLATION LEVEL (Transact-SQL)": [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/t-sql/statements/set-transaction-isolation-level-transact-sql)
- Microsoft Learn, "Transaction locking and row versioning guide" (concurrency effects, bảng level, RCSI và SNAPSHOT, chi phí 14 byte mỗi row): [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide)
- Berenson, Bernstein, Gray, Melton, O'Neil, O'Neil, "A Critique of ANSI SQL Isolation Levels", SIGMOD 1995: [arxiv.org/abs/cs/0701157](https://arxiv.org/abs/cs/0701157)
- Ports, Grittner, "Serializable Snapshot Isolation in PostgreSQL", VLDB 2012: [arxiv.org/abs/1208.4179](https://arxiv.org/abs/1208.4179)
- PostgreSQL wiki, "SSI" (các ví dụ write skew: Black and White, Overdraft Protection, Deposit Report): [wiki.postgresql.org/wiki/SSI](https://wiki.postgresql.org/wiki/SSI)
- Hermitage, kịch bản hai session cho từng anomaly trên PostgreSQL, SQL Server, MySQL: [github.com/ept/hermitage](https://github.com/ept/hermitage)
- Jepsen, "Consistency Models" (bản đồ các level và quan hệ giữa chúng): [jepsen.io/consistency](https://jepsen.io/consistency)
- Martin Kleppmann, "Designing Data-Intensive Applications", chương 7 "Transactions" (lost update, write skew, phantom, SSI).
- Spring Framework Reference, "Transaction Propagation" (transaction tham gia bỏ qua isolation của chính nó): [docs.spring.io](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html)
