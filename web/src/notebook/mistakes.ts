import { daysBetween } from "@/lib/dates"
import { getLive, liveValues } from "@/notebook/logic"
import {
  MISTAKES,
  type Attempt,
  type Mistake,
  type Notebook,
  type Pattern,
  type Problem,
} from "@/notebook/schema"

// The mistake log: the mistake tags picked on attempts ("where it went wrong"), gathered across
// every problem so the user sees which mistakes come back, on which problems and in which
// patterns. Derived from the attempts, never stored. Attempts carried over from the old roadmap
// hold no tags and are left out, like attempts on a deleted problem.

/** "Recently": this many days, today included */
export const RECENT_DAYS = 30
/** A week for the trend: the last 7 days against the 7 before them */
export const WEEK_DAYS = 7

/** One attempt that carried the tag */
export interface MistakeHit {
  attempt: Attempt
  problem: Problem
  /** The problem's patterns still in the notebook (only the filtered topic's, when filtered) */
  patterns: Pattern[]
}

export interface PatternCount {
  pattern: Pattern
  count: number
}

export interface MistakeSummary {
  tag: Mistake
  /** Every attempt with the tag */
  total: number
  /** In the last RECENT_DAYS days, today included */
  recent: number
  /** In the last WEEK_DAYS days, today included */
  thisWeek: number
  /** In the WEEK_DAYS days before those */
  lastWeek: number
  /** Latest first */
  hits: MistakeHit[]
  /** Where it happens most: most first, ties by the latest */
  patterns: PatternCount[]
}

const isMistake = (tag: string): tag is Mistake => (MISTAKES as readonly string[]).includes(tag)

/**
 * Each mistake tag the attempts carry, with its counts, attempts and patterns. Only tags that
 * happened (in the topic, when `topicId` is given) are listed: the most frequent lately first,
 * then the most frequent overall, then in the order of MISTAKES.
 */
export function mistakeLog(nb: Notebook, now: number, topicId?: string | null): MistakeSummary[] {
  const byTag = new Map<Mistake, MistakeHit[]>()
  for (const attempt of liveValues(nb.attempts)) {
    if (attempt.imported) continue
    const tags = [...new Set(attempt.mistakes)].filter(isMistake)
    if (!tags.length) continue
    const problem = getLive(nb.problems, attempt.problemId)
    if (!problem) continue
    const patterns = [...new Set(problem.patternIds)]
      .map((id) => getLive(nb.patterns, id))
      .filter((p): p is Pattern => Boolean(p && getLive(nb.topics, p.topicId)))
      .filter((p) => !topicId || p.topicId === topicId)
    // A problem outside the topic does not count towards it
    if (topicId && !patterns.length) continue
    for (const tag of tags) {
      const hits = byTag.get(tag) ?? []
      hits.push({ attempt, problem, patterns })
      byTag.set(tag, hits)
    }
  }

  const summaries = [...byTag].map(([tag, hits]): MistakeSummary => {
    hits.sort(
      (a, b) => b.attempt.at.localeCompare(a.attempt.at) || b.attempt.id.localeCompare(a.attempt.id)
    )
    // An attempt dated a little ahead (another device's clock) counts as today
    const age = (hit: MistakeHit) => Math.max(0, daysBetween(hit.attempt.at, now))
    const within = (from: number, to: number) =>
      hits.filter((hit) => age(hit) >= from && age(hit) < to).length
    return {
      tag,
      total: hits.length,
      recent: within(0, RECENT_DAYS),
      thisWeek: within(0, WEEK_DAYS),
      lastWeek: within(WEEK_DAYS, 2 * WEEK_DAYS),
      hits,
      patterns: countPatterns(hits),
    }
  })

  return summaries.sort(
    (a, b) =>
      b.recent - a.recent || b.total - a.total || MISTAKES.indexOf(a.tag) - MISTAKES.indexOf(b.tag)
  )
}

/** Hits latest first in, so a stable sort leaves the latest first among equal counts */
function countPatterns(hits: MistakeHit[]): PatternCount[] {
  const counts = new Map<string, PatternCount>()
  for (const hit of hits) {
    for (const pattern of hit.patterns) {
      const entry = counts.get(pattern.id)
      if (entry) entry.count++
      else counts.set(pattern.id, { pattern, count: 1 })
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count)
}

/** Whether the tag came up more often in the last week than in the week before */
export function weekTrend(summary: MistakeSummary): "up" | "down" | "same" {
  if (summary.thisWeek > summary.lastWeek) return "up"
  if (summary.thisWeek < summary.lastWeek) return "down"
  return "same"
}
