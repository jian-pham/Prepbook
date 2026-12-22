import type { Predict, Scene, Tone, View } from "../types"
import { L, list, opt } from "./helpers"

const CODE_VI = `int[][] merge(int[][] intervals) {
    // Integer.compare, không dùng a[0] - b[0]: có thể overflow
    Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
    List<int[]> merged = new ArrayList<>();
    for (int[] cur : intervals) {
        int[] last = merged.isEmpty()
                ? null : merged.get(merged.size() - 1);
        if (last == null || cur[0] > last[1]) {
            merged.add(new int[]{cur[0], cur[1]}); // không overlap
        } else {
            last[1] = Math.max(last[1], cur[1]);   // overlap: lấy max
        }
    }
    return merged.toArray(new int[0][]);
}`

const CODE_EN = `int[][] merge(int[][] intervals) {
    // Integer.compare, not a[0] - b[0]: that can overflow
    Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
    List<int[]> merged = new ArrayList<>();
    for (int[] cur : intervals) {
        int[] last = merged.isEmpty()
                ? null : merged.get(merged.size() - 1);
        if (last == null || cur[0] > last[1]) {
            merged.add(new int[]{cur[0], cur[1]}); // no overlap
        } else {
            last[1] = Math.max(last[1], cur[1]);   // overlap: take the max
        }
    }
    return merged.toArray(new int[0][]);
}`

type Interval = [number, number]

const MAX_END = 20
const name = ([a, b]: Interval) => `[${a},${b}]`

