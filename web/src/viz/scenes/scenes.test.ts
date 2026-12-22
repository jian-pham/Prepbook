import { describe, expect, it } from "vitest"
import { defaultParams, readParams, runScene } from "../run"
import { localized } from "../text"
import type { Frame, Localized, Params, Scene } from "../types"
import { SCENE_IDS, SCENES } from "."

/** Inputs each scene must refuse, at parse or validate time */
const BAD_INPUTS: Record<string, string[]> = {
  "sliding-window-longest": ["", "ab cd", "abcdefghijklmnopq", "café"],
  "sliding-window-shortest": ["", "1, x", "0, 1, 2", "3, -1", "1,1,1,1,1,1,1,1,1,1,1,1,1"],
  "sliding-window-fixed": ["", "1, 2.5", "1, 2", "1,2,3,4,5,6,7,8,9,10,11,12,13"],
  "two-pointers-opposite": ["", "5", "3, 1, 2", "1, two"],
  "two-pointers-same": ["", "2, 1", "1, 1, a"],
  "hashmap-complement": ["", "7", "1, 2, 100"],
  "prefix-sum-count": ["", "1, , x", "1, 2, 300"],
  "binary-search-lower-bound": ["", "9, 3", "1, 3, x"],
  "stack-brackets": ["", "(a)", "(((((((((((((((((("],
  "monotonic-stack": ["", "70, hot", "70, 200"],
  "linked-list-reverse": ["", "1, 2, 3, 4, 5, 6, 7, 8", "1, x"],
  "fast-slow-cycle": ["", "1", "1, 2, 3, 4, 5, 6, 7, 8, 9", "1, y"],
  "queue-bfs-grid": ["", "S.E", "S../.E", "S../..", "S.X/..E", "SE./E.."],
  "matrix-spiral": ["", "1 2 / 3", "1 2 / x 4", "1 2 3 4 5 6 / 1 2 3 4 5 6"],
  "tree-dfs-order": [
    "",
    "null",
    "null 1",
    "1 null null 2",
    "1 x",
    "100",
    "1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16",
    "1 2 null 3 null 4 null 5 null 6",
  ],
  "tree-bfs-levels": ["", "null", "1 null null 5"],
  "bst-search": ["", "5 3 4", "5 5", "1 x"],
  "tree-bottom-up": ["", "a", "1 2 null 3 null 4 null 5 null 6"],
  "heap-top-k": ["", "5", "1, x", "1, 2, 3, 4, 5, 6, 7, 8, 9, 10", "1, 200"],
  "two-heaps-median": ["", "1, x", "1, 2, 3, 4, 5, 6, 7, 8, 9, 10", "1000"],
  "kway-merge": [
    "",
    "|",
    "3 1 | 2",
    "1 2 | x",
    "1 2 3 4 5 6 | 1",
    "1 | 2 | 3 | 4 | 5",
    "1 2 3 4 5 | 1 2 3 4 5 | 1 2 3",
  ],
  "recursion-subsets": ["", "1, 1", "1, 2, 3, 4, 5", "1, x"],
  "trie-insert-search": [
    "",
    "app apple",
    "app ? ",
    "a ? b ? c",
    "App ? a",
    "app ? a b",
    "a b c d e f ? a",
    "abcdefg ? a",
    "abcdef ghijkl mnopqr ? a",
  ],
  "graph-bfs": ["", "0-1 x", "0>1", "0-0", "0-1 1-0", "0-10", "0-1:4"],
  "graph-dfs": ["", "0-1 x", "0-0", "0-1 1-0", "0-10"],
  "grid-flood-fill": ["", "1102", "11/1", "111111111", "1/1/1/1/1/1/1"],
  "topo-sort-kahn": ["", "0-1", "0>0", "0>1 0>1", "0>10"],
  "union-find": ["", "0?1", "0-0", "0-10", "a-b", "0-1 1-2 2-3 3-4 4-5 5-6 6-7 7-8 8-9 0-9 1-9"],
  dijkstra: ["", "0-1", "0-1:x", "0-1:4 1-0:2", "0-1:1000", "0-1:1 2-2:1"],
  "dp-1d": ["", "1, x", "1000", "-1", "1 2 3 4 5 6 7 8 9 10 11"],
  "dp-knapsack-01": ["", "1-15", "0:5", "13:5", "1:x", "1:1 1:1 1:1 1:1 1:1 1:1"],
  "dp-lcs": ["", "abc", "abc def ghi", "ab-c d", "abcdefghi a"],
  "dp-lis": ["", "1, x", "1000", "1 2 3 4 5 6 7 8 9 10 11"],
  "binary-search-answer": ["", "0 3", "21", "1 x", "1 1 1 1 1 1 1 1 1"],
  kadane: ["", "1, x", "100", "1 2 3 4 5 6 7 8 9 10 11 12 13"],
  "merge-intervals": ["", "1-3 x", "3-1", "1-21", "1-2 1-2 1-2 1-2 1-2 1-2 1-2 1-2 1-2"],
}

