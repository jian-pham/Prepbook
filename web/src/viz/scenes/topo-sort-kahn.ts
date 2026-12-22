import type { GraphViewData, Predict, Scene, Tone, View } from "../types"
import { adjacency, checkEdges, formatEdges, nodeCount, parseEdges, type Edge } from "./graph-input"
import { L, distinct, list, opt } from "./helpers"

const CODE_VI = `int[] topoSort(int n, int[][] edges) {        // edge {u, v}: u trước v
    List<List<Integer>> g = new ArrayList<>();
    for (int i = 0; i < n; i++) g.add(new ArrayList<>());
    int[] indegree = new int[n];
    for (int[] e : edges) {
        g.get(e[0]).add(e[1]);                 // edge u -> v
        indegree[e[1]]++;                      // v chờ thêm một node
    }
    Deque<Integer> queue = new ArrayDeque<>();
    for (int i = 0; i < n; i++)
        if (indegree[i] == 0) queue.offer(i);  // không chờ ai
    int[] order = new int[n];
    int taken = 0;
    while (!queue.isEmpty()) {
        int u = queue.poll();
        order[taken++] = u;
        for (int v : g.get(u))
            if (--indegree[v] == 0) queue.offer(v); // hết chờ
    }
    return taken == n ? order : new int[0];     // thiếu: có cycle
}`

const CODE_EN = `int[] topoSort(int n, int[][] edges) {        // edge {u, v}: u before v
    List<List<Integer>> g = new ArrayList<>();
    for (int i = 0; i < n; i++) g.add(new ArrayList<>());
    int[] indegree = new int[n];
    for (int[] e : edges) {
        g.get(e[0]).add(e[1]);                 // edge u -> v
        indegree[e[1]]++;                      // v waits for one more node
    }
    Deque<Integer> queue = new ArrayDeque<>();
    for (int i = 0; i < n; i++)
        if (indegree[i] == 0) queue.offer(i);  // waits for nobody
    int[] order = new int[n];
    int taken = 0;
    while (!queue.isEmpty()) {
        int u = queue.poll();
        order[taken++] = u;
        for (int v : g.get(u))
            if (--indegree[v] == 0) queue.offer(v); // done waiting
    }
    return taken == n ? order : new int[0];     // short: a cycle
}`

