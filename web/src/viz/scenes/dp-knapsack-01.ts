import type { Predict, Scene, Tone, View } from "../types"
import { L, list, opt } from "./helpers"

const CODE_VI = `int knapsack(int[] w, int[] v, int W, List<Integer> take) {
    int n = w.length;
    int[][] dp = new int[n + 1][W + 1];   // hàng 0: chưa có món nào, toàn 0
    for (int i = 1; i <= n; i++)
        for (int c = 0; c <= W; c++) {
            dp[i][c] = dp[i - 1][c];                  // bỏ món i
            if (w[i - 1] <= c)                        // món i vừa túi
                dp[i][c] = Math.max(dp[i][c],
                        dp[i - 1][c - w[i - 1]] + v[i - 1]); // lấy món i
        }
    for (int i = n, c = W; i >= 1; i--)               // truy vết từ ô cuối
        if (dp[i][c] != dp[i - 1][c]) {               // khác ô trên: đã lấy món i
            take.add(i - 1);
            c -= w[i - 1];
        }
    return dp[n][W];
}`

const CODE_EN = `int knapsack(int[] w, int[] v, int W, List<Integer> take) {
    int n = w.length;
    int[][] dp = new int[n + 1][W + 1];   // row 0: no item yet, all 0
    for (int i = 1; i <= n; i++)
        for (int c = 0; c <= W; c++) {
            dp[i][c] = dp[i - 1][c];                  // skip item i
            if (w[i - 1] <= c)                        // item i fits
                dp[i][c] = Math.max(dp[i][c],
                        dp[i - 1][c - w[i - 1]] + v[i - 1]); // take item i
        }
    for (int i = n, c = W; i >= 1; i--)               // trace back from the last cell
        if (dp[i][c] != dp[i - 1][c]) {               // differs from above: item i taken
            take.add(i - 1);
            c -= w[i - 1];
        }
    return dp[n][W];
}`

interface Item {
  w: number
  v: number
}

