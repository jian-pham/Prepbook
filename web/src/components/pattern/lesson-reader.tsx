import { useEffect, useId, useMemo, useRef, useState } from "react"
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ListOrderedIcon,
  ScrollTextIcon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import {
  Markdown,
  MarkdownHeading,
  MarkdownInline,
  headingDomId,
  headingParts,
} from "@/components/common/markdown"
import { LABEL } from "@/components/section"
import { Button } from "@/components/ui/button"
import { KEYS, storage } from "@/lib/storage"
import { cn } from "@/lib/utils"

// A lesson read one step at a time: each "##" heading opens a step, and "#" headings group
// the steps into parts ("# Theory {#theory}", "# Practice {#practice}", see data/README.md).
// A long lesson on one screen reads as a wall; steps give a place to stop and a sense of how
// far there is to go.

/** A part of a lesson: the text under one "#" heading */
export interface LessonPart {
  /** The "#" heading's {#id} */
  id?: string
  /** The "#" heading without its {#id}; empty for the text before the first "#" */
  title: string
  /** Everything up to the next "#", the heading itself left out */
  text: string
}

/** A step of the reader: the text under one "##" heading */
export interface LessonStep {
  /** Text before the first "##": only the first step has some */
  intro: string
  /** The "##" heading without its {#id}; empty when the text has no "##" at all */
  title: string
  /** The heading's {#id} */
  id?: string
  /** Everything up to the next "##" */
  body: string
  /** Every {#id} the step holds, its own heading's included */
  anchors: string[]
}

const FENCE_OPEN = /^\s*```/
const FENCE_CLOSE = /^\s*```\s*$/
const PART_HEADING = /^#\s+(.*)$/
const STEP_HEADING = /^##\s+(.*)$/
const ANY_HEADING = /^#{1,6}\s+(.*)$/
const blankEnds = (lines: string[]) => lines.join("\n").replace(/^(\s*\n)+|(\n\s*)+$/g, "")

/**
 * Splits a lesson at its "#" headings (not those inside fenced code). The text before the
 * first one is an untitled part of its own, left out when blank; a lesson without "#"
 * headings is one untitled part.
 */
export function lessonParts(text: string): LessonPart[] {
  const parts: (Omit<LessonPart, "text"> & { lines: string[] })[] = [{ title: "", lines: [] }]
  let fence = false
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    if (fence) {
      if (FENCE_CLOSE.test(line)) fence = false
    } else if (FENCE_OPEN.test(line)) {
      fence = true
    } else {
      const heading = line.match(PART_HEADING)
      if (heading) {
        const { text: title, id } = headingParts(heading[1] ?? "")
        parts.push({ id, title, lines: [] })
        continue
      }
    }
    parts.at(-1)?.lines.push(line)
  }
  const all = parts.map(({ lines, ...part }) => ({ ...part, text: blankEnds(lines) }))
  return all.length > 1 && !all[0]?.text ? all.slice(1) : all
}

/** Splits a lesson (or a part of one) at its "##" headings (not those inside fenced code) */
export function splitLesson(text: string): LessonStep[] {
  const parts: (LessonStep & { lines: string[] })[] = []
  const intro: string[] = []
  const introAnchors: string[] = []
  let fence = false
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const current = parts.at(-1)
    if (fence) {
      if (FENCE_CLOSE.test(line)) fence = false
    } else if (FENCE_OPEN.test(line)) {
      fence = true
    } else {
      const step = line.match(STEP_HEADING)
      if (step) {
        const { text: title, id } = headingParts(step[1] ?? "")
        parts.push({
          intro: parts.length ? "" : blankEnds(intro),
          title,
          id,
          body: "",
          anchors: id ? [id] : [],
          lines: [],
        })
        continue
      }
      const heading = line.match(ANY_HEADING)
      const id = heading ? headingParts(heading[1] ?? "").id : undefined
      if (id) (current?.anchors ?? introAnchors).push(id)
    }
    ;(current?.lines ?? intro).push(line)
  }
  if (!parts.length)
    return [{ intro: "", title: "", body: blankEnds(intro), anchors: introAnchors }]
  parts[0]?.anchors.unshift(...introAnchors)
  return parts.map(({ lines, ...part }) => ({ ...part, body: blankEnds(lines) }))
}

/** A step of the reader and the part it belongs to (an index into the parts shown) */
interface Step extends LessonStep {
  part: number
}

/**
 * The parts to show (all, or only the one `only` names) and their steps, in one list. A part's
 * {#id} counts as an anchor of its first step.
 */
