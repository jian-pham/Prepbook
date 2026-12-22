# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Báo cáo nào cũng hỏi "mỗi X có bao nhiêu, tổng bao nhiêu": doanh thu mỗi customer, số invoice mỗi tháng, customer nào còn nợ trên một ngưỡng. `GROUP BY` gom các row thành nhóm, mỗi nhóm ra **một row**; aggregate function tính một giá trị từ mọi row của nhóm; `HAVING` lọc nhóm.

Định nghĩa dùng suốt bài:

- **Grouping expression**: các biểu thức trong `GROUP BY`. Hai row cùng nhóm khi mọi grouping expression của chúng bằng nhau theo nghĩa **not distinct**: các NULL được coi là bằng nhau, nên mọi row có `paid_on` NULL vào chung một nhóm, dù `NULL = NULL` là UNKNOWN.
- **Aggregate function**: hàm biến một multiset giá trị thành một giá trị: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `string_agg` / `STRING_AGG`... Mọi aggregate trừ `COUNT(*)` **bỏ qua NULL**.
- **Grouped query**: query có `GROUP BY`, hoặc có aggregate, hoặc có `HAVING`. Không có `GROUP BY` thì cả input là **một nhóm**.
- **Single-value rule**: trong grouped query, mỗi biểu thức của `SELECT`, `HAVING`, `ORDER BY` phải có đúng một giá trị mỗi nhóm: một grouping expression, một aggregate, một hằng số, hoặc một column **phụ thuộc hàm** (functional dependency) vào các grouping column. PostgreSQL chỉ nhận ra trường hợp phụ thuộc hàm khi các grouping column chứa primary key của table có column đó.
- **Thứ tự xử lý logic**: thứ tự các mệnh đề được định nghĩa, khác thứ tự viết. Nó quyết định mệnh đề nào "nhìn thấy" gì:

| Bước | Mệnh đề | Làm gì | Hệ quả |
| --- | --- | --- | --- |
| 1 | `FROM` / `JOIN` / `ON` | Tạo tập row đầu vào | Fan-out của join xảy ra ở đây, trước mọi aggregate |
| 2 | `WHERE` | Lọc **row** | Không dùng được aggregate, không dùng được alias của `SELECT` |
| 3 | `GROUP BY` | Chia row thành nhóm | Từ đây mỗi nhóm là một row |
| 4 | aggregate | Tính `COUNT`, `SUM`... cho từng nhóm | |
| 5 | `HAVING` | Lọc **nhóm** | Dùng được aggregate |
| 6 | window function | Tính trên các row đã gộp | Không lọc được bằng `WHERE` hay `HAVING` |
| 7 | `SELECT` | Tính biểu thức, đặt alias | Alias có từ bước này |
| 8 | `DISTINCT` | Bỏ row trùng | |
| 9 | `ORDER BY` | Sắp xếp | Dùng được alias |
| 10 | `LIMIT` / `OFFSET` / `FETCH` / `TOP` | Cắt kết quả | |

Đây là thứ tự **logic**: optimizer chạy theo cách khác miễn kết quả giống (đẩy điều kiện xuống sớm, gộp trước khi join). Tài liệu `SELECT` của SQL Server ghi rõ thứ tự này và cảnh báo rằng trong vài trường hợp hiếm, một phép `CONVERT` trong `SELECT` có thể chạy trước `WHERE`.

### Schema dùng suốt bài

Mọi query và bảng kết quả đã chạy thật trên SQLite 3.53; chỗ nào là cú pháp hay hành vi riêng của PostgreSQL / SQL Server thì ghi rõ.

```sql
CREATE TABLE customer (
  id      INTEGER PRIMARY KEY,
  name    TEXT    NOT NULL,
  country TEXT    NOT NULL
);
CREATE TABLE invoice (
  id          INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customer (id),
  issued_on   TEXT    NOT NULL,      -- DATE in PostgreSQL / SQL Server
  currency    TEXT    NOT NULL,
  amount      INTEGER NOT NULL,
  paid_on     TEXT                   -- NULL: not paid yet
);
INSERT INTO customer VALUES
  (1, 'Acme Logistics', 'VN'), (2, 'Blue Ocean', 'SG'),
  (3, 'Cargo Hub', 'VN'),      (4, 'Delta Trade', 'JP');
INSERT INTO invoice VALUES
  (101, 1, '2026-01-05', 'USD', 1000, '2026-01-25'),
  (102, 1, '2026-01-20', 'USD',  500, NULL),
  (103, 2, '2026-01-20', 'USD',  700, '2026-02-01'),
  (104, 1, '2026-02-03', 'EUR',  300, '2026-02-20'),
  (105, 3, '2026-02-10', 'USD', 1200, NULL),
  (106, 2, '2026-02-10', 'USD',  700, '2026-03-05'),
  (107, 3, '2026-03-01', 'USD',  400, NULL),
  (108, 1, '2026-03-15', 'USD', 1000, NULL),
  (109, 2, '2026-02-10', 'USD',  700, '2026-03-05');
```

Đặc điểm cố ý: Delta Trade không có invoice; Acme Logistics có một invoice EUR; 106 và 109 giống hệt nhau (cùng customer, ngày, số tiền) và đều đã được trả: nghi là nhập trùng rồi thu tiền hai lần.

## Cơ chế hoạt động {#mechanism}

### Đi từng bước một query

```sql
SELECT customer_id, COUNT(*) AS invoices, SUM(amount) AS usd_total
FROM invoice
WHERE currency = 'USD'
GROUP BY customer_id
HAVING COUNT(*) >= 3
ORDER BY usd_total DESC;
```

