import { describe, expect, it } from "vitest"
import { parseQuizBlock } from "@/components/common/markdown-blocks"
import { parseParsons } from "@/components/pattern/parsons"
import { buildContent, dataFiles } from "@/content/load"
import { localize } from "@/content/localize"
import type { Item } from "@/content/schema"
import { DEFAULT_TOPICS } from "@/notebook/templates"
import { prepareBlock } from "@/viz/block"

// The lesson standard of web/data/README.md ("Khuôn: lý thuyết rồi thực hành"), checked on every
// DSA lesson: both parts, the fixed section ids, a heading per variant, and interactive blocks
// that actually run. Problems are collected per lesson so one run lists everything to fix.

const content = buildContent(dataFiles)
const dsa = content.modules.find((m) => m.id === "dsa")
const items = (dsa?.phases ?? []).flatMap((p) => p.items)

const THEORY = ["problem", "idea", "algorithm", "correctness", "complexity"]
const THEORY_END = ["recognition", "pitfalls", "self-check"]
const PRACTICE = ["worked-example", "template-drill", "references"]

/** Items with no problems teach theory only: no variants, worked example or template drill */
const isTheoryOnly = (item: Item) => !(item.problems ?? []).length

const lessonOf = (item: Item) => {
  const lesson = item.lesson
  if (!lesson) return undefined
  const text = localize(lesson, "vi")
  return Array.isArray(text) ? text.join("\n") : text
}

/** `{#id}` of every heading outside fenced code, with its level */
function headings(text: string) {
  const found: { level: number; id: string }[] = []
  let fenced = false
  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) fenced = !fenced
    if (fenced) continue
    const match = line.match(/^(#{1,6})\s.*\{#([a-z0-9-]+)\}\s*$/)
    if (match) found.push({ level: match[1]!.length, id: match[2]! })
  }
  return found
}

/** Fenced blocks by language: ```viz, ```quiz, ```parsons */
function blocks(text: string) {
  const found: { lang: string; source: string }[] = []
  let current: { lang: string; lines: string[] } | null = null
  for (const line of text.split("\n")) {
    if (current) {
      if (/^```\s*$/.test(line)) {
        found.push({ lang: current.lang, source: current.lines.join("\n") })
        current = null
      } else current.lines.push(line)
    } else {
      const open = line.match(/^```(\w[\w-]*)\s*$/)
      if (open) current = { lang: open[1]!, lines: [] }
    }
  }
  return found
}

function lessonProblems(item: Item): string[] {
  const text = lessonOf(item)
  if (!text) return ["no lesson file"]
  const problems: string[] = []
  const ids = headings(text)
  const has = (id: string) => ids.some((h) => h.id === id)
  for (const part of ["theory", "practice"])
    if (!ids.some((h) => h.level === 1 && h.id === part))
      problems.push(`no "# ... {#${part}}" part`)
  const theoryOnly = isTheoryOnly(item)
  const required = theoryOnly
    ? [...THEORY_END, "references"]
    : [...THEORY, "variants", ...THEORY_END, ...PRACTICE]
  for (const id of required) if (!has(id)) problems.push(`no section {#${id}}`)
  for (const variant of item.variants ?? [])
    if (!has(variant.id)) problems.push(`variant "${variant.id}" has no heading {#${variant.id}}`)

  for (const block of blocks(text)) {
    if (block.lang === "viz") {
      const ready = prepareBlock(block.source)
      if (!ready.ok)
        problems.push(
          `viz block does not run: ${JSON.stringify(ready.problem)} in\n${block.source}`
        )
    } else if (block.lang === "quiz") {
      const quiz = parseQuizBlock(block.source)
      if (!quiz.ok) problems.push(`quiz block: ${JSON.stringify(quiz.error)}`)
    } else if (block.lang === "parsons") {
      const parsons = parseParsons(block.source)
      if (!parsons.ok) problems.push(`parsons block: ${JSON.stringify(parsons.error)}`)
    }
  }
  const langs = blocks(text).map((b) => b.lang)
  if (!langs.includes("quiz")) problems.push("no quiz block in Tự kiểm tra")
  if (!theoryOnly && !langs.includes("parsons")) problems.push("no parsons block in Luyện template")
  return problems
}