function readLesson(text: string, only: string | undefined) {
  const parts = lessonParts(text).filter((part) =>
    only === undefined ? part.text : part.id === only && part.text
  )
  const steps = parts.flatMap((part, i): Step[] => {
    const own = splitLesson(part.text)
    if (part.id) own[0]?.anchors.unshift(part.id)
    return own.map((step) => ({ ...step, part: i }))
  })
  return { parts, steps }
}

/** The heading a {#id} names, inside `root` */
const anchorIn = (root: HTMLElement | null, id: string) =>
  [...(root?.querySelectorAll<HTMLElement>("[id]") ?? [])].find((el) => el.id === headingDomId(id))

/** The title of a part, above its steps: a small caption that a {#id} can scroll to */
function PartTitle({ part }: { part: LessonPart }) {
  return (
    <p
      id={part.id ? headingDomId(part.id) : undefined}
      className={cn(LABEL, "scroll-mt-16 text-link")}
    >
      <MarkdownInline text={part.title} />
    </p>
  )
}

/**
 * A Markdown lesson shown one "##" step at a time, with a step list (grouped under the "#"
 * part titles), Previous / Next, and a switch to read it all as one page, remembered on this
 * device. `openHeading` (a {#id} of any heading) opens the step holding it and scrolls the
 * heading into view. `part` (a part's {#id}) shows only that part's steps, without its
 * title; the reader renders nothing when the lesson has no such part (see `lessonParts`).
 */
export function LessonReader({
  text,
  part,
  openHeading,
  className,
}: {
  text: string
  part?: string
  openHeading?: string
  className?: string
}) {
  // Another lesson, or another part, starts over at its first step
  return (
    <Reader
      key={`${part ?? ""}\u0000${text}`}
      text={text}
      only={part}
      openHeading={openHeading}
      className={className}
    />
  )
}