/** More inputs that must trace without throwing: edge cases and every ending */
const MORE_INPUTS: Record<string, [string, Record<string, string>?][]> = {
  "sliding-window-longest": [["a"], ["aaaa"], ["abcdef"], ["abba"]],
  "sliding-window-shortest": [
    ["1, 1, 1", { target: "50" }],
    ["9", { target: "3" }],
  ],
  "sliding-window-fixed": [
    ["5", { k: "1" }],
    ["-3, -1, -2", { k: "3" }],
    ["0, 0, 0", { k: "2" }],
  ],
  "two-pointers-opposite": [
    ["1, 2", { target: "99" }],
    ["2, 7, 11, 15", { target: "9" }],
  ],
  "two-pointers-same": [["4"], ["1, 1, 1"], ["1, 2, 3"]],
  "hashmap-complement": [
    ["1, 2", { target: "99" }],
    ["5, 5", { target: "10" }],
    ["3, 2, 4", { target: "6" }],
  ],
  "prefix-sum-count": [
    ["1, 1, 1", { k: "2" }],
    ["0, 0", { k: "0" }],
    ["-1", { k: "5" }],
  ],
  "binary-search-lower-bound": [
    ["1, 2, 3", { target: "99" }],
    ["5", { target: "-5" }],
    ["2, 2, 2", { target: "2" }],
  ],
  "stack-brackets": [["([)]"], [")("], ["(("], ["()"]],
  "monotonic-stack": [["30, 40, 50, 60"], ["90, 80, 70"], ["50"]],
  "linked-list-reverse": [["7"], ["1, 2"]],
  "fast-slow-cycle": [
    ["1, 2", { pos: "-1" }],
    ["1, 2, 3", { pos: "0" }],
    ["1, 2, 3, 4", { pos: "3" }],
    ["1, 2, 3, 4, 5", { pos: "-1" }],
  ],
  "queue-bfs-grid": [["S#E/.#."], ["SE/.."], ["S..../.###./....E"]],
  "matrix-spiral": [["1"], ["1 2 3"], ["1 / 2 / 3"], ["1 2 / 3 4"], ["1 2 3 / 4 5 6 / 7 8 9"]],
  "tree-dfs-order": [
    ["1"],
    ["1 2 3 4 5", { order: "1" }],
    ["1 2 3 4 5", { order: "3" }],
    ["1 null 2 null 3", { order: "2" }],
    ["1 2 null 3", { order: "3" }],
    ["1 2 3 4 5 6 7 8 9 10 11 12 13 14 15", { order: "2" }],
  ],
  "tree-bfs-levels": [["1"], ["1 2"], ["1 null 2 null 3"], ["1 2 3 4 5 6 7"]],
  "bst-search": [
    ["8 3 10 1 6 null 14", { x: "6" }],
    ["8 3 10 1 6 null 14", { x: "8" }],
    ["5", { x: "1" }],
    ["5", { x: "9" }],
    ["2 1 3", { x: "-5" }],
  ],
  "tree-bottom-up": [["1"], ["1 2"], ["1 2 null 4 5 6 null null 7"], ["1 null 2 null 3"]],
  "heap-top-k": [
    ["5", { k: "1" }],
    ["7, 2, 9, 4, 1, 8, 5", { k: "3" }],
    ["1, 1, 1", { k: "2" }],
    ["9, 8, 7, 6, 5", { k: "5" }],
  ],
  "two-heaps-median": [["7"], ["1, 2, 3, 4, 5"], ["5, 5, 5"], ["-3, 10"]],
  "kway-merge": [["1 2 3"], ["1 | | 2"], ["1 1 | 1 1"], ["5 | 1 | 3 | 2"]],
  "recursion-subsets": [["7"], ["1, 2"], ["4, 3, 2, 1"]],
  "trie-insert-search": [
    ["app apple bat ? app"],
    ["app apple bat ? cat"],
    ["app ? apple"],
    ["a ? a"],
    ["app app ? ap"],
  ],
  "graph-bfs": [
    ["0-1 2-3"],
    ["0-1 1-2 2-0"],
    ["0-1 0-2 1-3 2-3 3-4", { start: "4" }],
    ["0-1 0-2 0-3 0-4 0-5 0-6 0-7 0-8 0-9 1-2 3-4 5-6"],
  ],
  "graph-dfs": [
    ["0-1 2-3"],
    ["0-1 1-2 2-0"],
    ["0-1 0-2 1-3 2-3 3-4", { start: "3" }],
    ["0-1 1-2 2-3 3-4 4-5 5-6 6-7 7-8 8-9"],
  ],
  "grid-flood-fill": [
    ["0"],
    ["1"],
    ["111/111"],
    ["101/010/101"],
    ["11111111/11111111/11111111/11111111/11111111/11111111"],
  ],
  "topo-sort-kahn": [["0>1 1>2 2>1 2>3"], ["1>0"], ["0>1 1>2 0>2"], ["0>1 1>0"]],
  "union-find": [
    ["0-1"],
    ["0-1 1-0"],
    ["0-1 2-3 0-3 4-5 4-0 0?5 2?4"],
    ["0-1 1-2 2-3 3-4 4-5 5-6 6-7 7-8 8-9"],
    ["0-1 2-3 0-2 4-5 6-7 4-6 0-4 7?3"],
  ],
  dijkstra: [
    ["0-1:1 2-3:1"],
    ["0-1:0 1-2:0"],
    ["0-1:4 0-2:1 2-1:2 1-3:1 2-3:5", { start: "3" }],
    ["0-1:10 0-2:1 2-3:1 3-1:1"],
  ],
  "dp-1d": [["5"], ["0, 0"], ["1, 2, 3, 1"], ["2 1 1 2"]],
  "dp-knapsack-01": [
    ["5:10"],
    ["1:1 1:1 1:1 1:1 1:1", { capacity: "12" }],
    ["2:3 3:4 4:5 5:6", { capacity: "5" }],
  ],
  "dp-lcs": [["a a"], ["abc def"], ["aa a"], ["abcdefgh hgfedcba"]],
  "dp-lis": [["5"], ["1 2 3 4"], ["4 3 2 1"], ["3 4 1"], ["2 2 2"]],
  "binary-search-answer": [
    ["1 1 1", { h: "3" }],
    ["20", { h: "1" }],
    ["20 20", { h: "99" }],
    ["3 6 7 11", { h: "4" }],
  ],
  kadane: [["5"], ["-3 -1 -2"], ["1 2 3"], ["0 0"]],
  "merge-intervals": [["1-4 2-3"], ["1-3 3-5"], ["5-6"], ["8-10 1-3 2-6"], ["0-20 1-2 3-4"]],
}

