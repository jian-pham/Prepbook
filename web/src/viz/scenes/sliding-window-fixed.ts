import type { Scene, Tone, View } from "../types"
import { INTS_HINT, L, checkInts, distinct, formatInts, opt, parseInts, span } from "./helpers"

const CODE_VI = `int maxSumOfK(int[] a, int k) {
    int sum = 0;
    for (int i = 0; i < k; i++) sum += a[i];  // window đầu tiên
    int best = sum;
    for (int right = k; right < a.length; right++) {
        sum += a[right] - a[right - k];  // thêm số mới, bỏ số cũ
        best = Math.max(best, sum);
    }
    return best;
}`

const CODE_EN = `int maxSumOfK(int[] a, int k) {
    int sum = 0;
    for (int i = 0; i < k; i++) sum += a[i];  // the first window
    int best = sum;
    for (int right = k; right < a.length; right++) {
        sum += a[right] - a[right - k];  // add the new, drop the old
        best = Math.max(best, sum);
    }
    return best;
}`

/** Maximum sum of k consecutive numbers: a window of fixed size k */
export const slidingWindowFixed: Scene<number[], { k: number }> = {
  id: "sliding-window-fixed",
  title: L(
    "Sliding Window cố định: tổng lớn nhất của k số liên tiếp",
    "Fixed-size Sliding Window: largest sum of k consecutive numbers"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { k: { default: 3, min: 1, max: 12 } },
  input: {
    default: "2, 1, 5, 1, 3, 2",
    hint: INTS_HINT,
    parse: parseInts,
    validate: (a, { k }) =>
      checkInts(a, { maxLength: 12, min: -99, max: 99 }) ??
      (k > a.length
        ? L(
            `\`k = ${k}\` lớn hơn số phần tử (${a.length}).`,
            `\`k = ${k}\` is larger than the number of elements (${a.length}).`
          )
        : null),
    format: formatInts,
  },
  trace(a, t, { k }) {
    const n = a.length
    let sum = 0
    let best = -Infinity
    let bestFrom = 0
    let askedSum = false
    let askedBest = false

    const draw = (
      from: number,
      to: number,
      pointer: { name: string; index: number },
      tones: Record<number, Tone> = {}
    ): View[] => [
      {
        kind: "array",
        id: "a",
        label: "a",
        values: a,
        pointers: [pointer],
        ranges: [{ from, to, tone: "link" }],
        tones,
        struck: Array.from({ length: Math.max(0, from) }, (_, i) => i),
      },
      {
        kind: "vars",
        id: "vars",
        vars: [
          { name: "k", value: k },
          { name: "sum", value: sum },
          { name: "best", value: best === -Infinity ? "-" : best },
        ],
      },
    ]

    t.frame({
      say: L(
        `\`sum = 0\`. Dựng window đầu tiên gồm ${k} số.`,
        `\`sum = 0\`. Build the first window of ${k} numbers.`
      ),
      lines: [2],
      views: draw(0, -1, { name: "i", index: -1 }),
    })
    for (let i = 0; i < k; i++) {
      sum += a[i]!
      t.frame({
        say: L(
          `\`i = ${i}\`: cộng ${a[i]}, \`sum = ${sum}\`.`,
          `\`i = ${i}\`: add ${a[i]}, \`sum = ${sum}\`.`
        ),
        lines: [3],
        views: draw(0, i, { name: "i", index: i }, { [i]: "ok" }),
      })
    }
    best = sum
    t.frame({
      say: L(
        `Window đầu ${span(0, k - 1)} có tổng ${sum}: \`best = ${sum}\`.`,
        `The first window ${span(0, k - 1)} sums to ${sum}: \`best = ${sum}\`.`
      ),
      lines: [4],
      views: draw(0, k - 1, { name: "right", index: k - 1 }),
    })

    for (let right = k; right < n; right++) {
      const out = right - k
      const added = a[right]!
      const dropped = a[out]!
      const next = sum + added - dropped
      if (!askedSum) {
        askedSum = true
        t.frame({
          say: L(
            `\`right = ${right}\`: window sắp trượt sang ${span(out + 1, right)}.`,
            `\`right = ${right}\`: the window is about to slide to ${span(out + 1, right)}.`
          ),
          lines: [5],
          views: draw(out, right - 1, { name: "right", index: right }),
          predict: {
            ask: L(
              `Trượt xong, \`sum\` mới là bao nhiêu?`,
              "After the slide, what is the new `sum`?"
            ),
            // The right sum, forgetting to drop the old number, forgetting to add the new one
            options: distinct(
              [next, sum + added, sum - dropped, next + 1, next - 1].map((v) => opt(v))
            )
              .slice(0, 3)
              .sort((x, y) => Number(x.value) - Number(y.value)),
            answer: String(next),
            why: L(
              `Chỉ sửa hai đầu: cộng số mới vào (${added}), trừ số vừa rời window (${dropped}). \`${sum} + ${added} - ${dropped} = ${next}\`, không cần cộng lại cả ${k} số.`,
              `Only the two ends change: add the new number (${added}), subtract the one that left (${dropped}). \`${sum} + ${added} - ${dropped} = ${next}\`, no need to add all ${k} numbers again.`
            ),
          },
        })
      }
      sum = next
      t.frame({
        say: L(
          `Window trượt sang ${span(out + 1, right)}: thêm ${added}, bỏ ${dropped}. \`sum = ${next}\`.`,
          `The window slides to ${span(out + 1, right)}: add ${added}, drop ${dropped}. \`sum = ${next}\`.`
        ),
        lines: [5, 6],
        views: draw(
          out + 1,
          right,
          { name: "right", index: right },
          { [right]: "ok", [out]: "danger" }
        ),
      })
      if (!askedBest && sum < best) {
        askedBest = true
        t.frame({
          say: L(
            `So \`sum = ${sum}\` với \`best = ${best}\`.`,
            `Compare \`sum = ${sum}\` with \`best = ${best}\`.`
          ),
          lines: [7],
          views: draw(out + 1, right, { name: "right", index: right }),
          predict: {
            ask: L(
              `Sau dòng \`best = Math.max(best, sum)\`, \`best\` là bao nhiêu?`,
              "After `best = Math.max(best, sum)`, what is `best`?"
            ),
            options: [opt(best), opt(sum)],
            answer: String(best),
            why: L(
              `\`best\` giữ tổng lớn nhất **đã từng** thấy. Window này nhỏ hơn (${sum} < ${best}) nên \`best\` giữ nguyên ${best}.`,
              `\`best\` keeps the largest sum **ever** seen. This window is smaller (${sum} < ${best}), so \`best\` stays ${best}.`
            ),
          },
        })
      }
      const old = best
      if (sum > best) {
        best = sum
        bestFrom = out + 1
      }
      t.frame({
        say: L(
          `\`best = max(${old}, ${sum}) = ${best}\`.`,
          `\`best = max(${old}, ${sum}) = ${best}\`.`
        ),
        lines: [7],
        views: draw(
          out + 1,
          right,
          { name: "right", index: right },
          sum > old ? { [right]: "ok" } : {}
        ),
      })
    }

    const tones: Record<number, Tone> = {}
    for (let i = bestFrom; i < bestFrom + k; i++) tones[i] = "ok"
    const views = draw(bestFrom, bestFrom + k - 1, { name: "right", index: n }, tones)
    const array = views[0]
    if (array?.kind === "array") {
      array.ranges = [{ from: bestFrom, to: bestFrom + k - 1, tone: "ok" }]
      array.struck = []
    }
    t.frame({
      say: L(
        `Hết array. Tổng lớn nhất của ${k} số liên tiếp là \`best = ${best}\`, ở window ${span(bestFrom, bestFrom + k - 1)}.`,
        `End of the array. The largest sum of ${k} consecutive numbers is \`best = ${best}\`, in window ${span(bestFrom, bestFrom + k - 1)}.`
      ),
      lines: [9],
      views,
    })
  },
}