function dataProblems(item: Item): string[] {
  const problems: string[] = []
  const list = item.problems ?? []
  if (!list.length) return problems
  if (!item.variants?.length) problems.push("problems but no variants")
  for (const variant of item.variants ?? []) {
    if (variant.core === false) continue
    const count = list.filter((p) => p.variant === variant.id).length
    if (!count) problems.push(`core variant "${variant.id}" has no problem`)
  }
  const untagged = list.filter((p) => !p.variant).length
  if (item.variants?.length && untagged) problems.push(`${untagged} problem(s) without a variant`)
  if (item.priority === "must" || item.priority === "important") {
    const missing = list.filter((p) => !p.brief).map((p) => localize(p.title, "en"))
    if (missing.length) problems.push(`no brief: ${missing.join(", ")}`)
  }
  return problems
}

// Practice sets (CSES, Codeforces...) have no lesson and need none
const taught = items.filter((item) => item.lesson || item.notes)

describe("DSA lessons follow the lesson standard", () => {
  it("has DSA items to check", () => {
    expect(taught.length).toBeGreaterThan(40)
  })

  it.each(taught.map((item) => [item.id, item] as const))("%s", (_id, item) => {
    expect([...lessonProblems(item), ...dataProblems(item)]).toEqual([])
  })
})

// The other topic kinds ("Khuôn cho các chủ đề khác DSA" in web/data/README.md): every lesson
// written so far follows its kind's sections. Items without a lesson yet are not failures here.
const SECTIONS_BY_KIND: Record<string, string[]> = {
  concept: [
    "concept",
    "mechanism",
    "when",
    "tradeoffs",
    "pitfalls",
    "interview",
    "self-check",
    "worked-example",
    "exercises",
    "references",
  ],
  design: [
    "requirements",
    "estimates",
    "design",
    "deep-dive",
    "tradeoffs",
    "pitfalls",
    "interview",
    "self-check",
    "design-exercise",
    "references",
  ],
  story: [
    "assess",
    "structure",
    "sample",
    "pitfalls",
    "follow-ups",
    "self-check",
    "your-story",
    "references",
  ],
}

function otherLessonProblems(item: Item, kind: string): string[] {
  const text = lessonOf(item)
  if (!text) return []
  const problems: string[] = []
  const ids = headings(text)
  for (const part of ["theory", "practice"])
    if (!ids.some((h) => h.level === 1 && h.id === part))
      problems.push(`no "# ... {#${part}}" part`)
  for (const id of SECTIONS_BY_KIND[kind] ?? [])
    if (!ids.some((h) => h.id === id)) problems.push(`no section {#${id}}`)
  for (const block of blocks(text)) {
    if (block.lang === "quiz") {
      const quiz = parseQuizBlock(block.source)
      if (!quiz.ok) problems.push(`quiz block: ${JSON.stringify(quiz.error)}`)
    } else if (block.lang === "viz") {
      const ready = prepareBlock(block.source)
      if (!ready.ok) problems.push(`viz block does not run: ${JSON.stringify(ready.problem)}`)
    } else if (block.lang === "parsons") {
      const parsons = parseParsons(block.source)
      if (!parsons.ok) problems.push(`parsons block: ${JSON.stringify(parsons.error)}`)
    }
  }
  if (!blocks(text).some((b) => b.lang === "quiz")) problems.push("no quiz block in Tự kiểm tra")
  return problems
}

const others = content.modules
  .filter((m) => m.id !== "dsa")
  .flatMap((m) => {
    const kind = DEFAULT_TOPICS.find((t) => t.id === m.topicId)?.kind ?? "concept"
    return m.phases.flatMap((p) => p.items.map((item) => ({ module: m.id, kind, item })))
  })
  .filter(({ item }) => item.lesson)

describe("lessons of the other topics follow their kind's standard", () => {
  // One test for all, so it also runs while no lesson is written yet; the diff names each one
  it("every lesson written so far", () => {
    const failing = Object.fromEntries(
      others
        .map((o) => [`${o.module}/${o.item.id}`, otherLessonProblems(o.item, o.kind)] as const)
        .filter(([, problems]) => problems.length > 0)
    )
    expect(failing).toEqual({})
  })
})
