import type { GraphViewData, Predict, Scene, Tone, View } from "../types"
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

const CODE_VI = `int[] shortestDist(List<List<Integer>> g, int source) {
    int[] dist = new int[g.size()];
    Arrays.fill(dist, -1);                // -1 = chưa tới được
    dist[source] = 0;
    Deque<Integer> queue = new ArrayDeque<>();
    queue.offer(source);
    while (!queue.isEmpty()) {
        int u = queue.poll();             // ra theo dist tăng dần
        for (int v : g.get(u)) {
            if (dist[v] != -1) continue;  // đã có: đó là ngắn nhất
            dist[v] = dist[u] + 1;        // lần đầu chạm tới
            queue.offer(v);               // dist[v] đã gán = visited
        }
    }
    return dist;
}`

const CODE_EN = `int[] shortestDist(List<List<Integer>> g, int source) {
    int[] dist = new int[g.size()];
    Arrays.fill(dist, -1);                // -1 = not reached yet
    dist[source] = 0;
    Deque<Integer> queue = new ArrayDeque<>();
    queue.offer(source);
    while (!queue.isEmpty()) {
        int u = queue.poll();             // out by increasing dist
        for (int v : g.get(u)) {
            if (dist[v] != -1) continue;  // already set: the shortest
            dist[v] = dist[u] + 1;        // reached for the first time
            queue.offer(v);               // dist[v] set = visited
        }
    }
    return dist;
}`

/** The undirected graph a scene draws, with the tones of the moment */
export function graphView(
  n: number,
  edges: Edge[],
  opts: {
    label: GraphViewData["label"]
    roots: number[]
    tones: Record<number, Tone>
    edgeTones: Record<string, Tone>
    badges: Record<number, string | number>
    visited: number[]
    current?: number
    badgeTone?: Record<number, Tone>
  }
): GraphViewData {
  return {
    kind: "graph",
    id: "graph",
    label: opts.label,
    layout: "layers",
    roots: opts.roots.map(String),
    nodes: Array.from({ length: n }, (_, i) => ({
      id: String(i),
      label: i,
      tone: opts.tones[i],
      badge: opts.badges[i],
      badgeTone: opts.badgeTone?.[i],
    })),
    edges: edges.map((e) => ({
      from: String(e.u),
      to: String(e.v),
      weight: e.w,
      tone: opts.edgeTones[pairKey(e.u, e.v)],
    })),
    current: opts.current === undefined ? undefined : String(opts.current),
    visited: opts.visited.map(String),
  }
}

/** One key for an undirected edge, whichever way it is walked */
export const pairKey = (u: number, v: number) => `${Math.min(u, v)}-${Math.max(u, v)}`