```text
step      rows / groups   what happened
FROM      9 rows          all invoices
WHERE     8 rows          104 (EUR) removed before grouping
GROUP BY  3 groups        customer 1: 101 102 108 | 2: 103 106 109 | 3: 105 107
HAVING    2 groups        customer 3 has COUNT(*) = 2, removed
SELECT    2 rows          (1, 3, 2500), (2, 3, 2100)
ORDER BY  2 rows          2500 first
```

| customer_id | invoices | usd_total |
| --- | --- | --- |
| 1 | 3 | 2500 |
| 2 | 3 | 2100 |

`WHERE currency = 'USD'` không dùng aggregate nên đặt ở `WHERE`: row bị loại trước khi gộp, engine gộp ít row hơn và có thể dùng index. Viết `HAVING currency = 'USD'` là sai về nghĩa (xem mục Single-value rule) chứ không chỉ chậm hơn.

### Aggregate và NULL

| Biểu thức | Đếm / tính trên | Kết quả trên 9 invoice |
| --- | --- | --- |
| `COUNT(*)` | mọi row | 9 |
| `COUNT(paid_on)` | row có `paid_on` khác NULL | 5 |
| `COUNT(DISTINCT customer_id)` | giá trị khác nhau, khác NULL | 3 |
| `COUNT(DISTINCT paid_on)` | các ngày trả khác nhau | 4 (106 và 109 cùng ngày) |

`COUNT(1)` cho cùng kết quả với `COUNT(*)`: `1` không bao giờ NULL. Không có lý do dùng `COUNT(1)` vì tốc độ: SQL Server cho hai cách cùng một plan; trên PostgreSQL `COUNT(*)` là bản không đối số, còn `COUNT(1)` vẫn kiểm tra đối số từng row, nên nếu có khác thì `COUNT(*)` nhanh hơn.

`AVG` chia cho số giá trị khác NULL, không chia cho số row. Số ngày trung bình từ lúc phát hành tới lúc trả (SQLite tính ngày bằng `julianday`; PostgreSQL trừ hai `date` ra số ngày, SQL Server dùng `DATEDIFF(day, issued_on, paid_on)`):

| Biểu thức | Kết quả |
| --- | --- |
| `AVG(julianday(paid_on) - julianday(issued_on))` | 19: trung bình của 5 invoice đã trả (20, 17, 12, 23, 23) |
| `SUM(...) / COUNT(*)` | 10.56: chia tổng 95 cho cả 9 row, sai |

**Input rỗng.** Grouped query **không có** `GROUP BY` luôn trả về đúng một row, kể cả khi `WHERE` loại hết; có `GROUP BY` thì input rỗng cho 0 row:

```sql
SELECT COUNT(*) AS n, SUM(amount) AS total, MAX(amount) AS biggest
FROM invoice WHERE customer_id = 4;
-- 1 row: n = 0, total = NULL, biggest = NULL

SELECT customer_id, COUNT(*) AS n, SUM(amount) AS total
FROM invoice WHERE customer_id = 4
GROUP BY customer_id;
-- 0 rows
```

`SUM` của tập rỗng là NULL, không phải 0: code Java đọc nó vào `long` nguyên thủy sẽ gặp `NullPointerException` hoặc 0 tùy driver và mapper. Viết `COALESCE(SUM(amount), 0)` khi nghiệp vụ muốn 0.

`HAVING` không có `GROUP BY` coi cả input là một nhóm: `SELECT COUNT(*) FROM invoice HAVING COUNT(*) > 100` trả về 0 row, không phải một row có số 9.

### Single-value rule và functional dependency

```sql
SELECT customer_id, issued_on, SUM(amount) AS total
FROM invoice
GROUP BY customer_id;
```

Nhóm của customer 1 có bốn `issued_on` khác nhau; query không nói lấy cái nào. Mỗi engine xử lý khác nhau:

| Engine | Kết quả |
| --- | --- |
| PostgreSQL | Lỗi: `column "invoice.issued_on" must appear in the GROUP BY clause or be used in an aggregate function` |
| SQL Server | Lỗi 8120: `Column 'invoice.issued_on' is invalid in the select list because it is not contained in either an aggregate function or the GROUP BY clause.` |
| MySQL / MariaDB, `ONLY_FULL_GROUP_BY` bật | Lỗi tương tự (MySQL bật mặc định từ 5.7) |
| MySQL / MariaDB tắt chế độ đó, SQLite | Chạy, lấy `issued_on` của một row bất kỳ trong nhóm |

Engine dễ dãi nguy hiểm hơn engine báo lỗi. Query sau định tính tổng USD của mỗi customer nhưng đặt điều kiện ở `HAVING`:

```sql
SELECT customer_id, SUM(amount) AS usd_total
FROM invoice
GROUP BY customer_id
HAVING currency = 'USD';
```

PostgreSQL và SQL Server từ chối. SQLite chạy và trả về customer 1 với `usd_total = 2800`: `HAVING` kiểm tra `currency` của **một row đại diện** của nhóm (ở đây là row USD), rồi giữ cả nhóm, nên 300 EUR bị cộng vào tổng "USD". Đặt điều kiện vào `WHERE` thì ra đúng 2500.

Phụ thuộc hàm làm query gọn hơn trên PostgreSQL: `customer.id` là PK nên `customer.name` phụ thuộc hàm vào nó, và query sau hợp lệ.

```sql
-- PostgreSQL: valid, c.name is functionally dependent on the PK c.id
-- SQL Server: error 8120, write GROUP BY c.id, c.name
SELECT c.id, c.name, COUNT(i.id) AS invoices
FROM customer c
LEFT JOIN invoice i ON i.customer_id = c.id
GROUP BY c.id;
```

