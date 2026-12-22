import { getLive, topicsOf } from "@/notebook/logic"
import type { Notebook } from "@/notebook/schema"
import { href, parseHash } from "@/state/router"
import { uiActions } from "@/state/ui"

// Where a topic tab (and the phone's "Learn") leads: back to the screen opened last inside
// that topic, as long as it still belongs there; else the topic's roadmap page.

/** The hash still opens a live topic, pattern or problem of this topic */
function stillInTopic(nb: Notebook, topicId: string, hash: string): boolean {
  const route = parseHash(hash)
  switch (route.name) {
    case "topic":
      return route.id === topicId && Boolean(getLive(nb.topics, route.id))
    case "pattern":
      return getLive(nb.patterns, route.id)?.topicId === topicId
    case "problem": {
      const problem = getLive(nb.problems, route.id)
      return Boolean(
        problem?.patternIds.some((id) => getLive(nb.patterns, id)?.topicId === topicId)
      )
    }
    default:
      return false
  }
}

export function topicHref(nb: Notebook, topicId: string, routes: Record<string, string>): string {
  const hash = routes[topicId]
  return hash && stillInTopic(nb, topicId, hash) ? hash : href.topic(topicId)
}

/** The topic to learn in: the one opened last while it is still there, else the first */
export function learnTopicId(nb: Notebook, lastTopicId: string | null): string | null {
  return getLive(nb.topics, lastTopicId)?.id ?? topicsOf(nb)[0]?.id ?? null
}

/**
 * Before opening a topic's last screen: a problem in patterns of several topics steps
 * through (and shows the sidebar of) the pattern it was opened from, so point that at a
 * pattern of this topic.
 */
export function enterTopic(
  nb: Notebook,
  topicId: string,
  to: string,
  lastPatternId: string | null
) {
  const route = parseHash(to)
  if (route.name !== "problem") return
  const problem = getLive(nb.problems, route.id)
  if (!problem) return
  if (lastPatternId && problem.patternIds.includes(lastPatternId)) {
    if (getLive(nb.patterns, lastPatternId)?.topicId === topicId) return
  }
  const pattern = problem.patternIds.find((id) => getLive(nb.patterns, id)?.topicId === topicId)
  if (pattern) uiActions.setLastPattern(pattern)
}
