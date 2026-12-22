import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react"
import {
  BookOpenIcon,
  CheckIcon,
  ChevronRightIcon,
  CodeIcon,
  MountainIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import type { TFunction } from "i18next"
import { LevelBadgeForProblemLevel, ProblemStatusTag } from "@/components/common/badges"
import { AskAiButtons } from "@/components/common/ask-ai"
import { NoteEditor } from "@/components/common/editing"
import { Markdown, headingDomId } from "@/components/common/markdown"
import { LessonReader, lessonParts, splitLesson } from "@/components/pattern/lesson-reader"
import { NoteDialog } from "@/components/pattern/note-dialog"
import { Quiz } from "@/components/pattern/quiz"
import { LABEL } from "@/components/section"
import { Tag } from "@/components/tag"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { codeLangLabel } from "@/content/code-langs"
import { useContent } from "@/content/context"
import { THINK_MINUTES } from "@/content/problems"
import { cn } from "@/lib/utils"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import {
  CHECKPOINTS,
  PRACTICE_ROLES,
  nextLessonStep,
  patternLesson,
  type Ladder,
  type LessonStep,
  type PracticeProblem,
  type PracticeRole,
  type QuizQuestion,
} from "@/notebook/lesson"
import { GOT_IT_PROBLEMS, REDO_AFTER, getLive, ownText } from "@/notebook/logic"
import type { Pattern } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import type { SuggestedNote } from "@/notebook/suggestions"
import { CODE_SECTIONS } from "@/notebook/templates"
import { href, navigate } from "@/state/router"
import { useUiStore } from "@/state/ui"

/** A section of the pattern page, by its element id and numbered title */
export interface SectionTarget {
  id: string
  title: string
}

/**
 * "Example · optional", "Solve alone 1"; on a variant's ladder "Fixed size · Solve alone".
 * Also shown on the problem's page and on Today.
 */
export const practiceLabel = (t: TFunction, practice: PracticeProblem[], index: number) => {
  const problem = practice[index]
  if (problem?.variant)
    return t("variant.label", {
      variant: problem.variant.title,
      role: t(`variant.role.${problem.role}`),
    })
  return problem?.role === "guided"
    ? t("lesson.role.guided")
    : t("lesson.role.solo", {
        n: practice.slice(0, index + 1).filter((p) => p.role === "solo").length,
      })
}

const ROLE_ICON: Record<PracticeRole, ReactNode> = {
  guided: <BookOpenIcon className="size-3" />,
  solo: <CodeIcon className="size-3" />,
  challenge: <MountainIcon className="size-3" />,
}

/** The two parts of a lesson, by the {#id} of their "#" heading (see data/README.md) */
export const LESSON_PARTS = ["theory", "practice"] as const
export type LessonPartId = (typeof LESSON_PARTS)[number]

const PART_LABEL = {
  theory: "lesson.part.theory",
  practice: "lesson.part.practice",
} as const satisfies Record<LessonPartId, string>

/**
 * The text of a lesson's "# Theory {#theory}" and "# Practice {#practice}" parts; a part the
 * lesson does not have (or leaves empty) is undefined. A lesson without "#" parts has neither.
 */
export function lessonSplit(text: string | undefined): Record<LessonPartId, string | undefined> {
  const parts = text ? lessonParts(text) : []
  const of = (id: LessonPartId) => parts.find((p) => p.id === id && p.text)?.text
  return { theory: of("theory"), practice: of("practice") }
}

/** What a part's tab says besides its name */
interface PartStatus {
  /** "Written up 2/3" */
  progress?: string
  /** The part holds the step to do next */
  next?: boolean
}

/**
 * Part 1 · Theory and Part 2 · Practice as two tabs over their panels. Both panels stay
 * mounted, so a reader keeps its step while the other part is open. Arrow keys, Home and End
 * move between the tabs.
 */
export function LessonPartTabs({
  value,
  onChange,
  status,
  panels,
  panelClassName,
}: {
  value: LessonPartId
  onChange: (part: LessonPartId) => void
  status?: Partial<Record<LessonPartId, PartStatus>>
  panels: Record<LessonPartId, ReactNode>
  panelClassName?: string
}) {
  const { t } = useTranslation()
  const baseId = useId()
  const tabs = useRef<Partial<Record<LessonPartId, HTMLButtonElement | null>>>({})
  const tabId = (part: LessonPartId) => `${baseId}-tab-${part}`
  const panelId = (part: LessonPartId) => `${baseId}-panel-${part}`

  function onKeyDown(event: ReactKeyboardEvent) {
    const last = LESSON_PARTS.length - 1
    const at = LESSON_PARTS.indexOf(value)
    const to =
      event.key === "ArrowRight"
        ? at + 1
        : event.key === "ArrowLeft"
          ? at - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : undefined
    if (to === undefined) return
    event.preventDefault()
    const part = LESSON_PARTS[(to + LESSON_PARTS.length) % LESSON_PARTS.length]!
    onChange(part)
    tabs.current[part]?.focus()
  }

  return (
    <>
      <div
        role="tablist"
        aria-label={t("lesson.parts")}
        className="grid grid-cols-2 border-b"
        onKeyDown={onKeyDown}
      >
        {LESSON_PARTS.map((part, i) => {
          const selected = part === value
          const { progress, next } = status?.[part] ?? {}
          return (
            <button
              key={part}
              ref={(el) => {
                tabs.current[part] = el
              }}
              type="button"
              role="tab"
              id={tabId(part)}
              aria-selected={selected}
              aria-controls={panelId(part)}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(part)}
              className={cn(
                "-mb-px flex min-w-0 cursor-pointer flex-col items-start justify-center gap-0.5 border-b-2 border-b-transparent px-4 py-2 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset max-md:min-h-11",
                i > 0 && "border-l",
                selected && "border-b-link"
              )}
            >
              {/* The spaces between the parts only shape the tab's accessible name */}
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span
                  className={cn(
                    "text-14",
                    selected ? "font-semibold text-foreground" : "font-medium text-muted-foreground"
                  )}
                >
                  {t(PART_LABEL[part])}
                </span>
                {next && (
                  <>
                    {" "}
                    <Tag tone="link">{t("lesson.next")}</Tag>
                  </>
                )}
              </span>
              {progress && (
                <>
                  {" "}
                  <span className="font-mono text-12 text-muted-foreground">{progress}</span>
                </>
              )}
            </button>
          )
        })}
      </div>
      {LESSON_PARTS.map((part) => (
        <div
          key={part}
          role="tabpanel"
          id={panelId(part)}
          aria-labelledby={tabId(part)}
          hidden={part !== value}
          className={panelClassName}
        >
          {panels[part]}
        </div>
      ))}
    </>
  )
}

