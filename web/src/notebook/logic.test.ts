import { describe, expect, it } from "vitest"
import { DAY_MS, addDays } from "@/lib/dates"
import {
  cardDueAt,
  dueCards,
  NO_SAMPLES,
  withCardSchedule,
  fold,
  patternStatus,
  problemSchedule,
  problemVariant,
  search,
  streakDays,
  variantProblems,
  type SampleTexts,
} from "@/notebook/logic"
import type { VariantRef } from "@/notebook/variants"
import {
  emptyNotebook,
  type Attempt,
  type Card,
  type Grade,
  type Notebook,
  type Outcome,
  type Pattern,
} from "@/notebook/schema"
import { dayKey } from "@/lib/dates"

const NOW = Date.parse("2026-10-25T12:00:00Z")
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString()

let seq = 0
const attempt = (
  problemId: string,
  at: string,
  outcome: Outcome,
  extra: Partial<Attempt> = {}
): Attempt => ({
  id: `a${++seq}`,
  updatedAt: at,
  problemId,
  at,
  minutes: 20,
  outcome,
  mistakes: [],
  note: "",
  code: "",
  lang: "",
  ...extra,
})

function notebook(
  problems: Record<string, Attempt[]>,
  patternExtra: Partial<Pattern> = {}
): Notebook {
  const nb = emptyNotebook()
  nb.topics.t = {
    id: "t",
    updatedAt: daysAgo(90),
    name: "DSA",
    kind: "dsa",
    color: "blue",
    order: 0,
  }
  nb.patterns.p = {
    id: "p",
    updatedAt: daysAgo(90),
    topicId: "t",
    phaseId: null,
    name: "Sliding Window",
    order: 0,
    theory: false,
    sections: {},
    requires: [],
    related: [],
    createdAt: daysAgo(90),
    ...patternExtra,
  }
  for (const [id, attempts] of Object.entries(problems)) {
    nb.problems[id] = {
      id,
      updatedAt: daysAgo(90),
      url: `https://leetcode.com/problems/${id}/`,
      title: id,
      level: "medium",
      patternIds: ["p"],
      notes: "",
      variants: {},
      createdAt: daysAgo(90),
    }
    for (const a of attempts) nb.attempts[a.id] = a
  }
  return nb
}

/** Lookups for a pattern whose item has these variants and lists these problems (id -> variant) */
const withVariants = (
  variants: VariantRef[],
  dataProblems: Record<string, string | undefined> = {}
): SampleTexts => ({
  ...NO_SAMPLES,
  variants: () => variants,
  dataProblems: () => new Map(Object.entries(dataProblems)),
})

describe("problemSchedule", () => {
  it("redoes after 1 day when the solution was read, 3 when a hint was needed", () => {
    expect(problemSchedule([attempt("x", daysAgo(0), "solution")]).dueAt).toBe(
      addDays(daysAgo(0), 1)
    )
    expect(problemSchedule([attempt("x", daysAgo(0), "hint")]).dueAt).toBe(addDays(daysAgo(0), 3))
  })

  it("waits longer after each solve alone in a row", () => {
    const one = [attempt("x", daysAgo(30), "hint"), attempt("x", daysAgo(20), "alone")]
    expect(problemSchedule(one).dueAt).toBe(addDays(daysAgo(20), 7))
    const two = [...one, attempt("x", daysAgo(10), "alone")]
    expect(problemSchedule(two).dueAt).toBe(addDays(daysAgo(10), 14))
  })

  it("schedules nothing for a problem only carried over from the old app", () => {
    expect(
      problemSchedule([attempt("x", daysAgo(100), "alone", { imported: true })]).dueAt
    ).toBeNull()
    expect(problemSchedule([]).dueAt).toBeNull()
  })
})

