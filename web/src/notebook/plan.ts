import type { Content } from "@/content/load"
import { dayKey, daysBetween } from "@/lib/dates"
import { patternStatus, patternsOfTopic, type SampleTexts } from "@/notebook/logic"
import { patternMinutes, patternPriority } from "@/notebook/roadmap"
import type { Notebook, Pattern } from "@/notebook/schema"

// Two ways of reading a topic's roadmap, worked out from the notebook and data/, never stored:
// - the track: Full is every pattern, Fast only the must-know ones. A filter, not a copy: the
//   patterns, their progress and their order stay the same on both.
// - the interview plan: the patterns left on the track, spread over the weeks until the
//   interview date at the hours a week the user has, with whether that is enough.

// ---------------------------------------------------------------------------------------------
// Track

export const TRACKS = ["fast", "full"] as const
export type Track = (typeof TRACKS)[number]

/**
 * Kept on the fast track: a must-know pattern, or one data/ knows nothing about (made by the
 * user, or its item is gone). A data/ item with no priority is not must-know, so it is left out.
 */
export function keptOnFast(content: Content, pattern: Pattern): boolean {
  const entry = pattern.sourceId ? content.items.get(pattern.sourceId) : undefined
  return !entry || entry.item.priority === "must"
}

export const onTrack = (content: Content, pattern: Pattern, track: Track) =>
  track === "full" || keptOnFast(content, pattern)

/** The fast track needs a must-know pattern to keep; a topic without one has the full track only */
export const hasFastTrack = (content: Content, nb: Notebook, topicId: string) =>
  patternsOfTopic(nb, topicId).some((p) => patternPriority(content, p) === "must")

/** The track a topic is on: the one chosen, when the topic has it */
export const topicTrack = (
  content: Content,
  nb: Notebook,
  topicId: string,
  chosen: Track | undefined
): Track => (chosen === "fast" && hasFastTrack(content, nb, topicId) ? "fast" : "full")

/** Whether a pattern, of any topic, is on its topic's track; `tracks` as chosen per topic */
export function trackFilter(
  content: Content,
  nb: Notebook,
  tracks: Readonly<Record<string, Track>> | undefined
): (pattern: Pattern) => boolean {
  const byTopic = new Map<string, Track>()
  return (pattern) => {
    let track = byTopic.get(pattern.topicId)
    if (!track) {
      track = topicTrack(content, nb, pattern.topicId, tracks?.[pattern.topicId])
      byTopic.set(pattern.topicId, track)
    }
    return onTrack(content, pattern, track)
  }
}

// ---------------------------------------------------------------------------------------------
// Interview plan

/** Minutes a pattern is planned at when data/ gives none (the user's own, or no estimate) */
export const FALLBACK_PATTERN_MINUTES = 120
/** Choices offered for the hours a week, and the one a new device starts on */
export const HOURS_PER_WEEK = [2, 3, 5, 7, 10, 14, 21, 28] as const
export const DEFAULT_HOURS_PER_WEEK = 7

export interface PlannedPattern {
  pattern: Pattern
  minutes: number
}

/**
 * The patterns of a topic's track not at "Got it" yet, in the order to learn them: the must-know
 * ones first, then the others, each group in roadmap order. A pattern being learned counts in
 * full: the app cannot tell how much of it is left.
 */
export function patternsLeft(
  content: Content,
  nb: Notebook,
  topicId: string,
  track: Track,
  now: number,
  samples: SampleTexts
): PlannedPattern[] {
  const left = patternsOfTopic(nb, topicId).filter(
    (p) => onTrack(content, p, track) && patternStatus(nb, p, now, samples).level < 2
  )
  const must = (p: Pattern) => patternPriority(content, p) === "must"
  return [...left.filter(must), ...left.filter((p) => !must(p))].map((pattern) => ({
    pattern,
    minutes: patternMinutes(content, pattern) ?? FALLBACK_PATTERN_MINUTES,
  }))
}

