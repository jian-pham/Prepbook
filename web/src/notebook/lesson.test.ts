import { describe, expect, it } from "vitest"
import { buildContent } from "@/content/load"
import { problemIdFor } from "@/notebook/ids"
import { nextLessonStep, patternLesson } from "@/notebook/lesson"
import { EPOCH, patternFromItem, withDefaultTopics } from "@/notebook/migrate"
import {
  emptyNotebook,
  type Attempt,
  type Notebook,
  type Outcome,
  type Problem,
} from "@/notebook/schema"
import { withNote } from "@/notebook/suggestions"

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
            notes: {
              recognition: { vi: ["- liên tiếp"], en: ["- contiguous"] },
              idea: ["Grow right, shrink left"],
              pitfalls: ["- if instead of while"],
            },
            // Not in level order: the lesson picks the easiest, keeping this order within a level
            problems: [
              { title: "Hard one", url: lc("hard-one"), level: "Hard" },
              { title: "Medium A", url: lc("medium-a"), level: "Medium" },
              { title: "Easy one", url: lc("easy-one"), level: "Easy" },
              { title: "Medium B", url: lc("medium-b"), level: "Medium" },
            ],
          },
          { id: "few", title: "Few", problems: [{ title: "Only", url: lc("only") }] },
          {
            id: "vwin",
            title: "Window with variants",
            variants: [
              {
                id: "fixed",
                title: { vi: "Cửa sổ cố định", en: "Fixed size" },
                signal: "k phần tử liên tiếp",
                twist: "Thêm một, bỏ một",
              },
              { id: "longest", title: "Longest" },
              // No problem anywhere: an empty ladder
              { id: "shortest", title: "Shortest" },
              // Extra practice, taught in depth by "win"
              { id: "count", title: "Count", core: false, see: "win" },
            ],
            problems: [
              {
                title: "F hard",
                url: lc("f-hard"),
                level: "Hard",
                variant: "fixed",
                role: "challenge",
              },
              { title: "F med", url: lc("f-med"), level: "Medium", variant: "fixed" },
              { title: "F easy", url: lc("f-easy"), level: "Easy", variant: "fixed" },
              { title: "F easy 2", url: lc("f-easy-2"), level: "Easy", variant: "fixed" },
              {
                title: "L solo",
                url: lc("l-solo"),
                level: "Easy",
                variant: "longest",
                role: "solo",
              },
              {
                title: "L ex",
                url: lc("l-ex"),
                level: "Medium",
                variant: "longest",
                role: "example",
              },
              { title: "C one", url: lc("c-one"), level: "Easy", variant: "count" },
              { title: "Loose", url: lc("loose"), level: "Easy" },
            ],
          },
        ],
      },
    ],
    // Lessons are Markdown files beside the JSON
    ["dsa/lessons/win.vi.md", "## Cửa sổ trượt là gì?\nHai đầu cùng đi sang phải.\n"],
  ])
)

function notebookFor(itemId: string, sections: Record<string, string> = {}): Notebook {
  const nb = withDefaultTopics(emptyNotebook(), "vi")
  const made = patternFromItem(content, itemId, "vi", EPOCH)!
  const pattern = { ...made.pattern, sections }
  return { ...nb, phases: { [made.phase.id]: made.phase }, patterns: { [pattern.id]: pattern } }
}

let seq = 0
function tried(nb: Notebook, url: string, outcome: Outcome): Notebook {
  const problemId = problemIdFor(url)
  const id = `a${++seq}`
  const attempt: Attempt = {
    id,
    updatedAt: EPOCH,
    problemId,
    // An hour apart, in the order made
    at: new Date(Date.UTC(2026, 9, 1) + seq * 3_600_000).toISOString(),
    minutes: 20,
    outcome,
    mistakes: [],
    note: "",
    code: "",
    lang: "",
  }
  return { ...nb, attempts: { ...nb.attempts, [id]: attempt } }
}

/** A problem of the user's in the notebook's pattern, maybe put under a variant */
function withOwn(
  nb: Notebook,
  slug: string,
  { variant, createdAt = EPOCH }: { variant?: string; createdAt?: string } = {}
): Notebook {
  const patternId = Object.keys(nb.patterns)[0]!
  const id = problemIdFor(lc(slug))
  const problem: Problem = {
    id,
    updatedAt: EPOCH,
    url: lc(slug),
    title: slug,
    level: "easy",
    patternIds: [patternId],
    notes: "",
    variants: variant ? { [patternId]: variant } : {},
    createdAt,
  }
  return { ...nb, problems: { ...nb.problems, [id]: problem } }
}

