import { compareTopicId } from "@/content/load"
import { getLive } from "@/notebook/logic"
import type { Notebook } from "@/notebook/schema"
import type { Route } from "@/state/router"

// Each topic is its own workspace: the header's topic tab, the sidebar's roadmap. The topic
// a screen belongs to is worked out from the route, so URLs stay as they are.

/**
 * The topic a screen belongs to; null for the shared screens (Today, Review, Inbox, search,
 * settings, graph). A problem in patterns of several topics belongs to the pattern it was
 * opened from (`lastPatternId`), else to its first pattern still there.
 */
export function activeTopicId(
  route: Route,
  nb: Notebook,
  lastPatternId: string | null
): string | null {
  switch (route.name) {
    case "topic":
    case "cheatsheet":
      return getLive(nb.topics, route.id)?.id ?? null
    case "pattern":
      return getLive(nb.patterns, route.id)?.topicId ?? null
    case "problem": {
      const problem = getLive(nb.problems, route.id)
      if (!problem) return null
      const from =
        lastPatternId && problem.patternIds.includes(lastPatternId)
          ? getLive(nb.patterns, lastPatternId)
          : undefined
      const pattern = from ?? problem.patternIds.map((id) => getLive(nb.patterns, id)).find(Boolean)
      return pattern?.topicId ?? null
    }
    // A comparison page belongs to the topic of the data/ module that holds it
    case "compare":
      return getLive(nb.topics, compareTopicId(route.id))?.id ?? null
    default:
      return null
  }
}

/** Screens that take the whole width: the topic sidebar is hidden on them */
export const isFocusRoute = (route: Route) => route.name === "problem"