/** 0/1 knapsack: row i decides item i once, reading only row i - 1 */
export const dpKnapsack01: Scene<Item[], { capacity: number }> = {
  id: "dp-knapsack-01",
  title: L(
    "DP: 0/1 knapsack và truy vết món được lấy",
    "DP: 0/1 knapsack and tracing back the items"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { capacity: { label: "W", default: 4, min: 1, max: 12 } },
  input: {
    default: "1:15 3:20 4:30",
    hint: L(
      "các món `weight:value`, cách nhau bằng dấu cách: `1:15 3:20 4:30`",
      "items `weight:value` separated by spaces: `1:15 3:20 4:30`"
    ),
    parse: (text) => {
      const parts = text.split(/[\s,;]+/).filter(Boolean)
      if (parts.length === 0) return null
      const items: Item[] = []
      for (const part of parts) {
        const match = /^(\d{1,3}):(\d{1,4})$/.exec(part)
        if (!match) return null
        items.push({ w: Number(match[1]), v: Number(match[2]) })
      }
      return items
    },
    validate: (items) => {
      if (items.length > 5) {
        return L(
          "Tối đa 5 món, để bảng còn dễ theo dõi.",
          "At most 5 items, so the table stays easy to follow."
        )
      }
      if (items.some((it) => it.w < 1 || it.w > 12 || it.v > 999)) {
        return L(
          "Weight từ 1 đến 12, value từ 0 đến 999.",
          "Weights from 1 to 12, values from 0 to 999."
        )
      }
      return null
    },
    format: (items) => items.map((it) => `${it.w}:${it.v}`).join(" "),
  },
  trace(items, t, { capacity: W }) {
    const n = items.length
    const dp: (number | null)[][] = Array.from({ length: n + 1 }, (_, i) =>
      Array.from({ length: W + 1 }, () => (i === 0 ? 0 : null))
    )
    const val = (i: number, c: number) => dp[i]![c]!
    let askedFit = false
    let askedRow = false
    let askedSkip = false

    const draw = (
      opts: {
        current?: [number, number]
        reads?: [number, number][]
        tones?: Record<string, Tone>
        path?: [number, number][]
        vars?: { name: string; value: number }[]
      } = {}
    ): View[] => [
      {
        kind: "table",
        id: "dp",
        label: L(
          "dp[i][c]: value lớn nhất với i món đầu, túi chứa c",
          "dp[i][c]: the best value from the first i items, capacity c"
        ),
        cells: dp,
        rowHeaders: ["∅", ...items.map((it) => `w${it.w} v${it.v}`)],
        rowIndex: true,
        rowAxis: "i",
        colHeaders: Array.from({ length: W + 1 }, (_, c) => c),
        colAxis: "c",
        current: opts.current,
        reads: opts.reads,
        tones: opts.tones,
        path: opts.path,
      },
      ...(opts.vars ? [{ kind: "vars" as const, id: "vars", vars: opts.vars }] : []),
    ]

    t.frame({
      say: L(
        `Bảng ${n + 1} × ${W + 1}. Hàng 0 là chưa có món nào: mọi ô bằng 0.`,
        `A ${n + 1} × ${W + 1} table. Row 0 has no item yet: every cell is 0.`
      ),
      lines: [2, 3],
      views: draw(),
    })

    for (let i = 1; i <= n; i++) {
      const { w, v } = items[i - 1]!
      for (let c = 0; c <= W; c++) {
        const skip = val(i - 1, c)
        const fits = w <= c
        const take = fits ? val(i - 1, c - w) + v : -1
        let predict: Predict | undefined
        if (!askedFit && !fits && skip > 0) {
          askedFit = true
          predict = {
            ask: L(
              `Món ${i} nặng ${w} > \`c = ${c}\`: không vừa túi. \`dp[${i}][${c}]\` là bao nhiêu?`,
              `Item ${i} weighs ${w} > \`c = ${c}\`: it does not fit. What is \`dp[${i}][${c}]\`?`
            ),
            options: [opt(0), opt(skip)],
            answer: String(skip),
            why: L(
              `Không lấy được món ${i} thì vẫn còn cách tốt nhất với ${i - 1} món đầu: chép ô ngay trên, \`dp[${i - 1}][${c}] = ${skip}\`. Ô không bao giờ tụt về 0 chỉ vì một món không vừa.`,
              `Item ${i} cannot be taken, but the best choice from the first ${i - 1} items still stands: copy the cell above, \`dp[${i - 1}][${c}] = ${skip}\`. A cell never drops to 0 just because one item does not fit.`
            ),
          }
        } else if (!askedRow && fits && i >= 2) {
          askedRow = true
          predict = {
            ask: L(
              `Lấy món ${i} (w = ${w}) vào túi \`c = ${c}\`: cộng ${v} vào ô nào?`,
              `Taking item ${i} (w = ${w}) into capacity \`c = ${c}\`: ${v} is added to which cell?`
            ),
            options: [
              opt("same", `dp[${i}][${c - w}]`),
              opt("above", `dp[${i - 1}][${c - w}]`),
              opt("up", `dp[${i - 1}][${c}]`),
            ],
            answer: "above",
            why: L(
              `0/1: mỗi món lấy tối đa một lần, nên phần còn lại \`c - w = ${c - w}\` chỉ được chọn trong ${i - 1} món đầu: hàng ${i - 1}. Đọc cùng hàng \`dp[${i}][${c - w}]\` là cho lấy món ${i} thêm lần nữa (unbounded knapsack).`,
              `0/1: each item is taken at most once, so the remaining \`c - w = ${c - w}\` may only use the first ${i - 1} items: row ${i - 1}. Reading the same row \`dp[${i}][${c - w}]\` would let item ${i} be taken again (unbounded knapsack).`
            ),
          }
        }
        if (predict) {
          t.frame({
            say: L(
              `Ô \`dp[${i}][${c}]\`: món ${i} có w = ${w}, v = ${v}; túi chứa \`c = ${c}\`.`,
              `Cell \`dp[${i}][${c}]\`: item ${i} has w = ${w}, v = ${v}; capacity \`c = ${c}\`.`
            ),
            lines: [4, 5],
            views: draw({ current: [i, c] }),
            predict,
          })
        }
        dp[i]![c] = Math.max(skip, take)
        t.frame({
          say: fits
            ? L(
                `\`dp[${i}][${c}] = max(bỏ: dp[${i - 1}][${c}] = ${skip}, lấy: dp[${i - 1}][${c - w}] + ${v} = ${take}) = ${val(i, c)}\`.`,
                `\`dp[${i}][${c}] = max(skip: dp[${i - 1}][${c}] = ${skip}, take: dp[${i - 1}][${c - w}] + ${v} = ${take}) = ${val(i, c)}\`.`
              )
            : L(
                `Món ${i} (w = ${w}) không vừa \`c = ${c}\`: \`dp[${i}][${c}] = dp[${i - 1}][${c}] = ${skip}\`.`,
                `Item ${i} (w = ${w}) does not fit \`c = ${c}\`: \`dp[${i}][${c}] = dp[${i - 1}][${c}] = ${skip}\`.`
              ),
          lines: fits ? [6, 7, 8, 9] : [6, 7],
          views: draw({
            current: [i, c],
            reads: fits
              ? [
                  [i - 1, c],
                  [i - 1, c - w],
                ]
              : [[i - 1, c]],
            tones: { [`${i},${c}`]: fits && take > skip ? "ok" : "neutral" },
          }),
        })
      }
    }

    const path: [number, number][] = []
    const tones: Record<string, Tone> = {}
    const taken: number[] = []
    let c = W
    for (let i = n; i >= 1; i--) {
      const { w } = items[i - 1]!
      const took = val(i, c) !== val(i - 1, c)
      let predict: Predict | undefined
      if (!askedSkip && !took) {
        askedSkip = true
        predict = {
          ask: L(
            `Truy vết: \`dp[${i}][${c}] = ${val(i, c)}\` và ô trên \`dp[${i - 1}][${c}] = ${val(i - 1, c)}\`. Món ${i} có được lấy không?`,
            `Tracing back: \`dp[${i}][${c}] = ${val(i, c)}\` and the cell above \`dp[${i - 1}][${c}] = ${val(i - 1, c)}\`. Was item ${i} taken?`
          ),
          options: [opt("yes", L("Có", "Yes")), opt("no", L("Không", "No"))],
          answer: "no",
          why: L(
            `Ô bằng ô ngay trên: bỏ món ${i} vẫn đạt ${val(i, c)}, nên đáp án không cần nó. Đi lên hàng ${i - 1}, giữ \`c = ${c}\`.`,
            `The cell equals the one above: skipping item ${i} already reaches ${val(i, c)}, so the answer does not need it. Go up to row ${i - 1}, keep \`c = ${c}\`.`
          ),
        }
      }
      path.push([i, c])
      if (took) {
        taken.unshift(i)
        tones[`${i},${c}`] = "ok"
      }
      t.frame({
        say: took
          ? L(
              `\`dp[${i}][${c}] = ${val(i, c)} ≠ dp[${i - 1}][${c}] = ${val(i - 1, c)}\`: đã lấy món ${i}. \`c -= ${w}\` thành ${c - w}.`,
              `\`dp[${i}][${c}] = ${val(i, c)} ≠ dp[${i - 1}][${c}] = ${val(i - 1, c)}\`: item ${i} was taken. \`c -= ${w}\` gives ${c - w}.`
            )
          : L(
              `\`dp[${i}][${c}] = dp[${i - 1}][${c}] = ${val(i, c)}\`: không lấy món ${i}, đi lên.`,
              `\`dp[${i}][${c}] = dp[${i - 1}][${c}] = ${val(i, c)}\`: item ${i} was not taken, go up.`
            ),
        lines: took ? [11, 12, 13, 14] : [11, 12],
        views: draw({ current: [i, c], reads: [[i - 1, c]], tones: { ...tones }, path: [...path] }),
        predict,
      })
      if (took) c -= w
    }
    path.push([0, c])

    const total = (key: "w" | "v") => taken.reduce((sum, i) => sum + items[i - 1]![key], 0)
    t.frame({
      say: taken.length
        ? L(
            `Trả về \`dp[${n}][${W}] = ${val(n, W)}\`: lấy món ${list(taken)}, tổng weight ${total("w")} ≤ ${W}, tổng value ${total("v")}.`,
            `Return \`dp[${n}][${W}] = ${val(n, W)}\`: items ${list(taken)}, total weight ${total("w")} ≤ ${W}, total value ${total("v")}.`
          )
        : L(
            `Trả về \`dp[${n}][${W}] = 0\`: không món nào vừa túi.`,
            `Return \`dp[${n}][${W}] = 0\`: no item fits.`
          ),
      lines: [16],
      views: draw({ tones, path }),
    })
  },
}