/** Kahn's algorithm: take a node nobody waits on, then cross its edges off */
export const topoSortKahn: Scene<Edge[]> = {
  id: "topo-sort-kahn",
  title: L("Topological sort: thuật toán Kahn", "Topological sort: Kahn's algorithm"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "0>1 0>2 1>3 2>3",
    hint: L(
      "các edge directed `u>v` (u phải đứng trước v), cách nhau bằng dấu cách: `0>1 1>2`. Node đánh số 0–9",
      "directed edges `u>v` (u must come before v) separated by spaces: `0>1 1>2`. Nodes are numbered 0–9"
    ),
    parse: (text) => parseEdges(text, "directed"),
    validate: (edges) => checkEdges(edges, "directed"),
    format: (edges) => formatEdges(edges, "directed"),
  },
  trace(edges, t) {
    const n = nodeCount(edges)
    const g = adjacency(n, edges, true)
    const indegree: number[] = Array.from({ length: n }, () => 0)
    const taken = new Set<number>()
    const order: number[] = []
    let queue: number[] = []
    let counted = false

    const draw = (
      u?: number,
      walk?: [number, number],
      extra: Record<number, Tone> = {}
    ): View[] => {
      const tones: Record<number, Tone> = {}
      for (const v of taken) tones[v] = "ok"
      for (const v of queue) tones[v] = "link"
      if (u !== undefined) tones[u] = "warn"
      Object.assign(tones, extra)
      const graph: GraphViewData = {
        kind: "graph",
        id: "graph",
        label: counted
          ? L("graph, số dưới node là indegree", "graph, the number under a node is its indegree")
          : "graph",
        directed: true,
        layout: "layers",
        nodes: Array.from({ length: n }, (_, i) => ({
          id: String(i),
          label: i,
          tone: tones[i],
          badge: counted ? indegree[i] : undefined,
          badgeTone: walk && walk[1] === i ? "warn" : undefined,
        })),
        edges: edges.map((e) => ({
          from: String(e.u),
          to: String(e.v),
          tone: walk && walk[0] === e.u && walk[1] === e.v ? "warn" : undefined,
          dim: taken.has(e.u) && !(walk && walk[0] === e.u && walk[1] === e.v),
        })),
        current: u === undefined ? undefined : String(u),
      }
      return [
        graph,
        {
          kind: "queue",
          id: "queue",
          label: "queue",
          items: queue.map((v) => ({ id: String(v), value: v })),
        },
        {
          kind: "array",
          id: "order",
          label: "order",
          values: Array.from({ length: n }, (_, i) => order[i] ?? ""),
          pointers: [{ name: "taken", index: order.length, side: "below" }],
          tones: Object.fromEntries(order.map((_, i) => [i, "ok" as const])),
        },
      ]
    }

    for (const e of edges) indegree[e.v]!++
    // The node most edges point at: its in-degree is the one worth guessing
    const most = indegree.indexOf(Math.max(...indegree))
    const into = edges.filter((e) => e.v === most).map((e) => e.u)
    t.frame({
      say: L(
        `Dựng adjacency list: mỗi edge \`u>v\` thêm v vào danh sách của u (${n} node, ${edges.length} edge).`,
        `Build the adjacency list: each edge \`u>v\` adds v to u's list (${n} nodes, ${edges.length} edges).`
      ),
      lines: [2, 3, 5, 6],
      views: draw(),
      predict: {
        ask: L(
          `\`indegree[${most}]\` (số edge đi VÀO ${most}) là bao nhiêu?`,
          `What is \`indegree[${most}]\` (the number of edges INTO ${most})?`
        ),
        options: distinct([
          opt(Math.max(0, indegree[most]! - 1)),
          opt(indegree[most]!),
          opt(indegree[most]! + 1),
        ]),
        answer: String(indegree[most]),
        why: L(
          `Các edge vào ${most} đến từ ${list(into)}: ${most} phải chờ ${into.length} node đó xong mới được lấy. Edge đi RA khỏi ${most} không tính.`,
          `The edges into ${most} come from ${list(into)}: ${most} has to wait for those ${into.length} nodes. Edges going OUT of ${most} do not count.`
        ),
      },
    })
    counted = true
    t.frame({
      say: L(
        `\`indegree\` = [${list(indegree)}]: số node mỗi node còn phải chờ.`,
        `\`indegree\` = [${list(indegree)}]: how many nodes each node still waits for.`
      ),
      lines: [4, 7],
      views: draw(),
    })

    for (let i = 0; i < n; i++) if (indegree[i] === 0) queue.push(i)
    t.frame({
      say: L(
        `Node có indegree 0 không phải chờ ai: đưa ${list(queue)} vào queue.`,
        `Nodes with indegree 0 wait for nobody: put ${list(queue)} in the queue.`
      ),
      lines: [9, 10, 11],
      views: draw(),
    })

    let askedWait = false
    while (queue.length > 0) {
      const u = queue[0]!
      queue = queue.slice(1)
      order.push(u)
      taken.add(u)
      let predict: Predict | undefined
      const waiting = g[u]!.find((e) => indegree[e.v]! >= 2)?.v
      if (!askedWait && waiting !== undefined) {
        askedWait = true
        predict = {
          ask: L(
            `Lấy ${u}. Edge ${u}→${waiting} sẽ làm \`indegree[${waiting}]\` giảm từ ${indegree[waiting]} còn ${indegree[waiting]! - 1}. ${waiting} vào queue lúc đó chưa?`,
            `Take ${u}. Edge ${u}→${waiting} will drop \`indegree[${waiting}]\` from ${indegree[waiting]} to ${indegree[waiting]! - 1}. Does ${waiting} go into the queue then?`
          ),
          options: [
            opt("yes", L("Có: một node trước nó đã xong", "Yes: a node before it is done")),
            opt("no", L("Chưa: nó còn chờ node khác", "Not yet: it still waits for another")),
          ],
          answer: "no",
          why: L(
            `${waiting} chỉ vào queue khi indegree về 0, tức mọi node phải đứng trước nó đã nằm trong order. Còn ${indegree[waiting]! - 1} node chưa xong.`,
            `${waiting} goes in only when its indegree reaches 0, when every node that must come before it is already in order. ${indegree[waiting]! - 1} of them are not done yet.`
          ),
        }
      }
      t.frame({
        say: L(
          `Lấy ${u} ở đầu queue, ghi vào \`order[${order.length - 1}]\`.` +
            (g[u]!.length ? ` Gạch các edge đi ra: ${list(g[u]!.map((e) => `${u}→${e.v}`))}.` : ""),
          `Take ${u} from the front of the queue, write it to \`order[${order.length - 1}]\`.` +
            (g[u]!.length
              ? ` Cross off its outgoing edges: ${list(g[u]!.map((e) => `${u}→${e.v}`))}.`
              : "")
        ),
        lines: [14, 15, 16],
        views: draw(u),
        predict,
      })
      for (const { v } of g[u]!) {
        indegree[v]!--
        const free = indegree[v] === 0
        if (free) queue.push(v)
        t.frame({
          say: free
            ? L(
                `\`indegree[${v}]\` về 0: ${v} hết chờ, vào queue.`,
                `\`indegree[${v}]\` reaches 0: ${v} is done waiting, into the queue.`
              )
            : L(
                `\`indegree[${v}]\` còn ${indegree[v]}: ${v} vẫn chờ.`,
                `\`indegree[${v}]\` is now ${indegree[v]}: ${v} still waits.`
              ),
          lines: [17, 18],
          views: draw(u, [u, v]),
        })
      }
    }

    const left = Array.from({ length: n }, (_, i) => i).filter((i) => !taken.has(i))
    if (left.length === 0) {
      t.frame({
        say: L(
          `Queue rỗng, \`taken = ${n} = n\`: thứ tự [${list(order)}]. Mọi edge \`u>v\` có u đứng trước v.`,
          `The queue is empty, \`taken = ${n} = n\`: the order is [${list(order)}]. Every edge \`u>v\` has u before v.`
        ),
        lines: [20],
        views: draw(),
      })
      return
    }
    t.frame({
      say: L(
        `Queue rỗng nhưng \`taken = ${order.length} < n = ${n}\`: ${list(left)} chưa được lấy.`,
        `The queue is empty but \`taken = ${order.length} < n = ${n}\`: ${list(left)} were never taken.`
      ),
      lines: [14, 20],
      views: draw(),
      predict: {
        ask: L(
          `Còn ${list(left)} với indegree > 0, queue đã rỗng. Hàm trả về gì?`,
          `${list(left)} are left with indegree > 0 and the queue is empty. What does the method return?`
        ),
        options: [
          opt("partial", L("order, thiếu vài node", "order, missing some nodes")),
          opt("cycle", L("Mảng rỗng: graph có cycle", "An empty array: the graph has a cycle")),
        ],
        answer: "cycle",
        why: L(
          `Các node còn lại chờ lẫn nhau theo một vòng, nên không node nào về được indegree 0. Không có thứ tự nào hợp lệ: \`taken < n\` chính là dấu hiệu có cycle.`,
          `The nodes left wait on each other around a loop, so none of them ever reaches indegree 0. No valid order exists: \`taken < n\` is exactly how a cycle shows.`
        ),
      },
    })
    t.frame({
      say: L(
        `\`taken < n\`: trả về mảng rỗng. ${list(left)} nằm trên (hoặc sau) một cycle.`,
        `\`taken < n\`: return an empty array. ${list(left)} sit on (or after) a cycle.`
      ),
      lines: [20],
      views: draw(
        undefined,
        undefined,
        Object.fromEntries(left.map((v) => [v, "danger" as const]))
      ),
    })
  },
}