/** Ticked, next or waiting: the circle in front of a step */
function StepMark({ done, next, children }: { done: boolean; next: boolean; children: ReactNode }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-11",
        done
          ? "bg-ok-bg text-ok"
          : next
            ? "bg-primary text-primary-foreground"
            : "border border-border-strong text-muted-foreground"
      )}
    >
      {done ? <CheckIcon className="size-3.5" /> : children}
    </span>
  )
}

interface StepProps {
  mark: ReactNode
  done: boolean
  isNext: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** One row of the path that opens to show its content */
function Step({
  title,
  mark,
  done,
  isNext,
  open,
  onOpenChange,
  children,
}: StepProps & { title: string; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <li className="border-t first:border-t-0">
      <Collapsible open={open} onOpenChange={onOpenChange}>
        <CollapsibleTrigger className="group/s flex w-full cursor-pointer items-center gap-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11">
          <StepMark done={done} next={isNext}>
            {mark}
          </StepMark>
          <span
            className={cn("min-w-0 flex-1 text-14 font-medium", done && "text-muted-foreground")}
          >
            {title}
            {done && <span className="sr-only"> · {t("lesson.done")}</span>}
          </span>
          {isNext && <Tag tone="link">{t("lesson.next")}</Tag>}
          <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]/s:rotate-90" />
        </CollapsibleTrigger>
        <CollapsibleContent className="pb-3 pl-8 max-sm:pl-0">{children}</CollapsibleContent>
      </Collapsible>
    </li>
  )
}

