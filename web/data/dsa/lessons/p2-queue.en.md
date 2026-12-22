# Theory {#theory}

## The problem {#problem}

A **queue** is an abstract data type that holds a sequence, adds at the **back** and removes from the **front**. What goes in first comes out first: FIFO (first in, first out).

| Operation | Meaning | Java (`Deque<Integer> q = new ArrayDeque<>()`) | Time |
| --- | --- | --- | --- |
| enqueue(x) | add `x` at the back | `q.addLast(x)` or `q.offer(x)` | O(1) amortized |
| dequeue() | remove and return the front | `q.pollFirst()` or `q.poll()` | O(1) |
| front() | look at the front without removing it | `q.peekFirst()` or `q.peek()` | O(1) |
| size(), isEmpty() | how many, whether empty | `q.size()`, `q.isEmpty()` | O(1) |

`ArrayDeque` is a circular array that grows when full; `poll` and `peek` return `null` on an empty queue, while `remove` and `element` throw. Do not use `ArrayList.remove(0)` as a dequeue: it shifts every remaining element, O(n).

The Queue pattern solves problems where items **arrive over time** and are handled **in arrival order**; at any moment the items still "in effect" form a contiguous run of the arrival order, oldest at the front. The base problem used throughout the theory:

**Number of Recent Calls.** Calls `ping(t)` arrive with strictly increasing `t` (1 ≤ t ≤ 10⁹, at most 10⁴ calls). After each call, return how many calls happened in `[t - 3000, t]`, including the one just made.

Notation used throughout:

- `t_1 < t_2 < … < t_m` are the timestamps in arrival order; `W = 3000` is the window length.
- Call `j` is **in effect** at call `i` when `j ≤ i` and `t_j ≥ t_i - W`. The answer at call `i` is `count(i)`, the number of calls in effect.
- `Q` is the queue, written front to back: `Q = [100, 3001]` means 100 is at the front.

Example: timestamps `1, 100, 3001, 3002` give `1, 2, 3, 3`. At the last call the window is `[2, 3002]`, so the call at time 1 has expired.

## The idea {#idea}

**Brute force.** Keep every timestamp in a list; on each call, count the ones in `[t - W, t]`. Call `i` costs O(i), all `m` calls cost **Θ(m²)**, and the list keeps every timestamp forever even after it is useless.

**The wasted work.** Since `t` strictly increases, the cutoff `t - W` never decreases: a call that has expired stays expired **forever**. Counting it again at every later call is waste.

**Key observation.** Expired calls are always the **oldest** ones, a prefix of the arrival order. So they leave the set of calls in effect from the **front**, while new calls join at the **back**: exactly a queue. On each call, add `t` at the back, then remove from the front until the front is in effect; the queue size is the answer.

```text
t     cutoff t - 3000  removed  Q after the step    answer
1     -2999            —        [1]                 1
100   -2900            —        [1, 100]            2
3001  1                —        [1, 100, 3001]      3
3002  2                1        [100, 3001, 3002]   3
```

## The algorithm {#algorithm}

1. Create an empty queue `Q`.
2. When `ping(t)` arrives: add `t` at the back of `Q`.
3. While the front of `Q` is less than `t - W`: remove it.
4. Return `Q.size()`.

```java
class RecentCounter {
    static final int W = 3000;                         // window length
    private final Deque<Integer> q = new ArrayDeque<>(); // timestamps in [t - W, t], oldest first

    int ping(int t) {
        q.addLast(t);                                  // the newest call is always inside
        while (q.peekFirst() < t - W) q.pollFirst();   // expired calls form a prefix
        return q.size();
    }
}
```

The shape shared by the whole pattern: new items join at the **back**, items whose role is over leave from the **front**, and "is its role over" only needs checking at the front because arrival order is also expiry order.

## Correctness {#correctness}

**Invariant.** After `ping(t_i)` returns, `Q` holds exactly the timestamps `t_j` in effect at call `i`, increasing from front to back.

- **Initialization.** Before the first call, `Q` is empty and there are no calls.
- **Maintenance.** Assume the invariant holds after call `i - 1`. Since `t_i > t_(i-1)`, the new cutoff `t_i - W` is larger than the old one: every `j < i` in effect at call `i` was also in effect at call `i - 1`, so it is already in `Q`. Adding `t_i` at the back keeps the order increasing (`t_i` is the largest). Because `Q` is increasing, the elements below `t_i - W` form a prefix of `Q`; the `while` loop removes exactly that prefix and stops at the first element in effect.
- **Termination.** `Q.size()` is the number of calls in effect, `count(i)`.

