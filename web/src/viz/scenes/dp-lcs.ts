import type { Predict, Scene, Tone, View } from "../types"
import { L, opt } from "./helpers"

const CODE_VI = `String lcs(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];          // hàng 0, cột 0 giữ 0
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++) {
            if (a.charAt(i - 1) == b.charAt(j - 1))
                dp[i][j] = dp[i - 1][j - 1] + 1;    // khớp hai ký tự cuối
            else
                dp[i][j] = Math.max(dp[i - 1][j],   // bỏ a[i-1]
                                    dp[i][j - 1]);  // bỏ b[j-1]
        }
    StringBuilder sb = new StringBuilder();      // truy vết từ ô (m, n)
    int i = m, j = n;
    while (i > 0 && j > 0) {
        if (a.charAt(i - 1) == b.charAt(j - 1)) {
            sb.append(a.charAt(i - 1));          // cặp này thuộc LCS
            i--; j--;
        } else if (dp[i - 1][j] >= dp[i][j - 1]) {
            i--;                                 // giá trị đến từ ô trên
        } else {
            j--;                                 // giá trị đến từ ô trái
        }
    }
    return sb.reverse().toString();
}`

const CODE_EN = `String lcs(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];          // row 0 and column 0 stay 0
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++) {
            if (a.charAt(i - 1) == b.charAt(j - 1))
                dp[i][j] = dp[i - 1][j - 1] + 1;    // the last characters match
            else
                dp[i][j] = Math.max(dp[i - 1][j],   // drop a[i-1]
                                    dp[i][j - 1]);  // drop b[j-1]
        }
    StringBuilder sb = new StringBuilder();      // trace back from cell (m, n)
    int i = m, j = n;
    while (i > 0 && j > 0) {
        if (a.charAt(i - 1) == b.charAt(j - 1)) {
            sb.append(a.charAt(i - 1));          // this pair is in the LCS
            i--; j--;
        } else if (dp[i - 1][j] >= dp[i][j - 1]) {
            i--;                                 // the value came from above
        } else {
            j--;                                 // the value came from the left
        }
    }
    return sb.reverse().toString();
}`

