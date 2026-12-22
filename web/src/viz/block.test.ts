import { describe, expect, it } from "vitest"
import { parseVizSource, prepareBlock } from "./block"

describe("parseVizSource", () => {
  it("reads scene, input, predict and the other keys as parameters", () => {
    const source = [
      "scene: sliding-window-shortest",
      "",
      "# a comment",
      "input: 1, 2, 4, 3",
      "predict: FALSE",
      "target: 6",
    ].join("\n")
    expect(parseVizSource(source)).toEqual({
      ok: true,
      value: {
        scene: "sliding-window-shortest",
        input: "1, 2, 4, 3",
        predict: false,
        params: { target: "6" },
      },
    })
  })

  it("turns Guess first on by default and leaves the input to the scene", () => {
    expect(parseVizSource("scene: stack-brackets\r\n")).toEqual({
      ok: true,
      value: { scene: "stack-brackets", input: undefined, predict: true, params: {} },
    })
  })

  it("needs a scene line", () => {
    expect(parseVizSource("input: abc")).toEqual({ ok: false, problem: { kind: "noScene" } })
    expect(parseVizSource("")).toEqual({ ok: false, problem: { kind: "noScene" } })
  })

  it("rejects a line that is not key: value, and a predict that is not true or false", () => {
    expect(parseVizSource("scene: x\nthis is prose")).toEqual({
      ok: false,
      problem: { kind: "badLine", line: 2, text: "this is prose" },
    })
    expect(parseVizSource("scene: x\npredict: maybe")).toEqual({
      ok: false,
      problem: { kind: "badPredict", value: "maybe" },
    })
  })
})

describe("prepareBlock", () => {
  it("traces a known scene with the block's input and parameters", () => {
    const block = prepareBlock("scene: two-pointers-opposite\ninput: [2, 7, 11, 15]\ntarget: 9")
    expect(block.ok).toBe(true)
    if (!block.ok) return
    expect(block.value.scene.id).toBe("two-pointers-opposite")
    expect(block.value.run.text).toBe("2, 7, 11, 15")
    expect(block.value.run.params).toEqual({ target: 9 })
    expect(block.value.run.frames.length).toBeGreaterThan(1)
    expect(block.value.predict).toBe(true)
  })

  it("uses the scene's default input when the block has none", () => {
    const block = prepareBlock("scene: sliding-window-longest")
    expect(block.ok && block.value.run.text).toBe("abcbdab")
  })

  it("explains an unknown scene, an unknown key, a bad parameter and a bad input", () => {
    expect(prepareBlock("scene: bubble-sort")).toEqual({
      ok: false,
      problem: { kind: "unknownScene", id: "bubble-sort" },
    })
    expect(prepareBlock("scene: toString")).toMatchObject({
      ok: false,
      problem: { kind: "unknownScene" },
    })
    expect(prepareBlock("scene: sliding-window-fixed\nkk: 3")).toMatchObject({
      ok: false,
      problem: { kind: "unknownKey", key: "kk", scene: "sliding-window-fixed" },
    })
    expect(prepareBlock("scene: sliding-window-fixed\nk: 99")).toMatchObject({
      ok: false,
      problem: { kind: "badParam", name: "k" },
    })
    expect(prepareBlock("scene: two-pointers-same\ninput: 3, 2, 1")).toMatchObject({
      ok: false,
      problem: { kind: "invalidInput" },
    })
    expect(prepareBlock("scene: stack-brackets\ninput: (x)")).toMatchObject({
      ok: false,
      problem: { kind: "badInput", text: "(x)" },
    })
  })
})
