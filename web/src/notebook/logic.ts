import { Rating, createEmptyCard, fsrs, type Grade as FsrsGrade } from "ts-fsrs"
import { addDays, dayKey, daysBetween, startOfDay } from "@/lib/dates"
import { NO_VARIANTS, type VariantLookups } from "@/notebook/variants"
import type {
  Attempt,
  Card,
  Grade,
  Notebook,
  Outcome,
  Pattern,
  Phase,
  Problem,
  Resource,
  Topic,
} from "@/notebook/schema"

// Everything derived from the notebook: lists in display order, when a problem or card is due
// again, a pattern's level, what is due, the streak (today's plan is in today.ts). Nothing here
// is stored: progress is worked out from what the user did, never ticked by hand (except
// theory patterns).

/**
 * "Got it": this many problems solved on my own, and on a pattern with variants, one of them
 * in each core variant (see patternStatus)
 */
export const GOT_IT_PROBLEMS = 3
/** A redo counts as a review when it is at least this many days after the first try */
export const REVIEW_GAP_DAYS = 7
/** Overdue longer than this drops a pattern one level */
export const DROP_AFTER_DAYS = 7
/** Redo after this many days, by how the last attempt went */
export const REDO_AFTER: Record<Exclude<Outcome, "alone">, number> = { solution: 1, hint: 3 }
/** Solved alone again and again: wait longer each time */
export const GROWING_STEPS = [7, 14, 30, 60, 120]
export const CARD_AFTER: Record<Exclude<Grade, "solid">, number> = { forgot: 1, fuzzy: 3 }
/** Minutes a problem is expected to take when it has never been timed */
export const DEFAULT_PROBLEM_MINUTES = 25
export const MINUTES_PER_CARD = 2

export type Level = 0 | 1 | 2 | 3

// ---------------------------------------------------------------------------------------------
// Lists

type Live = { deleted?: boolean }
const isLive = <T extends Live>(entity: T | undefined): entity is T =>
  Boolean(entity && !entity.deleted)

export const liveValues = <T extends Live>(map: Record<string, T>): T[] =>
  Object.values(map).filter(isLive)

export const getLive = <T extends Live>(map: Record<string, T>, id: string | null | undefined) =>
  id && isLive(map[id]) ? map[id] : undefined

const byOrder = (a: { order: number; id: string }, b: { order: number; id: string }) =>
  a.order - b.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
const byCreated = (a: { createdAt: string }, b: { createdAt: string }) =>
  a.createdAt.localeCompare(b.createdAt)

export const topicsOf = (nb: Notebook): Topic[] => liveValues(nb.topics).sort(byOrder)

export const phasesOf = (nb: Notebook, topicId: string): Phase[] =>
  liveValues(nb.phases)
    .filter((p) => p.topicId === topicId)
    .sort(byOrder)

/** The phase a pattern shows under; null when it has none, or its phase was deleted or moved */
export function phaseOfPattern(nb: Notebook, pattern: Pattern): string | null {
  const phase = getLive(nb.phases, pattern.phaseId)
  return phase && phase.topicId === pattern.topicId ? phase.id : null
}

export const patternsOf = (nb: Notebook, topicId: string, phaseId: string | null): Pattern[] =>
  liveValues(nb.patterns)
    .filter((p) => p.topicId === topicId && phaseOfPattern(nb, p) === phaseId)
    .sort(byOrder)

/** A topic's patterns in roadmap order: phase by phase, then those in no phase */
export const patternsOfTopic = (nb: Notebook, topicId: string): Pattern[] => [
  ...phasesOf(nb, topicId).flatMap((phase) => patternsOf(nb, topicId, phase.id)),
  ...patternsOf(nb, topicId, null),
]

export const inboxOf = (nb: Notebook) =>
  liveValues(nb.inbox).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

export const conflictsOf = (nb: Notebook, entityId?: string) =>
  liveValues(nb.conflicts).filter((c) => !entityId || c.entityId === entityId)

// Lookups by pattern / problem, built once per version of the notebook
interface NotebookIndex {
  attempts: Map<string, Attempt[]>
  problems: Map<string, Problem[]>
  resources: Map<string, Resource[]>
  cards: Map<string, Card[]>
}

const indexCache = new WeakMap<Notebook, NotebookIndex>()

function push<T>(map: Map<string, T[]>, key: string, value: T) {
  const list = map.get(key)
  if (list) list.push(value)
  else map.set(key, [value])
}

