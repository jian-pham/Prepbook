// The prerequisite map of a topic: its patterns in columns by what has to be learned first,
// arrows from a pattern to the ones it unlocks. Laid out by rule, not by physics, so the same
// roadmap always gives the same picture.
//
// The rule (longest-path layering, left to right):
// - column 0 holds the patterns with nothing to learn first; any other pattern sits one
//   column right of its furthest prerequisite
// - column 0 lists the patterns with links first, in roadmap order, then those without any
// - in the other columns a pattern aims for the average row of its prerequisites; ties keep
//   the roadmap order, and a pattern that would overlap the one above moves down
// - a loop (A before B, B before A, which the user can set by hand) is found depth-first in
//   roadmap order; the arrow that closes it is drawn, under the boxes, but moves no column

export interface MapInput {
  id: string
  /** Patterns to learn first; ids not in the input are left out */
  requires: readonly string[]
}

export interface MapNode {
  id: string
  /** Its column: how many prerequisites deep it sits */
  layer: number
  /** Top left corner of its box */
  x: number
  y: number
  /** Patterns of the map to learn first, in the order given */
  requires: string[]
  /** Patterns of the map that name it as a prerequisite, in roadmap order */
  unlocks: string[]
}

export interface MapEdge {
  /** The prerequisite */
  from: string
  /** The pattern it unlocks */
  to: string
  /** The arrow that closes a loop: it does not push a column */
  cyclic: boolean
  /** SVG path data, ending where the arrowhead goes */
  path: string
}

export interface MapSize {
  nodeWidth: number
  nodeHeight: number
  /** Between columns: room for the arrows */
  gapX: number
  /** Between rows */
  gapY: number
  /** Around the whole map */
  pad: number
}

/** A box takes two short lines (name, level) and is a 44px touch target */
export const MAP_SIZE: MapSize = { nodeWidth: 184, nodeHeight: 44, gapX: 56, gapY: 12, pad: 16 }

/** How far a loop's arrow dips under the boxes it joins */
const LOOP_DIP = 28

export interface MapLayout {
  /** By column, then top to bottom: the reading (and Tab) order */
  nodes: MapNode[]
  edges: MapEdge[]
  width: number
  height: number
  /** How many columns */
  layers: number
}

const edgeKey = (from: string, to: string) => `${from}\u0000${to}`

export function layoutPrereqMap(input: readonly MapInput[], size: MapSize = MAP_SIZE): MapLayout {
  const order = new Map<string, number>()
  for (const node of input) if (!order.has(node.id)) order.set(node.id, order.size)
  const ids = [...order.keys()]
  const place = (id: string) => order.get(id) ?? 0

  // Prerequisites inside the map, each once, never the pattern itself
  const requires = new Map<string, string[]>()
  for (const node of input) {
    if (requires.has(node.id)) continue
    const inMap = node.requires.filter((r) => r !== node.id && order.has(r))
    requires.set(node.id, [...new Set(inMap)])
  }
  const unlocks = new Map<string, string[]>(ids.map((id) => [id, []]))
  for (const id of ids) for (const r of requires.get(id) ?? []) unlocks.get(r)?.push(id)

  // Loops: walk "learn first" depth-first in roadmap order; an arrow from a pattern still on
  // the walk closes a loop
  const cyclic = new Set<string>()
  const state = new Map<string, "walking" | "done">()
  const walk = (id: string) => {
    state.set(id, "walking")
    for (const r of requires.get(id) ?? []) {
      const seen = state.get(r)
      if (seen === "walking") cyclic.add(edgeKey(r, id))
      else if (!seen) walk(r)
    }
    state.set(id, "done")
  }
  for (const id of ids) if (!state.has(id)) walk(id)
  const counted = (id: string) =>
    (requires.get(id) ?? []).filter((r) => !cyclic.has(edgeKey(r, id)))

  // Longest path: without the loop-closing arrows the links form no loop, so this ends
  const layer = new Map<string, number>()
  const layerOf = (id: string): number => {
    const known = layer.get(id)
    if (known !== undefined) return known
    const value = Math.max(0, ...counted(id).map((r) => layerOf(r) + 1))
    layer.set(id, value)
    return value
  }

  const columns: string[][] = []
  for (const id of ids) (columns[layerOf(id)] ??= []).push(id)

  const linked = (id: string) =>
    (requires.get(id)?.length ?? 0) > 0 || (unlocks.get(id)?.length ?? 0) > 0
  const row = new Map<string, number>()
  for (const [index, column] of columns.entries()) {
    const wanted: [string, number][] =
      index === 0
        ? [...column.filter(linked), ...column.filter((id) => !linked(id))].map((id, i) => [id, i])
        : column
            .map((id): [string, number] => {
              const before = counted(id)
              const sum = before.reduce((total, r) => total + (row.get(r) ?? 0), 0)
              return [id, Math.round(sum / before.length)]
            })
            .sort((a, b) => a[1] - b[1] || place(a[0]) - place(b[0]))
    let free = 0
    for (const [id, want] of wanted) {
      const at = Math.max(want, free)
      row.set(id, at)
      free = at + 1
    }
  }

  const { nodeWidth: w, nodeHeight: h, gapX, gapY, pad } = size
  const nodes: MapNode[] = ids
    .map((id) => ({
      id,
      layer: layerOf(id),
      x: pad + layerOf(id) * (w + gapX),
      y: pad + (row.get(id) ?? 0) * (h + gapY),
      requires: requires.get(id) ?? [],
      unlocks: unlocks.get(id) ?? [],
    }))
    .sort((a, b) => a.layer - b.layer || a.y - b.y)
  const byId = new Map(nodes.map((n) => [n.id, n]))

  let bottom = Math.max(0, ...nodes.map((n) => n.y + h))
  const edges: MapEdge[] = []
  for (const id of ids) {
    const to = byId.get(id)
    for (const r of requires.get(id) ?? []) {
      const from = byId.get(r)
      if (!from || !to) continue
      const loop = cyclic.has(edgeKey(r, id))
      let path: string
      if (!loop) {
        // Right side of the prerequisite to the left side of what it unlocks
        const [x1, y1, x2, y2] = [from.x + w, from.y + h / 2, to.x, to.y + h / 2]
        const bend = (x2 - x1) / 2
        path = `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`
      } else {
        // Back to the left or within a column: bottom to bottom, dipping under both boxes
        const [x1, y1, x2, y2] = [from.x + w / 2, from.y + h, to.x + w / 2, to.y + h]
        const dip = Math.max(y1, y2) + LOOP_DIP
        bottom = Math.max(bottom, dip)
        path = `M${x1} ${y1}C${x1} ${dip} ${x2} ${dip} ${x2} ${y2}`
      }
      edges.push({ from: r, to: id, cyclic: loop, path })
    }
  }

  const layers = columns.length
  return {
    nodes,
    edges,
    width: layers ? pad * 2 + layers * w + (layers - 1) * gapX : 0,
    height: nodes.length ? bottom + pad : 0,
    layers,
  }
}

/** The ids a map arrow leaves or reaches from `id`: what to light up while it is pointed at */
export function neighbourIds(layout: MapLayout, id: string): Set<string> {
  const node = layout.nodes.find((n) => n.id === id)
  return new Set(node ? [id, ...node.requires, ...node.unlocks] : [])
}