PostgreSQL chỉ suy ra phụ thuộc hàm từ **primary key** (không từ `UNIQUE`). Code cần chạy trên cả hai engine thì liệt kê đủ column trong `GROUP BY`; thêm column phụ thuộc hàm vào `GROUP BY` không đổi số nhóm.

PostgreSQL còn cho `GROUP BY` dùng tên alias hay số thứ tự của column trong `SELECT` (`GROUP BY 1`, `GROUP BY month`), là phần mở rộng ngoài chuẩn; khi một tên vừa là column đầu vào vừa là alias, `GROUP BY` hiểu là column đầu vào. SQL Server không cho dùng alias trong `GROUP BY`: lặp lại cả biểu thức. Không engine nào trong hai engine này cho dùng alias trong `WHERE` hay `HAVING` (SQLite và MySQL thì cho, nên query chạy được trên máy dev SQLite chưa chắc chạy được trên PostgreSQL).

### Conditional aggregation: FILTER và CASE

Muốn nhiều chỉ số với điều kiện khác nhau trong **một lần đọc** table (pivot): đặt điều kiện vào trong aggregate thay vì viết nhiều query.

```sql
SELECT customer_id,
       COUNT(*)                                        AS invoices,
       SUM(amount) FILTER (WHERE currency = 'USD')     AS usd,
       SUM(CASE WHEN currency = 'EUR' THEN amount END) AS eur,
       COUNT(*) FILTER (WHERE paid_on IS NULL)         AS unpaid
FROM invoice
GROUP BY customer_id
ORDER BY customer_id;
```

| customer_id | invoices | usd | eur | unpaid |
| --- | --- | --- | --- | --- |
| 1 | 4 | 2500 | 300 | 2 |
| 2 | 3 | 2100 | NULL | 0 |
| 3 | 2 | 1600 | NULL | 2 |

- `FILTER (WHERE ...)` là cú pháp chuẩn SQL, có trên PostgreSQL và SQLite; **SQL Server không có**, viết bằng `CASE`.
- `CASE WHEN ... THEN amount END` không có `ELSE` cho NULL ở row không thỏa, và `SUM` bỏ qua NULL. Nhóm không có row nào thỏa thì kết quả là NULL (cột `eur` của customer 2); muốn 0 thì `ELSE 0` hoặc `COALESCE`.
- Đếm có điều kiện: `COUNT(CASE WHEN paid_on IS NULL THEN 1 END)` hoặc `SUM(CASE WHEN paid_on IS NULL THEN 1 ELSE 0 END)`. Viết `COUNT(CASE WHEN ... THEN 1 ELSE 0 END)` là sai: 0 không phải NULL nên mọi row đều được đếm.

### GROUPING SETS, ROLLUP, CUBE

Báo cáo cần cả dòng chi tiết lẫn dòng tổng: `GROUPING SETS` tính nhiều kiểu gộp trong một query, tương đương `UNION ALL` của các `GROUP BY` riêng. `ROLLUP (a, b)` là `GROUPING SETS ((a, b), (a), ())`; `CUBE (a, b)` là mọi tổ hợp. Có trên PostgreSQL và SQL Server, SQLite không có.

```sql
-- PostgreSQL / SQL Server: detail per currency and month, plus a subtotal per currency.
-- No grand total row: adding USD to EUR has no meaning.
SELECT currency,
       date_trunc('month', issued_on) AS month,      -- SQL Server 2022+: DATETRUNC(month, issued_on)
       COUNT(*)    AS invoices,
       SUM(amount) AS total,
       GROUPING(date_trunc('month', issued_on)) AS is_subtotal
FROM invoice
GROUP BY GROUPING SETS ((currency, date_trunc('month', issued_on)), (currency))
ORDER BY currency, is_subtotal, month;
```

Kết quả dưới đây tính bằng query `UNION ALL` tương đương chạy trên SQLite (tháng ghi dạng `YYYY-MM` cho gọn):

| currency | month | invoices | total | is_subtotal |
| --- | --- | --- | --- | --- |
| EUR | 2026-02 | 1 | 300 | 0 |
| EUR | NULL | 1 | 300 | 1 |
| USD | 2026-01 | 3 | 2200 | 0 |
| USD | 2026-02 | 3 | 2600 | 0 |
| USD | 2026-03 | 2 | 1400 | 0 |
| USD | NULL | 8 | 6200 | 1 |

`GROUPING(expr)` trả về 1 khi `expr` đã bị gộp đi ở row đó. Dùng nó để phân biệt row tổng với row có giá trị NULL thật; chỉ nhìn `month IS NULL` là nhầm khi chính dữ liệu có tháng NULL. `ROLLUP (currency, month)` sẽ thêm một row tổng của mọi currency: đó là lý do ở đây chọn `GROUPING SETS` có chủ đích.

### Engine chạy GROUP BY thế nào

| Cách | PostgreSQL | SQL Server | Cần gì | Hợp khi |
| --- | --- | --- | --- | --- |
| Hash | `HashAggregate` | `Hash Match (Aggregate)` | Bộ nhớ cho một entry mỗi nhóm | Nhiều row, input chưa sort, số nhóm vừa bộ nhớ |
| Sort rồi gộp | `GroupAggregate` (sau `Sort` hoặc đọc theo index) | `Stream Aggregate` | Input đã sort theo grouping key | Có index theo grouping key, hoặc kết quả cần `ORDER BY` theo key đó |
| Song song | `Partial ...Aggregate` dưới `Gather`, rồi `Finalize ...Aggregate` | Parallel plan với partial aggregate | Aggregate tách được (`SUM`, `COUNT`) | Table lớn |

