import type { Predict, Scene, Tone, View } from "../types"
import { L, checkInts, formatInts, opt, parseInts, span } from "./helpers"

const CODE_VI = `int minSubArrayLen(int target, int[] nums) {
    int left = 0, sum = 0, best = Integer.MAX_VALUE;
    for (int right = 0; right < nums.length; right++) {
        sum += nums[right];             // thêm số mới vào window
        while (sum >= target) {         // hợp lệ: ghi đáp án rồi shrink
            best = Math.min(best, right - left + 1);
            sum -= nums[left];          // bỏ số ở bên trái
            left++;
        }
    }
    return best == Integer.MAX_VALUE ? 0 : best;
}`

const CODE_EN = `int minSubArrayLen(int target, int[] nums) {
    int left = 0, sum = 0, best = Integer.MAX_VALUE;
    for (int right = 0; right < nums.length; right++) {
        sum += nums[right];             // add the new number
        while (sum >= target) {         // valid: record, then shrink
            best = Math.min(best, right - left + 1);
            sum -= nums[left];          // drop the leftmost number
            left++;
        }
    }
    return best == Integer.MAX_VALUE ? 0 : best;
}`

/** Minimum Size Subarray Sum: while the window is valid, record it and shrink */
export const slidingWindowShortest: Scene<number[], { target: number }> = {
  id: "sliding-window-shortest",
  title: L(
    "Sliding Window: subarray ngắn nhất có tổng ≥ target",
    "Sliding Window: shortest subarray with sum ≥ target"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { target: { default: 7, min: 1, max: 999 } },
  input: {
    default: "1, 2, 4, 3, 1, 5",
    hint: L(
      "các số nguyên **dương**, cách nhau bằng dấu phẩy: `1, 2, 4, 3`",
      "**positive** whole numbers separated by commas: `1, 2, 4, 3`"
    ),
    parse: parseInts,
    validate: (nums) => checkInts(nums, { maxLength: 12, min: 1, max: 99 }),
    format: formatInts,
  },
  trace(nums, t, { target }) {
    const n = nums.length
    let left = 0
    let sum = 0
    let best = Infinity
    let bestFrom = -1
    let askedValid = false
    let askedAgain = false
    const show = (b: number) => (b === Infinity ? "∞" : b)

    const draw = (
      right: number,
      tones: Record<number, Tone> = {},
      rangeTone: Tone = "link"
    ): View[] => [
      {
        kind: "array",
        id: "nums",
        label: "nums",
        values: nums,
        pointers: [
          { name: "right", index: right },
          { name: "left", index: left, side: "below" },
        ],
        ranges: [{ from: left, to: right, tone: rangeTone }],
        tones,
        struck: Array.from({ length: left }, (_, i) => i),
      },
      {
        kind: "vars",
        id: "vars",
        vars: [
          { name: "target", value: target },
          { name: "sum", value: sum, tone: sum >= target ? "ok" : undefined },
          { name: "left", value: left },
          { name: "right", value: right < 0 ? "-" : right },
          { name: "best", value: show(best) },
        ],
      },
    ]

    t.frame({
      say: L(
        "Bắt đầu: window rỗng, `sum = 0`, `best = ∞` (chưa có window nào đủ).",
        "Start: the window is empty, `sum = 0`, `best = ∞` (no window is enough yet)."
      ),
      lines: [2],
      views: draw(-1),
    })

    for (let right = 0; right < n; right++) {
      const x = nums[right]!
      sum += x
      const valid = sum >= target
      let predict: Predict | undefined
      if (valid && !askedValid) {
        askedValid = true
        const len = right - left + 1
        predict = {
          ask: L(
            `Window ${span(left, right)} có \`sum = ${sum} ≥ ${target}\`. Làm gì tiếp?`,
            `Window ${span(left, right)} has \`sum = ${sum} ≥ ${target}\`. What next?`
          ),
          options: [
            opt(
              "expand",
              L("Expand `right` thêm để tổng lớn hơn", "Expand `right` for a bigger sum")
            ),
            opt(
              "record",
              L(
                `Ghi \`best = ${len}\` rồi shrink từ bên trái`,
                `Record \`best = ${len}\`, then shrink from the left`
              )
            ),
            opt("stop", L(`Dừng luôn, trả về ${len}`, `Stop and return ${len}`)),
          ],
          answer: "record",
          why: L(
            "Đang tìm window **ngắn nhất**: window hợp lệ thì ghi lại, rồi bỏ số bên trái để thử window ngắn hơn. Expand chỉ làm window dài thêm, còn dừng thì bỏ sót các window phía sau.",
            "We want the **shortest** window: record a valid one, then drop the left number to try a shorter one. Expanding only makes it longer, and stopping misses the windows further right."
          ),
        }
      }
      t.frame({
        say: valid
          ? L(
              `\`right = ${right}\`: thêm ${x}, \`sum = ${sum} ≥ ${target}\`: window hợp lệ.`,
              `\`right = ${right}\`: add ${x}, \`sum = ${sum} ≥ ${target}\`: the window is valid.`
            )
          : L(
              `\`right = ${right}\`: thêm ${x}, \`sum = ${sum} < ${target}\`: chưa đủ, expand tiếp.`,
              `\`right = ${right}\`: add ${x}, \`sum = ${sum} < ${target}\`: not enough, keep expanding.`
            ),
        lines: [3, 4],
        views: draw(right, { [right]: "ok" }),
        predict,
      })

      while (sum >= target) {
        const len = right - left + 1
        if (len < best) bestFrom = left
        const old = best
        best = Math.min(best, len)
        t.frame({
          say: L(
            `\`${sum} ≥ ${target}\`: window ${span(left, right)} dài ${len}. \`best = min(${show(old)}, ${len}) = ${best}\`.`,
            `\`${sum} ≥ ${target}\`: window ${span(left, right)} has length ${len}. \`best = min(${show(old)}, ${len}) = ${best}\`.`
          ),
          lines: [5, 6],
          views: draw(right, {}, "ok"),
        })
        const out = nums[left]!
        sum -= out
        left++
        const still = sum >= target
        let again: Predict | undefined
        if (still && !askedAgain) {
          askedAgain = true
          again = {
            ask: L(
              `Bỏ ${out} xong, \`sum = ${sum}\` vẫn ≥ ${target}. Code làm gì tiếp?`,
              `After dropping ${out}, \`sum = ${sum}\` is still ≥ ${target}. What does the code do next?`
            ),
            options: [
              opt(
                "next",
                L(
                  "Dừng shrink, sang `right` tiếp theo",
                  "Stop shrinking, move on to the next `right`"
                )
              ),
              opt(
                "shrink",
                L(
                  "Ghi đáp án rồi shrink tiếp: vòng `while` chạy lại",
                  "Record and shrink again: the `while` runs again"
                )
              ),
            ],
            answer: "shrink",
            why: L(
              `\`while\`, không phải \`if\`: còn hợp lệ thì còn thử window ngắn hơn. Window ${span(left, right)} dài ${right - left + 1} vẫn đủ tổng; dùng \`if\` là bỏ sót nó.`,
              `\`while\`, not \`if\`: as long as it is valid, try a shorter window. Window ${span(left, right)} of length ${right - left + 1} still has the sum; an \`if\` would miss it.`
            ),
          }
        }
        t.frame({
          say: again
            ? L(
                `Bỏ ${out} ở bên trái: \`sum = ${sum}\`, \`left = ${left}\`.`,
                `Drop ${out} on the left: \`sum = ${sum}\`, \`left = ${left}\`.`
              )
            : L(
                `Bỏ ${out} ở bên trái: \`sum = ${sum}\`, \`left = ${left}\`. ` +
                  (still
                    ? `Vẫn \`≥ ${target}\`: shrink tiếp.`
                    : `\`${sum} < ${target}\`: dừng shrink.`),
                `Drop ${out} on the left: \`sum = ${sum}\`, \`left = ${left}\`. ` +
                  (still
                    ? `Still \`≥ ${target}\`: shrink again.`
                    : `\`${sum} < ${target}\`: stop shrinking.`)
              ),
          lines: [7, 8],
          views: draw(right, { [left - 1]: "danger" }),
          predict: again,
        })
      }
    }

    const found = best !== Infinity
    const tones: Record<number, Tone> = {}
    if (found) for (let i = bestFrom; i < bestFrom + best; i++) tones[i] = "ok"
    const views = draw(n, tones)
    const array = views[0]
    if (array?.kind === "array") {
      array.ranges = found ? [{ from: bestFrom, to: bestFrom + best - 1, tone: "ok" }] : []
    }
    t.frame({
      say: found
        ? L(
            `Hết array. Subarray ngắn nhất có tổng ≥ ${target} dài \`best = ${best}\`: [${nums.slice(bestFrom, bestFrom + best).join(", ")}].`,
            `End of the array. The shortest subarray with sum ≥ ${target} has \`best = ${best}\`: [${nums.slice(bestFrom, bestFrom + best).join(", ")}].`
          )
        : L(
            `Hết array mà không window nào có tổng ≥ ${target}: trả về 0.`,
            `End of the array and no window reached ${target}: return 0.`
          ),
      lines: [11],
      views,
    })
  },
}
