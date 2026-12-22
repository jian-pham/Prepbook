# Lý thuyết {#theory}

## Vấn đề và định nghĩa {#concept}

Normalization tách dữ liệu thành nhiều table để mỗi fact chỉ lưu ở một chỗ: customer một table, invoice một table, invoice line một table. Câu hỏi nghiệp vụ thì cần dữ liệu của nhiều table cùng lúc ("công nợ của từng customer", "invoice nào chưa có shipment"). **Join** ghép các row của hai table lại theo một điều kiện, và là phép toán dùng nhiều nhất trong SQL.

Ký hiệu dùng suốt bài: `R` là table bên trái với `n` row, `S` là table bên phải với `m` row, `θ` là điều kiện join (biểu thức trong `ON`). SQL làm việc trên **multiset** (bag): một row có thể xuất hiện nhiều lần, nên số row của kết quả là thứ phải kiểm soát, không chỉ "row nào có mặt".

| Phép | Định nghĩa | Số row kết quả |
| --- | --- | --- |
| `CROSS JOIN` | Tích Descartes `R × S`: mọi cặp `(r, s)` | đúng `n · m` |
| `INNER JOIN ... ON θ` | Các cặp `(r, s)` mà `θ(r, s)` là **TRUE** (tức `σθ(R × S)`) | từ 0 tới `n · m` |
| `LEFT [OUTER] JOIN` | Inner join, cộng thêm mỗi `r` không khớp `s` nào, phần của `S` điền NULL | ít nhất `n` |
| `RIGHT [OUTER] JOIN` | Đối xứng của `LEFT JOIN` | ít nhất `m` |
| `FULL [OUTER] JOIN` | Inner join, cộng các row không khớp của **cả hai** bên | ít nhất `max(n, m)` |
| **Semi join** `R ⋉ S` | Các row `r` có **ít nhất một** `s` khớp; mỗi `r` ra **đúng một lần** | tối đa `n` |
| **Anti join** `R ▷ S` | Các row `r` **không có** `s` nào khớp | tối đa `n` |

- **Equi-join**: `θ` chỉ gồm các phép `=` (trường hợp hay gặp nhất, và là điều kiện để dùng hash join, merge join). `USING (col)` và `NATURAL JOIN` là cách viết tắt của equi-join; `NATURAL JOIN` tự join theo mọi column trùng tên nên thêm một column là đổi nghĩa query, đừng dùng trong code thật.
- **Self join**: join một table với chính nó qua hai alias (invoice với invoice trước đó của cùng customer).
- SQL không có từ khóa `SEMI JOIN` hay `ANTI JOIN`: semi join viết bằng `EXISTS` / `IN`, anti join bằng `NOT EXISTS` / `LEFT JOIN ... IS NULL` / `NOT IN` / `EXCEPT`. Chúng là tên của phép toán, và là tên node trong execution plan.
- **Cardinality** của join theo quan hệ: join theo FK → PK (n-1) cho đúng số row bên n, nếu FK `NOT NULL` và có constraint. Join theo quan hệ 1-n thì mỗi row bên 1 lặp lại n lần: đây là gốc của lỗi **fan-out** ở phần sau.

### Schema dùng suốt bài

Mọi query và bảng kết quả trong bài đã chạy thật trên SQLite 3.53 với dữ liệu dưới đây; phần nào chỉ có ở PostgreSQL hay SQL Server thì ghi rõ engine.

```sql
CREATE TABLE customer (
  id      INTEGER PRIMARY KEY,
  name    TEXT    NOT NULL,
  country TEXT    NOT NULL
);
CREATE TABLE invoice (
  id          INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customer (id),
  issued_on   TEXT    NOT NULL,          -- DATE in PostgreSQL / SQL Server
  total       INTEGER NOT NULL
);
CREATE TABLE invoice_line (
  invoice_id  INTEGER NOT NULL REFERENCES invoice (id),
  line_no     INTEGER NOT NULL,
  charge_code TEXT    NOT NULL,
  amount      INTEGER NOT NULL,
  PRIMARY KEY (invoice_id, line_no)
);
CREATE TABLE payment (
  id         INTEGER PRIMARY KEY,
  invoice_id INTEGER NOT NULL REFERENCES invoice (id),
  paid_on    TEXT    NOT NULL,
  amount     INTEGER NOT NULL
);
CREATE TABLE shipment (
  id          INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customer (id),
  invoice_id  INTEGER REFERENCES invoice (id),   -- NULL: not invoiced yet
  etd         TEXT    NOT NULL
);
INSERT INTO customer VALUES
  (1, 'Acme Logistics', 'VN'), (2, 'Blue Ocean', 'SG'),
  (3, 'Cargo Hub', 'VN'),      (4, 'Delta Trade', 'JP');
INSERT INTO invoice VALUES
  (101, 1, '2026-01-05', 1000), (102, 1, '2026-01-20', 500),
  (103, 2, '2026-01-20',  700), (104, 3, '2026-02-10', 1200),
  (105, 1, '2026-03-02',  300);
INSERT INTO invoice_line VALUES
  (101, 1, 'OF', 800), (101, 2, 'THC', 200),
  (102, 1, 'OF', 500),
  (103, 1, 'OF', 600), (103, 2, 'DOC', 100),
  (104, 1, 'OF', 1000), (104, 2, 'THC', 150), (104, 3, 'DOC', 50),
  (105, 1, 'STORAGE', 300);
INSERT INTO payment VALUES
  (1, 101, '2026-01-25', 600), (2, 101, '2026-02-05', 400),
  (3, 103, '2026-02-01', 700), (4, 104, '2026-02-20', 500),
  (5, 105, '2026-04-03', 300);
INSERT INTO shipment VALUES
  (1, 1, 101, '2026-01-02'), (2, 1, 102, '2026-01-18'),
  (3, 2, 103, '2026-01-15'), (4, 3, 104, '2026-02-08'),
  (5, 3, NULL, '2026-03-05'), (6, 4, NULL, '2026-03-06');
```