- Hash aggregate của PostgreSQL 13+ có thể **spill ra disk** khi bảng hash vượt `work_mem × hash_mem_multiplier`; trước bản 13, bảng hash có thể phình quá giới hạn nếu planner ước lượng sai số nhóm.
- Index `(customer_id)` cho phép đọc invoice theo thứ tự `customer_id` và gộp liền (stream), không cần bộ nhớ cho cả bảng hash. Index `(customer_id, amount)` còn là covering index cho `SUM(amount) ... GROUP BY customer_id`.
- `COUNT(DISTINCT x)` phải nhớ hoặc sort mọi giá trị khác nhau của `x` trong mỗi nhóm; trên dữ liệu lớn nó thường là phần đắt nhất của query.

## Khi nào dùng, khi nào không {#when}

| Cần | Dùng | Không dùng |
| --- | --- | --- |
| Một row mỗi nhóm với số tổng hợp | `GROUP BY` | `DISTINCT` + correlated subquery cho từng số |
| Giữ chi tiết từng row kèm tổng / hạng của nhóm | Window function (`SUM(...) OVER (PARTITION BY ...)`) | `GROUP BY` rồi join ngược lại table gốc |
| Nhóm thỏa điều kiện trên số tổng hợp | `HAVING` | Bọc subquery chỉ để lọc theo `COUNT` |
| Lọc row theo điều kiện không có aggregate | `WHERE` | `HAVING` |
| Danh sách giá trị khác nhau | `SELECT DISTINCT col` hoặc `GROUP BY col` (cùng plan) | |
| Nhiều chỉ số có điều kiện trong một lần đọc | `FILTER` / `CASE` trong aggregate | Một query cho mỗi chỉ số |
| Dòng chi tiết và dòng tổng | `GROUPING SETS` / `ROLLUP` | Cộng tổng trong Java |
| Tìm duplicate | `GROUP BY key HAVING COUNT(*) > 1` | Self join từng cặp |
| "Có tồn tại không" | `EXISTS` | `COUNT(*) > 0` (đếm hết trong khi chỉ cần row đầu tiên) |

Dashboard đọc liên tục các con số gộp trên table hàng chục triệu row: cân nhắc table tổng hợp theo ngày cập nhật bằng job, hoặc materialized view, thay vì `GROUP BY` lại toàn bộ mỗi lần mở trang (xem mục Normalization).

## Đánh đổi và giới hạn {#tradeoffs}

- **Lọc sớm.** Mọi điều kiện không cần aggregate đặt ở `WHERE`. Optimizer của PostgreSQL có đẩy điều kiện chỉ dùng grouping column từ `HAVING` xuống `WHERE`, nhưng đừng dựa vào nó để viết query khó đọc.
- **Gộp trước, join sau.** Join làm số row tăng theo fan-out rồi mới gộp; gộp từng nhánh trong subquery trước khi join vừa đúng (không nhân tiền) vừa ít row hơn.
- **Bộ nhớ.** Hash aggregate tốn bộ nhớ theo số nhóm, không theo số row: gộp 100 triệu invoice thành 50 customer rất rẻ, gộp thành 50 triệu `(customer_id, ngày)` thì cần bộ nhớ lớn hoặc spill ra disk. Mỗi node hash hay sort trong plan PostgreSQL được cấp tới `work_mem` (hash thì nhân thêm `hash_mem_multiplier`), nên tăng `work_mem` toàn server là cách sửa nguy hiểm.
- **COUNT(DISTINCT) gần đúng.** SQL Server 2019+ có `APPROX_COUNT_DISTINCT` (thuật toán HyperLogLog, sai số nhỏ, bộ nhớ ít hơn nhiều); PostgreSQL cần extension. Dùng cho dashboard, không dùng cho số liệu kế toán.
- **Kiểu kết quả trên SQL Server.** `COUNT` trả về `int`, tràn khi vượt 2 147 483 647 row: dùng `COUNT_BIG`. `SUM` của column `int` trả về `int`, tràn khi tổng vượt giới hạn đó (tiền lưu bằng cent trong `int` rất dễ chạm): ép sang `bigint` hay `decimal` trước khi cộng. `AVG` của `int` trả về `int` (chặt phần thập phân); PostgreSQL trả `numeric` cho `AVG(integer)`.
- **Tiền nhiều currency.** `SUM(amount)` qua nhiều currency là một con số vô nghĩa. Group theo currency, hoặc quy đổi theo tỷ giá có ngày hiệu lực trước khi cộng.

## Lỗi thường gặp {#pitfalls}

### Đếm thiếu vì COUNT(col)

**Triệu chứng.** Số invoice trên báo cáo ít hơn số đếm tay.

**Nguyên nhân.** `COUNT(paid_on)` hay `COUNT(col_nullable)` không đếm NULL.

**Cách sửa.** Đếm row thì `COUNT(*)`; đếm row thỏa điều kiện thì `COUNT(*) FILTER (WHERE ...)` hoặc `COUNT(CASE WHEN ... THEN 1 END)`. Chỉ dùng `COUNT(col)` khi đúng ý là "số giá trị khác NULL".

### COUNT(*) sau LEFT JOIN cho 1 thay vì 0

**Triệu chứng.** Delta Trade không có invoice nào nhưng báo cáo ghi 1 invoice.

**Nguyên nhân.** `LEFT JOIN` sinh một row điền NULL cho customer không khớp, và `COUNT(*)` đếm row đó.

**Cách sửa.** Đếm column không thể NULL của table bên phải: `COUNT(i.id)`. Trên dữ liệu mẫu: `COUNT(*) = 1`, `COUNT(i.id) = 0`.

### Tiền bị nhân sau join

