import { describe, expect, it } from "vitest"
import { buildContent } from "@/content/load"
import {
  CHEATSHEET_SECTIONS,
  NO_SAMPLE_NOTES,
  cheatSheet,
  cheatSheetMarkdown,
  sampleNotesFrom,
  sectionMarkdown,
  type CheatSheetInput,
} from "@/notebook/cheatsheet"
import { NO_SAMPLES } from "@/notebook/logic"
import { EPOCH, patternFromItem, withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook, type Notebook, type Pattern } from "@/notebook/schema"
import { patternIdFor, samplesFrom } from "@/notebook/suggestions"
import { SECTION_TEMPLATES } from "@/notebook/templates"

const NOW = Date.parse("2026-11-16T12:00:00Z")
const TEMPLATE = "```java\nint left = 0;\n```"

// Synthetic: the real data/ is being edited, so the tests never lean on it
const content = buildContent(
  new Map<string, unknown>([
    ["dsa/module.json", { topic: "t_dsa", title: "DSA" }],
    [
      "dsa/01-basics.json",
      {
        id: "basics",
        name: "Basics",
        items: [
          {
            id: "arr",
            title: "Array",
            problems: [{ title: "a", url: "https://leetcode.com/problems/a/", level: "Easy" }],
            notes: {
              recognition: { vi: ["- mảng"], en: ["- array"] },
              template: [TEMPLATE],
              pitfalls: { vi: "- lệch 1", en: "- off by one" },
            },
          },
          {
            id: "hash",
            title: "Hashing",
            problems: [{ title: "h", url: "https://leetcode.com/problems/h/", level: "Easy" }],
            notes: { recognition: { vi: "- đếm", en: "- count" } },
          },
        ],
      },
    ],
    [
      "dsa/02-more.json",
      {
        id: "more",
        name: "More",
        items: [
          {
            id: "win",
            title: "Window",
            problems: [{ title: "w", url: "https://leetcode.com/problems/w/", level: "Easy" }],
          },
        ],
      },
    ],
  ])
)
const samples = samplesFrom(content)

/** The patterns of these data/ items, with their sections as given */
function notebookWith(sections: Record<string, Record<string, string>>): Notebook {
  const nb = withDefaultTopics(emptyNotebook(), "vi")
  for (const [itemId, filled] of Object.entries(sections)) {
    const made = patternFromItem(content, itemId, "vi", EPOCH)!
    nb.phases[made.phase.id] = made.phase
    nb.patterns[made.pattern.id] = { ...made.pattern, sections: filled }
  }
  return nb
}

const input = (nb: Notebook, change: Partial<CheatSheetInput> = {}): CheatSheetInput => ({
  nb,
  topic: nb.topics.t_dsa!,
  now: NOW,
  samples,
  sampleNote: sampleNotesFrom(content, "dsa", "en"),
  startedOnly: false,
  ...change,
})

const names = (sheet: ReturnType<typeof cheatSheet>) =>
  sheet.phases.map((p) => [p.phase?.name ?? null, p.patterns.map((x) => x.pattern.name)])

