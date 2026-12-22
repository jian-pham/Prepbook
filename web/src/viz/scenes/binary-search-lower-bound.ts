import type { Predict, Scene, Tone, View } from "../types"
import { L, checkInts, formatInts, opt, parseInts, span } from "./helpers"

const CODE_VI = `// Index nhỏ nhất i mà a[i] >= x; không có thì trả về a.length
int lowerBound(int[] a, int x) {
    int lo = 0, hi = a.length;     // đáp án luôn nằm trong [lo, hi]
    while (lo < hi) {              // lo == hi: còn đúng một ứng viên
        int mid = lo + (hi - lo) / 2;  // lo <= mid < hi
        if (a[mid] >= x) hi = mid; // mid đạt: đáp án ở mid hoặc trái
        else lo = mid + 1;         // mid không đạt: đáp án bên phải
    }
    return lo;
}`

const CODE_EN = `// Smallest index i with a[i] >= x; a.length when there is none
int lowerBound(int[] a, int x) {
    int lo = 0, hi = a.length;     // the answer is always in [lo, hi]
    while (lo < hi) {              // lo == hi: exactly one candidate
        int mid = lo + (hi - lo) / 2;  // lo <= mid < hi
        if (a[mid] >= x) hi = mid; // mid passes: answer is mid or left
        else lo = mid + 1;         // mid fails: answer is to the right
    }
    return lo;
}`

