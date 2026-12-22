import type { ListViewData, Predict, Scene, Tone, View } from "../types"
import { L, checkInts, formatInts, opt, parseInts } from "./helpers"

const CODE_VI = `ListNode reverseList(ListNode head) {
    ListNode prev = null;           // đầu phần đã reverse, đang rỗng
    ListNode cur = head;            // đầu phần chưa reverse
    while (cur != null) {
        ListNode next = cur.next;   // 1. lưu phần còn lại
        cur.next = prev;            // 2. bẻ mũi tên quay lại
        prev = cur;                 // 3. phần đã reverse dài thêm 1
        cur = next;                 // 4. sang node kế tiếp
    }
    return prev;                    // cur = null: prev là đầu mới
}`

const CODE_EN = `ListNode reverseList(ListNode head) {
    ListNode prev = null;           // head of the reversed part, empty
    ListNode cur = head;            // head of the part still to reverse
    while (cur != null) {
        ListNode next = cur.next;   // 1. keep the rest of the list
        cur.next = prev;            // 2. turn the arrow back
        prev = cur;                 // 3. the reversed part grows by 1
        cur = next;                 // 4. move to the next node
    }
    return prev;                    // cur = null: prev is the new head
}`

const NULL_LEFT = "null-left"
const NULL_RIGHT = "null-right"

