import type { Predict, Range, Scene, Tone, View } from "../types"
import {
  INTS_HINT,
  L,
  checkInts,
  distinct,
  formatInts,
  list,
  opt,
  parseInts,
  span,
} from "./helpers"

const CODE_VI = `int subarraySum(int[] nums, int k) {
    Map<Integer, Integer> seen = new HashMap<>(); // prefix → số lần
    seen.put(0, 1);                       // empty prefix
    int pre = 0, count = 0;
    for (int x : nums) {
        pre += x;
        count += seen.getOrDefault(pre - k, 0);  // tra trước
        seen.merge(pre, 1, Integer::sum);        // rồi mới ghi
    }
    return count;
}`

const CODE_EN = `int subarraySum(int[] nums, int k) {
    Map<Integer, Integer> seen = new HashMap<>(); // prefix → times
    seen.put(0, 1);                       // the empty prefix
    int pre = 0, count = 0;
    for (int x : nums) {
        pre += x;
        count += seen.getOrDefault(pre - k, 0);  // look up first
        seen.merge(pre, 1, Integer::sum);        // then write
    }
    return count;
}`

/** Subarray Sum Equals K: a prefix sum and a map of how often each prefix was seen */
export const prefixSumCount: Scene<number[], { k: number }> = {
  id: "prefix-sum-count",
  title: L(
    "Prefix Sum + hash map: đếm subarray có tổng bằng k",
    "Prefix Sum + hash map: count subarrays that sum to k"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { k: { default: 3, min: -999, max: 999 } },
  input: {
    default: "1, 2, -1, 2, 1",
    hint: INTS_HINT,
    parse: parseInts,
    validate: (nums) => checkInts(nums, { maxLength: 10, min: -99, max: 99 }),
    format: formatInts,
  },
  trace(nums, t, { k }) {
    const seen = new Map<number, number>([[0, 1]])
    // prefixes[j] = sum of the first j numbers, so a[j..i] sums to prefixes[i + 1] - prefixes[j]
    const prefixes = [0]
    let pre = 0
    let count = 0
    let askedEmpty = false
    let askedRange = false

    const draw = (
      i: number,
      tones: Record<number, Tone> = {},
      mapTone: Record<string, Tone> = {},
      ranges: Range[] = []
    ): View[] => [
      {
        kind: "array",
        id: "nums",
        label: "nums",
        values: nums,
        pointers: [{ name: "i", index: i }],
        tones,
        ranges,
      },
      {
        kind: "map",
        id: "seen",
        label: L("seen (prefix → số lần)", "seen (prefix → times)"),
        entries: [...seen].map(([key, value]) => ({ key, value })),
        tones: mapTone,
      },
      {
        kind: "vars",
        id: "vars",
        vars: [
          { name: "k", value: k },
          { name: "pre", value: pre },
          { name: "pre - k", value: i < 0 || i >= nums.length ? "-" : pre - k },
          { name: "count", value: count },
        ],
      },
    ]

    t.frame({
      say: L(
        "`seen = {0:1}`: empty prefix (chưa lấy số nào) có tổng 0. `pre = 0`, `count = 0`.",
        "`seen = {0:1}`: the empty prefix (no number yet) sums to 0. `pre = 0`, `count = 0`."
      ),
      lines: [2, 3, 4],
      views: draw(-1, {}, { "0": "ok" }),
    })

    for (let i = 0; i < nums.length; i++) {
      const x = nums[i]!
      pre += x
      t.frame({
        say: L(
          `\`x = ${x}\`: \`pre = ${pre}\`, tổng của ${span(0, i)}.`,
          `\`x = ${x}\`: \`pre = ${pre}\`, the sum of ${span(0, i)}.`
        ),
        lines: [5, 6],
        views: draw(i, { [i]: "link" }),
      })

      const need = pre - k
      const times = seen.get(need) ?? 0
      // Start indices j of the subarrays a[j..i] that sum to k
      const starts = prefixes.flatMap((p, j) => (p === need ? [j] : []))
      const ranges: Range[] = starts.map((j) => ({ from: j, to: i, tone: "ok" }))
      const tones: Record<number, Tone> = { [i]: "link" }
      let predict: Predict | undefined
      if (times > 0 && need === 0 && starts[0] === 0 && !askedEmpty) {
        askedEmpty = true
        predict = {
          ask: L(
            `\`pre - k = ${pre} - ${k} = 0\`. \`seen.getOrDefault(0, 0)\` trả về bao nhiêu?`,
            `\`pre - k = ${pre} - ${k} = 0\`. What does \`seen.getOrDefault(0, 0)\` return?`
          ),
          options: distinct([opt(0), opt(1), opt(times)]).sort(
            (a, b) => Number(a.value) - Number(b.value)
          ),
          answer: String(times),
          why: L(
            `Nhờ \`seen.put(0, 1)\`: empty prefix có tổng 0. Nó đếm subarray bắt đầu từ index 0: [${list(nums.slice(0, i + 1))}] có tổng ${k}. Thiếu dòng đó là bỏ sót subarray này.`,
            `Thanks to \`seen.put(0, 1)\`: the empty prefix sums to 0. It counts the subarray that starts at index 0: [${list(nums.slice(0, i + 1))}] sums to ${k}. Without that line this subarray is missed.`
          ),
        }
      } else if (times > 0 && starts.some((j) => j > 0) && !askedRange) {
        askedRange = true
        const j = starts.find((s) => s > 0)!
        const text = (from: number) => `[${list(nums.slice(from, i + 1))}]`
        predict = {
          ask: L(
            `\`pre - k = ${need}\` đã có trong map. Subarray nào kết thúc ở index ${i} có tổng ${k}?`,
            `\`pre - k = ${need}\` is in the map. Which subarray ending at index ${i} sums to ${k}?`
          ),
          options: distinct(
            [j - 1, j, j + 1].filter((s) => s >= 0 && s <= i).map((s) => opt(s, text(s)))
          ),
          answer: String(j),
          why: L(
            `Tổng ${span(0, i)} là ${pre}, tổng ${j} số đầu là ${need}. Trừ đi thì phần đầu triệt tiêu, còn lại ${span(j, i)} = ${text(j)} có tổng ${pre} - ${need} = ${k}.`,
            `${span(0, i)} sums to ${pre} and the first ${j} numbers sum to ${need}. Subtracting cancels the shared start, leaving ${span(j, i)} = ${text(j)}, which sums to ${pre} - ${need} = ${k}.`
          ),
        }
      }
      if (predict) {
        // Asked before the lookup shows: count and the map are still as they were
        t.frame({
          say: L(
            `Tra \`pre - k = ${need}\` trong \`seen\`.`,
            `Look up \`pre - k = ${need}\` in \`seen\`.`
          ),
          lines: [7],
          views: draw(i, tones),
          predict,
        })
      }
      count += times
      const found = starts.map((j) => span(j, i)).join(", ")
      t.frame({
        say:
          times > 0
            ? L(
                `Tra \`pre - k = ${need}\`: đã gặp ${times} lần, nên có ${times} subarray kết thúc ở index ${i} có tổng ${k}: ${found}. \`count = ${count}\`.`,
                `Look up \`pre - k = ${need}\`: seen ${times} time(s), so ${times} subarray(s) ending at index ${i} sum to ${k}: ${found}. \`count = ${count}\`.`
              )
            : L(
                `Tra \`pre - k = ${need}\`: chưa gặp. \`count\` giữ ${count}.`,
                `Look up \`pre - k = ${need}\`: not seen. \`count\` stays ${count}.`
              ),
        lines: [7],
        views: draw(i, tones, times > 0 ? { [String(need)]: "ok" } : {}, ranges),
      })

      seen.set(pre, (seen.get(pre) ?? 0) + 1)
      prefixes.push(pre)
      t.frame({
        say: L(
          `Ghi \`pre = ${pre}\` vào map: \`seen[${pre}] = ${seen.get(pre)}\`.`,
          `Write \`pre = ${pre}\` into the map: \`seen[${pre}] = ${seen.get(pre)}\`.`
        ),
        lines: [8],
        views: draw(i, {}, { [String(pre)]: "ok" }),
      })
    }

    t.frame({
      say: L(
        `Hết array: \`count = ${count}\` subarray có tổng ${k}.`,
        `End of the array: \`count = ${count}\` subarray(s) sum to ${k}.`
      ),
      lines: [10],
      views: draw(nums.length),
    })
  },
}
