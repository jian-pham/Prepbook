import type { Content } from "@/content/load"
import {
  patternStatus,
  patternsOf,
  phasesOf,
  type PatternStatus,
  type SampleTexts,
} from "@/notebook/logic"
import { onTrack, type Track } from "@/notebook/plan"
import { unmetPrerequisites } from "@/notebook/roadmap"
import type { Notebook, Pattern, Phase } from "@/notebook/schema"

// A topic's roadmap drawn as a path on the topic page: one node per phase, the phase being
// learned open, the others folded to a line, the Next pattern marked, and the patterns
// whose prerequisites are not done yet dimmed (still open to click: nothing is ever locked).

export interface PathPattern {
  pattern: Pattern
  status: PatternStatus
  /** The pattern Today offers next in this topic (`learnNext` with the topic) */
  next: boolean
  /** Prerequisites on the track that are not at "Got it" yet; empty when it is ready */
  waitsFor: Pattern[]
}

export interface PathPhase {
  /** null: the patterns in no phase, last on the path */
  phase: Phase | null
  patterns: PathPattern[]
  /** Patterns at "Got it" or better */
  done: number
  /** The node: filled when every pattern is at Got it, ringed once one is started, else hollow */
  state: "done" | "started" | "todo"
  /** Holds the Next pattern; without one, the first phase with patterns not done. Marked */
  current: boolean
  /** Starts folded to one line: every phase with patterns except the current one */
  folded: boolean
}

export interface PathInput {
  content: Content
  nb: Notebook
  topicId: string
  now: number
  samples: SampleTexts
  track: Track
  /** Edit mode: every pattern and phase shows, whatever the track, and nothing is folded */
  editing: boolean
  next: Pattern | undefined
}

export function roadmapPath(input: PathInput): PathPhase[] {
  const { content, nb, topicId, now, samples, track, editing, next } = input
  const tracked = (p: Pattern) => onTrack(content, p, track)
  const shown = editing ? () => true : tracked

  const groups: { phase: Phase | null; patterns: Pattern[]; holds: number }[] = [
    ...phasesOf(nb, topicId).map((phase) => {
      const patterns = patternsOf(nb, topicId, phase.id)
      return { phase, patterns: patterns.filter(shown), holds: patterns.length }
    }),
    { phase: null, patterns: patternsOf(nb, topicId, null).filter(shown), holds: 0 },
  ]
  // A phase the fast track empties drops out; a phase the user left empty stays, so it can be
  // filled. The patterns in no phase show only when there are some.
  const kept = groups.filter(
    (g) => g.patterns.length > 0 || (g.phase !== null && (editing || g.holds === 0))
  )

  const phases = kept.map(({ phase, patterns }): PathPhase => {
    const items = patterns.map((pattern) => ({
      pattern,
      status: patternStatus(nb, pattern, now, samples),
      next: pattern.id === next?.id,
      waitsFor: unmetPrerequisites(content, nb, pattern, now, samples, tracked),
    }))
    const done = items.filter((i) => i.status.level >= 2).length
    const state =
      items.length > 0 && done === items.length
        ? "done"
        : items.some((i) => i.status.level >= 1)
          ? "started"
          : "todo"
    return { phase, patterns: items, done, state, current: false, folded: false }
  })

  const current =
    phases.find((p) => p.patterns.some((i) => i.next)) ??
    phases.find((p) => p.state !== "done" && p.patterns.length > 0)
  // Only the phase being learned starts open: a long roadmap otherwise reads as one list
  for (const phase of phases) {
    phase.current = phase === current
    phase.folded = !editing && !phase.current && phase.patterns.length > 0
  }
  return phases
}
