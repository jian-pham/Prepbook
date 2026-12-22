import type { Predict, Scene, Tone, View } from "../types"
import { L, list, opt, parseInts, splitRows } from "./helpers"

const CODE_VI = `List<Integer> spiralOrder(int[][] m) {
    List<Integer> out = new ArrayList<>();
    int top = 0, bottom = m.length - 1;
    int left = 0, right = m[0].length - 1;
    while (top <= bottom && left <= right) {
        for (int c = left; c <= right; c++) out.add(m[top][c]);
        top++;                                  // hàng top xong
        for (int r = top; r <= bottom; r++) out.add(m[r][right]);
        right--;                                // cột right xong
        if (top <= bottom) {                    // còn hàng chưa đi
            for (int c = right; c >= left; c--) out.add(m[bottom][c]);
            bottom--;
        }
        if (left <= right) {                    // còn cột chưa đi
            for (int r = bottom; r >= top; r--) out.add(m[r][left]);
            left++;
        }
    }
    return out;
}`

const CODE_EN = `List<Integer> spiralOrder(int[][] m) {
    List<Integer> out = new ArrayList<>();
    int top = 0, bottom = m.length - 1;
    int left = 0, right = m[0].length - 1;
    while (top <= bottom && left <= right) {
        for (int c = left; c <= right; c++) out.add(m[top][c]);
        top++;                                  // top row done
        for (int r = top; r <= bottom; r++) out.add(m[r][right]);
        right--;                                // right column done
        if (top <= bottom) {                    // a row is left
            for (int c = right; c >= left; c--) out.add(m[bottom][c]);
            bottom--;
        }
        if (left <= right) {                    // a column is left
            for (int r = bottom; r >= top; r--) out.add(m[r][left]);
            left++;
        }
    }
    return out;
}`