/** A heading of the lesson to open on; `n` changes on every ask, so asking again reopens it */
interface HeadingAsk {
  id: string
  n: number
}

/** A block of a part: a small caption, the Next tag when it holds the step to do next */
function PartBlock({
  title,
  isNext = false,
  aside,
  className,
  children,
}: {
  title: string
  isNext?: boolean
  /** Beside the caption, faint */
  aside?: string
  className?: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className={className}>
      <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <h3 className={LABEL}>{title}</h3>
        {isNext && <Tag tone="link">{t("lesson.next")}</Tag>}
        {aside && <span className="text-12 text-faint">{aside}</span>}
      </div>
      {children}
    </div>
  )
}

/**
 * Part 1's reading: the lesson's theory (the whole lesson when it is not split into parts),
 * step by step, or an AI asked to teach it when data/ has no lesson
 */
function TheoryReading({
  pattern,
  text,
  part,
  heading,
}: {
  pattern: Pattern
  text: string | undefined
  /** "theory" when the lesson has parts */
  part: LessonPartId | undefined
  heading: HeadingAsk | undefined
}) {
  const { t } = useTranslation()
  const codeLang = useUiStore((s) => s.codeLang)
  const prompt = t("prompt.pattern", { pattern: pattern.name, lang: codeLangLabel(codeLang) })
  return (
    <>
      {text ? (
        <>
          <p className="mb-2 text-13 text-muted-foreground">{t("lesson.explainHint")}</p>
          <LessonReader
            key={heading?.n}
            text={text}
            part={part}
            openHeading={heading?.id}
            className="text-14"
          />
          <p className="mt-4 mb-1.5 border-t pt-3 text-13 text-muted-foreground">
            {t("lesson.askAgain")}
          </p>
        </>
      ) : (
        <p className="mb-1.5 text-13 text-muted-foreground">{t("lesson.noExplain")}</p>
      )}
      <AskAiButtons prompt={prompt} />
    </>
  )
}

/** A note section of the pattern as a step: opens to read and edit it in place */
function NoteStep({
  pattern,
  sectionKey,
  instruction,
  note,
  guide,
  quiz = [],
  onRead,
  ...step
}: StepProps & {
  pattern: Pattern
  sectionKey: string
  instruction: string
  /** The sample theory, offered to read when the section does not hold it */
  note: SuggestedNote | undefined
  /** The step's explanation from data/, read before writing */
  guide: string | undefined
  /** Practice questions shown after the explanation */
  quiz?: QuizQuestion[]
  onRead: () => void
}) {
  const { t } = useTranslation()
  const samples = useSamples()
  const title = t(`section.${sectionKey}.title` as "section.idea.title")
  const text = pattern.sections[sectionKey] ?? ""
  const sampleOnly = Boolean(text.trim()) && !ownText(pattern, sectionKey, samples)
  // With an explanation to read, notes that are only the copied sample start folded away
  const [notesOpen, setNotesOpen] = useState(!(guide && sampleOnly))
  return (
    <Step title={title} {...step}>
      {guide && (
        <div className="mb-3">
          <Markdown text={guide} />
        </div>
      )}
      {quiz.length > 0 && (
        <div className="mb-3">
          <Quiz questions={quiz} />
        </div>
      )}
      <Collapsible
        open={notesOpen}
        onOpenChange={setNotesOpen}
        className={cn((guide || quiz.length > 0) && "border-t pt-2")}
      >
        <CollapsibleTrigger className="group/n flex w-full cursor-pointer items-center gap-2 py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11">
          <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]/n:rotate-90" />
          <span className={LABEL}>{t("lesson.yourNotes")}</span>
          {sampleOnly && (
            <span className="text-12 text-muted-foreground">{t("lesson.sampleOnly")}</span>
          )}
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-1">
          <p className="mb-2 text-13 text-muted-foreground">{instruction}</p>
          {note && !note.copied && (
            <button
              type="button"
              className="mb-2 inline-flex cursor-pointer items-center gap-1 rounded-sm text-13 text-link outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11"
              onClick={onRead}
            >
              <BookOpenIcon className="size-3.5" />
              {t("lesson.readTheory")}
            </button>
          )}
          <NoteEditor
            value={text}
            label={title}
            mono={CODE_SECTIONS.has(sectionKey)}
            placeholder={t(`section.${sectionKey}.placeholder` as "section.idea.placeholder")}
            emptyText={t("section.empty")}
            onChange={(value) => notebookActions.setSection(pattern.id, sectionKey, value)}
          />
        </CollapsibleContent>
      </Collapsible>
    </Step>
  )
}