**Triệu chứng.** `SUM(payment.amount)` lớn hơn tổng đã thu.

**Nguyên nhân.** Join với một nhánh 1-n khác (invoice line) trước khi gộp: mỗi payment lặp theo số line.

**Cách sửa.** Gộp từng nhánh về một row mỗi key rồi mới join (ví dụ đầy đủ ở mục Join).

### Engine dễ dãi trả về số sai thay vì báo lỗi

**Triệu chứng.** Query chạy trên MySQL (tắt `ONLY_FULL_GROUP_BY`) hay SQLite cho số khác PostgreSQL, hoặc khác giữa hai lần chạy.

**Nguyên nhân.** Column không group và không aggregate trong `SELECT` / `HAVING`: engine lấy giá trị của một row bất kỳ trong nhóm.

**Cách sửa.** Bật `ONLY_FULL_GROUP_BY`; đưa column vào `GROUP BY` hay một aggregate; điều kiện trên từng row đặt ở `WHERE`. Test query trên đúng engine của production.

### Ngày bị cắt sai time zone

**Triệu chứng.** Doanh thu ngày 1 của tháng lệch so với kế toán; invoice phát hành lúc 6 giờ sáng giờ Việt Nam bị tính vào ngày hôm trước.

**Nguyên nhân.** Group theo `date_trunc('day', created_at)` trên `timestamptz` với session time zone là UTC (hoặc `CAST(created_at AS date)` trên giá trị lưu theo UTC).

**Cách sửa.** Đổi về time zone nghiệp vụ trước khi cắt: `date_trunc('day', created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')` (PostgreSQL), `CAST(created_at AT TIME ZONE 'SE Asia Standard Time' AS date)` trên `datetimeoffset` (SQL Server); hoặc lưu sẵn column `business_date`.

### Tràn số trên SQL Server

**Triệu chứng.** `Arithmetic overflow error converting expression to data type int` ở báo cáo năm, dù từng row đều nhỏ.

**Nguyên nhân.** `SUM` trên column `int` trả về `int`; `COUNT` trả về `int`.

**Cách sửa.** `SUM(CAST(amount AS bigint))`, `COUNT_BIG(*)`; tiền thì dùng `decimal(19, 4)` ngay từ schema.

## Câu hỏi phỏng vấn {#interview}

### 1. Thứ tự xử lý logic của SELECT là gì, và vì sao không dùng alias trong WHERE?

**Ý chính.** `FROM`/`JOIN` → `WHERE` → `GROUP BY` → aggregate → `HAVING` → window function → `SELECT` → `DISTINCT` → `ORDER BY` → `LIMIT`/`TOP`. Alias được đặt ở bước `SELECT`, sau `WHERE` và `HAVING`, nên hai mệnh đề đó chưa thấy alias; `ORDER BY` chạy sau nên dùng được. Window function chạy sau `HAVING` nên không lọc được bằng `WHERE`. Nhấn mạnh: đây là thứ tự logic, optimizer được chạy khác miễn cùng kết quả.

**Hỏi nối tiếp.** Vì sao `ORDER BY` dùng được alias mà `GROUP BY` thì tùy engine? (PostgreSQL mở rộng chuẩn cho `GROUP BY` dùng tên và số thứ tự của column output; SQL Server bám theo thứ tự logic.) Lọc theo kết quả của `ROW_NUMBER()` thế nào? (Bọc subquery / CTE rồi lọc ở query ngoài.)

### 2. WHERE và HAVING khác nhau thế nào? Khi nào cả hai cho cùng kết quả?

**Ý chính.** `WHERE` lọc row trước khi gộp, không dùng được aggregate; `HAVING` lọc nhóm sau khi gộp. Điều kiện chỉ trên grouping column cho cùng kết quả ở cả hai chỗ, nhưng đặt ở `WHERE` thì lọc sớm, gộp ít row hơn và dùng được index. Điều kiện trên column không group mà đặt ở `HAVING` là lỗi (PostgreSQL, SQL Server) hoặc ra số sai (MySQL dễ dãi, SQLite).

**Hỏi nối tiếp.** `HAVING` không có `GROUP BY` nghĩa là gì? (Cả input là một nhóm; ra 0 hoặc 1 row.) Có trường hợp nào bắt buộc dùng `HAVING` không? (Mọi điều kiện trên aggregate: `HAVING SUM(amount) > 10000`.)

### 3. COUNT(*), COUNT(1), COUNT(col), COUNT(DISTINCT col) khác nhau thế nào?

**Ý chính.** `COUNT(*)` và `COUNT(1)` đếm row, như nhau cả về kết quả lẫn plan. `COUNT(col)` đếm giá trị khác NULL. `COUNT(DISTINCT col)` đếm giá trị khác nhau khác NULL và tốn bộ nhớ hay sort. Nêu cạm bẫy `COUNT(*)` sau `LEFT JOIN`.

**Hỏi nối tiếp.** Đếm số row của một table 500 triệu row nhanh hơn thế nào? (PostgreSQL phải quét vì MVCC, index-only scan giúp nếu visibility map tốt; số gần đúng lấy từ `pg_class.reltuples`; SQL Server có `sys.dm_db_partition_stats`.) `COUNT` trên SQL Server trả kiểu gì? (`int`; quá 2^31 - 1 row thì dùng `COUNT_BIG`.)

### 4. Tìm invoice bị nhập trùng

**Ý chính.** Xác định "trùng" theo nghiệp vụ (cùng customer, ngày, currency, số tiền; hoặc cùng `tenant_id, invoice_no`), rồi `GROUP BY` các column đó `HAVING COUNT(*) > 1`, kèm `string_agg(id::text, ',')` (PostgreSQL) / `STRING_AGG(CAST(id AS varchar(20)), ',')` (SQL Server 2017+) để biết id nào. Xóa trùng giữ một bản thì dùng `ROW_NUMBER()` (mục Top-N, dedup), rồi thêm `UNIQUE` constraint để không tái diễn.

