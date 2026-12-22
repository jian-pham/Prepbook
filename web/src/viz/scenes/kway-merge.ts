import type { Localized, Predict, Scene, Tone, View } from "../types"
import { L, distinct, list, opt } from "./helpers"
import { JavaHeap, heapTreeView, type HeapItem } from "./heap"

const CODE_VI = `int[] mergeK(int[][] lists) {
    // mỗi phần tử heap: {giá trị, array số mấy, index trong array đó}
    PriorityQueue<int[]> heap =
        new PriorityQueue<>((x, y) -> Integer.compare(x[0], y[0]));
    int total = 0;
    for (int i = 0; i < lists.length; i++) {
        total += lists[i].length;
        if (lists[i].length > 0)               // bỏ qua array rỗng
            heap.offer(new int[] {lists[i][0], i, 0});
    }
    int[] out = new int[total];
    int w = 0;
    while (!heap.isEmpty()) {
        int[] e = heap.poll();                 // nhỏ nhất còn lại
        out[w++] = e[0];
        int i = e[1], j = e[2] + 1;            // số kế, cùng array i
        if (j < lists[i].length)
            heap.offer(new int[] {lists[i][j], i, j});
    }
    return out;
}`

const CODE_EN = `int[] mergeK(int[][] lists) {
    // each heap entry: {value, which array, index in that array}
    PriorityQueue<int[]> heap =
        new PriorityQueue<>((x, y) -> Integer.compare(x[0], y[0]));
    int total = 0;
    for (int i = 0; i < lists.length; i++) {
        total += lists[i].length;
        if (lists[i].length > 0)               // skip an empty array
            heap.offer(new int[] {lists[i][0], i, 0});
    }
    int[] out = new int[total];
    int w = 0;
    while (!heap.isEmpty()) {
        int[] e = heap.poll();                 // the smallest left
        out[w++] = e[0];
        int i = e[1], j = e[2] + 1;            // the next one, same array i
        if (j < lists[i].length)
            heap.offer(new int[] {lists[i][j], i, j});
    }
    return out;
}`

/** One colour per array, matched by the heap node's badge (the array's number) */
const LIST_TONES: Tone[] = ["link", "purple", "warn", "ok"]

interface Entry extends HeapItem {
  i: number
  j: number
}

const MAX_LISTS = 4
const MAX_LENGTH = 5
const MAX_TOTAL = 12

