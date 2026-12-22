import type { Predict, Scene, Tone, View } from "../types"
import { graphView, pairKey } from "./graph-bfs"
import {
  EDGES_HINT,
  adjacency,
  checkEdges,
  checkStart,
  formatEdges,
  nodeCount,
  parseEdges,
  type Edge,
} from "./graph-input"
import { L, list, opt } from "./helpers"

const CODE_VI = `// visited = new boolean[n]; order = new ArrayList<>(); dfs(g, start);
void dfs(List<List<Integer>> g, int u) {
    visited[u] = true;              // đánh dấu TRƯỚC khi đi tiếp
    order.add(u);                   // thứ tự thăm
    for (int v : g.get(u)) {
        if (visited[v]) continue;   // đã thăm: bỏ qua
        dfs(g, v);                  // đi hết nhánh v rồi mới quay lại
    }
}                                   // hết neighbor: return, quay lui`

const CODE_EN = `// visited = new boolean[n]; order = new ArrayList<>(); dfs(g, start);
void dfs(List<List<Integer>> g, int u) {
    visited[u] = true;              // mark BEFORE going further
    order.add(u);                   // the visit order
    for (int v : g.get(u)) {
        if (visited[v]) continue;   // visited already: skip
        dfs(g, v);                  // finish branch v, then come back
    }
}                                   // no neighbour left: return, back up`

