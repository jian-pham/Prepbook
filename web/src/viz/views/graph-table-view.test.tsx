import { render, screen, within } from "@testing-library/react"
import { beforeAll, describe, expect, it } from "vitest"
import i18n from "@/i18n"
import type { GraphViewData, TableViewData } from "../types"
import { R, edgePath, layoutGraph } from "./graph-layout"
import { GraphView } from "./graph-view"
import { TableView } from "./table-view"
import { ViewOf } from "./view"

beforeAll(async () => {
  await i18n.changeLanguage("en")
})

// The lessons' sample graph: a square 0-1-3-2 with a tail 3-4
const square: GraphViewData = {
  kind: "graph",
  id: "g",
  layout: "layers",
  roots: ["0"],
  nodes: [0, 1, 2, 3, 4].map((i) => ({ id: String(i), label: i })),
  edges: [
    ["0", "1"],
    ["0", "2"],
    ["1", "3"],
    ["2", "3"],
    ["3", "4"],
  ].map(([from, to]) => ({ from: from!, to: to! })),
}

describe("layoutGraph", () => {
  it("puts one BFS layer per row, the roots on top, and centres each row", () => {
    const { pos } = layoutGraph(square)
    const y = (id: string) => pos.get(id)!.y
    const x = (id: string) => pos.get(id)!.x
    expect(y("0")).toBeLessThan(y("1"))
    expect(y("1")).toBe(y("2"))
    expect(y("3")).toBeGreaterThan(y("1"))
    expect(y("4")).toBeGreaterThan(y("3"))
    expect(x("1")).toBeLessThan(x("2"))
    expect(x("0")).toBeCloseTo((x("1") + x("2")) / 2)
    expect(x("3")).toBeCloseTo(x("0"))
  })

  it("is the same for the same graph, whatever the tones", () => {
    const a = layoutGraph(square)
    const b = layoutGraph({ ...square, nodes: square.nodes.map((n) => ({ ...n, tone: "ok" })) })
    expect([...b.pos.entries()]).toEqual([...a.pos.entries()])
  })

  it("lays a directed graph out by the longest path from a source", () => {
    const { pos } = layoutGraph({
      directed: true,
      layout: "layers",
      nodes: ["0", "1", "2"].map((id) => ({ id, label: id })),
      edges: [
        { from: "0", to: "1" },
        { from: "1", to: "2" },
        { from: "0", to: "2" },
      ],
    })
    expect(pos.get("2")!.y).toBeGreaterThan(pos.get("1")!.y)
  })

  it("hangs each tree of a forest under its root, in a box sized for the node count", () => {
    const nodes = ["0", "1", "2", "3"].map((id) => ({ id, label: id }))
    const apart = layoutGraph({ layout: "forest", nodes, edges: [] })
    const joined = layoutGraph({
      layout: "forest",
      nodes,
      edges: [
        { from: "1", to: "0" },
        { from: "2", to: "0" },
        { from: "3", to: "2" },
      ],
    })
    expect(joined.width).toBe(apart.width)
    const p = (id: string) => joined.pos.get(id)!
    expect(p("1").y).toBeGreaterThan(p("0").y)
    expect(p("3").y).toBeGreaterThan(p("2").y)
    expect(p("0").x).toBeCloseTo((p("1").x + p("2").x) / 2)
  })

  it("places nodes on a circle by default and survives an empty graph", () => {
    const { pos } = layoutGraph({ nodes: square.nodes, edges: [] })
    const xs = [...pos.values()].map((p) => p.x)
    expect(new Set(xs.map((x) => Math.round(x))).size).toBeGreaterThan(2)
    expect(layoutGraph({ nodes: [], edges: [] }).pos.size).toBe(0)
  })

  it("cuts an edge back to the node borders and bends it around a node in the way", () => {
    const straight = edgePath({ x: 0, y: 0 }, { x: 100, y: 0 }, [])
    expect(straight.d).toBe(`M ${R} 0 Q 50 0 ${100 - R} 0`)
    const bent = edgePath({ x: 0, y: 0 }, { x: 100, y: 0 }, [{ x: 50, y: 0 }])
    expect(bent.mid.y).not.toBe(0)
  })
})