**Hỏi nối tiếp.** Table 200 triệu row thì query này cần gì? (Index trên đúng bộ column, hoặc chạy theo từng khoảng ngày.) Vì sao vẫn cần constraint khi app đã kiểm tra? (Hai request đồng thời cùng thấy "chưa có" rồi cùng insert.)

### 5. Vì sao PostgreSQL báo "must appear in the GROUP BY clause"?

**Ý chính.** Single-value rule: mỗi biểu thức trong `SELECT` phải có một giá trị mỗi nhóm. Column không group có thể có nhiều giá trị trong nhóm. Ngoại lệ là phụ thuộc hàm: group theo PK của table thì các column khác của table đó được chọn. Cách sửa: thêm vào `GROUP BY`, bọc trong aggregate (`MAX`, `MIN`), hoặc nếu muốn "row có giá trị lớn nhất của nhóm" thì dùng `ROW_NUMBER()` / `DISTINCT ON`, không dùng `MAX` cho từng column (các `MAX` có thể đến từ các row khác nhau).

**Hỏi nối tiếp.** MySQL khác gì? (`ONLY_FULL_GROUP_BY` bật mặc định từ 5.7 và cũng nhận ra phụ thuộc hàm; tắt nó thì trả giá trị bất kỳ.) SQL Server có nhận phụ thuộc hàm qua PK không? (Không: lỗi 8120, phải liệt kê column.)

### 6. Engine chạy GROUP BY thế nào, và làm sao cho nó nhanh hơn?

**Ý chính.** Hai chiến lược: hash (bảng hash một entry mỗi nhóm, không cần input sorted, tốn bộ nhớ theo số nhóm) và sort/stream (input sorted theo key, gộp liền, gần như không tốn bộ nhớ). Index theo grouping key cho stream aggregate không cần sort; covering index tránh đọc table. Lọc sớm bằng `WHERE`, gộp trước khi join, tránh `COUNT(DISTINCT)` không cần thiết. Table lớn: parallel partial aggregate.

**Hỏi nối tiếp.** Plan có `HashAggregate` và `Disk Usage` trong `EXPLAIN ANALYZE` nghĩa là gì? (Bảng hash vượt bộ nhớ, đã spill; tăng `work_mem` cho riêng session đó hoặc giảm số nhóm.) Dashboard gộp lại 100 triệu row mỗi lần mở thì sao? (Table tổng hợp hay materialized view, cập nhật theo lịch hoặc tăng dần.)

### 7. Viết báo cáo có dòng tổng và các cột pivot theo currency

**Ý chính.** Pivot bằng conditional aggregation (`FILTER` trên PostgreSQL, `CASE` trên SQL Server), một lần đọc table. Dòng tổng bằng `GROUPING SETS` / `ROLLUP`, phân biệt dòng tổng bằng `GROUPING()`. Không cộng tiền khác currency.

**Hỏi nối tiếp.** Số cột pivot không biết trước? (SQL động có whitelist, hoặc trả dạng dài rồi để tầng ứng dụng xoay.) `ROLLUP` và `CUBE` khác nhau thế nào? (`ROLLUP` theo thứ bậc, n + 1 grouping set; `CUBE` mọi tổ hợp, 2^n grouping set.)

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao `WHERE total > 1000` lỗi khi `total` là alias của `SUM(amount)` trong `SELECT`?
- Vì WHERE không hỗ trợ so sánh số
- Vì WHERE chạy trước GROUP BY và SELECT: chưa có aggregate, chưa có alias *
- Vì phải viết `WHERE SUM(amount) > 1000`
why: Theo thứ tự logic, `WHERE` lọc row trước khi gộp. Điều kiện trên tổng phải viết `HAVING SUM(amount) > 1000`.
q: `SELECT COUNT(*), SUM(amount) FROM invoice WHERE customer_id = 4` (customer không có invoice) trả về gì?
- 0 row
- 1 row: 0 và NULL *
- 1 row: 0 và 0
why: Grouped query không có `GROUP BY` coi input là một nhóm và luôn ra một row. `SUM` của tập rỗng là NULL. Thêm `GROUP BY customer_id` thì ra 0 row.
q: 9 invoice, 4 có `paid_on` NULL. `AVG(days_to_pay)` chia cho bao nhiêu?
- 9
- 5 *
- 4
why: Aggregate bỏ qua NULL: `AVG` = tổng các giá trị khác NULL chia số giá trị khác NULL.
q: Trên SQL Server, cách nào đếm số invoice chưa trả đúng?
- `COUNT(CASE WHEN paid_on IS NULL THEN 1 ELSE 0 END)`
- `SUM(CASE WHEN paid_on IS NULL THEN 1 ELSE 0 END)` *
- `COUNT(paid_on)`
why: `COUNT` đếm mọi giá trị khác NULL, và 0 khác NULL, nên câu đầu đếm hết row. `COUNT(paid_on)` đếm số đã trả. SQL Server không có `FILTER`.
q: `SELECT customer_id, SUM(amount) FROM invoice GROUP BY customer_id HAVING currency = 'USD'` trên SQLite cho customer 1 tổng 2800 (có 300 EUR). Vì sao?
- SQLite cộng sai
- `currency` không group và không aggregate: HAVING kiểm tra một row đại diện của nhóm rồi giữ cả nhóm *
- HAVING chạy trước GROUP BY
why: PostgreSQL và SQL Server báo lỗi cho query này. Điều kiện trên từng row phải đặt ở `WHERE`.
q: Báo cáo cần doanh thu từng tháng theo currency và tổng mỗi currency, không có tổng chung. Viết gì?
- `GROUP BY ROLLUP (currency, month)`
- `GROUP BY GROUPING SETS ((currency, month), (currency))` *
- `GROUP BY CUBE (currency, month)`
why: `ROLLUP (currency, month)` thêm grouping set `()`: một dòng cộng mọi currency, vô nghĩa. `CUBE` còn thêm tổng theo tháng qua mọi currency.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Đề.** Kế toán cần báo cáo công nợ quý 1/2026: với mỗi customer **còn ít nhất một invoice chưa trả**, cho số invoice trong quý, tổng xuất USD, tổng xuất EUR, số invoice chưa trả, số tiền USD chưa trả, ngày phát hành của invoice chưa trả cũ nhất; sắp theo tiền USD chưa trả giảm dần. Dùng schema ở đầu bài.

