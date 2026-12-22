import type { ItemData, Predict, Scene, Tone, View } from "../types"
import { INTS_HINT, L, checkInts, formatInts, list, opt, parseInts } from "./helpers"

const CODE_VI = `int[] dailyTemperatures(int[] t) {
    int n = t.length;
    int[] ans = new int[n];        // mặc định 0: không có ngày ấm hơn
    Deque<Integer> stack = new ArrayDeque<>(); // index, °C giảm dần
    for (int i = 0; i < n; i++) {
        // ngày ở top lạnh hơn ngày i: ngày i là đáp án của nó
        while (!stack.isEmpty() && t[stack.peek()] < t[i]) {
            int j = stack.pop();
            ans[j] = i - j;        // số ngày phải chờ
        }
        stack.push(i);             // ngày i bắt đầu chờ
    }
    return ans;                    // ai còn trong stack giữ 0
}`

const CODE_EN = `int[] dailyTemperatures(int[] t) {
    int n = t.length;
    int[] ans = new int[n];        // 0 by default: no warmer day
    Deque<Integer> stack = new ArrayDeque<>(); // indexes, °C decreasing
    for (int i = 0; i < n; i++) {
        // the day on top is colder than day i: day i is its answer
        while (!stack.isEmpty() && t[stack.peek()] < t[i]) {
            int j = stack.pop();
            ans[j] = i - j;        // days it had to wait
        }
        stack.push(i);             // day i starts waiting
    }
    return ans;                    // days left in the stack keep 0
}`