function Reader({
  text,
  only,
  openHeading,
  className,
}: {
  text: string
  only?: string
  openHeading?: string
  className?: string
}) {
  const { t } = useTranslation()
  const listId = useId()
  const { parts, steps } = useMemo(() => readLesson(text, only), [text, only])
  const stepOf = (id: string | undefined) => {
    const at = id ? steps.findIndex((s) => s.anchors.includes(id)) : -1
    return at < 0 ? undefined : at
  }
  const [index, setIndex] = useState(() => stepOf(openHeading) ?? 0)
  /** Steps shown in this view, ticked in the list */
  const [visited, setVisited] = useState(() => new Set([stepOf(openHeading) ?? 0]))
  const [onePage, setOnePage] = useState(() => storage.get(KEYS.readerOnePage) === true)
  /** Phones fold the step list away */
  const [listOpen, setListOpen] = useState(false)
  const [asked, setAsked] = useState(openHeading)
  const root = useRef<HTMLDivElement>(null)
  const headings = useRef<(HTMLHeadingElement | null)[]>([])
  /** Set by the user's moves only: opening the reader must not steal focus */
  const focusPending = useRef(false)

  function show(at: number) {
    setIndex(at)
    setVisited((seen) => (seen.has(at) ? seen : new Set(seen).add(at)))
  }

  // A new heading asked for opens its step, while rendering, so the effect below finds it
  if (openHeading !== asked) {
    setAsked(openHeading)
    const at = stepOf(openHeading)
    if (at !== undefined) show(at)
  }

  useEffect(() => {
    if (openHeading) anchorIn(root.current, openHeading)?.scrollIntoView({ block: "start" })
  }, [openHeading])

  // Moving to a step puts focus on its heading, so keyboard and screen reader users start there
  useEffect(() => {
    if (!focusPending.current) return
    focusPending.current = false
    headings.current[index]?.focus()
  }, [index, onePage])

  function go(at: number) {
    setListOpen(false)
    if (onePage || at === index) {
      setIndex(at)
      headings.current[at]?.focus()
      return
    }
    focusPending.current = true
    show(at)
  }

  if (steps.length < 2) {
    // A part asked for that the lesson does not have: nothing to show
    if (only !== undefined && !parts.length) return null
    return (
      <div ref={root} className={cn("min-w-0", className)}>
        <Markdown text={only !== undefined ? (parts[0]?.text ?? "") : text} />
      </div>
    )
  }

  const total = steps.length
  const stepText = t("reader.stepOf", { n: index + 1, total })
  /** Part titles group the steps, unless the caller picked one part (and titles it itself) */
  const titleOf = (at: number) => {
    const part = only === undefined ? parts[at] : undefined
    return part?.title ? part : undefined
  }
  const current = steps[index] ?? steps[0]!
  const currentPart = titleOf(current.part)

  const renderStep = (step: Step, i: number) => (
    <div key={i} className="max-w-[76ch] min-w-0 space-y-3">
      {step.intro && <Markdown text={step.intro} />}
      <MarkdownHeading
        level={2}
        text={step.title || t("reader.stepOf", { n: i + 1, total })}
        id={step.id}
        tabIndex={-1}
        ref={(el) => {
          headings.current[i] = el
        }}
      />
      {step.body && <Markdown text={step.body} />}
    </div>
  )

  return (
    <div ref={root} className={cn("min-w-0 space-y-3", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {!onePage && <span className="font-mono text-12 text-muted-foreground">{stepText}</span>}
        <div className="ml-auto flex flex-wrap gap-1.5">
          <Button
            size="xs"
            variant="outline"
            className="max-md:h-11 md:hidden"
            aria-expanded={listOpen}
            aria-controls={listId}
            onClick={() => setListOpen(!listOpen)}
          >
            <ListOrderedIcon />
            {t("reader.steps")}
          </Button>
          <Button
            size="xs"
            variant={onePage ? "secondary" : "outline"}
            className="max-md:h-11"
            aria-pressed={onePage}
            onClick={() => {
              focusPending.current = true
              storage.set(KEYS.readerOnePage, !onePage)
              setOnePage(!onePage)
            }}
          >
            <ScrollTextIcon />
            {t("reader.onePage")}
          </Button>
        </div>
      </div>

      <nav
        id={listId}
        aria-label={t("reader.steps")}
        className={cn("rounded-md border p-1", !listOpen && "max-md:hidden")}
      >
        {parts.map((_, p) => {
          const title = titleOf(p)
          const titleId = `${listId}-part-${p}`
          return (
            <div key={p} className={cn(p > 0 && title && "mt-1 border-t pt-1")}>
              {title && (
                <p id={titleId} className={cn(LABEL, "px-2 pt-1 pb-0.5")}>
                  <MarkdownInline text={title.title} />
                </p>
              )}
              <ol
                aria-labelledby={title ? titleId : undefined}
                className="grid gap-px sm:grid-cols-2"
              >
                {steps.map((step, i) => {
                  if (step.part !== p) return null
                  const isCurrent = !onePage && i === index
                  const done = visited.has(i) && !isCurrent
                  return (
                    <li key={i} className="min-w-0">
                      <button
                        type="button"
                        aria-current={isCurrent ? "step" : undefined}
                        title={step.title.replace(/[`*]/g, "")}
                        onClick={() => go(i)}
                        className={cn(
                          "flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-left text-13 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11",
                          isCurrent && "bg-info-bg font-medium text-link hover:bg-info-bg"
                        )}
                      >
                        {/* The spaces between the parts only shape the button's accessible name */}
                        <span className="w-5 shrink-0 text-right font-mono text-12 text-muted-foreground">
                          {i + 1}.
                        </span>{" "}
                        <span className="min-w-0 flex-1 truncate">
                          <MarkdownInline
                            text={step.title || t("reader.stepOf", { n: i + 1, total })}
                          />
                        </span>
                        {done && (
                          <>
                            {" "}
                            <CheckIcon aria-hidden className="size-3.5 shrink-0 text-ok" />
                            <span className="sr-only">{t("reader.visited")}</span>
                          </>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ol>
            </div>
          )
        })}
      </nav>

      {onePage ? (
        <div className="space-y-6">
          {parts.map((_, p) => {
            const title = titleOf(p)
            return (
              <div key={p} className="space-y-6">
                {title && <PartTitle part={title} />}
                {steps.map((step, i) => (step.part === p ? renderStep(step, i) : null))}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="space-y-1">
          {currentPart && <PartTitle part={currentPart} />}
          {renderStep(current, index)}
        </div>
      )}

      {!onePage && (
        <div className="flex max-w-[76ch] items-center gap-2 border-t pt-3">
          <Button
            size="sm"
            variant="outline"
            className="max-md:h-11"
            disabled={index === 0}
            onClick={() => go(index - 1)}
          >
            <ChevronLeftIcon />
            {t("reader.prev")}
          </Button>
          <span className="mx-auto font-mono text-12 text-muted-foreground">{stepText}</span>
          <Button
            size="sm"
            className="max-md:h-11"
            disabled={index === total - 1}
            onClick={() => go(index + 1)}
          >
            {t("reader.next")}
            <ChevronRightIcon />
          </Button>
        </div>
      )}
    </div>
  )
}