export function indexOf(nb: Notebook): NotebookIndex {
  const cached = indexCache.get(nb)
  if (cached) return cached
  const index: NotebookIndex = {
    attempts: new Map(),
    problems: new Map(),
    resources: new Map(),
    cards: new Map(),
  }
  for (const a of liveValues(nb.attempts).sort((x, y) => x.at.localeCompare(y.at))) {
    push(index.attempts, a.problemId, a)
  }
  for (const p of liveValues(nb.problems).sort(byCreated)) {
    for (const id of new Set(p.patternIds)) push(index.problems, id, p)
  }
  for (const r of liveValues(nb.resources).sort(byCreated)) {
    for (const id of new Set(r.patternIds)) push(index.resources, id, r)
  }
  for (const c of liveValues(nb.cards).sort(byCreated)) push(index.cards, c.patternId, c)
  indexCache.set(nb, index)
  return index
}

export const attemptsOf = (nb: Notebook, problemId: string) =>
  indexOf(nb).attempts.get(problemId) ?? []
export const problemsOf = (nb: Notebook, patternId: string) =>
  indexOf(nb).problems.get(patternId) ?? []
export const resourcesOf = (nb: Notebook, patternId: string) =>
  indexOf(nb).resources.get(patternId) ?? []
export const cardsOf = (nb: Notebook, patternId: string) => indexOf(nb).cards.get(patternId) ?? []

// ---------------------------------------------------------------------------------------------
// When to redo a problem / review a card

export interface Schedule {
  /** null: nothing scheduled (never tried, or only carried over from the old roadmap) */
  dueAt: string | null
  last: Attempt | null
}

function growingStep(streak: number) {
  return GROWING_STEPS[Math.min(streak, GROWING_STEPS.length) - 1] ?? GROWING_STEPS[0]!
}

/** Attempts oldest first */
export function problemSchedule(attempts: Attempt[]): Schedule {
  const last = attempts.at(-1) ?? null
  if (!last || last.imported) return { dueAt: null, last }
  if (last.outcome !== "alone") return { dueAt: addDays(last.at, REDO_AFTER[last.outcome]), last }
  let streak = 0
  for (let i = attempts.length - 1; i >= 0 && attempts[i]?.outcome === "alone"; i--) streak++
  return { dueAt: addDays(last.at, growingStep(streak)), last }
}

/**
 * How Q&A cards are spaced, a setting of the device (Settings):
 * - "fixed" (the default): the gaps above, CARD_AFTER and then GROWING_STEPS
 * - "fsrs": the FSRS algorithm (ts-fsrs) fits the gap to how each card went; worth it once
 *   there are hundreds of cards
 * Both are worked out from the card's reviews alone; nothing else is stored, so two devices on
 * the same setting agree. Every screen reads it through `samples.cardSchedule` (levels, Today)
 * or passes it to cardDueAt / dueCards.
 */
export const CARD_SCHEDULES = ["fixed", "fsrs"] as const
export type CardSchedule = (typeof CARD_SCHEDULES)[number]

const FSRS_RATING: Record<Grade, FsrsGrade> = {
  forgot: Rating.Again,
  fuzzy: Rating.Hard,
  solid: Rating.Good,
}
// No fuzz and no same-day learning steps: the same reviews always give the same due date, a
// whole number of days after the last review
const fsrsScheduler = fsrs({ enable_fuzz: false, enable_short_term: false })
const fsrsDueCache = new WeakMap<Card, string>()

/** Replays the card's reviews, oldest first, through FSRS from an empty card made when written */
function fsrsDueAt(card: Card): string {
  const cached = fsrsDueCache.get(card)
  if (cached) return cached
  let state = createEmptyCard(card.createdAt)
  for (const review of [...card.reviews].sort((a, b) => a.at.localeCompare(b.at))) {
    state = fsrsScheduler.next(state, review.at, FSRS_RATING[review.grade]).card
  }
  const dueAt = state.due.toISOString()
  fsrsDueCache.set(card, dueAt)
  return dueAt
}

/** A new card is due the day after it was written: recall it tomorrow, not right away */
export function cardDueAt(card: Card, schedule: CardSchedule): string {
  const last = card.reviews.at(-1)
  if (!last) return addDays(card.createdAt, 1)
  if (schedule === "fsrs") return fsrsDueAt(card)
  if (last.grade !== "solid") return addDays(last.at, CARD_AFTER[last.grade])
  let streak = 0
  for (let i = card.reviews.length - 1; i >= 0 && card.reviews[i]?.grade === "solid"; i--) streak++
  return addDays(last.at, growingStep(streak))
}

export const isDue = (dueAt: string | null, now: number) =>
  dueAt !== null && daysBetween(dueAt, now) >= 0

