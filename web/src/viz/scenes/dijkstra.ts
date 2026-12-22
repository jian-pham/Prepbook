import type { Predict, Scene, Tone, View } from "../types"
import { graphView, pairKey } from "./graph-bfs"
import {
  adjacency,
  checkEdges,
  checkStart,
  formatEdges,
  nodeCount,
  parseEdges,
  type Edge,
} from "./graph-input"
import { L, list, opt } from "./helpers"

const CODE_VI = `// g.get(u) = danh sách {v, w}; mọi w >= 0
int[] dijkstra(int n, List<List<int[]>> g, int src) {
    int[] dist = new int[n];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[src] = 0;
    // heap chứa {distance, node}, nhỏ nhất ra trước
    PriorityQueue<int[]> pq =
        new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
    pq.offer(new int[]{0, src});
    while (!pq.isEmpty()) {
        int[] cur = pq.poll();
        int d = cur[0], u = cur[1];
        if (d > dist[u]) continue;         // bản ghi cũ: bỏ qua
        for (int[] e : g.get(u)) {         // relax edge u -> e[0]
            int nd = d + e[1];
            if (nd < dist[e[0]]) {
                dist[e[0]] = nd;
                pq.offer(new int[]{nd, e[0]});
            }
        }
    }
    return dist;                           // MAX_VALUE = không tới
}`

const CODE_EN = `// g.get(u) = list of {v, w}; every w >= 0
int[] dijkstra(int n, List<List<int[]>> g, int src) {
    int[] dist = new int[n];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[src] = 0;
    // the heap holds {distance, node}, smallest out first
    PriorityQueue<int[]> pq =
        new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
    pq.offer(new int[]{0, src});
    while (!pq.isEmpty()) {
        int[] cur = pq.poll();
        int d = cur[0], u = cur[1];
        if (d > dist[u]) continue;         // an old entry: skip it
        for (int[] e : g.get(u)) {         // relax edge u -> e[0]
            int nd = d + e[1];
            if (nd < dist[e[0]]) {
                dist[e[0]] = nd;
                pq.offer(new int[]{nd, e[0]});
            }
        }
    }
    return dist;                           // MAX_VALUE = not reached
}`

interface Entry {
  d: number
  u: number
  /** Push order: breaks ties, and keys the item so push and poll animate it */
  seq: number
}

const show = (d: number) => (d === Infinity ? "∞" : d)

