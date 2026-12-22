# Lý thuyết {#theory}

## Bài toán {#problem}

Một bài **Data Structure Design** cho một class với vài method và yêu cầu complexity cho **từng** method. Không data structure có sẵn nào đáp ứng mọi method cùng lúc, nên ta ghép vài data structure quen thuộc (HashMap, array, linked list, stack, heap), mỗi cái lo một thao tác. Bên trong class có một **representation invariant**: điều kiện ràng buộc các data structure với nhau, phải đúng trước và sau mọi method.

Bài gốc dùng suốt phần lý thuyết:

**LRU Cache.** Cache chứa tối đa `C` cặp key–value (1 ≤ C ≤ 3000), nhận tới 2·10⁵ lời gọi:

- `get(key)`: trả về value của `key`, không có thì trả về -1.
- `put(key, value)`: thêm mới hoặc sửa value. Nếu phải thêm key mới khi cache đã đủ `C` key, bỏ key **lâu nhất chưa được dùng** (LRU: least recently used) trước.
- `get` hay `put` một key đang có đều tính là **dùng** key đó. Cả hai method phải chạy O(1) average.

Ký hiệu dùng suốt bài:

- `K` là tập key đang lưu, `|K| ≤ C`.
- **Thứ tự dùng**: các key của `K` xếp theo lần dùng gần nhất, mới nhất trước. Key LRU là key đứng cuối.
- Trong bảng, `1:10` nghĩa là key 1, value 10; `⇄` là hai pointer `next`/`prev` giữa hai node kề nhau.

Ví dụ với `C = 2`: `put(1,10)`, `put(2,20)`, `get(1)` trả về 10, `put(3,30)` bỏ key 2 (lâu nhất chưa dùng), `get(2)` trả về -1.

## Ý tưởng {#idea}

**Brute force.** `HashMap` giữ value, cộng một `ArrayList` các key theo thứ tự dùng. Mỗi `get`/`put` phải tìm key trong list rồi dời nó lên đầu: **O(C)** mỗi lời gọi. Với C = 3000 và 2·10⁵ lời gọi là cỡ 6·10⁸ thao tác, quá chậm.

**Phần bị thừa.** Ta dò cả list chỉ để biết key đang **nằm ở đâu** trong thứ tự dùng, trong khi HashMap đã tra key trong O(1).

**Quan sát then chốt.** Liệt kê từng thao tác cần làm và chọn data structure cho riêng thao tác đó:

| Thao tác | Yêu cầu | Data structure |
| --- | --- | --- |
| Tìm chỗ của một key | O(1) | `HashMap` key → **node** (không chỉ value) |
| Đưa một node bất kỳ lên đầu | O(1) | **doubly** linked list: gỡ node cần node đứng trước, `prev` cho ngay |
| Bỏ key lâu nhất chưa dùng | O(1) | node cuối list, ngay trước sentinel `tail` |

Map lưu **pointer tới node**, nên map trả lời "node của key này ở đâu", còn list giữ "thứ tự dùng". Hai **sentinel** `head` và `tail` không chứa dữ liệu, để node thật nào cũng có node đứng trước và đứng sau: không phải kiểm tra `null`.

## Thuật toán {#algorithm}

1. `get(key)`: tra map; không có thì trả về -1. Có thì gỡ node khỏi list, chèn ngay sau `head`, trả về value.
2. `put(key, value)`: nếu key có rồi, sửa value, gỡ node ra. Nếu chưa có: khi map đủ `C` key, gỡ node `tail.prev` và xoá key của nó khỏi map; tạo node mới, thêm vào map. Cuối cùng chèn node ngay sau `head`.