/** The user moves a problem (theirs or data/'s) under a variant */
function moved(nb: Notebook, slug: string, variant: string): Notebook {
  const id = problemIdFor(lc(slug))
  const existing = nb.problems[id]
  const base = existing ?? withOwn(nb, slug).problems[id]!
  const patternId = Object.keys(nb.patterns)[0]!
  return {
    ...nb,
    problems: { ...nb.problems, [id]: { ...base, variants: { [patternId]: variant } } },
  }
}

const lessonOf = (nb: Notebook) => patternLesson(content, nb, Object.values(nb.patterns)[0]!, "vi")

/** Each ladder as "variant: role title, ..." */
const laddersOf = (nb: Notebook) =>
  lessonOf(nb).ladders.map(
    (l) => `${l.id}: ${l.problems.map((p) => `${p.role} ${p.title}`).join(", ")}`
  )

const ALL_THEORY = { recognition: "a", idea: "b", template: "c" }

describe("patternLesson checkpoints", () => {
  it("counts a section only once it holds words of the user's own", () => {
    const nb = notebookFor("win", {
      recognition: "- contiguous", // the English sample, copied while in English
      idea: withNote("Grow right, shrink left", "Mine: the window only moves forward"),
      template: "   ",
    })
    const [recognition, idea, template] = lessonOf(nb).checkpoints
    expect(recognition).toMatchObject({ done: false })
    expect(idea).toMatchObject({ done: true })
    expect(template).toMatchObject({ done: false, note: undefined })
    expect(lessonOf(nb).pitfalls?.text).toBe("- if instead of while")
  })
})

describe("patternLesson practice", () => {
  it("takes the three easiest suggested problems: an example, then two to solve alone", () => {
    const { practice } = lessonOf(notebookFor("win"))
    expect(practice.map((p) => [p.role, p.title])).toEqual([
      ["guided", "Easy one"],
      ["solo", "Medium A"],
      ["solo", "Medium B"],
    ])
    expect(practice.every((p) => !p.linked && !p.done)).toBe(true)
  })

  it("fills in from the pattern's own problems only when data/ has too few", () => {
    const nb = withOwn(notebookFor("few"), "mine")
    const { practice } = lessonOf(nb)
    expect(practice.map((p) => [p.title, p.linked])).toEqual([
      ["Only", false],
      ["mine", true],
    ])
  })

  it("ticks the example once tried, a solo problem once solved alone", () => {
    let nb = notebookFor("win", { recognition: "a", idea: "b", template: "c" })
    expect(nextLessonStep(lessonOf(nb))).toBe(0)

    nb = tried(nb, lc("medium-a"), "hint")
    let lesson = lessonOf(nb)
    expect(lesson.practice[1]).toMatchObject({ last: "hint", done: false })
    // The example is optional: once solving began, the next step skips it
    expect(nextLessonStep(lesson)).toBe(1)

    nb = tried(tried(nb, lc("easy-one"), "solution"), lc("medium-a"), "alone")
    lesson = lessonOf(nb)
    expect(lesson.practice.map((p) => p.done)).toEqual([true, true, false])
    expect(nextLessonStep(lesson)).toBe(2)
  })

  it("starts with understanding, until a checkpoint holds the user's own words", () => {
    const fresh = lessonOf(notebookFor("win"))
    expect(fresh.explain).toBe("## Cửa sổ trượt là gì?\nHai đầu cùng đi sang phải.")
    expect(nextLessonStep(fresh)).toBe("explain")
    // The sample theory copied in is not the user's words: still understanding first
    expect(nextLessonStep(lessonOf(notebookFor("win", { idea: "Grow right, shrink left" })))).toBe(
      "explain"
    )
    expect(lessonOf(notebookFor("few")).explain).toBeUndefined()
  })

  it("starts with the first checkpoint not held yet", () => {
    expect(nextLessonStep(lessonOf(notebookFor("win", { recognition: "mine" })))).toBe("idea")
  })
})