**Phân tích.**

1. Hạt của kết quả là customer: `GROUP BY c.id, c.name` (liệt kê `c.name` để chạy được cả trên SQL Server).
2. Điều kiện "trong quý 1" là điều kiện trên từng row: đặt ở `WHERE`, khoảng nửa mở `[2026-01-01, 2026-04-01)`.
3. Các chỉ số theo currency và theo trạng thái trả là conditional aggregation, một lần đọc table.
4. "Còn ít nhất một invoice chưa trả" là điều kiện trên nhóm: `HAVING`.
5. Customer không có invoice nào không thuộc báo cáo này, nên `JOIN` thường là đúng.

```sql
-- PostgreSQL / SQLite (FILTER)
SELECT c.name,
       COUNT(*)                                                     AS invoices,
       SUM(i.amount) FILTER (WHERE i.currency = 'USD')              AS usd_invoiced,
       SUM(i.amount) FILTER (WHERE i.currency = 'EUR')              AS eur_invoiced,
       COUNT(*) FILTER (WHERE i.paid_on IS NULL)                    AS unpaid,
       COALESCE(SUM(i.amount) FILTER (WHERE i.paid_on IS NULL
                                        AND i.currency = 'USD'), 0) AS usd_unpaid,
       MIN(i.issued_on) FILTER (WHERE i.paid_on IS NULL)            AS oldest_unpaid
FROM customer c
JOIN invoice i ON i.customer_id = c.id
WHERE i.issued_on >= '2026-01-01' AND i.issued_on < '2026-04-01'
GROUP BY c.id, c.name
HAVING COUNT(*) FILTER (WHERE i.paid_on IS NULL) > 0
ORDER BY usd_unpaid DESC;
```

| name | invoices | usd_invoiced | eur_invoiced | unpaid | usd_unpaid | oldest_unpaid |
| --- | --- | --- | --- | --- | --- | --- |
| Cargo Hub | 2 | 1600 | NULL | 2 | 1600 | 2026-02-10 |
| Acme Logistics | 4 | 2500 | 300 | 2 | 1500 | 2026-01-20 |

Bản SQL Server thay mỗi `FILTER` bằng `CASE`; đã chạy bản `CASE` trên SQLite và ra đúng bảng trên:

```sql
-- SQL Server (no FILTER): same result
SELECT c.name,
       COUNT(*)                                                       AS invoices,
       SUM(CASE WHEN i.currency = 'USD' THEN i.amount END)            AS usd_invoiced,
       SUM(CASE WHEN i.currency = 'EUR' THEN i.amount END)            AS eur_invoiced,
       COUNT(CASE WHEN i.paid_on IS NULL THEN 1 END)                  AS unpaid,
       SUM(CASE WHEN i.paid_on IS NULL AND i.currency = 'USD'
                THEN i.amount ELSE 0 END)                             AS usd_unpaid,
       MIN(CASE WHEN i.paid_on IS NULL THEN i.issued_on END)          AS oldest_unpaid
FROM customer c
JOIN invoice i ON i.customer_id = c.id
WHERE i.issued_on >= '2026-01-01' AND i.issued_on < '2026-04-01'
GROUP BY c.id, c.name
HAVING COUNT(CASE WHEN i.paid_on IS NULL THEN 1 END) > 0
ORDER BY usd_unpaid DESC;
```

**Đọc kết quả.** Blue Ocean không có mặt vì cả 3 invoice đã trả (nhóm bị `HAVING` loại); Delta Trade không có invoice nên không có nhóm nào. `eur_invoiced` của Cargo Hub là NULL: không có row EUR nào để cộng; đó là thông tin đúng ("không có"), chỉ đổi thành 0 nếu người đọc yêu cầu.

**Kiểm tra thêm: invoice trùng.** Cùng dữ liệu, kiểm tra nhập trùng theo nghiệp vụ:

```sql
SELECT customer_id, issued_on, currency, amount,
       COUNT(*)              AS n,
       GROUP_CONCAT(id, ',') AS ids,          -- PostgreSQL: string_agg(id::text, ',')
       COUNT(paid_on)        AS paid_count
FROM invoice
GROUP BY customer_id, issued_on, currency, amount
HAVING COUNT(*) > 1;
```

| customer_id | issued_on | currency | amount | n | ids | paid_count |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | 2026-02-10 | USD | 700 | 2 | 106,109 | 2 |

Cả hai bản đều đã được trả: Blue Ocean có thể đã bị thu 700 USD hai lần. Đây là việc của kế toán xác minh; việc của schema là thêm `UNIQUE (tenant_id, invoice_no)` để invoice không thể bị tạo hai lần.

