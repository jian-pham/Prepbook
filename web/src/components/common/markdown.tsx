import type { ReactNode, Ref } from "react"
import { CodeBlock } from "@/components/code-block"
import { FencedBlock, isFencedBlock } from "@/components/common/markdown-blocks"
import { INLINE_CODE } from "@/components/inline-text"
import { cn } from "@/lib/utils"

// The little Markdown the notes need, rendered without a library (the app must stay small and
// work offline): paragraphs, "-" and "1." lists, "#" headings (with an optional {#id}),
// | tables |, fenced code (highlighted like VS Code), `code`, **bold**, [links](https://...)
// and bare https:// links. A fenced block whose language is a registered block type (```viz,
// ```quiz, see markdown-blocks.tsx) renders that component instead. Anything else shows as typed.

const LANG_ALIAS: Record<string, string> = {
  py: "python",
  python3: "python",
  js: "javascript",
  ts: "javascript",
  typescript: "javascript",
  jsx: "javascript",
  "c++": "cpp",
  c: "cpp",
  cc: "cpp",
  golang: "go",
  kotlin: "java",
}

export const codeLangOf = (info: string) => {
  const lang = info.trim().split(/\s+/)[0]?.toLowerCase() ?? ""
  return LANG_ALIAS[lang] ?? lang
}

const INLINE =
  /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g