/** A problem of the path: its part, level, latest outcome and the button that opens it */
function PracticeRow({
  problem,
  label,
  isNext,
  detail,
  onStart,
}: {
  problem: PracticeProblem
  label: string
  isNext: boolean
  detail: string
  onStart: () => void
}) {
  const { t } = useTranslation()
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t py-2 first:border-t-0">
      <StepMark done={problem.done} next={isNext}>
        {ROLE_ICON[problem.role]}
      </StepMark>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-14">
          <span className="font-mono text-12 text-muted-foreground max-sm:basis-full">{label}</span>
          <span className={cn("font-medium", problem.done && "text-muted-foreground")}>
            {problem.title}
          </span>
          <LevelBadgeForProblemLevel level={problem.level} />
          {problem.last && <ProblemStatusTag outcome={problem.last} />}
          {isNext && <Tag tone="link">{t("lesson.next")}</Tag>}
        </p>
        {isNext && <p className="text-13 text-muted-foreground">{detail}</p>}
      </div>
      <Button
        size="xs"
        variant={isNext ? "default" : "outline"}
        className="max-md:h-11"
        onClick={onStart}
      >
        {problem.last
          ? t("lesson.open")
          : problem.role === "guided"
            ? t("lesson.learnFrom")
            : t("lesson.solve")}
      </Button>
    </li>
  )
}

/**
 * A variant and its ladder, one row that opens: covered, next or not covered yet, its title
 * and signal, how much of the ladder is done; inside, what changes and the problems
 */
