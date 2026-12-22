import type { Predict, Scene, Tone, View } from "../types"
import { INTS_HINT, L, checkInts, distinct, formatInts, list, opt, parseInts } from "./helpers"
import { JavaHeap, heapArrayView, heapTreeView, type HeapItem } from "./heap"

const CODE_VI = `int findKthLargest(int[] nums, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>(); // min-heap
    for (int x : nums) {
        heap.offer(x);                     // leaf mới, rồi sift-up
        if (heap.size() > k) heap.poll();  // bỏ số nhỏ nhất trong k + 1 số
    }
    return heap.peek();                    // nhỏ nhất trong k số lớn nhất
}`

const CODE_EN = `int findKthLargest(int[] nums, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>(); // min-heap
    for (int x : nums) {
        heap.offer(x);                     // a new leaf, then sift-up
        if (heap.size() > k) heap.poll();  // drop the smallest of k + 1
    }
    return heap.peek();                    // the smallest of the k largest
}`

/** k-th largest: a min-heap of size k, drawn as a tree and as its array, one swap per step */
export const heapTopK: Scene<number[], { k: number }> = {
  id: "heap-top-k",
  title: L(
    "Heap: số lớn thứ k với min-heap cỡ k",
    "Heap: the k-th largest with a min-heap of size k"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { k: { default: 2, min: 1, max: 5 } },
  input: {
    default: "3, 2, 1, 5, 6, 4",
    hint: INTS_HINT,
    parse: parseInts,
    validate: (nums, { k }) =>
      checkInts(nums, { maxLength: 9, min: -99, max: 99 }) ??
      (k > nums.length
        ? L(
            `\`k = ${k}\` lớn hơn số phần tử (${nums.length}).`,
            `\`k = ${k}\` is larger than the number of elements (${nums.length}).`
          )
        : null),
    format: formatInts,
  },
  trace(nums, t, { k }) {
    const heap = new JavaHeap<HeapItem>((a, b) => a.value - b.value)
    let index = -1
    let askedPoll = false
    let askedSift = false

    const draw = (tones: Record<string, Tone> = {}, current?: string): View[] => [
      {
        kind: "array",
        id: "nums",
        label: "nums",
        values: nums,
        pointers: index >= 0 && index < nums.length ? [{ name: "x", index }] : [],
        dim: Array.from({ length: Math.max(0, index) }, (_, i) => i),
      },
      heapTreeView("tree", heap.items, {
        label: L(
          "heap: min-heap, root là số nhỏ nhất",
          "heap: a min-heap, the root is the smallest"
        ),
        tones,
        current,
      }),
      heapArrayView("array", heap.items, {
        label: L("cùng heap đó, dạng array", "the same heap as an array"),
        tones,
      }),
      {
        kind: "vars",
        id: "vars",
        vars: [
          { name: "k", value: k },
          { name: "heap.size()", value: heap.size },
        ],
      },
    ]

    t.frame({
      say: L(
        `Min-heap rỗng. Ý tưởng: giữ đúng ${k} số lớn nhất đã gặp; root là số nhỏ nhất trong đó, tức số lớn thứ ${k}.`,
        `An empty min-heap. The idea: keep exactly the ${k} largest numbers seen; the root is the smallest of them, the ${k}-th largest.`
      ),
      lines: [2],
      views: draw(),
    })

    nums.forEach((x, i) => {
      index = i
      const item: HeapItem = { id: `x${i}`, value: x }
      heap.items.push(item)
      const start = heap.size - 1
      const parentAt = (start - 1) >> 1
      const parent = start > 0 ? heap.items[parentAt] : undefined
      const stop = heap.stopOf(start)
      let predict: Predict | undefined
      if (!askedSift && stop < start) {
        askedSift = true
        predict = {
          ask: L(
            `${x} vừa vào leaf mới, index ${start}. Sau sift-up, ${x} dừng ở index nào?`,
            `${x} just went into a new leaf, index ${start}. After sift-up, at which index does ${x} stop?`
          ),
          options: distinct([opt(start), opt(stop), opt(parentAt), opt(0)]).sort(
            (a, b) => Number(a.value) - Number(b.value)
          ),
          answer: String(stop),
          why: L(
            `Sift-up đổi ${x} với parent chừng nào parent còn lớn hơn ${x}, rồi dừng: ở index ${stop}, ${stop === 0 ? `${x} đã là root` : `parent không còn lớn hơn ${x}`}. Mỗi lần đổi lên một level, nên tốn tối đa O(log k).`,
            `Sift-up swaps ${x} with its parent while the parent is larger than ${x}, then stops: at index ${stop}, ${stop === 0 ? `${x} is the root` : `the parent is no longer larger than ${x}`}. Each swap climbs one level, so it costs at most O(log k).`
          ),
        }
      }
      t.frame({
        say: L(
          `\`x = ${x}\`: \`heap.offer(${x})\` đặt ${x} vào leaf mới cuối array, index ${start}.${
            parent
              ? parent.value > x
                ? ` Parent ${parent.value} > ${x}: phải sift-up.`
                : ` Parent ${parent.value} ≤ ${x}: đứng yên.`
              : ""
          }`,
          `\`x = ${x}\`: \`heap.offer(${x})\` puts ${x} in a new leaf at the end of the array, index ${start}.${
            parent
              ? parent.value > x
                ? ` Parent ${parent.value} > ${x}: it must sift up.`
                : ` Parent ${parent.value} ≤ ${x}: it stays.`
              : ""
          }`
        ),
        lines: [3, 4],
        views: draw({ [item.id]: "warn" }, item.id),
        predict,
      })
      heap.items.pop()
      heap.offer(item, (from, to) => {
        const other = heap.items[from]!
        t.frame({
          say: L(
            `Sift-up: parent ${other.value} > ${x}, đổi chỗ. ${x} lên index ${to}.`,
            `Sift-up: parent ${other.value} > ${x}, swap. ${x} moves up to index ${to}.`
          ),
          lines: [4],
          views: draw({ [item.id]: "warn" }, item.id),
        })
      })

      if (heap.size <= k) return
      const root = heap.peek()!
      const max = Math.max(...heap.items.map((it) => it.value))
      let ask: Predict | undefined
      const options = distinct([
        opt(root.value, L(`${root.value} (root)`, `${root.value} (the root)`)),
        opt(max, L(`${max} (lớn nhất trong heap)`, `${max} (the largest in the heap)`)),
        opt(x, L(`${x} (số vừa thêm)`, `${x} (the one just added)`)),
      ])
      if (!askedPoll && options.length >= 2) {
        askedPoll = true
        ask = {
          ask: L(
            `\`heap.size() = ${heap.size} > k = ${k}\`. \`heap.poll()\` bỏ số nào?`,
            `\`heap.size() = ${heap.size} > k = ${k}\`. Which number does \`heap.poll()\` drop?`
          ),
          options,
          answer: String(root.value),
          why: L(
            `Min-heap: \`poll()\` luôn lấy root, số nhỏ nhất (${root.value}). Trong ${k + 1} số đang giữ, nó là số duy nhất chắc chắn không thuộc top ${k}: đã có ${k} số lớn hơn hoặc bằng nó. Số bị bỏ không bao giờ quay lại.`,
            `A min-heap's \`poll()\` always takes the root, the smallest (${root.value}). Of the ${k + 1} numbers held, it is the one surely outside the top ${k}: ${k} numbers are at least as large. A dropped number never comes back.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`heap.size() = ${heap.size} > k = ${k}\`: phải bỏ một số.`,
          `\`heap.size() = ${heap.size} > k = ${k}\`: one number must go.`
        ),
        lines: [5],
        views: draw(),
        predict: ask,
      })
      t.frame({
        say: L(
          `\`poll()\` lấy root ${root.value} ra: số nhỏ nhất trong ${k + 1} số, nên không thuộc top ${k}.`,
          `\`poll()\` takes the root ${root.value} out: the smallest of the ${k + 1}, so not in the top ${k}.`
        ),
        lines: [5],
        views: draw({ [root.id]: "danger" }, root.id),
      })
      heap.poll(
        () => {
          const moved = heap.items[0]!
          t.frame({
            say: L(
              `Leaf cuối ${moved.value} lên làm root, array ngắn đi 1. Giờ sift-down.`,
              `The last leaf ${moved.value} becomes the root, the array shrinks by 1. Now sift-down.`
            ),
            lines: [5],
            views: draw({ [moved.id]: "warn" }, moved.id),
          })
        },
        (from, to) => {
          const moved = heap.items[to]!
          const other = heap.items[from]!
          t.frame({
            say: L(
              `Sift-down: child nhỏ hơn là ${other.value} < ${moved.value}, đổi chỗ. ${moved.value} xuống index ${to}.`,
              `Sift-down: the smaller child ${other.value} < ${moved.value}, swap. ${moved.value} moves down to index ${to}.`
            ),
            lines: [5],
            views: draw({ [moved.id]: "warn" }, moved.id),
          })
        }
      )
    })

    index = nums.length
    const root = heap.peek()!
    const sorted = heap.items.map((it) => it.value).sort((a, b) => a - b)
    const last = heap.items.at(-1)!
    const max = sorted.at(-1)!
    const options = distinct([
      opt(root.value, L(`Root: ${root.value}`, `The root: ${root.value}`)),
      opt(last.value, L(`Leaf cuối: ${last.value}`, `The last leaf: ${last.value}`)),
      opt(max, L(`Số lớn nhất: ${max}`, `The largest: ${max}`)),
    ])
    t.frame({
      say: L(
        `Hết \`nums\`. Heap giữ đúng ${k} số lớn nhất: ${list(sorted)}.`,
        `\`nums\` is done. The heap holds exactly the ${k} largest: ${list(sorted)}.`
      ),
      lines: [6],
      views: draw(),
      predict:
        options.length >= 2
          ? {
              ask: L(
                `Số lớn thứ ${k} nằm ở đâu trong heap?`,
                `Where in the heap is the ${k}-th largest?`
              ),
              options,
              answer: String(root.value),
              why: L(
                `Số lớn thứ ${k} là số **nhỏ nhất** trong ${k} số lớn nhất, và min-heap luôn giữ số nhỏ nhất ở root: \`heap.peek()\`, O(1). Leaf cuối chỉ là chỗ trống kế tiếp của array, không có thứ tự gì.`,
                `The ${k}-th largest is the **smallest** of the ${k} largest, and a min-heap always keeps its smallest at the root: \`heap.peek()\`, O(1). The last leaf is just the array's next free slot, with no order to it.`
              ),
            }
          : undefined,
    })
    t.frame({
      say: L(
        `\`return heap.peek()\`: số lớn thứ ${k} là ${root.value}.`,
        `\`return heap.peek()\`: the ${k}-th largest is ${root.value}.`
      ),
      lines: [7],
      views: draw({ [root.id]: "ok" }, root.id),
    })
  },
}