export function MarkdownInline({ text }: { text: string }) {
  const parts: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    const key = m.index
    if (m[1] !== undefined) {
      parts.push(
        <code key={key} className={INLINE_CODE}>
          {m[1]}
        </code>
      )
    } else if (m[2] !== undefined) {
      // Bold may hold `code` or a link: render its inside as inline Markdown too
      parts.push(
        <strong key={key}>
          <MarkdownInline text={m[2]} />
        </strong>
      )
    } else {
      const url = m[4] ?? m[5] ?? ""
      parts.push(
        <a key={key} href={url} target="_blank" rel="noopener noreferrer" className="break-words">
          {m[3] ?? url}
        </a>
      )
    }
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

/** "Title {#some-id}": the id names a part of a lesson (a variant uses its own id) */
const HEADING_ID = /^(.*?)\s*\{#([a-z0-9]+(?:-[a-z0-9]+)*)\}\s*$/

/** A heading's text and its {#id}, if it has one */
export function headingParts(text: string): { text: string; id?: string } {
  const match = text.match(HEADING_ID)
  return match ? { text: match[1] ?? "", id: match[2] } : { text }
}

/**
 * The DOM id of a heading written with {#id}. Prefixed so it cannot clash with the app's own
 * ids. Jump to it with scrollIntoView, never href="#...": the app routes on the URL hash.
 */
export const headingDomId = (id: string) => `lesson-${id}`

/**
 * A Markdown heading: "#" and "##" open a part of a longer text, "###" and deeper a smaller
 * part inside it
 */
export function MarkdownHeading({
  level,
  text,
  id,
  ref,
  tabIndex,
  className,
}: {
  level: number
  text: string
  id?: string
  ref?: Ref<HTMLHeadingElement>
  tabIndex?: number
  className?: string
}) {
  const props = { ref, tabIndex, id: id ? headingDomId(id) : undefined }
  // Three steps the eye can tell apart from body text by size, weight and space above:
  // "#"/"##" open a part (19px, ruled), "###" a section inside it (16px, a link-coloured
  // square before it), "####" a small uppercase label. Space above is larger than below, so a
  // heading binds to what follows. scroll-mt keeps it clear of the sticky header.
  if (level <= 2)
    return (
      <h3
        {...props}
        className={cn(
          "mt-10 scroll-mt-16 border-b pb-2 text-19 leading-snug font-semibold tracking-tight outline-none first:mt-0",
          className
        )}
      >
        <MarkdownInline text={text} />
      </h3>
    )
  if (level === 3)
    return (
      <h4
        {...props}
        className={cn(
          "mt-8 flex scroll-mt-16 items-baseline gap-2 text-16 leading-snug font-semibold outline-none first:mt-0",
          "before:size-2 before:shrink-0 before:-translate-y-0.5 before:rounded-xs before:bg-link",
          className
        )}
      >
        <span className="min-w-0">
          <MarkdownInline text={text} />
        </span>
      </h4>
    )
  return (
    <h4
      {...props}
      className={cn(
        "mt-6 scroll-mt-16 text-12 font-semibold tracking-wider text-muted-foreground uppercase outline-none first:mt-0",
        className
      )}
    >
      <MarkdownInline text={text} />
    </h4>
  )
}

/**
 * A paragraph that opens with a short bold label ("**Ví dụ.** ...", "**Dấu hiệu:** ..."):
 * the label, without its final "." or ":", and the rest of the first line. Long labels
 * ("**Bài (Longest Substring...):**") stay inline: they read as part of the sentence.
 */
const LEAD_LABEL = /^\*\*([^*]{1,32}?)[.:]\*\*\s*(.*)$/
export function leadLabel(line: string): { label: string; rest: string } | undefined {
  const match = line.match(LEAD_LABEL)
  return match ? { label: match[1] ?? "", rest: match[2] ?? "" } : undefined
}

type Block =
  | { kind: "p"; lines: string[] }
  | { kind: "h"; level: number; text: string; id?: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "code"; lang: string; code: string }
  | { kind: "table"; head: string[]; rows: string[][] }

const BULLET = /^\s*[-*]\s+(.*)$/
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/
const HEADING = /^(#{1,6})\s+(.*)$/
const TABLE_ROW = /^\s*\|.*\|\s*$/
const TABLE_RULE = /^\s*\|(\s*:?-+:?\s*\|)+\s*$/
const cellsOf = (row: string) =>
  row
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim())

export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = []
  const lines = text.replace(/\r\n?/g, "\n").split("\n")
  let i = 0
  while (i < lines.length) {
    const line = lines[i] ?? ""
    const fence = line.match(/^\s*```(.*)$/)
    if (fence) {
      const code: string[] = []
      i++
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i] ?? "")) code.push(lines[i++] ?? "")
      i++ // closing fence (or end of text)
      blocks.push({ kind: "code", lang: codeLangOf(fence[1] ?? ""), code: code.join("\n") })
      continue
    }
    if (!line.trim()) {
      i++
      continue
    }
    const heading = line.match(HEADING)
    if (heading) {
      blocks.push({ kind: "h", level: heading[1]?.length ?? 1, ...headingParts(heading[2] ?? "") })
      i++
      continue
    }
    // | head | head |, then | --- | --- |, then rows: a table
    if (TABLE_ROW.test(line) && TABLE_RULE.test(lines[i + 1] ?? "")) {
      const head = cellsOf(line)
      const rows: string[][] = []
      i += 2
      while (i < lines.length && TABLE_ROW.test(lines[i] ?? ""))
        rows.push(cellsOf(lines[i++] ?? ""))
      blocks.push({ kind: "table", head, rows })
      continue
    }
    const listKind = BULLET.test(line) ? "ul" : NUMBERED.test(line) ? "ol" : null
    if (listKind) {
      const re = listKind === "ul" ? BULLET : NUMBERED
      const items: string[] = []
      while (i < lines.length && re.test(lines[i] ?? "")) {
        items.push((lines[i] ?? "").match(re)?.[1] ?? "")
        i++
      }
      blocks.push({ kind: listKind, items })
      continue
    }
    const para: string[] = []
    while (
      i < lines.length &&
      (lines[i] ?? "").trim() &&
      !/^\s*```/.test(lines[i] ?? "") &&
      !HEADING.test(lines[i] ?? "") &&
      !TABLE_ROW.test(lines[i] ?? "") &&
      !BULLET.test(lines[i] ?? "") &&
      !NUMBERED.test(lines[i] ?? "")
    ) {
      para.push(lines[i++] ?? "")
    }
    if (para.length) blocks.push({ kind: "p", lines: para })
  }
  return blocks
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  const blocks = parseBlocks(text)
  return (
    // Size and width come from the reading settings (lib/reading.ts). Lines at 1.75× the
    // size, paragraphs 16px apart: the gap between paragraphs is wider than the one between
    // lines, so blocks read as blocks. Tables and code keep their size and scroll in their box.
    <div
      className={cn(
        "max-w-(--lesson-width) min-w-0 space-y-4 text-(length:--lesson-text) leading-[calc(var(--lesson-text)*1.75)] break-words",
        className
      )}
    >
      {blocks.map((block, i) => {
        switch (block.kind) {
          case "code":
            if (isFencedBlock(block.lang))
              return <FencedBlock key={i} lang={block.lang} source={block.code} />
            return (
              <div key={i} className="overflow-hidden rounded-md border">
                <CodeBlock code={block.code} lang={block.lang} />
              </div>
            )
          case "h":
            return <MarkdownHeading key={i} level={block.level} text={block.text} id={block.id} />
          case "table":
            return (
              <div key={i} className="overflow-x-auto rounded-md border">
                <table className="w-full border-collapse text-13">
                  <thead className="bg-muted text-left">
                    <tr>
                      {block.head.map((cell, j) => (
                        <th key={j} className="px-3 py-1.5 font-semibold">
                          <MarkdownInline text={cell} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r} className="border-t align-top">
                        {block.head.map((_, j) => (
                          <td key={j} className="px-3 py-1.5">
                            <MarkdownInline text={row[j] ?? ""} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          case "ul":
          case "ol": {
            const List = block.kind
            return (
              <List
                key={i}
                className={cn(
                  "space-y-1.5",
                  block.kind === "ol" ? "list-none [counter-reset:lesson]" : "list-none"
                )}
              >
                {block.items.map((item, j) => (
                  <li
                    key={j}
                    className={cn(
                      "relative rounded-md border bg-background py-2 pr-3 pl-9 leading-6",
                      block.kind === "ol"
                        ? "[counter-increment:lesson] before:absolute before:top-2 before:left-3 before:font-mono before:text-12 before:font-semibold before:text-link before:content-[counter(lesson)'.']"
                        : "before:absolute before:top-2 before:left-3 before:size-2 before:rounded-full before:bg-primary"
                    )}
                  >
                    <MarkdownInline text={item} />
                  </li>
                ))}
              </List>
            )
          }
          case "p": {
            // "**Ví dụ.** text": the label stands above the text as a small caption
            const lead = leadLabel(block.lines[0] ?? "")
            const lines = lead ? [lead.rest, ...block.lines.slice(1)] : block.lines
            return (
              <p key={i}>
                {lead && (
                  <span className="mb-0.5 block text-12 leading-5 font-semibold tracking-wider text-muted-foreground uppercase">
                    <MarkdownInline text={lead.label} />
                  </span>
                )}
                {lines.map((line, j) => (
                  <span key={j}>
                    {j > 0 && <br />}
                    <MarkdownInline text={line} />
                  </span>
                ))}
              </p>
            )
          }
        }
      })}
    </div>
  )
}