/** BFS from a start node: the queue hands out nodes by increasing distance */
export const graphBfs: Scene<Edge[], { start: number }> = {
  id: "graph-bfs",
  title: L("Graph: BFS tính dist từ một node", "Graph: BFS distances from one node"),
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
    const dist: number[] = Array.from({ length: n }, () => -1)
    const parent: number[] = Array.from({ length: n }, () => -1)
    const done = new Set<number>()
    let queue: number[] = []
    let askedDist = false
    let askedOrder = false

    const draw = (u?: number, walk?: [number, number], fresh?: number): View[] => {
      const tones: Record<number, Tone> = {}
      for (const v of done) tones[v] = "ok"
      for (const v of queue) tones[v] = "link"
      if (u !== undefined) tones[u] = "warn"
      const edgeTones: Record<string, Tone> = {}
      for (let v = 0; v < n; v++) if (parent[v]! >= 0) edgeTones[pairKey(parent[v]!, v)] = "link"
      if (walk) edgeTones[pairKey(...walk)] = "warn"
      const badges: Record<number, number> = {}
      dist.forEach((d, v) => {
        if (d >= 0) badges[v] = d
      })
      return [
        graphView(n, edges, {
          label: L("graph, số dưới node là dist", "graph, the number under a node is its dist"),
          roots: [start],
          tones,
          edgeTones,
          badges,
          badgeTone: fresh === undefined ? {} : { [fresh]: "ok" },
          visited: dist.flatMap((d, v) => (d >= 0 ? [v] : [])),
          current: u,
        }),
        {
          kind: "queue",
          id: "queue",
          label: "queue",
          items: queue.map((v) => ({
            id: String(v),
            value: v,
            tone: v === fresh ? "ok" : undefined,
          })),
        },
        {
          kind: "array",
          id: "dist",
          label: "dist",
          values: dist,
          tones: {
            ...(u !== undefined ? { [u]: "warn" as const } : {}),
            ...(fresh !== undefined ? { [fresh]: "ok" as const } : {}),
          },
        },
      ]
    }

    dist[start] = 0
    queue.push(start)
    t.frame({
      say: L(
        `Mọi node bắt đầu với \`dist = -1\` (chưa tới). Node ${start} là source: \`dist[${start}] = 0\`, đưa vào queue.`,
        `Every node starts at \`dist = -1\` (not reached). Node ${start} is the source: \`dist[${start}] = 0\`, into the queue.`
      ),
      lines: [2, 3, 4, 5, 6],
      views: draw(undefined, undefined, start),
    })

    while (queue.length > 0) {
      const u = queue[0]!
      queue = queue.slice(1)
      const d = dist[u]!
      const fresh = g[u]!.filter((e) => dist[e.v] === -1)
      let predict: Predict | undefined
      if (!askedDist && d >= 1 && fresh.length > 0) {
        askedDist = true
        predict = {
          ask: L(
            `Lấy ${u} ra, \`dist[${u}] = ${d}\`. Neighbor ${fresh[0]!.v} chưa có dist. \`dist[${fresh[0]!.v}]\` thành bao nhiêu?`,
            `${u} comes out with \`dist[${u}] = ${d}\`. Neighbour ${fresh[0]!.v} has no dist yet. What does \`dist[${fresh[0]!.v}]\` become?`
          ),
          options: [opt(d), opt(d + 1), opt(d + 2)],
          answer: String(d + 1),
          why: L(
            `Đi thêm đúng một edge: \`dist[v] = dist[u] + 1 = ${d + 1}\`. Không đường nào ngắn hơn: mọi node cách ${start} ít hơn ${d} bước đã ra khỏi queue trước ${u} mà không chạm tới ${fresh[0]!.v}.`,
            `One more edge: \`dist[v] = dist[u] + 1 = ${d + 1}\`. No path is shorter: every node fewer than ${d} steps from ${start} left the queue before ${u} without reaching ${fresh[0]!.v}.`
          ),
        }
      }
      t.frame({
        say: L(
          `Lấy ${u} ở đầu queue, \`dist[${u}] = ${d}\`. Neighbor của ${u}: ${list(g[u]!.map((e) => e.v))}.`,
          `Take ${u} from the front of the queue, \`dist[${u}] = ${d}\`. Neighbours of ${u}: ${list(g[u]!.map((e) => e.v))}.`
        ),
        lines: [7, 8],
        views: draw(u),
        predict,
      })
      for (const { v } of g[u]!) {
        if (dist[v] !== -1) {
          t.frame({
            say: L(
              `${v} đã có \`dist = ${dist[v]}\`: bỏ qua. Lần đầu chạm tới đã là đường ngắn nhất.`,
              `${v} already has \`dist = ${dist[v]}\`: skip it. The first time it was reached was already the shortest.`
            ),
            lines: [9, 10],
            views: draw(u, [u, v]),
          })
          continue
        }
        dist[v] = d + 1
        parent[v] = u
        queue.push(v)
        let order: Predict | undefined
        const front = queue[0]!
        if (!askedOrder && queue.length >= 2 && dist[front]! < dist[v]!) {
          askedOrder = true
          order = {
            ask: L(
              `Queue đang là [${list(queue)}]. Node nào được lấy ra tiếp theo?`,
              `The queue is [${list(queue)}]. Which node comes out next?`
            ),
            options: [opt("back", String(v)), opt("front", String(front))],
            answer: "front",
            why: L(
              `Queue là FIFO: vào trước ra trước. ${front} (\`dist ${dist[front]}\`) vào sớm hơn ${v} (\`dist ${dist[v]}\`). Nhờ vậy mọi node cách ${dist[front]} bước ra trước mọi node cách ${dist[v]} bước: BFS đi theo từng lớp.`,
              `A queue is FIFO: first in, first out. ${front} (\`dist ${dist[front]}\`) went in before ${v} (\`dist ${dist[v]}\`). So every node ${dist[front]} steps away leaves before any node ${dist[v]} steps away: BFS goes layer by layer.`
            ),
          }
        }
        t.frame({
          say: L(
            `${v} chưa tới: \`dist[${v}] = ${d} + 1 = ${d + 1}\`, đưa vào cuối queue.`,
            `${v} is not reached yet: \`dist[${v}] = ${d} + 1 = ${d + 1}\`, add it to the back of the queue.`
          ),
          lines: [9, 11, 12],
          views: draw(u, [u, v], v),
          predict: order,
        })
      }
      done.add(u)
    }

    const unreached = dist.flatMap((d, v) => (d === -1 ? [v] : []))
    t.frame({
      say: L(
        `Queue rỗng: trả về \`dist = [${list(dist)}]\`.` +
          (unreached.length
            ? ` ${list(unreached)} vẫn là -1: không có đường từ ${start}.`
            : ` Số dưới mỗi node là số edge ít nhất từ ${start}.`),
        `The queue is empty: return \`dist = [${list(dist)}]\`.` +
          (unreached.length
            ? ` ${list(unreached)} stay -1: there is no path from ${start}.`
            : ` The number under each node is the fewest edges from ${start}.`)
      ),
      lines: [15],
      views: draw(),
    })
  },
}
