import type { Content } from "@/content/load"
import { localize } from "@/content/localize"
import type { Localized, ProblemRole } from "@/content/schema"
import type { Lang } from "@/i18n/languages"
import { problemIdFor } from "@/notebook/ids"
import {
  attemptsOf,
  getLive,
  ownText,
  problemsOf,
  variantCoverage,
  variantProblems,
} from "@/notebook/logic"
import type { Notebook, Outcome, Pattern } from "@/notebook/schema"
import {
  levelRank,
  patternIdFor,
  patternSuggestions,
  samplesFrom,
  suggestedProblems,
  type SuggestedNote,
} from "@/notebook/suggestions"

// The beginner's path through a DSA pattern: first the theory, in your own words, then the
// problems. A pattern without variants gets three, one of them guided; a pattern with
// variants gets a short ladder per variant. Like the level, every tick is worked out from the
// notebook.

/** Sections to hold in your own words before solving */
export const CHECKPOINTS = ["recognition", "idea", "template"] as const
export type Checkpoint = (typeof CHECKPOINTS)[number]

/** Without variants: the example to learn from (with a guide, optional), then two to solve alone */
export const PRACTICE_ROLES = ["guided", "solo", "solo"] as const
/** A variant's ladder: the example (optional), one to solve alone, a harder one */
export const LADDER_ROLES = ["guided", "solo", "challenge"] as const
export type PracticeRole = (typeof LADDER_ROLES)[number]

/** A problem's `role` in data/, as a step of a ladder */
const LADDER_ROLE: Record<ProblemRole, PracticeRole> = {
  example: "guided",
  solo: "solo",
  challenge: "challenge",
}

export interface CheckpointState {
  key: Checkpoint
  /** The section holds words of the user's own, not only the sample theory */
  done: boolean
  /** Theory to read first, from data/ */
  note: SuggestedNote | undefined
  /** A clear explanation of this step from data/ (Markdown) */
  guide: string | undefined
}

/** A multiple-choice question to practise recognising the pattern */
export interface QuizQuestion {
  question: string
  options: string[]
  /** Index of the right option */
  answer: number
  why: string
}

export interface PracticeProblem {
  role: PracticeRole
  /** Its id in the notebook, whether or not it has been added yet */
  id: string
  url: string
  title: string
  level: string
  /** In the notebook, under this pattern */
  linked: boolean
  /** How the latest attempt went */
  last: Outcome | undefined
  /** Guided: tried once, any way. Solo and challenge: solved alone once */
  done: boolean
  /** The variant whose ladder it is on; undefined on a pattern without variants */
  variant: { id: string; title: string } | undefined
  /** On the path: false only on the ladder of a variant that is not core (extra practice) */
  core: boolean
}

/** A variant of the pattern and its ladder of problems */
export interface Ladder {
  id: string
  title: string
  /** Words in a statement that point to it */
  signal: string | undefined
  /** What changes from the pattern's base template */
  twist: string | undefined
  /** Counts towards "Got it" */
  core: boolean
  /** The item that teaches it in depth, with its pattern's id in the notebook */
  see: { itemId: string; patternId: string; title: string } | undefined
  /** Index of its first problem in the lesson's `practice`; the others follow */
  start: number
  /** Up to three, in ladder order: example, solve alone, challenge */
  problems: PracticeProblem[]
  /** One of its problems, on the ladder or not, solved alone */
  covered: boolean
}

export interface Lesson {
  /** The beginner's explanation from data/ (Markdown), read before the checkpoints */
  explain: string | undefined
  checkpoints: CheckpointState[]
  /** The sample pitfalls, offered to read when the pitfalls section does not hold them */
  pitfalls: SuggestedNote | undefined
  /** The explanation of the pitfalls step, from data/ */
  pitfallsGuide: string | undefined
  /** Recognition practice, from data/ */
  quiz: QuizQuestion[]
  /** Every problem of the path, the ladders' one after the other */
  practice: PracticeProblem[]
  /** One per variant, in teaching order; [] for a pattern without variants */
  ladders: Ladder[]
}