/** Recursive DFS: goes deep along one branch, backs up through the call stack */
export const graphDfs: Scene<Edge[], { start: number }> = {
  id: "graph-dfs",
  title: L("Graph: DFS đệ quy và call stack", "Graph: recursive DFS and the call stack"),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { start: { default: 0, min: 0, max: 9 } },
  input: {
    default: "0-1 0-2 1-3 2-3 3-4",
    hint: EDGES_HINT,
    parse: (text) => parseEdges(text, "undirected"),
    validate: (edges, { start }) => checkEdges(edges, "undirected") ?? checkStart(edges, start),
    format: (edges) => formatEdges(edges, "undirected"),
  },
  trace(edges, t, { start }) {
    const n = nodeCount(edges)
    const g = adjacency(n, edges, false)
    const visited: boolean[] = Array.from({ length: n }, () => false)
    const parent: number[] = Array.from({ length: n }, () => -1)
    const order: number[] = []
    const stack: number[] = []
    const finished = new Set<number>()
    let askedDeep = false
    let askedBack = false

    const draw = (walk?: [number, number]): View[] => {
      const u = stack.at(-1)
      const tones: Record<number, Tone> = {}
      for (const v of finished) tones[v] = "ok"
      for (const v of stack) tones[v] = "link"
      if (u !== undefined) tones[u] = "warn"
      const edgeTones: Record<string, Tone> = {}
      for (let v = 0; v < n; v++) if (parent[v]! >= 0) edgeTones[pairKey(parent[v]!, v)] = "link"
      if (walk) edgeTones[pairKey(...walk)] = "warn"
      const badges: Record<number, string> = {}
      order.forEach((v, i) => (badges[v] = `#${i + 1}`))
      return [
        graphView(n, edges, {
          label: L("graph, dưới node là thứ tự thăm", "graph, under a node is when it was visited"),
          roots: [start],
          tones,
          edgeTones,
          badges,
          visited: order,
          current: u,
        }),
        {
          kind: "stack",
          id: "calls",
          label: L("call stack", "call stack"),
          items: stack.map((v) => ({
            id: String(v),
            value: `dfs(${v})`,
            tone: v === u ? "warn" : undefined,
          })),
        },
        { kind: "array", id: "order", label: "order", values: order },
      ]
    }

    const dfs = (u: number) => {
      visited[u] = true
      order.push(u)
      stack.push(u)
      const caller = stack.at(-2)
      let predict: Predict | undefined
      const deep = g[u]!.find((e) => !visited[e.v])?.v
      const sibling =
        caller === undefined
          ? undefined
          : g[caller]!.slice(g[caller]!.findIndex((e) => e.v === u) + 1).find((e) => !visited[e.v])
              ?.v
      if (!askedDeep && deep !== undefined && sibling !== undefined && deep !== sibling) {
        askedDeep = true
        predict = {
          ask: L(
            `dfs(${caller}) còn neighbor ${sibling} chưa thăm, và dfs(${u}) có neighbor ${deep} chưa thăm. Node nào được thăm tiếp theo?`,
            `dfs(${caller}) still has neighbour ${sibling} unvisited, and dfs(${u}) has neighbour ${deep} unvisited. Which node is visited next?`
          ),
          options: [opt(sibling), opt(deep)],
          answer: String(deep),
          why: L(
            `DFS đi sâu trước: dfs(${u}) gọi dfs(${deep}) ngay. dfs(${caller}) chỉ xét tiếp ${sibling} khi dfs(${u}) đã return. Đi ${sibling} trước là thứ tự của BFS.`,
            `DFS goes deep first: dfs(${u}) calls dfs(${deep}) right away. dfs(${caller}) only looks at ${sibling} once dfs(${u}) has returned. Visiting ${sibling} first is BFS order.`
          ),
        }
      }
      t.frame({
        say:
          caller === undefined
            ? L(
                `Gọi dfs(${u}): \`visited[${u}] = true\`, thêm ${u} vào order.`,
                `Call dfs(${u}): \`visited[${u}] = true\`, add ${u} to order.`
              )
            : L(
                `${u} chưa thăm: dfs(${caller}) gọi dfs(${u}). \`visited[${u}] = true\`, thêm ${u} vào order.`,
                `${u} is not visited: dfs(${caller}) calls dfs(${u}). \`visited[${u}] = true\`, add ${u} to order.`
              ),
        lines: caller === undefined ? [2, 3, 4] : [7, 3, 4],
        views: draw(caller === undefined ? undefined : [caller, u]),
        predict,
      })
      for (const { v } of g[u]!) {
        if (visited[v]) {
          t.frame({
            say: L(`${v} đã thăm: bỏ qua.`, `${v} is visited already: skip it.`),
            lines: [5, 6],
            views: draw([u, v]),
          })
          continue
        }
        parent[v] = u
        dfs(v)
      }
      let back: Predict | undefined
      const up = stack.at(-2)
      if (!askedBack && stack.length >= 3 && up !== undefined) {
        askedBack = true
        back = {
          ask: L(
            `dfs(${u}) hết neighbor. Chạy tiếp ở đâu?`,
            `dfs(${u}) has no neighbour left. Where does the run go on?`
          ),
          options: [opt(start, `dfs(${start})`), opt(up, `dfs(${up})`)],
          answer: String(up),
          why: L(
            `return chỉ bỏ dfs(${u}) khỏi đỉnh call stack. Hàm gọi nó, dfs(${up}), chạy tiếp vòng for của mình từ neighbor sau ${u}. Quay lui từng bậc một, không nhảy về đầu.`,
            `return only takes dfs(${u}) off the top of the call stack. Its caller, dfs(${up}), goes on with its for loop from the neighbour after ${u}. It backs up one level at a time, not to the start.`
          ),
        }
      }
      finished.add(u)
      t.frame({
        say:
          up === undefined
            ? L(
                `dfs(${u}) hết neighbor: return. Call stack rỗng, DFS xong.`,
                `dfs(${u}) has no neighbour left: return. The call stack is empty, DFS is done.`
              )
            : L(
                `dfs(${u}) hết neighbor: return, quay lui về dfs(${up}).`,
                `dfs(${u}) has no neighbour left: return, back up to dfs(${up}).`
              ),
        lines: [8, 9],
        views: draw(),
        predict: back,
      })
      stack.pop()
    }

    dfs(start)
    const unreached = visited.flatMap((seen, v) => (seen ? [] : [v]))
    t.frame({
      say: L(
        `Thứ tự thăm: ${list(order)}.` +
          (unreached.length
            ? ` ${list(unreached)} không nối với ${start}, nên không được thăm.`
            : ""),
        `Visit order: ${list(order)}.` +
          (unreached.length
            ? ` ${list(unreached)} are not connected to ${start}, so never visited.`
            : "")
      ),
      lines: [1],
      views: draw(),
    })
  },
}
