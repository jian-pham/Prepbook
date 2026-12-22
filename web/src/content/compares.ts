import type { Compare, Content } from "@/content/load"

// Comparison pages (data/<module>/compare/): two or more patterns that are easy to confuse,
// side by side. The loader reads them into content.compares; these pick and title them.

/** The comparison pages that include an item, in content order */
export const comparesWith = (content: Content, itemId: string): Compare[] =>
  [...content.compares.values()].filter((compare) => compare.items.includes(itemId))

/** The comparison pages of a topic: the ones its modules hold */
export const comparesOfTopic = (content: Content, topicId: string): Compare[] =>
  [...content.compares.values()].filter((compare) => compare.module.topicId === topicId)

/** "# Title" or "## Title", with an optional {#id} that is not shown */
const TITLE = /^#{1,2}\s+(.*?)\s*(?:\{#[a-z0-9]+(?:-[a-z0-9]+)*\})?\s*$/

/**
 * A page whose first line is a "#" or "##" heading takes it as its title, and the body goes
 * on without it. Otherwise there is no title (the page names the patterns instead) and the
 * body is the whole text.
 */
export function splitTitle(text: string): { title?: string; body: string } {
  const lines = text.replace(/^\s*\n/, "").split("\n")
  const title = lines[0]?.match(TITLE)?.[1]
  if (!title) return { body: text }
  return {
    title,
    body: lines
      .slice(1)
      .join("\n")
      .replace(/^\s*\n/, ""),
  }
}
