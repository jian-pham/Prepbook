import type { Localized } from "../types"
import { L } from "./helpers"

// The edge lists the graph scenes read: "0-1 0-2" (undirected), "0>1 0>2" (directed),
// "0-1:4 0-2:1" (undirected with weights). Nodes are 0..the largest id, so a node with no edge in
// the middle still counts, the way `n` does in the lessons.

export interface Edge {
  u: number
  v: number
  w?: number
}

const MAX_NODES = 10
const MAX_EDGES = 12

const SHAPES = {
  undirected: /^(\d{1,2})-(\d{1,2})$/,
  directed: /^(\d{1,2})>(\d{1,2})$/,
  weighted: /^(\d{1,2})-(\d{1,2}):(\d{1,3})$/,
}

export type EdgeKind = keyof typeof SHAPES

/** Edges typed as "0-1 0-2", "0-1, 0-2", "0>1" or "0-1:4"; null when any part has another shape */
export function parseEdges(text: string, kind: EdgeKind): Edge[] | null {
  const parts = text.split(/[\s,;]+/).filter(Boolean)
  if (parts.length === 0) return null
  const edges: Edge[] = []
  for (const part of parts) {
    const match = SHAPES[kind].exec(part)
    if (!match) return null
    const edge: Edge = { u: Number(match[1]), v: Number(match[2]) }
    if (match[3] !== undefined) edge.w = Number(match[3])
    edges.push(edge)
  }
  return edges
}

export function formatEdges(edges: Edge[], kind: EdgeKind): string {
  const sep = kind === "directed" ? ">" : "-"
  return edges.map((e) => `${e.u}${sep}${e.v}${e.w !== undefined ? `:${e.w}` : ""}`).join(" ")
}

/** Nodes 0..the largest id */
export const nodeCount = (edges: Edge[]) => Math.max(...edges.map((e) => Math.max(e.u, e.v))) + 1

/** The checks every edge list shares; the reason, or null when the list is fine */
export function checkEdges(edges: Edge[], kind: EdgeKind): Localized | null {
  if (edges.length > MAX_EDGES) {
    return L(
      `Tối đa ${MAX_EDGES} edge, để animation còn dễ theo dõi.`,
      `At most ${MAX_EDGES} edges, so the animation stays easy to follow.`
    )
  }
  if (edges.some((e) => e.u >= MAX_NODES || e.v >= MAX_NODES)) {
    return L(`Node đánh số từ 0 đến ${MAX_NODES - 1}.`, `Nodes are numbered 0 to ${MAX_NODES - 1}.`)
  }
  if (edges.some((e) => e.u === e.v)) {
    return L(
      "Không nhận edge từ một node về chính nó.",
      "An edge from a node to itself is not allowed."
    )
  }
  const seen = new Set<string>()
  for (const { u, v } of edges) {
    const key = kind === "directed" ? `${u}>${v}` : `${Math.min(u, v)}-${Math.max(u, v)}`
    if (seen.has(key)) {
      return L(
        `Edge ${u}${kind === "directed" ? ">" : "-"}${v} xuất hiện hai lần.`,
        `Edge ${u}${kind === "directed" ? ">" : "-"}${v} appears twice.`
      )
    }
    seen.add(key)
  }
  return null
}

/** Checks the `start` parameter against the nodes of the list */
export function checkStart(edges: Edge[], start: number): Localized | null {
  const n = nodeCount(edges)
  return start < n
    ? null
    : L(
        `\`start\` phải là một node, từ 0 đến ${n - 1}.`,
        `\`start\` must be a node, 0 to ${n - 1}.`
      )
}

/** Neighbours of each node, in the order the edges were typed (both ways when undirected) */
export function adjacency(n: number, edges: Edge[], directed: boolean): Edge[][] {
  const g: Edge[][] = Array.from({ length: n }, () => [])
  for (const e of edges) {
    g[e.u]!.push(e)
    if (!directed) g[e.v]!.push({ u: e.v, v: e.u, w: e.w })
  }
  return g
}

export const EDGES_HINT = L(
  "các edge undirected `u-v`, cách nhau bằng dấu cách: `0-1 0-2 1-3`. Node đánh số 0–9",
  "undirected edges `u-v` separated by spaces: `0-1 0-2 1-3`. Nodes are numbered 0–9"
)

/** "0-1" or "0→1" in a caption */
export const edgeName = (u: number, v: number, directed = false) =>
  `${u}${directed ? "→" : "-"}${v}`