/** Merge Intervals: sort by start, then each interval either joins the last merged one or opens a new one */
export const mergeIntervals: Scene<Interval[]> = {
  id: "merge-intervals",
  title: L("Intervals: sort rồi merge", "Intervals: sort, then merge"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "1-3 2-6 8-10 15-18",
    hint: L(
      `các interval \`start-end\` (0 đến ${MAX_END}), cách nhau bằng dấu cách: \`1-3 2-6 8-10\``,
      `intervals \`start-end\` (0 to ${MAX_END}) separated by spaces: \`1-3 2-6 8-10\``
    ),
    parse: (text) => {
      const parts = text.split(/[\s,;]+/).filter(Boolean)
      if (parts.length === 0) return null
      const out: Interval[] = []
      for (const part of parts) {
        const match = /^(\d{1,2})-(\d{1,2})$/.exec(part)
        if (!match) return null
        out.push([Number(match[1]), Number(match[2])])
      }
      return out
    },
    validate: (intervals) => {
      if (intervals.length > 8) {
        return L(
          "Tối đa 8 interval, để animation còn dễ theo dõi.",
          "At most 8 intervals, so the animation stays easy to follow."
        )
      }
      if (intervals.some(([, b]) => b > MAX_END)) {
        return L(
          `Mỗi đầu mút từ 0 đến ${MAX_END}.`,
          `Every end point must be from 0 to ${MAX_END}.`
        )
      }
      if (intervals.some(([a, b]) => a > b)) {
        return L("Mỗi interval cần start ≤ end.", "Every interval needs start ≤ end.")
      }
      return null
    },
    format: (intervals) => intervals.map(([a, b]) => `${a}-${b}`).join(" "),
  },
  trace(input, t) {
    const lo = Math.min(...input.map(([a]) => a))
    const hi = Math.max(...input.map(([, b]) => b))
    const cols = hi - lo + 1
    let rows: Interval[] = input
    const merged: Interval[] = []
    let askedOverlap = false
    let askedContain = false
    let askedGap = false

    // done: how many sorted intervals were handled; at: the one being looked at
    const draw = (opts: { done?: number; at?: number; fresh?: boolean } = {}): View[] => {
      const done = opts.done ?? 0
      const tones: Record<string, Tone> = {}
      const cells = [...rows, null].map((interval, r) => {
        const row: string[] = Array.from({ length: cols }, () => "")
        const cover = (iv: Interval, tone: Tone) => {
          for (let x = iv[0]; x <= iv[1]; x++) tones[`${r},${x - lo}`] = tone
        }
        if (interval) {
          cover(interval, r === opts.at ? "warn" : r < done ? "neutral" : "link")
        } else {
          merged.forEach((iv, k) => cover(iv, k % 2 === 0 ? "ok" : "purple"))
        }
        return row
      })
      const last = merged.length - 1
      return [
        {
          kind: "array",
          id: "intervals",
          label: "intervals",
          values: rows.map(name),
          pointers: opts.at === undefined ? [] : [{ name: "cur", index: opts.at }],
          tones: opts.at === undefined ? {} : { [opts.at]: "warn" },
        },
        {
          kind: "table",
          id: "timeline",
          label: L(
            "trục số: mỗi hàng là một interval, hàng cuối là merged",
            "number line: one row per interval, the last row is merged"
          ),
          cells,
          colHeaders: Array.from({ length: cols }, (_, x) => x + lo),
          rowHeaders: [...rows.map(name), "merged"],
          tones,
        },
        {
          kind: "array",
          id: "merged",
          label: "merged",
          values: merged.map(name),
          pointers: last >= 0 ? [{ name: "last", index: last }] : [],
          tones: last >= 0 && opts.fresh ? { [last]: "ok" } : {},
        },
      ]
    }

    t.frame({
      say: L(
        `Input: ${list(input.map(name))}. Hai interval overlap khi chúng có chung ít nhất một điểm.`,
        `Input: ${list(input.map(name))}. Two intervals overlap when they share at least one point.`
      ),
      lines: [1],
      views: draw(),
    })

    rows = [...input].sort((x, y) => x[0] - y[0])
    t.frame({
      say: L(
        `Sort theo start: ${list(rows.map(name))}. Giờ interval nào overlap với các interval trước thì phải overlap với cái merged cuối cùng.`,
        `Sort by start: ${list(rows.map(name))}. Now an interval that overlaps earlier ones must overlap the last merged one.`
      ),
      lines: [3, 4],
      views: draw(),
    })

    for (const [k, cur] of rows.entries()) {
      const last = merged.at(-1)
      const gap = !last || cur[0] > last[1]
      let predict: Predict | undefined
      if (last && !gap && cur[1] < last[1] && !askedContain) {
        askedContain = true
        predict = {
          ask: L(
            `\`cur = ${name(cur)}\` nằm trọn trong \`last = ${name(last)}\`. Sau bước này last là gì?`,
            `\`cur = ${name(cur)}\` lies inside \`last = ${name(last)}\`. What is last after this step?`
          ),
          options: [opt("cur", name([last[0], cur[1]])), opt("max", name([last[0], last[1]]))],
          answer: "max",
          why: L(
            `\`last[1] = max(${last[1]}, ${cur[1]}) = ${last[1]}\`. Gán thẳng \`last[1] = cur[1]\` sẽ cắt ngắn last thành ${name([last[0], cur[1]])} và làm mất đoạn tới ${last[1]}.`,
            `\`last[1] = max(${last[1]}, ${cur[1]}) = ${last[1]}\`. Writing \`last[1] = cur[1]\` would cut last down to ${name([last[0], cur[1]])} and lose the part up to ${last[1]}.`
          ),
        }
      } else if (last && !gap && !askedOverlap) {
        askedOverlap = true
        predict = {
          ask: L(
            `\`cur = ${name(cur)}\`, \`last = ${name(last)}\`. Sau bước này merged kết thúc bằng gì?`,
            `\`cur = ${name(cur)}\`, \`last = ${name(last)}\`. What does merged end with after this step?`
          ),
          options: [
            opt("merge", name([last[0], Math.max(last[1], cur[1])])),
            opt("add", `${name(last)}, ${name(cur)}`),
            opt("inter", name([cur[0], Math.min(last[1], cur[1])])),
          ],
          answer: "merge",
          why: L(
            `\`cur[0] = ${cur[0]} ≤ last[1] = ${last[1]}\`: hai interval chạm nhau, gộp làm một. Start giữ của last (đã sort nên nhỏ hơn), end lấy max: ${name([last[0], Math.max(last[1], cur[1])])}.`,
            `\`cur[0] = ${cur[0]} ≤ last[1] = ${last[1]}\`: the two touch, so they become one. The start stays last's (sorted, so smaller), the end is the max: ${name([last[0], Math.max(last[1], cur[1])])}.`
          ),
        }
      } else if (last && gap && !askedGap) {
        askedGap = true
        predict = {
          ask: L(
            `\`cur = ${name(cur)}\`, \`last = ${name(last)}\`. Làm gì với cur?`,
            `\`cur = ${name(cur)}\`, \`last = ${name(last)}\`. What happens to cur?`
          ),
          options: [
            opt(
              "add",
              L(`Thêm ${name(cur)} thành interval mới`, `Add ${name(cur)} as a new interval`)
            ),
            opt(
              "merge",
              L(`Gộp thành ${name([last[0], cur[1]])}`, `Merge into ${name([last[0], cur[1]])}`)
            ),
          ],
          answer: "add",
          why: L(
            `\`cur[0] = ${cur[0]} > last[1] = ${last[1]}\`: giữa ${last[1]} và ${cur[0]} có khoảng trống, nên không gộp. Mọi interval sau còn bắt đầu muộn hơn, nên last sẽ không bao giờ được nới nữa.`,
            `\`cur[0] = ${cur[0]} > last[1] = ${last[1]}\`: there is a gap between ${last[1]} and ${cur[0]}, so no merge. Every later interval starts even later, so last will never grow again.`
          ),
        }
      }
      t.frame({
        say: last
          ? L(
              `\`cur = ${name(cur)}\`, \`last = ${name(last)}\`: so \`cur[0] = ${cur[0]}\` với \`last[1] = ${last[1]}\`.`,
              `\`cur = ${name(cur)}\`, \`last = ${name(last)}\`: compare \`cur[0] = ${cur[0]}\` with \`last[1] = ${last[1]}\`.`
            )
          : L(
              `\`cur = ${name(cur)}\`, merged còn rỗng.`,
              `\`cur = ${name(cur)}\`, merged is still empty.`
            ),
        lines: [5, 6, 7, 8],
        views: draw({ done: k, at: k }),
        predict,
      })
      if (gap) {
        merged.push([cur[0], cur[1]])
        t.frame({
          say: last
            ? L(
                `\`${cur[0]} > ${last[1]}\`: không overlap. Thêm ${name(cur)} vào merged.`,
                `\`${cur[0]} > ${last[1]}\`: no overlap. Add ${name(cur)} to merged.`
              )
            : L(`Thêm ${name(cur)} vào merged.`, `Add ${name(cur)} to merged.`),
          lines: [9],
          views: draw({ done: k + 1, at: k, fresh: true }),
        })
      } else {
        const end = last[1]
        last[1] = Math.max(last[1], cur[1])
        t.frame({
          say: L(
            `\`${cur[0]} ≤ ${end}\`: overlap. \`last[1] = max(${end}, ${cur[1]}) = ${last[1]}\`, last thành ${name(last)}.`,
            `\`${cur[0]} ≤ ${end}\`: overlap. \`last[1] = max(${end}, ${cur[1]}) = ${last[1]}\`, last becomes ${name(last)}.`
          ),
          lines: [11],
          views: draw({ done: k + 1, at: k, fresh: true }),
        })
      }
    }

    t.frame({
      say: L(
        `Trả về ${merged.length} interval: ${list(merged.map(name))}.`,
        `Return ${merged.length} intervals: ${list(merged.map(name))}.`
      ),
      lines: [14],
      views: draw({ done: rows.length }),
    })
  },
}
