import type { Content, ItemEntry } from "@/content/load"
import type { Item, Problem as DataProblem } from "@/content/schema"
import { daysBetween } from "@/lib/dates"
import { problemIdFor } from "@/notebook/ids"
import { getLive, liveValues, patternStatus, type SampleTexts } from "@/notebook/logic"
import type { Guess, Notebook, Pattern } from "@/notebook/schema"
import { patternIdFor } from "@/notebook/suggestions"

// "Guess the pattern": interleaved recognition practice. A question shows the brief of a data/
// problem (its statement restated, naming the signals but not the pattern) and asks which
// pattern solves it, mixing every pattern the user is learning. Each answer is saved as a guess
// and feeds a separate Recognition score per pattern; it never counts towards the level
// (decision 2 of the upgrade plan in the prep-ui skill). Everything here is pure: the same
// notebook and seed give the same round.

/** Questions in a round on the drill page */
export const ROUND_SIZE = 10
/** Questions in Today's task */
export const TODAY_QUESTIONS = 5
export const MINUTES_PER_QUESTION = 1
/** Fewer patterns to mix than this: nothing to tell apart, the drill stays closed */
export const MIN_PATTERNS = 2
/** The right pattern and up to three look-alikes */
export const OPTION_COUNT = 4
/** The Recognition score counts the answers of this many days, today included */
export const RECOGNITION_DAYS = 30

export interface DrillProblem {
  /** problemIdFor(url) */
  id: string
  /** The data/ item it is asked for: the right answer */
  itemId: string
  problem: DataProblem
}

/** A pattern the drill asks about: Learning or better, made from a data/ item with briefs */
export interface DrillPattern {
  pattern: Pattern
  entry: ItemEntry
  /** The item's problems that have a brief, in data/'s order */
  problems: DrillProblem[]
}

export interface DrillQuestion {
  problemId: string
  problem: DataProblem
  /** Item id of the right answer */
  answer: string
  /** Item ids: the answer and up to three look-alikes, shuffled */
  options: string[]
  /**
   * Asked once the pattern is guessed right, when the problem names one of its item's
   * variants and the item has more than one: variant ids, in teaching order
   */
  variant: { answer: string; options: string[] } | undefined
}

export interface DrillInput {
  content: Content
  nb: Notebook
  now: number
  samples: SampleTexts
}

// ---------------------------------------------------------------------------------------------
// Seeded randomness

/** mulberry32: small, fast and good enough to shuffle a few options */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

// ---------------------------------------------------------------------------------------------
// The pool

/** The live pattern made from a data/ item, if the user has added it */
export function itemPattern(nb: Notebook, itemId: string): Pattern | undefined {
  const pattern = getLive(nb.patterns, patternIdFor(itemId))
  return pattern?.sourceId === itemId ? pattern : undefined
}

const problemIdsCache = new WeakMap<Content, Map<string, Set<string>>>()

/** Item id -> the ids of the problems data/ lists under it */
function itemProblemIds(content: Content): Map<string, Set<string>> {
  let out = problemIdsCache.get(content)
  if (!out) {
    out = new Map()
    for (const [id, { item }] of content.items) {
      out.set(id, new Set((item.problems ?? []).map((p) => problemIdFor(p.url))))
    }
    problemIdsCache.set(content, out)
  }
  return out
}

function briefProblems(item: Item): DrillProblem[] {
  const seen = new Set<string>()
  const out: DrillProblem[] = []
  for (const problem of item.problems ?? []) {
    const id = problemIdFor(problem.url)
    if (!problem.brief || seen.has(id)) continue
    seen.add(id)
    out.push({ id, itemId: item.id, problem })
  }
  return out
}

/**
 * The patterns a round mixes, in data/'s order: added from a data/ item that has problems with
 * a brief, in a live topic, and at Learning or better (the user started on it)
 */
export function drillPatterns(
  content: Content,
  nb: Notebook,
  now: number,
  samples: SampleTexts
): DrillPattern[] {
  const out: DrillPattern[] = []
  for (const [itemId, entry] of content.items) {
    const pattern = itemPattern(nb, itemId)
    if (!pattern || !getLive(nb.topics, pattern.topicId)) continue
    const problems = briefProblems(entry.item)
    if (!problems.length || patternStatus(nb, pattern, now, samples).level < 1) continue
    out.push({ pattern, entry, problems })
  }
  return out
}