/** Dijkstra with a min-heap: the closest node not settled yet comes out first */
export const dijkstra: Scene<Edge[], { start: number }> = {
  id: "dijkstra",
  title: L("Dijkstra: shortest path với min-heap", "Dijkstra: shortest paths with a min-heap"),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { start: { default: 0, min: 0, max: 9 } },
  input: {
    default: "0-1:4 0-2:1 2-1:2 1-3:1 2-3:5",
    hint: L(
      "các edge undirected có weight `u-v:w`, cách nhau bằng dấu cách: `0-1:4 0-2:1`. Node 0–9, weight 0–999",
      "undirected weighted edges `u-v:w` separated by spaces: `0-1:4 0-2:1`. Nodes 0–9, weights 0–999"
    ),
    parse: (text) => parseEdges(text, "weighted"),
    validate: (edges, { start }) => checkEdges(edges, "weighted") ?? checkStart(edges, start),
    format: (edges) => formatEdges(edges, "weighted"),
  },
  trace(edges, t, { start }) {
    const n = nodeCount(edges)
    const g = adjacency(n, edges, false)
    const dist: number[] = Array.from({ length: n }, () => Infinity)
    const prev: number[] = Array.from({ length: n }, () => -1)
    const settled = new Set<number>()
    let heap: Entry[] = []
    let seq = 0
    let askedMin = false
    let askedImprove = false
    let askedStale = false

    const push = (d: number, u: number) => {
      heap.push({ d, u, seq: seq++ })
      heap.sort((a, b) => a.d - b.d || a.seq - b.seq)
    }

    const draw = (u?: number, walk?: [number, number], fresh?: number, stale?: Entry): View[] => {
      const tones: Record<number, Tone> = {}
      for (const v of settled) tones[v] = "ok"
      for (const e of heap) if (!settled.has(e.u) && e.d === dist[e.u]) tones[e.u] = "link"
      if (u !== undefined) tones[u] = stale ? "neutral" : "warn"
      const edgeTones: Record<string, Tone> = {}
      for (let v = 0; v < n; v++) if (prev[v]! >= 0) edgeTones[pairKey(prev[v]!, v)] = "link"
      if (walk) edgeTones[pairKey(...walk)] = "warn"
      const badges: Record<number, string | number> = {}
      dist.forEach((d, v) => (badges[v] = show(d)))
      return [
        graphView(n, edges, {
          label: L(
            "graph, số trên edge là weight, số dưới node là dist",
            "graph, the number on an edge is its weight, under a node its dist"
          ),
          roots: [start],
          tones,
          edgeTones,
          badges,
          badgeTone: fresh === undefined ? {} : { [fresh]: "ok" },
          visited: dist.flatMap((d, v) => (d < Infinity ? [v] : [])),
          current: u,
        }),
        {
          kind: "queue",
          id: "pq",
          label: L("pq, nhỏ nhất ở đầu", "pq, smallest at the front"),
          items: heap.map((e) => ({
            id: String(e.seq),
            value: `{${e.d}, ${e.u}}`,
            tone:
              e.u === fresh && e.d === dist[e.u] ? "ok" : e.d > dist[e.u]! ? "neutral" : undefined,
          })),
        },
        {
          kind: "array",
          id: "dist",
          label: "dist",
          values: dist.map(show),
          tones: {
            ...(u !== undefined && !stale ? { [u]: "warn" as const } : {}),
            ...(fresh !== undefined ? { [fresh]: "ok" as const } : {}),
          },
        },
      ]
    }

    /** Asked on the last frame before a poll: the heap holds an older but larger entry */
    const minQuestion = (): Predict | undefined => {
      if (askedMin || heap.length < 2) return undefined
      const first = heap.reduce((a, b) => (b.seq < a.seq ? b : a))
      const min = heap[0]!
      if (first === min || first.d === min.d) return undefined
      askedMin = true
      const name = (e: Entry) => `{${e.d}, ${e.u}}`
      return {
        ask: L(
          `pq đang có ${list(heap.map(name))}; ${name(first)} vào trước. Vòng lặp sau lấy ra cái nào?`,
          `pq holds ${list(heap.map(name))}; ${name(first)} went in first. Which one does the next loop take out?`
        ),
        options: [opt(`s${first.seq}`, name(first)), opt(`s${min.seq}`, name(min))],
        answer: `s${min.seq}`,
        why: L(
          `PriorityQueue không phải FIFO: nó luôn trả về \`distance\` nhỏ nhất, ${name(min)}. Node gần nhất chưa chốt ra trước, nên khi ra nó không thể được rút ngắn nữa (mọi weight ≥ 0).`,
          `A PriorityQueue is not FIFO: it always returns the smallest \`distance\`, ${name(min)}. The closest unsettled node comes out first, so it cannot get any shorter later (every weight is ≥ 0).`
        ),
      }
    }

    dist[start] = 0
    push(0, start)
    t.frame({
      say: L(
        `\`dist\` = ∞ (\`MAX_VALUE\`) cho mọi node, \`dist[${start}] = 0\`. Đưa {0, ${start}} vào pq.`,
        `\`dist\` = ∞ (\`MAX_VALUE\`) for every node, \`dist[${start}] = 0\`. Put {0, ${start}} in pq.`
      ),
      lines: [3, 4, 5, 7, 8, 9],
      views: draw(undefined, undefined, start),
    })

    while (heap.length > 0) {
      const cur = heap[0]!
      heap = heap.slice(1)
      const { d, u } = cur
      if (d > dist[u]!) {
        let predict: Predict | undefined
        if (!askedStale) {
          askedStale = true
          predict = {
            ask: L(
              `Lấy {${d}, ${u}} ra, nhưng \`dist[${u}]\` đã là ${dist[u]} < ${d}. Làm gì tiếp?`,
              `{${d}, ${u}} comes out, but \`dist[${u}]\` is already ${dist[u]} < ${d}. What next?`
            ),
            options: [
              opt("relax", L(`Relax lại các edge của ${u}`, `Relax ${u}'s edges again`)),
              opt("skip", L("Bỏ qua: bản ghi cũ", "Skip it: an old entry")),
            ],
            answer: "skip",
            why: L(
              `{${d}, ${u}} được đẩy vào trước khi tìm ra đường ngắn hơn tới ${u}. ${u} đã ra với \`dist ${dist[u]}\` và đã relax các edge của nó; relax lại với ${d} lớn hơn không cải thiện được gì. Java không xoá được phần tử giữa heap, nên bỏ qua lúc lấy ra.`,
              `{${d}, ${u}} was pushed before a shorter path to ${u} was found. ${u} already came out with \`dist ${dist[u]}\` and relaxed its edges; relaxing again with the larger ${d} improves nothing. Java cannot delete from the middle of a heap, so the old entry is skipped when it comes out.`
            ),
          }
        }
        t.frame({
          say: L(
            `Lấy {${d}, ${u}} ra: \`d = ${d} > dist[${u}] = ${dist[u]}\`.`,
            `Take {${d}, ${u}} out: \`d = ${d} > dist[${u}] = ${dist[u]}\`.`
          ),
          lines: [10, 11, 12],
          views: draw(u, undefined, undefined, cur),
          predict,
        })
        t.frame({
          say: L(`Bản ghi cũ: bỏ qua, \`continue\`.`, `An old entry: skip it, \`continue\`.`),
          lines: [13],
          views: draw(u, undefined, undefined, cur),
        })
        continue
      }
      settled.add(u)
      let predict: Predict | undefined
      const better = g[u]!.find((e) => dist[e.v]! < Infinity && d + e.w! < dist[e.v]!)
      if (!askedImprove && better) {
        askedImprove = true
        const v = better.v
        predict = {
          ask: L(
            `\`dist[${v}]\` đang là ${dist[v]}. Đi qua ${u}: ${d} + ${better.w} = ${d + better.w!}. Relax xong, \`dist[${v}]\` là bao nhiêu?`,
            `\`dist[${v}]\` is ${dist[v]} now. Through ${u}: ${d} + ${better.w} = ${d + better.w!}. After relaxing, what is \`dist[${v}]\`?`
          ),
          options: [opt(dist[v]!), opt(d + better.w!)],
          answer: String(d + better.w!),
          why: L(
            `Dijkstra không giữ con số tìm thấy đầu tiên như BFS: \`nd = ${d + better.w!} < dist[${v}] = ${dist[v]}\` thì ghi đè và đẩy {${d + better.w!}, ${v}} vào pq. Đường qua ${u} nhiều edge hơn nhưng tổng weight nhỏ hơn.`,
            `Dijkstra does not keep the first number found the way BFS does: \`nd = ${d + better.w!} < dist[${v}] = ${dist[v]}\`, so it overwrites it and pushes {${d + better.w!}, ${v}}. The path through ${u} has more edges but less total weight.`
          ),
        }
      }
      t.frame({
        say: L(
          `Lấy {${d}, ${u}} ra: \`d = dist[${u}] = ${d}\`, nhỏ nhất trong pq. ${u} đã chốt; relax các edge của nó.`,
          `Take {${d}, ${u}} out: \`d = dist[${u}] = ${d}\`, the smallest in pq. ${u} is settled; relax its edges.`
        ),
        lines: [10, 11, 12, 13],
        views: draw(u),
        predict,
      })
      for (const { v, w } of g[u]!) {
        const nd = d + w!
        const old = dist[v]!
        if (nd < old) {
          dist[v] = nd
          prev[v] = u
          push(nd, v)
        }
        const last = g[u]!.at(-1)!.v === v
        t.frame({
          say:
            nd < old
              ? L(
                  `Edge ${u}-${v} (weight ${w}): \`nd = ${d} + ${w} = ${nd} < ${show(old)}\`. \`dist[${v}] = ${nd}\`, đẩy {${nd}, ${v}} vào pq.`,
                  `Edge ${u}-${v} (weight ${w}): \`nd = ${d} + ${w} = ${nd} < ${show(old)}\`. \`dist[${v}] = ${nd}\`, push {${nd}, ${v}}.`
                )
              : L(
                  `Edge ${u}-${v} (weight ${w}): \`nd = ${d} + ${w} = ${nd} ≥ dist[${v}] = ${old}\`: không ngắn hơn, bỏ qua.`,
                  `Edge ${u}-${v} (weight ${w}): \`nd = ${d} + ${w} = ${nd} ≥ dist[${v}] = ${old}\`: not shorter, skip.`
                ),
          lines: nd < old ? [14, 15, 16, 17, 18] : [14, 15, 16],
          views: draw(u, [u, v], nd < old ? v : undefined),
          predict: last ? minQuestion() : undefined,
        })
      }
    }

    const unreached = dist.flatMap((d, v) => (d === Infinity ? [v] : []))
    t.frame({
      say: L(
        `pq rỗng: trả về \`dist = [${list(dist.map(show))}]\`.` +
          (unreached.length ? ` ${list(unreached)} không tới được từ ${start}.` : ""),
        `pq is empty: return \`dist = [${list(dist.map(show))}]\`.` +
          (unreached.length ? ` ${list(unreached)} cannot be reached from ${start}.` : "")
      ),
      lines: [22],
      views: draw(),
    })
  },
}
