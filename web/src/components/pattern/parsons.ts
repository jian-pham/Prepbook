// A ```parsons block: practise writing a template back. The format is documented for authors
// in data/README.md:
//
//   title: Longest window without repeats      settings, "name: value" (only title for now)
//   ---
//   int left = 0, best = 0;                      the code in the right order
//   count[s.charAt(right)]++;   // @key          a key line: hidden in the fill-in level
//
// Everything here is pure, so the three levels (order, fill in, write) are tested without a DOM.

export interface ParsonsLine {
  /** The line as written: indentation kept, the "// @key" marker and trailing spaces cut */
  code: string
  /** Marked "// @key": one of the lines the fill-in level hides */
  key: boolean
}

export interface ParsonsSpec {
  title?: string
  lines: ParsonsLine[]
}

/** What is wrong with a parsons block; `line` counts from 1 inside the block */
export type ParsonsError =
  | { code: "noRule" | "noCode" | "noKey" }
  | { code: "badLine"; line: number }
  | { code: "unknownKey"; line: number; key: string }

export type ParsonsResult = { ok: true; spec: ParsonsSpec } | { ok: false; error: ParsonsError }

const RULE = /^\s*---\s*$/
const SETTING = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/
const KEY_MARK = /\s*\/\/\s*@key\s*$/
const TAB = "    "

const indentOf = (line: string) => line.length - line.trimStart().length

/**
 * Settings, a "---" line, then the code. Blank lines are skipped; the code loses the
 * indentation all its lines share, and tabs count as 4 spaces.
 */
export function parseParsons(source: string): ParsonsResult {
  const lines = source.replace(/\r\n?/g, "\n").split("\n")
  const rule = lines.findIndex((line) => RULE.test(line))
  if (rule < 0) return { ok: false, error: { code: "noRule" } }

  let title: string | undefined
  for (const [i, raw] of lines.slice(0, rule).entries()) {
    const line = raw.trim()
    if (!line) continue
    const setting = line.match(SETTING)
    if (!setting) return { ok: false, error: { code: "badLine", line: i + 1 } }
    const key = setting[1]?.toLowerCase() ?? ""
    if (key !== "title") return { ok: false, error: { code: "unknownKey", line: i + 1, key } }
    title = setting[2]?.trim() || undefined
  }

  const code = lines
    .slice(rule + 1)
    .map((line) => line.replace(/\t/g, TAB).trimEnd())
    .filter((line) => line.trim())
  if (!code.length) return { ok: false, error: { code: "noCode" } }
  const shared = Math.min(...code.map(indentOf))
  const parsed = code.map((line) => {
    const key = KEY_MARK.test(line)
    return { code: line.slice(shared).replace(KEY_MARK, ""), key }
  })
  if (!parsed.some((line) => line.key)) return { ok: false, error: { code: "noKey" } }
  return { ok: true, spec: { title, lines: parsed } }
}

// Level 1: put the shuffled lines back in order

/** FNV-1a: the same text always gets the same shuffle */
function hashOf(text: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/** mulberry32: a small seeded random generator, numbers in [0, 1) */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** For each position of `order` (indexes into `lines`): whether the line there is wrong */
export function misplaced(lines: readonly ParsonsLine[], order: readonly number[]): boolean[] {
  return order.map((at, i) => lines[at]?.code !== lines[i]?.code)
}

/**
 * The lines in a shuffled order, as indexes into `lines`. The same lines always shuffle the
 * same way (tests and a second try see the same puzzle), and never into the right order,
 * unless every line reads the same.
 */
export function shuffledOrder(lines: readonly ParsonsLine[]): number[] {
  const order = lines.map((_, i) => i)
  const random = seededRandom(hashOf(lines.map((line) => line.code).join("\n")))
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j] ?? j, order[i] ?? i]
  }
  // Moving the first line to the end changes the text unless every line reads the same
  if (!misplaced(lines, order).includes(true)) order.push(...order.splice(0, 1))
  return order
}

