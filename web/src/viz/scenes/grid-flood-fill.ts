import type { Predict, Scene, Tone, View } from "../types"
import { L, opt, splitRows } from "./helpers"

const CODE_VI = `// xuống, lên, phải, trái
static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

int numIslands(char[][] grid) {
    int count = 0;
    for (int r = 0; r < grid.length; r++)
        for (int c = 0; c < grid[0].length; c++)
            if (grid[r][c] == '1') {   // đất chưa flood fill: đảo mới
                count++;
                sink(grid, r, c);
            }
    return count;
}

void sink(char[][] grid, int r, int c) {
    if (r < 0 || r >= grid.length) return;      // ra ngoài grid
    if (c < 0 || c >= grid[0].length) return;
    if (grid[r][c] != '1') return;    // nước, hoặc đã đánh chìm
    grid[r][c] = '0';                 // đánh dấu TRƯỚC khi flood fill
    for (int[] d : DIRS) sink(grid, r + d[0], c + d[1]);
}`

const CODE_EN = `// down, up, right, left
static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

int numIslands(char[][] grid) {
    int count = 0;
    for (int r = 0; r < grid.length; r++)
        for (int c = 0; c < grid[0].length; c++)
            if (grid[r][c] == '1') {   // land not flooded yet: new island
                count++;
                sink(grid, r, c);
            }
    return count;
}

void sink(char[][] grid, int r, int c) {
    if (r < 0 || r >= grid.length) return;      // outside the grid
    if (c < 0 || c >= grid[0].length) return;
    if (grid[r][c] != '1') return;    // water, or sunk already
    grid[r][c] = '0';                 // mark BEFORE flooding on
    for (int[] d : DIRS) sink(grid, r + d[0], c + d[1]);
}`

// Down, up, right, left: the order of the lesson's DIRS
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const

/** Island k (1, 2, ...) → its colour; the number is also written in the cell's corner */
const ISLAND_TONES: Tone[] = ["link", "ok", "purple", "warn"]

