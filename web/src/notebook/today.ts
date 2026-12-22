import type { Content } from "@/content/load"
import type { Priority } from "@/content/schema"
import type { Lang } from "@/i18n/languages"
import { drillToday, type DrillTask } from "@/notebook/drill"
import {
  CHECKPOINTS,
  nextLessonStep,
  patternLesson,
  type Checkpoint,
  type PracticeProblem,
} from "@/notebook/lesson"
import {
  DEFAULT_PROBLEM_MINUTES,
  MINUTES_PER_CARD,
  attemptsOf,
  cardsOf,
  dueCards,
  dueProblems,
  getLive,
  liveValues,
  patternStatus,
  patternsOf,
  phasesOf,
  problemsOf,
  topicsOf,
  type CardSchedule,
  type DueCard,
  type Level,
  type SampleTexts,
} from "@/notebook/logic"
import { trackFilter, type Track } from "@/notebook/plan"
import { patternPriority, prerequisitesMet } from "@/notebook/roadmap"
import type { Card, Notebook, Pattern, Problem, Topic } from "@/notebook/schema"

// Today's plan within the daily budget the user sets: the due reviews first, then one step
// of new learning while the reviews leave time. Worked out from the notebook, never stored.

/** Minutes a step of the learning path is expected to take */
export const EXPLAIN_MINUTES = 20
export const CHECKPOINT_MINUTES = 10
/** A pattern with no learning path (theory, or a topic that is not DSA): study and write notes */
export const STUDY_MINUTES = 30

export type ReviewTask =
  | { kind: "problem"; problem: Problem; dueAt: string; overdue: number; minutes: number }
  | { kind: "cards"; pattern: Pattern; cards: Card[]; overdue: number; minutes: number }

export type LearnStep =
  /** Read the beginner's lesson */
  | { kind: "explain" }
  /** Write a note section in your own words */
  | { kind: "checkpoint"; key: Checkpoint }
  /**
   * Solve a problem of the path; `practice` is the whole list, for its label. On a pattern
   * with variants the problem names its variant, and the label says it ("Fixed size · Solve
   * alone"): the ladder of the first core variant not covered yet comes first.
   */
  | { kind: "practice"; index: number; problem: PracticeProblem; practice: PracticeProblem[] }
  /** The path is done but the pattern is not at Got it yet: solve more problems */
  | { kind: "more" }
  /** No learning path (a theory pattern, or a topic that is not DSA): study and write notes */
  | { kind: "study"; theory: boolean }

export interface LearnTask {
  pattern: Pattern
  topic: Topic
  level: Level
  priority: Priority | undefined
  step: LearnStep
  /** Position of the step on the pattern's learning path (1-based), when it has one */
  stepNumber: number | undefined
  /** Steps on the pattern's learning path, when it has one */
  stepCount: number | undefined
  minutes: number
  /** "continue": the pattern being learned; "roadmap": the next one on a roadmap */
  reason: "continue" | "roadmap"
}

export interface TodayInput {
  content: Content
  nb: Notebook
  now: number
  samples: SampleTexts
  lang: Lang
  /** The topic opened last: its roadmap is walked first */
  lastTopicId: string | null
  /** The track chosen per topic (ui.ts); a topic not listed is on the full track */
  tracks?: Readonly<Record<string, Track>>
}

export interface TodayPlan {
  /** Due reviews within the budget, most overdue first */
  reviews: ReviewTask[]
  /** Due reviews beyond the budget: still due, listed apart */
  overflow: ReviewTask[]
  /** "Guess the pattern" (drill.ts), after the reviews, counted against the budget like one */
  drill: DrillTask | undefined
  /** The next step of new learning, offered only while the reviews leave time */
  learn: LearnTask | undefined
  /** There is something new to learn, but the reviews use up the budget */
  learnWaits: boolean
  /** Minutes of today's plan: the reviews within the budget plus the learning */
  minutes: number
  /** Minutes of the reviews beyond the budget */
  overflowMinutes: number
  budget: number
}

