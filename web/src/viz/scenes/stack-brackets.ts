import type { ItemData, Predict, Scene, Tone, View } from "../types"
import { L, opt } from "./helpers"

const CODE_VI = `boolean isValid(String s) {
    Deque<Character> stack = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (c == '(' || c == '[' || c == '{') {
            stack.push(c);              // ngoặc mở: chờ được đóng
        } else {
            if (stack.isEmpty()) return false; // không có gì để khớp
            char open = stack.pop();    // ngoặc mở gần nhất
            if (c == ')' && open != '(') return false; // khác loại
            if (c == ']' && open != '[') return false;
            if (c == '}' && open != '{') return false;
        }
    }
    return stack.isEmpty();             // còn ngoặc mở thì sai
}`

const CODE_EN = `boolean isValid(String s) {
    Deque<Character> stack = new ArrayDeque<>();
    for (char c : s.toCharArray()) {
        if (c == '(' || c == '[' || c == '{') {
            stack.push(c);              // an opener waits to be closed
        } else {
            if (stack.isEmpty()) return false; // nothing to match
            char open = stack.pop();    // the most recent opener
            if (c == ')' && open != '(') return false; // wrong kind
            if (c == ']' && open != '[') return false;
            if (c == '}' && open != '{') return false;
        }
    }
    return stack.isEmpty();             // an opener left: invalid
}`

const PAIR: Record<string, string> = { ")": "(", "]": "[", "}": "{" }
const OPENERS = new Set(Object.values(PAIR))

