import type { GraphViewData, Predict, Scene, Tone, View } from "../types"
import { L, distinct, list, opt } from "./helpers"

const CODE_VI = `class DSU {
    int[] parent, size;
    int count;                              // số nhóm hiện tại
    DSU(int n) {
        parent = new int[n];
        size = new int[n];
        count = n;
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    }
    int find(int x) {                       // đi lên tới root
        if (parent[x] != x)
            parent[x] = find(parent[x]);    // path compression
        return parent[x];
    }
    boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;         // đã cùng nhóm
        if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra;                    // tree nhỏ dưới tree lớn
        size[ra] += size[rb];
        count--;
        return true;
    }
}`

const CODE_EN = `class DSU {
    int[] parent, size;
    int count;                              // groups right now
    DSU(int n) {
        parent = new int[n];
        size = new int[n];
        count = n;
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    }
    int find(int x) {                       // walk up to the root
        if (parent[x] != x)
            parent[x] = find(parent[x]);    // path compression
        return parent[x];
    }
    boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;         // same group already
        if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra;                    // small tree under big tree
        size[ra] += size[rb];
        count--;
        return true;
    }
}`

interface Ops {
  unions: [number, number][]
  /** Pairs typed as `a?b`; when there are none the scene picks two itself */
  queries: [number, number][]
}