```java
class LRUCache {
    private static class Node {
        int key, val;                                  // the key is needed to evict from the map
        Node prev, next;
        Node(int key, int val) { this.key = key; this.val = val; }
    }
    private final int capacity;
    private final Map<Integer, Node> map = new HashMap<>();   // key -> its node
    private final Node head = new Node(0, 0), tail = new Node(0, 0); // sentinels: no null checks

    LRUCache(int capacity) {
        this.capacity = capacity;
        head.next = tail;
        tail.prev = head;
    }

    int get(int key) {
        Node node = map.get(key);
        if (node == null) return -1;
        unlink(node);
        addFront(node);                                // used just now: most recent
        return node.val;
    }

    void put(int key, int value) {
        Node node = map.get(key);
        if (node != null) {                            // existing key: update, mark as used
            node.val = value;
            unlink(node);
        } else {
            if (map.size() == capacity) {              // full: evict the least recent
                Node lru = tail.prev;
                unlink(lru);
                map.remove(lru.key);
            }
            node = new Node(key, value);
            map.put(key, node);
        }
        addFront(node);
    }

    private void unlink(Node n) {
        n.prev.next = n.next;
        n.next.prev = n.prev;
    }

    private void addFront(Node n) {                    // right after head
        n.prev = head;
        n.next = head.next;
        head.next.prev = n;
        head.next = n;
    }
}
```

## Tính đúng đắn {#correctness}

Với một class, "vòng lặp" là chuỗi lời gọi method. Ta chứng minh **representation invariant** đúng sau mọi lời gọi; khi nó đúng, mỗi method trả về đúng như đặc tả.

**Bất biến.** (R1) tập key trong map bằng tập key của các node trong list, và `map.get(k)` là node có `key == k`; (R2) list từ `head` tới `tail` xếp đúng thứ tự dùng, mới nhất ngay sau `head`; (R3) `map.size() ≤ C`; (R4) list là doubly linked list hợp lệ: với mọi node `n` giữa hai sentinel, `n.next.prev == n` và `n.prev.next == n`.

- **Khởi tạo.** Map rỗng, `head ⇄ tail`: cả bốn điều đúng.
- **Duy trì, `get` trúng.** `unlink` rồi `addFront` giữ (R4), không đổi tập key (R1, R3), và đưa key vừa dùng lên đầu (R2). `get` trượt không đổi gì; một key không có trong cache thì không "được dùng".
- **Duy trì, `put` key đã có.** Sửa value, đưa node lên đầu: như `get` trúng.
- **Duy trì, `put` key mới khi đầy.** Theo (R2), `tail.prev` là key LRU, đúng key đề bắt bỏ. Node lưu `key` nên xoá được nó khỏi map, giữ (R1). Sau đó `size = C - 1`, thêm key mới thành `C`: giữ (R3). Node mới lên đầu vì vừa được dùng: giữ (R2).
- **Kết luận.** Theo (R1), `get` trả về đúng value đang lưu hoặc -1; theo (R2), `put` luôn bỏ đúng key LRU.

## Độ phức tạp {#complexity}

- **Time.** Mỗi method tra map một lần (O(1) expected với hash tốt) và sửa một số cố định pointer, không có vòng lặp: **O(1) average**.
- **Space.** `C` node và `C` entry trong map: **O(C)**.

| Cách giữ thứ tự dùng | `get` / `put` | Ghi chú |
| --- | --- | --- |
| `ArrayList` key, dò và dời | O(C) | đơn giản nhưng quá chậm |
| `TreeMap` thời điểm dùng → key | O(log C) | cần thêm map key → thời điểm |
| `LinkedHashMap(C, 0.75f, true)` + `removeEldestEntry` | O(1) | Java có sẵn; nên nói ra khi phỏng vấn |
| `HashMap` + doubly linked list tự cài | O(1) | điều người phỏng vấn thường muốn thấy |

O(1) ở đây là **expected**: hash table chỉ O(1) trung bình khi các key được hash đều (CLRS, chương 11).

## Các dạng {#variants}

Công thức chung của mọi dạng: liệt kê thao tác và complexity đề đòi → chọn data structure cho từng thao tác → viết representation invariant → kiểm tra **mọi** method giữ nó.

### HashMap + Doubly Linked List {#hash-list}