Đặc điểm cố ý của dữ liệu: Delta Trade không có invoice nào; invoice 101 có 2 line và 2 payment; invoice 102 chưa được trả; invoice 105 là phí lưu kho, không gắn shipment; hai shipment chưa xuất invoice nên `invoice_id` là NULL.

## Cơ chế hoạt động {#mechanism}

### Đánh giá logic của một join

Thứ tự **logic** (cách định nghĩa kết quả, không phải cách engine chạy) của `FROM R LEFT JOIN S ON θ WHERE p`:

```text
1. R × S                        every pair (r, s)
2. keep pairs where θ is TRUE   FALSE and UNKNOWN are both dropped
3. outer join only: add every r that kept no pair, S columns = NULL
4. WHERE p                      runs on the result of steps 1-3
```

Optimizer được chạy theo bất kỳ cách nào cho cùng kết quả (nested loop, hash, merge), nhưng **kết quả phải giống** thứ tự trên. Mọi câu hỏi "query này trả về gì" đều trả lời bằng bốn bước này.

```sql
SELECT c.name, i.id AS invoice_id, i.total
FROM customer c
LEFT JOIN invoice i ON i.customer_id = c.id
ORDER BY c.id, i.id;
```

| name | invoice_id | total |
| --- | --- | --- |
| Acme Logistics | 101 | 1000 |
| Acme Logistics | 102 | 500 |
| Acme Logistics | 105 | 300 |
| Blue Ocean | 103 | 700 |
| Cargo Hub | 104 | 1200 |
| Delta Trade | NULL | NULL |

`INNER JOIN` cho 5 row đầu; `LEFT JOIN` thêm row thứ 6 ở bước 3, vì Delta Trade không giữ được cặp nào ở bước 2.

### ON và WHERE trong outer join

Với `INNER JOIN`, một điều kiện đặt ở `ON` hay ở `WHERE` cho cùng kết quả. Với outer join thì **khác nghĩa**: `ON` quyết định row nào **khớp**, `WHERE` loại row **sau khi** đã điền NULL. Đếm invoice từ tháng 2 của mọi customer:

```sql
-- filter in ON: every customer stays, unmatched ones count 0
SELECT c.name, COUNT(i.id) AS invoices_from_feb
FROM customer c
LEFT JOIN invoice i ON i.customer_id = c.id AND i.issued_on >= '2026-02-01'
GROUP BY c.id, c.name
ORDER BY c.id;
```

| name | invoices_from_feb |
| --- | --- |
| Acme Logistics | 1 |
| Blue Ocean | 0 |
| Cargo Hub | 1 |
| Delta Trade | 0 |

Chuyển `i.issued_on >= '2026-02-01'` xuống `WHERE` thì chỉ còn Acme Logistics (1) và Cargo Hub (1): với row được điền NULL, `NULL >= '2026-02-01'` là UNKNOWN nên `WHERE` loại nó. Một điều kiện trên table bên phải đặt ở `WHERE` (trừ `IS NULL`) **biến `LEFT JOIN` thành `INNER JOIN`**, và optimizer của PostgreSQL lẫn SQL Server đều tự đổi như vậy khi thấy điều kiện đó loại NULL.

### NULL trong điều kiện join

`NULL = NULL` là UNKNOWN, và bước 2 chỉ giữ TRUE. Hệ quả: row có key NULL **không bao giờ khớp** row nào, kể cả row có key NULL bên kia. `INNER JOIN` làm mất nó; outer join giữ nó như một row không khớp. Muốn coi hai NULL là bằng nhau thì phải nói rõ: `ON a.port IS NOT DISTINCT FROM b.port` (PostgreSQL, SQL Server 2022+), và chấp nhận rằng trên PostgreSQL điều kiện này không dùng được hash join hay merge join như `=` thường.

### Semi join: EXISTS và IN

Semi join trả lời câu "row này có ít nhất một row liên quan không?", và trả **mỗi row bên trái một lần**:

```sql
SELECT c.id, c.name
FROM customer c
WHERE EXISTS (SELECT 1 FROM invoice i WHERE i.customer_id = c.id)
ORDER BY c.id;
```

Kết quả: 3 row (Acme Logistics, Blue Ocean, Cargo Hub). Viết bằng `JOIN invoice` thì ra 5 row, Acme Logistics lặp 3 lần vì có 3 invoice. Nhiều người sửa bằng `SELECT DISTINCT`, nhưng `JOIN` + `DISTINCT` **không** tương đương semi join: `DISTINCT` gộp cả những row vốn trùng nhau trong `customer`. Lấy country của các customer có invoice:

| Cách viết | Kết quả |
| --- | --- |
| `SELECT DISTINCT c.country FROM customer c JOIN invoice i ON ...` | VN, SG (2 row) |
| `SELECT c.country FROM customer c WHERE EXISTS (...)` | VN, SG, VN (3 row: Acme và Cargo Hub đều ở VN) |

Câu hỏi nghiệp vụ nào đúng thì tùy, nhưng hai query trả lời hai câu hỏi khác nhau. Ngoài ra `DISTINCT` phải sort hoặc hash toàn bộ kết quả đã bị nhân bản; semi join dừng ở row khớp đầu tiên.

`x IN (SELECT y ...)` cũng là semi join, tương đương `EXISTS (... WHERE y = x)` khi không có NULL. PostgreSQL và SQL Server đều đổi cả hai thành semi join trong plan, nên chọn cách nào dễ đọc hơn.

### Anti join và bẫy NOT IN

Anti join trả lời "row này **không có** row liên quan nào". Ba cách viết cho cùng kết quả trên dữ liệu không có NULL (customer không có invoice: Delta Trade):

