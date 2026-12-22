import { describe, expect, it } from "vitest"
import { buildContent, compareTopicId, dataFiles, loadContent, modulesOf } from "@/content/load"
import { LEGACY_MODULE } from "@/progress/legacy"

describe("data/ content", () => {
  it("matches the schema and the naming rules", () => {
    const result = loadContent()
    if (!result.ok) throw result.error // prints the file and what is wrong
    expect(result.content.modules.length).toBeGreaterThan(0)
  })

  it("indexes every item by id", () => {
    const content = buildContent(dataFiles)
    const count = content.modules.flatMap((m) => m.phases).reduce((n, p) => n + p.items.length, 0)
    expect(content.items.size).toBe(count)
  })

  it("keeps the module the old app's progress is keyed by", () => {
    const content = buildContent(dataFiles)
    expect(content.modules.map((m) => m.id)).toContain(LEGACY_MODULE)
  })

  it("reads the lessons from their Markdown files", () => {
    const lessons = [...dataFiles.keys()].filter((path) => path.endsWith(".md"))
    expect(lessons.length).toBeGreaterThan(0)
    const content = buildContent(dataFiles)
    const lesson = content.items.get("p1-twoptr")?.item.lesson
    // Lessons open with a part (# Lý thuyết) or, in older ones, a step (## ...)
    expect(lesson).toEqual({ vi: expect.stringMatching(/^#{1,2} /) })
    // The same object is reached through the phases
    const viaPhase = content.modules
      .flatMap((m) => m.phases)
      .flatMap((p) => p.items)
      .find((i) => i.id === "p1-twoptr")
    expect(viaPhase?.lesson).toBe(lesson)
  })
})

describe("buildContent", () => {
  const meta = (topic = "t_dsa") => ({ topic, title: "T" })
  const phase = (id: string, ...itemIds: string[]) => ({
    id,
    name: id,
    items: itemIds.map((itemId) => ({ id: itemId, title: itemId })),
  })
  const build = (entries: [string, unknown][]) => buildContent(new Map(entries))

  it("orders phases by file name and groups modules by topic", () => {
    const content = build([
      ["java/module.json", meta("t_java")],
      ["java/01-collections.json", phase("java-collections", "java-hashmap")],
      ["dsa/module.json", meta()],
      ["dsa/02-later.json", phase("dsa-later", "b")],
      ["dsa/00-first.json", phase("dsa-first", "a")],
    ])
    expect(content.modules.map((m) => m.id)).toEqual(["dsa", "java"])
    expect(content.modules[0]?.phases.map((p) => p.id)).toEqual(["dsa-first", "dsa-later"])
    expect(modulesOf(content, "t_java").map((m) => m.id)).toEqual(["java"])
    expect(content.items.get("java-hashmap")?.module.topicId).toBe("t_java")
  })

  it("rejects an id used twice, even across modules", () => {
    expect(() =>
      build([
        ["dsa/module.json", meta()],
        ["dsa/01-a.json", phase("p1", "x")],
        ["java/module.json", meta("t_java")],
        ["java/01-b.json", phase("p2", "x")],
      ])
    ).toThrow(/java\/01-b\.json: id "x" is already used in dsa\/01-a\.json/)
  })

  it("names the file and field of a schema error", () => {
    const result = loadContent(
      new Map<string, unknown>([
        ["dsa/module.json", meta()],
        ["dsa/01-a.json", { id: "p1", name: "P", items: [{ id: "x", title: "X", resource: [] }] }],
      ])
    )
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.file).toBe("dsa/01-a.json")
      expect(result.error.message).toMatch(/resource/)
    }
  })

  it("rejects an id that is not kebab-case", () => {
    expect(() =>
      build([
        ["dsa/module.json", meta()],
        ["dsa/01-a.json", phase("p1", "Two_Pointers")],
      ])
    ).toThrow(/kebab-case/)
  })

  it("rejects a topic that is not a default one", () => {
    expect(() =>
      build([
        ["dsa/module.json", meta("t_nope")],
        ["dsa/01-a.json", phase("p1", "x")],
      ])
    ).toThrow(/must be one of t_dsa/)
  })

  it("enforces where files sit and how they are named", () => {
    const ok: [string, unknown][] = [["dsa/module.json", meta()]]
    expect(() => build([...ok, ["stray.json", {}]])).toThrow(/stray\.json: must sit directly/)
    expect(() => build([...ok, ["dsa/deep/01-a.json", {}]])).toThrow(/must sit directly/)
    expect(() => build([["Big Module/module.json", meta()]])).toThrow(/kebab-case/)
    expect(() => build([...ok, ["dsa/phase-1.json", {}]])).toThrow(/named like "01-/)
    expect(() => build([...ok, ["dsa/1-a.json", {}]])).toThrow(/named like "01-/)
    expect(() =>
      build([...ok, ["dsa/01-a.json", phase("p1", "x")], ["dsa/01-b.json", phase("p2", "y")]])
    ).toThrow(/dsa\/01-b\.json: order 01 is already used by 01-a\.json/)
  })

  it("needs a module.json and at least one phase per module", () => {
    expect(() => build([["dsa/01-a.json", phase("p1", "x")]])).toThrow(
      /dsa\/module\.json: file not found/
    )
    expect(() => build([["dsa/module.json", meta()]])).toThrow(/has no phase files/)
  })

  it("accepts notes only for the sections of the module's topic", () => {
    const withNotes = (topic: string, notes: unknown) =>
      build([
        ["m/module.json", meta(topic)],
        ["m/01-a.json", { id: "p1", name: "P", items: [{ id: "x", title: "X", notes }] }],
      ])
    const notes = { recognition: { vi: ["- a"], en: "- a" }, template: ["```java", "```"] }
    expect(withNotes("t_dsa", notes).items.get("x")?.item.notes).toEqual(notes)
    expect(() => withNotes("t_sd", notes)).toThrow(
      /item "x": notes\.recognition is not a section of a design topic/
    )
    expect(() => withNotes("t_dsa", { recognize: "-" })).toThrow(/recognize/)
  })

  describe("lessons", () => {
    const base: [string, unknown][] = [
      ["dsa/module.json", meta()],
      ["dsa/01-a.json", phase("ph-a", "win", "few")],
      ["java/module.json", meta("t_java")],
      ["java/01-b.json", phase("java-b", "java-x")],
    ]

    it("fills item.lesson from one Markdown file per language", () => {
      const content = build([
        ...base,
        ["dsa/lessons/win.vi.md", String.fromCharCode(0xfeff) + "## Cửa sổ là gì?\r\nHai đầu.\r\n"],
        ["dsa/lessons/win.en.md", "## What is a window?\nTwo ends.\n"],
        ["java/lessons/java-x.vi.md", "## X\n"],
      ])
      expect(content.items.get("win")?.item.lesson).toEqual({
        vi: "## Cửa sổ là gì?\nHai đầu.",
        en: "## What is a window?\nTwo ends.",
      })
      expect(content.items.get("java-x")?.item.lesson).toEqual({ vi: "## X" })
      expect(content.items.get("few")?.item.lesson).toBeUndefined()
    })

    it("rejects a lesson still written in the JSON, naming the file to move it to", () => {
      expect(() =>
        build([
          ["dsa/module.json", meta()],
          [
            "dsa/01-a.json",
            { id: "p1", name: "P", items: [{ id: "x", title: "X", lesson: ["# a"] }] },
          ],
        ])
      ).toThrow(
        /dsa\/01-a\.json: item "x": "lesson" is no longer written in the JSON: move its text to dsa\/lessons\/x\.<language>\.md/
      )
    })

    it("checks where a lesson file sits and how it is named", () => {
      const misplaced =
        /a lesson sits in data\/<module>\/lessons\/ and is named "<item id>\.<language>\.md"/
      for (const path of [
        "dsa/win.vi.md",
        "dsa/lesson/win.vi.md",
        "dsa/lessons/win.md",
        "dsa/lessons/win.fr.md",
        "dsa/lessons/Win.vi.md",
        "dsa/lessons/deep/win.vi.md",
        "notes.md",
      ])
        expect(() => build([...base, [path, "## A"]]), path).toThrow(misplaced)
    })

    it("needs an item of the folder's module", () => {
      expect(() => build([...base, ["dsa/lessons/nope.vi.md", "## A"]])).toThrow(
        /dsa\/lessons\/nope\.vi\.md: "nope" is not an item in data\//
      )
      // A phase id is not an item either
      expect(() => build([...base, ["dsa/lessons/ph-a.vi.md", "## A"]])).toThrow(/not an item/)
      expect(() => build([...base, ["dsa/lessons/java-x.vi.md", "## A"]])).toThrow(
        /item "java-x" belongs to the java module: move this file to java\/lessons\//
      )
    })

    it("rejects an empty lesson", () => {
      expect(() => build([...base, ["dsa/lessons/win.vi.md", " \r\n\n"]])).toThrow(
        /dsa\/lessons\/win\.vi\.md: the lesson is empty/
      )
    })
  })

  describe("compares", () => {
    const base: [string, unknown][] = [
      ["dsa/module.json", meta()],
      ["dsa/01-a.json", phase("ph-a", "win", "prefix", "sum")],
      ["java/module.json", meta("t_java")],
      ["java/01-b.json", phase("java-b", "java-x")],
    ]
    const page = (items: string, body = "# A vs B\n\n## Tóm tắt\nText.") =>
      `---\nitems: ${items}\n---\n${body}\n`

    it("reads the front block and one text per language", () => {
      const content = build([
        ...base,
        [
          "dsa/compare/win-vs-prefix.vi.md",
          String.fromCharCode(0xfeff) + page("win, prefix").replace(/\n/g, "\r\n"),
        ],
        ["dsa/compare/win-vs-prefix.en.md", "---\nitems:win,prefix\n---\n\n\n# A vs B\n"],
        ["java/compare/java-vs-dsa.vi.md", page("java-x, win, sum")],
      ])
      const compare = content.compares.get("win-vs-prefix")
      expect(compare?.module.id).toBe("dsa")
      expect(compare?.items).toEqual(["win", "prefix"])
      expect(compare?.text).toEqual({ vi: "# A vs B\n\n## Tóm tắt\nText.", en: "# A vs B" })
      // Items of any module; the page belongs to the module that holds it
      expect(content.compares.get("java-vs-dsa")?.module.topicId).toBe("t_java")
      expect([...content.compares.keys()]).toEqual(["win-vs-prefix", "java-vs-dsa"])
      // Lessons are untouched
      expect(content.items.get("win")?.item.lesson).toBeUndefined()
    })

    it("checks where a page sits and how it is named", () => {
      const misplaced = /a comparison page sits in data\/<module>\/compare\/ and is named/
      for (const path of [
        "dsa/compare/a.md",
        "dsa/compare/a.fr.md",
        "dsa/compare/Win-Prefix.vi.md",
        "dsa/compare/deep/a.vi.md",
      ])
        expect(() => build([...base, [path, page("win, prefix")]]), path).toThrow(misplaced)
      expect(() => build([...base, ["nope/compare/a.vi.md", page("win, prefix")]])).toThrow(
        /nope\/compare\/a\.vi\.md: "nope" is not a module: it has no nope\/module\.json/
      )
    })

    it("checks the front block", () => {
      const fails = (text: string, error: RegExp) =>
        expect(() => build([...base, ["dsa/compare/a.vi.md", text]]), text).toThrow(error)
      fails("# A\n", /dsa\/compare\/a\.vi\.md: line 1 must be "---"; a comparison page starts with/)
      fails("---\nitems: win, prefix\n# A\n", /the front block has no closing "---"/)
      fails("---\nwin, prefix\n---\n# A", /line 2: a front block line is "<field>: <value>"/)
      fails("---\ntitle: A\n---\n# A", /line 2: "title" is not a front block field \(items\)/)
      fails("---\n\n---\n# A", /the front block has no "items" line/)
      fails("---\nitems: win\nitems: sum\n---\n# A", /line 3: "items" is given twice/)
      fails("---\nitems: win, Prefix\n---\n# A", /items: "Prefix" is not an item id/)
      fails("---\nitems: win,, prefix\n---\n# A", /items: "" is not an item id/)
      fails("---\nitems: win, win\n---\n# A", /items: "win" is listed twice/)
      fails("---\nitems: win\n---\n# A", /a comparison needs at least two items/)
      fails("---\nitems: win, nope\n---\n# A", /items: "nope" is not an item in data\//)
      fails("---\nitems: win, ph-a\n---\n# A", /"ph-a" is not an item/)
      fails("---\nitems: win, prefix\n---\n \n", /the page has no text after the front block/)
    })

    it("needs the same items in every language, and an id unique across modules", () => {
      expect(() =>
        build([
          ...base,
          ["dsa/compare/a.vi.md", page("win, prefix")],
          ["dsa/compare/a.en.md", page("prefix, win")],
        ])
      ).toThrow(
        /dsa\/compare\/a\.vi\.md: items: win, prefix differs from dsa\/compare\/a\.en\.md \(prefix, win\)/
      )
      expect(() =>
        build([
          ...base,
          ["dsa/compare/a.vi.md", page("win, prefix")],
          ["java/compare/a.vi.md", page("java-x, win")],
        ])
      ).toThrow(
        /java\/compare\/a\.vi\.md: compare id "a" is already used in dsa\/compare\/a\.vi\.md/
      )
    })

    it("finds a page's topic from the bundled paths", () => {
      const files = new Map<string, unknown>([
        ...base,
        ["java/compare/java-vs-dsa.vi.md", page("java-x, win")],
      ])
      expect(compareTopicId("java-vs-dsa", files)).toBe("t_java")
      expect(compareTopicId("nope", files)).toBeUndefined()
    })
  })

  describe("requires", () => {
    const item = (id: string, requires?: string[]) => ({ id, title: id, requires })
    const dsa = (...files: [string, { id: string; title: string }[]][]): [string, unknown][] => [
      ["dsa/module.json", meta()],
      ...files.map(([name, items]): [string, unknown] => [
        `dsa/${name}`,
        { id: `ph-${name.slice(0, 2)}`, name: "P", items },
      ]),
    ]

    it("accepts earlier items in the module and items of any other module", () => {
      const content = build([
        ...dsa(
          ["01-a.json", [item("a"), item("b", ["a"])]],
          ["02-b.json", [item("c", ["a", "b", "java-x"])]]
        ),
        ["java/module.json", meta("t_java")],
        ["java/01-x.json", { id: "java-p", name: "P", items: [item("java-x", ["a"])] }],
      ])
      expect(content.items.get("c")?.item.requires).toEqual(["a", "b", "java-x"])
    })

    it("rejects an id that is not an item in data/", () => {
      expect(() => build(dsa(["01-a.json", [item("a", ["nope"])]]))).toThrow(
        /dsa\/01-a\.json: item "a": requires "nope", which is not an item/
      )
      // A phase id is not an item either
      expect(() => build(dsa(["01-a.json", [item("a", ["ph-01"])]]))).toThrow(/not an item/)
    })

    it("rejects an item that requires itself", () => {
      expect(() => build(dsa(["01-a.json", [item("a", ["a"])]]))).toThrow(
        /dsa\/01-a\.json: item "a" requires itself/
      )
    })

    it("rejects a requirement further down the same module", () => {
      expect(() => build(dsa(["01-a.json", [item("a", ["b"]), item("b")]]))).toThrow(
        /dsa\/01-a\.json: item "a": requires "b", which comes later in the dsa module/
      )
      expect(() =>
        build(dsa(["01-a.json", [item("a", ["c"])]], ["02-b.json", [item("c")]]))
      ).toThrow(/comes later/)
    })
  })

  describe("variants", () => {
    const url = (slug: string) => `https://leetcode.com/problems/${slug}/`
    const withItem = (item: object): [string, unknown][] => [
      ["dsa/module.json", meta()],
      ["dsa/01-a.json", { id: "ph-a", name: "P", items: [item, { id: "other", title: "O" }] }],
    ]
    const variants = [
      { id: "fixed", title: "Fixed" },
      { id: "longest", title: "Longest", see: "other" },
    ]

    it("accepts problems naming the item's variants, with or without a role", () => {
      const content = build(
        withItem({
          id: "win",
          title: "W",
          variants,
          problems: [
            { title: "A", url: url("a"), variant: "fixed", role: "example" },
            { title: "B", url: url("b"), variant: "longest" },
            { title: "C", url: url("c") },
          ],
        })
      )
      expect(content.items.get("win")?.item.variants?.map((v) => v.id)).toEqual([
        "fixed",
        "longest",
      ])
    })

    it("rejects a variant listed twice", () => {
      expect(() =>
        build(withItem({ id: "win", title: "W", variants: [variants[0], variants[0]] }))
      ).toThrow(/item "win": variant "fixed" is listed twice/)
    })

    it("rejects a problem naming a variant the item does not have", () => {
      expect(() =>
        build(
          withItem({
            id: "win",
            title: "W",
            variants,
            problems: [{ title: "A", url: url("a"), variant: "shortest" }],
          })
        )
      ).toThrow(/names variant "shortest", which is not in this item's variants \(fixed, longest\)/)
    })

    it("rejects a role without a variant, and a `see` that is not an item", () => {
      expect(() =>
        build(
          withItem({
            id: "win",
            title: "W",
            problems: [{ title: "A", url: url("a"), role: "solo" }],
          })
        )
      ).toThrow(/has a role but no variant/)
      expect(() =>
        build(withItem({ id: "win", title: "W", variants: [{ id: "x", title: "X", see: "nope" }] }))
      ).toThrow(/variant "x" sees "nope", which is not an item/)
    })
  })
})