export const overdueDays = (dueAt: string | null, now: number) =>
  dueAt === null ? 0 : Math.max(0, daysBetween(dueAt, now))

// ---------------------------------------------------------------------------------------------
// A pattern's level

/** How far a variant of the pattern is practised */
export interface VariantCoverage {
  id: string
  /** Counts towards "Got it" */
  core: boolean
  /** Its problems: data/'s and the user's put under it */
  problems: number
  /** One of its problems solved on my own */
  covered: boolean
  /** Holds "Got it" back: core, not covered, and it has a problem to cover it with */
  missing: boolean
}

export interface PatternStatus {
  level: Level
  /**
   * The pattern's variants in teaching order ([] for a pattern without any). "Got it" needs
   * every one marked `missing` covered too.
   */
  variants: VariantCoverage[]
  /** Problems solved on my own at least once */
  aloneSolved: number
  /** Problems solved on my own again, at least REVIEW_GAP_DAYS after the first try */
  reviewedAlone: number
  /** How the latest attempt at each problem went; "todo" = never tried */
  outcomes: Record<Outcome | "todo", number>
  problems: number
  /** Problems and cards due today or earlier */
  due: number
  /** Days the most overdue problem or card is late */
  overdue: number
}

/**
 * What data/ tells the level about a pattern, built from the content by `samplesFrom`
 * (suggestions.ts); NO_SAMPLES where there is no content. Named for its first job:
 * - `texts`: the sample texts a section may hold without the user having written a word
 *   (adding a suggested pattern copies them in)
 * - the variant lookups (variants.ts): which variants the pattern has and which variant data/
 *   gives each of its problems, for "Got it"
 * - `cardSchedule`: how Q&A cards are scheduled (a setting, not data/): when a card is due
 *   feeds the level. "fixed" from samplesFrom; useSamples() puts the device's setting in.
 */
export interface SampleTexts extends VariantLookups {
  texts(pattern: Pattern, key: string): readonly string[]
  cardSchedule: CardSchedule
}
export const NO_SAMPLES: SampleTexts = { texts: () => [], ...NO_VARIANTS, cardSchedule: "fixed" }

const rescheduled = new WeakMap<SampleTexts, SampleTexts>()

/** The same samples with cards scheduled by `cardSchedule`: one object per pair, for memo deps */
export function withCardSchedule(samples: SampleTexts, cardSchedule: CardSchedule): SampleTexts {
  if (samples.cardSchedule === cardSchedule) return samples
  let other = rescheduled.get(samples)
  if (!other) rescheduled.set(samples, (other = { ...samples, cardSchedule }))
  return other
}

/** What the user wrote in a section: its text without the samples copied in */
export const ownText = (pattern: Pattern, key: string, samples: SampleTexts) =>
  samples
    .texts(pattern, key)
    .filter(Boolean)
    .reduce((rest, sample) => rest.replaceAll(sample, ""), pattern.sections[key] ?? "")
    .trim()

const hasOwnNotes = (pattern: Pattern, samples: SampleTexts) =>
  Object.keys(pattern.sections).some((key) => ownText(pattern, key, samples))

// ---------------------------------------------------------------------------------------------
// Variants

/**
 * The variant a problem sits under in a pattern: the one the user chose, while the pattern
 * still has it, else the one data/ gives the same problem, else none
 */
export function problemVariant(
  nb: Notebook,
  problemId: string,
  pattern: Pattern,
  samples: SampleTexts
): string | undefined {
  const variants = samples.variants(pattern)
  if (!variants.length) return undefined
  const chosen = getLive(nb.problems, problemId)?.variants[pattern.id]
  if (chosen && variants.some((v) => v.id === chosen)) return chosen
  return samples.dataProblems(pattern).get(problemId)
}

/**
 * Variant id -> the ids of its problems, in teaching order: data/'s problems in data/'s order,
 * then the pattern's other problems in the order added. Empty for a pattern without variants.
 */
export function variantProblems(
  nb: Notebook,
  pattern: Pattern,
  samples: SampleTexts
): Map<string, string[]> {
  const variants = samples.variants(pattern)
  const out = new Map(variants.map((v) => [v.id, [] as string[]]))
  if (!variants.length) return out
  const data = samples.dataProblems(pattern)
  const own = problemsOf(nb, pattern.id)
    .map((p) => p.id)
    .filter((id) => !data.has(id))
  for (const id of [...data.keys(), ...own]) {
    const variant = problemVariant(nb, id, pattern, samples)
    if (variant) out.get(variant)?.push(id)
  }
  return out
}

/**
 * Each variant of the pattern, in teaching order: covered once one of its problems is solved
 * alone. A core variant with no problem at all cannot be covered, so it holds nothing back.
 */
