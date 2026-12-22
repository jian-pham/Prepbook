import { describe, expect, it } from "vitest"
import { MAP_SIZE, layoutPrereqMap, neighbourIds, type MapLayout } from "@/notebook/prereq-map"

const node = (layout: MapLayout, id: string) => {
  const found = layout.nodes.find((n) => n.id === id)
  if (!found) throw new Error(`no node ${id}`)
  return found
}
const layers = (layout: MapLayout) => Object.fromEntries(layout.nodes.map((n) => [n.id, n.layer]))
const step = MAP_SIZE.nodeHeight + MAP_SIZE.gapY
const column = MAP_SIZE.nodeWidth + MAP_SIZE.gapX

describe("layoutPrereqMap", () => {
  it("puts each pattern one column right of its furthest prerequisite", () => {
    const layout = layoutPrereqMap([
      { id: "a", requires: [] },
      { id: "b", requires: ["a"] },
      { id: "c", requires: ["a", "b"] },
      { id: "d", requires: ["a"] },
    ])
    expect(layers(layout)).toEqual({ a: 0, b: 1, c: 2, d: 1 })
    expect(layout.layers).toBe(3)
    expect(node(layout, "c").x).toBe(MAP_SIZE.pad + 2 * column)
    // A chain stays on one row
    expect(node(layout, "b").y).toBe(node(layout, "a").y)
    expect(node(layout, "c").y).toBe(node(layout, "a").y)
    expect(node(layout, "a").unlocks).toEqual(["b", "c", "d"])
    expect(node(layout, "c").requires).toEqual(["a", "b"])
  })

  it("lists the nodes column by column, top to bottom", () => {
    const layout = layoutPrereqMap([
      { id: "b", requires: ["a"] },
      { id: "a", requires: [] },
      { id: "c", requires: ["a"] },
    ])
    expect(layout.nodes.map((n) => n.id)).toEqual(["a", "b", "c"])
  })

  it("never overlaps two boxes of a column", () => {
    const layout = layoutPrereqMap([
      { id: "root", requires: [] },
      ...["x", "y", "z", "w"].map((id) => ({ id, requires: ["root"] })),
    ])
    const ys = layout.nodes.filter((n) => n.layer === 1).map((n) => n.y)
    expect(ys).toEqual([0, 1, 2, 3].map((i) => MAP_SIZE.pad + i * step))
  })

  it("lines a pattern up with its prerequisites", () => {
    const layout = layoutPrereqMap([
      { id: "a", requires: [] },
      { id: "b", requires: [] },
      { id: "c", requires: [] },
      { id: "after-c", requires: ["c"] },
    ])
    expect(node(layout, "after-c").y).toBe(node(layout, "c").y)
  })

  it("puts patterns without any link last in the first column", () => {
    const layout = layoutPrereqMap([
      { id: "alone", requires: [] },
      { id: "base", requires: [] },
      { id: "next", requires: ["base"] },
    ])
    expect(node(layout, "base").y).toBeLessThan(node(layout, "alone").y)
  })

  it("leaves out prerequisites outside the map, repeats and the pattern itself", () => {
    const layout = layoutPrereqMap([
      { id: "a", requires: ["a", "gone"] },
      { id: "b", requires: ["a", "a"] },
    ])
    expect(layout.edges.map((e) => [e.from, e.to])).toEqual([["a", "b"]])
    expect(layers(layout)).toEqual({ a: 0, b: 1 })
  })

  it("draws a loop without letting it move a column", () => {
    const layout = layoutPrereqMap([
      { id: "a", requires: ["c"] },
      { id: "b", requires: ["a"] },
      { id: "c", requires: ["b"] },
    ])
    expect(layout.edges).toHaveLength(3)
    // Walking from a (first in the roadmap): a needs c, c needs b, b needs a, which is still
    // on the walk, so a -> b closes the loop
    const loops = layout.edges.filter((e) => e.cyclic).map((e) => `${e.from}>${e.to}`)
    expect(loops).toEqual(["a>b"])
    expect(layers(layout)).toEqual({ b: 0, c: 1, a: 2 })
    // The loop's arrow dips under the boxes, inside the map
    const deepest = Math.max(...layout.nodes.map((n) => n.y + MAP_SIZE.nodeHeight))
    expect(layout.height).toBeGreaterThan(deepest + MAP_SIZE.pad)
  })

  it("joins the right side of a prerequisite to the left side of what it unlocks", () => {
    const layout = layoutPrereqMap([
      { id: "a", requires: [] },
      { id: "b", requires: ["a"] },
    ])
    const { pad, nodeWidth, nodeHeight, gapX } = MAP_SIZE
    const mid = pad + nodeHeight / 2
    const [x1, x2] = [pad + nodeWidth, pad + nodeWidth + gapX]
    expect(layout.edges[0]?.path).toBe(
      `M${x1} ${mid}C${x1 + gapX / 2} ${mid} ${x2 - gapX / 2} ${mid} ${x2} ${mid}`
    )
    expect(layout.width).toBe(pad * 2 + nodeWidth * 2 + gapX)
    expect(layout.height).toBe(pad * 2 + nodeHeight)
  })

  it("gives the same layout for the same roadmap", () => {
    const input = [
      { id: "p", requires: [] },
      { id: "q", requires: ["p"] },
      { id: "r", requires: ["p"] },
      { id: "s", requires: ["q", "r"] },
      { id: "t", requires: [] },
    ]
    expect(layoutPrereqMap(input)).toEqual(layoutPrereqMap(input.map((i) => ({ ...i }))))
  })

  it("is empty for a topic with no pattern", () => {
    expect(layoutPrereqMap([])).toEqual({ nodes: [], edges: [], width: 0, height: 0, layers: 0 })
  })
})

describe("neighbourIds", () => {
  it("is the pattern, what it needs and what it unlocks", () => {
    const layout = layoutPrereqMap([
      { id: "a", requires: [] },
      { id: "b", requires: ["a"] },
      { id: "c", requires: ["b"] },
      { id: "d", requires: [] },
    ])
    expect([...neighbourIds(layout, "b")].sort()).toEqual(["a", "b", "c"])
    expect(neighbourIds(layout, "missing").size).toBe(0)
  })
})
