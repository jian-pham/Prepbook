import type { ListViewData, Predict, Scene, Tone, View } from "../types"
import { L, checkInts, formatInts, opt, parseInts } from "./helpers"

const CODE_VI = `boolean hasCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) { // còn đi được 2
        slow = slow.next;              // 1 bước
        fast = fast.next.next;         // 2 bước
        if (slow == fast) return true; // so SAU khi đi
    }
    return false;                      // fast chạm null: không cycle
}`

const CODE_EN = `boolean hasCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) { // 2 more steps exist
        slow = slow.next;              // 1 step
        fast = fast.next.next;         // 2 steps
        if (slow == fast) return true; // compare AFTER moving
    }
    return false;                      // fast hit null: no cycle
}`

const NULL = "null"

/** Floyd's cycle detection: slow moves 1, fast moves 2; they meet only inside a cycle */
export const fastSlowCycle: Scene<number[], { pos: number }> = {
  id: "fast-slow-cycle",
  title: L(
    "Fast & Slow Pointers: linked list có cycle không",
    "Fast & Slow Pointers: does the linked list have a cycle"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { pos: { default: 2, min: -1, max: 7 } },
  input: {
    default: "1, 2, 3, 4, 5, 6, 7",
    hint: L(
      "giá trị các node: `1, 2, 3, 4`. `pos` là index node cuối nối về (-1: không có cycle)",
      "node values: `1, 2, 3, 4`. `pos` is the index the last node links back to (-1: no cycle)"
    ),
    parse: parseInts,
    validate: (values, { pos }) =>
      checkInts(values, { minLength: 2, maxLength: 8, min: -99, max: 99 }) ??
      (pos >= values.length
        ? L(
            `\`pos = ${pos}\` phải nhỏ hơn số node (${values.length}), hoặc -1.`,
            `\`pos = ${pos}\` must be below the node count (${values.length}), or -1.`
          )
        : null),
    format: formatInts,
  },
  trace(values, t, { pos }) {
    const n = values.length
    // Node index → next index; n is null
    const next = (i: number) => (i === n - 1 ? (pos >= 0 ? pos : n) : i + 1)
    const name = (i: number) => (i >= n ? NULL : String(values[i]))
    const inCycle = (i: number) => pos >= 0 && i >= pos && i < n
    /** Steps fast still has to walk along the arrows to reach slow, once both are in the cycle */
    const gap = (slow: number, fast: number) => {
      if (!inCycle(slow) || !inCycle(fast)) return null
      let d = 0
      for (let k = fast; k !== slow; k = next(k)) d++
      return d
    }
    let slow = 0
    let fast = 0
    let step = 0
    let askedGap = false

    const draw = (tones: Record<number, Tone> = {}): View[] => {
      const list: ListViewData = {
        kind: "list",
        id: "list",
        nodes: [
          ...values.map((value, i) => ({ id: `n${i}`, value, tone: tones[i] })),
          ...(pos < 0 ? [{ id: NULL, value: NULL, null: true }] : []),
        ],
        next: Object.fromEntries(
          values.map((_, i) => [`n${i}`, next(i) >= n ? NULL : `n${next(i)}`])
        ),
        pointers: [
          { name: "fast", node: fast >= n ? NULL : `n${fast}`, tone: "warn" },
          { name: "slow", node: slow >= n ? NULL : `n${slow}`, side: "below", tone: "link" },
        ],
        arrowTones: pos >= 0 ? { [`n${n - 1}`]: "purple" } : {},
      }
      return [
        list,
        {
          kind: "vars",
          id: "vars",
          vars: [
            { name: "step", value: step },
            { name: "slow", value: name(slow) },
            { name: "fast", value: name(fast) },
          ],
        },
      ]
    }

    t.frame({
      say: L(
        `\`slow\` và \`fast\` cùng ở head (node ${name(0)}).` +
          (pos >= 0 ? ` Node cuối nối về node ${name(pos)}: đó là cycle.` : ""),
        `\`slow\` and \`fast\` both start at the head (node ${name(0)}).` +
          (pos >= 0 ? ` The last node links back to node ${name(pos)}: that is the cycle.` : "")
      ),
      lines: [2],
      views: draw(),
      predict: {
        ask: L(
          "Lúc này `slow == fast`. Code có trả về `true` ngay không?",
          "Right now `slow == fast`. Does the code return `true` at once?"
        ),
        options: [
          opt("yes", L("Có: hai pointer đã gặp nhau", "Yes: the pointers have met")),
          opt("no", L("Không: phải đi rồi mới so", "No: they move first, then compare")),
        ],
        answer: "no",
        why: L(
          "Lúc đầu hai pointer bằng nhau vì cùng xuất phát ở head, không phải vì gặp nhau trong cycle. Vì vậy code so `slow == fast` **sau** khi đi (dòng 6).",
          "At the start they are equal because both begin at the head, not because they met in a cycle. That is why the code compares `slow == fast` **after** moving (line 6)."
        ),
      },
    })

    while (fast < n && next(fast) < n) {
      step++
      slow = next(slow)
      t.frame({
        say: L(
          `\`slow\` đi 1 bước: node ${name(slow)}.`,
          `\`slow\` moves 1 step: node ${name(slow)}.`
        ),
        lines: [3, 4],
        views: draw(),
      })
      fast = next(next(fast))
      const d = gap(slow, fast)
      let predict: Predict | undefined
      if (d === 1 && !askedGap) {
        askedGap = true
        predict = {
          ask: L(
            "`fast` còn cách `slow` đúng 1 node. Bước sau `fast` đi 2, `slow` đi 1. Chuyện gì xảy ra?",
            "`fast` is exactly 1 node behind `slow`. Next step `fast` moves 2, `slow` moves 1. What happens?"
          ),
          options: [
            opt(
              "jump",
              L(
                "`fast` nhảy qua `slow`, phải chờ vòng sau",
                "`fast` jumps over `slow` and must wait a lap"
              )
            ),
            opt("meet", L("Hai pointer gặp nhau ở cùng một node", "They meet on the same node")),
          ],
          answer: "meet",
          why: L(
            "Mỗi bước khoảng cách giảm đúng 1 (fast đi 2, slow đi 1): từ 1 xuống 0. Nó không thể nhảy từ 1 xuống -1, nên `fast` không bao giờ vượt qua `slow` mà không gặp.",
            "Each step the gap shrinks by exactly 1 (fast moves 2, slow moves 1): from 1 to 0. It cannot jump from 1 to -1, so `fast` never passes `slow` without meeting it."
          ),
        }
      }
      const met = slow === fast
      t.frame({
        say: L(
          `\`fast\` đi 2 bước: node ${name(fast)}.` +
            (d !== null && !met
              ? ` Cả hai đã ở trong cycle, \`fast\` còn cách \`slow\` ${d} node.`
              : ""),
          `\`fast\` moves 2 steps: node ${name(fast)}.` +
            (d !== null && !met
              ? ` Both are in the cycle; \`fast\` is ${d} node(s) behind \`slow\`.`
              : "")
        ),
        lines: [5],
        views: draw(),
        predict,
      })
      if (met) {
        t.frame({
          say: L(
            `\`slow == fast\` ở node ${name(slow)}: có cycle → \`true\`.`,
            `\`slow == fast\` at node ${name(slow)}: there is a cycle → \`true\`.`
          ),
          lines: [6],
          views: draw({ [slow]: "ok" }),
        })
        return
      }
    }
    t.frame({
      say: L(
        `\`fast\` ${fast >= n ? "đã là null" : "không còn đi được 2 bước (`fast.next` là null)"}: list có điểm cuối, không có cycle → \`false\`.`,
        `\`fast\` ${fast >= n ? "is null" : "cannot move 2 more steps (`fast.next` is null)"}: the list ends, no cycle → \`false\`.`
      ),
      lines: [3, 8],
      views: draw(),
    })
  },
}
