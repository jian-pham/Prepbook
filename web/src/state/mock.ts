import { z } from "zod"
import { create } from "zustand"
import type { Content } from "@/content/load"
import type { Lang } from "@/i18n/languages"
import { KEYS, tabStorage } from "@/lib/storage"
import { problemIdFor } from "@/notebook/ids"
import {
  attemptsOf,
  getLive,
  liveValues,
  patternStatus,
  problemsOf,
  type SampleTexts,
} from "@/notebook/logic"
import type { Notebook } from "@/notebook/schema"
import { suggestedProblems } from "@/notebook/suggestions"

// A mock interview: one problem picked at random from patterns already learned, its patterns
// hidden until the end, 45 minutes on the clock. Kept in this tab (sessionStorage), so a reload
// does not lose the clock.

export const MOCK_MINUTES = 45
/** A problem tried this recently is not picked: it would be recalled, not solved */
export const MOCK_FRESH_DAYS = 7

/** What to say aloud, in the order an interview goes */
export const MOCK_CHECKS = [
  "clarify",
  "examples",
  "brute",
  "optimise",
  "complexity",
  "code",
  "test",
] as const
export type MockCheck = (typeof MOCK_CHECKS)[number]

/** The self-assessment after the clock stops, 1–4 each */
export const MOCK_RUBRIC = ["communication", "solving", "code", "testing"] as const
export type MockCriterion = (typeof MOCK_RUBRIC)[number]
export const MOCK_SCORES = [1, 2, 3, 4] as const

const MockProblemSchema = z.object({
  /** Its id in the notebook, whether or not it is there yet */
  id: z.string(),
  url: z.string(),
  title: z.string(),
  level: z.string(),
  /** The patterns it trains: hidden until the end */
  patternIds: z.array(z.string()).min(1),
})

export type MockProblem = z.infer<typeof MockProblemSchema>

const MockSchema = z.object({
  problem: MockProblemSchema,
  startedAt: z.number(),
  checks: z.array(z.enum(MOCK_CHECKS)),
  /** When the clock was stopped: the self-assessment comes next */
  stoppedAt: z.number().nullable(),
  /** The attempt logged at the end: the patterns are shown from then on */
  attemptId: z.string().nullable(),
})

export type Mock = z.infer<typeof MockSchema>

// ---------------------------------------------------------------------------------------------
// Picking the problem

export interface MockInput {
  content: Content
  nb: Notebook
  now: number
  samples: SampleTexts
  lang: Lang
}

/**
 * The problems a mock may use: those of patterns at `minLevel` or above, in the notebook or
 * suggested for them by data/, that were not tried in the last MOCK_FRESH_DAYS days.
 */
export function mockCandidates(input: MockInput, minLevel: number): MockProblem[] {
  const { content, nb, now, samples, lang } = input
  const since = now - MOCK_FRESH_DAYS * 86_400_000
  const fresh = (id: string) => !attemptsOf(nb, id).some((a) => Date.parse(a.at) > since)
  const found = new Map<string, MockProblem>()
  const add = (problem: MockProblem) => {
    const known = found.get(problem.id)
    // Suggested by two patterns: it trains both
    if (!known) found.set(problem.id, problem)
    else known.patternIds = [...new Set([...known.patternIds, ...problem.patternIds])]
  }
  for (const pattern of liveValues(nb.patterns)) {
    if (pattern.theory || !getLive(nb.topics, pattern.topicId)) continue
    if (patternStatus(nb, pattern, now, samples).level < minLevel) continue
    for (const p of problemsOf(nb, pattern.id)) {
      if (!fresh(p.id)) continue
      const patternIds = p.patternIds.filter((id) => getLive(nb.patterns, id))
      add({ id: p.id, url: p.url, title: p.title, level: p.level, patternIds })
    }
    // Problems data/ suggests for it but the user has not added: new to them, the best kind
    const item = pattern.sourceId ? content.items.get(pattern.sourceId)?.item : undefined
    for (const p of item ? suggestedProblems(item, lang) : []) {
      const id = problemIdFor(p.url)
      if (getLive(nb.problems, id) || !fresh(id)) continue
      add({ id, url: p.url, title: p.title, level: p.level, patternIds: [pattern.id] })
    }
  }
  return [...found.values()]
}

/**
 * A problem for a mock: from patterns at Got it or above; when none has a problem left, from
 * patterns being learned. undefined when there is none at all. `random` returns [0, 1).
 */
export function pickMockProblem(
  input: MockInput,
  random: () => number = Math.random
): MockProblem | undefined {
  for (const minLevel of [2, 1]) {
    const candidates = mockCandidates(input, minLevel)
    if (candidates.length) {
      const index = Math.min(candidates.length - 1, Math.floor(random() * candidates.length))
      return candidates[index]
    }
  }
  return undefined
}

// ---------------------------------------------------------------------------------------------
// The note logged with the attempt

export interface MockWords {
  title: (minutes: number, limit: number) => string
  criterion: (key: MockCriterion) => string
  check: (key: MockCheck) => string
  checksDone: (list: string) => string
  checksNone: string
}

/** Elapsed minutes, the rubric and what was said aloud, as the attempt's note */
export function mockNote(
  minutes: number,
  scores: Record<MockCriterion, number>,
  checks: readonly MockCheck[],
  words: MockWords
): string {
  const rubric = MOCK_RUBRIC.map((key) => `${words.criterion(key)}: ${scores[key]}/4`).join(" · ")
  const said = MOCK_CHECKS.filter((key) => checks.includes(key)).map(words.check)
  return [
    words.title(minutes, MOCK_MINUTES),
    rubric,
    said.length ? words.checksDone(said.join(", ")) : words.checksNone,
  ].join("\n")
}

// ---------------------------------------------------------------------------------------------
// The store, kept in this tab

function readMock(): Mock | null {
  const parsed = MockSchema.safeParse(tabStorage.get(KEYS.mock))
  return parsed.success ? parsed.data : null
}

export const useMockStore = create<{ mock: Mock | null }>()(() => ({ mock: readMock() }))

function save(mock: Mock | null) {
  tabStorage.set(KEYS.mock, mock)
  useMockStore.setState({ mock })
}

const update = (change: (m: Mock) => Mock) => {
  const { mock } = useMockStore.getState()
  if (mock) save(change(mock))
}

export const mockActions = {
  start: (problem: MockProblem, now: number) =>
    save({ problem, startedAt: now, checks: [], stoppedAt: null, attemptId: null }),
  toggleCheck: (key: MockCheck, on: boolean) =>
    update((m) => ({
      ...m,
      checks: on ? [...new Set([...m.checks, key])] : m.checks.filter((x) => x !== key),
    })),
  stop: (now: number) => update((m) => (m.stoppedAt === null ? { ...m, stoppedAt: now } : m)),
  /** Back to the clock from the self-assessment: the time stopped is not counted */
  resume: (now: number) =>
    update((m) =>
      m.stoppedAt === null
        ? m
        : { ...m, startedAt: m.startedAt + (now - m.stoppedAt), stoppedAt: null }
    ),
  logged: (attemptId: string) => update((m) => ({ ...m, attemptId })),
  /** Abandoned, or finished and closed */
  end: () => save(null),
}