/** The beginner's lesson data/ has for the pattern's item, as Markdown */
export function explainText(content: Content, pattern: Pattern, lang: Lang): string | undefined {
  const value = pattern.sourceId ? content.items.get(pattern.sourceId)?.item.lesson : undefined
  return markdownOf(value, lang)
}

const markdownOf = (value: Localized<string | string[]> | undefined, lang: Lang) => {
  const text = value && localize(value, lang)
  return Array.isArray(text) ? text.join("\n") : text
}

/** A problem that may go on the path */
interface Candidate {
  url: string
  title: string
  level: string
  /** Its step on its variant's ladder, from data/ */
  role?: PracticeRole
  /** Listed in data/ (picked before the user's own) */
  fromData: boolean
}

/** Easiest first, keeping the given order within a level */
const byLevel = <T extends { level: string }>(list: T[]) =>
  list
    .map((p, i) => ({ p, i }))
    .sort((a, b) => levelRank(a.p.level) - levelRank(b.p.level) || a.i - b.i)
    .map(({ p }) => p)

/**
 * A variant's ladder: each step takes the problem data/ gives that role, else the easiest
 * left, data/'s problems before the user's (in the order added), so adding a problem only
 * fills an empty step and never swaps the picks
 */
function ladderPicks(candidates: Candidate[]): { role: PracticeRole; pick: Candidate }[] {
  const steps = new Map<PracticeRole, Candidate>()
  const used = new Set<Candidate>()
  for (const role of LADDER_ROLES) {
    const pick = candidates.find((c) => c.role === role && !used.has(c))
    if (pick) {
      steps.set(role, pick)
      used.add(pick)
    }
  }
  const rest = [
    ...byLevel(candidates.filter((c) => c.fromData && !used.has(c))),
    ...candidates.filter((c) => !c.fromData && !used.has(c)),
  ]
  for (const role of LADDER_ROLES) {
    const pick = steps.has(role) ? undefined : rest.shift()
    if (pick) steps.set(role, pick)
  }
  return LADDER_ROLES.flatMap((role) => {
    const pick = steps.get(role)
    return pick ? [{ role, pick }] : []
  })
}

