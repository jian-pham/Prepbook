import type { Content } from "@/content/load"
import { localize } from "@/content/localize"
import type { Lang } from "@/i18n/languages"
import { fold, type SearchHit } from "@/notebook/logic"
import { href } from "@/state/router"

// What the command palette (Ctrl K) finds, and in which order. No React here: the palette
// and the search page build their entries, this ranks them.

export const PALETTE_GROUPS = ["actions", "notes", "lessons"] as const
export type PaletteGroup = (typeof PALETTE_GROUPS)[number]

export interface PaletteEntry<T> {
  /** Unique in one list */
  key: string
  group: PaletteGroup
  /** Shown, and matched first */
  title: string
  /** Shown faint beside the title, matched after it: the pattern a lesson heading is in */
  detail?: string
  /** Matched last, never shown: the title in the other language, other names */
  keywords?: string
  /** Found already by a search inside its notes: kept even when its title does not match */
  matched?: boolean
  value: T
}

export interface RankedGroup<T> {
  group: PaletteGroup
  entries: PaletteEntry<T>[]
}

interface Folded {
  title: string
  detail: string
  rest: string
}

// Lesson entries are built once per language and ranked on every key press: fold them once
const foldedCache = new WeakMap<object, Folded>()
function folded(entry: PaletteEntry<unknown>): Folded {
  let value = foldedCache.get(entry)
  if (!value) {
    const detail = fold(entry.detail ?? "")
    value = { title: fold(entry.title), detail, rest: `${detail} ${fold(entry.keywords ?? "")}` }
    foldedCache.set(entry, value)
  }
  return value
}

const WORD_CHAR = /[\p{L}\p{N}]/u

/** `part` starts a word of `text`: "win" in "sliding window", not in "darwin" */
function startsWord(text: string, part: string): boolean {
  for (let at = text.indexOf(part); at >= 0; at = text.indexOf(part, at + 1)) {
    if (at === 0 || !WORD_CHAR.test(text[at - 1] ?? "")) return true
  }
  return false
}

/**
 * How well an entry fits the query, higher first; below 0 when it does not. Accents and case
 * never matter ("so loi" finds "Sổ lỗi"). Every word of the query must appear somewhere; then
 * the title counts most: the whole query at its start, at a word, anywhere, then each word
 * at a word, then each word anywhere. Words found only in the detail or the keywords come
 * after. Among equals the shorter title wins ("Stack" before "Monotonic Stack").
 */
export function matchScore(entry: PaletteEntry<unknown>, query: string): number {
  const phrase = fold(query).trim().replace(/\s+/g, " ")
  if (!phrase) return 0
  const words = phrase.split(" ")
  const { title, detail, rest } = folded(entry)
  let score: number
  if (title === phrase) score = 1000
  else if (title.startsWith(phrase)) score = 900
  else if (startsWord(title, phrase)) score = 800
  else if (title.includes(phrase)) score = 700
  else if (words.every((w) => startsWord(title, w))) score = 600
  else if (words.every((w) => title.includes(w))) score = 500
  else if (words.every((w) => title.includes(w) || detail.includes(w))) score = 300
  else if (words.every((w) => title.includes(w) || rest.includes(w))) score = 200
  else if (entry.matched) score = 100
  else return -1
  return score - Math.min(title.length, 99) / 100
}

/**
 * The entries that fit, best first (ties keep the order given), grouped in PALETTE_GROUPS
 * order, each group cut to its limit; empty groups left out. An empty query lists only the
 * actions, in the order given.
 */
export function rankPalette<T>(
  entries: readonly PaletteEntry<T>[],
  query: string,
  limits: Partial<Record<PaletteGroup, number>> = {}
): RankedGroup<T>[] {
  const empty = !fold(query).trim()
  const scored = entries.map((entry, index) => ({
    entry,
    index,
    score: empty ? (entry.group === "actions" ? 0 : -1) : matchScore(entry, query),
  }))
  return PALETTE_GROUPS.map((group) => ({
    group,
    entries: scored
      .filter((s) => s.entry.group === group && s.score >= 0)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .slice(0, limits[group] ?? Infinity)
      .map((s) => s.entry),
  })).filter((g) => g.entries.length > 0)
}

// ---------------------------------------------------------------------------------------------
// Lessons

/** A lesson in data/, or a heading inside it */
export interface LessonTarget {
  /** The data/ item the lesson belongs to */
  itemId: string
  /** The topic whose page offers the item while it is not a pattern yet */
  topicId: string
  /** The heading's {#id}, when it has one */
  anchor?: string
  /** A heading inside the lesson, not the lesson as a whole */
  heading: boolean
}

const FENCE = /^\s*(```|~~~)/
const HEADING = /^(#{2,3})\s+(.+?)\s*#*\s*$/
const HEADING_ID = /\s*\{#([a-z0-9]+(?:-[a-z0-9]+)*)\}\s*$/

/** Markdown inline marks out: links to their text, no backticks or bold/italic stars */
export const plainInline = (text: string) =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`|\*\*|__|\*/g, "")
    .trim()

/** The "##" and "###" headings of a lesson, outside fenced code, in order */
export function lessonHeadings(text: string): { title: string; anchor?: string }[] {
  const headings: { title: string; anchor?: string }[] = []
  let fence: string | null = null
  for (const line of text.split(/\r?\n/)) {
    const mark = line.match(FENCE)?.[1]
    if (mark) {
      if (fence === null) fence = mark
      else if (mark === fence) fence = null
      continue
    }
    if (fence !== null) continue
    const heading = line.match(HEADING)?.[2]
    if (!heading) continue
    const anchor = heading.match(HEADING_ID)?.[1]
    const title = plainInline(heading.replace(HEADING_ID, ""))
    if (title) headings.push(anchor ? { title, anchor } : { title })
  }
  return headings
}

/** Every lesson in data/ in the language: its item's title, then each of its headings */
export function lessonEntries(content: Content, lang: Lang): PaletteEntry<LessonTarget>[] {
  const entries: PaletteEntry<LessonTarget>[] = []
  for (const module of content.modules) {
    for (const phase of module.phases) {
      for (const item of phase.items) {
        const text = localize(item.lesson, lang)
        if (!text) continue
        const name = plainInline(localize(item.title, lang))
        const target = { itemId: item.id, topicId: module.topicId }
        entries.push({
          key: `lesson:${item.id}`,
          group: "lessons",
          title: name,
          value: { ...target, heading: false },
        })
        for (const [i, { title, anchor }] of lessonHeadings(text).entries()) {
          entries.push({
            key: `lesson:${item.id}:${i}`,
            group: "lessons",
            title,
            detail: name,
            value: { ...target, anchor, heading: true },
          })
        }
      }
    }
  }
  return entries
}

// ---------------------------------------------------------------------------------------------
// Notes

/** Where a search hit opens: its page; material without a pattern, its own link */
export function hitHref(hit: SearchHit): string {
  switch (hit.kind) {
    case "topic":
      return href.topic(hit.id)
    case "pattern":
      return href.pattern(hit.id)
    case "problem":
      return href.problem(hit.id)
    case "resource":
      return hit.patternId ? href.pattern(hit.patternId) : hit.url
  }
}
