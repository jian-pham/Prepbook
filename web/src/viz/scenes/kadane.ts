import type { Predict, Range, Scene, Tone, View } from "../types"
import { INTS_HINT, L, checkInts, formatInts, opt, parseInts, span } from "./helpers"

const CODE_VI = `// Tổng lớn nhất của một subarray liên tiếp (ít nhất 1 phần tử)
int maxSubArray(int[] nums) {
    int cur = nums[0];    // tổng lớn nhất của subarray KẾT THÚC tại i
    int best = nums[0];   // không lấy 0: array có thể toàn số âm
    for (int i = 1; i < nums.length; i++) {
        // nối nums[i] vào subarray cũ, hay bắt đầu lại từ nums[i]?
        cur = Math.max(cur + nums[i], nums[i]);
        best = Math.max(best, cur);   // đáp án: cur lớn nhất từng có
    }
    return best;
}`

const CODE_EN = `// Largest sum of a contiguous subarray (at least 1 element)
int maxSubArray(int[] nums) {
    int cur = nums[0];    // best sum of a subarray ENDING at i
    int best = nums[0];   // not 0: the array may be all negative
    for (int i = 1; i < nums.length; i++) {
        // add nums[i] to the old subarray, or start over at nums[i]?
        cur = Math.max(cur + nums[i], nums[i]);
        best = Math.max(best, cur);   // the answer: the largest cur seen
    }
    return best;
}`