```sql
-- 1. NOT EXISTS: the default choice
SELECT c.id, c.name FROM customer c
WHERE NOT EXISTS (SELECT 1 FROM invoice i WHERE i.customer_id = c.id);

-- 2. LEFT JOIN + IS NULL on a NOT NULL column of the right table
SELECT c.id, c.name FROM customer c
LEFT JOIN invoice i ON i.customer_id = c.id
WHERE i.id IS NULL;

-- 3. NOT IN: only safe when the subquery can never return NULL
SELECT c.id, c.name FROM customer c
WHERE c.id NOT IN (SELECT customer_id FROM invoice);
```

Cách 3 đúng ở đây chỉ vì `invoice.customer_id` là `NOT NULL`. Đổi sang câu hỏi "invoice nào không gắn shipment nào", với `shipment.invoice_id` nullable:

```sql
SELECT i.id FROM invoice i
WHERE i.id NOT IN (SELECT s.invoice_id FROM shipment s);      -- 0 rows

SELECT i.id FROM invoice i
WHERE NOT EXISTS (SELECT 1 FROM shipment s WHERE s.invoice_id = i.id);  -- 105
```

`NOT IN` trả về **rỗng** dù invoice 105 rõ ràng không có shipment. Lý do là three-valued logic: `105 NOT IN (101, 102, 103, 104, NULL, NULL)` nghĩa là `105 <> 101 AND ... AND 105 <> NULL`, và `105 <> NULL` là UNKNOWN, nên cả biểu thức là UNKNOWN, không bao giờ TRUE. Bảng dưới chạy thật (SQLite in TRUE / FALSE / UNKNOWN thành 1 / 0 / NULL):

| Biểu thức | Kết quả |
| --- | --- |
| `105 NOT IN (101, NULL)` | UNKNOWN |
| `101 NOT IN (101, NULL)` | FALSE |
| `NULL NOT IN (1, 2)` | UNKNOWN |
| `NULL NOT IN (subquery rỗng)` | TRUE |
| `NULL IN (subquery rỗng)` | FALSE |

`NOT EXISTS` không có bẫy này vì nó chỉ hỏi "có row nào làm điều kiện TRUE không": row shipment có `invoice_id` NULL làm `s.invoice_id = i.id` thành UNKNOWN, tức không khớp, đúng ý muốn. Vì ngữ nghĩa NULL đó, optimizer chỉ được đổi `NOT IN` thành anti join khi chứng minh được cả hai vế không thể NULL. Trên các bản PostgreSQL phổ biến, `NOT IN (subquery)` thường hiện thành `SubPlan` hoặc `hashed SubPlan` thay vì `Anti Join`, nên ngoài sai kết quả nó còn có thể chậm hơn nhiều. Kiểm tra bằng `EXPLAIN` trên bản bạn dùng.

Cách 2 cần kiểm tra `IS NULL` trên một column **không thể NULL** của table bên phải (PK, hoặc chính column join). Kiểm tra một column nullable thì row khớp nhưng có giá trị NULL cũng bị coi là "không khớp".

Cách thứ tư là `EXCEPT` (`SELECT id FROM customer EXCEPT SELECT customer_id FROM invoice`): so sánh theo kiểu "not distinct" nên an toàn với NULL, nhưng nó **bỏ duplicate** và so sánh **mọi column** của hai vế, nên chỉ hợp khi cần đúng tập key.

### Thứ tự join khi trộn outer và inner

Inner join có tính giao hoán và kết hợp, nên optimizer sắp thứ tự tùy ý. Outer join thì không. `FROM a LEFT JOIN b ... JOIN c ON c.x = b.y` được đọc từ trái sang phải: `(a LEFT JOIN b) JOIN c`. Row của `a` không có `b` mang `b.y` NULL, không khớp `c`, và bị inner join loại:

```sql
SELECT c.name, i.id AS invoice_id, p.amount
FROM customer c
LEFT JOIN invoice i ON i.customer_id = c.id
JOIN payment p      ON p.invoice_id = i.id;     -- Delta Trade disappears
```

| Cách viết | Số row |
| --- | --- |
| `customer LEFT JOIN invoice` | 6 |
| `... LEFT JOIN invoice ... JOIN payment` | 5: mất Delta Trade và invoice 102 chưa trả |
| `... LEFT JOIN invoice ... LEFT JOIN payment` | 7 |
| `customer LEFT JOIN (invoice JOIN payment ON ...) ON ...` | 6: giữ Delta Trade, chỉ lấy invoice đã có payment |

Cách cuối là **nested join**: dấu ngoặc nói rõ "join invoice với payment trước, rồi giữ mọi customer". Đây là cách viết đúng khi muốn "mọi customer, kèm các invoice **đã trả**".

### FULL JOIN: đối soát hai nguồn

`FULL JOIN` giữ row không khớp của cả hai bên, nên hợp để đối soát: tiền xuất invoice theo tháng với tiền thu theo tháng.

```sql
WITH inv AS (
  SELECT substr(issued_on, 1, 7) AS month, SUM(total) AS invoiced
  FROM invoice GROUP BY substr(issued_on, 1, 7)
), pay AS (
  SELECT substr(paid_on, 1, 7) AS month, SUM(amount) AS paid
  FROM payment GROUP BY substr(paid_on, 1, 7)
)
SELECT COALESCE(inv.month, pay.month) AS month, inv.invoiced, pay.paid
FROM inv
FULL JOIN pay ON pay.month = inv.month
ORDER BY 1;
```

| month | invoiced | paid |
| --- | --- | --- |
| 2026-01 | 2200 | 600 |
| 2026-02 | 1200 | 1600 |
| 2026-03 | 300 | NULL |
| 2026-04 | NULL | 300 |

`substr` là cách của SQLite; PostgreSQL viết `date_trunc('month', issued_on)`, SQL Server 2022+ viết `DATETRUNC(month, issued_on)`. Key ra từ `COALESCE` của hai bên, vì mỗi bên có thể NULL. MySQL không có `FULL JOIN`: viết `LEFT JOIN` rồi `UNION ALL` với phần anti join của chiều ngược lại.

### LATERAL và APPLY

