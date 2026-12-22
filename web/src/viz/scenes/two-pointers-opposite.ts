import type { Predict, Scene, Tone, View } from "../types"
import { L, checkInts, formatInts, opt, parseInts } from "./helpers"

const CODE_VI = `int[] twoSum(int[] a, int target) {
    int left = 0, right = a.length - 1;
    while (left < right) {
        int sum = a[left] + a[right];
        if (sum == target) return new int[]{left, right};
        if (sum > target) right--;   // lớn quá: bỏ số lớn nhất
        else left++;                 // nhỏ quá: bỏ số nhỏ nhất
    }
    return new int[0];               // không có cặp nào
}`

const CODE_EN = `int[] twoSum(int[] a, int target) {
    int left = 0, right = a.length - 1;
    while (left < right) {
        int sum = a[left] + a[right];
        if (sum == target) return new int[]{left, right};
        if (sum > target) right--;   // too big: drop the largest
        else left++;                 // too small: drop the smallest
    }
    return new int[0];               // no pair
}`

/** Two Sum II on a sorted array: left from the start, right from the end, moving inwards */
export const twoPointersOpposite: Scene<number[], { target: number }> = {
  id: "two-pointers-opposite",
  title: L(
    "Two Pointers (Opposite Direction): hai số có tổng bằng target",
    "Two Pointers (opposite direction): two numbers that sum to target"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { target: { default: 15, min: -999, max: 999 } },
  input: {
    default: "1, 2, 4, 7, 11, 15",
    hint: L(
      "các số nguyên **sorted** tăng dần, cách nhau bằng dấu phẩy: `1, 2, 4, 7`",
      "whole numbers **sorted** ascending, separated by commas: `1, 2, 4, 7`"
    ),
    parse: parseInts,
    validate: (a) => checkInts(a, { minLength: 2, maxLength: 12, min: -99, max: 99, sorted: true }),
    format: formatInts,
  },
  trace(a, t, { target }) {
    let left = 0
    let right = a.length - 1
    const dropped = new Set<number>()
    let firstAsked: "left" | "right" | null = null
    let asks = 0

    const draw = (tones: Record<number, Tone> = {}, sum?: number): View[] => [
      {
        kind: "array",
        id: "a",
        label: "a",
        values: a,
        pointers: [
          { name: "left", index: left, side: "below" },
          { name: "right", index: right },
        ],
        ranges: [{ from: left, to: right, tone: "link" }],
        tones,
        struck: [...dropped],
      },
      {
        kind: "vars",
        id: "vars",
        vars: [
          { name: "target", value: target },
          { name: "left", value: left },
          { name: "right", value: right },
          { name: "sum", value: sum ?? "-" },
        ],
      },
    ]

    t.frame({
      say: L(
        `\`left = 0\` ở đầu array, \`right = ${right}\` ở cuối. Array đã sorted: bên trái nhỏ, bên phải lớn.`,
        `\`left = 0\` at the start, \`right = ${right}\` at the end. The array is sorted: small on the left, large on the right.`
      ),
      lines: [2],
      views: draw(),
    })

    while (left < right) {
      const x = a[left]!
      const y = a[right]!
      const sum = x + y
      const move = sum > target ? "right" : sum < target ? "left" : null
      let predict: Predict | undefined
      // Ask twice at most: the first move, then the first move the other way
      if (move && asks < 2 && move !== firstAsked) {
        firstAsked ??= move
        asks++
        predict = {
          ask: L(
            `\`${x} + ${y} = ${sum}\`, target là ${target}. Dời pointer nào?`,
            `\`${x} + ${y} = ${sum}\`, the target is ${target}. Which pointer moves?`
          ),
          options: [
            opt("left", L("Dời `left` sang phải", "Move `left` to the right")),
            opt("right", L("Dời `right` sang trái", "Move `right` to the left")),
          ],
          answer: move,
          why:
            move === "right"
              ? L(
                  `Tổng lớn quá. ${x} là số nhỏ nhất còn lại, ghép với ${y} vẫn lớn quá, nên ghép ${y} với số nào khác cũng lớn quá: ${y} không thể nằm trong đáp án. Bỏ nó, dời \`right\`.`,
                  `Too big. ${x} is the smallest number left and with ${y} it is still too big, so ${y} is too big with any number: it cannot be in the answer. Drop it, move \`right\`.`
                )
              : L(
                  `Tổng nhỏ quá. ${y} là số lớn nhất còn lại, ghép với ${x} vẫn nhỏ quá, nên ${x} ghép với số nào cũng nhỏ quá: ${x} không thể nằm trong đáp án. Bỏ nó, dời \`left\`.`,
                  `Too small. ${y} is the largest number left and with ${x} it is still too small, so ${x} is too small with any number: it cannot be in the answer. Drop it, move \`left\`.`
                ),
        }
      }
      t.frame({
        say: L(
          `\`sum = a[${left}] + a[${right}] = ${x} + ${y} = ${sum}\`` +
            (sum === target
              ? ", bằng target."
              : sum > target
                ? `, lớn hơn ${target}.`
                : `, nhỏ hơn ${target}.`),
          `\`sum = a[${left}] + a[${right}] = ${x} + ${y} = ${sum}\`` +
            (sum === target
              ? ", equal to the target."
              : sum > target
                ? `, more than ${target}.`
                : `, less than ${target}.`)
        ),
        lines: [3, 4],
        views: draw({ [left]: "link", [right]: "link" }, sum),
        predict,
      })
      if (sum === target) {
        t.frame({
          say: L(
            `Tìm thấy: index ${left} và ${right} (${x} + ${y} = ${target}). Trả về [${left}, ${right}].`,
            `Found: index ${left} and ${right} (${x} + ${y} = ${target}). Return [${left}, ${right}].`
          ),
          lines: [5],
          views: draw({ [left]: "ok", [right]: "ok" }, sum),
        })
        return
      }
      if (sum > target) {
        dropped.add(right)
        right--
        t.frame({
          say: L(
            `Lớn quá: bỏ ${y}, \`right = ${right}\`.`,
            `Too big: drop ${y}, \`right = ${right}\`.`
          ),
          lines: [6],
          views: draw({ [right + 1]: "danger" }, sum),
        })
      } else {
        dropped.add(left)
        left++
        t.frame({
          say: L(
            `Nhỏ quá: bỏ ${x}, \`left = ${left}\`.`,
            `Too small: drop ${x}, \`left = ${left}\`.`
          ),
          lines: [7],
          views: draw({ [left - 1]: "danger" }, sum),
        })
      }
    }
    t.frame({
      say: L(
        `\`left\` gặp \`right\`: không còn cặp nào. Không có hai số có tổng ${target}.`,
        `\`left\` met \`right\`: no pair is left. No two numbers sum to ${target}.`
      ),
      lines: [3, 9],
      views: draw(),
    })
  },
}