The `while` loop never empties `Q`: the `t_i` just added always satisfies `t_i ≥ t_i - W`. That is why `q.peekFirst()` is never `null` here; in other problems, check `isEmpty()` first.

## Complexity {#complexity}

- **Time.** Each timestamp is added to `Q` exactly once and removed at most once. So `m` calls cost **O(m)** in total: **amortized O(1)** per call (aggregate method), even though one call may remove many elements.
- **Space.** `Q` only holds timestamps inside one window of length `W`; they are strictly increasing integers, so `Q` has at most `W + 1` elements: **O(min(m, W))**.

| Approach | Time for m calls | Space |
| --- | --- | --- |
| List of all timestamps, recount every time | Θ(m²) | O(m), never shrinks |
| List of all timestamps + binary search for the cutoff | O(m log m) | O(m), never shrinks |
| Queue | O(m) | O(min(m, W)) |

## Variants {#variants}

Each variant keeps "join at the back, leave from the front" and only changes **when an item leaves** and **what happens when it does**.

### Stream Window {#stream-window}

**Signals:** data arrives as a stream; the task asks about "the last k seconds", "the average of the last `size` values", or an effect that **expires** after k steps.

**What changes:** items may leave by count instead of by time, and you often keep an aggregate as well. Moving Average from Data Stream keeps a sum:

```java
q.addLast(val);
sum += val;
if (q.size() > size) sum -= q.pollFirst();   // the oldest value leaves the window
return (double) sum / q.size();
```

With `size = 3` and the stream `1, 10, 3, 5` the results are `1.0, 5.5, 4.666…, 6.0`.

Minimum Number of K Consecutive Bit Flips goes further: the queue holds the **start positions** of the flips that still cover `i`. A flip that started at `j` stops acting once `j ≤ i - k`, so it leaves from the front. The current bit is `(nums[i] + Q.size()) % 2`; if it is 0 you must start a flip at `i` (no later flip can reach `i` any more). With `nums = [0,0,0,1,0,1,1,0]`, `k = 3`:

```text
i  nums[i]  removed  current bit  action      Q        flips
0  0        —        0            flip at 0   [0]      1
1  0        —        1            —           [0]      1
2  0        —        1            —           [0]      1
3  1        0        1            —           []       1
4  0        —        0            flip at 4   [4]      2
5  1        —        0            flip at 5   [4, 5]   3
6  1        —        1            —           [4, 5]   3
7  0        4        1            —           [5]      3
```

The answer is 3, in O(n) time instead of O(n·k) for flipping every bit for real.

### Round-robin Simulation {#simulation}

**Signals:** people or objects stand in a circle or a line; each round the one in front acts and then **goes to the back** or is eliminated; cards move to the bottom of the deck.

**What changes:** there is no expiry; each step does `pollFirst()` and then, depending on the rule, `addLast()` again. Find the Winner of the Circular Game with `n = 5`, `k = 2`: move the first `k - 1` people to the back, the next one is out.

```text
Q before the round  moved to the back  out  Q after the round
[1, 2, 3, 4, 5]     1                  2    [3, 4, 5, 1]
[3, 4, 5, 1]        3                  4    [5, 1, 3]
[5, 1, 3]           5                  1    [3, 5]
[3, 5]              3                  5    [3]
```

The winner is 3, and the simulation costs O(n·k). Dota2 Senate uses two queues of indices, one per party: compare the two fronts, the smaller index acts first, bans the other and rejoins its queue with index `+ n` (next round). Reveal Cards In Increasing Order runs the reveal process on a queue of **positions**: the smallest card goes to the first position revealed, the next position moves to the back, and so on; `[17,13,11,2,3,5,7]` gives `[2,13,3,11,5,17,7]`.

### Circular Buffer {#circular-buffer}

**Signals:** "design a circular queue / deque", a fixed capacity `k`, slots reused once freed.

**What changes:** you implement the queue yourself with an array `a[0..k-1]`, the index `head` of the front and the count `size`. Element `j` (from 0) lives at `a[(head + j) % k]`, so the next free slot is `(head + size) % k`.

