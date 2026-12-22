import { describe, expect, it } from "vitest"
import { parseQuizBlock } from "@/components/common/markdown-blocks"
import { comparesOfTopic, comparesWith, splitTitle } from "@/content/compares"
import { buildContent, dataFiles } from "@/content/load"
import { localize } from "@/content/localize"
import { parseBlocks } from "@/components/common/markdown"

describe("splitTitle", () => {
  it("takes an opening # or ## heading as the title", () => {
    expect(splitTitle("# A vs B\n\n## Tóm tắt\nText")).toEqual({
      title: "A vs B",
      body: "## Tóm tắt\nText",
    })
    expect(splitTitle("\n## A vs B {#top}\nText")).toEqual({ title: "A vs B", body: "Text" })
  })

  it("leaves a page without an opening heading whole", () => {
    expect(splitTitle("Intro\n# Later")).toEqual({ body: "Intro\n# Later" })
    expect(splitTitle("### Small\nText")).toEqual({ body: "### Small\nText" })
  })
})

describe("comparesWith / comparesOfTopic", () => {
  const content = buildContent(
    new Map<string, unknown>([
      ["dsa/module.json", { topic: "t_dsa", title: "D" }],
      [
        "dsa/01-a.json",
        { id: "ph", name: "P", items: ["a", "b", "c"].map((id) => ({ id, title: id })) },
      ],
      ["dsa/compare/a-vs-b.vi.md", "---\nitems: a, b\n---\n# A vs B"],
      ["dsa/compare/b-vs-c.vi.md", "---\nitems: b, c\n---\n# B vs C"],
    ])
  )

  it("finds the pages that include an item", () => {
    expect(comparesWith(content, "b").map((c) => c.id)).toEqual(["a-vs-b", "b-vs-c"])
    expect(comparesWith(content, "c").map((c) => c.id)).toEqual(["b-vs-c"])
    expect(comparesWith(content, "nope")).toEqual([])
  })

  it("finds the pages of a topic", () => {
    expect(comparesOfTopic(content, "t_dsa")).toHaveLength(2)
    expect(comparesOfTopic(content, "t_java")).toEqual([])
  })
})

// The comparison pages in data/: the layout data/README.md sets for them
describe("data/ comparison pages", () => {
  const content = buildContent(dataFiles)
  const SECTIONS = [
    "Tóm tắt",
    "Dấu hiệu phân biệt",
    "Một bài, hai cách",
    "Bài để luyện phân biệt",
    "Tự kiểm tra",
    "Tài liệu tham khảo",
  ]
  const compares = [...content.compares.values()]

  it("exist", () => {
    expect(compares.length).toBeGreaterThan(0)
  })

  for (const compare of compares) {
    describe(compare.id, () => {
      const text = localize(compare.text, "vi") ?? ""
      const { title, body } = splitTitle(text)
      const blocks = parseBlocks(body)

      it("has a title and the sections in order", () => {
        expect(title).toBeTruthy()
        const sections = blocks.flatMap((b) => (b.kind === "h" && b.level === 2 ? [b.text] : []))
        expect(sections).toEqual(SECTIONS)
      })

      it("has a quiz of 4 to 5 questions that parses", () => {
        const quizzes = blocks.filter((b) => b.kind === "code" && b.lang === "quiz")
        expect(quizzes).toHaveLength(1)
        const quiz = quizzes[0]
        const result = parseQuizBlock(quiz?.kind === "code" ? quiz.code : "")
        if (!result.ok) throw new Error(JSON.stringify(result.error))
        expect(result.questions.length).toBeGreaterThanOrEqual(4)
        expect(result.questions.length).toBeLessThanOrEqual(5)
      })

      it("names practice problems that its items hold", () => {
        const start = blocks.findIndex((b) => b.kind === "h" && b.text === "Bài để luyện phân biệt")
        const list = blocks[start + 1]
        expect(list?.kind).toBe("ul")
        const names =
          list?.kind === "ul" ? list.items.map((i) => i.match(/^\*\*(.+?)\*\*/)?.[1]) : []
        const known = new Set(
          compare.items.flatMap((id) =>
            (content.items.get(id)?.item.problems ?? []).map((p) => localize(p.title, "vi"))
          )
        )
        expect(names.length).toBeGreaterThanOrEqual(3)
        for (const name of names) expect(known, String(name)).toContain(name)
      })
    })
  }
})