describe("GraphView", () => {
  it("draws the nodes, the weights and the badges, and says it all in words", () => {
    const { container } = render(
      <GraphView
        data={{
          ...square,
          label: "graph",
          nodes: square.nodes.map((n) => ({ ...n, badge: n.id === "0" ? 0 : undefined })),
          edges: square.edges.map((e, i) => ({ ...e, weight: i + 1 })),
          current: "0",
          visited: ["0", "1"],
        }}
      />
    )
    expect(screen.getByText("graph")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Nodes: 0 (current, 0), 1, 2 (not visited), 3 (not visited), 4 (not visited). " +
          "Edges: 0 – 1 (1), 0 – 2 (2), 1 – 3 (3), 2 – 3 (4), 3 – 4 (5)"
      )
    ).toBeInTheDocument()
    const svg = container.querySelector("svg")!
    // 5 nodes and the ring around the current one
    expect(svg.querySelectorAll("circle")).toHaveLength(6)
    expect(svg.querySelectorAll("path")).toHaveLength(5)
    // Not visited yet: dashed
    expect(svg.querySelectorAll("circle[stroke-dasharray]")).toHaveLength(3)
  })

  it("puts arrowheads on a directed graph and fades a used-up edge", () => {
    const { container } = render(
      <ViewOf
        view={{
          ...square,
          directed: true,
          edges: square.edges.map((e, i) => ({ ...e, dim: i === 0 })),
        }}
      />
    )
    expect(screen.getByText(/Edges: 0 → 1, 0 → 2/)).toBeInTheDocument()
    const edges = container.querySelectorAll("svg > path")
    expect(edges).toHaveLength(5)
    for (const edge of edges) expect(edge.getAttribute("marker-end")).toMatch(/^url\(#/)
    expect(edges[0]!.getAttribute("stroke-dasharray")).toBe("4 4")
  })
})

const lcs: TableViewData = {
  kind: "table",
  id: "dp",
  label: "dp",
  cells: [
    [0, 0, 0],
    [0, 1, null],
  ],
  rowHeaders: ["∅", "a"],
  colHeaders: ["∅", "a", "c"],
  rowIndex: true,
  colIndex: true,
  rowAxis: "i",
  colAxis: "j",
  current: [1, 2],
  reads: [
    [0, 2],
    [1, 1],
  ],
  path: [[0, 0]],
  tones: { "1,1": "ok" },
}

describe("TableView", () => {
  it("is a real table: headers by row and column, the cells in order", () => {
    render(<TableView data={lcs} />)
    const table = screen.getByRole("table")
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent)
    ).toEqual(["0∅", "1a", "2c"])
    expect(
      within(table)
        .getAllByRole("rowheader")
        .map((h) => h.textContent)
    ).toEqual(["0∅", "1a"])
    expect(screen.getByText("i \\ j")).toBeInTheDocument()
  })

  it("names the cell being computed, the cells it reads, the path and the empty cells", () => {
    render(<TableView data={lcs} />)
    const cells = screen.getAllByRole("cell").filter((c) => c.querySelector("div"))
    const text = cells.map((c) => c.textContent)
    expect(text).toEqual([
      "0 (on the traced path)",
      "0",
      "0 (read)",
      "0",
      "1 (read)",
      "not filled yet (being computed)",
    ])
    // The arrow in a read cell points toward the current cell
    expect(cells[2]!.querySelector("svg")).not.toBeNull()
    expect(cells[0]!.querySelector("svg")).toBeNull()
  })

  it("draws named columns and dims the cells out of play", () => {
    const { container } = render(
      <ViewOf
        view={{
          kind: "table",
          id: "k",
          cells: [["?", "?", "✓"]],
          colHeaders: [1, 2, 3],
          pointers: [
            { name: "mid", index: 1 },
            { name: "lo", index: 0, side: "below" },
          ],
          dim: ["0,2"],
        }}
      />
    )
    expect(screen.getByText("mid")).toBeInTheDocument()
    expect(screen.getByText("lo")).toBeInTheDocument()
    expect(container.querySelectorAll("td.opacity-35")).toHaveLength(1)
  })
})