/** Reverse Linked List in-place with prev / cur / next, one arrow flipped per step */
export const linkedListReverse: Scene<number[]> = {
  id: "linked-list-reverse",
  title: L("Linked list: reverse in-place", "Linked list: reverse in-place"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "1, 2, 3, 4, 5",
    hint: L(
      "giá trị các node, cách nhau bằng dấu phẩy: `1, 2, 3`",
      "node values separated by commas: `1, 2, 3`"
    ),
    parse: parseInts,
    validate: (values) => checkInts(values, { maxLength: 7, min: -99, max: 99 }),
    format: formatInts,
  },
  trace(values, t) {
    const n = values.length
    const ids = values.map((_, i) => `n${i}`)
    // Node index → index it points at; -1 is the null on the left, n the null on the right
    const next = values.map((_, i) => i + 1)
    let prev = -1
    let cur = 0
    const askAt = n >= 3 ? 1 : 0
    const id = (i: number) => (i < 0 ? NULL_LEFT : i >= n ? NULL_RIGHT : ids[i]!)
    const name = (i: number) => (i < 0 || i >= n ? "null" : String(values[i]))
    // The chain from node i, as the lessons write it: 3 → 4 → 5 → null
    const chain = (i: number) => {
      const out: string[] = []
      for (let k = i; k >= 0 && k < n; k = next[k]!) out.push(name(k))
      return [...out, "null"].join(" → ")
    }

    const draw = (
      ptrs: { nextNode?: number },
      arrowTones: Record<string, Tone> = {},
      tones: Record<number, Tone> = {}
    ): View[] => {
      const list: ListViewData = {
        kind: "list",
        id: "list",
        nodes: [
          { id: NULL_LEFT, value: "null", null: true },
          ...values.map((value, i) => ({ id: ids[i]!, value, tone: tones[i] })),
          { id: NULL_RIGHT, value: "null", null: true },
        ],
        next: Object.fromEntries(next.map((to, i) => [ids[i]!, id(to)])),
        pointers: [
          { name: "cur", node: id(cur) },
          ...(ptrs.nextNode !== undefined
            ? [{ name: "next", node: id(ptrs.nextNode), tone: "purple" as Tone }]
            : []),
          { name: "prev", node: id(prev), side: "below" as const, tone: "ok" as Tone },
        ],
        arrowTones,
      }
      return [list]
    }

    t.frame({
      say: L(
        `\`prev = null\`: phần đã reverse đang rỗng. \`cur = head\`: node ${name(0)}. List: ${chain(0)}.`,
        `\`prev = null\`: the reversed part is empty. \`cur = head\`: node ${name(0)}. List: ${chain(0)}.`
      ),
      lines: [2, 3],
      views: draw({}),
    })

    for (let step = 0; cur < n; step++) {
      const after = next[cur]!
      let predict: Predict | undefined
      if (step === askAt && n >= 2) {
        predict = {
          ask: L(
            `Bước này sẽ bẻ mũi tên \`${name(cur)} → ${name(after)}\` quay lại. Dòng đầu tiên phải làm gì?`,
            `This step turns the arrow \`${name(cur)} → ${name(after)}\` around. What must the first line do?`
          ),
          options: [
            opt("flip", L("Gán `cur.next = prev` ngay", "Set `cur.next = prev` right away")),
            opt(
              "save",
              L(
                `Lưu \`next = cur.next\` (node ${name(after)})`,
                `Keep \`next = cur.next\` (node ${name(after)})`
              )
            ),
            opt("move", L("Dời `prev = cur`", "Move `prev = cur`")),
          ],
          answer: "save",
          why: L(
            `Mũi tên \`${name(cur)} → ${name(after)}\` là đường duy nhất tới phần còn lại (${chain(after)}). Bẻ nó trước khi lưu thì mất luôn các node đó.`,
            `The arrow \`${name(cur)} → ${name(after)}\` is the only way to the rest (${chain(after)}). Turning it before keeping it loses those nodes.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`cur\` = node ${name(cur)} ≠ null: làm một bước.`,
          `\`cur\` = node ${name(cur)} ≠ null: do one step.`
        ),
        lines: [4],
        views: draw({}),
        predict,
      })
      t.frame({
        say: L(
          after < n
            ? `\`next = cur.next\`: lưu node ${name(after)}, phần còn lại của list.`
            : "`next = cur.next`: lưu null, node này là node cuối.",
          after < n
            ? `\`next = cur.next\`: keep node ${name(after)}, the rest of the list.`
            : "`next = cur.next`: keep null, this is the last node."
        ),
        lines: [5],
        views: draw({ nextNode: after }),
      })
      next[cur] = prev
      t.frame({
        say: L(
          `\`cur.next = prev\`: mũi tên của node ${name(cur)} quay lại chỉ ${name(prev)}.`,
          `\`cur.next = prev\`: node ${name(cur)}'s arrow now points back at ${name(prev)}.`
        ),
        lines: [6],
        views: draw({ nextNode: after }, { [ids[cur]!]: "ok" }),
      })
      prev = cur
      t.frame({
        say: L(
          `\`prev = cur\`: phần đã reverse giờ là ${chain(prev)}.`,
          `\`prev = cur\`: the reversed part is now ${chain(prev)}.`
        ),
        lines: [7],
        views: draw({ nextNode: after }),
      })
      cur = after
      t.frame({
        say: L(
          `\`cur = next\`: sang ${cur < n ? `node ${name(cur)}` : "null"}.`,
          `\`cur = next\`: move to ${cur < n ? `node ${name(cur)}` : "null"}.`
        ),
        lines: [8],
        views: draw({ nextNode: after }),
      })
    }

    t.frame({
      say: L(
        "`cur = null`: phần chưa reverse đã hết, vòng lặp dừng.",
        "`cur = null`: nothing is left to reverse, the loop stops."
      ),
      lines: [4],
      views: draw({}),
      predict: {
        ask: L(
          "Hàm trả về node nào làm head mới?",
          "Which node does the function return as the new head?"
        ),
        options: [
          opt("head", L(`\`head\` (node ${name(0)})`, `\`head\` (node ${name(0)})`)),
          opt("cur", L("`cur` (null)", "`cur` (null)")),
          opt("prev", L(`\`prev\` (node ${name(prev)})`, `\`prev\` (node ${name(prev)})`)),
        ],
        answer: "prev",
        why: L(
          `\`prev\` là đầu phần đã reverse, và giờ phần đó là cả list. \`head\` vẫn chỉ node ${name(0)}, giờ là node cuối: \`${name(0)} → null\`.`,
          `\`prev\` heads the reversed part, which is now the whole list. \`head\` still points at node ${name(0)}, now the last node: \`${name(0)} → null\`.`
        ),
      },
    })
    t.frame({
      say: L(`Trả về \`prev\`: ${chain(prev)}.`, `Return \`prev\`: ${chain(prev)}.`),
      lines: [10],
      views: draw({}, {}, Object.fromEntries(values.map((_, i) => [i, "ok" as Tone]))),
    })
  },
}