Subquery trong `FROM` bình thường không được nhìn thấy column của table đứng trước nó. `LATERAL` (PostgreSQL) và `CROSS APPLY` / `OUTER APPLY` (SQL Server) bỏ giới hạn đó: subquery chạy **cho từng row** bên trái, nên viết được "với mỗi customer, lấy invoice mới nhất":

```sql
-- PostgreSQL
SELECT c.name, x.id AS invoice_id, x.issued_on, x.total
FROM customer c
LEFT JOIN LATERAL (
  SELECT i.id, i.issued_on, i.total
  FROM invoice i
  WHERE i.customer_id = c.id
  ORDER BY i.issued_on DESC, i.id DESC
  LIMIT 1
) x ON true;

-- SQL Server: OUTER APPLY keeps customers with no row, like LEFT JOIN
SELECT c.name, x.id AS invoice_id, x.issued_on, x.total
FROM customer c
OUTER APPLY (
  SELECT TOP (1) i.id, i.issued_on, i.total
  FROM invoice i
  WHERE i.customer_id = c.id
  ORDER BY i.issued_on DESC, i.id DESC
) x;
```

SQLite không có `LATERAL`; kết quả dưới đây lấy từ query `ROW_NUMBER() ... = 1` tương đương chạy trên SQLite:

| name | invoice_id | issued_on | total |
| --- | --- | --- | --- |
| Acme Logistics | 105 | 2026-03-02 | 300 |
| Blue Ocean | 103 | 2026-01-20 | 700 |
| Cargo Hub | 104 | 2026-02-10 | 1200 |
| Delta Trade | NULL | NULL | NULL |

Với index `(customer_id, issued_on DESC, id DESC)`, mỗi lần chạy subquery là một index seek đọc đúng 1 row. Chi tiết so với cách `ROW_NUMBER` nằm ở mục "Top-N per group".

### Join chạy thật thế nào

Join là phép toán logic; engine chọn một trong ba thuật toán vật lý (chi tiết ở mục "Thuật toán join"):

| Thuật toán | Cách chạy | Hợp khi |
| --- | --- | --- |
| Nested loop | Với mỗi row bên ngoài, tìm row khớp bên trong (thường bằng index seek) | Bên ngoài ít row, bên trong có index trên column join |
| Hash join | Build hash table từ bên nhỏ, probe bằng bên lớn | Equi-join, hai bên lớn, không có index phù hợp |
| Merge join | Hai bên đã sort theo key, đi song song | Hai bên đã có thứ tự (index, hoặc sort đằng nào cũng cần) |

Semi join và anti join có node riêng trong plan: PostgreSQL in `Hash Semi Join`, `Hash Anti Join`, `Nested Loop Anti Join`...; SQL Server in `Left Semi Join`, `Left Anti Semi Join`. Thấy một node như vậy nghĩa là optimizer đã hiểu đúng ý "có / không có".

## Khi nào dùng, khi nào không {#when}

| Câu hỏi | Dùng | Không dùng |
| --- | --- | --- |
| Cần column của cả hai table | `JOIN` | Correlated subquery trong `SELECT` cho từng column |
| Giữ mọi row bên trái, bên phải có thể không có | `LEFT JOIN`, điều kiện bên phải đặt trong `ON` | `RIGHT JOIN` (viết lại thành `LEFT JOIN` cho dễ đọc) |
| Lọc theo "có ít nhất một" | `EXISTS` / `IN (subquery)` | `JOIN` + `DISTINCT` |
| Lọc theo "không có" | `NOT EXISTS` | `NOT IN (subquery)` trên column nullable |
| Đối soát hai nguồn, cần thấy lệch ở cả hai phía | `FULL JOIN` + `COALESCE` key | Hai query rồi so trong Java |
| Mỗi row bên trái lấy N row liên quan (mới nhất, lớn nhất) | `LATERAL` / `APPLY`, hoặc `ROW_NUMBER` | `GROUP BY` + `MAX` rồi join lại (sai khi hòa) |
| So sánh hai tập key | `EXCEPT` / `INTERSECT` | Khi cần giữ duplicate hay column khác ngoài key |
| Tổng của hai nhánh 1-n (line và payment) | Aggregate từng nhánh trước, rồi join | Join cả hai nhánh rồi `SUM` |

- `CROSS JOIN` có chủ đích: sinh lưới (mọi customer × mọi tháng) rồi `LEFT JOIN` dữ liệu thật vào để tháng không có số liệu vẫn hiện 0.
- Self join để so hai row của cùng table: cặp invoice trùng nhau, row trước đó. Với "row trước / sau", window function `LAG` / `LEAD` rẻ hơn (một lần sort thay vì join).

## Đánh đổi và giới hạn {#tradeoffs}

- **EXISTS, IN hay JOIN.** Trên PostgreSQL và SQL Server hiện nay, `EXISTS` và `IN (subquery)` thường ra cùng một plan semi join. `JOIN` + `DISTINCT` phải sinh hết các cặp rồi khử trùng: với customer có 10 000 invoice, nó tạo 10 000 row để giữ lại 1. Chọn theo ngữ nghĩa trước, rồi kiểm tra plan.
- **NOT EXISTS hay LEFT JOIN ... IS NULL.** PostgreSQL đưa cả hai về `Anti Join`. SQL Server có thể giữ `LEFT JOIN ... IS NULL` thành outer join rồi `Filter`, tức sinh mọi cặp khớp trước khi bỏ chúng; `NOT EXISTS` cho `Left Anti Semi Join`. Mặc định dùng `NOT EXISTS`: đúng với NULL, ý đồ rõ, optimizer dễ xử lý.
- **Ước lượng cardinality.** Optimizer ước lượng số row sau join từ statistics; sai một bậc (nghĩ 10 row, thật 1 triệu) thì chọn nested loop cho join lớn. Join nhiều điều kiện tương quan (`tenant_id` và `customer_id`) hay bị ước lượng thấp vì optimizer mặc định coi các điều kiện độc lập.
- **Số table.** Số thứ tự join có thể chọn tăng giai thừa theo số table. PostgreSQL chuyển sang tìm kiếm heuristic (GEQO) khi số mục trong `FROM` từ `geqo_threshold` (mặc định 12) trở lên, và chỉ tự sắp lại join tường minh trong giới hạn `join_collapse_limit` (mặc định 8). Query 15 join nên tách hay dùng CTE / bảng tạm có chủ đích.
- **Multi-tenant.** Mọi join giữa các table có `tenant_id` nên khớp cả `tenant_id`. Thiếu nó thì kết quả vẫn đúng khi id là unique toàn cục, nhưng index `(tenant_id, ...)` không được dùng hết, và một id trùng giữa hai tenant là rò dữ liệu.
- **Kiểu dữ liệu ở hai vế.** Join `varchar` với `nvarchar` (SQL Server) hay `bigint` với `text`: engine phải chuyển kiểu một vế, có thể làm index trên vế đó không seek được.