/** Valid Parentheses: push openers, a closer must match the opener on top */
export const stackBrackets: Scene<string> = {
  id: "stack-brackets",
  title: L("Stack: kiểm tra ngoặc hợp lệ", "Stack: valid parentheses"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "([]{()})",
    hint: L(
      "một string chỉ gồm `( ) [ ] { }`, như `([]{()})`",
      "a string of `( ) [ ] { }` only, like `([]{()})`"
    ),
    parse: (text) => {
      const s = text.replace(/\s+/g, "").replace(/^"(.*)"$/, "$1")
      return s && /^[()[\]{}]+$/.test(s) ? s : null
    },
    validate: (s) =>
      s.length > 16
        ? L(
            "Tối đa 16 ký tự, để animation còn dễ theo dõi.",
            "At most 16 characters, so the animation stays easy to follow."
          )
        : null,
    format: (s) => s,
  },
  trace(s, t) {
    const chars = [...s]
    // Each stack item remembers where its opener is in s
    const stack: (ItemData & { at: number })[] = []
    const tones: Record<number, Tone> = {}
    let askedTop = false

    const draw = (
      i: number,
      extra: Record<number, Tone> = {},
      vars: { c?: string; open?: string } = {}
    ): View[] => [
      {
        kind: "array",
        id: "s",
        label: "s",
        values: chars,
        pointers: [{ name: "c", index: i }],
        tones: { ...tones, ...extra },
      },
      {
        kind: "stack",
        id: "stack",
        label: L("stack (bottom → top)", "stack (bottom → top)"),
        items: stack,
      },
      {
        kind: "vars",
        id: "vars",
        vars: [
          { name: "c", value: vars.c ? `'${vars.c}'` : "-" },
          { name: "open", value: vars.open ? `'${vars.open}'` : "-" },
        ],
      },
    ]

    t.frame({
      say: L(
        "Stack rỗng. Đi qua string từ trái sang phải.",
        "The stack is empty. Walk the string from left to right."
      ),
      lines: [2],
      views: draw(-1),
    })

    for (const [i, c] of chars.entries()) {
      if (OPENERS.has(c)) {
        stack.push({ id: `p${i}`, value: c, at: i, tone: "ok" })
        t.frame({
          say: L(
            `\`'${c}'\` là ngoặc mở: push. Nó chờ được đóng.`,
            `\`'${c}'\` is an opener: push it. It waits to be closed.`
          ),
          lines: [3, 4, 5],
          views: draw(i, { [i]: "link" }, { c }),
        })
        stack[stack.length - 1]!.tone = undefined
        continue
      }
      if (stack.length === 0) {
        tones[i] = "danger"
        t.frame({
          say: L(
            `\`'${c}'\` là ngoặc đóng mà stack rỗng: không có gì để khớp → \`false\`.`,
            `\`'${c}'\` is a closer and the stack is empty: nothing to match → \`false\`.`
          ),
          lines: [6, 7],
          views: draw(i, {}, { c }),
        })
        return
      }
      if (!askedTop && stack.length >= 2) {
        askedTop = true
        const top = stack[stack.length - 1]!.value
        const bottom = stack[0]!.value
        const predict: Predict = {
          ask: L(
            `Gặp \`'${c}'\`. So nó với ngoặc nào trong stack?`,
            `Here comes \`'${c}'\`. Which opener in the stack is it checked against?`
          ),
          options: [
            opt(
              "bottom",
              L(`Ngoặc ở bottom: \`'${bottom}'\``, `The one at the bottom: \`'${bottom}'\``)
            ),
            opt("top", L(`Ngoặc ở top: \`'${top}'\``, `The one on top: \`'${top}'\``)),
          ],
          answer: "top",
          why: L(
            "Ngoặc đóng chỉ khớp được với ngoặc mở **gần nhất** còn dang dở, chính là top. Khớp với ngoặc nằm sâu hơn sẽ cắt ngang các ngoặc ở giữa, như `([)]`.",
            "A closer can only match the **most recent** opener still open, which is the top. Matching a deeper one would cut through the brackets in between, like `([)]`."
          ),
        }
        t.frame({
          say: L(`\`'${c}'\` là ngoặc đóng.`, `\`'${c}'\` is a closer.`),
          lines: [3, 4, 6],
          views: draw(i, { [i]: "link" }, { c }),
          predict,
        })
      }
      const opened = stack.pop()!
      const open = String(opened.value)
      if (PAIR[c] === open) {
        tones[i] = "ok"
        tones[opened.at] = "ok"
        t.frame({
          say: L(
            `Pop \`'${open}'\`: khớp với \`'${c}'\`, cặp này xong.`,
            `Pop \`'${open}'\`: it matches \`'${c}'\`, this pair is done.`
          ),
          lines: [8, 9, 10, 11],
          views: draw(i, {}, { c, open }),
        })
      } else {
        tones[i] = "danger"
        tones[opened.at] = "danger"
        t.frame({
          say: L(
            `Pop \`'${open}'\`: khác loại với \`'${c}'\` → \`false\`.`,
            `Pop \`'${open}'\`: not the same kind as \`'${c}'\` → \`false\`.`
          ),
          lines: [8, 9, 10, 11],
          views: draw(i, {}, { c, open }),
        })
        return
      }
    }

    const left = stack.map((item) => `'${item.value}'`).join(" ")
    t.frame({
      say: L("Hết string.", "End of the string."),
      lines: [14],
      views: draw(chars.length),
      predict: {
        ask: L(
          `Hết string, stack còn ${stack.length} ngoặc. \`isValid\` trả về gì?`,
          `End of the string, the stack holds ${stack.length} bracket(s). What does \`isValid\` return?`
        ),
        options: [opt("true", "`true`"), opt("false", "`false`")],
        answer: String(stack.length === 0),
        why:
          stack.length === 0
            ? L(
                "Stack rỗng: mọi ngoặc mở đã được đóng đúng thứ tự.",
                "The stack is empty: every opener was closed in the right order."
              )
            : L(
                `Còn ngoặc mở chưa được đóng (${left}). String như \`((\` sai dù không gặp ngoặc đóng nào sai.`,
                `Openers are left unclosed (${left}). A string like \`((\` is invalid even though no closer was wrong.`
              ),
      },
    })
    for (const item of stack) tones[item.at] = "danger"
    t.frame({
      say:
        stack.length === 0
          ? L(
              "Stack rỗng → `true`: string hợp lệ.",
              "The stack is empty → `true`: the string is valid."
            )
          : L(
              `Còn ${stack.length} ngoặc mở → \`false\`.`,
              `${stack.length} opener(s) left → \`false\`.`
            ),
      lines: [14],
      views: draw(chars.length),
    })
  },
}