```java
boolean enQueue(int x) {
    if (size == a.length) return false;
    a[(head + size) % a.length] = x;               // the slot after the back, wrapping round
    size++;
    return true;
}
boolean deQueue() {
    if (size == 0) return false;
    head = (head + 1) % a.length;
    size--;
    return true;
}
int Rear() { return size == 0 ? -1 : a[(head + size - 1) % a.length]; }
```

Keep `size` rather than only `head` and `tail`: when `head == tail` you cannot tell empty from full. With `k = 3`: adding 1, 2, 3 succeeds, adding 4 fails (full), removing one element moves `head` to 1, adding 4 fills `a[0]`, and `Rear()` returns 4. A deque that adds at the front uses `head = (head - 1 + k) % k`; the `+ k` is needed because Java's `%` keeps the sign of the dividend. Design Front Middle Back Queue uses two deques and keeps the front half equal to or one longer than the back half.

### BFS {#bfs}

**Signals:** fewest steps on an unweighted graph or grid; visiting a tree "level by level".

**What changes:** the queue holds vertices that have been reached but not yet processed; take from the front, add unvisited neighbors at the back, and **mark them visited when you add them**. FIFO makes vertices leave the queue in non-decreasing distance. Level by level: snapshot `size = q.size()` first, then take exactly `size` elements, which is one whole level. This variant is taught in depth in the Tree BFS pattern.

```viz
scene: queue-bfs-grid
input: S..#./##.#./...../.###E
predict: true
```

## Recognizing it {#recognition}

| Signal in the statement | Conclusion |
| --- | --- |
| A stream, "in the last k seconds / k items", an effect that expires after k steps | Stream Window |
| A circle of people, "the first goes to the back", cards moved to the bottom | Round-robin Simulation |
| "Design a circular queue/deque", fixed capacity | Circular Buffer |
| Fewest steps, unweighted; level by level | BFS |
| Handle items exactly in arrival order | A queue in general (FIFO) |

| Easily confused structure | When to use it | Why the other one fails |
| --- | --- | --- |
| Queue (FIFO) | the **oldest** item leaves first | A stack returns the newest: BFS with a stack becomes DFS and loses "shortest" |
| Stack (LIFO) | the **newest** pending item is resolved first (brackets, undo) | A queue returns the oldest and matches the wrong pairs |
| Monotonic deque | you need the **max/min** of a window and must drop items at **both ends** | A plain queue only drops at the front and does not know the max; see Monotonic Stack / Queue |
| Heap (priority queue) | items leave by **priority**, not by arrival | A plain queue ignores priority; a heap costs O(log n) per operation instead of O(1) |

## Common mistakes {#pitfalls}

- **NullPointerException at `q.peekFirst() < x`.** Cause: the queue is empty, `peekFirst()` returns `null`, and unboxing it to `int` throws. Fix: check `!q.isEmpty()` first, as in `if (!flips.isEmpty() && flips.peekFirst() <= i - k)` (Minimum Number of K Consecutive Bit Flips).
- **Time Limit Exceeded with `ArrayList.remove(0)`.** Cause: removing the head shifts the whole list, O(n). Fix: `ArrayDeque` (Number of Recent Calls).
- **The sum overflows.** Cause: adding many large `int` values into an `int`. Fix: use a `long` sum (Moving Average from Data Stream).
- **Empty and full look the same, `Rear()` is wrong.** Cause: keeping only `head` and `tail`, or taking the last slot as `(head + size) % k`. Fix: keep `size`, the last slot is `(head + size - 1) % k`; step `head` back with `(head - 1 + k) % k` (Design Circular Queue, Design Circular Deque).
- **A vertex enters the queue several times.** Cause: marking visited when taking it out instead of when adding it. Fix: mark it right at `addLast` (Binary Tree Level Order Traversal and every BFS).
- **Levels get mixed.** Cause: writing `for (int i = 0; i < q.size(); i++)` while adding to `q`. Fix: snapshot `int size = q.size()` before the `for` loop (Binary Tree Level Order Traversal).

## Check yourself {#self-check}