/** Tasks in today's plan, as Today's heading and the reminder count them */
export const planTaskCount = (plan: TodayPlan) =>
  plan.reviews.length + (plan.learn ? 1 : 0) + (plan.drill ? 1 : 0)

// ---------------------------------------------------------------------------------------------
// Reviews

/** Due problems and due cards (grouped by pattern), most overdue first */
export function dueReviews(nb: Notebook, now: number, schedule: CardSchedule): ReviewTask[] {
  const problems: ReviewTask[] = dueProblems(nb, now).map(({ problem, dueAt, last, overdue }) => ({
    kind: "problem",
    problem,
    dueAt,
    overdue,
    minutes: last?.minutes ?? DEFAULT_PROBLEM_MINUTES,
  }))

  const byPattern = new Map<string, DueCard[]>()
  for (const due of dueCards(nb, now, schedule)) {
    byPattern.set(due.card.patternId, [...(byPattern.get(due.card.patternId) ?? []), due])
  }
  const cards = [...byPattern].flatMap(([patternId, list]): ReviewTask[] => {
    const pattern = getLive(nb.patterns, patternId)
    if (!pattern) return []
    return [
      {
        kind: "cards",
        pattern,
        cards: list.map((d) => d.card),
        overdue: Math.max(...list.map((d) => d.overdue)),
        minutes: list.length * MINUTES_PER_CARD,
      },
    ]
  })

  // Stable: on the same lateness, problems keep coming before cards
  return [...problems, ...cards].sort((a, b) => b.overdue - a.overdue)
}

// ---------------------------------------------------------------------------------------------
// What to learn next

/** The latest thing the user did on a pattern: an edit, a try at one of its problems, a card */
function lastTouched(nb: Notebook, pattern: Pattern): string {
  let latest = pattern.updatedAt
  for (const problem of problemsOf(nb, pattern.id)) {
    for (const a of attemptsOf(nb, problem.id)) if (!a.imported && a.at > latest) latest = a.at
  }
  for (const card of cardsOf(nb, pattern.id)) {
    if (card.createdAt > latest) latest = card.createdAt
    for (const r of card.reviews) if (r.at > latest) latest = r.at
  }
  return latest
}

/** The step to do next on a pattern and how long it should take */
function learnStep(
  input: TodayInput,
  pattern: Pattern,
  topic: Topic
): Pick<LearnTask, "step" | "stepNumber" | "stepCount" | "minutes"> {
  if (topic.kind !== "dsa" || pattern.theory) {
    return {
      step: { kind: "study", theory: pattern.theory },
      stepNumber: undefined,
      stepCount: undefined,
      minutes: STUDY_MINUTES,
    }
  }
  const lesson = patternLesson(input.content, input.nb, pattern, input.lang)
  const next = nextLessonStep(lesson)
  // Understand first, then the checkpoints, then the problems; the ladders of variants that
  // are not core are extra practice, off the path
  const path = lesson.practice.filter((p) => p.core)
  const stepCount = 1 + CHECKPOINTS.length + path.length
  if (next === "explain") {
    return { step: { kind: "explain" }, stepNumber: 1, stepCount, minutes: EXPLAIN_MINUTES }
  }
  if (typeof next === "string") {
    return {
      step: { kind: "checkpoint", key: next },
      stepNumber: 2 + CHECKPOINTS.indexOf(next),
      stepCount,
      minutes: CHECKPOINT_MINUTES,
    }
  }
  const problem = next === undefined ? undefined : lesson.practice[next]
  if (next === undefined || !problem) {
    return {
      step: { kind: "more" },
      stepNumber: undefined,
      stepCount,
      minutes: DEFAULT_PROBLEM_MINUTES,
    }
  }
  return {
    step: { kind: "practice", index: next, problem, practice: lesson.practice },
    stepNumber: 2 + CHECKPOINTS.length + path.indexOf(problem),
    stepCount,
    minutes: attemptsOf(input.nb, problem.id).at(-1)?.minutes ?? DEFAULT_PROBLEM_MINUTES,
  }
}

