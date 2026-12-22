import type { Predict, Scene, Tone, View } from "../types"
import { L, checkInts, formatInts, list, opt, parseInts } from "./helpers"

const CODE_VI = `// Koko: tốc độ k nhỏ nhất để ăn hết trong h giờ
int minEatingSpeed(int[] piles, int h) {
    int lo = 1, hi = 0;
    for (int p : piles) hi = Math.max(hi, p); // hi chắc chắn đủ
    while (lo < hi) {          // tìm k nhỏ nhất mà feasible đúng
        int mid = lo + (hi - lo) / 2;
        if (feasible(piles, h, mid)) hi = mid; // đủ: giữ mid
        else lo = mid + 1;            // thiếu: phải nhanh hơn mid
    }
    return lo;
}

// Với tốc độ k, có ăn hết trong h giờ không? Một vòng O(n)
boolean feasible(int[] piles, int h, int k) {
    long hours = 0;            // tổng có thể tới 10^13: dùng long
    for (int p : piles) {
        hours += (p + k - 1) / k;     // p / k, làm tròn lên
    }
    return hours <= h;
}`

const CODE_EN = `// Koko: the smallest speed k that finishes within h hours
int minEatingSpeed(int[] piles, int h) {
    int lo = 1, hi = 0;
    for (int p : piles) hi = Math.max(hi, p); // hi surely works
    while (lo < hi) {          // smallest k with feasible true
        int mid = lo + (hi - lo) / 2;
        if (feasible(piles, h, mid)) hi = mid; // enough: keep mid
        else lo = mid + 1;            // too slow: faster than mid
    }
    return lo;
}

// At speed k, is everything eaten within h hours? One O(n) pass
boolean feasible(int[] piles, int h, int k) {
    long hours = 0;            // can reach 10^13: use long
    for (int p : piles) {
        hours += (p + k - 1) / k;     // p / k, rounded up
    }
    return hours <= h;
}`

const MAX_PILE = 20

