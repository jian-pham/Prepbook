import { describe, expect, it } from "vitest"
import { buildContent } from "@/content/load"
import {
  hitHref,
  lessonEntries,
  lessonHeadings,
  matchScore,
  plainInline,
  rankPalette,
  type PaletteEntry,
} from "@/components/shell/palette"

const entry = (title: string, extra: Partial<PaletteEntry<null>> = {}): PaletteEntry<null> => ({
  key: title,
  group: "actions",
  title,
  value: null,
  ...extra,
})

const titles = (groups: ReturnType<typeof rankPalette<null>>) =>
  groups.map((g) => [g.group, g.entries.map((e) => e.title)])

describe("matchScore", () => {
  it("ignores accents and case", () => {
    expect(matchScore(entry("Sổ lỗi"), "so loi")).toBeGreaterThan(0)
    expect(matchScore(entry("Đoán pattern"), "DOAN")).toBeGreaterThan(0)
    expect(matchScore(entry("Sổ lỗi"), "so lai")).toBeLessThan(0)
  })

  it("needs every word, in any order", () => {
    expect(matchScore(entry("Sliding Window"), "window slid")).toBeGreaterThan(0)
    expect(matchScore(entry("Sliding Window"), "window stack")).toBeLessThan(0)
  })

  it("ranks the start of the title, then a word start, then anywhere", () => {
    const start = matchScore(entry("Stack basics"), "stack")
    const word = matchScore(entry("Monotonic stack"), "stack")
    const inside = matchScore(entry("Haystack"), "stack")
    expect(start).toBeGreaterThan(word)
    expect(word).toBeGreaterThan(inside)
  })

  it("puts a title match before a detail match, and that before a keyword match", () => {
    const title = matchScore(entry("Theme"), "theme")
    const detail = matchScore(entry("Colours", { detail: "theme" }), "theme")
    const keyword = matchScore(entry("Colours", { keywords: "theme" }), "theme")
    expect(title).toBeGreaterThan(detail)
    expect(detail).toBeGreaterThan(keyword)
    expect(keyword).toBeGreaterThan(0)
  })

  it("keeps an entry found inside its notes, behind the title matches", () => {
    const found = matchScore(entry("Two Pointers", { matched: true }), "invariant")
    expect(found).toBeGreaterThan(0)
    expect(found).toBeLessThan(matchScore(entry("Loop invariant"), "invariant"))
  })
})

describe("rankPalette", () => {
  const entries = [
    entry("Mở sổ lỗi"),
    entry("Bắt đầu buổi học"),
    entry("Monotonic Stack", { group: "notes" }),
    entry("Stack", { group: "notes" }),
    entry("Stack là gì?", { group: "lessons", detail: "Stack" }),
  ]

  it("lists only the actions, in order, for an empty query", () => {
    expect(titles(rankPalette(entries, "  "))).toEqual([
      ["actions", ["Mở sổ lỗi", "Bắt đầu buổi học"]],
    ])
  })

  it("groups the matches, best first, and drops empty groups", () => {
    expect(titles(rankPalette(entries, "stack"))).toEqual([
      ["notes", ["Stack", "Monotonic Stack"]],
      ["lessons", ["Stack là gì?"]],
    ])
  })

  it("cuts each group to its limit", () => {
    const many = Array.from({ length: 12 }, (_, i) => entry(`Stack ${i}`, { group: "notes" }))
    const [notes] = rankPalette(many, "stack", { notes: 5 })
    expect(notes?.entries).toHaveLength(5)
    // Equal scores keep the order given
    expect(notes?.entries.map((e) => e.title)).toEqual([0, 1, 2, 3, 4].map((i) => `Stack ${i}`))
  })
})

describe("lessonHeadings", () => {
  it("reads ## and ### headings outside fenced code, without ids and inline marks", () => {
    const text = [
      "# Lý thuyết {#theory}",
      "## Sliding Window là gì? {#what}",
      "Text",
      "```java",
      "## not a heading",
      "```",
      "### Cửa sổ `co` lại **khi nào**",
      "#### too deep",
      "## [Link](https://example.com) here",
    ].join("\n")
    expect(lessonHeadings(text)).toEqual([
      { title: "Sliding Window là gì?", anchor: "what" },
      { title: "Cửa sổ co lại khi nào" },
      { title: "Link here" },
    ])
  })

  it("strips inline marks", () => {
    expect(plainInline("**Two** `Pointers`")).toBe("Two Pointers")
  })
})

describe("lessonEntries", () => {
  const files = new Map<string, unknown>([
    ["dsa/module.json", { topic: "t_dsa", title: "DSA" }],
    [
      "dsa/01-basics.json",
      {
        id: "basics",
        name: "Basics",
        items: [
          { id: "win", title: { vi: "Cửa sổ trượt", en: "Sliding Window" } },
          { id: "bare", title: "No lesson" },
        ],
      },
    ],
    ["dsa/lessons/win.vi.md", "## Khi nào dùng {#when}\nText\n### Ví dụ"],
  ])
  const content = buildContent(files)

  it("lists each lesson's title, then its headings, pointing at the item", () => {
    const entries = lessonEntries(content, "vi")
    expect(entries.map((e) => [e.title, e.detail, e.value])).toEqual([
      ["Cửa sổ trượt", undefined, { itemId: "win", topicId: "t_dsa", heading: false }],
      [
        "Khi nào dùng",
        "Cửa sổ trượt",
        { itemId: "win", topicId: "t_dsa", anchor: "when", heading: true },
      ],
      [
        "Ví dụ",
        "Cửa sổ trượt",
        { itemId: "win", topicId: "t_dsa", anchor: undefined, heading: true },
      ],
    ])
    expect(new Set(entries.map((e) => e.key)).size).toBe(entries.length)
  })

  it("falls back to the lesson in the default language", () => {
    expect(lessonEntries(content, "en")[0]?.title).toBe("Sliding Window")
    expect(lessonEntries(content, "en")).toHaveLength(3)
  })
})

describe("hitHref", () => {
  it("opens material on its pattern, or its own link without one", () => {
    const base = { kind: "resource", id: "r", title: "T", url: "https://x.dev/" } as const
    expect(hitHref({ ...base, patternId: "pt_a" })).toBe("#/pattern/pt_a")
    expect(hitHref(base)).toBe("https://x.dev/")
  })
})