## Lỗi thường gặp {#pitfalls}

### LEFT JOIN thành INNER JOIN

**Triệu chứng.** Báo cáo "mọi customer" thiếu các customer không có dữ liệu trong kỳ.

**Nguyên nhân.** Điều kiện trên table bên phải nằm ở `WHERE` (`WHERE p.paid_on >= ...`), hoặc một `JOIN` thường đứng sau `LEFT JOIN` và tham chiếu table bên phải.

**Cách sửa.** Chuyển điều kiện vào `ON` của chính `LEFT JOIN` đó; với chuỗi join, dùng `LEFT JOIN` cho các bước sau hoặc nested join trong ngoặc. Đếm row trước và sau mỗi join khi viết báo cáo.

### NOT IN trả về rỗng

**Triệu chứng.** "Invoice chưa có shipment" ra 0 row trên production, dù trên máy dev ra đúng.

**Nguyên nhân.** Subquery của `NOT IN` trả về một NULL (`shipment.invoice_id` của shipment chưa xuất invoice). Dữ liệu dev chưa có row nào như vậy.

**Cách sửa.** Viết `NOT EXISTS`. Nếu buộc giữ `NOT IN`, thêm `WHERE s.invoice_id IS NOT NULL` vào subquery.

### Fan-out làm tiền bị nhân

**Triệu chứng.** Tổng tiền trên báo cáo lớn hơn tổng trong sổ; sai lệch ở đúng các invoice có nhiều line hay nhiều payment.

**Nguyên nhân.** Join invoice với hai nhánh 1-n (line và payment) rồi `SUM`: mỗi payment lặp lại theo số line và ngược lại. Trên dữ liệu mẫu, invoice 104 có 3 line và 1 payment 500 nên `SUM(p.amount)` ra 1500.

**Cách sửa.** Aggregate từng nhánh trong subquery hay CTE (một row mỗi `invoice_id`) rồi mới join. `COUNT(DISTINCT ...)` chỉ chữa được phép đếm, không chữa được `SUM`.

### DISTINCT để che join sai

**Triệu chứng.** Query có `SELECT DISTINCT` mà không ai giải thích được vì sao; thêm một column vào `SELECT` thì số row tăng vọt.

**Nguyên nhân.** Thiếu một phần của điều kiện join (thiếu `tenant_id`, thiếu `line_no`, join với table lookup có nhiều row cho một key như bảng tỷ giá theo ngày) nên row bị nhân, và `DISTINCT` gộp lại.

**Cách sửa.** Xác định cardinality của từng join (1-1, n-1, 1-n), sửa điều kiện join; dùng `EXISTS` khi chỉ cần lọc.

### COUNT(*) sau LEFT JOIN

**Triệu chứng.** Customer không có invoice nào được báo là có 1 invoice.

**Nguyên nhân.** `COUNT(*)` đếm cả row được điền NULL.

**Cách sửa.** Đếm một column không thể NULL của table bên phải: `COUNT(i.id)`. Trên dữ liệu mẫu, Delta Trade có `COUNT(*) = 1` và `COUNT(i.id) = 0`.

### Anti join kiểm tra column nullable

**Triệu chứng.** `LEFT JOIN ... WHERE s.invoice_id IS NULL` trả về cả những row thật ra có khớp.

**Nguyên nhân.** Column đem kiểm tra có thể NULL ngay cả ở row khớp, nên `IS NULL` không phân biệt "không khớp" với "khớp nhưng giá trị NULL".

**Cách sửa.** Kiểm tra PK hay column join của table bên phải, hoặc viết `NOT EXISTS`.

## Câu hỏi phỏng vấn {#interview}

### 1. Đặt điều kiện ở ON và ở WHERE của LEFT JOIN khác gì nhau?

**Ý chính.** `ON` quyết định row nào khớp; row bên trái không khớp vẫn được giữ với NULL. `WHERE` chạy sau khi đã điền NULL, và mọi so sánh với NULL là UNKNOWN, nên điều kiện trên table bên phải ở `WHERE` loại các row không khớp: `LEFT JOIN` thành `INNER JOIN`. Với `INNER JOIN` thì hai chỗ tương đương. Nêu ví dụ "đếm invoice tháng 2 của mọi customer".

**Hỏi nối tiếp.** Ngoại lệ là gì? (`WHERE right.id IS NULL`: chính là anti join.) Optimizer có tự đổi `LEFT JOIN` thành `INNER JOIN` không? (Có, khi chứng minh được điều kiện ở `WHERE` loại mọi row NULL.)

### 2. NOT IN và NOT EXISTS khác nhau thế nào?

**Ý chính.** Khi subquery không có NULL, cùng kết quả. Khi subquery có dù chỉ một NULL, `x NOT IN (...)` không bao giờ TRUE nên kết quả rỗng; `NOT EXISTS` vẫn đúng. Optimizer khó đổi `NOT IN` thành anti join vì ngữ nghĩa này. Mặc định viết `NOT EXISTS`; `NOT IN` với danh sách hằng hoặc column `NOT NULL` thì không sao.

