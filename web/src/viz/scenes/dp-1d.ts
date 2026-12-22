import type { Predict, Scene, Tone, View } from "../types"
import { INTS_HINT, L, checkInts, distinct, formatInts, list, opt, parseInts } from "./helpers"

const CODE_VI = `int rob(int[] nums) {
    int n = nums.length;
    int[] dp = new int[n + 1];       // dp[i]: tiền nhiều nhất với i nhà đầu
    dp[0] = 0;                       // chưa xét nhà nào
    dp[1] = nums[0];                 // chỉ có nhà 1: lấy
    for (int i = 2; i <= n; i++)
        dp[i] = Math.max(dp[i - 1],                 // bỏ nhà i
                         dp[i - 2] + nums[i - 1]);  // lấy nhà i
    return dp[n];
}`

const CODE_EN = `int rob(int[] nums) {
    int n = nums.length;
    int[] dp = new int[n + 1];       // dp[i]: most money from the first i houses
    dp[0] = 0;                       // no house yet
    dp[1] = nums[0];                 // only house 1: take it
    for (int i = 2; i <= n; i++)
        dp[i] = Math.max(dp[i - 1],                 // skip house i
                         dp[i - 2] + nums[i - 1]);  // take house i
    return dp[n];
}`

/** House Robber bottom-up: each cell picks the better of skipping or taking one house */
export const dp1d: Scene<number[]> = {
  id: "dp-1d",
  title: L(
    "DP 1D: House Robber, điền bảng từ trái sang",
    "1D DP: House Robber, filling left to right"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "2 7 9 3 1",
    hint: INTS_HINT,
    parse: parseInts,
    validate: (nums) => checkInts(nums, { maxLength: 10, min: 0, max: 999 }),
    format: formatInts,
  },
  trace(nums, t) {
    const n = nums.length
    const dp: (number | null)[] = Array.from({ length: n + 1 }, () => null)
    const val = (i: number) => dp[i]!
    let askedReads = false
    let askedSkip = false

    const draw = (
      opts: {
        i?: number
        reads?: number[]
        taken?: number[]
        path?: number[]
        tone?: Tone
      } = {}
    ): View[] => {
      const houseTones: Record<number, Tone> = {}
      if (opts.i !== undefined) houseTones[opts.i - 1] = "warn"
      for (const h of opts.taken ?? []) houseTones[h - 1] = "ok"
      return [
        {
          kind: "array",
          id: "nums",
          label: L("nums: nhà i là nums[i - 1]", "nums: house i is nums[i - 1]"),
          values: nums,
          tones: houseTones,
        },
        {
          kind: "table",
          id: "dp",
          label: "dp",
          cells: [dp],
          colHeaders: dp.map((_, i) => i),
          colAxis: "i",
          rowHeaders: ["dp[i]"],
          current: opts.i === undefined ? undefined : [0, opts.i],
          reads: (opts.reads ?? []).map((j) => [0, j] as [number, number]),
          tones: opts.i !== undefined && opts.tone ? { [`0,${opts.i}`]: opts.tone } : {},
          path: (opts.path ?? []).map((j) => [0, j] as [number, number]),
        },
      ]
    }

    dp[0] = 0
    dp[1] = nums[0]!
    t.frame({
      say: L(
        `Base case: \`dp[0] = 0\` (chưa có nhà nào), \`dp[1] = nums[0] = ${nums[0]}\` (chỉ một nhà thì lấy).`,
        `Base cases: \`dp[0] = 0\` (no house), \`dp[1] = nums[0] = ${nums[0]}\` (one house: take it).`
      ),
      lines: [2, 3, 4, 5],
      views: draw(),
    })

    for (let i = 2; i <= n; i++) {
      const c = nums[i - 1]!
      const skip = val(i - 1)
      const take = val(i - 2) + c
      let predict: Predict | undefined
      if (!askedReads) {
        askedReads = true
        predict = {
          ask: L(
            `Tính \`dp[${i}]\`, nhà ${i} có ${c} đồng. Cần đọc những ô nào?`,
            `Computing \`dp[${i}]\`, house ${i} holds ${c}. Which cells does it read?`
          ),
          options: [
            opt("prev", `dp[${i - 1}]`),
            opt("both", `dp[${i - 1}], dp[${i - 2}]`),
            opt("all", L(`mọi ô dp[0..${i - 1}]`, `every cell dp[0..${i - 1}]`)),
          ],
          answer: "both",
          why: L(
            `Bỏ nhà ${i} thì giữ \`dp[${i - 1}]\`. Lấy nhà ${i} thì không được lấy nhà ${i - 1} kề bên, nên cộng ${c} vào \`dp[${i - 2}]\`. Chỉ hai lựa chọn đó.`,
            `Skipping house ${i} keeps \`dp[${i - 1}]\`. Taking it rules out house ${i - 1} next door, so ${c} is added to \`dp[${i - 2}]\`. Those are the only two choices.`
          ),
        }
      } else if (!askedSkip && skip > take) {
        askedSkip = true
        predict = {
          ask: L(
            `\`dp[${i - 1}] = ${skip}\`, \`dp[${i - 2}] = ${val(i - 2)}\`, nhà ${i} có ${c} đồng. \`dp[${i}]\` là bao nhiêu?`,
            `\`dp[${i - 1}] = ${skip}\`, \`dp[${i - 2}] = ${val(i - 2)}\`, house ${i} holds ${c}. What is \`dp[${i}]\`?`
          ),
          options: distinct([opt(take), opt(skip), opt(skip + c)]),
          answer: String(skip),
          why: L(
            `Lấy nhà ${i}: ${val(i - 2)} + ${c} = ${take}. Bỏ: ${skip}. Bỏ lớn hơn, nên \`dp[${i}] = ${skip}\`. \`${skip} + ${c}\` sai vì cộng vào \`dp[${i - 1}]\` là lấy cả nhà ${i - 1} kề bên.`,
            `Take house ${i}: ${val(i - 2)} + ${c} = ${take}. Skip it: ${skip}. Skipping is larger, so \`dp[${i}] = ${skip}\`. \`${skip} + ${c}\` is wrong: adding to \`dp[${i - 1}]\` may also take house ${i - 1} next door.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`i = ${i}\`: nhà ${i} có \`nums[${i - 1}] = ${c}\` đồng. Bỏ hay lấy?`,
          `\`i = ${i}\`: house ${i} holds \`nums[${i - 1}] = ${c}\`. Skip it or take it?`
        ),
        lines: [6],
        views: draw({ i }),
        predict,
      })
      dp[i] = Math.max(skip, take)
      t.frame({
        say: L(
          `\`dp[${i}] = max(dp[${i - 1}], dp[${i - 2}] + ${c}) = max(${skip}, ${take}) = ${dp[i]}\`: ` +
            (take > skip ? `lấy nhà ${i}.` : `bỏ nhà ${i}.`),
          `\`dp[${i}] = max(dp[${i - 1}], dp[${i - 2}] + ${c}) = max(${skip}, ${take}) = ${dp[i]}\`: ` +
            (take > skip ? `take house ${i}.` : `skip house ${i}.`)
        ),
        lines: [7, 8],
        views: draw({ i, reads: [i - 1, i - 2], tone: take > skip ? "ok" : "neutral" }),
      })
    }

    // Read the houses back: a cell equal to its left neighbour skipped its house
    const taken: number[] = []
    for (let i = n; i >= 1;) {
      if (i >= 2 && val(i) === val(i - 1)) i--
      else {
        taken.unshift(i)
        i -= 2
      }
    }
    t.frame({
      say: L(
        `Trả về \`dp[${n}] = ${val(n)}\`. Truy vết từ cuối: ô bằng ô bên trái là bỏ nhà đó, không thì lấy và lùi hai ô. Lấy nhà ${list(taken)}: ${taken.map((h) => nums[h - 1]).join(" + ")} = ${val(n)}.`,
        `Return \`dp[${n}] = ${val(n)}\`. Reading back from the end: a cell equal to its left neighbour skipped that house, otherwise take it and step back two. Houses ${list(taken)}: ${taken.map((h) => nums[h - 1]).join(" + ")} = ${val(n)}.`
      ),
      lines: [9],
      views: draw({ taken, path: taken }),
    })
  },
}