**Dấu hiệu:** cần tra theo key O(1) **và** một thứ tự thay đổi liên tục (dùng gần nhất, số lần dùng); phải bỏ phần tử ở đầu thứ tự đó.

**Khác template:** LRU Cache là template. LFU Cache bỏ key **ít được dùng nhất**, hoà thì bỏ key lâu nhất chưa dùng: map key → (value, freq); map freq → `LinkedHashSet` các key (giữ thứ tự LRU trong cùng tần suất); biến `minFreq`. Khi dùng một key, chuyển nó từ nhóm `f` sang nhóm `f + 1`; nếu nhóm `f` vừa rỗng và `f == minFreq` thì `minFreq++`. Thêm key mới thì `minFreq = 1`. Với `C = 2`: `put(1,1)`, `put(2,2)`, `get(1)` → 1, `put(3,3)` bỏ key 2 (tần suất 1), `get(2)` → -1, `get(3)` → 3, `put(4,4)` bỏ key 1 (key 1 và 3 cùng tần suất 2, key 1 dùng lâu hơn), `get(1)` → -1, `get(3)` → 3, `get(4)` → 4. All O`one Data Structure đi tiếp: doubly linked list các **bucket** theo số đếm, mỗi bucket giữ tập key, để lấy key có số đếm min/max trong O(1).

### Augmented Stack {#augmented}

**Dấu hiệu:** stack phải trả lời thêm một câu hỏi (min, max, tần suất) sau mỗi thao tác, trong O(1).

**Khác template:** lưu kèm mỗi phần tử thông tin **tại thời điểm push**. Min Stack push cặp (giá trị, min của nó và mọi phần tử bên dưới):

```text
thao tác  trả về  stack (bottom → top): (giá trị, min)
push(5)   —       (5, 5)
push(3)   —       (5, 5) (3, 3)
push(7)   —       (5, 5) (3, 3) (7, 3)
push(2)   —       (5, 5) (3, 3) (7, 3) (2, 2)
getMin()  2       (5, 5) (3, 3) (7, 3) (2, 2)
pop()     2       (5, 5) (3, 3) (7, 3)
getMin()  3       (5, 5) (3, 3) (7, 3)
pop()     7       (5, 5) (3, 3)
getMin()  3       (5, 5) (3, 3)
```

Chỉ giữ một biến `min` là sai: pop đúng phần tử nhỏ nhất thì không khôi phục được min cũ. Design a Stack With Increment Operation dùng **lazy** update: `inc[i]` là lượng cộng còn nợ cho các vị trí `0..i`; `increment(k, val)` chỉ cộng vào `inc[min(k, size) - 1]`, `pop` trả `a[top] + inc[top]` rồi chuyển `inc[top]` xuống vị trí dưới, mọi thao tác O(1). Maximum Frequency Stack: map giá trị → tần suất, map tần suất → stack các giá trị, biến `maxFreq`; pop lấy top của nhóm `maxFreq`. Push `5,7,5,7,4,5` rồi pop bốn lần cho `5, 7, 5, 4`.

### Array + Index Map {#index-map}

**Dấu hiệu:** cần thêm, xoá **theo giá trị** và lấy phần tử ngẫu nhiên đều, hoặc tra theo hai chiều (vị trí → giá trị và giá trị → vị trí).

**Khác template:** một `ArrayList` giữ giá trị (lấy ngẫu nhiên bằng index ngẫu nhiên), một `HashMap` giá trị → index. Xoá ở giữa array phải dời mọi phần tử phía sau, nên **chép phần tử cuối vào chỗ bị xoá** rồi bỏ phần tử cuối:

```java
boolean remove(int x) {
    Integer i = pos.get(x);
    if (i == null) return false;
    int last = vals.get(vals.size() - 1);
    vals.set(i, last);                             // the last element fills the hole
    pos.put(last, i);                              // ...and its index changes
    vals.remove(vals.size() - 1);
    pos.remove(x);                                 // after the put: x may be the last
    return true;
}
```

```text
trước       vals = [10, 20, 30, 40]  pos: 10→0 20→1 30→2 40→3
remove(20)  vals = [10, 40, 30]      pos: 10→0 40→1 30→2
```

Bất biến: `pos.get(vals.get(i)) == i` với mọi `i`. Hai dòng `pos.put(last, i)` và `pos.remove(x)` phải đúng thứ tự đó, để trường hợp `x` chính là phần tử cuối vẫn đúng. Bản cho phép trùng giá trị giữ giá trị → **tập** index. Design a Number Container System giữ hai map nghịch đảo: index → số, và số → `TreeSet` các index (lấy index nhỏ nhất); đổi số ở một index phải xoá index đó khỏi tập của số cũ.

### Build from Scratch {#from-scratch}

**Dấu hiệu:** "design HashMap / HashSet / linked list / dynamic array" mà không được dùng thư viện tương ứng.

**Khác template:** tự cài cơ chế bên trong. HashMap bằng **separate chaining**: array các bucket, mỗi bucket là một singly linked list các entry, bucket của key là `hash(key) & (m - 1)` với `m` là luỹ thừa của 2:

```java
void put(int key, int value) {
    int i = index(key);
    for (Entry e = buckets[i]; e != null; e = e.next)
        if (e.key == key) { e.val = value; return; }  // existing key: overwrite
    buckets[i] = new Entry(key, value, buckets[i]);   // new key: insert at the bucket head
}
```

Load factor (số entry / số bucket) càng nhỏ thì mỗi bucket càng ngắn; khi nó vượt ngưỡng, gấp đôi số bucket và chia lại, chi phí amortized O(1) như dynamic array (CLRS mục 17.4). Dynamic Array (HackerRank) luyện `ArrayList` lồng nhau với phép thêm amortized O(1). Design Linked List cài `get`, `addAtHead`, `addAtTail`, `addAtIndex`, `deleteAtIndex` với một sentinel đứng trước node đầu.

### Merge Feeds with a Heap {#feed}

**Dấu hiệu:** mỗi user có một list sự kiện theo thời gian; cần k sự kiện mới nhất gộp từ nhiều user.

**Khác template:** map user → list tweet (kèm thời điểm), map user → tập người đang follow. News feed là **K-way merge**: heap chứa tweet mới nhất của mỗi người được follow, poll 10 lần, mỗi lần offer tweet kế tiếp của cùng người. Dạng này được giảng kỹ trong pattern K-way Merge.

## Nhận diện và phân biệt {#recognition}

| Dấu hiệu trong đề | Kết luận |
| --- | --- |
| Tra theo key O(1) và bỏ phần tử theo thứ tự dùng / tần suất | HashMap + Doubly Linked List |
| Stack cần min, max hay tần suất sau mỗi thao tác | Augmented Stack |
| Xoá theo giá trị và lấy ngẫu nhiên O(1), tra hai chiều | Array + Index Map |
| "Design HashMap / linked list" không dùng thư viện | Build from Scratch |
| Feed gộp từ nhiều list có thời gian | Merge Feeds with a Heap |
| Đề là một class với các method và complexity cho từng method | Nghĩ tới pattern này |

| Lựa chọn dễ nhầm | Khi nào dùng | Vì sao cái kia sai |
| --- | --- | --- |
| HashMap + doubly linked list | thứ tự thay đổi bằng cách đưa **một phần tử bất kỳ** lên đầu | `PriorityQueue` không xoá được phần tử bất kỳ trong O(log n) (Java tốn O(n)), và không cần thứ tự tổng quát |
| Heap | thứ tự theo **giá trị** (thời gian, độ ưu tiên) của nhiều nguồn | List theo thứ tự dùng không sort theo giá trị |
| Singly linked list | chỉ thêm, bỏ ở đầu | Gỡ một node ở giữa cần node đứng trước: singly phải dò lại từ đầu, O(n) |

## Lỗi thường gặp {#pitfalls}

- **Không biết xoá key nào khỏi map khi evict.** Nguyên nhân: node không lưu `key`. Sửa: node giữ cả `key` lẫn `val` (LRU Cache).
- **Một key vô tội bị bỏ.** Nguyên nhân: evict trước khi kiểm tra key đã tồn tại. Sửa: key có rồi thì chỉ sửa value và đưa lên đầu, không evict (LRU Cache).
- **Bỏ sai key sau vài lần `get`.** Nguyên nhân: quên cập nhật `minFreq` khi nhóm của nó vừa rỗng, hoặc không đặt lại 1 khi thêm key mới. Sửa: cập nhật trong `touch` và `put` (LFU Cache).
- **`getMin` sai sau khi pop phần tử nhỏ nhất.** Nguyên nhân: chỉ giữ một biến `min`. Sửa: lưu min kèm từng phần tử (Min Stack).
- **Lần xoá sau xoá nhầm chỗ.** Nguyên nhân: swap với phần tử cuối nhưng quên cập nhật index của nó trong map, hoặc `pos.remove(x)` trước `pos.put(last, i)` khi `x` là phần tử cuối. Sửa: đúng thứ tự như code trên (Insert Delete GetRandom O(1)).
- **Update chạm vào mọi phần tử.** Nguyên nhân: `increment` cộng thẳng vào k phần tử, O(k). Sửa: lazy `inc[]`, đẩy xuống khi pop (Design a Stack With Increment Operation).

## Tự kiểm tra {#self-check}

```quiz
q: Vì sao LRU Cache cần **doubly** linked list?
- Để duyệt list theo hai chiều khi in
- Gỡ một node ở giữa phải sửa node đứng trước nó; `prev` cho node đó trong O(1) *
- Vì singly linked list không có sentinel
why: Với singly linked list phải đi từ `head` để tìm node đứng trước, O(C); `prev` làm việc đó trong O(1).
q: Vì sao node của LRU Cache phải lưu cả `key`?
- Để `get` nhanh hơn
- Khi evict ta cầm node `tail.prev` và cần key của nó để xoá khỏi map *
- Vì HashMap không cho lưu node
why: Map tra key → node, không tra ngược được; node phải tự biết key của nó để giữ bất biến map và list cùng tập key.
q: Cache đầy, gọi `put` với một key **đã có**. Phải làm gì?
- Evict key LRU rồi thêm key mới
- Sửa value, đưa node lên đầu, không evict *
- Bỏ qua lời gọi
why: Số key không đổi nên không cần chỗ mới; evict lúc này là bỏ oan một key khác.
q: Insert Delete GetRandom O(1) xoá phần tử ở giữa `ArrayList` thế nào cho O(1)?
- `list.remove(i)`
- Chép phần tử cuối vào chỗ `i`, cập nhật index của nó trong map, rồi bỏ phần tử cuối *
- Đánh dấu ô `i` là rỗng
why: `remove(i)` dời mọi phần tử phía sau, O(n); chép phần tử cuối vào lỗ hổng chỉ sửa một ô và một entry của map.
q: Đề: stack có thêm `getMax()` O(1), và `pop()` trả về phần tử có tần suất cao nhất. Dạng nào?
- HashMap + Doubly Linked List
- Augmented Stack *
- Array + Index Map
why: Stack cần trả lời thêm câu hỏi sau mỗi thao tác: lưu kèm thông tin lúc push, hoặc nhóm phần tử theo tần suất.
```

# Thực hành {#practice}

## Bài mẫu: LRU Cache {#worked-example}

**Phân tích đề.** Class có `get` và `put`, cả hai O(1) average; sức chứa tới 3000, tới 2·10⁵ lời gọi; "dùng" gồm cả `get` lẫn `put` một key đang có.

**Chọn dạng.** Cần tra theo key O(1) và bỏ phần tử ở cuối một thứ tự dùng thay đổi liên tục: HashMap + Doubly Linked List, dùng nguyên template.

**Dry run** với `C = 2`:

```text
thao tác    trả về  head → … → tail (mới → cũ)  map có key
put(1, 10)  —       1:10                        1
put(2, 20)  —       2:20 ⇄ 1:10                 1, 2
get(1)      10      1:10 ⇄ 2:20                 1, 2
put(3, 30)  —       3:30 ⇄ 1:10  (đầy: bỏ 2)    1, 3
get(2)      -1      3:30 ⇄ 1:10                 1, 3
put(4, 40)  —       4:40 ⇄ 3:30  (đầy: bỏ 1)    3, 4
get(1)      -1      4:40 ⇄ 3:30                 3, 4
get(3)      30      3:30 ⇄ 4:40                 3, 4
get(4)      40      4:40 ⇄ 3:30                 3, 4
```

Cột cuối luôn chứa đúng các key của list: bất biến (R1). Phóng to `get(1)` ở dòng 3, vẽ cả hai sentinel:

```text
trước get(1)   head ⇄ 2:20 ⇄ 1:10 ⇄ tail
map.get(1)     → node 1:10
unlink(1)      head ⇄ 2:20 ⇄ tail          sửa 2:20.next và tail.prev
addFront(1)    head ⇄ 1:10 ⇄ 2:20 ⇄ tail   sửa 4 pointer quanh head
```

**Code.** Template ở phần Thuật toán. Trong phỏng vấn nên nói thêm cách có sẵn của Java, rồi cài tay như template nếu được yêu cầu:

```java
class LRUCache extends LinkedHashMap<Integer, Integer> {
    private final int capacity;
    LRUCache(int capacity) {
        super(capacity, 0.75f, true);                  // true: iterate in access order
        this.capacity = capacity;
    }
    int get(int key) { return getOrDefault(key, -1); }
    void put(int key, int value) { super.put(key, value); }
    @Override
    protected boolean removeEldestEntry(Map.Entry<Integer, Integer> eldest) {
        return size() > capacity;                      // evict after inserting the (C+1)-th key
    }
}
```

**Độ phức tạp.** O(1) average mỗi lời gọi, O(C) space.

**Edge case.**

- `C = 1`: `put(1,1)`, `put(1,2)` không evict, `get(1)` trả về 2; `put(2,3)` bỏ key 1.
- Cache đầy, `put` một key đã có: chỉ sửa value, không bỏ key nào.
- `get` một key không có: trả về -1 và **không** đổi thứ tự dùng.
- Hai sentinel làm `unlink` và `addFront` không cần nhánh `if` nào, kể cả khi list chỉ có một node.

## Luyện template {#template-drill}

```parsons
title: LRU Cache: HashMap + doubly linked list
---
int get(int key) {
    Node node = map.get(key);
    if (node == null) return -1;
    unlink(node);
    addFront(node);                                // @key
    return node.val;
}

void put(int key, int value) {
    Node node = map.get(key);
    if (node != null) {
        node.val = value;
        unlink(node);
    } else {
        if (map.size() == capacity) {              // @key
            Node lru = tail.prev;                  // @key
            unlink(lru);
            map.remove(lru.key);                   // @key
        }
        node = new Node(key, value);
        map.put(key, node);
    }
    addFront(node);
}
```

## Tài liệu tham khảo {#references}

- CLRS (Cormen, Leiserson, Rivest, Stein), Introduction to Algorithms, 3rd ed., chương 10, mục 10.2 "Linked lists" (doubly linked list với sentinel); chương 11 "Hash Tables", mục 11.2 "Hash tables" (separate chaining, phân tích O(1) trung bình); chương 17, mục 17.4 "Dynamic tables".
- Sedgewick, Wayne, Algorithms, 4th ed., mục 3.4 "Hash Tables"; mục 1.3 "Bags, Queues, and Stacks".
- [Java 21: LinkedHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html): access order và `removeEldestEntry`.
- [freeCodeCamp: Data Structures Easy to Advanced Course](https://www.youtube.com/watch?v=RBSGKlAvoiM)
- [LeetCode tag: Design](https://leetcode.com/problem-list/design/)