function VariantLadder({
  ladder,
  next,
  open,
  onOpenChange,
  onRead,
  emptyText,
  row,
}: {
  ladder: Ladder
  next: LessonStep | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Opens the lesson on this variant's part; undefined when the lesson has none */
  onRead: (() => void) | undefined
  emptyText: string
  row: (problem: PracticeProblem, index: number) => ReactNode
}) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const { problems, start } = ladder
  const done = problems.filter((p) => p.done).length
  const holdsNext = typeof next === "number" && next >= start && next < start + problems.length
  const seePattern = ladder.see && getLive(nb.patterns, ladder.see.patternId)
  return (
    <li className="border-t first:border-t-0">
      <Collapsible open={open} onOpenChange={onOpenChange}>
        <CollapsibleTrigger className="group/v flex w-full cursor-pointer items-center gap-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11">
          <StepMark done={ladder.covered} next={holdsNext}>
            {null}
          </StepMark>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                className={cn("text-14 font-medium", ladder.covered && "text-muted-foreground")}
              >
                {ladder.title}
              </span>
              {!ladder.core && <Tag tone="neutral">{t("variant.extra")}</Tag>}
              <span className="sr-only">
                {" "}
                · {ladder.covered ? t("variant.covered") : t("variant.notCovered")}
              </span>
            </span>
            {ladder.signal && (
              <span className="block text-12 text-muted-foreground">{ladder.signal}</span>
            )}
          </span>
          {problems.length > 0 && (
            <span className="shrink-0 font-mono text-12 text-muted-foreground">
              <span aria-hidden>
                {done}/{problems.length}
              </span>
              <span className="sr-only">
                {t("variant.count", { done, total: problems.length })}
              </span>
            </span>
          )}
          {holdsNext && <Tag tone="link">{t("lesson.next")}</Tag>}
          <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]/v:rotate-90" />
        </CollapsibleTrigger>
        <CollapsibleContent className="pb-3 pl-8 max-sm:pl-0">
          {(ladder.twist || onRead) && (
            <p className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-13">
              {ladder.twist && <span>{ladder.twist}</span>}
              {onRead && (
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-sm text-link outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11"
                  onClick={onRead}
                >
                  <BookOpenIcon className="size-3.5" />
                  {t("variant.readLesson")}
                </button>
              )}
            </p>
          )}
          {!ladder.core && (
            <p className="mb-1 text-12 text-muted-foreground">
              {t("variant.extraHint", { level: t("level.2") })}
              {ladder.see && (
                <>
                  {" "}
                  {t("variant.seeIn")}{" "}
                  {seePattern ? (
                    <a href={href.pattern(seePattern.id)}>{ladder.see.title}</a>
                  ) : (
                    <span className="text-foreground">{ladder.see.title}</span>
                  )}
                </>
              )}
            </p>
          )}
          {problems.length === 0 ? (
            <p className="py-1 text-13 text-faint">{emptyText}</p>
          ) : (
            <ol>{problems.map((p, i) => row(p, start + i))}</ol>
          )}
        </CollapsibleContent>
      </Collapsible>
    </li>
  )
}

/** The part that holds a step of the path: reading and the checkpoints are theory */
const partOfStep = (step: LessonStep | undefined): LessonPartId =>
  step === undefined || typeof step === "number" ? "practice" : "theory"

/**
 * The page of a DSA pattern, as a beginner's path in two parts. Part 1 · Theory: the lesson's
 * theory, then the theory in your own words (each note section read and edited in place),
 * then the pitfalls hit on the way. Part 2 · Practice: the lesson's practice (a worked
 * example, a template drill), then the problems. Without variants: an example with a guide
 * and two problems to solve alone. With variants: a short ladder per variant, the first one
 * not covered yet open. The part holding the step to do next opens first.
 */
