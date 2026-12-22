import type { Predict, Scene, Tone, View } from "../types"
import { L, list, opt, splitRows } from "./helpers"

const CODE_VI = `int shortestPath(char[][] g, int sr, int sc) {
    int[][] dist = new int[g.length][g[0].length];
    for (int[] row : dist) Arrays.fill(row, -1);  // -1: chưa tới
    dist[sr][sc] = 0;
    Deque<int[]> queue = new ArrayDeque<>();
    queue.offer(new int[]{sr, sc});
    while (!queue.isEmpty()) {
        int[] cell = queue.poll();               // lấy ở đầu queue
        int r = cell[0], c = cell[1];
        if (g[r][c] == 'E') return dist[r][c];   // lấy ra E: xong
        for (int[] d : DIRS) {                   // xuống, lên, phải, trái
            int nr = r + d[0], nc = c + d[1];
            if (!inside(g, nr, nc) || g[nr][nc] == '#') continue;
            if (dist[nr][nc] != -1) continue;    // đã vào queue rồi
            dist[nr][nc] = dist[r][c] + 1;       // lần đầu chạm tới
            queue.offer(new int[]{nr, nc});      // gán dist = visited
        }
    }
    return -1;                                   // không tới được E
}`

const CODE_EN = `int shortestPath(char[][] g, int sr, int sc) {
    int[][] dist = new int[g.length][g[0].length];
    for (int[] row : dist) Arrays.fill(row, -1);  // -1: not reached
    dist[sr][sc] = 0;
    Deque<int[]> queue = new ArrayDeque<>();
    queue.offer(new int[]{sr, sc});
    while (!queue.isEmpty()) {
        int[] cell = queue.poll();               // take the front
        int r = cell[0], c = cell[1];
        if (g[r][c] == 'E') return dist[r][c];   // E taken out: done
        for (int[] d : DIRS) {                   // down, up, right, left
            int nr = r + d[0], nc = c + d[1];
            if (!inside(g, nr, nc) || g[nr][nc] == '#') continue;
            if (dist[nr][nc] != -1) continue;    // already queued
            dist[nr][nc] = dist[r][c] + 1;       // first time reached
            queue.offer(new int[]{nr, nc});      // dist set = visited
        }
    }
    return -1;                                   // E cannot be reached
}`

// Down, up, right, left: the order of the lessons' DIRS
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const

