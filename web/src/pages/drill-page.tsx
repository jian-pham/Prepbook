import { useEffect, useMemo, useRef, useState } from "react"
import type { TFunction } from "i18next"
import {
  ArrowRightIcon,
  CheckIcon,
  ExternalLinkIcon,
  RotateCcwIcon,
  ShuffleIcon,
  XIcon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { LevelBadgeForProblemLevel } from "@/components/common/badges"
import { Markdown, MarkdownInline } from "@/components/common/markdown"
import { PageHeader, Panel } from "@/components/common/page"
import { LABEL } from "@/components/section"
import { Button } from "@/components/ui/button"
import { useContent } from "@/content/context"
import type { Content } from "@/content/load"
import { localize } from "@/content/localize"
import type { Lang } from "@/i18n/languages"
import { useNow } from "@/lib/clock"
import { durationText } from "@/lib/time"
import { cn } from "@/lib/utils"
import {
  MIN_PATTERNS,
  RECOGNITION_DAYS,
  ROUND_SIZE,
  confusions,
  drillPatterns,
  drillRound,
  itemPattern,
  recognitionOf,
  recognitionStats,
  weakestFirst,
  type DrillQuestion,
  type DrillTask,
} from "@/notebook/drill"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import { toHref } from "@/notebook/ids"
import type { Notebook, Pattern } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { href, navigate } from "@/state/router"
import { isTyping } from "@/lib/keyboard"

// "Guess the pattern" (logic in notebook/drill.ts): rounds of questions, one at a time. Each
// shows a problem's brief; the user picks the pattern (keys 1-4), and when it is right and the
// problem has a variant, the variant. Then the answer, the problem, the signals and a link to
// the pattern; Enter goes on. The answers make a Recognition score per pattern, listed here
// and on the pattern page; it never counts towards the level.

const plain = (text: string) => text.replace(/`|\*\*/g, "")

/** An option's name: the user's own name for the pattern, else data/'s title */
function itemName(content: Content, nb: Notebook, itemId: string, lang: Lang): string {
  const pattern = itemPattern(nb, itemId)
  if (pattern) return pattern.name
  const item = content.items.get(itemId)?.item
  return item ? plain(localize(item.title, lang)) : itemId
}

/** The signals that point to an item: its recognition notes in data/ */
function itemSignals(content: Content, itemId: string, lang: Lang): string | undefined {
  const notes = content.items.get(itemId)?.item.notes?.recognition
  if (!notes) return undefined
  const text = localize(notes, lang)
  return (Array.isArray(text) ? text.join("\n") : text).trim() || undefined
}

/** A comparison page holding both items, if data/ has one */
function compareOf(content: Content, a: string, b: string): string | undefined {
  for (const page of content.compares?.values() ?? []) {
    if (page.items.includes(a) && page.items.includes(b)) return page.id
  }
  return undefined
}

// Today's task opens a shorter round: the size rides along to the page, which reads it once
let requestedSize: number | null = null

/** Opens the drill page on a round of `size` questions */
export function openDrill(size: number) {
  requestedSize = size
  navigate(href.drill)
}

// ---------------------------------------------------------------------------------------------
// One question

interface Answer {
  guessId: string
  guess: string
  variantGuess?: string
}

type Stage = "pattern" | "variant" | "done"

function stageOf(question: DrillQuestion, answer: Answer | undefined): Stage {
  if (!answer) return "pattern"
  const variantNext =
    answer.guess === question.answer && question.variant && answer.variantGuess === undefined
  return variantNext ? "variant" : "done"
}

function Options({
  label,
  options,
  name,
  answer,
  picked,
  onPick,
}: {
  label: string
  options: string[]
  name: (id: string) => string
  answer: string
  picked: string | undefined
  onPick: (id: string) => void
}) {
  return (
    <div role="group" aria-label={label} className="grid gap-2 sm:grid-cols-2">
      {options.map((id, i) => {
        const state =
          picked === undefined ? "idle" : id === answer ? "right" : id === picked ? "wrong" : "idle"
        return (
          <button
            key={id}
            type="button"
            disabled={picked !== undefined}
            onClick={() => onPick(id)}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-md border px-3 py-1.5 text-left text-14 outline-none focus-visible:ring-2 focus-visible:ring-ring enabled:cursor-pointer enabled:hover:bg-muted max-md:min-h-11",
              state === "right" && "border-ok bg-ok-bg",
              state === "wrong" && "border-destructive bg-danger-bg",
              picked !== undefined && state === "idle" && "text-muted-foreground"
            )}
          >
            {state === "right" ? (
              <CheckIcon aria-hidden className="size-4 shrink-0 text-ok" />
            ) : state === "wrong" ? (
              <XIcon aria-hidden className="size-4 shrink-0 text-destructive" />
            ) : (
              <kbd
                aria-hidden
                className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm border border-border-strong font-mono text-11 text-muted-foreground"
              >
                {i + 1}
              </kbd>
            )}
            <span className="min-w-0 flex-1">{name(id)}</span>
          </button>
        )
      })}
    </div>
  )
}

/** What the answer was: the problem, the signals, the pattern */
function Reveal({ question, answer }: { question: DrillQuestion; answer: Answer }) {
  const { t } = useTranslation()
  const content = useContent()
  const nb = useNotebook()
  const lang = useLang()
  const name = (id: string) => itemName(content, nb, id, lang)
  const right = answer.guess === question.answer
  const item = content.items.get(question.answer)?.item
  const variant = item?.variants?.find((v) => v.id === question.problem.variant)
  const variantSignal = variant?.signal && localize(variant.signal, lang)
  const signals = itemSignals(content, question.answer, lang)
  const pattern = itemPattern(nb, question.answer)
  const compare = right ? undefined : compareOf(content, question.answer, answer.guess)
  const level = (question.problem.level ?? "").toLowerCase()

  return (
    <div className="mt-3 space-y-2.5 rounded-md border bg-background px-3 py-2.5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-14">
        <span className={LABEL}>{t("drill.problem")}</span>
        <a
          href={toHref(question.problem.url)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium max-md:py-2"
        >
          {plain(localize(question.problem.title, lang))}
          <ExternalLinkIcon aria-hidden className="size-3.5" />
        </a>
        <LevelBadgeForProblemLevel level={level} />
      </p>
      {variant && (
        <p className="text-13">
          <span className="font-medium">{localize(variant.title, lang)}</span>
          {variantSignal && (
            <>
              {": "}
              <MarkdownInline text={variantSignal} />
            </>
          )}
        </p>
      )}
      {signals && (
        // Open when the guess was wrong: that is when the signals are worth reading
        <details open={!right} className="text-13">
          <summary className="cursor-pointer text-muted-foreground max-md:py-2">
            {t("drill.signals", { name: name(question.answer) })}
          </summary>
          <Markdown text={signals} className="mt-1.5 text-13 leading-6" />
        </details>
      )}
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-13">
        {pattern && (
          <a href={href.pattern(pattern.id)} className="max-md:py-2">
            {t("drill.openPattern", { name: pattern.name })}
          </a>
        )}
        {compare && (
          <a href={href.compare(compare)} className="max-md:py-2">
            {t("drill.compare", { a: name(question.answer), b: name(answer.guess) })}
          </a>
        )}
      </p>
    </div>
  )
}

function resultText(
  question: DrillQuestion,
  answer: Answer,
  t: TFunction,
  name: (id: string) => string
) {
  if (answer.guess !== question.answer) return t("drill.wrong", { name: name(question.answer) })
  return t("drill.right")
}

// ---------------------------------------------------------------------------------------------
// A round

function RoundEnd({
  questions,
  answers,
  onNew,
}: {
  questions: DrillQuestion[]
  answers: Answer[]
  onNew: () => void
}) {
  const { t } = useTranslation()
  const content = useContent()
  const nb = useNotebook()
  const lang = useLang()
  const name = (id: string) => itemName(content, nb, id, lang)
  const newRef = useRef<HTMLButtonElement>(null)
  const results = questions.map((q, i) => ({ answer: q.answer, guess: answers[i]?.guess ?? "" }))
  const right = results.filter((r) => r.answer === r.guess).length
  const variants = questions.flatMap((q, i) => {
    const a = answers[i]
    return q.variant && a?.variantGuess !== undefined ? [a.variantGuess === q.variant.answer] : []
  })
  const mixed = confusions(results.filter((r) => r.guess))

  useEffect(() => newRef.current?.focus(), [])

  return (
    <Panel title={t("drill.end.title")}>
      <p className="font-mono text-24 font-semibold">
        {t("drill.end.score", { right, total: questions.length })}
      </p>
      {variants.length > 0 && (
        <p className="text-13 text-muted-foreground">
          {t("drill.end.variants", {
            right: variants.filter(Boolean).length,
            total: variants.length,
          })}
        </p>
      )}
      <h3 className={cn(LABEL, "mt-4 mb-1.5")}>{t("drill.end.confusions")}</h3>
      {mixed.length ? (
        <ul className="space-y-1 text-14">
          {mixed.map(({ a, b, count }) => {
            const compare = compareOf(content, a, b)
            return (
              <li key={`${a}|${b}`} className="flex flex-wrap items-baseline gap-x-2">
                <span>{t("drill.end.pair", { a: name(a), b: name(b) })}</span>
                <span className="font-mono text-12 text-muted-foreground">
                  {t("drill.end.times", { n: count })}
                </span>
                {compare && (
                  <a href={href.compare(compare)} className="text-13 max-md:py-2">
                    {t("drill.end.compare")}
                  </a>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-13 text-muted-foreground">{t("drill.end.none")}</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button ref={newRef} className="max-md:h-11" onClick={onNew}>
          <RotateCcwIcon />
          {t("drill.end.again", { n: ROUND_SIZE })}
        </Button>
        <Button asChild variant="outline" className="max-md:h-11">
          <a href={href.today} className="no-underline hover:no-underline">
            {t("drill.end.today")}
          </a>
        </Button>
      </div>
    </Panel>
  )
}

function Round({ questions, onNew }: { questions: DrillQuestion[]; onNew: () => void }) {
  const { t } = useTranslation()
  const content = useContent()
  const nb = useNotebook()
  const lang = useLang()
  const name = (id: string) => itemName(content, nb, id, lang)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const questionRef = useRef<HTMLElement>(null)
  const variantRef = useRef<HTMLHeadingElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)

  const question = questions[index]
  const answer = answers[index]
  const stage = question ? stageOf(question, answer) : undefined
  const right = answers.filter((a, i) => a.guess === questions[i]?.answer).length

  function pickPattern(itemId: string) {
    if (!question || answers[index]) return
    const guessId = notebookActions.logGuess({
      problemId: question.problemId,
      answer: question.answer,
      guess: itemId,
      variantAnswer: itemId === question.answer ? question.variant?.answer : undefined,
    })
    setAnswers((list) => [...list, { guessId, guess: itemId }])
  }

  function pickVariant(variantId: string) {
    if (!answer || stage !== "variant") return
    notebookActions.setGuessVariant(answer.guessId, variantId)
    setAnswers((list) => list.map((a, i) => (i === index ? { ...a, variantGuess: variantId } : a)))
  }

  const next = () => setIndex((i) => i + 1)

  // Focus follows the question: the brief on a new one, the variant question, then Next
  useEffect(() => {
    if (stage === "pattern") questionRef.current?.focus({ preventScroll: true })
    else if (stage === "variant") variantRef.current?.focus()
    else if (stage === "done") nextRef.current?.focus()
  }, [stage, index])

  // 1-9 picks an option, Enter goes on (a focused button or link does its own thing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!question || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
      if (e.key === "Enter") {
        const onControl = e.target instanceof Element && e.target.closest("button, a, summary")
        if (stage !== "done" || onControl) return
        e.preventDefault()
        next()
        return
      }
      if (!/^[1-9]$/.test(e.key)) return
      const options = stage === "pattern" ? question.options : question.variant?.options
      const choice = stage === "done" ? undefined : options?.[Number(e.key) - 1]
      if (!choice) return
      e.preventDefault()
      if (stage === "pattern") pickPattern(choice)
      else pickVariant(choice)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  if (!question || !stage) return <RoundEnd questions={questions} answers={answers} onNew={onNew} />

  const variantNames = new Map(
    (content.items.get(question.answer)?.item.variants ?? []).map((v) => [
      v.id,
      localize(v.title, lang),
    ])
  )
  const variantName = (id: string) => variantNames.get(id) ?? id
  const last = index === questions.length - 1

  return (
    <Panel
      title={t("drill.progress", { n: index + 1, total: questions.length })}
      actions={
        <span className="font-mono text-12 text-muted-foreground">
          {t("drill.score", { right, answered: answers.length })}
        </span>
      }
    >
      <section
        ref={questionRef}
        tabIndex={-1}
        aria-label={t("drill.brief")}
        className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <p className="text-16 leading-7">
          <MarkdownInline text={localize(question.problem.brief, lang) ?? ""} />
        </p>
      </section>

      <h3 className={cn(LABEL, "mt-4 mb-2")}>{t("drill.whichPattern")}</h3>
      <Options
        label={t("drill.whichPattern")}
        options={question.options}
        name={name}
        answer={question.answer}
        picked={answer?.guess}
        onPick={pickPattern}
      />

      <div aria-live="polite">
        {answer && (
          <p className="mt-3 text-14">
            <strong className={answer.guess === question.answer ? "text-ok" : "text-destructive"}>
              {resultText(question, answer, t, name)}
            </strong>
          </p>
        )}
        {question.variant && answer?.guess === question.answer && (
          <>
            <h3
              ref={variantRef}
              tabIndex={-1}
              className={cn(
                LABEL,
                "mt-3 mb-2 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              )}
            >
              {t("drill.whichVariant")}
            </h3>
            <Options
              label={t("drill.whichVariant")}
              options={question.variant.options}
              name={variantName}
              answer={question.variant.answer}
              picked={answer.variantGuess}
              onPick={pickVariant}
            />
            {answer.variantGuess !== undefined && (
              <p className="mt-3 text-14">
                <strong
                  className={
                    answer.variantGuess === question.variant.answer ? "text-ok" : "text-destructive"
                  }
                >
                  {answer.variantGuess === question.variant.answer
                    ? t("drill.variantRight")
                    : t("drill.variantWrong", { name: variantName(question.variant.answer) })}
                </strong>
              </p>
            )}
          </>
        )}
      </div>

      {stage === "done" && answer && <Reveal question={question} answer={answer} />}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="min-w-0 flex-1 text-12 text-muted-foreground max-md:hidden">
          {t("drill.keys", {
            n: (stage === "variant" ? question.variant?.options : question.options)?.length,
          })}
        </p>
        <Button
          ref={nextRef}
          className="max-md:h-11 max-md:w-full"
          disabled={stage !== "done"}
          onClick={next}
        >
          {last ? t("drill.finish") : t("drill.next")}
          <ArrowRightIcon />
        </Button>
      </div>
    </Panel>
  )
}

// ---------------------------------------------------------------------------------------------
// Recognition

/** Per pattern, the share of its questions answered right lately, weakest first */
function RecognitionList() {
  const { t } = useTranslation()
  const content = useContent()
  const nb = useNotebook()
  const now = useNow()
  const lang = useLang()
  const rows = useMemo(() => weakestFirst(recognitionStats(nb, now)), [nb, now])

  return (
    <Panel title={t("drill.stats.title", { days: RECOGNITION_DAYS })}>
      <p className="mb-2 text-12 text-muted-foreground">{t("drill.stats.hint")}</p>
      {rows.length ? (
        <ul className="-mx-4 -mb-3">
          {rows.map(([itemId, { right, total }]) => {
            const pattern = itemPattern(nb, itemId)
            const label = itemName(content, nb, itemId, lang)
            return (
              <li
                key={itemId}
                className="flex items-center gap-3 border-t px-4 py-2 text-13 max-md:min-h-11"
              >
                <span className="min-w-0 flex-1 truncate">
                  {pattern ? <a href={href.pattern(pattern.id)}>{label}</a> : label}
                </span>
                <span
                  aria-hidden
                  className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-muted"
                >
                  <span
                    className="block h-full rounded-full bg-link"
                    style={{ width: `${(right / total) * 100}%` }}
                  />
                </span>
                <span className="w-24 shrink-0 text-right font-mono text-12 text-muted-foreground">
                  {t("drill.stats.row", { right, total })}
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-13 text-muted-foreground">
          {t("drill.stats.none", { days: RECOGNITION_DAYS })}
        </p>
      )}
    </Panel>
  )
}

/** The Recognition line of a pattern's mastery strip; nothing when it was not asked lately */
export function RecognitionLine({ pattern }: { pattern: Pattern }) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const now = useNow()
  const stat = recognitionOf(nb, pattern, now)
  if (!stat) return null
  return (
    <p className="mt-2 text-13 text-muted-foreground">
      {t("drill.metric", { right: stat.right, total: stat.total, days: RECOGNITION_DAYS })}
    </p>
  )
}

/** Today's task: a short round, after the reviews */
export function DrillTaskCard({ task }: { task: DrillTask }) {
  const { t } = useTranslation()
  return (
    <section
      aria-label={t("nav.drill")}
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border bg-card px-4 py-3"
    >
      <ShuffleIcon aria-hidden className="size-4 shrink-0 text-link" />
      <div className="min-w-0 flex-[1_1_14rem]">
        <p className="font-medium">{t("nav.drill")}</p>
        <p className="text-12 text-muted-foreground">
          {t("drill.today", { count: task.questions, time: durationText(task.minutes, t) })}
        </p>
      </div>
      <Button
        variant="outline"
        className="max-md:h-11 max-md:w-full"
        onClick={() => openDrill(task.questions)}
      >
        {t("drill.start")}
        <ArrowRightIcon />
      </Button>
    </section>
  )
}

// ---------------------------------------------------------------------------------------------
// The page

export function DrillPage() {
  const { t } = useTranslation()
  const content = useContent()
  const nb = useNotebook()
  const now = useNow()
  const samples = useSamples()
  const pool = useMemo(() => drillPatterns(content, nb, now, samples), [content, nb, now, samples])
  // Picked when the round starts, so answering (which changes the notebook) never reshuffles it
  const [round, setRound] = useState(() => ({
    key: 0,
    questions: drillRound({ content, nb, now, samples }, requestedSize ?? ROUND_SIZE, now),
  }))

  useEffect(() => {
    requestedSize = null
  }, [])

  const newRound = () =>
    setRound(({ key }) => ({
      key: key + 1,
      questions: drillRound({ content, nb, now, samples }, ROUND_SIZE, now + key + 1),
    }))

  const open = pool.length >= MIN_PATTERNS && round.questions.length > 0

  return (
    <>
      <PageHeader title={t("nav.drill")}>
        <p className="mt-1 max-w-[76ch] text-14 text-muted-foreground">{t("drill.intro")}</p>
      </PageHeader>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-4">
          {open ? (
            <Round key={round.key} questions={round.questions} onNew={newRound} />
          ) : (
            <Panel>
              <p className="text-14">{t("drill.empty.body", { need: MIN_PATTERNS })}</p>
              <p className="mt-1 font-mono text-12 text-muted-foreground">
                {t("drill.empty.count", { n: pool.length, need: MIN_PATTERNS })}
              </p>
              {pool.length >= MIN_PATTERNS && (
                <Button className="mt-3 max-md:h-11" onClick={newRound}>
                  <ShuffleIcon />
                  {t("drill.empty.start")}
                </Button>
              )}
              {pool.length < MIN_PATTERNS && (
                <Button asChild className="mt-3 max-md:h-11">
                  <a href={href.topic("t_dsa")} className="no-underline hover:no-underline">
                    {t("drill.empty.open")}
                    <ArrowRightIcon />
                  </a>
                </Button>
              )}
            </Panel>
          )}
        </div>
        <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-4">
          <RecognitionList />
        </div>
      </div>
    </>
  )
}