**Hỏi nối tiếp.** `NULL NOT IN (subquery rỗng)` trả về gì? (TRUE: không có phần tử nào để so.) `IN` có bị ảnh hưởng tương tự không? (`IN` vẫn trả về đúng các row khớp; NULL chỉ làm row không khớp thành UNKNOWN thay vì FALSE, và `WHERE` loại cả hai.)

### 3. EXISTS, IN hay JOIN: cái nào nhanh hơn?

**Ý chính.** Trả lời theo ngữ nghĩa trước: `EXISTS` / `IN` là semi join, không nhân row; `JOIN` nhân row theo số row khớp và cần `DISTINCT` để gộp, mà `DISTINCT` còn gộp cả row vốn trùng. Về tốc độ, PostgreSQL và SQL Server hiện nay đưa `EXISTS` và `IN` về cùng plan semi join; hiểu biết cũ "EXISTS luôn nhanh hơn IN" đến từ các optimizer đời trước. Khẳng định bằng plan, không bằng niềm tin.

**Hỏi nối tiếp.** Khi nào `JOIN` đúng hơn? (Khi cần column của bảng bên phải.) Semi join hiện thế nào trong plan? (`Hash Semi Join` ở PostgreSQL, `Left Semi Join` ở SQL Server.)

### 4. Thêm một join vào báo cáo thì tổng tiền tăng gấp đôi. Vì sao, sửa thế nào?

**Ý chính.** Fan-out: join với quan hệ 1-n làm mỗi row bên 1 lặp n lần; hai nhánh 1-n cùng lúc (line và payment) cho tích của hai số. Cách sửa: aggregate từng nhánh về một row mỗi key trong subquery / CTE, rồi join các kết quả đó. Kiểm tra bằng cách đối chiếu tổng với một query đơn giản trên một table.

**Hỏi nối tiếp.** `COUNT(DISTINCT)` có cứu được không? (Chỉ cứu phép đếm; `SUM(DISTINCT amount)` sai khi có hai payment cùng số tiền.) Làm sao phát hiện sớm? (Ghi cardinality từng join khi viết query; test với dữ liệu có nhiều line và nhiều payment.)

### 5. Tìm customer không có invoice nào trong năm 2026

**Ý chính.** Anti join, và điều kiện năm phải nằm **bên trong** subquery: `NOT EXISTS (SELECT 1 FROM invoice i WHERE i.customer_id = c.id AND i.issued_on >= '2026-01-01' AND i.issued_on < '2027-01-01')`. Nếu dùng `LEFT JOIN`, điều kiện năm nằm trong `ON` và `WHERE i.id IS NULL`. Viết khoảng ngày nửa mở `[from, to)` để index trên `issued_on` dùng được và không lo phần giờ.

**Hỏi nối tiếp.** Index nào giúp query này? (`invoice (customer_id, issued_on)`: mỗi customer một index seek.) Bảng `customer` 10 triệu row thì sao? (Hash anti join, đọc mỗi bảng một lần; nested loop chỉ tốt khi số customer cần kiểm tra ít.)

### 6. Khi nào dùng FULL OUTER JOIN?

**Ý chính.** Đối soát hai nguồn mà mỗi bên có thể có row bên kia không có: tiền xuất invoice với tiền thu theo tháng, phí trong hệ thống với phí trên file EDI của hãng tàu. Key lấy bằng `COALESCE(a.key, b.key)`; lọc lệch bằng `WHERE a.key IS NULL OR b.key IS NULL OR a.amount <> b.amount`.

**Hỏi nối tiếp.** MySQL không có `FULL JOIN` thì làm sao? (`LEFT JOIN` `UNION ALL` phần `RIGHT` không khớp; dùng `UNION ALL` + anti join, không dùng `UNION` vì nó gộp mất các row trùng thật.) Nested loop có chạy được `FULL JOIN` không? (Nested loop chỉ giữ được row không khớp của bên ngoài; PostgreSQL vì vậy chỉ chạy `FULL JOIN` bằng hash join hoặc merge join, và báo lỗi nếu điều kiện join không hash hay merge được.)

### 7. LATERAL / CROSS APPLY dùng để làm gì?

**Ý chính.** Subquery trong `FROM` được tham chiếu column của row bên trái và chạy lại cho từng row: "mỗi customer lấy 3 invoice mới nhất" bằng `ORDER BY ... LIMIT 3` bên trong. Với index phù hợp, mỗi customer chỉ tốn một index seek đọc 3 row. `OUTER APPLY` / `LEFT JOIN LATERAL ... ON true` giữ cả customer không có row.

**Hỏi nối tiếp.** So với `ROW_NUMBER() OVER (PARTITION BY customer_id ...)`? (`ROW_NUMBER` đọc và sort mọi invoice; `LATERAL` thắng khi ít customer cần lấy và có index, thua khi gần như mọi customer đều cần.) Gọi một table-valued function cho từng row thì dùng gì? (`CROSS APPLY` trên SQL Server.)

## Tự kiểm tra {#self-check}

