import type { Predict, Scene, Tone, View } from "../types"
import { INTS_HINT, L, checkInts, distinct, formatInts, list, opt, parseInts } from "./helpers"
import { JavaHeap, heapTreeView, type HeapItem } from "./heap"

const CODE_VI = `class MedianFinder {
    // low: max-heap, nửa nhỏ; high: min-heap, nửa lớn
    PriorityQueue<Integer> low = new PriorityQueue<>(Comparator.reverseOrder());
    PriorityQueue<Integer> high = new PriorityQueue<>();

    void addNum(int num) {
        low.offer(num);                          // (1) vào nửa nhỏ trước
        high.offer(low.poll());                  // (2) số lớn nhất của low sang high
        if (high.size() > low.size())
            low.offer(high.poll());              // (3) cân bằng: low giữ phần dư
    }

    double findMedian() {
        if (low.size() > high.size()) return low.peek();     // n lẻ
        return ((long) low.peek() + high.peek()) / 2.0;      // n chẵn
    }
}`

const CODE_EN = `class MedianFinder {
    // low: max-heap, the smaller half; high: min-heap, the larger half
    PriorityQueue<Integer> low = new PriorityQueue<>(Comparator.reverseOrder());
    PriorityQueue<Integer> high = new PriorityQueue<>();

    void addNum(int num) {
        low.offer(num);                          // (1) into the smaller half first
        high.offer(low.poll());                  // (2) low's largest moves to high
        if (high.size() > low.size())
            low.offer(high.poll());              // (3) rebalance: low keeps the extra
    }

    double findMedian() {
        if (low.size() > high.size()) return low.peek();     // n odd
        return ((long) low.peek() + high.peek()) / 2.0;      // n even
    }
}`

/** A double the way Java prints it: 5.0, 2.5 */
const double = (value: number) => (Number.isInteger(value) ? value.toFixed(1) : String(value))

