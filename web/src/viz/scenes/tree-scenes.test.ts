import { describe, expect, it } from "vitest"
import { defaultParams, readParams, runScene } from "../run"
import type { ArrayViewData, Frame, Params, TreeViewData, VarsViewData } from "../types"
import { SCENES } from "."
import { JavaHeap, type HeapItem } from "./heap"
import { buildTree, parseLevelOrder, preorder } from "./tree-helpers"

// What the tree, heap, trie and recursion scenes compute, checked against the answers the
// lessons give for the same inputs.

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

function view<T>(frame: Frame, id: string): T {
  const found = frame.views.find((v) => v.id === id)
  if (!found) throw new Error(`no view ${id}`)
  return found as T
}

const last = (list: Frame[]) => list.at(-1)!
const varOf = (frame: Frame, id: string, name: string) =>
  view<VarsViewData>(frame, id).vars.find((v) => v.name === name)?.value

describe("level-order input", () => {
  it("reads LeetCode's form, dropping trailing nulls", () => {
    expect(parseLevelOrder("[3,9,20,null,null,15,7]")).toEqual([3, 9, 20, null, null, 15, 7])
    expect(parseLevelOrder("1 2 null null")).toEqual([1, 2])
    expect(parseLevelOrder("null")).toBeNull()
    expect(parseLevelOrder("1 two")).toBeNull()
  })

  it("builds the tree LeetCode means, nulls taking no children", () => {
    const root = buildTree([1, 2, null, 4, 5, 6, null, null, 7])!
    expect(root.left?.val).toBe(2)
    expect(root.right).toBeNull()
    expect(root.left?.left?.left?.val).toBe(6)
    expect(root.left?.right?.right?.val).toBe(7)
    expect(preorder(root).map((n) => n.val)).toEqual([1, 2, 4, 6, 5, 7])
    expect(buildTree([1, null, null, 2])).toBeNull()
  })
})

describe("tree scenes", () => {
  it.each([
    ["1", [1, 2, 4, 5, 3]],
    ["2", [4, 2, 5, 1, 3]],
    ["3", [4, 5, 2, 3, 1]],
  ])("tree-dfs-order %s writes the lesson's order", (order, expected) => {
    const end = last(frames("tree-dfs-order", "1 2 3 4 5", { order }))
    expect(view<ArrayViewData>(end, "res").values).toEqual(expected)
    expect(end.views.find((v) => v.id === "calls")).toMatchObject({ items: [] })
  })

  it("tree-bfs-levels groups the output by level", () => {
    const end = last(frames("tree-bfs-levels"))
    expect(varOf(end, "vars", "res")).toBe("[[3], [9, 20], [15, 7]]")
  })

  it("bst-search inserts where the search fell off", () => {
    const end = last(frames("bst-search", "8 3 10 1 6 null 14", { x: "7" }))
    const tree = view<TreeViewData>(end, "tree")
    // t4 is the 6: the new 7 is its right child, the left side a hole
    expect(tree.children.t4).toEqual([null, "new"])
    expect(tree.nodes.find((n) => n.id === "new")?.value).toBe(7)
  })

  it("bst-search stops when the value is there, without inserting", () => {
    const end = last(frames("bst-search", "8 3 10 1 6 null 14", { x: "6" }))
    expect(view<TreeViewData>(end, "tree").nodes).toHaveLength(6)
  })

  it("tree-bottom-up reports each height and the diameter", () => {
    const end = last(frames("tree-bottom-up", "1 2 null 4 5 6 null null 7"))
    const tree = view<TreeViewData>(end, "tree")
    const badge = (id: string) => tree.nodes.find((n) => n.id === id)?.badge
    expect(badge("t0")).toBe(4) // root 1: 1 → 2 → 4 → 6 is four nodes
    expect(badge("t1")).toBe(3)
    expect(varOf(end, "vars", "best")).toBe(4) // 6 → 4 → 2 → 5 → 7
  })
})

describe("heap scenes", () => {
  it("JavaHeap keeps java.util.PriorityQueue's array order", () => {
    const heap = new JavaHeap<HeapItem>((a, b) => a.value - b.value)
    ;[5, 3, 7, 1, 4, 2].forEach((value, i) => heap.offer({ id: `${i}`, value }))
    expect(heap.items.map((item) => item.value)).toEqual([1, 3, 2, 5, 4, 7])
    expect(heap.poll()?.value).toBe(1)
    expect(heap.items.map((item) => item.value)).toEqual([2, 3, 7, 5, 4])
  })

  it.each([
    ["3, 2, 1, 5, 6, 4", "2", 5],
    ["7, 2, 9, 4, 1, 8, 5", "3", 7],
    ["3, 2, 3, 1, 2, 4, 5, 5, 6", "4", 4],
  ])("heap-top-k on %s with k = %s ends with %i at the root", (input, k, answer) => {
    const end = last(frames("heap-top-k", input, { k }))
    const heap = view<ArrayViewData>(end, "array")
    expect(heap.values).toHaveLength(Number(k))
    expect(heap.values[0]).toBe(answer)
  })

  it("two-heaps-median gives the running medians", () => {
    const end = last(frames("two-heaps-median"))
    expect(view<ArrayViewData>(end, "medians").values).toEqual(["5.0", "10.0", "5.0", "4.0"])
  })

  it("kway-merge writes every number in sorted order", () => {
    const end = last(frames("kway-merge"))
    expect(view<ArrayViewData>(end, "out").values).toEqual([1, 1, 2, 3, 4, 4, 5, 6])
  })
})

describe("recursion and trie scenes", () => {
  it("recursion-subsets lists the subsets in the lesson's DFS order", () => {
    const end = last(frames("recursion-subsets"))
    expect(varOf(end, "vars", "res")).toBe("[[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]")
    expect(view<TreeViewData>(end, "tree").nodes).toHaveLength(8)
  })

  it.each([
    ["app apple bat ? appl", "ft"],
    ["app apple bat ? app", "tt"],
    ["app apple bat ? cat", "ff"],
    ["app ? apple", "ff"],
  ])("trie-insert-search on %j answers %s", (input, answer) => {
    const asked = frames("trie-insert-search", input).flatMap((f) => (f.predict ? [f.predict] : []))
    expect(asked.at(-1)?.answer).toBe(answer)
  })

  it("trie-insert-search shares the nodes of a common prefix", () => {
    const end = last(frames("trie-insert-search"))
    const trie = view<TreeViewData>(end, "trie")
    // root, a, ap, app, appl, apple, b, ba, bat
    expect(trie.nodes).toHaveLength(9)
    expect(trie.nodes.filter((n) => n.end).map((n) => n.id)).toEqual(["p:app", "p:apple", "p:bat"])
  })
})
