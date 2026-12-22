import {
  Component,
  lazy,
  Suspense,
  useMemo,
  type ComponentType,
  type ErrorInfo,
  type ReactNode,
} from "react"
import { TriangleAlertIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Quiz } from "@/components/pattern/quiz"
import type { QuizQuestion } from "@/notebook/lesson"

// Interactive blocks inside Markdown: a fenced block whose language is registered here
// (```viz, ```quiz, ```parsons) renders its component with the block's raw text instead of
// code. The formats are documented for authors in data/README.md.

type BlockComponent = ComponentType<{ source: string }>

const BLOCKS: Record<string, BlockComponent> = {
  // The animation player is large: loaded only when a lesson holds a scene
  viz: lazy(() => import("@/viz/viz-block")),
  quiz: QuizBlock,
  // Template drill: only the practice step of a lesson has one
  parsons: lazy(() => import("@/components/pattern/parsons-block")),
}

/** A fenced block language that renders a component rather than code */
export const isFencedBlock = (lang: string) => Object.hasOwn(BLOCKS, lang)

export function FencedBlock({ lang, source }: { lang: string; source: string }) {
  const Block = isFencedBlock(lang) ? BLOCKS[lang] : undefined
  if (!Block) return null
  // Keyed by the source, so editing a broken block tries it again
  return (
    <BlockBoundary key={source} lang={lang}>
      <Suspense fallback={<BlockLoading />}>
        <Block source={source} />
      </Suspense>
    </BlockBoundary>
  )
}

function BlockLoading() {
  const { t } = useTranslation()
  return (
    <div className="rounded-md border px-3 py-2 text-13 text-muted-foreground">
      {t("reader.blockLoading")}
    </div>
  )
}

/** A block that cannot be shown says so in place; the rest of the text still renders */
export function BlockError({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex gap-2 rounded-md border border-destructive bg-danger-bg px-3 py-2 text-13">
      <TriangleAlertIcon aria-hidden className="mt-1 size-4 shrink-0 text-destructive" />
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        {children && <p>{children}</p>}
      </div>
    </div>
  )
}

function BlockFailed({ lang }: { lang: string }) {
  const { t } = useTranslation()
  return <BlockError title={t("reader.blockFailed", { lang })} />
}

/** Keeps a block that throws (or whose code fails to load) from taking the page down */
class BlockBoundary extends Component<{ lang: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`markdown block "${this.props.lang}" failed`, error, info.componentStack)
  }

  render() {
    return this.state.failed ? <BlockFailed lang={this.props.lang} /> : this.props.children
  }
}

// ```quiz
// q: Question text
// - wrong option
// - right option *
// why: Why the starred option is right
// ```

/** What is wrong with a quiz block; `line` counts from 1 inside the block */
export type QuizBlockError =
  | { code: "empty" }
  | {
      code:
        | "beforeQuestion"
        | "unknownLine"
        | "emptyText"
        | "twoWhy"
        | "fewOptions"
        | "noAnswer"
        | "manyAnswers"
        | "noWhy"
      /** The offending line, or the question's "q:" line for a whole-question problem */
      line: number
    }

export type QuizBlockResult =
  { ok: true; questions: QuizQuestion[] } | { ok: false; error: QuizBlockError }

const QUESTION = /^q:(.*)$/
const OPTION = /^-(?:\s+(.*))?$/
const WHY = /^why:(.*)$/
/** " *" at the end of an option marks the right one */
const RIGHT = /\s+\*$/

/**
 * Several questions, each "q: text", then "- option" lines (the right one ends with " *",
 * exactly one), then "why: text". Blank lines are skipped; any other line is an error.
 */
export function parseQuizBlock(source: string): QuizBlockResult {
  interface Draft {
    line: number
    question: string
    options: string[]
    right: number[]
    why?: string
  }
  const drafts: Draft[] = []
  const lines = source.replace(/\r\n?/g, "\n").split("\n")
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim()
    const at = i + 1
    if (!line) continue
    const fail = (code: Exclude<QuizBlockError["code"], "empty">): QuizBlockResult => ({
      ok: false,
      error: { code, line: at },
    })
    const question = line.match(QUESTION)
    const option = line.match(OPTION)
    const why = line.match(WHY)
    const text = (question?.[1] ?? option?.[1] ?? why?.[1] ?? "").trim()
    if (!question && !option && !why) return fail("unknownLine")
    if (!text) return fail("emptyText")
    if (question) {
      drafts.push({ line: at, question: text, options: [], right: [] })
      continue
    }
    const draft = drafts.at(-1)
    if (!draft) return fail("beforeQuestion")
    if (option) {
      if (RIGHT.test(text)) draft.right.push(draft.options.length)
      draft.options.push(text.replace(RIGHT, ""))
    } else {
      if (draft.why !== undefined) return fail("twoWhy")
      draft.why = text
    }
  }
  if (!drafts.length) return { ok: false, error: { code: "empty" } }

  const questions: QuizQuestion[] = []
  for (const draft of drafts) {
    const fail = (code: "fewOptions" | "noAnswer" | "manyAnswers" | "noWhy"): QuizBlockResult => ({
      ok: false,
      error: { code, line: draft.line },
    })
    if (draft.options.length < 2) return fail("fewOptions")
    if (!draft.right.length) return fail("noAnswer")
    if (draft.right.length > 1) return fail("manyAnswers")
    if (draft.why === undefined) return fail("noWhy")
    questions.push({
      question: draft.question,
      options: draft.options,
      answer: draft.right[0] ?? 0,
      why: draft.why,
    })
  }
  return { ok: true, questions }
}

/** A ```quiz block: the recognition quiz, answered in place, nothing saved */
function QuizBlock({ source }: { source: string }) {
  const { t } = useTranslation()
  const result = useMemo(() => parseQuizBlock(source), [source])
  if (!result.ok) {
    const { error } = result
    return (
      <BlockError title={t("quiz.invalid")}>
        {error.code === "empty"
          ? t("quiz.error.empty")
          : t(`quiz.error.${error.code}`, { line: error.line })}
      </BlockError>
    )
  }
  return <Quiz key={source} questions={result.questions} title={t("quiz.blockTitle")} />
}