/** `order` with the item at `from` moved to `to` */
export function moveItem<T>(order: readonly T[], from: number, to: number): T[] {
  const next = [...order]
  const [item] = next.splice(from, 1)
  if (item !== undefined) next.splice(to, 0, item)
  return next
}

// Levels 2 and 3: compare what the user wrote, ignoring whitespace and comments

/** The line without a trailing // comment (a "//" inside a string or char literal stays) */
function withoutComment(line: string): string {
  let quote: string | null = null
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quote) {
      if (c === "\\") i++
      else if (c === quote) quote = null
    } else if (c === '"' || c === "'") {
      quote = c
    } else if (c === "/" && line[i + 1] === "/") {
      return line.slice(0, i)
    }
  }
  return line
}

/**
 * A line reduced to what matters: no comment, whitespace runs as one space, and no space
 * next to a symbol. So "a+b" equals "a + b", but "intx" does not equal "int x".
 */
export function normalizeCode(line: string): string {
  return withoutComment(line)
    .replace(/\s+/g, " ")
    .trim()
    .replace(/ ?([^\w ]) ?/g, "$1")
}

export const sameCode = (a: string, b: string) => normalizeCode(a) === normalizeCode(b)

export type DiffOp =
  | { kind: "same"; user: string; original: string }
  | { kind: "missing"; original: string }
  | { kind: "extra"; user: string }

/**
 * A line diff of the user's code against the original (longest common subsequence, lines
 * compared by `normalizeCode`). Blank and comment-only lines are left out on both sides.
 */
export function diffLines(user: string, original: readonly string[]): DiffOp[] {
  const keep = (lines: readonly string[]) =>
    lines.map((line) => line.replace(/\t/g, TAB).trimEnd()).filter((line) => normalizeCode(line))
  const a = keep(original)
  const b = keep(user.replace(/\r\n?/g, "\n").split("\n"))
  const na = a.map(normalizeCode)
  const nb = b.map(normalizeCode)
  // lcs[i][j]: the longest common run of a[i..] and b[j..]
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  const at = (i: number, j: number) => lcs[i]?.[j] ?? 0
  for (let i = a.length - 1; i >= 0; i--) {
    const row = lcs[i]
    if (!row) continue
    for (let j = b.length - 1; j >= 0; j--)
      row[j] = na[i] === nb[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1))
  }
  const ops: DiffOp[] = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    const left = a[i]
    const right = b[j]
    if (left !== undefined && right !== undefined && na[i] === nb[j]) {
      ops.push({ kind: "same", user: right, original: left })
      i++
      j++
    } else if (left !== undefined && (right === undefined || at(i + 1, j) >= at(i, j + 1))) {
      ops.push({ kind: "missing", original: left })
      i++
    } else if (right !== undefined) {
      ops.push({ kind: "extra", user: right })
      j++
    }
  }
  return ops
}

/** One row of the side-by-side view: a line on either side, or both */
export interface DiffRow {
  same: boolean
  user?: string
  original?: string
}

/**
 * Rows for showing a diff side by side: matching lines share a row, and between them the
 * extra and missing lines are paired up in order, so a line written differently sits beside
 * the original it replaces.
 */
export function sideBySide(ops: readonly DiffOp[]): DiffRow[] {
  const rows: DiffRow[] = []
  let extra: string[] = []
  let missing: string[] = []
  const flush = () => {
    for (let k = 0; k < Math.max(extra.length, missing.length); k++)
      rows.push({ same: false, user: extra[k], original: missing[k] })
    extra = []
    missing = []
  }
  for (const op of ops) {
    if (op.kind === "same") {
      flush()
      rows.push({ same: true, user: op.user, original: op.original })
    } else if (op.kind === "extra") extra.push(op.user)
    else missing.push(op.original)
  }
  flush()
  return rows
}