/** BFS shortest path on a grid with walls: a queue hands out cells in order of distance */
export const queueBfsGrid: Scene<string[]> = {
  id: "queue-bfs-grid",
  title: L("Queue: BFS tìm shortest path trên grid", "Queue: BFS shortest path on a grid"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "S..#./##.#./...../.###E",
    hint: L(
      "các hàng cách nhau bằng `/`: `S` bắt đầu, `E` đích, `.` trống, `#` tường. Ví dụ `S.#/..E`",
      "rows separated by `/`: `S` start, `E` end, `.` empty, `#` wall. Example `S.#/..E`"
    ),
    parse: (text) => {
      const rows = splitRows(text).map((row) => row.replace(/\s+/g, ""))
      return rows.length > 0 && rows.every((row) => /^[SE.#]+$/.test(row)) ? rows : null
    },
    validate: (rows) => {
      const cols = rows[0]!.length
      if (rows.some((row) => row.length !== cols)) {
        return L("Mọi hàng phải dài bằng nhau.", "Every row must have the same length.")
      }
      if (rows.length < 2 || rows.length > 6 || cols < 2 || cols > 7) {
        return L("Grid từ 2×2 tới 6×7 cell.", "The grid must be from 2×2 to 6×7 cells.")
      }
      const all = rows.join("")
      if (all.split("S").length !== 2 || all.split("E").length !== 2) {
        return L("Cần đúng một `S` và một `E`.", "Needs exactly one `S` and one `E`.")
      }
      return null
    },
    format: (rows) => rows.join("/"),
  },
  trace(rows, t) {
    const R = rows.length
    const C = rows[0]!.length
    const at = (r: number, c: number) => rows[r]![c]!
    const find = (ch: string) => {
      const k = rows.join("").indexOf(ch)
      return [Math.floor(k / C), k % C] as const
    }
    const [sr, sc] = find("S")
    const [er, ec] = find("E")
    const dist = rows.map((row) => [...row].map(() => -1))
    const key = (r: number, c: number) => `${r},${c}`
    const label = (r: number, c: number) => `(${r},${c})`
    const queue: [number, number][] = []
    let askedOrder = false
    let askedDist = false

    const draw = (current?: [number, number], fresh: [number, number][] = []): View[] => {
      const tones: Record<string, Tone> = {}
      for (let r = 0; r < R; r++)
        for (let c = 0; c < C; c++) if (at(r, c) === "#") tones[key(r, c)] = "neutral"
      for (const [r, c] of queue) tones[key(r, c)] = "link"
      for (const [r, c] of fresh) tones[key(r, c)] = "ok"
      const isFresh = new Set(fresh.map(([r, c]) => key(r, c)))
      return [
        {
          kind: "grid",
          id: "grid",
          label: L("grid, số trong cell là dist", "grid, the number in a cell is its dist"),
          cells: rows.map((row, r) =>
            [...row].map((ch, c) => (ch === "#" ? "#" : dist[r]![c]! >= 0 ? dist[r]![c]! : ""))
          ),
          tones,
          marks: { [key(sr, sc)]: "S", [key(er, ec)]: "E" },
          current,
        },
        {
          kind: "queue",
          id: "queue",
          label: "queue",
          items: queue.map(([r, c]) => ({
            id: key(r, c),
            value: label(r, c),
            tone: isFresh.has(key(r, c)) ? "ok" : undefined,
          })),
        },
        {
          kind: "vars",
          id: "vars",
          vars: current
            ? [
                { name: "r", value: current[0] },
                { name: "c", value: current[1] },
                { name: "dist[r][c]", value: dist[current[0]]![current[1]]! },
              ]
            : [{ name: "dist[sr][sc]", value: 0 }],
        },
      ]
    }

    dist[sr]![sc] = 0
    queue.push([sr, sc])
    t.frame({
      say: L(
        `Mọi cell có \`dist = -1\` (chưa tới). S ở ${label(sr, sc)}: \`dist = 0\`, đưa vào queue.`,
        `Every cell starts at \`dist = -1\` (not reached). S is at ${label(sr, sc)}: \`dist = 0\`, into the queue.`
      ),
      lines: [2, 3, 4, 5, 6],
      views: draw(undefined, [[sr, sc]]),
    })

    while (queue.length > 0) {
      const [r, c] = queue.shift()!
      const d = dist[r]![c]!
      const isEnd = at(r, c) === "E"
      // Neighbours this cell will reach for the first time
      const fresh: [number, number][] = []
      if (!isEnd) {
        for (const [dr, dc] of DIRS) {
          const nr = r + dr
          const nc = c + dc
          if (nr < 0 || nr >= R || nc < 0 || nc >= C || at(nr, nc) === "#") continue
          if (dist[nr]![nc]! !== -1 || fresh.some(([fr, fc]) => fr === nr && fc === nc)) continue
          fresh.push([nr, nc])
        }
      }
      let predict: Predict | undefined
      if (isEnd) {
        predict = {
          ask: L(
            `Vừa lấy E ra khỏi queue với \`dist = ${d}\`. Còn cần BFS tiếp để tìm đường ngắn hơn không?`,
            `E just came out of the queue with \`dist = ${d}\`. Is more BFS needed to find a shorter path?`
          ),
          options: [
            opt(
              "yes",
              L(
                "Có: cell còn trong queue có thể cho đường ngắn hơn",
                "Yes: cells still queued may give a shorter path"
              )
            ),
            opt(
              "no",
              L(
                "Không: lần đầu lấy E ra là ngắn nhất",
                "No: the first time E comes out is the shortest"
              )
            ),
          ],
          answer: "no",
          why: L(
            `Queue ra theo \`dist\` tăng dần, nên mọi cell còn trong queue có \`dist ≥ ${d}\`. Không đường nào qua chúng tới E ngắn hơn ${d}.`,
            `The queue hands out cells by increasing \`dist\`, so every cell still in it has \`dist ≥ ${d}\`. No path through them reaches E in fewer than ${d} steps.`
          ),
        }
      } else if (!askedDist && d >= 1 && fresh.length > 0) {
        askedDist = true
        predict = {
          ask: L(
            `Lấy ${label(r, c)} ra, \`dist = ${d}\`. Cell kề mới chạm tới từ đây có \`dist\` bao nhiêu?`,
            `${label(r, c)} comes out with \`dist = ${d}\`. What \`dist\` does a new neighbour reached from it get?`
          ),
          options: [opt(d), opt(d + 1), opt(d + 2)],
          answer: String(d + 1),
          why: L(
            `Sang cell kề là thêm đúng 1 bước: \`dist[nr][nc] = dist[r][c] + 1 = ${d + 1}\`.`,
            `A neighbour is exactly one more step: \`dist[nr][nc] = dist[r][c] + 1 = ${d + 1}\`.`
          ),
        }
      }
      t.frame({
        say: L(
          `Lấy ${label(r, c)} ở đầu queue, \`dist = ${d}\`.`,
          `Take ${label(r, c)} from the front of the queue, \`dist = ${d}\`.`
        ),
        lines: [7, 8, 9],
        views: draw([r, c]),
        predict,
      })
      if (isEnd) {
        t.frame({
          say: L(
            `${label(r, c)} là E: trả về \`dist = ${d}\`, shortest path dài ${d} bước.`,
            `${label(r, c)} is E: return \`dist = ${d}\`, the shortest path is ${d} steps.`
          ),
          lines: [10],
          views: draw([r, c]),
        })
        return
      }
      for (const [nr, nc] of fresh) {
        dist[nr]![nc] = d + 1
        queue.push([nr, nc])
      }
      // Ask once the queue holds two distances: the front must come out first
      let order: Predict | undefined
      const front = queue[0]
      const back = queue.at(-1)
      if (
        !askedOrder &&
        front &&
        back &&
        queue.length >= 2 &&
        dist[front[0]]![front[1]]! < dist[back[0]]![back[1]]!
      ) {
        askedOrder = true
        order = {
          ask: L(
            `Queue đang là ${list(queue.map(([qr, qc]) => label(qr, qc)))}. Cell nào được lấy ra tiếp theo?`,
            `The queue is ${list(queue.map(([qr, qc]) => label(qr, qc)))}. Which cell comes out next?`
          ),
          options: [opt("back", label(back[0], back[1])), opt("front", label(front[0], front[1]))],
          answer: "front",
          why: L(
            `Queue là FIFO: vào trước ra trước. ${label(front[0], front[1])} (\`dist ${dist[front[0]]![front[1]]}\`) vào sớm hơn, nên ra trước. Nhờ vậy mọi cell cách ${dist[front[0]]![front[1]]} bước ra trước mọi cell cách ${dist[back[0]]![back[1]]} bước.`,
            `A queue is FIFO: first in, first out. ${label(front[0], front[1])} (\`dist ${dist[front[0]]![front[1]]}\`) went in earlier, so it comes out first. That is why every cell ${dist[front[0]]![front[1]]} steps away leaves before any cell ${dist[back[0]]![back[1]]} steps away.`
          ),
        }
      }
      t.frame({
        say:
          fresh.length > 0
            ? L(
                `Cell kề mới: ${list(fresh.map(([fr, fc]) => label(fr, fc)))}. Gán \`dist = ${d + 1}\` và đưa vào cuối queue.`,
                `New neighbours: ${list(fresh.map(([fr, fc]) => label(fr, fc)))}. Set \`dist = ${d + 1}\` and add them to the back of the queue.`
              )
            : L(
                "Không có cell kề mới: tường, ra ngoài grid, hoặc đã có `dist`.",
                "No new neighbour: walls, outside the grid, or already given a `dist`."
              ),
        lines: fresh.length > 0 ? [11, 12, 13, 14, 15, 16] : [11, 12, 13, 14],
        views: draw([r, c], fresh),
        predict: order,
      })
    }
    t.frame({
      say: L(
        "Queue rỗng mà chưa lấy được E ra: không tới được E, trả về -1.",
        "The queue is empty and E never came out: E cannot be reached, return -1."
      ),
      lines: [19],
      views: draw(),
    })
  },
}