/**
 * The pattern to learn next and its next step:
 * 1. the pattern being learned (level 1) touched most recently;
 * 2. otherwise the roadmap of the topic opened last, then the other topics in order: the first
 *    phase holding a pattern below Got it whose prerequisites are at Got it, a "must" pattern
 *    first, else the first in roadmap order. A phase where none qualifies is passed over.
 * Only patterns on their topic's track count (plan.ts), as prerequisites too. With `topicId`,
 * the same rule within that topic: the topic page and sidebar mark this pattern as Next.
 */
export function learnNext(input: TodayInput, topicId?: string): LearnTask | undefined {
  const { content, nb, now, samples } = input
  // A topic on the fast track offers only what the track keeps; `topicId` keeps to one topic
  const tracked = trackFilter(content, nb, input.tracks)
  const inScope = (p: Pattern) => (!topicId || p.topicId === topicId) && tracked(p)
  const levels = new Map<string, Level>()
  const levelOf = (pattern: Pattern) => {
    let level = levels.get(pattern.id)
    if (level === undefined) {
      level = patternStatus(nb, pattern, now, samples).level
      levels.set(pattern.id, level)
    }
    return level
  }
  const task = (pattern: Pattern, topic: Topic, reason: LearnTask["reason"]): LearnTask => ({
    pattern,
    topic,
    level: levelOf(pattern),
    priority: patternPriority(content, pattern),
    ...learnStep(input, pattern, topic),
    reason,
  })

  const learning = liveValues(nb.patterns)
    .filter((p) => getLive(nb.topics, p.topicId) && inScope(p) && levelOf(p) === 1)
    .map((p) => ({ p, touched: lastTouched(nb, p) }))
    .sort((a, b) => b.touched.localeCompare(a.touched) || a.p.id.localeCompare(b.p.id))[0]?.p
  if (learning) return task(learning, getLive(nb.topics, learning.topicId)!, "continue")

  const topics = topicsOf(nb).filter((t) => !topicId || t.id === topicId)
  const last = topics.find((t) => t.id === input.lastTopicId)
  for (const topic of last ? [last, ...topics.filter((t) => t !== last)] : topics) {
    // Phase by phase, then the patterns in no phase, as on the roadmap
    const groups = [
      ...phasesOf(nb, topic.id).map((phase) => patternsOf(nb, topic.id, phase.id)),
      patternsOf(nb, topic.id, null),
    ]
    for (const group of groups) {
      const open = group.filter(
        (p) =>
          tracked(p) && levelOf(p) < 2 && prerequisitesMet(content, nb, p, now, samples, tracked)
      )
      const pick = open.find((p) => patternPriority(content, p) === "must") ?? open[0]
      if (pick) return task(pick, topic, "roadmap")
    }
  }
  return undefined
}

// ---------------------------------------------------------------------------------------------
// The plan

/**
 * Today's plan for a budget in minutes. Due reviews come first, most overdue first, and count
 * against the budget. The first review is always planned; after it, the first review that does
 * not fit goes beyond the budget with every review after it, so the most overdue stay first.
 * "Guess the pattern" follows the reviews when it fits after them. New learning is offered only
 * when every due review fits and time is left.
 */
export function todayPlan(input: TodayInput, budget: number): TodayPlan {
  const reviews: ReviewTask[] = []
  const overflow: ReviewTask[] = []
  let used = 0
  for (const task of dueReviews(input.nb, input.now, input.samples.cardSchedule)) {
    if (!overflow.length && (!reviews.length || used + task.minutes <= budget)) {
      reviews.push(task)
      used += task.minutes
    } else {
      overflow.push(task)
    }
  }
  const drillTask = drillToday(input)
  const drill =
    drillTask && !overflow.length && used + drillTask.minutes <= budget ? drillTask : undefined
  used += drill?.minutes ?? 0
  const next = learnNext(input)
  const roomLeft = !overflow.length && used < budget
  const learn = roomLeft ? next : undefined
  return {
    reviews,
    overflow,
    drill,
    learn,
    learnWaits: Boolean(next) && !roomLeft,
    minutes: used + (learn?.minutes ?? 0),
    overflowMinutes: overflow.reduce((sum, task) => sum + task.minutes, 0),
    budget,
  }
}
