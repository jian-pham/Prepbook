import { z } from "zod"
import {
  KEBAB,
  ModuleSchema,
  PhaseSchema,
  type Item,
  type Localized,
  type Phase,
} from "@/content/schema"
import { LANG_CODES, type Lang } from "@/i18n/languages"
import { DEFAULT_TOPICS, SECTION_TEMPLATES } from "@/notebook/templates"

// The suggestions in data/: one folder per module, bundled at build time and checked against
// the schema and the naming rules in data/README.md. Editing a file there shows up at once
// under `npm run dev`; start.sh rebuilds on every start.

export const MODULE_FILE = "module.json"

/** "01-basic-data-structures.json": a two-digit order, then lowercase kebab-case */
const PHASE_FILE = /^(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.json$/

/** A module's lessons sit in this folder, one Markdown file per item and language */
export const LESSON_DIR = "lessons"

/** "p1-window.vi.md": the item id, then a language code */
const LESSON_FILE = new RegExp(`^(${KEBAB.source.slice(1, -1)})\\.(${LANG_CODES.join("|")})\\.md$`)

/**
 * A module's comparison pages sit in this folder: two or more items that are easy to confuse,
 * side by side. One Markdown file per page and language, opened with a front block.
 */
export const COMPARE_DIR = "compare"

/** "sliding-window-vs-prefix-sum.vi.md": the page id, then a language code (like a lesson) */
const COMPARE_FILE = LESSON_FILE

/** The front block a comparison page opens with, also shown in its error messages */
const FRONT_EXAMPLE = "---\nitems: p1-window, p1-prefix\n---"
const FRONT_FENCE = "---"
const FRONT_FIELDS = ["items"] as const

/** A byte order mark, which some editors put at the start of a file */
const BOM = String.fromCharCode(0xfeff)

/** Whatever the editor saved: no byte order mark, \n line ends, no final newline */
const cleanText = (raw: string) =>
  (raw.startsWith(BOM) ? raw.slice(BOM.length) : raw).replace(/\r\n?/g, "\n").replace(/\n$/, "")

const isMarkdown = (path: string) => path.endsWith(".md")

export interface Module {
  /** The folder name, e.g. "dsa" */
  id: string
  /** The topic whose page offers it */
  topicId: string
  title: Localized<string>
  /** In file-name order */
  phases: Phase[]
}

export interface ItemEntry {
  item: Item
  phase: Phase
  module: Module
}

/** A page comparing items that are easy to confuse: data/<module>/compare/<id>.<lang>.md */
export interface Compare {
  /** The file name before the language, e.g. "sliding-window-vs-prefix-sum" */
  id: string
  /** The module whose folder holds it: the page belongs to that module's topic */
  module: Module
  /** Ids of the items compared, two or more, in front-block order */
  items: string[]
  /** The Markdown after the front block, one text per language */
  text: Partial<Record<Lang, string>>
}

export interface Content {
  /** In folder-name order */
  modules: Module[]
  /** item id -> the item, its phase and its module */
  items: Map<string, ItemEntry>
  /** compare id -> the page; ids are unique across modules, ordered by module then id */
  compares: Map<string, Compare>
}

export class ContentError extends Error {
  readonly file: string
  constructor(file: string, message: string) {
    super(`${file}: ${message}`)
    this.name = "ContentError"
    this.file = file
  }
}

export type LoadResult = { ok: true; content: Content } | { ok: false; error: ContentError }

const bundledJson = import.meta.glob<unknown>("../../data/**/*.json", {
  eager: true,
  import: "default",
})

// Lessons, as text. Every .md is taken (README.md is for authors) so a misplaced one is reported
const bundledMarkdown = import.meta.glob<string>(["../../data/**/*.md", "!../../data/README.md"], {
  eager: true,
  query: "?raw",
  import: "default",
})

const underData = (path: string) => path.replace(/^(\.\.\/)+data\//, "")

/**
 * path under data/ -> parsed JSON, or the text of a Markdown file:
 * "dsa/module.json" -> {...}, "dsa/lessons/p1-window.vi.md" -> "## Sliding Window là gì?..."
 */
export const dataFiles = new Map<string, unknown>([
  ...Object.entries(bundledJson).map(([path, json]): [string, unknown] => [underData(path), json]),
  ...Object.entries(bundledMarkdown).map(([path, text]): [string, unknown] => [
    underData(path),
    text,
  ]),
])

function parse<T extends z.ZodType>(schema: T, file: string, json: unknown): z.infer<T> {
  if (json === undefined) throw new ContentError(file, "file not found")
  const result = schema.safeParse(json)
  if (!result.success) throw new ContentError(file, `\n${z.prettifyError(result.error)}`)
  return result.data
}

/** module folder -> its phase file names, sorted; checks where each file sits and its name */
function moduleFolders(paths: Iterable<string>): Map<string, string[]> {
  const folders = new Map<string, string[]>()
  for (const path of paths) {
    const [dir, name, ...rest] = path.split("/")
    if (!dir || !name || rest.length)
      throw new ContentError(path, "must sit directly in a module folder: data/<module>/<file>")
    if (!KEBAB.test(dir))
      throw new ContentError(path, `module folder "${dir}" must be lowercase kebab-case`)
    const names = folders.get(dir) ?? []
    if (name !== MODULE_FILE) {
      if (!PHASE_FILE.test(name))
        throw new ContentError(path, `phase files are named like "01-basic-data-structures.json"`)
      const order = name.slice(0, 2)
      const clash = names.find((other) => other.slice(0, 2) === order)
      if (clash) throw new ContentError(path, `order ${order} is already used by ${clash}`)
      names.push(name)
    }
    folders.set(dir, names)
  }
  for (const names of folders.values()) names.sort()
  return folders
}

/** Id of the first item in a phase file that still writes its lesson in the JSON */
function lessonInJson(json: unknown): string | undefined {
  const items = (json as { items?: unknown } | null | undefined)?.items
  if (!Array.isArray(items)) return undefined
  const item = (items as unknown[]).find(
    (i): i is { id?: unknown } => typeof i === "object" && i !== null && "lesson" in i
  )
  return item ? String(item.id) : undefined
}

/**
 * Reads data/<module>/lessons/<item id>.<lang>.md into the item's `lesson`, one text per
 * language, so every reader of `item.lesson` gets the Markdown as before
 */
function readLessons(
  files: Map<string, unknown>,
  paths: string[],
  items: Map<string, ItemEntry>
): void {
  const lessons = new Map<Item, Partial<Record<Lang, string>>>()
  for (const path of [...paths].sort()) {
    const [dir, folder, name, ...rest] = path.split("/")
    const match = name?.match(LESSON_FILE)
    if (!dir || folder !== LESSON_DIR || !match || rest.length)
      throw new ContentError(
        path,
        `a lesson sits in data/<module>/${LESSON_DIR}/ and is named "<item id>.<language>.md" (language: ${LANG_CODES.join(", ")}), e.g. dsa/${LESSON_DIR}/p1-window.vi.md`
      )
    const id = match[1] ?? ""
    const lang = match[2] as Lang
    const entry = items.get(id)
    if (!entry) throw new ContentError(path, `"${id}" is not an item in data/`)
    if (entry.module.id !== dir)
      throw new ContentError(
        path,
        `item "${id}" belongs to the ${entry.module.id} module: move this file to ${entry.module.id}/${LESSON_DIR}/`
      )
    const raw = files.get(path)
    if (typeof raw !== "string") throw new ContentError(path, "must be Markdown text")
    const text = cleanText(raw)
    if (!text.trim()) throw new ContentError(path, "the lesson is empty")
    lessons.set(entry.item, { ...lessons.get(entry.item), [lang]: text })
  }
  // The item objects are shared with module.phases, so both see the lesson
  for (const [item, lesson] of lessons) item.lesson = lesson
}

/** Is this file under a module's compare/ folder (named well or not) */
const inCompareDir = (path: string) => path.split("/")[1] === COMPARE_DIR

/**
 * Splits a comparison page into its front block ("---", "items: a, b", "---") and the
 * Markdown after it. Checks the block's shape, not whether the items exist.
 */
function readFront(path: string, text: string): { items: string[]; body: string } {
  const lines = text.split("\n")
  const fail = (message: string) =>
    new ContentError(path, `${message}; a comparison page starts with:\n${FRONT_EXAMPLE}`)
  if (lines[0]?.trim() !== FRONT_FENCE) throw fail(`line 1 must be "${FRONT_FENCE}"`)
  const end = lines.findIndex((line, i) => i > 0 && line.trim() === FRONT_FENCE)
  if (end < 0) throw fail(`the front block has no closing "${FRONT_FENCE}"`)
  let items: string[] | undefined
  for (const [i, raw] of lines.slice(1, end).entries()) {
    const line = raw.trim()
    if (!line) continue
    const at = `line ${i + 2}`
    const field = line.match(/^([^:]+):(.*)$/)
    if (!field) throw fail(`${at}: a front block line is "<field>: <value>"`)
    const key = (field[1] ?? "").trim()
    if (!(FRONT_FIELDS as readonly string[]).includes(key))
      throw fail(`${at}: "${key}" is not a front block field (${FRONT_FIELDS.join(", ")})`)
    if (items) throw fail(`${at}: "items" is given twice`)
    items = (field[2] ?? "").split(",").map((id) => id.trim())
  }
  if (!items) throw fail(`the front block has no "items" line`)
  const ids = items
  const bad = ids.find((id) => !KEBAB.test(id))
  if (bad !== undefined)
    throw fail(`items: "${bad}" is not an item id (lowercase kebab-case, comma-separated)`)
  const twice = ids.find((id, i) => ids.indexOf(id) !== i)
  if (twice) throw fail(`items: "${twice}" is listed twice`)
  if (ids.length < 2) throw fail("items: a comparison needs at least two items")
  const body = lines
    .slice(end + 1)
    .join("\n")
    .replace(/^\s*\n/, "")
  if (!body.trim()) throw new ContentError(path, "the page has no text after the front block")
  return { items: ids, body }
}

/**
 * Reads data/<module>/compare/<id>.<lang>.md: the front block names the items compared (any
 * module), the rest is the page. The languages of one page must compare the same items.
 */
function readCompares(
  files: Map<string, unknown>,
  paths: string[],
  modules: Module[],
  items: Map<string, ItemEntry>
): Map<string, Compare> {
  const compares = new Map<string, Compare>()
  const firstFile = new Map<string, string>()
  for (const path of [...paths].sort()) {
    const [dir, folder, name, ...rest] = path.split("/")
    const match = name?.match(COMPARE_FILE)
    if (!dir || folder !== COMPARE_DIR || !match || rest.length)
      throw new ContentError(
        path,
        `a comparison page sits in data/<module>/${COMPARE_DIR}/ and is named "<id>.<language>.md" (id: lowercase kebab-case; language: ${LANG_CODES.join(", ")}), e.g. dsa/${COMPARE_DIR}/sliding-window-vs-prefix-sum.vi.md`
      )
    const id = match[1] ?? ""
    const lang = match[2] as Lang
    const module = modules.find((m) => m.id === dir)
    if (!module)
      throw new ContentError(path, `"${dir}" is not a module: it has no ${dir}/${MODULE_FILE}`)
    const raw = files.get(path)
    if (typeof raw !== "string") throw new ContentError(path, "must be Markdown text")
    const front = readFront(path, cleanText(raw))
    const missing = front.items.find((itemId) => !items.has(itemId))
    if (missing) throw new ContentError(path, `items: "${missing}" is not an item in data/`)
    const known = compares.get(id)
    if (!known) {
      compares.set(id, { id, module, items: front.items, text: { [lang]: front.body } })
      firstFile.set(id, path)
      continue
    }
    const first = firstFile.get(id) ?? id
    // The route is #/compare/<id>, with no module in it
    if (known.module !== module)
      throw new ContentError(path, `compare id "${id}" is already used in ${first}`)
    if (known.items.join() !== front.items.join())
      throw new ContentError(
        path,
        `items: ${front.items.join(", ")} differs from ${first} (${known.items.join(", ")}); every language compares the same items`
      )
    known.text[lang] = front.body
  }
  return compares
}

/**
 * The topic a comparison page belongs to, read from the bundled file paths and the module's
 * module.json: the app shell works out its topic without the loaded content. undefined when
 * no such page exists.
 */
export function compareTopicId(
  id: string,
  files: Map<string, unknown> = dataFiles
): string | undefined {
  for (const path of files.keys()) {
    const [dir, folder, name, ...rest] = path.split("/")
    if (folder !== COMPARE_DIR || rest.length || name?.match(COMPARE_FILE)?.[1] !== id) continue
    const meta = ModuleSchema.safeParse(files.get(`${dir}/${MODULE_FILE}`))
    return meta.success ? meta.data.topic : undefined
  }
  return undefined
}

export function buildContent(files: Map<string, unknown>): Content {
  const paths = [...files.keys()]
  const folders = moduleFolders(paths.filter((path) => !isMarkdown(path)))
  const modules: Module[] = []
  const items = new Map<string, ItemEntry>()
  // Every id in data/ is unique: the notebook keeps them all in one place
  const owner = new Map<string, string>()
  const claim = (id: string, file: string) => {
    const first = owner.get(id)
    if (first) throw new ContentError(file, `id "${id}" is already used in ${first}`)
    owner.set(id, file)
  }
  // item id -> its place in data/: module order, then phase file order, then item order
  const position = new Map<string, number>()

  for (const [dir, names] of [...folders].sort(([a], [b]) => a.localeCompare(b))) {
    const metaFile = `${dir}/${MODULE_FILE}`
    const meta = parse(ModuleSchema, metaFile, files.get(metaFile))
    if (!names.length) throw new ContentError(metaFile, "the module has no phase files")
    const module: Module = { id: dir, topicId: meta.topic, title: meta.title, phases: [] }
    // Notes go into the sections of the topic's kind: a DSA pattern has no "tradeoffs"
    const kind = DEFAULT_TOPICS.find((t) => t.id === meta.topic)?.kind ?? "dsa"
    const sections: readonly string[] = SECTION_TEMPLATES[kind]
    for (const name of names) {
      const file = `${dir}/${name}`
      const moved = lessonInJson(files.get(file))
      if (moved)
        throw new ContentError(
          file,
          `item "${moved}": "lesson" is no longer written in the JSON: move its text to ${dir}/${LESSON_DIR}/${moved}.<language>.md, one Markdown file per language (e.g. ${moved}.vi.md)`
        )
      const phase = parse(PhaseSchema, file, files.get(file))
      claim(phase.id, file)
      for (const item of phase.items) {
        claim(item.id, file)
        const wrong = Object.keys(item.notes ?? {}).find((key) => !sections.includes(key))
        if (wrong)
          throw new ContentError(
            file,
            `item "${item.id}": notes.${wrong} is not a section of a ${kind} topic (${sections.join(", ")})`
          )
        items.set(item.id, { item, phase, module })
        position.set(item.id, position.size)
      }
      module.phases.push(phase)
    }
    modules.push(module)
  }

  const markdown = paths.filter((path) => isMarkdown(path))
  readLessons(
    files,
    markdown.filter((path) => !inCompareDir(path)),
    items
  )
  const compares = readCompares(files, markdown.filter(inCompareDir), modules, items)

  // Checked once every module is read, since an item may require one from another module.
  // Within a module a requirement comes earlier, so walking the roadmap in order to pick what
  // to learn next never waits on an item further down.
  for (const [id, { item, module }] of items) {
    const file = owner.get(id) ?? module.id
    for (const required of item.requires ?? []) {
      if (required === id) throw new ContentError(file, `item "${id}" requires itself`)
      const target = items.get(required)
      if (!target)
        throw new ContentError(
          file,
          `item "${id}": requires "${required}", which is not an item in data/`
        )
      if (target.module === module && (position.get(required) ?? 0) > (position.get(id) ?? 0))
        throw new ContentError(
          file,
          `item "${id}": requires "${required}", which comes later in the ${module.id} module; a requirement must come earlier (phase file order, then item order)`
        )
    }
    checkVariants(id, item, file, items)
  }

  return { modules, items, compares }
}

/**
 * A pattern's variants: ids unique inside the item, every problem's `variant` one of them,
 * `see` an item that exists. A variant with no problem yet is allowed (the level rule skips
 * it); content-quality.test.ts reports those.
 */
function checkVariants(id: string, item: Item, file: string, items: Map<string, ItemEntry>) {
  const ids = new Set<string>()
  for (const variant of item.variants ?? []) {
    if (ids.has(variant.id))
      throw new ContentError(file, `item "${id}": variant "${variant.id}" is listed twice`)
    ids.add(variant.id)
    if (variant.see && !items.has(variant.see))
      throw new ContentError(
        file,
        `item "${id}": variant "${variant.id}" sees "${variant.see}", which is not an item in data/`
      )
  }
  for (const problem of item.problems ?? []) {
    if (problem.variant === undefined) {
      if (problem.role)
        throw new ContentError(
          file,
          `item "${id}": problem ${problem.url} has a role but no variant; a role is a step on a variant's ladder`
        )
      continue
    }
    if (!ids.has(problem.variant))
      throw new ContentError(
        file,
        `item "${id}": problem ${problem.url} names variant "${problem.variant}", which is not in this item's variants (${[...ids].join(", ") || "none"})`
      )
  }
}

export function loadContent(files: Map<string, unknown> = dataFiles): LoadResult {
  try {
    return { ok: true, content: buildContent(files) }
  } catch (error) {
    if (error instanceof ContentError) return { ok: false, error }
    throw error
  }
}

/** The modules a topic's page offers */
export const modulesOf = (content: Content, topicId: string) =>
  content.modules.filter((m) => m.topicId === topicId)