export function patternLesson(
  content: Content,
  nb: Notebook,
  pattern: Pattern,
  lang: Lang
): Lesson {
  const entry = pattern.sourceId ? content.items.get(pattern.sourceId) : undefined
  const samples = samplesFrom(content)
  const { notes } = patternSuggestions(content, nb, pattern, lang)

  const checkpoints = CHECKPOINTS.map((key): CheckpointState => ({
    key,
    done: ownText(pattern, key, samples).length > 0,
    note: notes.find((n) => n.key === key),
    guide: markdownOf(entry?.item.guide?.[key], lang),
  }))

  const practiceOf = (
    p: Candidate,
    role: PracticeRole,
    variant: PracticeProblem["variant"],
    core: boolean
  ): PracticeProblem => {
    const id = problemIdFor(p.url)
    const attempts = attemptsOf(nb, id)
    return {
      role,
      id,
      url: p.url,
      title: p.title,
      level: p.level.toLowerCase(),
      linked: Boolean(getLive(nb.problems, id)?.patternIds.includes(pattern.id)),
      last: attempts.at(-1)?.outcome,
      done: role === "guided" ? attempts.length > 0 : attempts.some((a) => a.outcome === "alone"),
      variant,
      core,
    }
  }

  // data/'s problems, by their id in the notebook
  const dataProblems = new Map<string, Candidate & { variant: string | undefined }>()
  if (entry) {
    const items = entry.item.problems ?? []
    suggestedProblems(entry.item, lang).forEach((p, i) => {
      const id = problemIdFor(p.url)
      const source = items[i]
      if (dataProblems.has(id)) return
      dataProblems.set(id, {
        ...p,
        role: source?.role && LADDER_ROLE[source.role],
        variant: source?.variant,
        fromData: true,
      })
    })
  }

  const practice: PracticeProblem[] = []
  const ladders: Ladder[] = []
  const variants = entry?.item.variants ?? []

  if (variants.length) {
    const byVariant = variantProblems(nb, pattern, samples)
    const coverage = variantCoverage(nb, pattern, samples)
    for (const v of variants) {
      const core = v.core !== false
      const variant = { id: v.id, title: localize(v.title, lang) }
      const candidates = (byVariant.get(v.id) ?? []).flatMap((id): Candidate[] => {
        const data = dataProblems.get(id)
        // data/'s role belongs to the ladder data/ puts it on, not one the user moved it to
        if (data) return [{ ...data, role: data.variant === v.id ? data.role : undefined }]
        const own = getLive(nb.problems, id)
        return own ? [{ url: own.url, title: own.title, level: own.level, fromData: false }] : []
      })
      const start = practice.length
      const problems = ladderPicks(candidates).map(({ role, pick }) =>
        practiceOf(pick, role, variant, core)
      )
      practice.push(...problems)
      const seen = v.see ? content.items.get(v.see) : undefined
      ladders.push({
        ...variant,
        signal: localize(v.signal, lang),
        twist: localize(v.twist, lang),
        core,
        see:
          v.see && seen
            ? {
                itemId: v.see,
                patternId: patternIdFor(v.see),
                title: localize(seen.item.title, lang),
              }
            : undefined,
        start,
        problems,
        covered: coverage.find((c) => c.id === v.id)?.covered ?? false,
      })
    }
  } else {
    // The easiest suggested problems, in the order data/ gives within a level. The pattern's
    // own problems only fill in when data/ has too few, so adding a problem never swaps the picks.
    const picks: Candidate[] = []
    const seen = new Set<string>()
    const own = problemsOf(nb, pattern.id).map((p): Candidate => ({
      url: p.url,
      title: p.title,
      level: p.level,
      fromData: false,
    }))
    for (const p of [...byLevel([...dataProblems.values()]), ...own]) {
      const id = problemIdFor(p.url)
      if (seen.has(id) || picks.length === PRACTICE_ROLES.length) continue
      seen.add(id)
      picks.push(p)
    }
    practice.push(...picks.map((p, i) => practiceOf(p, PRACTICE_ROLES[i]!, undefined, true)))
  }

  return {
    explain: explainText(content, pattern, lang),
    checkpoints,
    pitfalls: notes.find((n) => n.key === "pitfalls"),
    pitfallsGuide: markdownOf(entry?.item.guide?.pitfalls, lang),
    quiz: (entry?.item.quiz ?? []).map((q) => ({
      question: localize(q.question, lang),
      options: q.options.map((o) => localize(o, lang)),
      answer: q.answer,
      why: localize(q.why, lang),
    })),
    practice,
    ladders,
  }
}

/** A step of the path: understanding, a checkpoint, or a practice problem by its index */
export type LessonStep = "explain" | Checkpoint | number

/** The first problem not done, skipping the optional example once one of the others was tried */
function nextIn(problems: PracticeProblem[], start: number): number | undefined {
  const started = problems.some((p) => p.role !== "guided" && p.last)
  const index = problems.findIndex((p) => !p.done && !(p.role === "guided" && started))
  return index >= 0 ? start + index : undefined
}

/**
 * The step to do next: understanding comes first, until any checkpoint holds words of the
 * user's own; then the first checkpoint not done; then the first problem not done, skipping
 * the optional example once solving began. With variants: the first core variant not covered
 * yet comes first, then what is left on the other core ladders; the extra ones never are Next.
 */
export function nextLessonStep(lesson: Lesson): LessonStep | undefined {
  if (!lesson.checkpoints.some((c) => c.done)) return "explain"
  const checkpoint = lesson.checkpoints.find((c) => !c.done)
  if (checkpoint) return checkpoint.key
  if (!lesson.ladders.length) return nextIn(lesson.practice, 0)
  const core = lesson.ladders.filter((l) => l.core)
  for (const ladder of [...core.filter((l) => !l.covered), ...core.filter((l) => l.covered)]) {
    const index = nextIn(ladder.problems, ladder.start)
    if (index !== undefined) return index
  }
  return undefined
}
