import { describe, expect, it } from "vitest"
import { buildContent } from "@/content/load"
import { problemIdFor } from "@/notebook/ids"
import { EPOCH, patternFromItem } from "@/notebook/migrate"
import type { Pattern } from "@/notebook/schema"
import { samplesFrom } from "@/notebook/suggestions"
import { NO_VARIANTS, variantLookups } from "@/notebook/variants"

const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`

const content = buildContent(
  new Map<string, unknown>([
    ["dsa/module.json", { topic: "t_dsa", title: "DSA" }],
    [
      "dsa/01-a.json",
      {
        id: "p1",
        name: "P1",
        items: [
          {
            id: "win",
            title: "Window",
            variants: [
              { id: "fixed", title: "Fixed" },
              { id: "count", title: "Count", core: false },
            ],
            problems: [
              { title: "A", url: lc("a"), variant: "count" },
              { title: "B", url: lc("b") },
              { title: "C", url: lc("c"), variant: "fixed" },
              // The same problem twice: the first one counts
              { title: "A again", url: `${lc("a")}description/`, variant: "fixed" },
            ],
          },
          { id: "plain", title: "Plain", problems: [{ title: "D", url: lc("d") }] },
        ],
      },
    ],
  ])
)

const patternOf = (itemId: string): Pattern =>
  patternFromItem(content, itemId, "vi", EPOCH)!.pattern

describe("variantLookups", () => {
  it("lists the item's variants, core unless data/ says otherwise", () => {
    const lookups = variantLookups(content)
    expect(lookups.variants(patternOf("win"))).toEqual([
      { id: "fixed", core: true },
      { id: "count", core: false },
    ])
    expect(lookups.variants(patternOf("plain"))).toEqual([])
  })

  it("gives each problem of the item the variant data/ names, in data/'s order", () => {
    const problems = variantLookups(content).dataProblems(patternOf("win"))
    expect([...problems]).toEqual([
      [problemIdFor(lc("a")), "count"],
      [problemIdFor(lc("b")), undefined],
      [problemIdFor(lc("c")), "fixed"],
    ])
  })

  it("has nothing for a pattern made by hand, and travels with the samples", () => {
    const own = { ...patternOf("win"), sourceId: undefined }
    expect(variantLookups(content).variants(own)).toEqual([])
    expect(NO_VARIANTS.dataProblems(own).size).toBe(0)
    expect(samplesFrom(content).variants(patternOf("win"))).toHaveLength(2)
  })
})