```quiz
q: `customer LEFT JOIN payment ON ... WHERE payment.paid_on >= '2026-02-01'`: customer chưa từng trả tiền có xuất hiện không?
- Có, với các column của payment là NULL
- Không: `NULL >= '2026-02-01'` là UNKNOWN nên WHERE loại row đó *
- Tùy engine
why: Row không khớp được điền NULL ở bước outer join, rồi `WHERE` chỉ giữ điều kiện TRUE. Đặt điều kiện trong `ON` thì customer đó còn lại.
q: `SELECT id FROM invoice WHERE id NOT IN (SELECT invoice_id FROM shipment)` với một shipment có `invoice_id` NULL trả về gì?
- Các invoice không có shipment
- Rỗng *
- Lỗi cú pháp
why: `x NOT IN (..., NULL)` là `... AND x <> NULL`, luôn UNKNOWN hoặc FALSE. `NOT EXISTS` trả về đúng invoice 105.
q: Delta Trade không có invoice. `SELECT c.name, COUNT(*) FROM customer c LEFT JOIN invoice i ON i.customer_id = c.id GROUP BY c.name` cho Delta Trade số mấy?
- 0
- 1 *
- NULL
why: `COUNT(*)` đếm row, kể cả row được điền NULL. Đếm `COUNT(i.id)` thì ra 0.
q: Acme Logistics và Cargo Hub đều ở VN, cả hai có invoice. `SELECT DISTINCT c.country FROM customer c JOIN invoice i ON ...` và `SELECT c.country FROM customer c WHERE EXISTS (...)` khác nhau thế nào?
- Giống nhau, chỉ khác tốc độ
- Bản DISTINCT ra 2 row (VN, SG), bản EXISTS ra 3 row (VN, SG, VN) *
- Bản EXISTS ra nhiều row hơn vì nhân theo invoice
why: Semi join giữ mỗi row bên trái đúng một lần, không gộp các row bên trái vốn trùng nhau; `DISTINCT` gộp cả chúng.
q: Invoice 101 có 2 line và 2 payment (600 và 400). Join invoice với cả line và payment rồi `SUM(p.amount)` ra bao nhiêu?
- 1000
- 2000 *
- 4000
why: Mỗi payment lặp lại theo 2 line, nên có 4 row: 600, 600, 400, 400. Aggregate payment theo invoice trước rồi mới join.
q: `FROM a LEFT JOIN b ON b.a_id = a.id JOIN c ON c.b_id = b.id`: row của `a` không có `b` thì sao?
- Được giữ, các column của b và c là NULL
- Bị loại, vì `c.b_id = NULL` không TRUE ở inner join phía sau *
- Được giữ nếu c có row với `b_id` NULL
why: Join đọc từ trái sang phải; inner join với c loại mọi row có `b.id` NULL. Dùng `LEFT JOIN c` hoặc `a LEFT JOIN (b JOIN c ON ...) ON ...`.
```

# Thực hành {#practice}

## Ví dụ thực tế {#worked-example}

**Đề.** Kế toán cần báo cáo công nợ: với **mọi** customer (kể cả chưa có invoice), số invoice, tổng tiền đã xuất, tổng đã thu, còn nợ. Dùng schema ở đầu bài.

**Bản viết vội.** Join hết rồi gộp:

```sql
SELECT c.name,
       COUNT(i.id)   AS invoices,
       SUM(i.total)  AS invoiced,
       SUM(p.amount) AS paid
FROM customer c
LEFT JOIN invoice i ON i.customer_id = c.id
LEFT JOIN payment p ON p.invoice_id = i.id
GROUP BY c.id, c.name
ORDER BY c.id;
```

| name | invoices | invoiced | paid |
| --- | --- | --- | --- |
| Acme Logistics | 4 | 2800 | 1300 |
| Blue Ocean | 1 | 700 | 700 |
| Cargo Hub | 1 | 1200 | 500 |
| Delta Trade | 0 | NULL | NULL |

Acme Logistics có 3 invoice tổng 1800, báo cáo ghi 4 invoice và 2800. Đọc theo cardinality: `invoice → payment` là 1-n, invoice 101 có 2 payment nên row của nó lặp 2 lần; `COUNT(i.id)` đếm 101 hai lần và `SUM(i.total)` cộng 1000 hai lần. Cột `paid` tình cờ đúng vì không có nhánh 1-n thứ hai; thêm `invoice_line` vào là nó cũng sai. Delta Trade ra NULL thay vì 0.

**Phân tích.** Mỗi chỉ số có một "hạt" riêng: số invoice và tiền xuất ở hạt invoice, tiền thu ở hạt payment. Gộp mỗi nhánh về đúng một row mỗi customer, rồi mới join với `customer` (quan hệ 1-1 với kết quả gộp nên không còn fan-out):

```sql
WITH inv AS (
  SELECT customer_id, COUNT(*) AS invoices, SUM(total) AS invoiced
  FROM invoice
  GROUP BY customer_id
), paid AS (
  SELECT i.customer_id, SUM(p.amount) AS paid
  FROM payment p
  JOIN invoice i ON i.id = p.invoice_id
  GROUP BY i.customer_id
)
SELECT c.name,
       COALESCE(inv.invoices, 0)                          AS invoices,
       COALESCE(inv.invoiced, 0)                          AS invoiced,
       COALESCE(paid.paid, 0)                             AS paid,
       COALESCE(inv.invoiced, 0) - COALESCE(paid.paid, 0) AS outstanding
FROM customer c
LEFT JOIN inv  ON inv.customer_id  = c.id
LEFT JOIN paid ON paid.customer_id = c.id
ORDER BY c.id;
```

| name | invoices | invoiced | paid | outstanding |
| --- | --- | --- | --- | --- |
| Acme Logistics | 3 | 1800 | 1300 | 500 |
| Blue Ocean | 1 | 700 | 700 | 0 |
| Cargo Hub | 1 | 1200 | 500 | 700 |
| Delta Trade | 0 | 0 | 0 | 0 |

**Kiểm tra chéo.** Tổng cột `invoiced` (3700) phải bằng `SELECT SUM(total) FROM invoice`, tổng `paid` (2500) bằng `SELECT SUM(amount) FROM payment`. Một query báo cáo tiền nên luôn có phép đối chiếu này trong test.

**Công nợ tại một ngày.** Kế toán hay hỏi "tính đến cuối tháng 2". Điều kiện ngày đặt **trong từng CTE** (`WHERE issued_on <= '2026-02-28'` ở `inv`, `WHERE p.paid_on <= '2026-02-28'` ở `paid`), không đặt ở query ngoài, vì query ngoài chỉ còn các tổng. Kết quả: Acme Logistics 2 invoice, xuất 1500, thu 1000, nợ 500 (invoice 105 chưa phát hành, payment 2 ngày 2026-02-05 đã tính); ba customer còn lại không đổi.

**Phần việc kèm theo: shipment chưa xuất invoice.** Đây là lọc trên chính table `shipment`, không cần anti join: `WHERE s.invoice_id IS NULL`, join `customer` để lấy tên. Kết quả: shipment 5 (Cargo Hub, ETD 2026-03-05) và shipment 6 (Delta Trade, ETD 2026-03-06).