describe("patternStatus", () => {
  it("is not started with nothing, learning with any note", () => {
    expect(patternStatus(notebook({}), notebook({}).patterns.p!, NOW, NO_SAMPLES).level).toBe(0)
    const nb = notebook({}, { sections: { idea: "two pointers" } })
    expect(patternStatus(nb, nb.patterns.p!, NOW, NO_SAMPLES).level).toBe(1)
  })

  it("is not started by what came in with a suggestion: sample theory, untried problems", () => {
    const sample = "Grow right, shrink left"
    const samples: SampleTexts = {
      ...NO_SAMPLES,
      texts: (_, key) => (key === "idea" ? [sample] : []),
    }
    const nb = notebook({ a: [], b: [] }, { sections: { idea: sample } })
    nb.resources.r = {
      id: "r",
      updatedAt: daysAgo(1),
      url: "https://usaco.guide/silver/two-pointers",
      title: "Two Pointers",
      kind: "article",
      patternIds: ["p"],
      takeaway: "",
      createdAt: daysAgo(1),
    }
    expect(patternStatus(nb, nb.patterns.p!, NOW, samples).level).toBe(0)

    // Each thing the user does starts it: own words, a try, a takeaway
    const own = {
      ...nb,
      patterns: { p: { ...nb.patterns.p!, sections: { idea: `${sample}\n\nmine` } } },
    }
    expect(patternStatus(own, own.patterns.p!, NOW, samples).level).toBe(1)
    const tried = { ...nb, attempts: { x: attempt("a", daysAgo(1), "hint", { id: "x" }) } }
    expect(patternStatus(tried, tried.patterns.p!, NOW, samples).level).toBe(1)
    const read = { ...nb, resources: { r: { ...nb.resources.r!, takeaway: "both ends" } } }
    expect(patternStatus(read, read.patterns.p!, NOW, samples).level).toBe(1)
  })

  it("is 'got it' after 3 problems solved alone", () => {
    const nb = notebook({
      a: [attempt("a", daysAgo(2), "alone")],
      b: [attempt("b", daysAgo(2), "alone")],
      c: [attempt("c", daysAgo(2), "hint")],
    })
    expect(patternStatus(nb, nb.patterns.p!, NOW, NO_SAMPLES).level).toBe(1)
    // The store never edits a notebook in place: a change is a new object
    const next = {
      ...nb,
      attempts: { ...nb.attempts, extra: attempt("c", daysAgo(1), "alone", { id: "extra" }) },
    }
    const status = patternStatus(next, next.patterns.p!, NOW, NO_SAMPLES)
    expect(status.level).toBe(2)
    expect(status.outcomes).toEqual({ alone: 3, hint: 0, solution: 0, todo: 0 })
  })

  it("is mastered when 3 problems were redone alone 7+ days after the first try, nothing late", () => {
    const redone = (id: string) => [
      attempt(id, daysAgo(12), "hint"),
      attempt(id, daysAgo(4), "alone"),
    ]
    const nb = notebook({ a: redone("a"), b: redone("b"), c: redone("c") })
    const status = patternStatus(nb, nb.patterns.p!, NOW, NO_SAMPLES)
    expect(status.reviewedAlone).toBe(3)
    expect(status.level).toBe(3)
  })

  it("drops a level when something is more than 7 days late", () => {
    const nb = notebook({
      a: [attempt("a", daysAgo(40), "alone")], // due 7 days after: 33 days late
      b: [attempt("b", daysAgo(2), "alone")],
      c: [attempt("c", daysAgo(2), "alone")],
    })
    const status = patternStatus(nb, nb.patterns.p!, NOW, NO_SAMPLES)
    expect(status.overdue).toBeGreaterThan(7)
    expect(status.level).toBe(1)
  })

  describe("with variants", () => {
    // Core: fixed, longest, shortest (no problem anywhere); extra practice: other
    const samples = withVariants(
      [
        { id: "fixed", core: true },
        { id: "longest", core: true },
        { id: "shortest", core: true },
        { id: "other", core: false },
      ],
      { a: "fixed", b: "fixed", c: "longest", x: "other", y: undefined }
    )

    it("needs 3 solved alone and every core variant that has a problem covered", () => {
      const nb = notebook({
        a: [attempt("a", daysAgo(2), "alone")],
        b: [attempt("b", daysAgo(2), "alone")],
        c: [attempt("c", daysAgo(2), "hint")],
        d: [attempt("d", daysAgo(2), "alone")], // the user's own, under no variant
      })
      const status = patternStatus(nb, nb.patterns.p!, NOW, samples)
      expect(status.aloneSolved).toBe(3)
      expect(status.level).toBe(1)
      expect(status.variants).toEqual([
        { id: "fixed", core: true, problems: 2, covered: true, missing: false },
        { id: "longest", core: true, problems: 1, covered: false, missing: true },
        // No problem to cover it with: it does not hold the pattern back
        { id: "shortest", core: true, problems: 0, covered: false, missing: false },
        // Not core: extra practice, never holds it back
        { id: "other", core: false, problems: 1, covered: false, missing: false },
      ])

      // The user puts their own problem under the missing variant: Got it
      const tagged = {
        ...nb,
        problems: { ...nb.problems, d: { ...nb.problems.d!, variants: { p: "longest" } } },
      }
      const after = patternStatus(tagged, tagged.patterns.p!, NOW, samples)
      expect(after.level).toBe(2)
      expect(after.variants[1]).toMatchObject({ id: "longest", problems: 2, covered: true })
    })

    it("counts a problem data/ lists for the variant even when it is not in the pattern", () => {
      const nb = notebook({
        a: [attempt("a", daysAgo(2), "alone")],
        b: [attempt("b", daysAgo(2), "alone")],
        d: [attempt("d", daysAgo(2), "alone")],
      })
      // "c" (longest) is not in the notebook: the variant still has a problem, so it blocks
      expect(patternStatus(nb, nb.patterns.p!, NOW, samples).level).toBe(1)
      // Solved alone through another pattern, it covers the variant here too
      const solved = {
        ...nb,
        attempts: { ...nb.attempts, z: attempt("c", daysAgo(1), "alone", { id: "z" }) },
      }
      expect(patternStatus(solved, solved.patterns.p!, NOW, samples).level).toBe(2)
    })

    it("is not mastered while a core variant is missing, however many were redone", () => {
      const redone = (id: string) => [
        attempt(id, daysAgo(12), "hint"),
        attempt(id, daysAgo(4), "alone"),
      ]
      const nb = notebook({ a: redone("a"), b: redone("b"), d: redone("d"), c: [] })
      const status = patternStatus(nb, nb.patterns.p!, NOW, samples)
      expect(status.reviewedAlone).toBe(3)
      expect(status.level).toBe(1)
    })

    it("takes the user's choice of variant while the pattern still has it, else data/'s", () => {
      const nb = notebook({ a: [], d: [] })
      const p = nb.patterns.p!
      expect(problemVariant(nb, "a", p, samples)).toBe("fixed")
      expect(problemVariant(nb, "d", p, samples)).toBeUndefined()
      const chosen = {
        ...nb,
        problems: {
          ...nb.problems,
          a: { ...nb.problems.a!, variants: { p: "longest" } },
          d: { ...nb.problems.d!, variants: { p: "gone", other: "fixed" } },
        },
      }
      expect(problemVariant(chosen, "a", p, samples)).toBe("longest")
      // A variant data/ dropped, or one chosen in another pattern, does not count here
      expect(problemVariant(chosen, "d", p, samples)).toBeUndefined()
      // A pattern without variants: none, whatever was chosen
      expect(problemVariant(chosen, "a", p, NO_SAMPLES)).toBeUndefined()
    })

    it("lists each variant's problems: data/'s in data/'s order, then the user's as added", () => {
      const nb = notebook({ e: [], d: [], b: [] })
      nb.problems.d = { ...nb.problems.d!, variants: { p: "fixed" }, createdAt: daysAgo(80) }
      nb.problems.e = { ...nb.problems.e!, variants: { p: "fixed" }, createdAt: daysAgo(85) }
      expect(Object.fromEntries(variantProblems(nb, nb.patterns.p!, samples))).toEqual({
        fixed: ["a", "b", "e", "d"],
        longest: ["c"],
        shortest: [],
        other: ["x"],
      })
    })
  })

  it("theory: ticked done is 'got it', every card solid is mastered", () => {
    const nb = notebook({}, { theory: true, done: true })
    expect(patternStatus(nb, nb.patterns.p!, NOW, NO_SAMPLES).level).toBe(2)
    const next = { ...nb, cards: { ...nb.cards } }
    next.cards.c = {
      id: "c",
      updatedAt: daysAgo(1),
      patternId: "p",
      question: "Big-O of binary search?",
      answer: "O(log n)",
      reviews: [{ at: daysAgo(1), grade: "solid" }],
      createdAt: daysAgo(3),
    }
    expect(patternStatus(next, next.patterns.p!, NOW, NO_SAMPLES).level).toBe(3)
  })
})