export function variantCoverage(
  nb: Notebook,
  pattern: Pattern,
  samples: SampleTexts
): VariantCoverage[] {
  const byVariant = variantProblems(nb, pattern, samples)
  return samples.variants(pattern).map(({ id, core }) => {
    const ids = byVariant.get(id) ?? []
    const covered = ids.some((problemId) =>
      attemptsOf(nb, problemId).some((a) => a.outcome === "alone")
    )
    return { id, core, problems: ids.length, covered, missing: core && !covered && ids.length > 0 }
  })
}

export function patternStatus(
  nb: Notebook,
  pattern: Pattern,
  now: number,
  samples: SampleTexts
): PatternStatus {
  const problems = problemsOf(nb, pattern.id)
  const cards = cardsOf(nb, pattern.id)
  const outcomes: PatternStatus["outcomes"] = { alone: 0, hint: 0, solution: 0, todo: 0 }
  let aloneSolved = 0
  let reviewedAlone = 0
  let due = 0
  let overdue = 0

  for (const problem of problems) {
    const attempts = attemptsOf(nb, problem.id)
    const { dueAt, last } = problemSchedule(attempts)
    outcomes[last?.outcome ?? "todo"]++
    const first = attempts[0]
    if (attempts.some((a) => a.outcome === "alone")) aloneSolved++
    if (
      first &&
      attempts.some((a) => a.outcome === "alone" && daysBetween(first.at, a.at) >= REVIEW_GAP_DAYS)
    ) {
      reviewedAlone++
    }
    if (isDue(dueAt, now)) due++
    overdue = Math.max(overdue, overdueDays(dueAt, now))
  }
  for (const card of cards) {
    const dueAt = cardDueAt(card, samples.cardSchedule)
    if (isDue(dueAt, now)) due++
    overdue = Math.max(overdue, overdueDays(dueAt, now))
  }

  // Started by something the user did: suggestions come in with the pattern, so problems
  // and links being there, or sample theory, say nothing
  const started =
    hasOwnNotes(pattern, samples) ||
    outcomes.todo < problems.length ||
    cards.length > 0 ||
    resourcesOf(nb, pattern.id).some((r) => r.takeaway.trim()) ||
    Boolean(pattern.done)

  // Every core variant needs a problem solved alone; one with no problem at all cannot be
  // covered, so it does not hold the pattern back
  const variants = variantCoverage(nb, pattern, samples)

  let level: Level
  if (pattern.theory) {
    const allSolid =
      cards.length > 0 && cards.every((c) => c.reviews.some((r) => r.grade === "solid"))
    level = pattern.done ? (allSolid ? 3 : 2) : started ? 1 : 0
  } else {
    const gotIt = aloneSolved >= GOT_IT_PROBLEMS && !variants.some((v) => v.missing)
    level = gotIt ? (reviewedAlone >= GOT_IT_PROBLEMS ? 3 : 2) : started ? 1 : 0
  }
  // Mastered means nothing is late; late for long drops a level
  if (overdue > DROP_AFTER_DAYS && level >= 2) level = (level - 1) as Level
  else if (overdue > 0 && level === 3) level = 2

  return {
    level,
    variants,
    aloneSolved,
    reviewedAlone,
    outcomes,
    problems: problems.length,
    due,
    overdue,
  }
}

export interface LevelCounts {
  total: number
  byLevel: [number, number, number, number]
  /** Share of patterns at "got it" or better, 0..100 */
  pct: number
}

export function levelCounts(statuses: PatternStatus[]): LevelCounts {
  const byLevel: LevelCounts["byLevel"] = [0, 0, 0, 0]
  for (const s of statuses) byLevel[s.level]++
  const total = statuses.length
  const pct = total ? Math.round(((byLevel[2] + byLevel[3]) / total) * 100) : 0
  return { total, byLevel, pct }
}

/** A topic's progress; `include` keeps some patterns only (the fast track, plan.ts) */
export function topicStatus(
  nb: Notebook,
  topicId: string,
  now: number,
  samples: SampleTexts,
  include: (pattern: Pattern) => boolean = () => true
) {
  const patterns = patternsOfTopic(nb, topicId).filter(include)
  const statuses = patterns.map((p) => patternStatus(nb, p, now, samples))
  const counts = levelCounts(statuses)
  const next = patterns.find((_, i) => statuses[i]!.level < 2)
  const problemIds = new Set(patterns.flatMap((p) => problemsOf(nb, p.id).map((x) => x.id)))
  const solvedAlone = [...problemIds].filter((id) =>
    attemptsOf(nb, id).some((a) => a.outcome === "alone")
  ).length
  return { ...counts, next, problems: problemIds.size, solvedAlone }
}

