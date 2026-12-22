import type { Content } from "@/content/load"
import type { Priority } from "@/content/schema"
import { getLive, patternStatus, type SampleTexts } from "@/notebook/logic"
import type { Notebook, Pattern } from "@/notebook/schema"
import { patternIdFor } from "@/notebook/suggestions"

// What data/ says about a pattern's place in the roadmap: its interview priority, the
// patterns to learn first and a rough time to learn it. Read through the pattern's sourceId,
// never copied into the notebook, so editing data/ updates patterns already added.

const itemOf = (content: Content, pattern: Pattern) =>
  pattern.sourceId ? content.items.get(pattern.sourceId)?.item : undefined

/** Interview priority from data/; undefined for patterns the user made */
export const patternPriority = (content: Content, pattern: Pattern): Priority | undefined =>
  itemOf(content, pattern)?.priority

/** Rough minutes to reach "Got it", from data/ */
export const patternMinutes = (content: Content, pattern: Pattern): number | undefined =>
  itemOf(content, pattern)?.minutes

/**
 * Patterns to learn first: the ones the user set on the pattern, plus the ones data/ names.
 * Only live patterns count: a prerequisite never added (or deleted) does not hold anything up.
 */
export function patternRequires(content: Content, nb: Notebook, pattern: Pattern): Pattern[] {
  const ids = new Set([
    ...pattern.requires,
    ...(itemOf(content, pattern)?.requires ?? []).map(patternIdFor),
  ])
  ids.delete(pattern.id)
  return [...ids].flatMap((id) => {
    const found = getLive(nb.patterns, id)
    return found ? [found] : []
  })
}

/**
 * Patterns to learn first that are not at "Got it" yet. `counts` leaves some out: on the fast
 * track a prerequisite that is not must-know holds nothing up, since the track skips it.
 */
export const unmetPrerequisites = (
  content: Content,
  nb: Notebook,
  pattern: Pattern,
  now: number,
  samples: SampleTexts,
  counts: (prerequisite: Pattern) => boolean = () => true
): Pattern[] =>
  patternRequires(content, nb, pattern).filter(
    (p) => counts(p) && patternStatus(nb, p, now, samples).level < 2
  )

/** Every pattern to learn first (that `counts`) is at "Got it" or better */
export const prerequisitesMet = (
  content: Content,
  nb: Notebook,
  pattern: Pattern,
  now: number,
  samples: SampleTexts,
  counts?: (prerequisite: Pattern) => boolean
) => unmetPrerequisites(content, nb, pattern, now, samples, counts).length === 0
