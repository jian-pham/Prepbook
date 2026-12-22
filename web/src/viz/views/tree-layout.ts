import type { TreeViewData, Value } from "../types"

// A tidy tree layout, small enough to need no library. Each subtree is laid out on its own;
// its outline is kept as one [left edge, right edge] pair per row below its root. Siblings are
// then pushed right, one by one, until no row of the new subtree comes closer than GAP to the
// rows already placed, and the parent sits halfway between its first and last child.
//
// A `null` child is a hole: it takes a node's width in its row, so a binary tree's lone right
// child hangs to the right of its parent and a lone left child to the left. Holes only space
// their siblings; cousins may use the room.

/** Height of a node box, and the width of the smallest one (a circle) */
export const NODE_H = 30
const MIN_W = 30
/** Width of one character at 13px in the mono font, a little generous */
const CHAR_W = 7.8
const LABEL_PAD = 14
/** Least room between two nodes of one row */
export const GAP = 12
/** Centre to centre, from one row to the next */
export const LEVEL = 60

export const nodeWidth = (value: Value) =>
  Math.max(MIN_W, Math.round(String(value).length * CHAR_W + LABEL_PAD))

export interface PlacedNode {
  id: string
  /** Centre; the leftmost node's left edge is at 0 */
  x: number
  /** Row: 0 for the root */
  depth: number
  w: number
  parent: string | null
}

export interface TreeLayout {
  /** The nodes reached from the root, in preorder */
  nodes: PlacedNode[]
  /** From the leftmost left edge to the rightmost right edge */
  width: number
  /** The deepest row */
  depth: number
}

/** One row of a subtree's outline: left and right edge, relative to the subtree's root */
type Row = [number, number]

interface Subtree {
  outline: Row[]
  /** id, x relative to the subtree's root, depth below it, parent */
  nodes: [string, number, number, string | null][]
}

const HOLE: Row[] = [[-MIN_W / 2, MIN_W / 2]]

function merge(into: Row[], rows: Row[], shift: number): Row[] {
  const out = into.map((row) => [...row] as Row)
  rows.forEach(([left, right], d) => {
    const at = out[d]
    if (at) out[d] = [Math.min(at[0], left + shift), Math.max(at[1], right + shift)]
    else out[d] = [left + shift, right + shift]
  })
  return out
}

export function layoutTree(data: Pick<TreeViewData, "nodes" | "root" | "children">): TreeLayout {
  const byId = new Map(data.nodes.map((node) => [node.id, node]))
  // A node reached twice (a bad trace) is drawn once; the second place becomes a hole
  const seen = new Set<string>()

  function place(id: string): Subtree {
    seen.add(id)
    const w = nodeWidth(byId.get(id)!.value)
    const kids = data.children[id] ?? []
    if (!kids.some((kid) => kid !== null && byId.has(kid) && !seen.has(kid))) {
      return { outline: [[-w / 2, w / 2]], nodes: [[id, 0, 0, null]] }
    }
    let row: Row[] = [] // children placed so far, holes included
    let real: Row[] = [] // the same without holes
    const placed: { sub: Subtree | null; shift: number }[] = []
    for (const kid of kids) {
      const sub = kid !== null && byId.has(kid) && !seen.has(kid) ? place(kid) : null
      const outline = sub ? sub.outline : HOLE
      let shift = 0
      if (placed.length > 0) {
        shift = -Infinity
        for (let d = 0; d < Math.min(row.length, outline.length); d++) {
          shift = Math.max(shift, row[d]![1] + GAP - outline[d]![0])
        }
      }
      row = merge(row, outline, shift)
      if (sub) real = merge(real, sub.outline, shift)
      placed.push({ sub, shift })
    }
    const centre = (placed[0]!.shift + placed.at(-1)!.shift) / 2
    const nodes: Subtree["nodes"] = [[id, 0, 0, null]]
    for (const { sub, shift } of placed) {
      if (!sub) continue
      for (const [child, dx, depth, parent] of sub.nodes) {
        nodes.push([child, dx + shift - centre, depth + 1, parent ?? id])
      }
    }
    const outline: Row[] = [
      [-w / 2, w / 2],
      ...real.map(([left, right]): Row => [left - centre, right - centre]),
    ]
    return { outline, nodes }
  }

  if (data.root === undefined || !byId.has(data.root)) return { nodes: [], width: 0, depth: -1 }
  const tree = place(data.root)
  const left = Math.min(...tree.outline.map(([l]) => l))
  const right = Math.max(...tree.outline.map(([, r]) => r))
  return {
    nodes: tree.nodes.map(([id, x, depth, parent]) => ({
      id,
      x: x - left,
      depth,
      w: nodeWidth(byId.get(id)!.value),
      parent,
    })),
    width: right - left,
    depth: tree.outline.length - 1,
  }
}