```quiz
q: In Number of Recent Calls, why is it enough to remove items at the **front** of the queue?
- Because a queue only allows removing at the front
- Because `t` strictly increases, so expired calls are always the oldest ones *
- Because the window always holds exactly 3000 items
why: The cutoff `t - 3000` never decreases, so the expired calls are a prefix of the arrival order, sitting at the front.
q: Over `m` calls to `ping`, one call removes a hundred items. What is the total time?
- O(m²)
- O(m log m)
- O(m) *
why: Each timestamp enters once and leaves at most once, so all removals together are at most `m`: amortized O(1) per call.
q: A circular queue of capacity `k` keeps `head` and `size`. Which slot holds the back element?
- `a[(head + size) % k]`
- `a[(head + size - 1) % k]` *
- `a[size - 1]`
why: Element `j` sits at `(head + j) % k`; the back one has `j = size - 1`. Slot `(head + size) % k` is the next free one.
q: n people stand in a circle; counting to the k-th person removes them, and you must find who is left. Which variant is it?
- Stream Window
- Round-robin Simulation *
- Monotonic deque
why: Each person counted past goes to the back and the k-th one is removed: pollFirst then addLast, a circular simulation.
q: You need the max of every window of length k in an array. Is a plain queue enough?
- Yes: take the max of the whole queue at each step
- No: use a monotonic deque that drops items at both ends *
- No: sort every window
why: The max of the whole queue costs O(k) per step. A monotonic deque drops from the back the items that can never be the max again, so the max is always at the front, O(n) in total.
```

# Practice {#practice}

## Worked example: Number of Recent Calls {#worked-example}

**Reading the statement.** Class `RecentCounter` has one method `ping(t)`; `t` strictly increases; each call returns how many calls fall in `[t - 3000, t]`, both ends included. At most 10⁴ calls.

**Choosing the variant.** Data arrives as a stream and each item expires after 3000 time units: Stream Window, with the base template as is.

**Dry run** with `1, 100, 3001, 3002, 3101, 7000`:

```text
t     cutoff  removed           Q after the step      answer
1     -2999   —                 [1]                   1
100   -2900   —                 [1, 100]              2
3001  1       —                 [1, 100, 3001]        3
3002  2       1                 [100, 3001, 3002]     3
3101  101     100               [3001, 3002, 3101]    3
7000  4000    3001, 3002, 3101  [7000]                1
```

The call at 3001 still counts the call at 1, because `1 ≥ 3001 - 3000`: the left end **is included**, so the removal condition is `< t - W`, not `≤`. The call at 7000 removes three items at once, yet each item is removed only once in its lifetime.

**Code.**

```java
class RecentCounter {
    private final Deque<Integer> q = new ArrayDeque<>();

    public int ping(int t) {
        q.addLast(t);
        while (q.peekFirst() < t - 3000) q.pollFirst();   // left end t - 3000 still counts
        return q.size();
    }
}
```

**Complexity.** O(1) amortized per call, O(m) in total; space O(min(m, 3001)).

**Edge cases.**

- The first call: the queue holds only `t`, the answer is 1.
- Two calls exactly 3000 apart: both count (the left end is included).
- A long gap (3101 → 7000): many items leave in one call, still correct and still amortized O(1).
- `peekFirst()` is never `null` because the `t` just added is always in effect.

## Template drill {#template-drill}

```parsons
title: Time window over a stream (queue of timestamps)
---
class RecentCounter {
    static final int W = 3000;
    private final Deque<Integer> q = new ArrayDeque<>();

    int ping(int t) {
        q.addLast(t);                                  // @key
        while (q.peekFirst() < t - W) {                // @key
            q.pollFirst();                             // @key
        }
        return q.size();                               // @key
    }
}
```

## References {#references}

- CLRS (Cormen, Leiserson, Rivest, Stein), Introduction to Algorithms, 3rd ed., chapter 10 "Elementary Data Structures", section 10.1 "Stacks and queues" (a queue in a circular array with `head` and `tail`); chapter 22 "Elementary Graph Algorithms", section 22.2 "Breadth-first search".
- Sedgewick, Wayne, Algorithms, 4th ed., section 1.3 "Bags, Queues, and Stacks"; section 4.1 "Undirected Graphs" (BFS).
- [Java 21: ArrayDeque](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayDeque.html)
- [VisuAlgo: Queue and Deque](https://visualgo.net/en/list)
