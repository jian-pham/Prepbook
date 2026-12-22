import { describe, expect, it } from "vitest"
import { buildContent } from "@/content/load"
import { problemIdFor } from "@/notebook/ids"
import { EPOCH, patternFromItem, withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook, type Attempt, type Notebook, type Outcome } from "@/notebook/schema"
import { patternIdFor, samplesFrom } from "@/notebook/suggestions"
import {
  MOCK_RUBRIC,
  mockCandidates,
  mockNote,
  pickMockProblem,
  type MockInput,
} from "@/state/mock"

const NOW = Date.parse("2026-11-17T12:00:00Z")
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString()
const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`
const problems = (item: string, count: number) =>
  Array.from({ length: count }, (_, i) => ({
    title: `${item} ${i + 1}`,
    url: lc(`${item}-${i + 1}`),
    level: "Easy",
  }))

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
          { id: "arr", title: "Array", problems: problems("arr", 4) },
          { id: "hash", title: "Hashing", problems: problems("hash", 3) },
        ],
      },
    ],
  ])
)

const ARR = patternIdFor("arr")
const HASH = patternIdFor("hash")

function notebookWith(...itemIds: string[]): Notebook {
  const nb = withDefaultTopics(emptyNotebook(), "vi")
  for (const itemId of itemIds) {
    const made = patternFromItem(content, itemId, "vi", EPOCH)!
    nb.phases[made.phase.id] = made.phase
    nb.patterns[made.pattern.id] = made.pattern
  }
  return nb
}

let seq = 0
/** A problem of data/ added to the pattern, with these tries */
function withProblem(
  nb: Notebook,
  slug: string,
  patternId: string,
  tries: [at: string, outcome: Outcome][]
): Notebook {
  const url = lc(slug)
  const id = problemIdFor(url)
  const attempts = tries.map(([at, outcome]): [string, Attempt] => {
    const attemptId = `a${++seq}`
    return [
      attemptId,
      {
        id: attemptId,
        updatedAt: at,
        problemId: id,
        at,
        minutes: 20,
        outcome,
        mistakes: [],
        note: "",
        code: "",
        lang: "",
      },
    ]
  })
  return {
    ...nb,
    problems: {
      ...nb.problems,
      [id]: {
        id,
        updatedAt: EPOCH,
        url,
        title: slug,
        level: "easy",
        patternIds: [patternId],
        notes: "",
        variants: {},
        createdAt: EPOCH,
      },
    },
    attempts: { ...nb.attempts, ...Object.fromEntries(attempts) },
  }
}

const input = (nb: Notebook): MockInput => ({
  content,
  nb,
  now: NOW,
  samples: samplesFrom(content),
  lang: "vi",
})

/** Array at Got it (three solved alone 10 days ago, arr-3 again 2 days ago); Hashing being learned */
function learned(): Notebook {
  let nb = notebookWith("arr", "hash")
  nb = withProblem(nb, "arr-1", ARR, [[daysAgo(10), "alone"]])
  nb = withProblem(nb, "arr-2", ARR, [[daysAgo(10), "alone"]])
  nb = withProblem(nb, "arr-3", ARR, [
    [daysAgo(10), "alone"],
    [daysAgo(2), "alone"],
  ])
  nb = withProblem(nb, "hash-1", HASH, [[daysAgo(3), "hint"]])
  return nb
}

const slugs = (list: { url: string }[]) =>
  list.map((p) => p.url.replace(/^.*problems\/|\/$/g, "")).sort()

describe("mock problem selection", () => {
  it("takes the problems of Got-it patterns not tried in the last 7 days, data/'s too", () => {
    const got = mockCandidates(input(learned()), 2)
    // arr-3 was tried 2 days ago; arr-4 is only suggested by data/; Hashing is below Got it
    expect(slugs(got)).toEqual(["arr-1", "arr-2", "arr-4"])
    expect(got.every((p) => p.patternIds.join() === ARR)).toBe(true)
    const fromData = got.find((p) => p.url === lc("arr-4"))!
    expect(fromData).toMatchObject({ id: problemIdFor(lc("arr-4")), title: "arr 4" })
  })

  it("picks at random among them", () => {
    const nb = learned()
    const all = slugs(mockCandidates(input(nb), 2))
    const first = pickMockProblem(input(nb), () => 0)!
    const last = pickMockProblem(input(nb), () => 0.999)!
    expect(all).toContain(slugs([first])[0])
    expect(all).toContain(slugs([last])[0])
    expect(first.id).not.toBe(last.id)
  })

  it("falls back to patterns being learned when none is at Got it", () => {
    let nb = notebookWith("arr", "hash")
    nb = withProblem(nb, "hash-1", HASH, [[daysAgo(9), "hint"]])
    expect(mockCandidates(input(nb), 2)).toEqual([])
    const picked = pickMockProblem(input(nb), () => 0)!
    expect(picked.patternIds).toEqual([HASH])
    // hash-1 tried 9 days ago is fresh again; hash-2 and hash-3 come from data/
    expect(slugs(mockCandidates(input(nb), 1))).toEqual(["hash-1", "hash-2", "hash-3"])
  })

  it("has nothing to offer before any pattern is started", () => {
    expect(pickMockProblem(input(notebookWith("arr", "hash")))).toBeUndefined()
  })
})

describe("mockNote", () => {
  it("holds the minutes, the rubric and the steps said aloud", () => {
    const scores = { communication: 3, solving: 2, code: 4, testing: 1 }
    const note = mockNote(38, scores, ["test", "clarify"], {
      title: (m, limit) => `Mock ${m}/${limit}`,
      criterion: (key) => key,
      check: (key) => key,
      checksDone: (list) => `Said: ${list}`,
      checksNone: "none",
    })
    expect(note).toBe(
      [
        "Mock 38/45",
        "communication: 3/4 · solving: 2/4 · code: 4/4 · testing: 1/4",
        "Said: clarify, test",
      ].join("\n")
    )
    expect(MOCK_RUBRIC).toHaveLength(4)
  })
})