/** Daily Temperatures: a stack of days still waiting, temperatures decreasing from bottom to top */
export const monotonicStack: Scene<number[]> = {
  id: "monotonic-stack",
  title: L(
    "Monotonic Stack: còn bao nhiêu ngày mới ấm hơn",
    "Monotonic Stack: days until a warmer day"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "73, 74, 75, 71, 69, 72, 76, 73",
    hint: INTS_HINT,
    parse: parseInts,
    validate: (temps) => checkInts(temps, { maxLength: 10, min: -50, max: 150 }),
    format: formatInts,
  },
  trace(temps, t) {
    const n = temps.length
    const ans = temps.map(() => 0)
    const stack: number[] = []
    let askedPush = false
    let askedPops = false

    const item = (j: number, tone?: Tone): ItemData => ({
      id: `d${j}`,
      value: `${j}:${temps[j]}°`,
      tone,
    })
    const draw = (
      i: number,
      vars: { j?: number } = {},
      tones: Record<number, Tone> = {},
      ansTones: Record<number, Tone> = {},
      top?: Tone
    ): View[] => [
      {
        kind: "array",
        id: "t",
        label: "t (°C)",
        values: temps,
        pointers: [{ name: "i", index: i }],
        tones,
      },
      {
        kind: "stack",
        id: "stack",
        label: L("stack (ngày:°C, bottom → top)", "stack (day:°C, bottom → top)"),
        items: stack.map((j, k) => item(j, k === stack.length - 1 ? top : undefined)),
      },
      { kind: "array", id: "ans", label: "ans", values: ans, tones: ansTones },
      {
        kind: "vars",
        id: "vars",
        vars: [
          { name: "i", value: i < 0 || i >= n ? "-" : i },
          { name: "j", value: vars.j ?? "-" },
        ],
      },
    ]

    t.frame({
      say: L(
        "`ans` toàn 0, stack rỗng. Stack sẽ giữ các ngày chưa tìm được ngày ấm hơn.",
        "`ans` is all 0, the stack is empty. It will hold the days that have not found a warmer day yet."
      ),
      lines: [2, 3, 4],
      views: draw(-1),
    })

    for (let i = 0; i < n; i++) {
      const today = temps[i]!
      // Days this one will pop, top first
      const pops: number[] = []
      for (let k = stack.length - 1; k >= 0 && temps[stack[k]!]! < today; k--) pops.push(stack[k]!)
      const top = stack.at(-1)
      let predict: Predict | undefined
      if (top !== undefined && pops.length === 0 && !askedPush) {
        askedPush = true
        predict = {
          ask: L(
            `Ngày ${i} (${today}°) tới, top là ngày ${top} (${temps[top]}°). Làm gì?`,
            `Day ${i} (${today}°) arrives, the top is day ${top} (${temps[top]}°). What happens?`
          ),
          options: [
            opt(
              "pop",
              L(
                `Pop ngày ${top}: ngày ${i} là đáp án của nó`,
                `Pop day ${top}: day ${i} is its answer`
              )
            ),
            opt("push", L(`Không pop, push ngày ${i} lên top`, `No pop, push day ${i} on top`)),
          ],
          answer: "push",
          why: L(
            `${today}° không ấm hơn ${temps[top]}°, nên ngày ${top} vẫn phải chờ. Ngày ${i} cũng bắt đầu chờ: push lên top. Nhiệt độ trong stack vẫn giảm dần.`,
            `${today}° is not warmer than ${temps[top]}°, so day ${top} keeps waiting. Day ${i} starts waiting too: push it on top. The stack still decreases.`
          ),
        }
      } else if (pops.length >= 2 && !askedPops) {
        askedPops = true
        const label = (p: number) => {
          const days = stack
            .slice(stack.length - p)
            .reverse()
            .map((j) => `${temps[j]}°`)
          return L(`${p} ngày (${list(days)})`, `${p} day(s) (${list(days)})`)
        }
        const stop = stack.length > pops.length ? stack[stack.length - pops.length - 1] : undefined
        predict = {
          ask: L(
            `Ngày ${i} (${today}°) tới. Pop bao nhiêu ngày?`,
            `Day ${i} (${today}°) arrives. How many days are popped?`
          ),
          options: Array.from({ length: Math.min(stack.length, 4) }, (_, p) =>
            opt(p + 1, label(p + 1))
          ),
          answer: String(pops.length),
          why:
            stop === undefined
              ? L(
                  `Pop mọi ngày lạnh hơn ${today}° từ top xuống, tới khi stack rỗng.`,
                  `Pop every day colder than ${today}° from the top down, until the stack is empty.`
                )
              : L(
                  `Pop mọi ngày lạnh hơn ${today}° từ top xuống. Gặp ${temps[stop]}° không lạnh hơn thì dừng: các ngày nằm dưới còn ấm hơn nữa (stack giảm dần).`,
                  `Pop every day colder than ${today}° from the top down. ${temps[stop]}° is not colder, so stop: the days below it are even warmer (the stack decreases).`
                ),
        }
      }
      t.frame({
        say:
          top === undefined
            ? L(
                `Ngày ${i}: ${today}°. Stack rỗng: không ngày nào đang chờ.`,
                `Day ${i}: ${today}°. The stack is empty: no day is waiting.`
              )
            : L(
                `Ngày ${i}: ${today}°. Top của stack là ngày ${top}: ${temps[top]}°.`,
                `Day ${i}: ${today}°. The top of the stack is day ${top}: ${temps[top]}°.`
              ),
        lines: [5, 7],
        views: draw(i, {}, { [i]: "link" }),
        predict,
      })
      for (const j of pops) {
        stack.pop()
        ans[j] = i - j
        t.frame({
          say: L(
            `${today}° ấm hơn ngày ${j} (${temps[j]}°): pop ${j}, \`ans[${j}] = ${i} - ${j} = ${i - j}\`.`,
            `${today}° is warmer than day ${j} (${temps[j]}°): pop ${j}, \`ans[${j}] = ${i} - ${j} = ${i - j}\`.`
          ),
          lines: [7, 8, 9],
          views: draw(i, { j }, { [i]: "link", [j]: "ok" }, { [j]: "ok" }),
        })
      }
      stack.push(i)
      t.frame({
        say:
          pops.length > 0
            ? L(
                stack.length > 1
                  ? `Top không còn lạnh hơn ${today}°: dừng pop. Push ngày ${i}.`
                  : `Stack rỗng: dừng pop. Push ngày ${i}.`,
                stack.length > 1
                  ? `The top is no longer colder than ${today}°: stop popping. Push day ${i}.`
                  : `The stack is empty: stop popping. Push day ${i}.`
              )
            : L(`Push ngày ${i}: nó bắt đầu chờ.`, `Push day ${i}: it starts waiting.`),
        lines: [11],
        views: draw(i, {}, { [i]: "link" }, {}, "ok"),
      })
    }

    const waiting = stack.map((j) => j)
    t.frame({
      say: L(
        `Hết array. ${waiting.length ? `Ngày ${list(waiting)} còn trong stack: không có ngày ấm hơn, giữ 0. ` : ""}\`ans = [${list(ans)}]\`.`,
        `End of the array. ${waiting.length ? `Day(s) ${list(waiting)} are still in the stack: no warmer day, they keep 0. ` : ""}\`ans = [${list(ans)}]\`.`
      ),
      lines: [13],
      views: draw(n, {}, {}, Object.fromEntries(waiting.map((j) => [j, "neutral" as Tone]))),
    })
  },
}
