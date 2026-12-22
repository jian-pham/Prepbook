import { describe, expect, it } from "vitest"
import { buildContent } from "@/content/load"
import { problemIdFor } from "@/notebook/ids"
import { DEFAULT_PROBLEM_MINUTES } from "@/notebook/logic"
import { EPOCH, patternFromItem, withDefaultTopics } from "@/notebook/migrate"
import {
  emptyNotebook,
  type Attempt,
  type Notebook,
  type Outcome,
  type Pattern,
} from "@/notebook/schema"
import { patternIdFor, samplesFrom } from "@/notebook/suggestions"
import {
  CHECKPOINT_MINUTES,
  EXPLAIN_MINUTES,
  STUDY_MINUTES,
  dueReviews,
  learnNext,
  todayPlan,
  type TodayInput,
} from "@/notebook/today"

const NOW = Date.parse("2026-11-16T12:00:00Z")
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString()
const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`
const problems = (item: string) => [
  { title: `${item} 1`, url: lc(`${item}-1`), level: "Easy" },
  { title: `${item} 2`, url: lc(`${item}-2`), level: "Medium" },
  { title: `${item} 3`, url: lc(`${item}-3`), level: "Medium" },
]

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
          { id: "arr", title: "Array", problems: problems("arr") },
          { id: "hash", title: "Hashing", priority: "must", problems: problems("hash") },
          { id: "sort", title: "Sorting", priority: "important", problems: problems("sort") },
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
            priority: "must",
            requires: ["hash"],
            problems: problems("win"),
          },
          { id: "two", title: "Two Pointers", problems: problems("two") },
          {
            id: "vwin",
            title: "Window with variants",
            // Extra practice first in teaching order: still off the path
            variants: [
              { id: "extra", title: "Extra", core: false },
              { id: "fixed", title: { vi: "Cố định", en: "Fixed size" } },
            ],
            problems: [
              { title: "ve 1", url: lc("ve-1"), level: "Easy", variant: "extra" },
              { title: "vf 1", url: lc("vf-1"), level: "Easy", variant: "fixed" },
              { title: "vf 2", url: lc("vf-2"), level: "Medium", variant: "fixed" },
            ],
          },
        ],
      },
    ],
    ["java/module.json", { topic: "t_java", title: "Java" }],
    [
      "java/01-core.json",
      {
        id: "core",
        name: "Core",
        items: [
          { id: "jvm", title: "JVM" },
          { id: "gc", title: "GC" },
        ],
      },
    ],
  ])
)

const id = patternIdFor

/** A notebook holding the patterns of these data/ items, nothing done yet */
function notebookWith(...itemIds: string[]): Notebook {
  const nb = withDefaultTopics(emptyNotebook(), "vi")
  for (const itemId of itemIds) {
    const made = patternFromItem(content, itemId, "vi", EPOCH)!
    nb.phases[made.phase.id] = made.phase
    nb.patterns[made.pattern.id] = made.pattern
  }
  return nb
}

const patch = (nb: Notebook, patternId: string, change: Partial<Pattern>): Notebook => ({
  ...nb,
  patterns: { ...nb.patterns, [patternId]: { ...nb.patterns[patternId]!, ...change } },
})

/** Notes in the user's own words: the pattern is being learned */
const started = (nb: Notebook, patternId: string, at = EPOCH) =>
  patch(nb, patternId, { sections: { recognition: "mine" }, updatedAt: at })

let seq = 0
const attempt = (problemId: string, at: string, outcome: Outcome, minutes = 20): Attempt => ({
  id: `a${++seq}`,
  updatedAt: at,
  problemId,
  at,
  minutes,
  outcome,
  mistakes: [],
  note: "",
  code: "",
  lang: "",
})

/** A problem of the pattern in the notebook, with these tries */
function withProblem(
  nb: Notebook,
  slug: string,
  patternId: string,
  tries: [at: string, outcome: Outcome, minutes?: number][]
): Notebook {
  const url = lc(slug)
  const problemId = problemIdFor(url)
  const attempts = tries.map(([at, outcome, minutes]) => attempt(problemId, at, outcome, minutes))
  return {
    ...nb,
    problems: {
      ...nb.problems,
      [problemId]: {
        id: problemId,
        updatedAt: EPOCH,
        url,
        title: slug,
        level: "medium",
        patternIds: [patternId],
        notes: "",
        variants: {},
        createdAt: EPOCH,
      },
    },
    attempts: { ...nb.attempts, ...Object.fromEntries(attempts.map((a) => [a.id, a])) },
  }
}

/** Tries outside the notebook's problems: they move the learning path, not the level */
const withTries = (nb: Notebook, ...attempts: Attempt[]): Notebook => ({
  ...nb,
  attempts: { ...nb.attempts, ...Object.fromEntries(attempts.map((a) => [a.id, a])) },
})

/** Three problems solved alone yesterday: "Got it", nothing due */
const gotIt = (nb: Notebook, patternId: string) =>
  [1, 2, 3].reduce(
    (acc, n) => withProblem(acc, `${patternId}-got-${n}`, patternId, [[daysAgo(1), "alone"]]),
    nb
  )

const input = (nb: Notebook, lastTopicId: string | null = null): TodayInput => ({
  content,
  nb,
  now: NOW,
  samples: samplesFrom(content),
  lang: "vi",
  lastTopicId,
})

describe("dueReviews", () => {
  it("lists due problems and card groups, most late first", () => {
    let nb = notebookWith("arr")
    nb = withProblem(nb, "late", id("arr"), [[daysAgo(5), "solution"]]) // 4 days late
    nb = withProblem(nb, "due", id("arr"), [[daysAgo(3), "hint"]]) // due today
    nb = withProblem(nb, "fresh", id("arr"), [[daysAgo(0), "alone"]]) // not due
    nb.cards.c = {
      id: "c",
      updatedAt: daysAgo(3),
      patternId: id("arr"),
      question: "q",
      answer: "a",
      reviews: [],
      createdAt: daysAgo(3), // due 2 days ago
    }
    expect(
      dueReviews(nb, NOW, "fixed").map((t) => (t.kind === "problem" ? t.problem.title : t.kind))
    ).toEqual(["late", "cards", "due"])
  })
})

describe("learnNext", () => {
  it("continues the pattern being learned that was touched last", () => {
    let nb = notebookWith("arr", "hash", "sort")
    nb = started(started(nb, id("arr"), daysAgo(5)), id("sort"), daysAgo(10))
    const next = learnNext(input(nb))
    expect(next).toMatchObject({ reason: "continue", level: 1 })
    expect(next?.pattern.id).toBe(id("arr"))
    // Own words in Recognition: next is the Idea checkpoint, step 3 of 1 + 3 + 3 problems
    expect(next).toMatchObject({
      step: { kind: "checkpoint", key: "idea" },
      stepNumber: 3,
      stepCount: 7,
      minutes: CHECKPOINT_MINUTES,
    })

    // A try at one of its problems is a touch too, though the pattern itself is older
    nb = withProblem(nb, "sort-x", id("sort"), [[daysAgo(1), "hint"]])
    expect(learnNext(input(nb))?.pattern.id).toBe(id("sort"))
  })

  it("takes the first unfinished pattern of the topic opened last", () => {
    const nb = notebookWith("arr", "jvm", "gc")
    const next = learnNext(input(nb, "t_java"))
    expect(next?.pattern.id).toBe(id("jvm"))
    // A theory pattern has no learning path: a generic step
    expect(next).toMatchObject({
      reason: "roadmap",
      level: 0,
      step: { kind: "study", theory: true },
      stepNumber: undefined,
      minutes: STUDY_MINUTES,
    })
    // No topic opened yet: topics in order
    expect(learnNext(input(nb))?.pattern.id).toBe(id("arr"))
  })

  it("prefers a must-know pattern within the phase, never over an earlier phase", () => {
    let nb = notebookWith("arr", "hash", "sort", "win", "two")
    const pick = () => learnNext(input(nb, "t_dsa"))
    expect(pick()).toMatchObject({ pattern: { id: id("hash") }, priority: "must" })

    // "important" does not jump the queue: roadmap order again
    nb = gotIt(nb, id("hash"))
    expect(pick()?.pattern.id).toBe(id("arr"))

    // The must-know pattern of a later phase waits until this phase is done
    nb = gotIt(gotIt(nb, id("arr")), id("sort"))
    expect(pick()?.pattern.id).toBe(id("win"))
  })

  it("passes over a pattern whose prerequisite is not at Got it", () => {
    let nb = notebookWith("arr", "sort", "two")
    nb = patch(nb, id("arr"), { requires: [id("two")] })
    expect(learnNext(input(nb))?.pattern.id).toBe(id("sort"))

    // Every pattern of the phase waits: on to the next phase
    nb = patch(nb, id("sort"), { requires: [id("two")] })
    expect(learnNext(input(nb))?.pattern.id).toBe(id("two"))

    nb = gotIt(nb, id("two"))
    expect(learnNext(input(nb))?.pattern.id).toBe(id("arr"))
  })

  it("falls back to the next topic when the one opened last is done", () => {
    let nb = notebookWith("arr", "jvm", "gc")
    nb = patch(patch(nb, id("jvm"), { done: true }), id("gc"), { done: true })
    const next = learnNext(input(nb, "t_java"))
    expect(next?.pattern.id).toBe(id("arr"))
    // Nothing written yet: understand first, step 1
    expect(next).toMatchObject({
      step: { kind: "explain" },
      stepNumber: 1,
      stepCount: 7,
      minutes: EXPLAIN_MINUTES,
    })
    // A deleted topic opened last changes nothing
    nb.topics.t_java = { ...nb.topics.t_java!, deleted: true }
    expect(learnNext(input(nb, "t_java"))?.pattern.id).toBe(id("arr"))
  })

  it("times a practice step by its last try, else the default", () => {
    let nb = notebookWith("arr")
    nb = patch(nb, id("arr"), { sections: { recognition: "a", idea: "b", template: "c" } })
    expect(learnNext(input(nb))).toMatchObject({
      step: { kind: "practice", index: 0, problem: { title: "arr 1", role: "guided" } },
      stepNumber: 5,
      minutes: DEFAULT_PROBLEM_MINUTES,
    })

    // A solo problem tried with a hint: the optional example is skipped, the redo is next
    nb = withTries(nb, attempt(problemIdFor(lc("arr-2")), daysAgo(1), "hint", 35))
    expect(learnNext(input(nb))).toMatchObject({
      step: { kind: "practice", index: 1, problem: { title: "arr 2" } },
      stepNumber: 6,
      minutes: 35,
    })

    // The path done but not at Got it: solve more
    nb = withTries(
      nb,
      attempt(problemIdFor(lc("arr-2")), daysAgo(1), "alone"),
      attempt(problemIdFor(lc("arr-3")), daysAgo(1), "alone")
    )
    expect(learnNext(input(nb))).toMatchObject({
      step: { kind: "more" },
      stepNumber: undefined,
      minutes: DEFAULT_PROBLEM_MINUTES,
    })
  })
})

describe("learnNext with variants", () => {
  it("names the variant of the next problem and counts only the core ladders as steps", () => {
    let nb = notebookWith("vwin")
    nb = patch(nb, id("vwin"), { sections: { recognition: "a", idea: "b", template: "c" } })
    const next = learnNext(input(nb))
    expect(next).toMatchObject({
      step: {
        kind: "practice",
        index: 1,
        problem: { title: "vf 1", role: "guided", variant: { id: "fixed", title: "Cố định" } },
      },
      // Understand, 3 checkpoints, then the 2 problems of "fixed": "extra" is off the path
      stepNumber: 5,
      stepCount: 6,
    })
  })

  it("keeps the pattern below Got it until its core variant is covered", () => {
    let nb = notebookWith("vwin")
    nb = patch(nb, id("vwin"), { sections: { recognition: "a", idea: "b", template: "c" } })
    // Three of the user's own solved alone, under no variant: not Got it yet
    nb = gotIt(nb, id("vwin"))
    expect(learnNext(input(nb))).toMatchObject({
      level: 1,
      reason: "continue",
      step: { kind: "practice", problem: { title: "vf 1" } },
    })
    nb = withTries(nb, attempt(problemIdFor(lc("vf-2")), daysAgo(1), "alone"))
    expect(learnNext(input(nb))).toBeUndefined()
  })
})

describe("todayPlan", () => {
  it("offers new learning when the reviews leave time", () => {
    const nb = withProblem(notebookWith("arr", "hash"), "due", id("arr"), [
      [daysAgo(3), "hint", 20],
    ])
    const plan = todayPlan(input(nb), 60)
    expect(plan.reviews.map((t) => t.kind)).toEqual(["problem"])
    expect(plan.overflow).toEqual([])
    expect(plan.learn?.pattern.id).toBe(id("arr")) // tried: being learned
    expect(plan.learnWaits).toBe(false)
    expect(plan.minutes).toBe(20 + plan.learn!.minutes)
    expect(plan.budget).toBe(60)
  })

  it("holds new learning back when the reviews use up the budget", () => {
    let nb = notebookWith("arr", "hash")
    nb = withProblem(nb, "a", id("arr"), [[daysAgo(6), "solution", 25]]) // most late
    nb = withProblem(nb, "b", id("arr"), [[daysAgo(4), "solution", 25]])
    nb = withProblem(nb, "c", id("arr"), [[daysAgo(3), "solution", 25]])
    nb = withProblem(nb, "d", id("arr"), [[daysAgo(2), "solution", 2]]) // fits, but after c
    const plan = todayPlan(input(nb), 60)
    expect(plan.reviews.map((t) => t.kind === "problem" && t.problem.title)).toEqual(["a", "b"])
    // Beyond the budget: still listed, most late first, nothing jumps ahead
    expect(plan.overflow.map((t) => t.kind === "problem" && t.problem.title)).toEqual(["c", "d"])
    expect(plan).toMatchObject({ minutes: 50, overflowMinutes: 27, learn: undefined })
    expect(plan.learnWaits).toBe(true)

    // Every review fits, exactly the budget: no time left for learning either
    expect(todayPlan(input(nb), 77)).toMatchObject({
      overflow: [],
      minutes: 77,
      learn: undefined,
      learnWaits: true,
    })
  })

  it("plans the first review even when it alone is over the budget", () => {
    const nb = withProblem(notebookWith("arr"), "long", id("arr"), [[daysAgo(2), "solution", 40]])
    const plan = todayPlan(input(nb), 30)
    expect(plan.reviews).toHaveLength(1)
    expect(plan).toMatchObject({ overflow: [], minutes: 40, learn: undefined, learnWaits: true })
  })

  it("has nothing to do on an empty notebook", () => {
    expect(todayPlan(input(notebookWith()), 60)).toEqual({
      reviews: [],
      overflow: [],
      learn: undefined,
      learnWaits: false,
      minutes: 0,
      overflowMinutes: 0,
      budget: 60,
    })
  })
})