**Trên production.** Với table lớn, hai CTE đọc toàn bộ `invoice` và `payment`. Báo cáo theo một tenant hay một kỳ thì đặt điều kiện `tenant_id` và khoảng ngày vào trong CTE để chúng đọc theo index `(tenant_id, customer_id)` / `(tenant_id, issued_on)`; nếu báo cáo chạy liên tục, cân nhắc giữ số dư trong một table tổng hợp cập nhật cùng transaction với payment (xem mục Normalization).

## Bài tập {#exercises}

Dùng schema và dữ liệu ở đầu bài. Kết quả mong đợi đã chạy thật trên SQLite.

### Bài 1: có shipment nhưng chưa có invoice trong tháng 3

Liệt kê customer có ít nhất một shipment với ETD trong tháng 3/2026 nhưng không có invoice nào phát hành trong tháng 3/2026. Không dùng `DISTINCT`.

| id | name |
| --- | --- |
| 3 | Cargo Hub |
| 4 | Delta Trade |

**Làm đúng là.** Một `EXISTS` và một `NOT EXISTS`, điều kiện tháng nằm trong subquery, viết khoảng nửa mở `>= '2026-03-01' AND < '2026-04-01'`. Acme Logistics không có mặt vì có invoice 105 ngày 2026-03-02.

### Bài 2: invoice chưa trả đủ

Với mỗi invoice còn nợ: id, tên customer, total, đã trả, còn nợ; sắp theo còn nợ giảm dần.

| id | name | total | paid | outstanding |
| --- | --- | --- | --- | --- |
| 104 | Cargo Hub | 1200 | 500 | 700 |
| 102 | Acme Logistics | 500 | 0 | 500 |

**Làm đúng là.** Payment được gộp theo `invoice_id` trước khi join (`LEFT JOIN`, vì 102 chưa có payment nào), `COALESCE(paid, 0)`, và invoice 102 có mặt. Viết `JOIN payment` thường là mất 102.

### Bài 3: invoice liền trước, không dùng window function

Với mỗi invoice, cho id của invoice liền trước của cùng customer (theo `issued_on`, hòa thì theo `id`); không có thì NULL. Không dùng `LAG`.

| id | customer_id | issued_on | prev_invoice_id |
| --- | --- | --- | --- |
| 101 | 1 | 2026-01-05 | NULL |
| 102 | 1 | 2026-01-20 | 101 |
| 105 | 1 | 2026-03-02 | 102 |
| 103 | 2 | 2026-01-20 | NULL |
| 104 | 3 | 2026-02-10 | NULL |

**Làm đúng là.** Self join `invoice cur LEFT JOIN invoice prev` với `prev` đứng trước `cur`, cộng một `NOT EXISTS` loại mọi `prev` có invoice `mid` nằm giữa; so sánh theo cặp `(issued_on, id)` để không bỏ sót hai invoice cùng ngày. Đối chiếu với `LAG(id) OVER (PARTITION BY customer_id ORDER BY issued_on, id)`: cùng kết quả. Giải thích vì sao bản self join tốn hơn nhiều khi một customer có hàng nghìn invoice (mỗi cặp `cur`, `prev` lại kiểm tra các `mid`), trong khi `LAG` chỉ cần một lần sort.

### Bài 4: tìm lỗi

Query sau phải liệt kê **mọi** customer kèm số tiền thu trong tháng 1/2026 (không thu thì 0):

```sql
SELECT c.name, SUM(p.amount) AS paid_in_january
FROM customer c
LEFT JOIN invoice i ON i.customer_id = c.id
LEFT JOIN payment p ON p.invoice_id = i.id
WHERE p.paid_on >= '2026-01-01' AND p.paid_on < '2026-02-01'
GROUP BY c.id, c.name;
```

Nó chỉ trả về một row: Acme Logistics, 600. Sửa để ra:

| name | paid_in_january |
| --- | --- |
| Acme Logistics | 600 |
| Blue Ocean | 0 |
| Cargo Hub | 0 |
| Delta Trade | 0 |

**Làm đúng là.** Chỉ ra điều kiện ngày ở `WHERE` biến `LEFT JOIN payment` thành inner join; chuyển nó vào `ON` của `payment`, bọc `COALESCE(SUM(p.amount), 0)`. Payment 3 ngày 2026-02-01 không tính vì khoảng là nửa mở.

## Tài liệu tham khảo {#references}

- [PostgreSQL: Table Expressions](https://www.postgresql.org/docs/current/queries-table-expressions.html): mục 7.2.1.1 Joined Tables (định nghĩa từng loại join, `ON` so với `WHERE`) và 7.2.1.5 LATERAL Subqueries.
- [PostgreSQL: Subquery Expressions](https://www.postgresql.org/docs/current/functions-subquery.html): `EXISTS`, `IN`, `NOT IN` và kết quả khi có NULL.
- [PostgreSQL: Combining Queries](https://www.postgresql.org/docs/current/queries-union.html): `UNION`, `INTERSECT`, `EXCEPT` và cách chúng bỏ duplicate.
- [SQL Server: FROM clause plus JOIN, APPLY, PIVOT](https://learn.microsoft.com/en-us/sql/t-sql/queries/from-transact-sql): cú pháp join và `CROSS APPLY` / `OUTER APPLY`.
- [SQL Server: EXCEPT and INTERSECT](https://learn.microsoft.com/en-us/sql/t-sql/language-elements/set-operators-except-and-intersect-transact-sql)
- [MariaDB: Semi-join subquery optimizations](https://mariadb.com/docs/server/ha-and-performance/optimization-and-tuning/query-optimizations/subquery-optimizations/semi-join-subquery-optimizations): các chiến lược vật lý để chạy một semi join.
- [PostgreSQL Exercises](https://pgexercises.com/): phần Joins and Subqueries để luyện tay.
