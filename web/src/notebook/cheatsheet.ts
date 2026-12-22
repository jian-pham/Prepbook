import type { Content } from "@/content/load"
import type { Lang } from "@/i18n/languages"
import {
  ownText,
  patternStatus,
  patternsOf,
  phasesOf,
  type Level,
  type SampleTexts,
} from "@/notebook/logic"
import type { Notebook, Pattern, Phase, Topic, TopicKind } from "@/notebook/schema"
import { itemSuggestion } from "@/notebook/suggestions"
import { CODE_SECTIONS, SECTION_TEMPLATES } from "@/notebook/templates"

// The one-page cheat sheet of a topic: per pattern, in roadmap order, the few sections worth
// rereading just before an interview. The user's own words come first; a section they have not
// written in their own words shows the sample text from data/, marked as such.

/**
 * The sections a cheat sheet shows, by topic kind. DSA keeps what is reread before an
 * interview (signals, template, pitfalls); the other kinds keep their whole section template,
 * which is short already.
 */
export const CHEATSHEET_SECTIONS: Record<TopicKind, readonly string[]> = {
  dsa: ["recognition", "template", "pitfalls"],
  concept: SECTION_TEMPLATES.concept,
  design: SECTION_TEMPLATES.design,
  story: SECTION_TEMPLATES.story,
}

export interface CheatSection {
  key: string
  /** Markdown */
  text: string
  /** The sample text from data/: nothing of the user's own in this section yet */
  sample: boolean
  /** Code (the template): shown as a code block */
  code: boolean
}

export interface CheatPattern {
  pattern: Pattern
  level: Level
  /** Only the sections that have something to show, in CHEATSHEET_SECTIONS order */
  sections: CheatSection[]
}

export interface CheatPhase {
  /** null: the patterns in no phase */
  phase: Phase | null
  patterns: CheatPattern[]
}

export interface CheatSheet {
  /** Phases with a pattern shown, in roadmap order */
  phases: CheatPhase[]
  /** Patterns shown */
  shown: number
  /** Patterns in the topic */
  total: number
}

/** The sample note data/ gives a pattern's section, in the language asked ("" when none) */
export type SampleNote = (pattern: Pattern, key: string) => string

export const NO_SAMPLE_NOTES: SampleNote = () => ""

/** Sample notes from the data/ item each pattern was made from, for a topic of this kind */
export function sampleNotesFrom(content: Content, kind: TopicKind, lang: Lang): SampleNote {
  return (pattern, key) => {
    const entry = pattern.sourceId ? content.items.get(pattern.sourceId) : undefined
    if (!entry) return ""
    return itemSuggestion(entry.item, kind, lang).notes.find((n) => n.key === key)?.text ?? ""
  }
}

/** The user's own words; else the sample (data/'s in the current language, else the copy kept) */
export function cheatSection(
  pattern: Pattern,
  key: string,
  samples: SampleTexts,
  sampleNote: SampleNote
): CheatSection | null {
  const code = CODE_SECTIONS.has(key)
  const own = ownText(pattern, key, samples)
  if (own) return { key, text: own, sample: false, code }
  const sample = sampleNote(pattern, key).trim() || (pattern.sections[key] ?? "").trim()
  return sample ? { key, text: sample, sample: true, code } : null
}

export interface CheatSheetInput {
  nb: Notebook
  topic: Topic
  now: number
  samples: SampleTexts
  sampleNote: SampleNote
  /** Only patterns the user has started (level "Learning" or better) */
  startedOnly: boolean
}

export function cheatSheet({
  nb,
  topic,
  now,
  samples,
  sampleNote,
  startedOnly,
}: CheatSheetInput): CheatSheet {
  const keys = CHEATSHEET_SECTIONS[topic.kind]
  const groups: (Phase | null)[] = [...phasesOf(nb, topic.id), null]
  let shown = 0
  let total = 0
  const phases: CheatPhase[] = []
  for (const phase of groups) {
    const patterns: CheatPattern[] = []
    for (const pattern of patternsOf(nb, topic.id, phase?.id ?? null)) {
      total++
      const { level } = patternStatus(nb, pattern, now, samples)
      if (startedOnly && level === 0) continue
      const sections = keys
        .map((key) => cheatSection(pattern, key, samples, sampleNote))
        .filter((s): s is CheatSection => s !== null)
      patterns.push({ pattern, level, sections })
    }
    shown += patterns.length
    if (patterns.length) phases.push({ phase, patterns })
  }
  return { phases, shown, total }
}

/** The text of a section as Markdown: a template typed without a fence still reads as code */
export function sectionMarkdown(section: CheatSection): string {
  if (!section.code || /^\s*```/m.test(section.text)) return section.text
  return `\`\`\`\n${section.text}\n\`\`\``
}

/** The words the Markdown copy needs, in the user's language */
export interface CheatSheetLabels {
  title: string
  noPhase: string
  sample: string
  level: (level: Level) => string
  section: (key: string) => string
}

/** The cheat sheet as one Markdown document, to paste into another notes app */
export function cheatSheetMarkdown(sheet: CheatSheet, labels: CheatSheetLabels): string {
  const out: string[] = [`# ${labels.title}`]
  for (const { phase, patterns } of sheet.phases) {
    out.push(`## ${phase ? phase.name : labels.noPhase}`)
    for (const { pattern, level, sections } of patterns) {
      out.push(`### ${pattern.name} · ${labels.level(level)}`)
      for (const section of sections) {
        const mark = section.sample ? ` _(${labels.sample})_` : ""
        out.push(`**${labels.section(section.key)}**${mark}`, sectionMarkdown(section))
      }
    }
  }
  return `${out.join("\n\n")}\n`
}