/** Running median of a stream: a max-heap for the smaller half, a min-heap for the larger */
export const twoHeapsMedian: Scene<number[]> = {
  id: "two-heaps-median",
  title: L("Two Heaps: median của một stream", "Two Heaps: the median of a stream"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "5, 15, 1, 3",
    hint: INTS_HINT,
    parse: parseInts,
    validate: (nums) => checkInts(nums, { maxLength: 9, min: -99, max: 99 }),
    format: formatInts,
  },
  trace(stream, t) {
    const low = new JavaHeap<HeapItem>((a, b) => b.value - a.value)
    const high = new JavaHeap<HeapItem>((a, b) => a.value - b.value)
    const medians: string[] = []
    let index = -1
    let askedMove = false
    let askedBalance = false
    let askedEven = false

    const draw = (tones: Record<string, Tone> = {}, fresh = false): View[] => [
      {
        kind: "array",
        id: "stream",
        label: "stream",
        values: stream,
        pointers: index >= 0 && index < stream.length ? [{ name: "num", index }] : [],
        dim: Array.from({ length: Math.max(0, index) }, (_, i) => i),
      },
      heapTreeView("low", low.items, {
        label: L(
          "low: max-heap, nửa nhỏ (root lớn nhất)",
          "low: max-heap, the smaller half (root is the largest)"
        ),
        tones,
      }),
      heapTreeView("high", high.items, {
        label: L(
          "high: min-heap, nửa lớn (root nhỏ nhất)",
          "high: min-heap, the larger half (root is the smallest)"
        ),
        tones,
      }),
      {
        kind: "vars",
        id: "sizes",
        vars: [
          { name: "low.size()", value: low.size },
          { name: "high.size()", value: high.size },
        ],
      },
      {
        kind: "array",
        id: "medians",
        label: L("findMedian() sau mỗi số", "findMedian() after each number"),
        values: medians,
        tones: fresh ? { [medians.length - 1]: "ok" } : {},
        end: medians.length === 0,
      },
    ]

    t.frame({
      say: L(
        "Hai heap rỗng. Luôn giữ: mọi số trong low ≤ mọi số trong high, và low bằng high hoặc hơn đúng 1 số. Khi đó median nằm ngay ở hai root.",
        "Two empty heaps. Always keep: every number in low ≤ every number in high, and low equal to high or one larger. Then the median sits right at the two roots."
      ),
      lines: [3, 4],
      views: draw(),
    })

    stream.forEach((num, i) => {
      index = i
      const item: HeapItem = { id: `n${i}`, value: num }
      low.offer(item)
      const top = low.peek()!
      let predict: Predict | undefined
      const smallest = Math.min(...low.items.map((it) => it.value))
      // Equal numbers would leave a single option: ask where they differ
      if (!askedMove && low.size >= 2 && top !== item && top.value !== smallest) {
        askedMove = true
        predict = {
          ask: L(
            `low giờ là {${list(low.items.map((it) => it.value))}}. \`low.poll()\` ở bước (2) lấy số nào sang high?`,
            `low is now {${list(low.items.map((it) => it.value))}}. Which number does \`low.poll()\` in step (2) move to high?`
          ),
          options: distinct([
            opt(num, L(`${num} (số vừa thêm)`, `${num} (the one just added)`)),
            opt(top.value, L(`${top.value} (lớn nhất của low)`, `${top.value} (low's largest)`)),
            opt(smallest, L(`${smallest} (nhỏ nhất của low)`, `${smallest} (low's smallest)`)),
          ]),
          answer: String(top.value),
          why: L(
            `low là max-heap: \`poll()\` luôn lấy số lớn nhất (${top.value}), không phải số vừa thêm. Số lớn nhất của nửa nhỏ sang nửa lớn, nên mọi số trong low vẫn ≤ mọi số trong high.`,
            `low is a max-heap: \`poll()\` always takes the largest (${top.value}), not the one just added. The smaller half's largest moves to the larger half, so every number in low stays ≤ every number in high.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`addNum(${num})\`, bước (1): \`low.offer(${num})\`. Root của low là ${top.value}.`,
          `\`addNum(${num})\`, step (1): \`low.offer(${num})\`. low's root is ${top.value}.`
        ),
        lines: [6, 7],
        views: draw({ [item.id]: "warn" }),
        predict,
      })

      const moved = low.poll()!
      high.offer(moved)
      const rebalance = high.size > low.size
      let balance: Predict | undefined
      if (!askedBalance && rebalance) {
        askedBalance = true
        balance = {
          ask: L(
            `high có ${high.size} số, low có ${low.size}. Bước (3) làm gì?`,
            `high holds ${high.size} numbers, low holds ${low.size}. What does step (3) do?`
          ),
          options: [
            opt("keep", L("Để nguyên", "Leave them")),
            opt(
              "move",
              L(
                `Chuyển \`high.poll()\` (${high.peek()!.value}) về low`,
                `Move \`high.poll()\` (${high.peek()!.value}) back to low`
              )
            ),
            opt("swap", L("Đổi vai hai heap", "Swap the two heaps' roles")),
          ],
          answer: "move",
          why: L(
            "Quy ước: low giữ phần dư khi n lẻ, nên `|low| - |high|` chỉ là 0 hoặc 1. Bước (2) luôn làm high lớn thêm 1; khi high vượt low, trả số nhỏ nhất của high về low. Số đó vẫn ≥ mọi số trong low, nên thứ tự giữa hai nửa không đổi.",
            "The rule: low keeps the extra one when n is odd, so `|low| - |high|` is only 0 or 1. Step (2) always grows high by 1; when high gets ahead of low, its smallest goes back to low. That number is still ≥ everything in low, so the order between the halves holds."
          ),
        }
      }
      t.frame({
        say: L(
          `Bước (2): \`low.poll()\` lấy ${moved.value}, \`high.offer(${moved.value})\`.`,
          `Step (2): \`low.poll()\` takes ${moved.value}, \`high.offer(${moved.value})\`.`
        ),
        lines: [8],
        views: draw({ [moved.id]: "warn" }),
        predict: balance,
      })

      let back: HeapItem | undefined
      if (rebalance) {
        back = high.poll()!
        low.offer(back)
      }
      const n = i + 1
      let even: Predict | undefined
      if (!askedEven && n % 2 === 0 && low.peek()!.value !== high.peek()!.value) {
        askedEven = true
        const a = low.peek()!.value
        const b = high.peek()!.value
        even = {
          ask: L(
            `n = ${n} (chẵn). Root của low là ${a}, root của high là ${b}. \`findMedian()\` trả về gì?`,
            `n = ${n} (even). low's root is ${a}, high's root is ${b}. What does \`findMedian()\` return?`
          ),
          options: distinct([opt(double(a)), opt(double((a + b) / 2)), opt(double(b))]),
          answer: double((a + b) / 2),
          why: L(
            `n chẵn: median là trung bình hai số ở giữa. Số giữa bên trái là số lớn nhất của nửa nhỏ (root của low, ${a}); số giữa bên phải là số nhỏ nhất của nửa lớn (root của high, ${b}). \`(${a} + ${b}) / 2.0 = ${double((a + b) / 2)}\`; ép \`long\` trước khi cộng để không overflow.`,
            `n even: the median is the mean of the two middle numbers. The left middle is the smaller half's largest (low's root, ${a}); the right middle is the larger half's smallest (high's root, ${b}). \`(${a} + ${b}) / 2.0 = ${double((a + b) / 2)}\`; the cast to \`long\` before adding avoids overflow.`
          ),
        }
      }
      t.frame({
        say: back
          ? L(
              `Bước (3): high (${high.size + 1}) > low (${low.size - 1}): \`low.offer(high.poll())\` trả ${back.value} về low.`,
              `Step (3): high (${high.size + 1}) > low (${low.size - 1}): \`low.offer(high.poll())\` sends ${back.value} back to low.`
            )
          : L(
              `Bước (3): high (${high.size}) không lớn hơn low (${low.size}): giữ nguyên.`,
              `Step (3): high (${high.size}) is not larger than low (${low.size}): nothing to do.`
            ),
        lines: back ? [9, 10] : [9],
        views: draw(back ? { [back.id]: "warn" } : {}),
        predict: even,
      })

      const odd = low.size > high.size
      const a = low.peek()!.value
      const median = odd ? a : (a + high.peek()!.value) / 2
      medians.push(double(median))
      const tones: Record<string, Tone> = { [low.peek()!.id]: "ok" }
      if (!odd) tones[high.peek()!.id] = "ok"
      t.frame({
        say: odd
          ? L(
              `\`findMedian()\`: n = ${n} lẻ, low nhiều hơn 1 số. Median là root của low: ${double(median)}.`,
              `\`findMedian()\`: n = ${n} is odd, low holds one more. The median is low's root: ${double(median)}.`
            )
          : L(
              `\`findMedian()\`: n = ${n} chẵn. Median là trung bình hai root: (${a} + ${high.peek()!.value}) / 2.0 = ${double(median)}.`,
              `\`findMedian()\`: n = ${n} is even. The median is the mean of the two roots: (${a} + ${high.peek()!.value}) / 2.0 = ${double(median)}.`
            ),
        lines: odd ? [13, 14] : [13, 15],
        views: draw(tones, true),
      })
    })

    index = stream.length
    t.frame({
      say: L(
        `Hết stream. Mỗi \`addNum\` tốn O(log n), mỗi \`findMedian\` O(1). Các median: ${list(medians)}.`,
        `The stream is done. Each \`addNum\` costs O(log n), each \`findMedian\` O(1). The medians: ${list(medians)}.`
      ),
      lines: [6],
      views: draw(),
    })
  },
}
