import { describe, expect, it } from "vitest"
import { buildContent } from "@/content/load"
import {
  MIN_PATTERNS,
  OPTION_COUNT,
  TODAY_QUESTIONS,
  confusions,
  drillPatterns,
  drillRound,
  drillToday,
  recognitionOf,
  recognitionStats,
  weakestFirst,
  type DrillInput,
} from "@/notebook/drill"
import { problemIdFor } from "@/notebook/ids"
import { EPOCH, patternFromItem, withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook, type Guess, type Notebook } from "@/notebook/schema"
import { patternIdFor, samplesFrom } from "@/notebook/suggestions"
import { todayPlan } from "@/notebook/today"

const NOW = Date.parse("2026-11-16T12:00:00Z")
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString()
const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`
const p = (slug: string, extra: Record<string, unknown> = {}) => ({
  title: slug,
  url: lc(slug),
  level: "Easy",
  ...extra,
})
const brief = (slug: string, extra: Record<string, unknown> = {}) =>
  p(slug, { brief: { vi: `đề ${slug}`, en: `brief ${slug}` }, ...extra })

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
          { id: "arr", title: "Array", problems: [brief("a1"), brief("a2"), p("a3")] },
          { id: "hash", title: "Hashing", problems: [brief("h1"), brief("h2")] },
          { id: "sort", title: "Sorting", problems: [p("s1")] },
          // Lists h1 as well: never a wrong option for h1
          { id: "dup", title: "Also h1", problems: [p("h1"), p("d1")] },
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
            variants: [
              { id: "fixed", title: "Fixed", signal: "size k" },
              { id: "longest", title: "Longest" },
            ],
            problems: [
              brief("w1", { variant: "fixed" }),
              brief("w2", { variant: "longest" }),
              brief("w3"),
            ],
          },
          { id: "prefix", title: "Prefix Sum", problems: [brief("p1")] },
          { id: "two", title: "Two Pointers", problems: [p("t1")] },
          { id: "bigo", title: "Big-O" },
        ],
      },
    ],
    ["dsa/compare/win-vs-two.vi.md", "---\nitems: win, two\n---\nSo sánh"],
    ["java/module.json", { topic: "t_java", title: "Java" }],
    [
      "java/01-core.json",
      { id: "core", name: "Core", items: [{ id: "jvm", title: "JVM", problems: [brief("j1")] }] },
    ],
  ])
)
const samples = samplesFrom(content)

/** These data/ items as patterns; the started ones hold a note of the user's own (Learning) */
function notebook(started: string[], added: string[] = []): Notebook {
  const nb = withDefaultTopics(emptyNotebook(), "vi")
  for (const itemId of [...started, ...added]) {
    const { phase, pattern } = patternFromItem(content, itemId, "vi", EPOCH)!
    nb.phases[phase.id] = phase
    nb.patterns[pattern.id] = started.includes(itemId)
      ? { ...pattern, sections: { recognition: "mine" } }
      : pattern
  }
  return nb
}

let seq = 0
const guess = (slug: string, answer: string, picked: string, at = daysAgo(1)): Guess => ({
  id: `g${++seq}`,
  updatedAt: at,
  at,
  problemId: problemIdFor(lc(slug)),
  answer,
  guess: picked,
})

const withGuesses = (nb: Notebook, ...guesses: Guess[]): Notebook => ({
  ...nb,
  guesses: { ...nb.guesses, ...Object.fromEntries(guesses.map((g) => [g.id, g])) },
})

const input = (nb: Notebook): DrillInput => ({ content, nb, now: NOW, samples })
const slugOf = (url: string) => url.split("/").at(-2)

describe("drillPatterns", () => {
  it("takes patterns at Learning or better made from items with briefs", () => {
    const nb = notebook(["arr", "hash", "sort"], ["win"])
    // sort has no brief, win is not started
    expect(drillPatterns(content, nb, NOW, samples).map((d) => d.entry.item.id)).toEqual([
      "arr",
      "hash",
    ])
  })

  it("lists only the problems that have a brief", () => {
    const [arr] = drillPatterns(content, notebook(["arr"]), NOW, samples)
    expect(arr?.problems.map((x) => slugOf(x.problem.url))).toEqual(["a1", "a2"])
  })

  it("leaves out the patterns of a deleted topic", () => {
    const nb = notebook(["arr", "jvm"])
    nb.topics.t_java = { ...nb.topics.t_java!, deleted: true }
    expect(drillPatterns(content, nb, NOW, samples).map((d) => d.entry.item.id)).toEqual(["arr"])
  })
})

describe("drillRound", () => {
  it("is empty while fewer than two patterns qualify", () => {
    expect(drillRound(input(notebook(["arr"], ["hash"])), 10, 1)).toEqual([])
    expect(MIN_PATTERNS).toBe(2)
  })

  it("asks each problem once, never the same pattern twice in a row while another is left", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const round = drillRound(input(notebook(["arr", "hash", "win"])), 10, seed)
      // 2 + 2 + 3 problems with a brief
      expect(round).toHaveLength(7)
      expect(new Set(round.map((q) => q.problemId)).size).toBe(7)
      const answers = round.map((q) => q.answer)
      // Interleaved until only one pattern has problems left
      const lastSwitch = answers.findLastIndex((a, i) => i > 0 && a !== answers[i - 1])
      for (let i = 1; i <= lastSwitch; i++) expect(answers[i]).not.toBe(answers[i - 1])
    }
  })

  it("stops at the size asked for and is the same for the same seed", () => {
    const nb = notebook(["arr", "hash", "win"])
    const round = drillRound(input(nb), 5, 42)
    expect(round).toHaveLength(5)
    expect(drillRound(input(nb), 5, 42)).toEqual(round)
  })

  it("offers the answer and up to three other items of its module that have problems", () => {
    const nb = notebook(["arr", "hash", "win", "prefix"])
    for (let seed = 1; seed <= 20; seed++) {
      for (const q of drillRound(input(nb), 10, seed)) {
        expect(q.options).toContain(q.answer)
        expect(q.options).toHaveLength(OPTION_COUNT)
        expect(new Set(q.options).size).toBe(OPTION_COUNT)
        expect(q.options).not.toContain("bigo")
        expect(q.options).not.toContain("jvm")
        // dup lists h1 too: it would be right as well
        if (slugOf(q.problem.url) === "h1") expect(q.options).not.toContain("dup")
      }
    }
  })

  it("prefers look-alikes: a comparison page, the same phase, a pattern being learned", () => {
    const nb = notebook(["arr", "hash", "win", "prefix"])
    const win = drillRound(input(nb), 10, 7).filter((q) => q.answer === "win")
    expect(win.length).toBeGreaterThan(0)
    for (const q of win) {
      // two: compared with win, same phase; prefix: same phase, learning
      expect(q.options).toEqual(expect.arrayContaining(["two", "prefix"]))
      expect(q.options).not.toContain("sort")
    }
  })

  it("puts in a pattern the user mixed up with the answer before", () => {
    const nb = withGuesses(notebook(["arr", "hash"]), guess("h2", "hash", "sort", daysAgo(90)))
    for (let seed = 1; seed <= 10; seed++) {
      for (const q of drillRound(input(nb), 10, seed).filter((q) => q.answer === "hash")) {
        expect(q.options).toContain("sort")
      }
    }
  })

  it("asks the problems not asked lately first", () => {
    const nb = withGuesses(notebook(["arr", "hash"]), guess("a1", "arr", "arr", daysAgo(1)))
    for (let seed = 1; seed <= 10; seed++) {
      const order = drillRound(input(nb), 10, seed)
        .filter((q) => q.answer === "arr")
        .map((q) => slugOf(q.problem.url))
      expect(order).toEqual(["a2", "a1"])
    }
  })

  it("asks about weaker patterns more often", () => {
    const strong = Array.from({ length: 10 }, () => guess("a1", "arr", "arr"))
    const weak = Array.from({ length: 10 }, () => guess("h1", "hash", "arr"))
    const nb = withGuesses(notebook(["arr", "hash", "win"]), ...strong, ...weak)
    const first = { arr: 0, hash: 0 }
    for (let seed = 1; seed <= 60; seed++) {
      const answer = drillRound(input(nb), 1, seed)[0]?.answer
      if (answer === "arr" || answer === "hash") first[answer]++
    }
    expect(first.hash).toBeGreaterThan(first.arr * 2)
  })

  it("adds a variant question when the problem names one of several variants", () => {
    const round = drillRound(input(notebook(["arr", "win"])), 10, 3)
    const bySlug = new Map(round.map((q) => [slugOf(q.problem.url), q]))
    expect(bySlug.get("w1")?.variant).toEqual({ answer: "fixed", options: ["fixed", "longest"] })
    expect(bySlug.get("w2")?.variant?.answer).toBe("longest")
    expect(bySlug.get("w3")?.variant).toBeUndefined()
    expect(bySlug.get("a1")?.variant).toBeUndefined()
  })
})

describe("recognition", () => {
  const nb = withGuesses(
    notebook(["arr", "hash"]),
    guess("a1", "arr", "arr", daysAgo(0)),
    guess("a2", "arr", "hash", daysAgo(29)),
    guess("a1", "arr", "hash", daysAgo(30)),
    guess("h1", "hash", "hash", daysAgo(2))
  )

  it("counts the questions about a pattern answered right in the last 30 days", () => {
    expect(recognitionStats(nb, NOW).get("arr")).toEqual({ right: 1, total: 2 })
    // Picking hash wrongly does not count against hash
    expect(recognitionStats(nb, NOW).get("hash")).toEqual({ right: 1, total: 1 })
    expect(recognitionOf(nb, nb.patterns[patternIdFor("arr")]!, NOW)).toEqual({
      right: 1,
      total: 2,
    })
  })

  it("has nothing for a pattern not asked about lately", () => {
    const old = withGuesses(notebook(["arr"]), guess("a1", "arr", "arr", daysAgo(40)))
    expect(recognitionOf(old, old.patterns[patternIdFor("arr")]!, NOW)).toBeUndefined()
  })

  it("never counts towards the level or a deleted guess", () => {
    const deleted = { ...guess("h2", "hash", "hash", daysAgo(0)), deleted: true }
    expect(recognitionStats(withGuesses(nb, deleted), NOW).get("hash")?.total).toBe(1)
  })

  it("lists the weakest first", () => {
    const stats = new Map([
      ["a", { right: 4, total: 5 }],
      ["b", { right: 1, total: 2 }],
      ["c", { right: 2, total: 4 }],
    ])
    expect(weakestFirst(stats).map(([id]) => id)).toEqual(["c", "b", "a"])
  })
})

describe("confusions", () => {
  it("counts each pair of items mixed up, either way, most often first", () => {
    expect(
      confusions([
        { answer: "win", guess: "prefix" },
        { answer: "prefix", guess: "win" },
        { answer: "arr", guess: "hash" },
        { answer: "arr", guess: "arr" },
      ])
    ).toEqual([
      { a: "prefix", b: "win", count: 2 },
      { a: "arr", b: "hash", count: 1 },
    ])
  })
})

describe("drillToday", () => {
  it("offers five questions once two patterns qualify and nothing was guessed today", () => {
    expect(drillToday(input(notebook(["arr"])))).toBeUndefined()
    const nb = notebook(["arr", "hash"])
    expect(drillToday(input(nb))).toEqual({ questions: TODAY_QUESTIONS, minutes: 5 })
    expect(drillToday(input(withGuesses(nb, guess("a1", "arr", "arr", daysAgo(1)))))).toBeDefined()
    expect(
      drillToday(input(withGuesses(nb, guess("a1", "arr", "arr", daysAgo(0)))))
    ).toBeUndefined()
  })

  it("goes after the reviews in today's plan and counts against the budget", () => {
    const nb = notebook(["arr", "hash"])
    const today = { content, nb, now: NOW, samples, lang: "vi" as const, lastTopicId: null }
    const plan = todayPlan(today, 60)
    expect(plan.drill).toEqual({ questions: 5, minutes: 5 })
    expect(plan.minutes).toBe(5 + (plan.learn?.minutes ?? 0))
    // A due review of 25 minutes fills a 28-minute budget: no room for the drill
    const url = lc("a1")
    const problemId = problemIdFor(url)
    const busy: Notebook = {
      ...nb,
      problems: {
        [problemId]: {
          id: problemId,
          updatedAt: EPOCH,
          url,
          title: "a1",
          level: "easy",
          patternIds: [patternIdFor("arr")],
          notes: "",
          variants: {},
          createdAt: EPOCH,
        },
      },
      attempts: {
        at1: {
          id: "at1",
          updatedAt: daysAgo(5),
          problemId,
          at: daysAgo(5),
          minutes: 25,
          outcome: "solution",
          mistakes: [],
          note: "",
          code: "",
          lang: "",
        },
      },
    }
    expect(todayPlan({ ...today, nb: busy }, 28).drill).toBeUndefined()
    expect(todayPlan({ ...today, nb: busy }, 30).drill).toBeDefined()
  })
})
