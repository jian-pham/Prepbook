import { z } from "zod"
import { LANG_CODES } from "@/i18n/languages"
import { DEFAULT_TOPICS, SECTION_TEMPLATES } from "@/notebook/templates"

// Shape of the files in data/ (documented for authors in data/README.md).
// Objects are strict, so a misspelt field ("resource") is reported instead of silently ignored.

/** A plain value shared by every language, or one value per language: { "vi": ..., "en": ... } */
const localized = <T extends z.ZodType>(inner: T) =>
  z.union([
    inner,
    z
      .partialRecord(z.enum(LANG_CODES), inner)
      .refine((value) => Object.keys(value).length > 0, "needs at least one language"),
  ])

const httpUrl = z.url({ protocol: /^https?$/, message: "must be an http(s) URL" })

const Text = localized(z.string())

/** Lowercase kebab-case: "p1-twoptr", "java-collections" */
export const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/**
 * Patterns and phases made from a suggestion keep its id (pt_<id>, ph_<id>) in the notebook:
 * renaming one breaks the link to what the user already added.
 */
const Id = z.string().regex(KEBAB, "must be lowercase kebab-case, e.g. java-collections")

/** A problem's place on its variant's ladder: the worked example, solve alone, the harder one */
export const PROBLEM_ROLES = ["example", "solo", "challenge"] as const

const Problem = z.strictObject({
  title: Text,
  url: httpUrl,
  level: z.string().optional(),
  guides: z.array(z.strictObject({ title: Text.optional(), url: httpUrl })).optional(),
  /** Id of the item's variant this problem trains; the loader checks it exists */
  variant: z.string().optional(),
  /** Its step on the variant's ladder; without one, the ladder orders by level */
  role: z.enum(PROBLEM_ROLES).optional(),
  /**
   * The statement restated in 1–2 sentences, in our own words (never copied), naming the
   * signals but not the pattern: what "guess the pattern" shows instead of the title
   */
  brief: Text.optional(),
})

/**
 * A sub-type of a pattern (Sliding Window: fixed size, longest, shortest...). Its problems
 * point to it with `variant`; its part of the lesson is the heading with the same id
 * (`### Shortest window {#shortest}`).
 */
const Variant = z.strictObject({
  /** Unique inside the item */
  id: Id,
  title: Text,
  /** Words in a statement that point to this variant */
  signal: Text.optional(),
  /** What changes from the pattern's base template */
  twist: Text.optional(),
  /** Counts towards "Got it" (default true); false: extra practice, taught in depth elsewhere */
  core: z.boolean().optional(),
  /** The item that teaches this variant in depth */
  see: Id.optional(),
  /** Animation scene id (web/src/viz/scenes) */
  scene: z.string().optional(),
})

export const RESOURCE_TYPES = [
  "article",
  "video",
  "course",
  "docs",
  "book",
  "visual",
  "practice",
] as const

const Resource = z.strictObject({
  type: z.enum(RESOURCE_TYPES),
  title: Text,
  url: httpUrl,
})

/** Every note section of every topic kind; the loader checks they fit the module's topic */
export const NOTE_KEYS = [...new Set(Object.values(SECTION_TEMPLATES).flat())] as [
  string,
  ...string[],
]

/** Markdown: one string, or one string per line */
const NoteText = localized(z.union([z.string(), z.array(z.string())]))

/** How much an interview leans on an item: must know, important, or only if time allows */
export const PRIORITIES = ["must", "important", "optional"] as const

export const ItemSchema = z.strictObject({
  id: Id,
  title: Text,
  /** Interview priority; drives the star on the roadmap and what Today offers first */
  priority: z.enum(PRIORITIES).optional(),
  /** Items to learn first (ids in data/, any module); the loader checks they exist */
  requires: z.array(Id).optional(),
  /** Rough minutes to reach "Got it": the lesson plus the practice problems */
  minutes: z.number().int().positive().optional(),
  /** Sub-types of the pattern, in teaching order; problems name theirs with `variant` */
  variants: z.array(Variant).optional(),
  problems: z.array(Problem).optional(),
  resources: z.array(Resource).optional(),
  /**
   * A beginner's explanation, read before the notes: plain words, a worked example traced
   * step by step, why it works. Shown on the pattern page, never copied into the notebook.
   * Written in data/<module>/lessons/<id>.<lang>.md, never in the JSON: the loader fills this
   * field from those files (Markdown, one text per language) and rejects an item that sets it.
   */
  lesson: Text.optional(),
  /**
   * A clear explanation for each step of the learning path (Recognition, Idea, Template...):
   * tables, side-by-side comparisons, line-by-line code. Shown in that step, never copied.
   */
  guide: z.partialRecord(z.enum(NOTE_KEYS), NoteText).optional(),
  /** Multiple-choice questions to practise recognising the pattern, answered in the app */
  quiz: z
    .array(
      z
        .strictObject({
          question: Text,
          options: z.array(Text).min(2),
          /** Index of the right option */
          answer: z.number().int().min(0),
          /** Why that option is right, shown once the user has picked */
          why: Text,
        })
        .refine((q) => q.answer < q.options.length, "answer must be the index of an option")
    )
    .optional(),
  /** Sample text for the pattern's note sections, copied in when the pattern is added */
  notes: z.partialRecord(z.enum(NOTE_KEYS), NoteText).optional(),
})

export const PhaseSchema = z.strictObject({
  id: Id,
  name: Text,
  items: z.array(ItemSchema),
})

const TOPIC_IDS = DEFAULT_TOPICS.map((t) => t.id)

export const ModuleSchema = z.strictObject({
  /** The topic whose page offers this module: a default topic, since their ids never change */
  topic: z.string().refine((id) => TOPIC_IDS.includes(id), {
    message: `must be one of ${TOPIC_IDS.join(", ")}`,
  }),
  title: Text,
})

export type Localized<T> = T | Partial<Record<(typeof LANG_CODES)[number], T>>
export type Item = z.infer<typeof ItemSchema>
export type Phase = z.infer<typeof PhaseSchema>
export type ModuleMeta = z.infer<typeof ModuleSchema>
export type Problem = z.infer<typeof Problem>
export type Resource = z.infer<typeof Resource>
export type NoteText = z.infer<typeof NoteText>
export type ResourceType = (typeof RESOURCE_TYPES)[number]
export type Priority = (typeof PRIORITIES)[number]
export type Variant = z.infer<typeof Variant>
export type ProblemRole = (typeof PROBLEM_ROLES)[number]