/** A YYYY-MM-DD date as local midnight; undefined when it is not a real date */
export function parseDay(date: string): number | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) return undefined
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const day = new Date(y, m - 1, d)
  return day.getFullYear() === y && day.getMonth() === m - 1 && day.getDate() === d
    ? day.getTime()
    : undefined
}

/** "done": nothing left; "past": the date has gone by; else whether the patterns left fit */
export type PlanState = "done" | "past" | "behind" | "onTrack" | "ahead"

export interface InterviewPlan {
  /** Whole days from today to the interview; negative once it has passed */
  daysLeft: number
  /** The patterns left, in the order to learn them */
  left: PlannedPattern[]
  /** The patterns left by the week they start in; week 0 is the 7 days from today */
  weeks: Pattern[][]
  /** Minutes the patterns left need */
  minutes: number
  /** The day the last one should reach "Got it" at this pace (YYYY-MM-DD); undefined when done */
  finish: string | undefined
  state: PlanState
  /** Patterns that do not fit before the interview at this pace */
  behind: number
  /** Whole weeks between the expected finish and the interview */
  spareWeeks: number
}

/**
 * Spreads the patterns left over the weeks from today at `hoursPerWeek`: each one starts when
 * the one before it ends, so a long pattern runs on into the next week. Behind by the patterns
 * whose work ends after the days left; ahead when they all end a week or more before it.
 */
export function interviewPlan(
  left: PlannedPattern[],
  now: number,
  date: string,
  hoursPerWeek: number
): InterviewPlan {
  const weekly = Math.max(1, Math.round(hoursPerWeek)) * 60
  const day = parseDay(date)
  const daysLeft = day === undefined ? 0 : daysBetween(now, day)
  // Minutes are whole numbers: compare in minute-days (× 7), so no float rounding creeps in
  const capacity = Math.max(0, daysLeft) * weekly
  const weeks: Pattern[][] = []
  let used = 0
  let fit = 0
  for (const { pattern, minutes } of left) {
    const week = Math.floor(used / weekly)
    weeks[week] = [...(weeks[week] ?? []), pattern]
    used += minutes
    if (used * 7 <= capacity) fit++
  }
  // A pattern longer than a week leaves the weeks it runs on into with nothing new to start
  for (let i = 0; i < weeks.length; i++) weeks[i] ??= []
  const daysNeeded = Math.ceil((used * 7) / weekly)
  const finishDay = new Date(now)
  finishDay.setDate(finishDay.getDate() + daysNeeded)
  const spare = daysLeft - daysNeeded
  const behind = left.length - fit
  const state: PlanState = !left.length
    ? "done"
    : daysLeft < 0
      ? "past"
      : behind > 0
        ? "behind"
        : spare >= 7
          ? "ahead"
          : "onTrack"
  return {
    daysLeft,
    left,
    weeks,
    minutes: used,
    finish: left.length ? dayKey(finishDay.getTime()) : undefined,
    state,
    behind: state === "behind" ? behind : 0,
    spareWeeks: state === "ahead" ? Math.floor(spare / 7) : 0,
  }
}

/** Time left, as people say it: days under two weeks, else weeks rounded to the nearest */
export function timeLeft(daysLeft: number): { unit: "days" | "weeks"; count: number } {
  return daysLeft < 14
    ? { unit: "days", count: Math.max(0, daysLeft) }
    : { unit: "weeks", count: Math.round(daysLeft / 7) }
}

/** The plan of a topic on its track; undefined until an interview date is set */
export function topicPlan(
  content: Content,
  nb: Notebook,
  topicId: string,
  track: Track,
  now: number,
  samples: SampleTexts,
  settings: { interviewDate: string | null; hoursPerWeek: number }
): InterviewPlan | undefined {
  if (!settings.interviewDate || parseDay(settings.interviewDate) === undefined) return undefined
  return interviewPlan(
    patternsLeft(content, nb, topicId, track, now, samples),
    now,
    settings.interviewDate,
    settings.hoursPerWeek
  )
}