// ---------------------------------------------------------------------------------------------
// Due

// What is due; today.ts plans the day from it

export interface DueCard {
  card: Card
  dueAt: string
  overdue: number
}

export function dueProblems(nb: Notebook, now: number) {
  return liveValues(nb.problems)
    .map((problem) => {
      const attempts = attemptsOf(nb, problem.id)
      const { dueAt, last } = problemSchedule(attempts)
      return { problem, dueAt, last }
    })
    .filter((x): x is typeof x & { dueAt: string } => isDue(x.dueAt, now))
    .map((x) => ({ ...x, overdue: overdueDays(x.dueAt, now) }))
    .sort((a, b) => b.overdue - a.overdue || a.dueAt.localeCompare(b.dueAt))
}

export function dueCards(nb: Notebook, now: number, schedule: CardSchedule): DueCard[] {
  return liveValues(nb.cards)
    .filter((card) => getLive(nb.patterns, card.patternId))
    .map((card) => {
      const dueAt = cardDueAt(card, schedule)
      return { card, dueAt, overdue: overdueDays(dueAt, now) }
    })
    .filter((x) => isDue(x.dueAt, now))
    .sort((a, b) => b.overdue - a.overdue || a.dueAt.localeCompare(b.dueAt))
}

// ---------------------------------------------------------------------------------------------
// Activity

/** Day (YYYY-MM-DD) -> problems tried and cards reviewed that day */
export function activityByDay(nb: Notebook): Map<string, number> {
  const days = new Map<string, number>()
  const add = (iso: string) => {
    const key = dayKey(iso)
    days.set(key, (days.get(key) ?? 0) + 1)
  }
  for (const a of liveValues(nb.attempts)) if (!a.imported) add(a.at)
  for (const c of liveValues(nb.cards)) for (const r of c.reviews) add(r.at)
  return days
}

/** Days in a row with some activity, up to today (or yesterday, before today's first) */
export function streakDays(activity: Map<string, number>, now: number): number {
  let day = startOfDay(now)
  if (!activity.has(dayKey(day))) day -= 24 * 60 * 60 * 1000
  let streak = 0
  // Step by calendar day: a DST change makes some days 23 or 25 hours long
  for (;;) {
    if (!activity.has(dayKey(day))) return streak
    streak++
    const d = new Date(day)
    d.setDate(d.getDate() - 1)
    day = d.getTime()
  }
}

/** Activity over the last 7 days, today included */
export function weekActivity(activity: Map<string, number>, now: number): number {
  let total = 0
  const d = new Date(startOfDay(now))
  for (let i = 0; i < 7; i++) {
    total += activity.get(dayKey(d.getTime())) ?? 0
    d.setDate(d.getDate() - 1)
  }
  return total
}

// ---------------------------------------------------------------------------------------------
// Search

/** Lower case without Vietnamese accents: "nhan dien" finds "Nhận diện" */
export const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()

export type SearchHit =
  | { kind: "topic"; id: string; title: string }
  | { kind: "pattern"; id: string; title: string; topicId: string }
  | { kind: "problem"; id: string; title: string; url: string }
  | { kind: "resource"; id: string; title: string; url: string; patternId?: string }

export function search(nb: Notebook, query: string, limit = 30): SearchHit[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const matches = (...texts: string[]) => {
    const haystack = fold(texts.join(" \n "))
    return words.every((w) => haystack.includes(w))
  }
  const hits: SearchHit[] = []
  for (const t of topicsOf(nb))
    if (matches(t.name)) hits.push({ kind: "topic", id: t.id, title: t.name })
  for (const p of liveValues(nb.patterns)) {
    if (matches(p.name, ...Object.values(p.sections))) {
      hits.push({ kind: "pattern", id: p.id, title: p.name, topicId: p.topicId })
    }
  }
  for (const p of liveValues(nb.problems)) {
    const attemptText = attemptsOf(nb, p.id).map((a) => `${a.note}\n${a.code}`)
    if (matches(p.title, p.url, p.notes, ...attemptText)) {
      hits.push({ kind: "problem", id: p.id, title: p.title, url: p.url })
    }
  }
  for (const r of liveValues(nb.resources)) {
    if (matches(r.title, r.url, r.takeaway)) {
      hits.push({
        kind: "resource",
        id: r.id,
        title: r.title,
        url: r.url,
        patternId: r.patternIds[0],
      })
    }
  }
  return hits.slice(0, limit)
}