/** Merge k sorted arrays with a min-heap holding the next number of each array */
export const kwayMerge: Scene<number[][]> = {
  id: "kway-merge",
  title: L(
    "K-way merge: gộp k array sorted bằng min-heap",
    "K-way merge: k sorted arrays through a min-heap"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "1 4 5 | 1 3 4 | 2 6",
    hint: L(
      "các array sorted, cách nhau bằng `|`: `1 4 5 | 1 3 4 | 2 6`",
      "sorted arrays separated by `|`: `1 4 5 | 1 3 4 | 2 6`"
    ),
    parse: (text) => {
      if (!text.trim()) return null
      const lists: number[][] = []
      for (const part of text.split("|")) {
        const body = part.trim()
        const values = body ? body.split(/[\s,;]+/).filter(Boolean) : []
        if (!values.every((v) => /^-?\d{1,6}$/.test(v))) return null
        lists.push(values.map(Number))
      }
      return lists
    },
    validate: (lists): Localized | null => {
      const total = lists.reduce((sum, l) => sum + l.length, 0)
      if (total === 0) return L("Cần ít nhất một số.", "Needs at least one number.")
      if (
        lists.length > MAX_LISTS ||
        lists.some((l) => l.length > MAX_LENGTH) ||
        total > MAX_TOTAL
      ) {
        return L(
          `Tối đa ${MAX_LISTS} array, mỗi array ${MAX_LENGTH} số, tổng ${MAX_TOTAL} số.`,
          `At most ${MAX_LISTS} arrays, ${MAX_LENGTH} numbers each, ${MAX_TOTAL} in all.`
        )
      }
      if (lists.some((l) => l.some((v) => v < -99 || v > 99))) {
        return L("Mỗi số phải từ -99 đến 99.", "Each number must be from -99 to 99.")
      }
      if (lists.some((l) => l.some((v, k) => k > 0 && v < l[k - 1]!))) {
        return L(
          "Mỗi array phải sorted (không giảm): merge dựa vào thứ tự đó.",
          "Each array must be sorted (non-decreasing): the merge relies on that order."
        )
      }
      return null
    },
    format: (lists) => lists.map((l) => l.join(" ")).join(" | "),
  },
  trace(lists, t) {
    const k = lists.length
    const total = lists.reduce((sum, l) => sum + l.length, 0)
    const heap = new JavaHeap<Entry>((x, y) => x.value - y.value)
    // Per array: how many of its numbers went into the heap so far
    const next = lists.map(() => 0)
    const out: (number | "")[] = []
    let w = -1
    const nonEmpty = lists.filter((l) => l.length > 0).length
    let askedNext = false

    const entry = (i: number, j: number): Entry => ({
      id: `e${i}-${j}`,
      value: lists[i]![j]!,
      i,
      j,
    })

    const draw = (tones: Record<string, Tone> = {}, current?: string): View[] => {
      const inHeap = new Set(heap.items.map((e) => e.id))
      const views: View[] = lists.map((l, i) => {
        const cells: Record<number, Tone> = {}
        l.forEach((_, j) => {
          if (inHeap.has(`e${i}-${j}`)) cells[j] = LIST_TONES[i]!
        })
        const used = next[i]! - (inHeap.has(`e${i}-${next[i]! - 1}`) ? 1 : 0)
        return {
          kind: "array",
          id: `list${i}`,
          label: `lists[${i}]`,
          values: l,
          tones: cells,
          dim: Array.from({ length: used }, (_, j) => j),
          end: l.length === 0,
        }
      })
      const nodeTones: Record<string, Tone> = {}
      const badges: Record<string, string> = {}
      for (const e of heap.items) {
        nodeTones[e.id] = LIST_TONES[e.i]!
        badges[e.id] = String(e.i)
      }
      views.push(
        heapTreeView("heap", heap.items, {
          label: L(
            "heap: min-heap theo giá trị · số nhỏ: array số mấy (i)",
            "heap: a min-heap by value · small number: which array (i)"
          ),
          tones: { ...nodeTones, ...tones },
          badges,
          current,
        })
      )
      // out exists once it is allocated
      if (w >= 0) {
        views.push({
          kind: "array",
          id: "out",
          label: "out",
          values: out,
          pointers: [{ name: "w", index: w }],
          tones: w > 0 ? { [w - 1]: "ok" } : {},
          end: w >= out.length,
        })
      }
      return views
    }

    t.frame({
      say: L(
        `${k} array sorted. Heap so sánh các phần tử \`{giá trị, i, j}\` theo giá trị: root là số nhỏ nhất trong heap.`,
        `${k} sorted arrays. The heap compares \`{value, i, j}\` entries by value: the root is the smallest in the heap.`
      ),
      lines: [3, 4],
      views: draw(),
    })

    lists.forEach((l, i) => {
      if (l.length === 0) {
        t.frame({
          say: L(`\`lists[${i}]\` rỗng: bỏ qua.`, `\`lists[${i}]\` is empty: skip it.`),
          lines: [6, 7, 8],
          views: draw(),
        })
        return
      }
      const e = entry(i, 0)
      heap.offer(e)
      next[i] = 1
      t.frame({
        say: L(
          `Đầu của \`lists[${i}]\`: \`heap.offer({${e.value}, ${i}, 0})\`.`,
          `The head of \`lists[${i}]\`: \`heap.offer({${e.value}, ${i}, 0})\`.`
        ),
        lines: [6, 7, 8, 9],
        views: draw({}, e.id),
      })
    })

    for (let n = 0; n < total; n++) out.push("")
    w = 0
    t.frame({
      say: L(
        `\`total = ${total}\`: \`out = new int[${total}]\`, \`w = 0\`. Heap giữ đúng một số của mỗi array: số nhỏ nhất chưa dùng của nó.`,
        `\`total = ${total}\`: \`out = new int[${total}]\`, \`w = 0\`. The heap holds exactly one number per array: its smallest unused one.`
      ),
      lines: [11, 12],
      views: draw(),
      predict:
        nonEmpty >= 2
          ? {
              ask: L(
                "Trong lúc merge, heap giữ nhiều nhất bao nhiêu phần tử cùng lúc?",
                "During the merge, how many entries does the heap hold at most at once?"
              ),
              options: distinct([
                opt(total, L(`${total} (mọi số)`, `${total} (every number)`)),
                opt(nonEmpty, L(`${nonEmpty} (số array)`, `${nonEmpty} (the number of arrays)`)),
                opt(1),
              ]),
              answer: String(nonEmpty),
              why: L(
                `Mỗi lần \`poll\` một số của array i, chỉ đúng số kế của array i được \`offer\`. Nên mỗi array có nhiều nhất một số trong heap: tối đa ${nonEmpty}. Mỗi bước tốn O(log k), cả bài O(N log k) với N = ${total}.`,
                `Each \`poll\` of a number from array i is followed by an \`offer\` of array i's next number only. So each array has at most one number in the heap: ${nonEmpty} at most. Each step costs O(log k), the whole merge O(N log k) with N = ${total}.`
              ),
            }
          : undefined,
    })

    while (heap.size > 0) {
      const e = heap.peek()!
      t.frame({
        say: L(
          `Root là \`{${e.value}, ${e.i}, ${e.j}}\`: nhỏ nhất trong heap, nên nhỏ nhất trong mọi số chưa ghi.`,
          `The root is \`{${e.value}, ${e.i}, ${e.j}}\`: the smallest in the heap, so the smallest of all numbers not written yet.`
        ),
        lines: [13, 14],
        views: draw({ [e.id]: "danger" }, e.id),
      })
      heap.poll()
      out[w] = e.value
      w++
      const j = e.j + 1
      const has = j < lists[e.i]!.length
      let predict: Predict | undefined
      if (!askedNext && has) {
        // Numbers not in the heap and not written: the smallest of them, from any array
        const waiting = lists.flatMap((l, i) =>
          l.flatMap((v, jj) => (jj >= next[i]! ? [{ v, i, jj }] : []))
        )
        const least = waiting.reduce((a, b) => (b.v < a.v ? b : a))
        const other = waiting.find((x) => x.i !== e.i)
        const options = distinct([
          opt(
            "same",
            L(
              `${lists[e.i]![j]} (số kế của \`lists[${e.i}]\`)`,
              `${lists[e.i]![j]} (the next of \`lists[${e.i}]\`)`
            )
          ),
          ...(least.i !== e.i
            ? [
                opt(
                  "least",
                  L(
                    `${least.v} (nhỏ nhất trong các số chưa vào heap, của \`lists[${least.i}]\`)`,
                    `${least.v} (the smallest not yet in the heap, from \`lists[${least.i}]\`)`
                  )
                ),
              ]
            : other
              ? [
                  opt(
                    "other",
                    L(
                      `${other.v} (của \`lists[${other.i}]\`)`,
                      `${other.v} (from \`lists[${other.i}]\`)`
                    )
                  ),
                ]
              : []),
          opt("none", L("Không offer gì", "Nothing")),
        ])
        askedNext = true
        predict = {
          ask: L(
            `Vừa ghi ${e.value} của \`lists[${e.i}]\` vào \`out\`. Số nào được offer vào heap tiếp theo?`,
            `${e.value} from \`lists[${e.i}]\` was just written to \`out\`. Which number is offered to the heap next?`
          ),
          options,
          answer: "same",
          why: L(
            `Mỗi array khác vẫn có số nhỏ nhất chưa dùng của nó trong heap. Chỉ \`lists[${e.i}]\` vừa mất đại diện, và vì array sorted, số kế của nó (${lists[e.i]![j]}) là ứng viên duy nhất từ array đó. Các số sau trong mọi array đều ≥ đại diện của chúng, nên chưa cần.`,
            `Every other array still has its smallest unused number in the heap. Only \`lists[${e.i}]\` just lost its representative, and since the array is sorted, its next number (${lists[e.i]![j]}) is the only candidate from it. Later numbers of any array are ≥ their representative, so they are not needed yet.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`poll()\`, \`out[${w - 1}] = ${e.value}\`, \`w = ${w}\`.`,
          `\`poll()\`, \`out[${w - 1}] = ${e.value}\`, \`w = ${w}\`.`
        ),
        lines: [14, 15],
        views: draw(),
        predict,
      })
      if (has) {
        const n = entry(e.i, j)
        heap.offer(n)
        next[e.i] = j + 1
        t.frame({
          say: L(
            `\`j = ${j} < ${lists[e.i]!.length}\`: \`heap.offer({${n.value}, ${e.i}, ${j}})\`, số kế của \`lists[${e.i}]\`.`,
            `\`j = ${j} < ${lists[e.i]!.length}\`: \`heap.offer({${n.value}, ${e.i}, ${j}})\`, the next of \`lists[${e.i}]\`.`
          ),
          lines: [16, 17, 18],
          views: draw({}, n.id),
        })
      } else {
        t.frame({
          say: L(
            `\`j = ${j}\`: \`lists[${e.i}]\` đã hết, không offer gì. Heap còn ${heap.size} phần tử.`,
            `\`j = ${j}\`: \`lists[${e.i}]\` is used up, nothing to offer. The heap has ${heap.size} left.`
          ),
          lines: [16, 17],
          views: draw(),
        })
      }
    }

    t.frame({
      say: L(
        `Heap rỗng: mọi số đã ghi. \`return out\` = [${list(out)}].`,
        `The heap is empty: every number is written. \`return out\` = [${list(out)}].`
      ),
      lines: [20],
      views: draw(),
    })
  },
}
