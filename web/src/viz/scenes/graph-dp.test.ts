import { describe, expect, it } from "vitest"
import { defaultParams, readParams, runScene } from "../run"
import type { Frame, GraphViewData, Params, TableViewData, View } from "../types"
import { SCENES } from "."

// The graph and DP scenes reach the right answer: the last frame of each, on its default input
// (and on a few inputs with a known ending), holds the result the lesson gives.

function frames(id: string, text?: string, given: Record<string, string> = {}): Frame[] {
  const scene = SCENES[id]!
  const params = readParams(scene, given)
  if (!params.ok) throw new Error(JSON.stringify(params.problem))
  const run = runScene(scene, text ?? scene.input.default, {
    ...defaultParams(scene),
    ...(params.value as Params),
  })
  if (!run.ok) throw new Error(JSON.stringify(run.problem))
  return run.value.frames
}

function view<K extends View["kind"]>(frame: Frame, id: string, kind: K) {
  const found = frame.views.find((v) => v.id === id)
  expect(found?.kind).toBe(kind)
  return found as Extract<View, { kind: K }>
}

const last = (id: string, text?: string, given?: Record<string, string>) =>
  frames(id, text, given).at(-1)!

const varsOf = (frame: Frame, id = "vars") =>
  Object.fromEntries(view(frame, id, "vars").vars.map((v) => [v.name, v.value]))

describe("graph scenes", () => {
  it("graph-bfs ends with the BFS distances from the start", () => {
    expect(view(last("graph-bfs"), "dist", "array").values).toEqual([0, 1, 1, 2, 3])
    expect(view(last("graph-bfs", undefined, { start: "4" }), "dist", "array").values).toEqual([
      3, 2, 2, 1, 0,
    ])
    expect(view(last("graph-bfs", "0-1 2-3"), "dist", "array").values).toEqual([0, 1, -1, -1])
  })

  it("graph-dfs visits deep first and empties its call stack", () => {
    const end = last("graph-dfs")
    expect(view(end, "order", "array").values).toEqual([0, 1, 3, 2, 4])
    expect(view(end, "calls", "stack").items).toEqual([])
  })

  it("grid-flood-fill counts the islands, corners not joining", () => {
    expect(varsOf(last("grid-flood-fill")).count).toBe(3)
    expect(varsOf(last("grid-flood-fill", "101/010/101")).count).toBe(5)
    const grid = view(last("grid-flood-fill"), "grid", "grid")
    expect(grid.cells.flat().every((cell) => cell === "0")).toBe(true)
  })

  it("topo-sort-kahn orders a DAG and flags the nodes caught in a cycle", () => {
    expect(view(last("topo-sort-kahn"), "order", "array").values).toEqual([0, 1, 2, 3])
    const cycle = last("topo-sort-kahn", "0>1 1>2 2>1 2>3")
    const graph = view(cycle, "graph", "graph") as GraphViewData
    expect(graph.nodes.filter((n) => n.tone === "danger").map((n) => n.id)).toEqual(["1", "2", "3"])
  })

  it("union-find links roots by size and compresses the path of a query", () => {
    const end = last("union-find")
    expect(view(end, "parent", "array").values).toEqual([0, 0, 0, 0, 4, 4])
    expect(varsOf(end).count).toBe(2)
    const forest = view(end, "forest", "graph") as GraphViewData
    expect(forest.layout).toBe("forest")
    expect(forest.edges.map((e) => `${e.from}>${e.to}`)).toEqual(["1>0", "2>0", "3>0", "5>4"])
  })

  it("dijkstra ends with the shortest weighted distances", () => {
    expect(view(last("dijkstra"), "dist", "array").values).toEqual([0, 3, 1, 4])
    expect(view(last("dijkstra", "0-1:1 2-3:1"), "dist", "array").values).toEqual([0, 1, "∞", "∞"])
  })
})

describe("DP and search scenes", () => {
  it("dp-1d fills House Robber and traces houses 1, 3 and 5", () => {
    const table = view(last("dp-1d"), "dp", "table") as TableViewData
    expect(table.cells).toEqual([[0, 2, 7, 11, 11, 12]])
    expect(table.path).toEqual([
      [0, 1],
      [0, 3],
      [0, 5],
    ])
  })

  it("dp-knapsack-01 reaches 35 with items 1 and 2", () => {
    const table = view(last("dp-knapsack-01"), "dp", "table") as TableViewData
    expect(table.cells.at(-1)!.at(-1)).toBe(35)
    expect(Object.entries(table.tones ?? {}).filter(([, tone]) => tone === "ok")).toEqual([
      ["2,4", "ok"],
      ["1,1", "ok"],
    ])
  })

  it("dp-lcs fills the table and reads back one LCS", () => {
    const end = last("dp-lcs")
    const table = view(end, "dp", "table") as TableViewData
    expect(table.cells.at(-1)).toEqual([0, 1, 2, 3])
    expect(varsOf(end, "sb").sb).toBe('"ace"')
    expect(varsOf(last("dp-lcs", "abc def"), "sb").sb).toBe('""')
  })

  it("dp-lis keeps the tails and returns their count", () => {
    const end = last("dp-lis")
    expect(view(end, "tails", "array").values).toEqual([2, 3, 7, 18])
    expect(varsOf(end).size).toBe(4)
  })

  it("binary-search-answer finds the smallest speed", () => {
    expect(varsOf(last("binary-search-answer")).mid).toBe(4)
    // One pile an hour: only the largest pile's speed is fast enough
    expect(varsOf(last("binary-search-answer", "3 6 7 11", { h: "4" })).mid).toBe(11)
  })

  it("kadane returns the best sum and boxes its subarray", () => {
    const end = last("kadane")
    expect(varsOf(end).best).toBe(6)
    const nums = view(end, "nums", "array")
    expect(nums.ranges?.find((r) => r.tone === "ok")).toMatchObject({ from: 3, to: 6 })
    expect(varsOf(last("kadane", "-3 -1 -2")).best).toBe(-1)
  })

  it("merge-intervals sorts and merges", () => {
    expect(view(last("merge-intervals"), "merged", "array").values).toEqual([
      "[1,6]",
      "[8,10]",
      "[15,18]",
    ])
    expect(view(last("merge-intervals", "1-4 2-3"), "merged", "array").values).toEqual(["[1,4]"])
  })
})
