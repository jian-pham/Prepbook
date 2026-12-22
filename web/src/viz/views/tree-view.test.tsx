import { render, screen } from "@testing-library/react"
import { beforeAll, describe, expect, it } from "vitest"
import i18n from "@/i18n"
import type { TreeViewData } from "../types"
import { GAP, LEVEL, layoutTree, nodeWidth } from "./tree-layout"
import { TreeView } from "./tree-view"

// 1 has children 2 and 3; 2 has only a right child, 4
const small: TreeViewData = {
  kind: "tree",
  id: "t",
  root: "a",
  nodes: [
    { id: "a", value: 1 },
    { id: "b", value: 2 },
    { id: "c", value: 3, badge: 5 },
    { id: "d", value: 4 },
  ],
  children: { a: ["b", "c"], b: [null, "d"] },
}

beforeAll(async () => {
  await i18n.changeLanguage("en")
})

describe("layoutTree", () => {
  const layout = layoutTree(small)
  const at = Object.fromEntries(layout.nodes.map((n) => [n.id, n]))

  it("puts each node on its row and visits them in preorder", () => {
    expect(layout.nodes.map((n) => n.id)).toEqual(["a", "b", "d", "c"])
    expect([at.a!.depth, at.b!.depth, at.c!.depth, at.d!.depth]).toEqual([0, 1, 1, 2])
    expect(layout.depth).toBe(2)
    expect(at.d!.parent).toBe("b")
  })

  it("keeps a lone right child to the right: the missing left child leaves a gap", () => {
    expect(at.b!.x).toBeLessThan(at.a!.x)
    expect(at.c!.x).toBeGreaterThan(at.a!.x)
    expect(at.d!.x).toBeGreaterThan(at.b!.x)
    // The hole is as wide as a node: 4 sits half a node and half a gap right of 2
    expect(at.d!.x - at.b!.x).toBeCloseTo((nodeWidth(4) + GAP) / 2)
  })

  it("centres a parent over its children and keeps siblings apart", () => {
    expect(at.a!.x).toBeCloseTo((at.b!.x + at.c!.x) / 2)
    expect(at.c!.x - at.b!.x).toBeGreaterThanOrEqual(nodeWidth(2) / 2 + GAP + nodeWidth(3) / 2)
    expect(Math.min(...layout.nodes.map((n) => n.x - n.w / 2))).toBe(0)
  })

  it("mirrors a lone left child", () => {
    const left = layoutTree({ ...small, children: { a: ["b", "c"], b: ["d", null] } })
    const pos = Object.fromEntries(left.nodes.map((n) => [n.id, n.x]))
    expect(pos.d).toBeLessThan(pos.b!)
  })

  it("packs a child row by the subtrees' outlines, not by the number of leaves", () => {
    // a trie-like chain under each of two siblings: they stay one gap apart all the way down
    const chains = layoutTree({
      root: "r",
      nodes: ["r", "x", "x1", "y", "y1"].map((id) => ({ id, value: "" })),
      children: { r: ["x", "y"], x: ["x1"], y: ["y1"] },
    })
    const pos = Object.fromEntries(chains.nodes.map((n) => [n.id, n.x]))
    expect(pos.y! - pos.x!).toBeCloseTo(nodeWidth("") + GAP)
    expect(pos.x1).toBeCloseTo(pos.x!)
  })

  it("draws nothing for a missing root and survives a node reached twice", () => {
    expect(layoutTree({ ...small, root: undefined }).nodes).toEqual([])
    const twice = layoutTree({ ...small, children: { a: ["b", "b"] } })
    expect(twice.nodes.map((n) => n.id)).toEqual(["a", "b"])
  })
})

describe("TreeView", () => {
  it("draws every node at its place and describes the tree in words", () => {
    const { container } = render(
      <TreeView
        data={{ ...small, label: "tree", current: "b", pointers: [{ name: "cur", node: "d" }] }}
      />
    )
    expect(screen.getByText("tree")).toBeInTheDocument()
    // 3 carries the badge 5
    expect(screen.getByText("1 → 2, 3 (5); 2 → null, 4; current: 2; cur: 4")).toBeInTheDocument()
    for (const value of ["1", "2", "3", "4", "5", "cur"]) {
      expect(container.querySelector("svg")).toHaveTextContent(value)
    }
    const svg = container.querySelector("svg")!
    expect(Number(svg.getAttribute("height"))).toBeGreaterThanOrEqual(2 * LEVEL)
  })

  it("names trie nodes by their letters and marks where a word ends", () => {
    render(
      <TreeView
        data={{
          kind: "tree",
          id: "trie",
          root: "r",
          nodes: [
            { id: "r", value: "root" },
            { id: "a", value: "" },
            { id: "ab", value: "", end: true },
          ],
          children: { r: ["a"], a: ["ab"] },
          edgeLabels: { a: "a", ab: "b" },
        }}
      />
    )
    expect(screen.getByText("root → a; a → ab (a word ends here)")).toBeInTheDocument()
  })

  it("says so when the tree is empty", () => {
    render(<TreeView data={{ kind: "tree", id: "e", nodes: [], children: {} }} />)
    expect(screen.getAllByText("(empty)").length).toBeGreaterThan(0)
  })
})
