import type { GraphViewData } from "../types"

// Where the nodes of a graph view sit, worked out from its nodes and edges only. No physics and
// no randomness: the same graph always gets the same picture, so a node keeps its place from
// one frame to the next and only what changed moves.

/** Node radius, px */
export const R = 16
const GAP_X = 60 // between node centres in a row
const GAP_Y = 74 // between rows: a node, its badge and room for the edges
const FOREST_GAP_X = 52
const PAD_X = 30
const PAD_TOP = 22
const PAD_BOTTOM = 34 // the badge under the bottom row

export interface Point {
  x: number
  y: number
}

export interface GraphLayout {
  pos: Map<string, Point>
  width: number
  height: number
}

type LayoutInput = Pick<GraphViewData, "nodes" | "edges" | "directed" | "layout" | "roots">

export function layoutGraph(data: LayoutInput): GraphLayout {
  if (data.nodes.length === 0) return { pos: new Map(), width: 2 * PAD_X, height: PAD_TOP }
  switch (data.layout ?? "circle") {
    case "layers":
      return layers(data)
    case "forest":
      return forest(data)
    case "circle":
      return circle(data)
  }
}

function circle({ nodes }: LayoutInput): GraphLayout {
  const n = nodes.length
  const r = n === 1 ? 0 : Math.max(56, (n * GAP_X) / (2 * Math.PI))
  const pos = new Map<string, Point>()
  nodes.forEach((node, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n
    pos.set(node.id, {
      x: PAD_X + r + r * Math.cos(angle),
      y: PAD_TOP + r + r * Math.sin(angle),
    })
  })
  return { pos, width: 2 * PAD_X + 2 * r, height: PAD_TOP + 2 * r + PAD_BOTTOM }
}

/** Node id → its neighbours, both ways, in edge order */
function neighbours({ nodes, edges }: LayoutInput) {
  const adj = new Map(nodes.map((node) => [node.id, [] as string[]]))
  for (const { from, to } of edges) {
    adj.get(from)?.push(to)
    adj.get(to)?.push(from)
  }
  return adj
}

/** Node id → depth, plus the order nodes were reached in */
function depths(data: LayoutInput): { depth: Map<string, number>; order: string[] } {
  const ids = data.nodes.map((node) => node.id)
  const known = new Set(ids)
  const depth = new Map<string, number>()
  const order: string[] = []
  if (data.directed) {
    // Longest path from a source (Kahn's order), so every edge points down the page
    const indegree = new Map(ids.map((id) => [id, 0]))
    const out = new Map(ids.map((id) => [id, [] as string[]]))
    for (const { from, to } of data.edges) {
      if (!known.has(from) || !known.has(to)) continue
      out.get(from)!.push(to)
      indegree.set(to, indegree.get(to)! + 1)
    }
    const queue = ids.filter((id) => indegree.get(id) === 0)
    for (const id of queue) depth.set(id, 0)
    while (queue.length > 0) {
      const u = queue.shift()!
      order.push(u)
      for (const v of out.get(u)!) {
        depth.set(v, Math.max(depth.get(v) ?? 0, depth.get(u)! + 1))
        indegree.set(v, indegree.get(v)! - 1)
        if (indegree.get(v) === 0) queue.push(v)
      }
    }
    // Nodes on a cycle never reach in-degree 0: one row below what points at them
    for (const id of ids) {
      if (order.includes(id)) continue
      const above = data.edges
        .filter((e) => e.to === id && order.includes(e.from))
        .map((e) => depth.get(e.from)! + 1)
      depth.set(id, Math.max(0, ...above))
      order.push(id)
    }
    return { depth, order }
  }
  const adj = neighbours(data)
  const bfs = (starts: string[]) => {
    const queue = starts.filter((id) => known.has(id) && !depth.has(id))
    for (const id of queue) depth.set(id, 0)
    while (queue.length > 0) {
      const u = queue.shift()!
      order.push(u)
      for (const v of adj.get(u)!) {
        if (depth.has(v)) continue
        depth.set(v, depth.get(u)! + 1)
        queue.push(v)
      }
    }
  }
  bfs(data.roots && data.roots.length > 0 ? data.roots : [ids[0]!])
  // Parts the roots cannot reach start again at the top
  for (const id of ids) if (!depth.has(id)) bfs([id])
  return { depth, order }
}