/** Longest Common Subsequence: fill the table of prefix pairs, then read one LCS back */
export const dpLcs: Scene<[string, string]> = {
  id: "dp-lcs",
  title: L("DP: bảng LCS và truy vết một LCS", "DP: the LCS table and tracing one LCS back"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "abcde ace",
    hint: L(
      "hai string cách nhau bằng dấu cách: `abcde ace`. Chỉ chữ và số, mỗi string tối đa 8 ký tự",
      "two strings separated by a space: `abcde ace`. Letters and digits only, at most 8 characters each"
    ),
    parse: (text) => {
      const parts = text.split(/[\s,]+/).filter(Boolean)
      return parts.length === 2 && parts.every((s) => /^[A-Za-z0-9]+$/.test(s))
        ? [parts[0]!, parts[1]!]
        : null
    },
    validate: ([a, b]) =>
      a.length > 8 || b.length > 8
        ? L(
            "Mỗi string tối đa 8 ký tự, để bảng còn dễ theo dõi.",
            "At most 8 characters per string, so the table stays easy to follow."
          )
        : null,
    format: ([a, b]) => `${a} ${b}`,
  },
  trace([a, b], t) {
    const m = a.length
    const n = b.length
    const dp: (number | null)[][] = Array.from({ length: m + 1 }, (_, i) =>
      Array.from({ length: n + 1 }, (_, j) => (i === 0 || j === 0 ? 0 : null))
    )
    const val = (i: number, j: number) => dp[i]![j]!
    let askedMatch = false
    let askedMiss = false
    let askedWay = false

    const draw = (
      opts: {
        current?: [number, number]
        reads?: [number, number][]
        tones?: Record<string, Tone>
        path?: [number, number][]
        sb?: string
      } = {}
    ): View[] => [
      {
        kind: "table",
        id: "dp",
        label: L(
          "dp[i][j]: độ dài LCS của a[0..i) và b[0..j)",
          "dp[i][j]: the LCS length of a[0..i) and b[0..j)"
        ),
        cells: dp,
        rowHeaders: ["∅", ...a],
        rowIndex: true,
        rowAxis: "i",
        colHeaders: ["∅", ...b],
        colIndex: true,
        colAxis: "j",
        current: opts.current,
        reads: opts.reads,
        tones: opts.tones,
        path: opts.path,
      },
      ...(opts.sb !== undefined
        ? [{ kind: "vars" as const, id: "sb", vars: [{ name: "sb", value: `"${opts.sb}"` }] }]
        : []),
    ]

    t.frame({
      say: L(
        `\`a = "${a}"\`, \`b = "${b}"\`. Hàng 0 và cột 0 là một prefix rỗng: LCS dài 0.`,
        `\`a = "${a}"\`, \`b = "${b}"\`. Row 0 and column 0 hold an empty prefix: LCS length 0.`
      ),
      lines: [2, 3],
      views: draw(),
    })

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const x = a[i - 1]!
        const y = b[j - 1]!
        const match = x === y
        let predict: Predict | undefined
        if (!askedMatch && match && i >= 2 && j >= 2) {
          askedMatch = true
          predict = {
            ask: L(
              `\`a[${i - 1}] = b[${j - 1}] = ${x}\`: hai ký tự cuối khớp. \`dp[${i}][${j}]\` tính thế nào?`,
              `\`a[${i - 1}] = b[${j - 1}] = ${x}\`: the last characters match. How is \`dp[${i}][${j}]\` computed?`
            ),
            options: [
              opt("diag", `dp[${i - 1}][${j - 1}] + 1`),
              opt("max", `max(dp[${i - 1}][${j}], dp[${i}][${j - 1}]) + 1`),
            ],
            answer: "diag",
            why: L(
              `Cặp ${x}–${x} dùng hết cả \`a[${i - 1}]\` lẫn \`b[${j - 1}]\`, nên phần còn lại phải lấy từ hai prefix bỏ cả hai ký tự đó: ô chéo \`dp[${i - 1}][${j - 1}]\`. Ô trên hay ô trái vẫn còn một trong hai ký tự, \`+ 1\` vào đó có thể đếm một ký tự hai lần (\`a = "aa"\`, \`b = "a"\` sẽ ra 2).`,
              `The pair ${x}–${x} uses up both \`a[${i - 1}]\` and \`b[${j - 1}]\`, so the rest must come from the prefixes without either: the diagonal \`dp[${i - 1}][${j - 1}]\`. The cell above or to the left still holds one of them, and \`+ 1\` there can count a character twice (\`a = "aa"\`, \`b = "a"\` would give 2).`
            ),
          }
        } else if (!askedMiss && !match && i >= 2 && j >= 2) {
          askedMiss = true
          predict = {
            ask: L(
              `\`a[${i - 1}] = ${x}\`, \`b[${j - 1}] = ${y}\`: khác nhau. \`dp[${i}][${j}]\` tính thế nào?`,
              `\`a[${i - 1}] = ${x}\`, \`b[${j - 1}] = ${y}\`: they differ. How is \`dp[${i}][${j}]\` computed?`
            ),
            options: [
              opt("diag", `dp[${i - 1}][${j - 1}]`),
              opt("max", `max(dp[${i - 1}][${j}], dp[${i}][${j - 1}])`),
            ],
            answer: "max",
            why: L(
              `Hai ký tự cuối khác nhau thì LCS bỏ được ít nhất một trong hai: bỏ \`${x}\` (ô trên) hoặc bỏ \`${y}\` (ô trái), lấy cái lớn hơn. Ô chéo bỏ cả hai, không bao giờ lớn hơn hai ô kia, nên không cần xét.`,
              `When the last characters differ, an LCS can drop at least one of them: drop \`${x}\` (the cell above) or drop \`${y}\` (the cell to the left), take the larger. The diagonal drops both and is never larger, so it is not needed.`
            ),
          }
        }
        if (predict) {
          t.frame({
            say: L(
              `Ô \`dp[${i}][${j}]\`: so \`a[${i - 1}] = ${x}\` với \`b[${j - 1}] = ${y}\`.`,
              `Cell \`dp[${i}][${j}]\`: compare \`a[${i - 1}] = ${x}\` with \`b[${j - 1}] = ${y}\`.`
            ),
            lines: [4, 5, 6],
            views: draw({ current: [i, j] }),
            predict,
          })
        }
        dp[i]![j] = match ? val(i - 1, j - 1) + 1 : Math.max(val(i - 1, j), val(i, j - 1))
        t.frame({
          say: match
            ? L(
                `\`${x} == ${y}\`: \`dp[${i}][${j}] = dp[${i - 1}][${j - 1}] + 1 = ${val(i, j)}\`.`,
                `\`${x} == ${y}\`: \`dp[${i}][${j}] = dp[${i - 1}][${j - 1}] + 1 = ${val(i, j)}\`.`
              )
            : L(
                `\`${x} ≠ ${y}\`: \`dp[${i}][${j}] = max(${val(i - 1, j)}, ${val(i, j - 1)}) = ${val(i, j)}\`.`,
                `\`${x} ≠ ${y}\`: \`dp[${i}][${j}] = max(${val(i - 1, j)}, ${val(i, j - 1)}) = ${val(i, j)}\`.`
              ),
          lines: match ? [6, 7] : [8, 9, 10],
          views: draw({
            current: [i, j],
            reads: match
              ? [[i - 1, j - 1]]
              : [
                  [i - 1, j],
                  [i, j - 1],
                ],
            tones: match ? { [`${i},${j}`]: "ok" } : {},
          }),
        })
      }
    }

    // Trace back one LCS, the way the code does
    let i = m
    let j = n
    let sb = ""
    const path: [number, number][] = [[i, j]]
    const tones: Record<string, Tone> = {}
    t.frame({
      say: L(
        `Bảng đầy: \`dp[${m}][${n}] = ${val(m, n)}\`. Truy vết từ ô (${m}, ${n}) để lấy chính các ký tự.`,
        `The table is full: \`dp[${m}][${n}] = ${val(m, n)}\`. Trace back from cell (${m}, ${n}) to get the characters.`
      ),
      lines: [12, 13],
      views: draw({ current: [i, j], path: [...path], sb }),
    })
    while (i > 0 && j > 0) {
      const x = a[i - 1]!
      const y = b[j - 1]!
      if (x === y) {
        tones[`${i},${j}`] = "ok"
        sb += x
        i--
        j--
        path.push([i, j])
        t.frame({
          say: L(
            `\`a[${i}] = b[${j}] = ${x}\`: cặp này thuộc LCS, thêm \`${x}\`, đi chéo lên (${i}, ${j}).`,
            `\`a[${i}] = b[${j}] = ${x}\`: this pair is in the LCS, append \`${x}\`, go diagonally to (${i}, ${j}).`
          ),
          lines: [15, 16, 17],
          views: draw({ current: [i, j], tones: { ...tones }, path: [...path], sb }),
        })
        continue
      }
      const up = val(i - 1, j)
      const left = val(i, j - 1)
      let predict: Predict | undefined
      if (!askedWay) {
        askedWay = true
        predict = {
          ask: L(
            `Ở (${i}, ${j}): \`${x} ≠ ${y}\`, ô trên = ${up}, ô trái = ${left}. Code đi hướng nào?`,
            `At (${i}, ${j}): \`${x} ≠ ${y}\`, above = ${up}, left = ${left}. Which way does the code go?`
          ),
          options: [
            opt("up", L("Lên (i--)", "Up (i--)")),
            opt("left", L("Sang trái (j--)", "Left (j--)")),
            opt("diag", L("Chéo, thêm một ký tự", "Diagonally, appending a character")),
          ],
          answer: up >= left ? "up" : "left",
          why: L(
            `Ký tự khác nhau nên không thêm gì và không đi chéo. Giá trị ${val(i, j)} đến từ ô lớn hơn trong hai ô trên / trái` +
              (up === left ? " (bằng nhau thì code chọn đi lên)" : "") +
              `: ${up >= left ? "đi lên" : "sang trái"}.`,
            `The characters differ, so nothing is appended and there is no diagonal step. The value ${val(i, j)} came from the larger of above / left` +
              (up === left ? " (on a tie the code goes up)" : "") +
              `: ${up >= left ? "go up" : "go left"}.`
          ),
        }
      }
      t.frame({
        say: L(
          `Ở (${i}, ${j}): \`a[${i - 1}] = ${x} ≠ b[${j - 1}] = ${y}\`.`,
          `At (${i}, ${j}): \`a[${i - 1}] = ${x} ≠ b[${j - 1}] = ${y}\`.`
        ),
        lines: [14, 15],
        views: draw({
          current: [i, j],
          reads: [
            [i - 1, j],
            [i, j - 1],
          ],
          tones: { ...tones },
          path: [...path],
          sb,
        }),
        predict,
      })
      if (up >= left) i--
      else j--
      path.push([i, j])
      t.frame({
        say:
          up >= left
            ? L(
                `\`dp[${i}][${j}] = ${up} ≥ ${left}\`: giá trị đến từ ô trên, \`i--\`.`,
                `\`dp[${i}][${j}] = ${up} ≥ ${left}\`: the value came from above, \`i--\`.`
              )
            : L(
                `\`${up} < dp[${i}][${j}] = ${left}\`: giá trị đến từ ô trái, \`j--\`.`,
                `\`${up} < dp[${i}][${j}] = ${left}\`: the value came from the left, \`j--\`.`
              ),
        lines: up >= left ? [18, 19] : [20, 21],
        views: draw({ current: [i, j], tones: { ...tones }, path: [...path], sb }),
      })
    }

    const lcs = [...sb].reverse().join("")
    t.frame({
      say: L(
        `Chạm hàng 0 hoặc cột 0: dừng. Đảo ngược \`"${sb}"\` được LCS \`"${lcs}"\`, dài ${lcs.length} = \`dp[${m}][${n}]\`.`,
        `Row 0 or column 0 reached: stop. Reversing \`"${sb}"\` gives the LCS \`"${lcs}"\`, length ${lcs.length} = \`dp[${m}][${n}]\`.`
      ),
      lines: [24],
      views: draw({ tones, path, sb: lcs }),
    })
  },
}