/** Binary search on the answer: feasible(k) is false … false true … true over k = 1..max */
export const binarySearchAnswer: Scene<number[], { h: number }> = {
  id: "binary-search-answer",
  title: L(
    "Binary Search trên đáp án: Koko ăn chuối",
    "Binary Search on the answer: Koko eating bananas"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { h: { default: 8, min: 1, max: 99 } },
  input: {
    default: "3 6 7 11",
    hint: L(
      `số chuối mỗi đống, từ 1 đến ${MAX_PILE}, cách nhau bằng dấu cách: \`3 6 7 11\``,
      `bananas per pile, 1 to ${MAX_PILE}, separated by spaces: \`3 6 7 11\``
    ),
    parse: parseInts,
    validate: (piles, { h }) =>
      checkInts(piles, { maxLength: 8, min: 1, max: MAX_PILE }) ??
      (h < piles.length
        ? L(
            `\`h\` phải ≥ số đống (${piles.length}): mỗi giờ Koko ăn tối đa một đống.`,
            `\`h\` must be ≥ the number of piles (${piles.length}): Koko eats from one pile per hour.`
          )
        : null),
    format: formatInts,
  },
  trace(piles, t, { h }) {
    const max = Math.max(...piles)
    // feasible(k) for k = 1..max as far as it is known: "?" until a check settles it
    const known: string[] = Array.from({ length: max }, () => "?")
    let hours: (number | "")[] = piles.map(() => "")
    let lo = 1
    let hi = max
    let askedCeil = false
    let askedMonotone = false
    let askedHi = false

    const draw = (mid?: number, total?: number): View[] => {
      const tones: Record<string, Tone> = {}
      known.forEach((mark, i) => {
        if (mark !== "?") tones[`0,${i}`] = mark === "✓" ? "ok" : "neutral"
      })
      const dim: string[] = []
      for (let k = 1; k <= max; k++) if (k < lo || k > hi) dim.push(`0,${k - 1}`)
      return [
        {
          kind: "table",
          id: "k",
          label: L(
            "tốc độ k và feasible(k): ✓ ăn kịp, ✗ không kịp, ? chưa biết",
            "speed k and feasible(k): ✓ in time, ✗ too slow, ? not known yet"
          ),
          cells: [[...known]],
          colHeaders: Array.from({ length: max }, (_, i) => i + 1),
          colAxis: "k",
          rowHeaders: ["feasible"],
          tones,
          dim,
          current: mid === undefined ? undefined : [0, mid - 1],
          pointers: [
            { name: "mid", index: mid === undefined ? -1 : mid - 1 },
            { name: "lo", index: lo - 1, side: "below" },
            { name: "hi", index: hi - 1, side: "below" },
          ],
        },
        { kind: "array", id: "piles", label: "piles", values: piles },
        {
          kind: "array",
          id: "hours",
          label: L(
            mid === undefined ? "giờ cho mỗi đống" : `giờ cho mỗi đống ở tốc độ ${mid}`,
            mid === undefined ? "hours per pile" : `hours per pile at speed ${mid}`
          ),
          values: hours,
        },
        {
          kind: "vars",
          id: "vars",
          vars: [
            { name: "h", value: h },
            { name: "mid", value: mid ?? "-" },
            { name: "hours", value: total ?? "-" },
          ],
        },
      ]
    }

    t.frame({
      say: L(
        `Đáp án k nằm trong [1, ${max}]: \`k = ${max}\` (đống lớn nhất) mỗi giờ hết một đống, chắc chắn kịp. \`lo = 1\`, \`hi = ${max}\`.`,
        `The answer k is in [1, ${max}]: \`k = ${max}\` (the largest pile) clears a pile an hour, surely in time. \`lo = 1\`, \`hi = ${max}\`.`
      ),
      lines: [3, 4],
      views: draw(),
    })

    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 2)
      hours = piles.map(() => "")
      let predict: Predict | undefined
      const odd = [...piles].sort((x, y) => y - x).find((p) => p % mid !== 0 && p > mid)
      if (!askedCeil && odd !== undefined) {
        askedCeil = true
        predict = {
          ask: L(
            `Tốc độ \`k = ${mid}\`. Đống ${odd} quả mất mấy giờ?`,
            `Speed \`k = ${mid}\`. How many hours does the pile of ${odd} take?`
          ),
          options: [opt(Math.floor(odd / mid)), opt(Math.ceil(odd / mid))],
          answer: String(Math.ceil(odd / mid)),
          why: L(
            `Mỗi giờ Koko chỉ ăn một đống. ${Math.floor(odd / mid)} giờ ăn được ${Math.floor(odd / mid) * mid} quả, còn dư ${odd % mid} quả cần thêm một giờ nữa: làm tròn lên, \`(p + k - 1) / k = ${Math.ceil(odd / mid)}\`.`,
            `Koko eats from one pile per hour. ${Math.floor(odd / mid)} hours eat ${Math.floor(odd / mid) * mid} bananas, and the ${odd % mid} left need one more hour: round up, \`(p + k - 1) / k = ${Math.ceil(odd / mid)}\`.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`lo = ${lo} < hi = ${hi}\`: \`mid = ${lo} + (${hi} - ${lo}) / 2 = ${mid}\`. Thử tốc độ ${mid}.`,
          `\`lo = ${lo} < hi = ${hi}\`: \`mid = ${lo} + (${hi} - ${lo}) / 2 = ${mid}\`. Try speed ${mid}.`
        ),
        lines: [5, 6],
        views: draw(mid),
        predict,
      })

      hours = piles.map((p) => Math.ceil(p / mid))
      const total = hours.reduce((sum: number, x) => sum + Number(x), 0)
      const ok = total <= h
      known[mid - 1] = ok ? "✓" : "✗"
      let check: Predict | undefined
      if (ok && !askedMonotone && mid < hi) {
        askedMonotone = true
        check = {
          ask: L(
            `Tốc độ ${mid} kịp (${total} ≤ ${h} giờ). Các tốc độ ${mid + 1}..${max} thì sao?`,
            `Speed ${mid} is in time (${total} ≤ ${h} hours). What about speeds ${mid + 1}..${max}?`
          ),
          options: [
            opt("all", L("Đều kịp", "All in time")),
            opt("unknown", L("Chưa biết, phải thử từng cái", "Unknown, each must be tried")),
          ],
          answer: "all",
          why: L(
            `Ăn nhanh hơn thì mỗi đống mất ít giờ hơn hoặc bằng, nên tổng giờ không tăng: feasible là monotone, ✗…✗ ✓…✓. Một lần thử ở mid cho biết cả nửa bên phải, nên Binary Search bỏ được một nửa mỗi bước.`,
            `Eating faster takes fewer or equal hours per pile, so the total never grows: feasible is monotone, ✗…✗ ✓…✓. One check at mid settles the whole right half, which is why Binary Search drops half each step.`
          ),
        }
      } else if (ok && askedMonotone && !askedHi && mid - 1 >= lo) {
        askedHi = true
        check = {
          ask: L(
            `Tốc độ ${mid} kịp. \`hi\` thành bao nhiêu?`,
            `Speed ${mid} is in time. What does \`hi\` become?`
          ),
          options: [opt(mid - 1, `hi = mid - 1 = ${mid - 1}`), opt(mid, `hi = mid = ${mid}`)],
          answer: String(mid),
          why: L(
            `${mid} kịp, nên chính ${mid} có thể là tốc độ nhỏ nhất: giữ lại, \`hi = mid\`. \`mid - 1\` có thể bỏ mất đáp án.`,
            `${mid} is in time, so ${mid} itself may be the smallest speed: keep it, \`hi = mid\`. \`mid - 1\` may throw the answer away.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`feasible(${mid})\`: giờ = ${hours.join(" + ")} = ${total} ${ok ? "≤" : ">"} \`h = ${h}\`: ${ok ? "kịp" : "không kịp"}.`,
          `\`feasible(${mid})\`: hours = ${hours.join(" + ")} = ${total} ${ok ? "≤" : ">"} \`h = ${h}\`: ${ok ? "in time" : "too slow"}.`
        ),
        lines: [14, 15, 16, 17, 18, 19],
        views: draw(mid, total),
        predict: check,
      })

      if (ok) {
        for (let k = mid; k <= max; k++) known[k - 1] = "✓"
        hi = mid
      } else {
        for (let k = 1; k <= mid; k++) known[k - 1] = "✗"
        lo = mid + 1
      }
      t.frame({
        say: ok
          ? L(
              `Kịp: mọi tốc độ ≥ ${mid} cũng kịp. Đáp án là ${mid} hoặc nhỏ hơn: \`hi = mid = ${hi}\`.`,
              `In time: every speed ≥ ${mid} is too. The answer is ${mid} or smaller: \`hi = mid = ${hi}\`.`
            )
          : L(
              `Không kịp: mọi tốc độ ≤ ${mid} cũng không kịp. \`lo = mid + 1 = ${lo}\`.`,
              `Too slow: every speed ≤ ${mid} is too slow as well. \`lo = mid + 1 = ${lo}\`.`
            ),
        lines: ok ? [7] : [8],
        views: draw(mid, total),
      })
    }

    hours = piles.map((p) => Math.ceil(p / lo))
    t.frame({
      say: L(
        `\`lo == hi = ${lo}\`: tốc độ nhỏ nhất ăn kịp trong ${h} giờ là ${lo} (giờ: ${list(hours)}).`,
        `\`lo == hi = ${lo}\`: the smallest speed that finishes within ${h} hours is ${lo} (hours: ${list(hours)}).`
      ),
      lines: [10],
      views: draw(
        lo,
        hours.reduce((sum: number, x) => sum + Number(x), 0)
      ),
    })
  },
}