export function PatternLesson({
  pattern,
  sectionOf,
}: {
  pattern: Pattern
  sectionOf: (key: string) => SectionTarget
}) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const content = useContent()
  const lang = useLang()
  const titleId = useId()
  const lesson = patternLesson(content, nb, pattern, lang)
  const { ladders } = lesson
  const next = nextLessonStep(lesson)
  const theoryDone = lesson.checkpoints.filter((c) => c.done).length
  const solved = lesson.practice.filter((p) => p.done).length
  // Variants that count and can be covered: a core one with no problem cannot
  const counted = ladders.filter((l) => l.core && l.problems.length > 0)
  const finished =
    next === undefined &&
    (ladders.length
      ? counted.every((l) => l.covered)
      : lesson.practice.length === PRACTICE_ROLES.length)
  // A lesson split into "# Theory" and "# Practice" shows each in its part; one that is not
  // (not rewritten yet) is read whole in Part 1, so no lesson shows twice
  const split = lessonSplit(lesson.explain)
  const theoryText = split.theory ?? lesson.explain
  const nextPart = partOfStep(next)
  const [part, setPart] = useState<LessonPartId>(nextPart)
  // The step to do next starts open (with variants: the ladder holding it, else the first
  // core variant not covered yet); the rest stay closed until asked
  const [openKeys, setOpenKeys] = useState(() => {
    const ladder =
      ladders.find(
        (l) => typeof next === "number" && next >= l.start && next < l.start + l.problems.length
      ) ?? ladders.find((l) => l.core && !l.covered)
    return new Set<string>([
      ...(typeof next === "string" && next !== "explain" ? [next] : []),
      ...(ladder ? [`variant:${ladder.id}`] : []),
    ])
  })
  const setOpen = (key: string) => (value: boolean) =>
    setOpenKeys((keys) => {
      const nextKeys = new Set(keys)
      if (value) nextKeys.add(key)
      else nextKeys.delete(key)
      return nextKeys
    })
  const [readingKey, setReadingKey] = useState<string | null>(null)
  const notes = [...lesson.checkpoints.map((c) => c.note), lesson.pitfalls]
  const reading = notes.find((note): note is SuggestedNote => note?.key === readingKey)
  // A variant's part of the lesson is the heading with its id, in the text Part 1 reads
  const [heading, setHeading] = useState<HeadingAsk>()
  const anchors = new Set(theoryText ? splitLesson(theoryText).flatMap((s) => s.anchors) : [])
  const theoryPanel = useRef<HTMLDivElement>(null)

  // The variant's heading takes the focus that its button, now hidden in Part 2, had; the
  // reader has scrolled it into view already
  useEffect(() => {
    if (!heading) return
    const target = [...(theoryPanel.current?.querySelectorAll<HTMLElement>("[id]") ?? [])].find(
      (el) => el.id === headingDomId(heading.id)
    )
    if (!target) return
    if (!target.hasAttribute("tabindex")) target.tabIndex = -1
    target.focus({ preventScroll: true })
  }, [heading])

  function readVariant(id: string) {
    setHeading((asked) => ({ id, n: (asked?.n ?? 0) + 1 }))
    setPart("theory")
  }

  function start(problem: PracticeProblem) {
    const id = problem.linked
      ? problem.id
      : notebookActions.addProblem({
          url: problem.url,
          title: problem.title,
          level: problem.level,
          patternIds: [pattern.id],
        })
    navigate(href.problem(id))
  }

  function practiceDetail(problem: PracticeProblem) {
    if (problem.role === "guided")
      return t("lesson.guidedDetail", {
        outcome: t("outcome.solution"),
        count: REDO_AFTER.solution,
      })
    if (problem.last) return t("lesson.soloRetry")
    return t("lesson.soloDetail", { minutes: THINK_MINUTES, steps: t("solve.title") })
  }

  const practiceRow = (label: string) => (problem: PracticeProblem, index: number) => (
    <PracticeRow
      key={problem.id}
      problem={problem}
      label={label}
      isNext={next === index}
      detail={practiceDetail(problem)}
      onStart={() => start(problem)}
    />
  )

  const theory = (
    <div ref={theoryPanel} className="space-y-4">
      <PartBlock title={t("lesson.readTitle")} isNext={next === "explain"}>
        <TheoryReading
          pattern={pattern}
          text={lesson.explain}
          part={split.theory ? "theory" : undefined}
          heading={heading}
        />
      </PartBlock>

      <PartBlock title={t("lesson.ownWordsTitle")} className="border-t pt-3">
        <p className="mb-1 text-12 text-faint">{t("lesson.theoryIntro")}</p>
        <ol>
          {lesson.checkpoints.map((c, i) => (
            <NoteStep
              key={c.key}
              pattern={pattern}
              sectionKey={c.key}
              mark={i + 1}
              done={c.done}
              isNext={next === c.key}
              instruction={t(`lesson.checkpoint.${c.key}`)}
              note={c.note}
              guide={c.guide}
              quiz={c.key === "recognition" ? lesson.quiz : []}
              open={openKeys.has(c.key)}
              onOpenChange={setOpen(c.key)}
              onRead={() => setReadingKey(c.key)}
            />
          ))}
        </ol>
        <ol className="mt-1 border-t">
          <NoteStep
            pattern={pattern}
            sectionKey="pitfalls"
            mark={<TriangleAlertIcon className="size-3" />}
            done={false}
            isNext={false}
            instruction={t("lesson.pitfallsHint")}
            note={lesson.pitfalls}
            guide={lesson.pitfallsGuide}
            open={openKeys.has("pitfalls")}
            onOpenChange={setOpen("pitfalls")}
            onRead={() => setReadingKey("pitfalls")}
          />
        </ol>
      </PartBlock>
    </div>
  )

  const practice = (
    <div className="space-y-4">
      {split.practice && (
        <PartBlock title={t("lesson.readTitle")}>
          <p className="mb-2 text-13 text-muted-foreground">{t("lesson.practiceHint")}</p>
          <LessonReader text={lesson.explain!} part="practice" className="text-14" />
        </PartBlock>
      )}

      <PartBlock
        title={ladders.length ? t("lesson.exercisesByVariant") : t("lesson.exercises")}
        isNext={typeof next === "number"}
        aside={theoryDone < CHECKPOINTS.length ? t("lesson.theoryFirst") : undefined}
        className={cn(split.practice && "border-t pt-3")}
      >
        {ladders.length > 0 ? (
          <>
            <p className="mb-1 text-12 text-faint">
              {t("lesson.variantsIntro", { level: t("level.2"), n: GOT_IT_PROBLEMS })}
            </p>
            <ol>
              {ladders.map((ladder) => (
                <VariantLadder
                  key={ladder.id}
                  ladder={ladder}
                  next={next}
                  open={openKeys.has(`variant:${ladder.id}`)}
                  onOpenChange={setOpen(`variant:${ladder.id}`)}
                  onRead={anchors.has(ladder.id) ? () => readVariant(ladder.id) : undefined}
                  emptyText={t("variant.noProblems", { section: sectionOf("problems").title })}
                  row={(problem, index) =>
                    practiceRow(t(`variant.role.${problem.role}`))(problem, index)
                  }
                />
              ))}
            </ol>
          </>
        ) : lesson.practice.length === 0 ? (
          <p className="py-2 text-13 text-faint">
            {t("lesson.noProblems", { section: sectionOf("problems").title })}
          </p>
        ) : (
          <ol>
            {lesson.practice.map((p, i) => practiceRow(practiceLabel(t, lesson.practice, i))(p, i))}
          </ol>
        )}
        {finished && (
          <p className="mt-2 border-t pt-2 text-13 text-muted-foreground">
            {t("lesson.finished", { n: GOT_IT_PROBLEMS, level: t("level.2") })}
          </p>
        )}
      </PartBlock>
    </div>
  )

  return (
    <section aria-labelledby={titleId} className="rounded-md border bg-card">
      <div className="border-b px-4 py-2.5">
        <h2 id={titleId} className="text-15 font-semibold">
          {t("lesson.title")}
        </h2>
      </div>
      <LessonPartTabs
        value={part}
        onChange={setPart}
        status={{
          theory: {
            progress: t("lesson.partProgress.theory", {
              done: theoryDone,
              total: CHECKPOINTS.length,
            }),
            next: next !== undefined && nextPart === "theory",
          },
          practice: {
            progress: ladders.length
              ? t("lesson.partProgress.variants", {
                  done: counted.filter((l) => l.covered).length,
                  total: counted.length,
                })
              : t("lesson.partProgress.problems", { done: solved, total: PRACTICE_ROLES.length }),
            next: next !== undefined && nextPart === "practice",
          },
        }}
        panels={{ theory, practice }}
        panelClassName="px-4 py-3"
      />
      {reading && (
        <NoteDialog
          pattern={pattern}
          note={reading}
          open
          onOpenChange={(value) => !value && setReadingKey(null)}
        />
      )}
    </section>
  )
}