/** Number of Islands: every land cell not sunk yet starts an island, DFS sinks the whole of it */
export const gridFloodFill: Scene<string[]> = {
  id: "grid-flood-fill",
  title: L("Grid: đếm đảo bằng DFS flood fill", "Grid: counting islands with DFS flood fill"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "11000/11000/00100/00011",
    hint: L(
      "các hàng `1` (đất) và `0` (nước) cách nhau bằng `/`: `110/011/000`",
      "rows of `1` (land) and `0` (water) separated by `/`: `110/011/000`"
    ),
    parse: (text) => {
      const rows = splitRows(text).map((row) => row.replace(/\s+/g, ""))
      return rows.length > 0 && rows.every((row) => /^[01]+$/.test(row)) ? rows : null
    },
    validate: (rows) => {
      const cols = rows[0]!.length
      if (rows.some((row) => row.length !== cols)) {
        return L("Mọi hàng phải dài bằng nhau.", "Every row must have the same length.")
      }
      if (rows.length > 6 || cols > 8) {
        return L("Grid tối đa 6×8 cell.", "The grid can be at most 6×8 cells.")
      }
      return null
    },
    format: (rows) => rows.join("/"),
  },
  trace(rows, t) {
    const R = rows.length
    const C = rows[0]!.length
    const grid = rows.map((row) => [...row])
    // Which island sank each cell, 0 while it has not sunk
    const island = rows.map((row) => [...row].map(() => 0))
    const key = (r: number, c: number) => `${r},${c}`
    const at = (r: number, c: number) => `(${r},${c})`
    const isLand = (r: number, c: number) => rows[r]?.[c] === "1"
    const calls: [number, number][] = []
    let count = 0
    let askedSink = false
    let askedMark = false
    let askedDiagonal = false

    const draw = (scan?: [number, number], current?: [number, number]): View[] => {
      const tones: Record<string, Tone> = {}
      const marks: Record<string, string> = {}
      const dim: string[] = []
      for (let r = 0; r < R; r++) {
        for (let c = 0; c < C; c++) {
          const k = island[r]![c]!
          if (k > 0) {
            tones[key(r, c)] = ISLAND_TONES[(k - 1) % ISLAND_TONES.length]!
            marks[key(r, c)] = String(k)
          } else if (!isLand(r, c)) dim.push(key(r, c))
        }
      }
      return [
        {
          kind: "grid",
          id: "grid",
          label: L(
            "grid, số nhỏ ở góc là đảo đã đánh chìm cell đó",
            "grid, the small number in a corner is the island that sank the cell"
          ),
          cells: grid,
          tones,
          marks,
          dim,
          current,
          rowPointers: scan ? [{ name: "r", index: scan[0] }] : [],
          colPointers: scan ? [{ name: "c", index: scan[1] }] : [],
        },
        {
          kind: "stack",
          id: "calls",
          label: L("call stack của sink", "the call stack of sink"),
          items: calls.map(([r, c]) => ({ id: key(r, c), value: at(r, c) })),
        },
        { kind: "vars", id: "vars", vars: [{ name: "count", value: count }] },
      ]
    }

    const sink = (r: number, c: number, from?: [number, number]) => {
      if (r < 0 || r >= R || c < 0 || c >= C) return
      if (grid[r]![c] !== "1") {
        // Shown once: a call back into a cell this island already sank
        if (!askedMark && from && island[r]![c] === count) {
          askedMark = true
          const mark: Predict = {
            ask: L(
              `Giả sử code đánh \`'0'\` SAU vòng for thay vì trước. Lời gọi sink${at(r, c)} từ ${at(...from)} này sẽ ra sao?`,
              `Suppose the code wrote \`'0'\` AFTER the for loop instead of before it. What would this call sink${at(r, c)} from ${at(...from)} do?`
            ),
            options: [
              opt("return", L("Vẫn return ngay", "Still return right away")),
              opt(
                "loop",
                L(
                  `Gọi lại sink${at(...from)}, rồi sink${at(r, c)}... không dừng`,
                  `Call sink${at(...from)} again, then sink${at(r, c)}... never stopping`
                )
              ),
            ],
            answer: "loop",
            why: L(
              `${at(r, c)} chưa được đánh dấu thì vẫn là \`'1'\`, nên nó lại gọi sang ${at(...from)}, và ${at(...from)} gọi lại nó: recursion không đáy, StackOverflowError. Đánh dấu trước khi đi tiếp là để chặn đường quay về.`,
              `Unmarked, ${at(r, c)} would still be \`'1'\`, so it would call ${at(...from)} again, which calls it back: endless recursion, StackOverflowError. Marking before going on closes the way back.`
            ),
          }
          t.frame({
            say: L(
              `sink${at(r, c)} được gọi lại từ ${at(...from)}: \`grid${at(r, c)}\` đã là \`'0'\`, return ngay.`,
              `sink${at(r, c)} is called again from ${at(...from)}: \`grid${at(r, c)}\` is \`'0'\` already, return right away.`
            ),
            lines: [16, 17, 18],
            views: draw(undefined, [r, c]),
            predict: mark,
          })
        }
        return
      }
      grid[r]![c] = "0"
      island[r]![c] = count
      calls.push([r, c])
      t.frame({
        say: from
          ? L(
              `sink${at(r, c)} từ ${at(...from)}: đất, đánh chìm thành \`'0'\` rồi đi tiếp 4 hướng.`,
              `sink${at(r, c)} from ${at(...from)}: land, sink it to \`'0'\` and go on in 4 directions.`
            )
          : L(
              `sink${at(r, c)}: đất, đánh chìm thành \`'0'\` rồi đi tiếp 4 hướng.`,
              `sink${at(r, c)}: land, sink it to \`'0'\` and go on in 4 directions.`
            ),
        lines: [18, 19, 20],
        views: draw(undefined, [r, c]),
      })
      for (const [dr, dc] of DIRS) sink(r + dr, c + dc, [r, c])
      calls.pop()
    }

    t.frame({
      say: L(
        "`count = 0`. Vòng for quét từng cell, từ trái sang phải, từ trên xuống.",
        "`count = 0`. The for loop scans every cell, left to right, top to bottom."
      ),
      lines: [5, 6, 7],
      views: draw([0, 0]),
    })

    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        if (grid[r]![c] !== "1") continue
        let predict: Predict | undefined
        const later = DIRS.filter(([dr, dc]) => dr + dc > 0 && isLand(r + dr, c + dc)).map(
          ([dr, dc]) => [r + dr, c + dc] as [number, number]
        )
        const diagonal = [
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ]
          .map(([dr, dc]) => [r + dr!, c + dc!] as [number, number])
          .find(([nr, nc]) => (island[nr]?.[nc] ?? 0) > 0)
        if (!askedDiagonal && diagonal) {
          askedDiagonal = true
          const k = island[diagonal[0]]![diagonal[1]]!
          predict = {
            ask: L(
              `${at(r, c)} chạm chéo ${at(...diagonal)} của đảo ${k}. Sau cell này, \`count\` là bao nhiêu?`,
              `${at(r, c)} touches ${at(...diagonal)} of island ${k} corner to corner. What is \`count\` after this cell?`
            ),
            options: [opt(count), opt(count + 1)],
            answer: String(count + 1),
            why: L(
              `DIRS chỉ có 4 hướng: xuống, lên, phải, trái. Chạm chéo không nối hai cell, nên sink của đảo ${k} không tới được ${at(r, c)}: nó vẫn là \`'1'\`, một đảo mới.`,
              `DIRS has only 4 directions: down, up, right, left. Touching at a corner does not join two cells, so island ${k}'s sink never reached ${at(r, c)}: it is still \`'1'\`, a new island.`
            ),
          }
        } else if (!askedSink && later.length > 0) {
          askedSink = true
          const [nr, nc] = later[0]!
          predict = {
            ask: L(
              `\`grid${at(r, c)} == '1'\`: đảo mới. ${at(nr, nc)} cũng là \`'1'\`. Khi vòng for quét tới ${at(nr, nc)}, \`count\` có tăng nữa không?`,
              `\`grid${at(r, c)} == '1'\`: a new island. ${at(nr, nc)} is \`'1'\` too. When the for loop gets to ${at(nr, nc)}, does \`count\` go up again?`
            ),
            options: [
              opt("yes", L("Có: nó cũng là `'1'`", "Yes: it is `'1'` too")),
              opt(
                "no",
                L("Không: tới lúc đó nó đã thành `'0'`", "No: by then it has become `'0'`")
              ),
            ],
            answer: "no",
            why: L(
              `sink${at(r, c)} đánh chìm cả đảo, gồm ${at(nr, nc)}, trước khi vòng for đi tiếp. Tới ${at(nr, nc)} thì nó đã là \`'0'\`: mỗi đảo chỉ được đếm một lần.`,
              `sink${at(r, c)} sinks the whole island, ${at(nr, nc)} included, before the for loop moves on. By the time it gets there it is \`'0'\`: each island is counted once.`
            ),
          }
        }
        t.frame({
          say: L(
            `Vòng for tới ${at(r, c)}: \`grid${at(r, c)} == '1'\`, đất chưa bị đánh chìm.`,
            `The for loop reaches ${at(r, c)}: \`grid${at(r, c)} == '1'\`, land not sunk yet.`
          ),
          lines: [6, 7, 8],
          views: draw([r, c]),
          predict,
        })
        count++
        t.frame({
          say: L(
            `Đảo mới: \`count = ${count}\`. Gọi sink${at(r, c)} để đánh chìm cả đảo.`,
            `A new island: \`count = ${count}\`. Call sink${at(r, c)} to sink all of it.`
          ),
          lines: [9, 10],
          views: draw([r, c]),
        })
        sink(r, c)
      }
    }

    t.frame({
      say: L(
        `Quét hết grid: trả về \`count = ${count}\`.` +
          (count > 0 ? " Mỗi màu (số ở góc) là một đảo." : " Không có cell đất nào."),
        `The whole grid is scanned: return \`count = ${count}\`.` +
          (count > 0 ? " Each colour (corner number) is one island." : " There is no land cell.")
      ),
      lines: [12],
      views: draw(),
    })
  },
}