/** Kadane: the best subarray ending at i either extends the one ending at i - 1 or starts at i */
export const kadane: Scene<number[]> = {
  id: "kadane",
  title: L("Kadane: maximum subarray", "Kadane: maximum subarray"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "-2 1 -3 4 -1 2 1 -5 4",
    hint: INTS_HINT,
    parse: parseInts,
    validate: (nums) => checkInts(nums, { maxLength: 12, min: -99, max: 99 }),
    format: formatInts,
  },
  trace(nums, t) {
    const n = nums.length
    const ending: (number | "")[] = nums.map(() => "")
    let cur = nums[0]!
    let best = nums[0]!
    let from = 0 // where the subarray behind cur starts
    let bestFrom = 0
    let bestTo = 0
    ending[0] = cur
    let askedRestart = false
    let askedNegative = false

    const draw = (i: number, decided: boolean, tone?: Tone): View[] => {
      const ranges: Range[] = [{ from: bestFrom, to: bestTo, tone: "ok" }]
      if (decided || i === 0) ranges.unshift({ from, to: i, tone: "link" })
      else ranges.unshift({ from, to: i - 1, tone: "link" })
      return [
        {
          kind: "array",
          id: "nums",
          label: L(
            "nums: khung xanh dương là subarray của cur, khung xanh lá là best",
            "nums: the blue box is cur's subarray, the green box is best"
          ),
          values: nums,
          pointers: [{ name: "i", index: i }],
          ranges,
        },
        {
          kind: "array",
          id: "cur",
          label: L("cur kết thúc tại mỗi i", "cur ending at each i"),
          values: [...ending],
          tones: tone ? { [i]: tone } : {},
        },
        {
          kind: "vars",
          id: "vars",
          vars: [
            { name: "cur", value: cur },
            { name: "best", value: best },
          ],
        },
      ]
    }

    t.frame({
      say: L(
        `\`cur = best = nums[0] = ${cur}\`: subarray ${span(0, 0)}.`,
        `\`cur = best = nums[0] = ${cur}\`: subarray ${span(0, 0)}.`
      ),
      lines: [3, 4],
      views: draw(0, true),
    })

    for (let i = 1; i < n; i++) {
      const x = nums[i]!
      const extend = cur + x
      const restart = extend < x
      let predict: Predict | undefined
      const options = [
        opt(
          "extend",
          L(
            `Nối: \`cur = ${cur} + ${x} = ${extend}\``,
            `Extend: \`cur = ${cur} + ${x} = ${extend}\``
          )
        ),
        opt("restart", L(`Bắt đầu lại: \`cur = ${x}\``, `Start over: \`cur = ${x}\``)),
      ]
      if (!askedRestart && restart) {
        askedRestart = true
        predict = {
          ask: L(
            `\`cur = ${cur}\`, \`nums[${i}] = ${x}\`. Nối vào subarray cũ hay bắt đầu lại từ ${x}?`,
            `\`cur = ${cur}\`, \`nums[${i}] = ${x}\`. Extend the old subarray or start over at ${x}?`
          ),
          options,
          answer: "restart",
          why: L(
            `\`cur = ${cur} < 0\`: mang phần cũ theo chỉ làm tổng nhỏ đi (${extend} < ${x}). Subarray tốt nhất kết thúc tại ${i} bắt đầu lại từ chính ${x}.`,
            `\`cur = ${cur} < 0\`: carrying the old part only lowers the sum (${extend} < ${x}). The best subarray ending at ${i} starts over at ${x} itself.`
          ),
        }
      } else if (!askedNegative && x < 0 && !restart) {
        askedNegative = true
        predict = {
          ask: L(
            `\`nums[${i}] = ${x}\` là số âm, \`cur = ${cur}\`. Nối hay bắt đầu lại?`,
            `\`nums[${i}] = ${x}\` is negative, \`cur = ${cur}\`. Extend or start over?`
          ),
          options,
          answer: "extend",
          why: L(
            `\`max(${extend}, ${x}) = ${extend}\`: phần cũ còn dương, nên nối vẫn hơn bắt đầu lại, dù ${x} làm cur giảm. Số âm ở giữa có thể đáng giữ, vì số sau nó có thể bù lại. \`best\` đã ghi nhớ ${best}, nên không mất gì.`,
            `\`max(${extend}, ${x}) = ${extend}\`: the old part is still positive, so extending beats starting over even though ${x} lowers cur. A negative in the middle can be worth keeping, since what follows may make up for it. \`best\` already remembers ${best}, so nothing is lost.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`i = ${i}\`, \`nums[${i}] = ${x}\`, \`cur = ${cur}\` (subarray ${span(from, i - 1)}).`,
          `\`i = ${i}\`, \`nums[${i}] = ${x}\`, \`cur = ${cur}\` (subarray ${span(from, i - 1)}).`
        ),
        lines: [5, 6],
        views: draw(i, false),
        predict,
      })
      cur = Math.max(extend, x)
      if (restart) from = i
      ending[i] = cur
      const improved = cur > best
      if (improved) {
        best = cur
        bestFrom = from
        bestTo = i
      }
      t.frame({
        say: L(
          `\`cur = max(${extend}, ${x}) = ${cur}\`: ${restart ? `bắt đầu lại, subarray ${span(i, i)}` : `nối, subarray ${span(from, i)}`}. ` +
            (improved ? `\`best = ${best}\`.` : `\`best\` giữ ${best}.`),
          `\`cur = max(${extend}, ${x}) = ${cur}\`: ${restart ? `start over, subarray ${span(i, i)}` : `extend, subarray ${span(from, i)}`}. ` +
            (improved ? `\`best = ${best}\`.` : `\`best\` stays ${best}.`)
        ),
        lines: [7, 8],
        views: draw(i, true, restart ? "warn" : improved ? "ok" : "link"),
      })
    }

    t.frame({
      say: L(
        `Trả về \`best = ${best}\`: subarray ${span(bestFrom, bestTo)}, ${nums.slice(bestFrom, bestTo + 1).join(" + ")} = ${best}.`,
        `Return \`best = ${best}\`: subarray ${span(bestFrom, bestTo)}, ${nums.slice(bestFrom, bestTo + 1).join(" + ")} = ${best}.`
      ),
      lines: [10],
      views: draw(n - 1, true),
    })
  },
}
