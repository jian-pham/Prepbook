import { describe, expect, it } from "vitest"
import { isFencedBlock, parseQuizBlock } from "@/components/common/markdown-blocks"

describe("isFencedBlock", () => {
  it("knows the registered block types only", () => {
    expect(isFencedBlock("viz")).toBe(true)
    expect(isFencedBlock("quiz")).toBe(true)
    expect(isFencedBlock("parsons")).toBe(true)
    expect(isFencedBlock("java")).toBe(false)
    expect(isFencedBlock("constructor")).toBe(false)
  })
})

describe("parseQuizBlock", () => {
  it("reads several questions, the starred option being the answer", () => {
    const source = [
      "q: First?",
      "- a",
      "- b *",
      "why: Because **b**.",
      "",
      "  q: Second?  ",
      "- `x` *",
      "- y",
      "- z",
      "why: x it is",
    ].join("\r\n")
    expect(parseQuizBlock(source)).toEqual({
      ok: true,
      questions: [
        { question: "First?", options: ["a", "b"], answer: 1, why: "Because **b**." },
        { question: "Second?", options: ["`x`", "y", "z"], answer: 0, why: "x it is" },
      ],
    })
  })

  const errorOf = (...lines: string[]) => {
    const result = parseQuizBlock(lines.join("\n"))
    return result.ok ? undefined : result.error
  }

  it("reports what is wrong and on which line", () => {
    expect(errorOf("", "  ")).toEqual({ code: "empty" })
    expect(errorOf("- a *", "q: late")).toEqual({ code: "beforeQuestion", line: 1 })
    expect(errorOf("q: Q", "* a", "- b *")).toEqual({ code: "unknownLine", line: 2 })
    expect(errorOf("q: Q", "Answer: a")).toEqual({ code: "unknownLine", line: 2 })
    expect(errorOf("q:   ", "- a")).toEqual({ code: "emptyText", line: 1 })
    expect(errorOf("q: Q", "-", "- b *")).toEqual({ code: "emptyText", line: 2 })
    expect(errorOf("q: Q", "- a", "- b *", "why: 1", "why: 2")).toEqual({
      code: "twoWhy",
      line: 5,
    })
  })

  it("checks each question once read: two options or more, one answer, a why", () => {
    const ok = ["q: A", "- a", "- b *", "why: w"]
    expect(errorOf(...ok, "", "q: B", "- only *", "why: w")).toEqual({
      code: "fewOptions",
      line: 6,
    })
    expect(errorOf(...ok, "q: B", "- a", "- b", "why: w")).toEqual({ code: "noAnswer", line: 5 })
    expect(errorOf("q: B", "- a *", "- b *", "why: w")).toEqual({ code: "manyAnswers", line: 1 })
    expect(errorOf("q: B", "- a *", "- b")).toEqual({ code: "noWhy", line: 1 })
  })

  it("needs a space before the star, so a starred word stays an option", () => {
    expect(errorOf("q: Q", "- a*", "- b", "why: w")).toEqual({ code: "noAnswer", line: 1 })
  })
})