function layers(data: LayoutInput): GraphLayout {
  const { depth, order } = depths(data)
  const adj = neighbours(data)
  const rows: string[][] = []
  for (const id of order) (rows[depth.get(id)!] ??= []).push(id)
  // Each row sorted by where its neighbours sit in the row above, which keeps edges from crossing
  const rank = new Map<string, number>()
  rows.forEach((row, d) => {
    if (d > 0) {
      const centre = (id: string) => {
        const above = adj.get(id)!.flatMap((v) => (depth.get(v) === d - 1 ? [rank.get(v)!] : []))
        return above.length ? above.reduce((a, b) => a + b, 0) / above.length : Infinity
      }
      const keys = new Map(row.map((id) => [id, centre(id)]))
      row.sort((a, b) => keys.get(a)! - keys.get(b)! || order.indexOf(a) - order.indexOf(b))
    }
    // Ranks are centred, so a row of two sits under the middle of a row of three
    row.forEach((id, i) => rank.set(id, i - (row.length - 1) / 2))
  })
  const widest = Math.max(...rows.map((row) => row.length))
  const pos = new Map<string, Point>()
  for (const [d, row] of rows.entries()) {
    for (const id of row) {
      pos.set(id, {
        x: PAD_X + ((widest - 1) / 2 + rank.get(id)!) * GAP_X,
        y: PAD_TOP + R + d * GAP_Y,
      })
    }
  }
  return {
    pos,
    width: 2 * PAD_X + (widest - 1) * GAP_X,
    height: PAD_TOP + 2 * R + (rows.length - 1) * GAP_Y + PAD_BOTTOM,
  }
}

function forest({ nodes, edges }: LayoutInput): GraphLayout {
  const ids = nodes.map((node) => node.id)
  const known = new Set(ids)
  const parent = new Map<string, string>()
  for (const { from, to } of edges) {
    if (known.has(from) && known.has(to) && from !== to && !parent.has(from)) parent.set(from, to)
  }
  const children = new Map(ids.map((id) => [id, [] as string[]]))
  for (const id of ids) {
    const p = parent.get(id)
    if (p !== undefined) children.get(p)!.push(id)
  }
  // A parent loop has no root: its smallest node is drawn as one
  const roots = ids.filter((id) => !parent.has(id))
  const pos = new Map<string, Point>()
  let slot = 0
  let deepest = 0
  const place = (id: string, d: number): number => {
    if (pos.has(id)) return pos.get(id)!.x
    pos.set(id, { x: 0, y: d })
    deepest = Math.max(deepest, d)
    const kids = children.get(id)!.filter((kid) => !pos.has(kid))
    let x: number
    if (kids.length > 0) {
      // A parent sits over the middle of its children
      const xs = kids.map((kid) => place(kid, d + 1))
      x = (xs[0]! + xs.at(-1)!) / 2
    } else x = slot++
    pos.set(id, { x, y: d })
    return x
  }
  for (const id of roots) place(id, 0)
  for (const id of ids) if (!pos.has(id)) place(id, 0)
  // The box fits the widest and tallest forest of this many nodes, so merging trees moves nodes
  // inside a frame that stays put; union by size keeps the depth within log2(n)
  const slots = Math.max(ids.length, slot)
  const rows = Math.max(deepest + 1, Math.floor(Math.log2(ids.length)) + 1)
  const shift = (slots - slot) / 2
  for (const [id, p] of pos) {
    pos.set(id, { x: PAD_X + (p.x + shift) * FOREST_GAP_X, y: PAD_TOP + R + p.y * GAP_Y })
  }
  return {
    pos,
    width: 2 * PAD_X + (slots - 1) * FOREST_GAP_X,
    height: PAD_TOP + 2 * R + (rows - 1) * GAP_Y + PAD_BOTTOM,
  }
}

/**
 * An edge between two node centres as one quadratic curve (always the same shape, so motion can
 * morph it), cut back to the node borders. It bends when a straight line would cross another
 * node. `end` is extra room at the far end for an arrowhead.
 */
export function edgePath(a: Point, b: Point, others: Point[], end = 0): { d: string; mid: Point } {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = Math.hypot(dx, dy) || 1
  const blocked = others.some((p) => {
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (length * length)
    if (t <= 0.05 || t >= 0.95) return false
    return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y) < R + 6
  })
  const bend = blocked ? Math.min(40, length * 0.3) : 0
  // Control point: the middle, pushed sideways when bent
  const c = {
    x: (a.x + b.x) / 2 + (-dy / length) * bend,
    y: (a.y + b.y) / 2 + (dx / length) * bend,
  }
  const toward = (from: Point, to: Point, by: number) => {
    const len = Math.hypot(to.x - from.x, to.y - from.y) || 1
    return { x: from.x + ((to.x - from.x) / len) * by, y: from.y + ((to.y - from.y) / len) * by }
  }
  const start = toward(a, c, R)
  const stop = toward(b, c, R + end)
  const round = (v: number) => Math.round(v * 10) / 10
  return {
    d: `M ${round(start.x)} ${round(start.y)} Q ${round(c.x)} ${round(c.y)} ${round(stop.x)} ${round(stop.y)}`,
    mid: { x: 0.25 * a.x + 0.5 * c.x + 0.25 * b.x, y: 0.25 * a.y + 0.5 * c.y + 0.25 * b.y },
  }
}