describe("cards", () => {
  const newCard = (createdAt: string, reviews: Card["reviews"] = []): Card => ({
    id: "c",
    updatedAt: createdAt,
    patternId: "p",
    question: "q",
    answer: "a",
    reviews,
    createdAt,
  })
  const review = (at: string, grade: Grade) => ({ at, grade })
  const daysFrom = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / DAY_MS

  it("fixed: a new card is due the next day; grades push it back", () => {
    const card = newCard(daysAgo(0))
    expect(cardDueAt(card, "fixed")).toBe(addDays(daysAgo(0), 1))
    expect(cardDueAt({ ...card, reviews: [review(daysAgo(0), "fuzzy")] }, "fixed")).toBe(
      addDays(daysAgo(0), 3)
    )
    expect(cardDueAt({ ...card, reviews: [review(daysAgo(0), "forgot")] }, "fixed")).toBe(
      addDays(daysAgo(0), 1)
    )
  })

  it("fixed: solid again and again waits 7, 14, 30 days", () => {
    const solid = [review(daysAgo(60), "solid"), review(daysAgo(50), "solid")]
    const card = newCard(daysAgo(61), solid)
    expect(cardDueAt(newCard(daysAgo(61), solid.slice(0, 1)), "fixed")).toBe(
      addDays(daysAgo(60), 7)
    )
    expect(cardDueAt(card, "fixed")).toBe(addDays(daysAgo(50), 14))
    const third = { ...card, reviews: [...solid, review(daysAgo(30), "solid")] }
    expect(cardDueAt(third, "fixed")).toBe(addDays(daysAgo(30), 30))
  })

  it("fsrs: a new card is due the next day too", () => {
    expect(cardDueAt(newCard(daysAgo(0)), "fsrs")).toBe(addDays(daysAgo(0), 1))
  })

  it("fsrs: replaying the same reviews always gives the same date, in any stored order", () => {
    const reviews = [
      review(daysAgo(40), "solid"),
      review(daysAgo(35), "fuzzy"),
      review(daysAgo(30), "forgot"),
      review(daysAgo(28), "solid"),
    ]
    const due = cardDueAt(newCard(daysAgo(41), reviews), "fsrs")
    expect(cardDueAt(newCard(daysAgo(41), [...reviews]), "fsrs")).toBe(due)
    expect(cardDueAt(newCard(daysAgo(41), [...reviews].reverse()), "fsrs")).toBe(due)
    // A whole number of days after the last review: no same-day learning steps
    expect(Number.isInteger(daysFrom(daysAgo(28), due))).toBe(true)
  })

  it("fsrs: the gap grows with each Solid on time, and Forgot brings the card back sooner", () => {
    let card = newCard(daysAgo(400))
    let at = addDays(card.createdAt, 1)
    const gaps: number[] = []
    for (let i = 0; i < 5; i++) {
      card = { ...card, reviews: [...card.reviews, review(at, "solid")] }
      const due = cardDueAt(card, "fsrs")
      gaps.push(daysFrom(at, due))
      at = due
    }
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeGreaterThan(gaps[i - 1]!)

    const last = card.reviews.at(-1)!.at
    const solidGap = gaps.at(-1)!
    const forgot = { ...card, reviews: [...card.reviews.slice(0, -1), review(last, "forgot")] }
    expect(daysFrom(last, cardDueAt(forgot, "fsrs"))).toBeLessThan(solidGap)
  })

  it("the schedule reaches what is due and the level through the samples", () => {
    const nb = notebook({})
    nb.cards.c = newCard(daysAgo(10), [review(daysAgo(4), "solid")])
    // Fixed: 7 days after the first Solid. FSRS starts shorter for a new card.
    expect(dueCards(nb, NOW, "fixed")).toHaveLength(0)
    expect(dueCards(nb, NOW, "fsrs")).toHaveLength(1)
    const fsrsSamples = withCardSchedule(NO_SAMPLES, "fsrs")
    expect(patternStatus(nb, nb.patterns.p!, NOW, NO_SAMPLES).due).toBe(0)
    expect(patternStatus(nb, nb.patterns.p!, NOW, fsrsSamples).due).toBe(1)
    // One object per pair, so it can sit in memo deps
    expect(withCardSchedule(NO_SAMPLES, "fsrs")).toBe(fsrsSamples)
    expect(withCardSchedule(NO_SAMPLES, "fixed")).toBe(NO_SAMPLES)
  })
})

describe("streak", () => {
  it("counts days in a row, starting yesterday before today's first activity", () => {
    const activity = new Map(
      [dayKey(daysAgo(1)), dayKey(daysAgo(2)), dayKey(daysAgo(4))].map((k) => [k, 1])
    )
    expect(streakDays(activity, NOW)).toBe(2)
  })
})

describe("search", () => {
  it("finds notes without accents", () => {
    const nb = notebook({}, { sections: { recognition: "Nhận diện: đoạn con liên tiếp" } })
    expect(fold("Đoạn")).toBe("doan")
    expect(search(nb, "doan con").map((h) => h.id)).toEqual(["p"])
    expect(search(nb, "xyz")).toEqual([])
  })
})