/** Every caption, question, option and reason of a frame */
function texts(frame: Frame): Localized[] {
  const p = frame.predict
  return [frame.say, ...(p ? [p.ask, p.why, ...p.options.map((o) => o.label)] : [])]
}

function trace(scene: Scene, text: string, given: Record<string, string> = {}) {
  const params = readParams(scene, given)
  if (!params.ok) throw new Error(JSON.stringify(params.problem))
  return runScene(scene, text, params.value as Params)
}

it("registers every scene once, by its id", () => {
  // No fixed count: BAD_INPUTS below must list every scene, which catches a missing one
  expect(new Set(SCENE_IDS).size).toBe(SCENE_IDS.length)
  for (const id of SCENE_IDS) expect(SCENES[id]?.id).toBe(id)
  expect(Object.keys(BAD_INPUTS).sort()).toEqual([...SCENE_IDS].sort())
})

describe.each(SCENE_IDS)("scene %s", (id) => {
  const scene = SCENES[id]!
  const result = runScene(scene, scene.input.default, defaultParams(scene))
  const frames = result.ok ? result.value.frames : []
  const codeLines = localized(scene.code, "vi").split("\n").length

  it("traces its default input into frames", () => {
    expect(result.ok ? null : result.problem).toBeNull()
    expect(frames.length).toBeGreaterThan(2)
  })

  it("has the same code lines in both languages", () => {
    expect(localized(scene.code, "en").split("\n")).toHaveLength(codeLines)
    expect(typeof scene.code === "object" && scene.code.en).toBeTruthy()
  })

  it("gives every frame code lines inside the code and views with unique ids", () => {
    for (const frame of frames) {
      expect(frame.lines.length).toBeGreaterThan(0)
      for (const line of frame.lines) {
        expect(line).toBeGreaterThanOrEqual(1)
        expect(line).toBeLessThanOrEqual(codeLines)
      }
      expect(frame.views.length).toBeGreaterThan(0)
      const ids = frame.views.map((v) => v.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it("writes every caption and question in Vietnamese and English", () => {
    for (const text of frames.flatMap(texts)) {
      expect(localized(text, "vi").trim()).not.toBe("")
      if (typeof text === "object") expect(text.en?.trim()).toBeTruthy()
    }
  })

  it("asks 1 to 3 questions, each with distinct options and its answer among them", () => {
    const asked = frames.flatMap((f) => (f.predict ? [f.predict] : []))
    expect(asked.length).toBeGreaterThanOrEqual(1)
    expect(asked.length).toBeLessThanOrEqual(3)
    for (const predict of asked) {
      const values = predict.options.map((o) => o.value)
      expect(values.length).toBeGreaterThanOrEqual(2)
      expect(new Set(values).size).toBe(values.length)
      expect(values).toContain(predict.answer)
    }
  })

  it("freezes its frames, so no two frames share a mutable object", () => {
    expect(Object.isFrozen(frames[0])).toBe(true)
    expect(Object.isFrozen(frames[0]!.views[0])).toBe(true)
    if (frames.length > 1) expect(frames[0]!.views[0]).not.toBe(frames[1]!.views[0])
  })

  it("writes its input back in a form that parses to the same value", () => {
    const value = scene.input.parse(scene.input.default)
    expect(value).not.toBeNull()
    expect(scene.input.parse(scene.input.format(value))).toEqual(value)
    expect(result.ok && result.value.text).toBe(scene.input.format(value))
  })

  it.each(BAD_INPUTS[id] ?? [])("rejects the input %j", (text) => {
    const run = runScene(scene, text, defaultParams(scene))
    expect(run.ok).toBe(false)
    expect(!run.ok && run.problem.kind).toMatch(/^(badInput|invalidInput)$/)
  })

  it.each(MORE_INPUTS[id] ?? [])("traces %j too", (text, given) => {
    const run = trace(scene, text, given)
    expect(run.ok ? null : run.problem).toBeNull()
    for (const frame of run.ok ? run.value.frames : []) {
      for (const predict of frame.predict ? [frame.predict] : []) {
        expect(predict.options.map((o) => o.value)).toContain(predict.answer)
        expect(predict.options.length).toBeGreaterThanOrEqual(2)
      }
    }
  })
})

describe("scene parameters", () => {
  const scene = SCENES["sliding-window-fixed"]!

  it("reads whole numbers within the range", () => {
    expect(readParams(scene, { k: "2" })).toEqual({ ok: true, value: { k: 2 } })
  })

  it("rejects a value out of range, a non-number and an unknown key", () => {
    expect(readParams(scene, { k: "0" })).toMatchObject({
      ok: false,
      problem: { kind: "badParam" },
    })
    expect(readParams(scene, { k: "two" })).toMatchObject({
      ok: false,
      problem: { kind: "badParam" },
    })
    expect(readParams(scene, { kk: "2" })).toMatchObject({
      ok: false,
      problem: { kind: "unknownKey", key: "kk" },
    })
  })

  it("checks a parameter against the input", () => {
    const run = runScene(scene, "1, 2", { k: 3 })
    expect(run).toMatchObject({ ok: false, problem: { kind: "invalidInput" } })
  })
})