describe("patternLesson ladders", () => {
  it("gives each variant a ladder in data/'s order: data/'s roles first, then by level", () => {
    const lesson = lessonOf(notebookFor("vwin"))
    expect(laddersOf(notebookFor("vwin"))).toEqual([
      // No role but the challenge: the easiest two make the example and the one to solve alone
      "fixed: guided F easy, solo F easy 2, challenge F hard",
      "longest: guided L ex, solo L solo",
      "shortest: ",
      "count: guided C one",
    ])
    const [fixed, longest, shortest, count] = lesson.ladders
    expect(fixed).toMatchObject({
      title: "Cửa sổ cố định",
      signal: "k phần tử liên tiếp",
      twist: "Thêm một, bỏ một",
      core: true,
      see: undefined,
      start: 0,
      covered: false,
    })
    expect(longest).toMatchObject({ start: 3 })
    expect(shortest).toMatchObject({ start: 5, problems: [] })
    expect(count).toMatchObject({
      core: false,
      see: { itemId: "win", patternId: "pt_win", title: "Window" },
      start: 5,
    })
    // One flat list for the whole path; a problem in no variant ("Loose") is on no ladder
    expect(lesson.practice.map((p) => [p.title, p.variant?.id, p.core])).toEqual([
      ["F easy", "fixed", true],
      ["F easy 2", "fixed", true],
      ["F hard", "fixed", true],
      ["L ex", "longest", true],
      ["L solo", "longest", true],
      ["C one", "count", false],
    ])
    expect(lesson.practice[0]?.variant).toEqual({ id: "fixed", title: "Cửa sổ cố định" })
  })

  it("adds the user's problems put under a variant to fill its ladder, never swapping picks", () => {
    let nb = withOwn(notebookFor("vwin"), "mine-1", { variant: "longest" })
    expect(laddersOf(nb)[1]).toBe("longest: guided L ex, solo L solo, challenge mine-1")
    // An easier one added later: the ladder stays as it is
    nb = withOwn(nb, "mine-2", { variant: "longest", createdAt: "2026-10-02T00:00:00.000Z" })
    expect(laddersOf(nb)[1]).toBe("longest: guided L ex, solo L solo, challenge mine-1")
    // A problem of the user's in no variant goes on no ladder
    expect(laddersOf(withOwn(notebookFor("vwin"), "loose-mine"))).toEqual(
      laddersOf(notebookFor("vwin"))
    )
  })

  it("moves a problem the user put under another variant, without data/'s role", () => {
    const nb = moved(moved(notebookFor("vwin"), "f-hard", "longest"), "f-easy", "shortest")
    expect(laddersOf(nb)).toEqual([
      "fixed: guided F easy 2, solo F med",
      // "F hard" was the challenge of "fixed": here it is just the next one left
      "longest: guided L ex, solo L solo, challenge F hard",
      "shortest: guided F easy",
      "count: guided C one",
    ])
  })

  it("covers a variant once one of its problems is solved alone, on the ladder or not", () => {
    let nb = notebookFor("vwin", ALL_THEORY)
    nb = tried(nb, lc("f-med"), "alone") // "fixed", but beyond its ladder
    const [fixed, longest] = lessonOf(nb).ladders
    expect(fixed?.covered).toBe(true)
    expect(longest?.covered).toBe(false)
  })

  it("leads to the first core variant not covered, then to what is left on the others", () => {
    let nb = notebookFor("vwin", ALL_THEORY)
    // Fixed first, starting with its example
    expect(nextLessonStep(lessonOf(nb))).toBe(0)

    // Solving began: the optional example is skipped
    nb = tried(nb, lc("f-easy-2"), "hint")
    expect(nextLessonStep(lessonOf(nb))).toBe(1)

    // Fixed covered: on to Longest's example
    nb = tried(nb, lc("f-easy-2"), "alone")
    expect(nextLessonStep(lessonOf(nb))).toBe(3)

    // Longest covered too (Shortest has no problem): back to what is left on Fixed, its
    // challenge; the extra variant ("count") is never Next
    nb = tried(nb, lc("l-solo"), "alone")
    expect(nextLessonStep(lessonOf(nb))).toBe(2)

    nb = tried(nb, lc("f-hard"), "alone")
    expect(nextLessonStep(lessonOf(nb))).toBeUndefined()
  })

  it("passes over a variant whose ladder is done but not covered yet", () => {
    // Only an example on the ladder, tried with the solution: done, but not solved alone
    let nb = moved(notebookFor("vwin", ALL_THEORY), "l-ex", "shortest")
    nb = tried(nb, lc("l-ex"), "solution")
    nb = tried(nb, lc("f-easy-2"), "alone")
    nb = tried(nb, lc("l-solo"), "alone")
    const lesson = lessonOf(nb)
    expect(laddersOf(nb)[2]).toBe("shortest: guided L ex")
    expect(lesson.ladders.map((l) => l.covered)).toEqual([true, true, false, false])
    // Shortest is not covered, but its ladder has nothing left to do: on to Fixed's challenge
    expect(nextLessonStep(lesson)).toBe(2)
  })
})