// ---------------------------------------------------------------------------------------------
// Recognition: a separate score, never part of the level

export interface Recognition {
  /** Questions whose answer was the pattern, picked right */
  right: number
  /** Questions whose answer was the pattern */
  total: number
}

/** Answered within the last RECOGNITION_DAYS days, today included */
const isRecent = (guess: Guess, now: number) => daysBetween(guess.at, now) < RECOGNITION_DAYS

/**
 * Item id -> how the questions whose answer was that item went over the last
 * RECOGNITION_DAYS days. A wrong pick does not count against the item picked.
 */
export function recognitionStats(nb: Notebook, now: number): Map<string, Recognition> {
  const out = new Map<string, Recognition>()
  for (const guess of liveValues(nb.guesses)) {
    if (!isRecent(guess, now)) continue
    const stat = out.get(guess.answer) ?? { right: 0, total: 0 }
    out.set(guess.answer, {
      right: stat.right + (guess.guess === guess.answer ? 1 : 0),
      total: stat.total + 1,
    })
  }
  return out
}

/** One pattern's Recognition score; undefined when it was not asked about lately */
export function recognitionOf(
  nb: Notebook,
  pattern: Pattern,
  now: number
): Recognition | undefined {
  return pattern.sourceId ? recognitionStats(nb, now).get(pattern.sourceId) : undefined
}

/** Weakest first: the lowest share right, then the most asked, then by item id */
export function weakestFirst(stats: Map<string, Recognition>): [string, Recognition][] {
  return [...stats].sort(
    ([a, x], [b, y]) =>
      x.right / x.total - y.right / y.total || y.total - x.total || a.localeCompare(b)
  )
}

const pairKey = (a: string, b: string) => (a < b ? `${a}\n${b}` : `${b}\n${a}`)

export interface Confusion {
  /** Item ids, a < b: either was taken for the other */
  a: string
  b: string
  count: number
}

/** Pairs of items taken for each other, either way, most often first */
export function confusions(answers: Iterable<Pick<Guess, "answer" | "guess">>): Confusion[] {
  const counts = new Map<string, number>()
  for (const { answer, guess } of answers) {
    if (answer !== guess)
      counts.set(pairKey(answer, guess), (counts.get(pairKey(answer, guess)) ?? 0) + 1)
  }
  return [...counts]
    .map(([key, count]) => {
      const [a = "", b = ""] = key.split("\n")
      return { a, b, count }
    })
    .sort((x, y) => y.count - x.count || x.a.localeCompare(y.a) || x.b.localeCompare(y.b))
}

// ---------------------------------------------------------------------------------------------
// A round

/** Items shown beside `itemId` on a comparison page (none when data/ has no such pages) */
function comparedWith(content: Content, itemId: string): Set<string> {
  const out = new Set<string>()
  for (const page of content.compares?.values() ?? []) {
    if (!page.items.includes(itemId)) continue
    for (const id of page.items) if (id !== itemId) out.add(id)
  }
  return out
}

interface Context {
  content: Content
  random: () => number
  /** Items of the patterns in the pool */
  learning: ReadonlySet<string>
  /** Pairs (pairKey) the user has mixed up before */
  confused: ReadonlySet<string>
}

/**
 * Up to three wrong options, the most alike first: points for a pair the user mixed up before
 * (4), a comparison page holding both (3), the same phase (2), a pattern the user is learning
 * (2: an option they never studied could be ruled out on that alone). Ties go at random.
 * Only items of the answer's module that have problems; never one that lists the same
 * problem, since that one would be right too.
 */
function distractors(ctx: Context, answer: ItemEntry, problemId: string): string[] {
  const answerId = answer.item.id
  const alike = comparedWith(ctx.content, answerId)
  const problemIds = itemProblemIds(ctx.content)
  const scored: { id: string; score: number; tie: number }[] = []
  for (const [id, entry] of ctx.content.items) {
    if (id === answerId || entry.module.id !== answer.module.id) continue
    if (!entry.item.problems?.length || problemIds.get(id)?.has(problemId)) continue
    const score =
      (ctx.confused.has(pairKey(answerId, id)) ? 4 : 0) +
      (alike.has(id) ? 3 : 0) +
      (entry.phase.id === answer.phase.id ? 2 : 0) +
      (ctx.learning.has(id) ? 2 : 0)
    scored.push({ id, score, tie: ctx.random() })
  }
  return scored
    .sort((a, b) => b.score - a.score || a.tie - b.tie)
    .slice(0, OPTION_COUNT - 1)
    .map((x) => x.id)
}