/** Union-Find with union by size and path compression: unions, then connected(a, b) queries */
export const unionFind: Scene<Ops> = {
  id: "union-find",
  title: L(
    "Union-Find: union by size và path compression",
    "Union-Find: union by size and path compression"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "0-1 2-3 1-3 4-5",
    hint: L(
      "các cặp union `a-b` cách nhau bằng dấu cách: `0-1 2-3 1-3`; thêm `a?b` để hỏi a, b có cùng nhóm không. Node đánh số 0–9",
      "union pairs `a-b` separated by spaces: `0-1 2-3 1-3`; add `a?b` to ask whether a and b are in one group. Nodes are numbered 0–9"
    ),
    parse: (text) => {
      const parts = text.split(/[\s,;]+/).filter(Boolean)
      const ops: Ops = { unions: [], queries: [] }
      for (const part of parts) {
        const match = /^(\d{1,2})([-?])(\d{1,2})$/.exec(part)
        if (!match) return null
        const pair: [number, number] = [Number(match[1]), Number(match[3])]
        if (match[2] === "-") ops.unions.push(pair)
        else ops.queries.push(pair)
      }
      return ops.unions.length > 0 ? ops : null
    },
    validate: ({ unions, queries }) => {
      const all = [...unions, ...queries].flat()
      if (all.some((x) => x > 9)) {
        return L("Node đánh số từ 0 đến 9.", "Nodes are numbered 0 to 9.")
      }
      if (unions.length > 10 || queries.length > 4) {
        return L(
          "Tối đa 10 union và 4 câu hỏi `a?b`, để animation còn dễ theo dõi.",
          "At most 10 unions and 4 `a?b` questions, so the animation stays easy to follow."
        )
      }
      if ([...unions, ...queries].some(([a, b]) => a === b)) {
        return L("Hai node của một cặp phải khác nhau.", "The two nodes of a pair must differ.")
      }
      return null
    },
    format: ({ unions, queries }) =>
      [...unions.map(([a, b]) => `${a}-${b}`), ...queries.map(([a, b]) => `${a}?${b}`)].join(" "),
  },
  trace({ unions, queries }, t) {
    const n = Math.max(...[...unions, ...queries].flat()) + 1
    const parent = Array.from({ length: n }, (_, i) => i)
    const size: number[] = Array.from({ length: n }, () => 1)
    let count = n
    let askedLink = false
    let askedCompress = false

    /** The nodes from x up to its root, without changing anything */
    const pathOf = (x: number) => {
      const path = [x]
      while (parent[path.at(-1)!] !== path.at(-1)) path.push(parent[path.at(-1)!]!)
      return path
    }
    /** find with path compression; the nodes whose parent it changed */
    const find = (x: number) => {
      const path = pathOf(x)
      const root = path.at(-1)!
      const moved = path.filter((v) => v !== root && parent[v] !== root)
      for (const v of path) parent[v] = root
      return { root, moved }
    }

    const draw = (
      opts: {
        tones?: Record<number, Tone>
        current?: number
        changed?: number[]
        vars?: { name: string; value: number | string | boolean }[]
      } = {}
    ): View[] => {
      const tones = opts.tones ?? {}
      const graph: GraphViewData = {
        kind: "graph",
        id: "forest",
        label: L(
          "forest: mũi tên chỉ lên parent, số dưới root là size",
          "forest: arrows point to the parent, the number under a root is its size"
        ),
        directed: true,
        layout: "forest",
        nodes: parent.map((p, i) => ({
          id: String(i),
          label: i,
          tone: tones[i],
          badge: p === i ? size[i] : undefined,
        })),
        edges: parent.flatMap((p, i) =>
          p === i
            ? []
            : [
                {
                  from: String(i),
                  to: String(p),
                  tone: opts.changed?.includes(i) ? ("ok" as const) : undefined,
                },
              ]
        ),
        current: opts.current === undefined ? undefined : String(opts.current),
      }
      const arrayTones: Record<number, Tone> = { ...tones }
      for (const i of opts.changed ?? []) arrayTones[i] = "ok"
      return [
        graph,
        { kind: "array", id: "parent", label: "parent", values: [...parent], tones: arrayTones },
        {
          kind: "vars",
          id: "vars",
          vars: [{ name: "count", value: count }, ...(opts.vars ?? [])],
        },
      ]
    }

    t.frame({
      say: L(
        `${n} node, mỗi node là một nhóm riêng: \`parent[i] = i\` (tự là root), \`size[i] = 1\`, \`count = ${n}\`.`,
        `${n} nodes, each its own group: \`parent[i] = i\` (its own root), \`size[i] = 1\`, \`count = ${n}\`.`
      ),
      lines: [4, 5, 6, 7, 8],
      views: draw(),
    })

    /** " Path compression: parent[3] = 0." for the finds that moved a node, "" otherwise */
    const compressed = (...finds: { root: number; moved: number[] }[]) => {
      const moves = finds.flatMap((f) => f.moved.map((v) => `\`parent[${v}] = ${f.root}\``))
      return moves.length ? ` Path compression: ${list(moves)}.` : ""
    }

    for (const [a, b] of unions) {
      const pathA = pathOf(a)
      const pathB = pathOf(b)
      const fa = find(a)
      const fb = find(b)
      let ra = fa.root
      let rb = fb.root
      const tones: Record<number, Tone> = {}
      for (const v of [...pathA, ...pathB]) tones[v] = "warn"
      tones[ra] = "link"
      tones[rb] = "link"
      const moves = compressed(fa, fb)
      if (ra !== rb && size[ra]! < size[rb]!) [ra, rb] = [rb, ra]
      let predict: Predict | undefined
      if (!askedLink && fa.root !== fb.root && (a !== fa.root || b !== fb.root)) {
        askedLink = true
        predict = {
          ask: L(
            `\`find(${a}) = ${fa.root}\`, \`find(${b}) = ${fb.root}\`, \`size[${fa.root}] = ${size[fa.root]}\`, \`size[${fb.root}] = ${size[fb.root]}\`. union nối thế nào?`,
            `\`find(${a}) = ${fa.root}\`, \`find(${b}) = ${fb.root}\`, \`size[${fa.root}] = ${size[fa.root]}\`, \`size[${fb.root}] = ${size[fb.root]}\`. How does union link them?`
          ),
          options: distinct([
            opt(`n${b}`, `parent[${b}] = ${a}`),
            opt(`r${rb}`, `parent[${rb}] = ${ra}`),
            opt(`r${ra}`, `parent[${ra}] = ${rb}`),
          ]),
          answer: `r${rb}`,
          why: L(
            `union nối hai **root**, không nối hai node: \`parent[${rb}] = ${ra}\` gắn cả tree của ${rb} vào ${ra}. Tree nhỏ hơn (hoặc bằng) nằm dưới, nên tree chỉ cao thêm khi hai tree bằng size: độ cao không quá log n.` +
              (b !== fb.root
                ? ` Viết \`parent[${b}] = ${a}\` thì ${b} rời khỏi tree cũ và bỏ lại phần còn lại.`
                : ""),
            `union links two **roots**, not two nodes: \`parent[${rb}] = ${ra}\` hangs the whole tree of ${rb} under ${ra}. The smaller (or equal) tree goes below, so a tree only gets taller when both have the same size: the height stays within log n.` +
              (b !== fb.root
                ? ` Writing \`parent[${b}] = ${a}\` would pull ${b} out of its tree and leave the rest behind.`
                : "")
          ),
        }
      }
      t.frame({
        say: L(
          `union(${a}, ${b}): \`find(${a}) = ${fa.root}\`, \`find(${b}) = ${fb.root}\`.${moves}`,
          `union(${a}, ${b}): \`find(${a}) = ${fa.root}\`, \`find(${b}) = ${fb.root}\`.${moves}`
        ),
        lines: [15, 16],
        views: draw({
          tones,
          changed: [...fa.moved, ...fb.moved],
          vars: [
            { name: "ra", value: fa.root },
            { name: "rb", value: fb.root },
          ],
        }),
        predict,
      })
      if (ra === rb) {
        t.frame({
          say: L(
            `\`ra == rb = ${ra}\`: ${a} và ${b} đã cùng nhóm, return false. \`count\` giữ nguyên.`,
            `\`ra == rb = ${ra}\`: ${a} and ${b} are in one group already, return false. \`count\` stays.`
          ),
          lines: [17],
          views: draw({ tones: { [ra]: "link" } }),
        })
        continue
      }
      parent[rb] = ra
      size[ra]! += size[rb]!
      count--
      const swapped = ra !== fa.root
      t.frame({
        say: L(
          (swapped
            ? `\`size[${fa.root}] < size[${fb.root}]\`: đổi chỗ, \`ra = ${ra}\`. `
            : `\`size[${ra}] ≥ size[${rb}]\`. `) +
            `\`parent[${rb}] = ${ra}\`: tree của ${rb} vào dưới ${ra}. \`size[${ra}] = ${size[ra]}\`, \`count = ${count}\`.`,
          (swapped
            ? `\`size[${fa.root}] < size[${fb.root}]\`: swap, \`ra = ${ra}\`. `
            : `\`size[${ra}] ≥ size[${rb}]\`. `) +
            `\`parent[${rb}] = ${ra}\`: ${rb}'s tree goes under ${ra}. \`size[${ra}] = ${size[ra]}\`, \`count = ${count}\`.`
        ),
        lines: [18, 19, 20, 21, 22],
        views: draw({
          tones: { [ra]: "link" },
          changed: [rb],
          vars: [
            { name: "ra", value: ra },
            { name: "rb", value: rb },
          ],
        }),
      })
    }

    // No question typed: ask about the deepest node (path compression shows), then two groups
    let asks = queries
    if (asks.length === 0) {
      const depth = (x: number) => pathOf(x).length - 1
      const deepest = parent.reduce((best, _, x) => (depth(x) > depth(best) ? x : best), 0)
      const root = pathOf(deepest).at(-1)!
      const mate = parent.findIndex((_, x) => x !== deepest && pathOf(x).at(-1) === root)
      const other = parent.findIndex((_, x) => pathOf(x).at(-1) !== pathOf(0).at(-1))
      asks = [
        ...(mate >= 0 ? [[deepest, mate] as [number, number]] : []),
        ...(other >= 0 ? [[0, other] as [number, number]] : []),
      ]
    }

    for (const [a, b] of asks) {
      const pathA = pathOf(a)
      const pathB = pathOf(b)
      const tones: Record<number, Tone> = {}
      for (const v of [...pathA, ...pathB]) tones[v] = "warn"
      let predict: Predict | undefined
      const long = [pathA, pathB].find((p) => p.length >= 3)
      if (!askedCompress && long) {
        askedCompress = true
        const [x, p] = long as [number, number]
        const root = long.at(-1)!
        predict = {
          ask: L(
            `find(${x}) đi ${long.join(" → ")}. Sau lời gọi này, \`parent[${x}]\` là bao nhiêu?`,
            `find(${x}) walks ${long.join(" → ")}. After this call, what is \`parent[${x}]\`?`
          ),
          options: [opt(p), opt(root)],
          answer: String(root),
          why: L(
            `\`parent[x] = find(parent[x])\` gán kết quả của lời gọi đệ quy, tức chính root ${root}, cho mọi node trên đường đi. Lần find(${x}) sau chỉ cần một bước.`,
            `\`parent[x] = find(parent[x])\` stores what the recursive call returns, the root ${root} itself, in every node on the way. The next find(${x}) takes one step.`
          ),
        }
      }
      const show = (path: number[]) => path.join(" → ")
      t.frame({
        say: L(
          `Hỏi ${a} và ${b} có cùng nhóm không: find(${a}) đi ${show(pathA)}, find(${b}) đi ${show(pathB)}.`,
          `Are ${a} and ${b} in one group? find(${a}) walks ${show(pathA)}, find(${b}) walks ${show(pathB)}.`
        ),
        lines: [10, 11, 12],
        views: draw({ tones, current: a }),
        predict,
      })
      const fa = find(a)
      const fb = find(b)
      const moved = [...fa.moved, ...fb.moved]
      const same = fa.root === fb.root
      const moves = compressed(fa, fb)
      t.frame({
        say: L(
          `\`find(${a}) = ${fa.root}\`, \`find(${b}) = ${fb.root}\`: ` +
            (same ? `cùng root, cùng nhóm.` : `hai root khác nhau, khác nhóm.`) +
            moves,
          `\`find(${a}) = ${fa.root}\`, \`find(${b}) = ${fb.root}\`: ` +
            (same ? `the same root, one group.` : `two different roots, two groups.`) +
            moves
        ),
        lines: [12, 13],
        views: draw({
          tones: { [fa.root]: same ? "ok" : "link", [fb.root]: same ? "ok" : "link" },
          changed: moved,
        }),
      })
    }

    t.frame({
      say: L(
        `Còn \`count = ${count}\` nhóm, mỗi nhóm là một tree trong forest.`,
        `\`count = ${count}\` groups are left, one tree of the forest each.`
      ),
      lines: [3],
      views: draw(),
    })
  },
}