**Trên production.** Với table invoice lớn và nhiều tenant, query thêm `i.tenant_id = :tenant` và chạy tốt với index `(tenant_id, issued_on)` cho phần `WHERE`; nếu báo cáo luôn hỏi "còn nợ", một partial index `WHERE paid_on IS NULL` (PostgreSQL) hay filtered index (SQL Server) giữ index nhỏ.

## Bài tập {#exercises}

Dùng schema và dữ liệu ở đầu bài. Kết quả mong đợi đã chạy thật trên SQLite.

### Bài 1: số liệu theo tháng

Mỗi tháng: số invoice, số customer khác nhau, doanh thu USD.

| month | invoices | customers | usd |
| --- | --- | --- | --- |
| 2026-01 | 3 | 2 | 2200 |
| 2026-02 | 4 | 3 | 2600 |
| 2026-03 | 2 | 2 | 1400 |

**Làm đúng là.** Group theo biểu thức tháng (`date_trunc('month', issued_on)` trên PostgreSQL, `DATETRUNC(month, issued_on)` trên SQL Server 2022+, `substr(issued_on, 1, 7)` trên SQLite), `COUNT(DISTINCT customer_id)` cho số customer, doanh thu USD bằng conditional aggregation (tháng 2 có invoice EUR 104 không được cộng vào 2600).

### Bài 2: customer đã trả hết

Liệt kê customer có invoice và **mọi** invoice đều đã trả.

| id | name | invoices |
| --- | --- | --- |
| 2 | Blue Ocean | 3 |

**Làm đúng là.** `HAVING COUNT(*) = COUNT(i.paid_on)` hoặc `HAVING COUNT(*) FILTER (WHERE i.paid_on IS NULL) = 0`. Giải thích được vì sao Delta Trade không có mặt (không có nhóm nào) và cần đổi gì nếu nghiệp vụ muốn tính cả customer chưa có invoice ("không nợ gì"): `LEFT JOIN` và `HAVING COUNT(i.id) = COUNT(i.paid_on)`.

### Bài 3: tìm lỗi

Query sau định tính tổng USD mỗi customer; trên SQLite nó ra customer 1 là 2800, trên PostgreSQL nó báo lỗi:

```sql
SELECT customer_id, SUM(amount) AS usd_total
FROM invoice
GROUP BY customer_id
HAVING currency = 'USD';
```

Sửa để ra:

| customer_id | usd_total |
| --- | --- |
| 1 | 2500 |
| 2 | 2100 |
| 3 | 1600 |

**Làm đúng là.** Chuyển điều kiện vào `WHERE`; giải thích bằng single-value rule vì sao PostgreSQL từ chối và SQLite trả về số sai (300 EUR bị cộng vào).

### Bài 4: thời gian thu tiền

Mỗi customer có invoice: số invoice đã trả và số ngày trung bình từ phát hành tới khi trả.

| customer_id | paid_invoices | avg_days_to_pay |
| --- | --- | --- |
| 1 | 2 | 18.5 |
| 2 | 3 | 19.33 |
| 3 | 0 | NULL |

**Làm đúng là.** `AVG` trên hiệu hai ngày, để NULL tự bị bỏ qua; không chia cho `COUNT(*)`. Customer 3 chưa trả invoice nào nên trung bình là NULL, không phải 0 (0 nghĩa là "trả ngay trong ngày"). Viết được bản PostgreSQL (`AVG(paid_on - issued_on)` trên `date`) và SQL Server (`AVG(CAST(DATEDIFF(day, issued_on, paid_on) AS decimal(9, 2)))`, ép kiểu vì `AVG` của `int` trả về `int`).

## Tài liệu tham khảo {#references}

- [PostgreSQL: Table Expressions](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-GROUP): mục 7.2.3 The GROUP BY and HAVING Clauses và 7.2.4 GROUPING SETS, CUBE, and ROLLUP.
- [PostgreSQL: SELECT](https://www.postgresql.org/docs/current/sql-select.html): các mục GROUP BY Clause, HAVING Clause (phụ thuộc hàm qua primary key, `HAVING` không có `GROUP BY`) và Namespace Available to GROUP BY and ORDER BY.
- [PostgreSQL: Aggregate Functions](https://www.postgresql.org/docs/current/functions-aggregate.html): danh sách aggregate và kiểu kết quả (`avg(integer)` trả `numeric`), `GROUPING()`.
- [SQL Server: SELECT (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/queries/select-transact-sql): mục Logical processing order of the SELECT statement.
- [SQL Server: GROUP BY (Transact-SQL)](https://learn.microsoft.com/en-us/sql/t-sql/queries/select-group-by-transact-sql): `ROLLUP`, `CUBE`, `GROUPING SETS`.
- [SQL Server: AVG](https://learn.microsoft.com/en-us/sql/t-sql/functions/avg-transact-sql), [SUM](https://learn.microsoft.com/en-us/sql/t-sql/functions/sum-transact-sql), [COUNT](https://learn.microsoft.com/en-us/sql/t-sql/functions/count-transact-sql): bảng Return types của từng hàm.
- [SQL Server: APPROX_COUNT_DISTINCT](https://learn.microsoft.com/en-us/sql/t-sql/functions/approx-count-distinct-transact-sql)
- [PostgreSQL 13 release notes](https://www.postgresql.org/docs/release/13.0/): "Allow hash aggregation to use disk storage for large aggregation result sets".
- [Modern SQL: The FILTER clause](https://modern-sql.com/feature/filter): cú pháp chuẩn, engine nào hỗ trợ, cách viết thay bằng `CASE`.
- [SQLBolt](https://sqlbolt.com/): các bài Queries with aggregates để luyện tay.