function variantQuestion(item: Item, problem: DataProblem): DrillQuestion["variant"] {
  const variants = item.variants ?? []
  if (variants.length < 2 || !variants.some((v) => v.id === problem.variant)) return undefined
  return { answer: problem.variant!, options: variants.map((v) => v.id) }
}

function makeQuestion(ctx: Context, pick: DrillProblem): DrillQuestion | undefined {
  const entry = ctx.content.items.get(pick.itemId)
  if (!entry) return undefined
  return {
    problemId: pick.id,
    problem: pick.problem,
    answer: pick.itemId,
    options: shuffle([pick.itemId, ...distractors(ctx, entry, pick.id)], ctx.random),
    variant: variantQuestion(entry.item, pick.problem),
  }
}

/**
 * Up to `size` questions mixing the pool's patterns, never the same problem twice and never
 * the same pattern twice in a row (while another is left).
 * - Pattern: a weighted turn. Each pattern's weight is 1.5 minus its recent accuracy (smoothed:
 *   (right + 1) / (asked + 2)), so a weaker pattern comes up more often, and a pattern never
 *   asked sits in the middle. The next one is the lowest (times picked this round + a random
 *   0..1) / weight.
 * - Problem of that pattern: never asked first, then the one asked longest ago.
 * Empty when fewer than MIN_PATTERNS patterns qualify.
 */
export function drillRound(input: DrillInput, size: number, seed: number): DrillQuestion[] {
  const { content, nb, now } = input
  const pool = drillPatterns(content, nb, now, input.samples)
  if (pool.length < MIN_PATTERNS) return []

  const random = seededRandom(seed)
  const guesses = liveValues(nb.guesses)
  const asked = new Map<string, string>()
  for (const g of guesses) if (g.at > (asked.get(g.problemId) ?? "")) asked.set(g.problemId, g.at)
  const confused = new Set(confusions(guesses).map((c) => pairKey(c.a, c.b)))
  const ctx: Context = {
    content,
    random,
    learning: new Set(pool.map((p) => p.entry.item.id)),
    confused,
  }

  const stats = recognitionStats(nb, now)
  const turns = pool.map((p) => {
    const stat = stats.get(p.entry.item.id)
    const accuracy = ((stat?.right ?? 0) + 1) / ((stat?.total ?? 0) + 2)
    // Stable sort after a shuffle: problems asked equally long ago come in random order
    const queue = shuffle(p.problems, random).sort((a, b) =>
      (asked.get(a.id) ?? "").localeCompare(asked.get(b.id) ?? "")
    )
    return { itemId: p.entry.item.id, weight: 1.5 - accuracy, picked: 0, queue }
  })

  const taken = new Set<string>()
  const questions: DrillQuestion[] = []
  let previous: string | undefined
  while (questions.length < size) {
    for (const turn of turns) turn.queue = turn.queue.filter((p) => !taken.has(p.id))
    const open = turns.filter((turn) => turn.queue.length > 0)
    if (!open.length) break
    const choices = open.length > 1 ? open.filter((turn) => turn.itemId !== previous) : open
    let best = choices[0]!
    let bestKey = Infinity
    for (const turn of choices) {
      const key = (turn.picked + random()) / turn.weight
      if (key < bestKey) [best, bestKey] = [turn, key]
    }
    const pick = best.queue[0]!
    best.picked++
    taken.add(pick.id)
    previous = best.itemId
    const question = makeQuestion(ctx, pick)
    if (question) questions.push(question)
  }
  return questions
}

// ---------------------------------------------------------------------------------------------
// Today

export interface DrillTask {
  questions: number
  minutes: number
}

/** Today's "guess the pattern": while at least MIN_PATTERNS qualify and none was guessed today */
export function drillToday(input: DrillInput): DrillTask | undefined {
  const { content, nb, now, samples } = input
  if (liveValues(nb.guesses).some((g) => daysBetween(g.at, now) === 0)) return undefined
  if (drillPatterns(content, nb, now, samples).length < MIN_PATTERNS) return undefined
  return { questions: TODAY_QUESTIONS, minutes: TODAY_QUESTIONS * MINUTES_PER_QUESTION }
}