/** Lower bound: the first index whose value is ≥ x, halving the candidates [lo, hi] each step */
export const binarySearchLowerBound: Scene<number[], { target: number }> = {
  id: "binary-search-lower-bound",
  title: L(
    "Binary Search: index đầu tiên có a[i] ≥ x",
    "Binary Search: the first index with a[i] ≥ x"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { target: { label: "x", default: 8, min: -999, max: 999 } },
  input: {
    default: "1, 3, 5, 7, 9, 11, 13",
    hint: L(
      "các số nguyên **sorted** tăng dần, cách nhau bằng dấu phẩy: `1, 3, 5, 7`",
      "whole numbers **sorted** ascending, separated by commas: `1, 3, 5, 7`"
    ),
    parse: parseInts,
    validate: (a) => checkInts(a, { maxLength: 12, min: -99, max: 99, sorted: true }),
    format: formatInts,
  },
  trace(a, t, { target: x }) {
    const n = a.length
    let lo = 0
    let hi = n
    // What is known of "a[i] >= x" for each index: unknown, false or true
    const known: ("?" | "F" | "T")[] = a.map(() => "?")
    let askedHi = false
    let askedLo = false

    const draw = (mid: number | null, tones: Record<number, Tone> = {}): View[] => {
      const dim: number[] = []
      for (let i = 0; i <= n; i++) if (i < lo || i > hi) dim.push(i)
      const checkTones: Record<number, Tone> = {}
      known.forEach((k, i) => {
        if (k !== "?") checkTones[i] = k === "T" ? "ok" : "neutral"
      })
      return [
        {
          kind: "array",
          id: "a",
          label: "a",
          values: a,
          end: true,
          pointers: [
            { name: "mid", index: mid ?? -1 },
            { name: "lo", index: lo, side: "below" },
            { name: "hi", index: hi, side: "below" },
          ],
          ranges: [{ from: lo, to: hi, tone: "link" }],
          tones,
          dim,
        },
        {
          kind: "array",
          id: "check",
          label: `a[i] ≥ ${x}?`,
          values: known,
          tones: checkTones,
        },
        {
          kind: "vars",
          id: "vars",
          vars: [
            { name: "x", value: x },
            { name: "lo", value: lo },
            { name: "hi", value: hi },
            { name: "mid", value: mid ?? "-" },
          ],
        },
      ]
    }

    t.frame({
      say: L(
        `\`lo = 0\`, \`hi = ${n}\` (= \`a.length\`: đáp án có thể là "sau cuối"). Đáp án luôn nằm trong [lo, hi].`,
        `\`lo = 0\`, \`hi = ${n}\` (= \`a.length\`: the answer may be "past the end"). The answer is always in [lo, hi].`
      ),
      lines: [3],
      views: draw(null),
    })

    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2)
      const value = a[mid]!
      const passes = value >= x
      let predict: Predict | undefined
      // hi = mid - 1 is only a believable mistake while it stays inside [lo, hi]
      if (passes && !askedHi && mid - 1 >= lo) {
        askedHi = true
        predict = {
          ask: L(
            `\`a[${mid}] = ${value} ≥ ${x}\`. \`hi\` thành bao nhiêu?`,
            `\`a[${mid}] = ${value} ≥ ${x}\`. What does \`hi\` become?`
          ),
          options: [opt(mid - 1, `hi = mid - 1 = ${mid - 1}`), opt(mid, `hi = mid = ${mid}`)],
          answer: String(mid),
          why: L(
            `\`a[${mid}]\` đạt điều kiện, nên chính index ${mid} vẫn có thể là index đầu tiên đạt: giữ nó lại, \`hi = mid\`. Viết \`mid - 1\` là có thể bỏ mất đáp án.`,
            `\`a[${mid}]\` passes, so index ${mid} itself may be the first one that passes: keep it, \`hi = mid\`. Writing \`mid - 1\` can throw the answer away.`
          ),
        }
      } else if (!passes && !askedLo) {
        askedLo = true
        predict = {
          ask: L(
            `\`a[${mid}] = ${value} < ${x}\`. \`lo\` thành bao nhiêu?`,
            `\`a[${mid}] = ${value} < ${x}\`. What does \`lo\` become?`
          ),
          options: [opt(mid, `lo = mid = ${mid}`), opt(mid + 1, `lo = mid + 1 = ${mid + 1}`)],
          answer: String(mid + 1),
          why: L(
            `\`a[${mid}]\` không đạt, các số bên trái nó còn nhỏ hơn: bỏ luôn index ${mid}, \`lo = mid + 1\`. Viết \`lo = mid\` thì khi chỉ còn hai ứng viên, \`mid = lo\` và \`lo\` đứng yên mãi: infinite loop.`,
            `\`a[${mid}]\` fails and everything left of it is smaller: drop index ${mid} too, \`lo = mid + 1\`. With \`lo = mid\`, once two candidates are left \`mid = lo\` and \`lo\` never moves: an infinite loop.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`lo = ${lo} < hi = ${hi}\`: \`mid = ${lo} + (${hi} - ${lo}) / 2 = ${mid}\`, \`a[mid] = ${value}\`` +
            (passes ? ` ≥ ${x}.` : ` < ${x}.`),
          `\`lo = ${lo} < hi = ${hi}\`: \`mid = ${lo} + (${hi} - ${lo}) / 2 = ${mid}\`, \`a[mid] = ${value}\`` +
            (passes ? ` ≥ ${x}.` : ` < ${x}.`)
        ),
        lines: [4, 5],
        views: draw(mid, { [mid]: passes ? "ok" : "warn" }),
        predict,
      })
      if (passes) {
        for (let i = mid; i < n; i++) known[i] = "T"
        const dropped = hi - 1 > mid ? ` Bỏ ${span(mid + 1, hi - 1)}.` : ""
        const droppedEn = hi - 1 > mid ? ` Drop ${span(mid + 1, hi - 1)}.` : ""
        hi = mid
        t.frame({
          say: L(
            `\`a[mid] ≥ x\`: index ${mid} có thể là đáp án, các index bên phải thì không. \`hi = mid = ${mid}\`.${dropped}`,
            `\`a[mid] ≥ x\`: index ${mid} may be the answer, the ones to its right cannot. \`hi = mid = ${mid}\`.${droppedEn}`
          ),
          lines: [6],
          views: draw(mid, { [mid]: "ok" }),
        })
      } else {
        for (let i = 0; i <= mid; i++) known[i] = "F"
        const from = lo
        lo = mid + 1
        t.frame({
          say: L(
            `\`a[mid] < x\`: index ${mid} và mọi index bên trái đều nhỏ hơn ${x}. \`lo = mid + 1 = ${lo}\`. Bỏ ${span(from, mid)}.`,
            `\`a[mid] < x\`: index ${mid} and everything left of it are below ${x}. \`lo = mid + 1 = ${lo}\`. Drop ${span(from, mid)}.`
          ),
          lines: [7],
          views: draw(mid, { [mid]: "warn" }),
        })
      }
    }

    t.frame({
      say:
        lo < n
          ? L(
              `\`lo == hi = ${lo}\`: còn đúng một ứng viên. Index nhỏ nhất có \`a[i] ≥ ${x}\` là ${lo} (\`a[${lo}] = ${a[lo]}\`).`,
              `\`lo == hi = ${lo}\`: exactly one candidate left. The smallest index with \`a[i] ≥ ${x}\` is ${lo} (\`a[${lo}] = ${a[lo]}\`).`
            )
          : L(
              `\`lo == hi = ${n}\`: không số nào ≥ ${x}. Trả về ${n}, tức chèn ${x} vào sau cuối.`,
              `\`lo == hi = ${n}\`: no number is ≥ ${x}. Return ${n}: ${x} goes after the end.`
            ),
      lines: [9],
      views: draw(null, lo < n ? { [lo]: "ok" } : {}),
    })
  },
}