describe("cheatSheet", () => {
  it("lists the patterns in roadmap order, phase by phase", () => {
    const nb = notebookWith({ win: {}, hash: {}, arr: {} })
    const sheet = cheatSheet(input(nb))
    expect(names(sheet)).toEqual([
      ["Basics", ["Array", "Hashing"]],
      ["More", ["Window"]],
    ])
    expect(sheet).toMatchObject({ shown: 3, total: 3 })
  })

  it("keeps only the patterns started when asked", () => {
    const nb = notebookWith({ arr: { recognition: "- my own signal" }, hash: {}, win: {} })
    const sheet = cheatSheet(input(nb, { startedOnly: true }))
    expect(names(sheet)).toEqual([["Basics", ["Array"]]])
    expect(sheet.phases[0]!.patterns[0]!.level).toBe(1)
    expect(sheet).toMatchObject({ shown: 1, total: 3 })
  })

  it("prefers the user's own words and falls back to the sample, marked", () => {
    // Recognition: the copied sample plus a line of the user's; pitfalls: the sample only
    const nb = notebookWith({
      arr: { recognition: "- mảng\n\n- my own signal", pitfalls: "- lệch 1" },
    })
    const [array] = cheatSheet(input(nb)).phases[0]!.patterns
    expect(array!.sections).toEqual([
      { key: "recognition", text: "- my own signal", sample: false, code: false },
      // The section is empty: data/'s sample, in the language asked
      { key: "template", text: TEMPLATE, sample: true, code: true },
      { key: "pitfalls", text: "- off by one", sample: true, code: false },
    ])
  })

  it("keeps the sample copied in when data/ no longer offers it, and skips empty sections", () => {
    const nb = notebookWith({ hash: { pitfalls: "- an old sample" } })
    const old = (pattern: Pattern, key: string) =>
      key === "pitfalls" && pattern.id === patternIdFor("hash") ? ["- an old sample"] : []
    const [hashing] = cheatSheet(
      input(nb, { samples: { ...samples, texts: old }, sampleNote: NO_SAMPLE_NOTES })
    ).phases[0]!.patterns
    expect(hashing!.sections).toEqual([
      { key: "pitfalls", text: "- an old sample", sample: true, code: false },
    ])
  })

  it("puts patterns in no phase last", () => {
    const nb = notebookWith({ arr: {} })
    nb.patterns.pt_loose = { ...nb.patterns[patternIdFor("arr")]!, id: "pt_loose", name: "Loose" }
    nb.patterns.pt_loose.phaseId = null
    nb.patterns.pt_loose.sourceId = undefined
    expect(names(cheatSheet(input(nb)))).toEqual([
      ["Basics", ["Array"]],
      [null, ["Loose"]],
    ])
  })

  it("shows the whole section template for other kinds of topic", () => {
    expect(CHEATSHEET_SECTIONS.dsa).toEqual(["recognition", "template", "pitfalls"])
    expect(CHEATSHEET_SECTIONS.concept).toEqual(SECTION_TEMPLATES.concept)
    const nb = withDefaultTopics(emptyNotebook(), "vi")
    nb.patterns.pt_jvm = {
      id: "pt_jvm",
      updatedAt: EPOCH,
      topicId: "t_java",
      phaseId: null,
      name: "JVM",
      order: 0,
      theory: true,
      sections: { what: "runs bytecode", when: "always" },
      requires: [],
      related: [],
      createdAt: EPOCH,
    }
    const sheet = cheatSheet(
      input(nb, { topic: nb.topics.t_java!, samples: NO_SAMPLES, sampleNote: NO_SAMPLE_NOTES })
    )
    expect(sheet.phases[0]!.patterns[0]!.sections.map((s) => s.key)).toEqual(["what", "when"])
  })
})

describe("sectionMarkdown", () => {
  it("fences a template typed without a fence", () => {
    expect(sectionMarkdown({ key: "template", text: "int x;", sample: false, code: true })).toBe(
      "```\nint x;\n```"
    )
    expect(sectionMarkdown({ key: "template", text: TEMPLATE, sample: false, code: true })).toBe(
      TEMPLATE
    )
    expect(sectionMarkdown({ key: "pitfalls", text: "- a", sample: false, code: false })).toBe(
      "- a"
    )
  })
})

describe("cheatSheetMarkdown", () => {
  it("writes phases, patterns with their level, and sections with the sample marked", () => {
    const nb = notebookWith({ arr: { recognition: "- my own signal" }, win: {} })
    const sheet = cheatSheet(input(nb, { startedOnly: true }))
    const text = cheatSheetMarkdown(sheet, {
      title: "DSA cheat sheet",
      noPhase: "No phase",
      sample: "sample",
      level: (level) => `L${level}`,
      section: (key) => key.toUpperCase(),
    })
    expect(text).toBe(
      [
        "# DSA cheat sheet",
        "## Basics",
        "### Array · L1",
        "**RECOGNITION**",
        "- my own signal",
        "**TEMPLATE** _(sample)_",
        TEMPLATE,
        "**PITFALLS** _(sample)_",
        "- off by one",
      ].join("\n\n") + "\n"
    )
  })
})