/** Spiral Matrix: walk the outer ring with four boundaries, shrinking one after each side */
export const matrixSpiral: Scene<number[][]> = {
  id: "matrix-spiral",
  title: L("Matrix: duyệt spiral với bốn boundary", "Matrix: spiral order with four boundaries"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "1 2 3 4 / 5 6 7 8 / 9 10 11 12",
    hint: L(
      "các hàng cách nhau bằng `/`, số trong hàng cách nhau bằng dấu cách: `1 2 3 / 4 5 6`",
      "rows separated by `/`, numbers in a row by spaces: `1 2 3 / 4 5 6`"
    ),
    parse: (text) => {
      const rows = splitRows(text).map(parseInts)
      return rows.length > 0 && rows.every((row) => row !== null) ? (rows as number[][]) : null
    },
    validate: (m) => {
      const cols = m[0]!.length
      if (m.some((row) => row.length !== cols)) {
        return L(
          "Mọi hàng phải có cùng số phần tử.",
          "Every row must have the same number of values."
        )
      }
      if (m.length > 5 || cols > 5) return L("Tối đa 5×5.", "At most 5×5.")
      if (m.some((row) => row.some((v) => v < -99 || v > 99))) {
        return L("Mỗi số phải từ -99 đến 99.", "Each number must be from -99 to 99.")
      }
      return null
    },
    format: (m) => m.map((row) => row.join(" ")).join(" / "),
  },
  trace(m, t) {
    const R = m.length
    const C = m[0]!.length
    const out: number[] = []
    const taken = new Set<string>()
    let top = 0
    let bottom = R - 1
    let left = 0
    let right = C - 1
    let askedStart = false
    let askedCheck = false

    const draw = (swept: [number, number][] = []): View[] => {
      const tones: Record<string, Tone> = {}
      for (const k of taken) tones[k] = "ok"
      for (const [r, c] of swept) tones[`${r},${c}`] = "link"
      const last = swept.at(-1)
      return [
        {
          kind: "grid",
          id: "m",
          label: "m",
          cells: m,
          tones,
          current: last,
          rowPointers: [
            { name: "top", index: top },
            { name: "bottom", index: bottom },
          ],
          colPointers: [
            { name: "left", index: left },
            { name: "right", index: right },
          ],
        },
        { kind: "array", id: "out", label: "out", values: [...out] },
      ]
    }
    const take = (r: number, c: number) => {
      out.push(m[r]![c]!)
      taken.add(`${r},${c}`)
    }

    t.frame({
      say: L(
        `Bốn boundary bao phần chưa đi: \`top = 0\`, \`bottom = ${bottom}\`, \`left = 0\`, \`right = ${right}\`.`,
        `Four boundaries frame the part not walked yet: \`top = 0\`, \`bottom = ${bottom}\`, \`left = 0\`, \`right = ${right}\`.`
      ),
      lines: [2, 3, 4],
      views: draw(),
    })

    while (top <= bottom && left <= right) {
      // Right along the top row
      const row: [number, number][] = []
      for (let c = left; c <= right; c++) row.push([top, c])
      const rowValues = row.map(([r, c]) => m[r]![c]!)
      row.forEach(([r, c]) => take(r, c))
      top++
      let predict: Predict | undefined
      if (!askedStart && top <= bottom) {
        askedStart = true
        predict = {
          ask: L(
            `\`top\` vừa thành ${top}. Đi xuống cột \`right = ${right}\` bắt đầu từ hàng nào?`,
            `\`top\` just became ${top}. Going down column \`right = ${right}\`, which row comes first?`
          ),
          options: [
            opt(top - 1, L(`hàng ${top - 1}`, `row ${top - 1}`)),
            opt(top, L(`hàng ${top}`, `row ${top}`)),
          ],
          answer: String(top),
          why: L(
            `Cell (${top - 1}, ${right}) đã lấy lúc đi sang phải. Vòng đi xuống bắt đầu từ \`top\` đã tăng (${top}) để không lấy lại góc đó.`,
            `Cell (${top - 1}, ${right}) was taken going right. The way down starts at the new \`top\` (${top}) so that corner is not taken twice.`
          ),
        }
      }
      t.frame({
        say: L(
          `Đi sang phải trên hàng ${top - 1}: ${list(rowValues)}. Hàng đó xong: \`top = ${top}\`.`,
          `Go right along row ${top - 1}: ${list(rowValues)}. That row is done: \`top = ${top}\`.`
        ),
        lines: [5, 6, 7],
        views: draw(row),
        predict,
      })

      // Down the right column
      const col: [number, number][] = []
      for (let r = top; r <= bottom; r++) col.push([r, right])
      col.forEach(([r, c]) => take(r, c))
      right--
      t.frame({
        say: col.length
          ? L(
              `Đi xuống cột ${right + 1}: ${list(col.map(([r, c]) => m[r]![c]!))}. Cột đó xong: \`right = ${right}\`.`,
              `Go down column ${right + 1}: ${list(col.map(([r, c]) => m[r]![c]!))}. That column is done: \`right = ${right}\`.`
            )
          : L(
              `Đi xuống cột ${right + 1}: \`top > bottom\`, không còn cell nào. \`right = ${right}\`.`,
              `Go down column ${right + 1}: \`top > bottom\`, no cell left. \`right = ${right}\`.`
            ),
        lines: [8, 9],
        views: draw(col),
      })

      // Left along the bottom row, if a row is left
      if (top <= bottom) {
        const back: [number, number][] = []
        for (let c = right; c >= left; c--) back.push([bottom, c])
        back.forEach(([r, c]) => take(r, c))
        bottom--
        t.frame({
          say: back.length
            ? L(
                `\`top <= bottom\`: đi sang trái trên hàng ${bottom + 1}: ${list(back.map(([r, c]) => m[r]![c]!))}. \`bottom = ${bottom}\`.`,
                `\`top <= bottom\`: go left along row ${bottom + 1}: ${list(back.map(([r, c]) => m[r]![c]!))}. \`bottom = ${bottom}\`.`
              )
            : L(
                `\`top <= bottom\`: đi sang trái trên hàng ${bottom + 1}, nhưng \`right < left\` nên không có cell nào. \`bottom = ${bottom}\`.`,
                `\`top <= bottom\`: go left along row ${bottom + 1}, but \`right < left\` so there is no cell. \`bottom = ${bottom}\`.`
              ),
          lines: [10, 11, 12],
          views: draw(back),
        })
      } else {
        // Without the check, the loop would walk row `bottom` again
        const again: number[] = []
        for (let c = right; c >= left; c--) again.push(m[bottom]![c]!)
        let check: Predict | undefined
        if (!askedCheck && again.length > 0) {
          askedCheck = true
          check = {
            ask: L(
              `\`top = ${top} > bottom = ${bottom}\`. Nếu bỏ dòng kiểm tra này, vòng đi sang trái sẽ làm gì?`,
              `\`top = ${top} > bottom = ${bottom}\`. Without this check, what would the walk to the left do?`
            ),
            options: [
              opt(
                "dup",
                L(
                  `Lấy lại ${list(again)} (đã lấy rồi)`,
                  `Take ${list(again)} again (already taken)`
                )
              ),
              opt("none", L("Không lấy gì", "Take nothing")),
            ],
            answer: "dup",
            why: L(
              `Vòng \`for\` vẫn chạy trên hàng \`bottom = ${bottom}\`, hàng đã đi rồi, nên \`out\` bị lặp ${list(again)}. Matrix không vuông hay gặp đúng chỗ này.`,
              `The \`for\` still runs on row \`bottom = ${bottom}\`, a row already walked, so \`out\` repeats ${list(again)}. Non-square matrices hit exactly this.`
            ),
          }
        }
        t.frame({
          say: L(
            `Kiểm tra \`top <= bottom\`: ${top} <= ${bottom} sai, không còn hàng nào. Bỏ qua bước đi sang trái.`,
            `Check \`top <= bottom\`: ${top} <= ${bottom} is false, no row is left. Skip the walk to the left.`
          ),
          lines: [10],
          views: draw(),
          predict: check,
        })
      }

      // Up the left column, if a column is left
      if (left <= right) {
        const up: [number, number][] = []
        for (let r = bottom; r >= top; r--) up.push([r, left])
        up.forEach(([r, c]) => take(r, c))
        left++
        t.frame({
          say: up.length
            ? L(
                `\`left <= right\`: đi lên cột ${left - 1}: ${list(up.map(([r, c]) => m[r]![c]!))}. \`left = ${left}\`.`,
                `\`left <= right\`: go up column ${left - 1}: ${list(up.map(([r, c]) => m[r]![c]!))}. \`left = ${left}\`.`
              )
            : L(
                `\`left <= right\`: đi lên cột ${left - 1}, nhưng \`bottom < top\` nên không có cell nào. \`left = ${left}\`.`,
                `\`left <= right\`: go up column ${left - 1}, but \`bottom < top\` so there is no cell. \`left = ${left}\`.`
              ),
          lines: [14, 15, 16],
          views: draw(up),
        })
      } else {
        t.frame({
          say: L(
            `Kiểm tra \`left <= right\`: ${left} <= ${right} sai, không còn cột nào. Bỏ qua bước đi lên.`,
            `Check \`left <= right\`: ${left} <= ${right} is false, no column is left. Skip the walk up.`
          ),
          lines: [14],
          views: draw(),
        })
      }
    }

    t.frame({
      say: L(
        `Boundary đã vượt nhau: hết cell. Kết quả: ${list(out)}.`,
        `The boundaries have crossed: no cell left. The result: ${list(out)}.`
      ),
      lines: [5, 19],
      views: draw(),
    })
  },
}
