import type { Predict, Scene, Tone, View } from "../types"
import { L, distinct, opt, span } from "./helpers"

const CODE_VI = `int lengthOfLongestSubstring(String s) {
    int[] count = new int[128];   // số lần mỗi ký tự có trong window
    int left = 0, best = 0;
    for (int right = 0; right < s.length(); right++) {
        char in = s.charAt(right);
        count[in]++;                    // thêm ký tự mới vào window
        while (count[in] > 1) {         // bị lặp: shrink từ bên trái
            char out = s.charAt(left);
            count[out]--;
            left++;
        }
        // window [left, right] đã hợp lệ: cập nhật đáp án
        best = Math.max(best, right - left + 1);
    }
    return best;
}`

const CODE_EN = `int lengthOfLongestSubstring(String s) {
    int[] count = new int[128];   // how often each char is in the window
    int left = 0, best = 0;
    for (int right = 0; right < s.length(); right++) {
        char in = s.charAt(right);
        count[in]++;                    // add the new char to the window
        while (count[in] > 1) {         // repeated: shrink from the left
            char out = s.charAt(left);
            count[out]--;
            left++;
        }
        // window [left, right] is valid: update the answer
        best = Math.max(best, right - left + 1);
    }
    return best;
}`

/** Longest Substring Without Repeating Characters: a variable-size window that only grows right */
export const slidingWindowLongest: Scene<string> = {
  id: "sliding-window-longest",
  title: L(
    "Sliding Window: substring dài nhất không lặp ký tự",
    "Sliding Window: longest substring without repeating characters"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "abcbdab",
    hint: L(
      "một string không có dấu cách, như `abcbdab`",
      "a string without spaces, like `abcbdab`"
    ),
    parse: (text) => {
      const s = text.trim().replace(/^"(.*)"$/s, "$1")
      return s && !/\s/.test(s) ? s : null
    },
    validate: (s) => {
      if ([...s].length > 16) {
        return L(
          "Tối đa 16 ký tự, để animation còn dễ theo dõi.",
          "At most 16 characters, so the animation stays easy to follow."
        )
      }
      if ([...s].some((c) => c.charCodeAt(0) > 127)) {
        return L(
          "Chỉ dùng ký tự ASCII (`count` là array 128 phần tử).",
          "ASCII characters only (`count` has 128 slots)."
        )
      }
      return null
    },
    format: (s) => s,
  },
  trace(s, t) {
    const chars = [...s]
    const n = chars.length
    const count = new Map<string, number>()
    let left = 0
    let best = 0
    let bestFrom = 0
    let askedShrink = false
    let askedBest = false

    const draw = (
      right: number,
      tones: Record<number, Tone> = {},
      mapTone: Record<string, Tone> = {}
    ): View[] => [
      {
        kind: "array",
        id: "s",
        label: "s",
        values: chars,
        pointers: [
          { name: "right", index: right },
          { name: "left", index: left, side: "below" },
        ],
        ranges: [{ from: left, to: right, tone: "link" }],
        tones,
        struck: Array.from({ length: left }, (_, i) => i),
      },
      {
        kind: "map",
        id: "count",
        label: L("count (ký tự → số lần trong window)", "count (char → times in the window)"),
        entries: [...count].map(([key, value]) => ({ key: `'${key}'`, value })),
        tones: Object.fromEntries(Object.entries(mapTone).map(([k, v]) => [`'${k}'`, v])),
      },
      {
        kind: "vars",
        id: "vars",
        vars: [
          { name: "left", value: left },
          { name: "right", value: right < 0 ? "-" : right },
          { name: "window", value: `"${chars.slice(left, right + 1).join("")}"` },
          { name: "best", value: best },
        ],
      },
    ]

    t.frame({
      say: L(
        "Bắt đầu: window rỗng, `count` rỗng, `left = 0`, `best = 0`.",
        "Start: the window is empty, `count` is empty, `left = 0`, `best = 0`."
      ),
      lines: [2, 3],
      views: draw(-1),
    })

    for (let right = 0; right < n; right++) {
      const c = chars[right]!
      count.set(c, (count.get(c) ?? 0) + 1)
      if (count.get(c) === 1) {
        t.frame({
          say: L(
            `\`right = ${right}\`: thêm '${c}' vào window. '${c}' chưa có trong window: \`count['${c}'] = 1\`.`,
            `\`right = ${right}\`: add '${c}' to the window. '${c}' was not in it: \`count['${c}'] = 1\`.`
          ),
          lines: [4, 5, 6],
          views: draw(right, { [right]: "ok" }, { [c]: "ok" }),
        })
      } else {
        const prev = chars.lastIndexOf(c, right - 1)
        let predict: Predict | undefined
        if (!askedShrink) {
          askedShrink = true
          predict = {
            ask: L(
              `'${c}' bị lặp. Shrink xong, \`left\` dừng ở index nào?`,
              `'${c}' repeats. Where does \`left\` stop after shrinking?`
            ),
            options: distinct(
              [left, left + 1, prev + 1, right]
                .filter((i) => i >= left && i <= right)
                .sort((a, b) => a - b)
                .map((i) => opt(i, `index ${i}`))
            ),
            answer: String(prev + 1),
            why: L(
              `\`left\` phải vượt qua '${c}' cũ ở index ${prev}: mọi ký tự từ index ${left} tới ${prev} bị bỏ. Window mới bắt đầu ở index ${prev + 1}, và \`left\` không bao giờ lùi lại.`,
              `\`left\` must pass the old '${c}' at index ${prev}: every char from index ${left} to ${prev} is dropped. The window now starts at index ${prev + 1}, and \`left\` never moves back.`
            ),
          }
        }
        t.frame({
          say: L(
            `\`right = ${right}\`: thêm '${c}'. '${c}' đã có ở index ${prev}: \`count['${c}'] = 2 > 1\`, window bị lặp.`,
            `\`right = ${right}\`: add '${c}'. '${c}' is already at index ${prev}: \`count['${c}'] = 2 > 1\`, the window repeats.`
          ),
          lines: [4, 5, 6, 7],
          views: draw(right, { [right]: "warn", [prev]: "warn" }, { [c]: "warn" }),
          predict,
        })
        while (count.get(c)! > 1) {
          const out = chars[left]!
          const left0 = left
          const after = count.get(out)! - 1
          if (after === 0) count.delete(out)
          else count.set(out, after)
          left++
          const still = count.get(c)! > 1
          const tones: Record<number, Tone> = { [left0]: "danger", [right]: still ? "warn" : "ok" }
          if (still) tones[prev] = "warn"
          t.frame({
            say: L(
              `Bỏ '${out}' (index ${left0}) ra khỏi window: \`count['${out}'] = ${after}\`, \`left = ${left}\`. ` +
                (still ? `'${c}' vẫn lặp, shrink tiếp.` : "Hết lặp."),
              `Drop '${out}' (index ${left0}) from the window: \`count['${out}'] = ${after}\`, \`left = ${left}\`. ` +
                (still ? `'${c}' still repeats, keep shrinking.` : "No repeat left.")
            ),
            lines: [8, 9, 10],
            views: draw(right, tones, after === 0 ? {} : { [out]: "danger" }),
          })
        }
      }

      const len = right - left + 1
      const window = chars.slice(left, right + 1).join("")
      if (askedShrink && !askedBest && len < best) {
        askedBest = true
        t.frame({
          say: L(
            `Window ${span(left, right)} "${window}" hợp lệ, dài ${len}.`,
            `Window ${span(left, right)} "${window}" is valid, length ${len}.`
          ),
          lines: [12, 13],
          views: draw(right),
          predict: {
            ask: L(
              `Window chỉ dài ${len}, \`best\` đang là ${best}. Sau dòng \`best = Math.max(...)\`, \`best\` là bao nhiêu?`,
              `The window is only ${len} long and \`best\` is ${best}. After \`best = Math.max(...)\`, what is \`best\`?`
            ),
            options: [opt(best), opt(len)],
            answer: String(best),
            why: L(
              `\`best\` là window dài nhất **đã từng** thấy, không phải window hiện tại. \`max(${best}, ${len}) = ${best}\`: window ngắn lại không làm mất đáp án cũ.`,
              `\`best\` is the longest window **ever** seen, not the current one. \`max(${best}, ${len}) = ${best}\`: a shorter window does not lose the earlier answer.`
            ),
          },
        })
      }
      const old = best
      const improved = len > best
      best = Math.max(best, len)
      if (improved) bestFrom = left
      t.frame({
        say: L(
          `Window ${span(left, right)} "${window}" hợp lệ, dài ${len}. \`best = max(${old}, ${len}) = ${best}\`.`,
          `Window ${span(left, right)} "${window}" is valid, length ${len}. \`best = max(${old}, ${len}) = ${best}\`.`
        ),
        lines: [13],
        views: draw(right, improved ? { [right]: "ok" } : {}),
      })
    }

    const answer = chars.slice(bestFrom, bestFrom + best).join("")
    const tones: Record<number, Tone> = {}
    for (let i = bestFrom; i < bestFrom + best; i++) tones[i] = "ok"
    const views = draw(n, tones)
    const array = views[0]
    if (array?.kind === "array")
      array.ranges = [{ from: bestFrom, to: bestFrom + best - 1, tone: "ok" }]
    t.frame({
      say: L(
        `\`right\` đã đi hết string. Kết quả \`best = ${best}\`, là substring "${answer}".`,
        `\`right\` has walked the whole string. The answer is \`best = ${best}\`, the substring "${answer}".`
      ),
      lines: [15],
      views,
    })
  },
}
