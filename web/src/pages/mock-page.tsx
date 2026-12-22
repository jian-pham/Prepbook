import { useId, useMemo, useState, type ReactNode } from "react"
import { ArrowRightIcon, EyeOffIcon, ExternalLinkIcon, SquareIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { LevelBadgeForProblemLevel, OutcomeTag, TopicDot } from "@/components/common/badges"
import { PageHeader, Panel } from "@/components/common/page"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { formatClock, minutesOf, useTicker } from "@/components/problem/timer"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { useContent } from "@/content/context"
import { useLocalize } from "@/content/localize"
import { sourceOf } from "@/content/problems"
import { useNow } from "@/lib/clock"
import { dueText, durationText } from "@/lib/time"
import { cn } from "@/lib/utils"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import { attemptsOf, getLive, problemSchedule, problemVariant } from "@/notebook/logic"
import { OUTCOMES, type Outcome } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { findSuggestedProblem } from "@/notebook/suggestions"
import { patternVariants } from "@/notebook/variants"
import { href, navigate } from "@/state/router"
import {
  MOCK_CHECKS,
  MOCK_FRESH_DAYS,
  MOCK_MINUTES,
  MOCK_RUBRIC,
  MOCK_SCORES,
  mockActions,
  mockCandidates,
  mockNote,
  pickMockProblem,
  useMockStore,
  type Mock,
  type MockCriterion,
  type MockInput,
} from "@/state/mock"

const CHOICE =
  "flex min-h-9 cursor-pointer items-center justify-center rounded-md border border-border-strong px-3 py-1.5 has-focus-visible:ring-2 has-focus-visible:ring-ring max-md:min-h-11"

function useMockInput(): MockInput {
  const content = useContent()
  const nb = useNotebook()
  const now = useNow()
  const samples = useSamples()
  const lang = useLang()
  return useMemo(() => ({ content, nb, now, samples, lang }), [content, nb, now, samples, lang])
}

function Header({ actions }: { actions?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <PageHeader
      title={t("nav.mock")}
      crumbs={[{ label: t("nav.today"), href: href.today }]}
      actions={actions}
    />
  )
}

/** Before the start: what a mock is, and how many problems it can pick from */
function MockIntro() {
  const { t } = useTranslation()
  const input = useMockInput()
  const pool = useMemo(() => {
    const got = mockCandidates(input, 2)
    return got.length
      ? { count: got.length, learning: false }
      : {
          count: mockCandidates(input, 1).length,
          learning: true,
        }
  }, [input])

  function start() {
    const problem = pickMockProblem(input)
    if (problem) mockActions.start(problem, Date.now())
  }

  return (
    <>
      <Header />
      <Panel className="max-w-2xl">
        <p className="text-14">
          {t("mock.intro", { minutes: MOCK_MINUTES, days: MOCK_FRESH_DAYS })}
        </p>
        {pool.count > 0 ? (
          <>
            <p className="mt-2 font-mono text-12 text-muted-foreground">
              {t("mock.pool", { count: pool.count })}
            </p>
            {pool.learning && (
              <p className="mt-1 text-13 text-muted-foreground">
                {t("mock.poolLearning", { level: t("level.2") })}
              </p>
            )}
            <Button className="mt-3 max-md:h-11" onClick={start}>
              {t("mock.start")}
              <ArrowRightIcon />
            </Button>
          </>
        ) : (
          <p className="mt-2 text-13 text-muted-foreground">
            {t("mock.noProblem", { days: MOCK_FRESH_DAYS })}
          </p>
        )}
      </Panel>
    </>
  )
}

/** The problem as an interviewer gives it: its brief and the statement, no pattern */
function MockStatement({ mock }: { mock: Mock }) {
  const { t } = useTranslation()
  const content = useContent()
  const localize = useLocalize()
  const { problem } = mock
  const brief = localize(findSuggestedProblem(content, problem.url)?.problem.brief)
  return (
    <Panel title={t("problem.statement")}>
      <p className="flex flex-wrap items-center gap-2 text-15 font-semibold">
        {problem.title}
        <LevelBadgeForProblemLevel level={problem.level.toLowerCase()} />
      </p>
      <p className={cn("mt-1 text-14", !brief && "text-muted-foreground")}>
        {brief ?? t("mock.noBrief")}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button asChild variant="outline" className="max-md:h-11">
          <a
            href={problem.url}
            target="_blank"
            rel="noopener noreferrer"
            className="no-underline hover:no-underline"
          >
            {t("problem.open")}
            <ExternalLinkIcon />
          </a>
        </Button>
        <span className="font-mono text-12 text-muted-foreground">{sourceOf(problem.url)}</span>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-12 text-muted-foreground">
        <EyeOffIcon className="size-3.5" aria-hidden />
        {t("mock.hidden")}
      </p>
    </Panel>
  )
}

/** The 45 minutes: the countdown, the steps to say aloud, and Stop */
function MockRunning({ mock }: { mock: Mock }) {
  const { t } = useTranslation()
  const now = useTicker(true)
  const [confirm, setConfirm] = useState(false)
  const left = MOCK_MINUTES * 60_000 - Math.max(0, now - mock.startedAt)
  const over = left < 0

  return (
    <>
      <Header
        actions={
          <Button variant="destructive" className="max-md:h-11" onClick={() => setConfirm(true)}>
            {t("mock.abandon")}
          </Button>
        }
      />
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t("mock.abandonTitle")}
        description={t("mock.abandonText")}
        action={t("mock.abandonAction")}
        destructive
        onConfirm={mockActions.end}
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,22rem)] lg:gap-6">
        <MockStatement mock={mock} />
        <div className="flex min-w-0 flex-col gap-5">
          <Panel title={over ? t("mock.overtime") : t("mock.timeLeft")}>
            <span
              role="timer"
              className={cn(
                "font-mono text-24 leading-tight font-semibold tabular-nums",
                over && "text-warn"
              )}
            >
              {over ? `+${formatClock(-left)}` : formatClock(left)}
            </span>
          </Panel>
          <Panel title={t("mock.checklist")}>
            <ul className="-my-1">
              {MOCK_CHECKS.map((key) => (
                <li key={key}>
                  <label className="flex cursor-pointer items-start gap-2.5 py-1.5 max-md:min-h-11">
                    <Checkbox
                      className="mt-1"
                      checked={mock.checks.includes(key)}
                      onCheckedChange={(on) => mockActions.toggleCheck(key, on === true)}
                    />
                    <span className="min-w-0">
                      <span className="block text-14 font-medium">{t(`mock.check.${key}`)}</span>
                      <span className="block text-12 text-muted-foreground">
                        {t(`mock.checkHint.${key}`)}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </Panel>
          <Button className="h-11 w-full text-14" onClick={() => mockActions.stop(Date.now())}>
            <SquareIcon />
            {t("mock.stop")}
          </Button>
        </div>
      </div>
    </>
  )
}

/** One rubric line: 1 to 4 */
function ScoreChoice({
  criterion,
  value,
  onChange,
}: {
  criterion: MockCriterion
  value: number | undefined
  onChange: (score: number) => void
}) {
  const { t } = useTranslation()
  const name = useId()
  return (
    <fieldset className="py-2">
      <legend className="text-14 font-medium">{t(`mock.rubric.${criterion}`)}</legend>
      <p className="mb-1.5 text-12 text-muted-foreground">{t(`mock.rubricHint.${criterion}`)}</p>
      <div className="grid max-w-80 grid-cols-4 gap-1.5">
        {MOCK_SCORES.map((score) => (
          <label
            key={score}
            className={cn(
              CHOICE,
              "font-mono has-checked:border-ring has-checked:bg-info-bg has-checked:text-link"
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === score}
              onChange={() => onChange(score)}
            />
            {score}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const OUTCOME_CHECKED: Record<Outcome, string> = {
  alone: "has-checked:border-ok-fill has-checked:bg-ok-bg",
  hint: "has-checked:border-warn has-checked:bg-warn-bg",
  solution: "has-checked:border-destructive has-checked:bg-danger-bg",
}

/** After the clock: score yourself, say how it went, and log it */
function MockAssess({ mock }: { mock: Mock }) {
  const { t } = useTranslation()
  const outcomeName = useId()
  const [scores, setScores] = useState<Partial<Record<MockCriterion, number>>>({})
  const [outcome, setOutcome] = useState<Outcome>()
  const elapsed = (mock.stoppedAt ?? mock.startedAt) - mock.startedAt
  const minutes = minutesOf(elapsed) ?? 1
  const complete = MOCK_RUBRIC.every((key) => scores[key] !== undefined) && outcome !== undefined

  function log() {
    if (!outcome || !complete) return
    const { problem } = mock
    const known = getLive(notebookActions.get().problems, problem.id)
    const id = known
      ? known.id
      : notebookActions.addProblem({
          url: problem.url,
          title: problem.title,
          level: problem.level,
          patternIds: problem.patternIds,
        })
    const note = mockNote(minutes, scores as Record<MockCriterion, number>, mock.checks, {
      title: (m, limit) => t("mock.noteTitle", { minutes: m, limit }),
      criterion: (key) => t(`mock.rubric.${key}`),
      check: (key) => t(`mock.check.${key}`),
      checksDone: (list) => t("mock.noteChecks", { list }),
      checksNone: t("mock.noteNoChecks"),
    })
    const attemptId = notebookActions.logAttempt(id, {
      outcome,
      minutes,
      mistakes: [],
      note,
      code: "",
      lang: "",
    })
    const { dueAt } = problemSchedule(attemptsOf(notebookActions.get(), id))
    toast.success(t("attempt.saved", { when: dueText(dueAt, t) }))
    mockActions.logged(attemptId)
  }

  return (
    <>
      <Header />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,22rem)] lg:gap-6">
        <Panel title={t("mock.assess")}>
          <p className="font-mono text-12 text-muted-foreground">
            {t("mock.elapsed", { time: durationText(minutes, t) })}
          </p>
          <p className="mt-1 text-12 text-muted-foreground">{t("mock.scale")}</p>
          <form
            className="mt-2"
            onSubmit={(e) => {
              e.preventDefault()
              log()
            }}
          >
            <div className="divide-y">
              {MOCK_RUBRIC.map((key) => (
                <ScoreChoice
                  key={key}
                  criterion={key}
                  value={scores[key]}
                  onChange={(score) => setScores((s) => ({ ...s, [key]: score }))}
                />
              ))}
            </div>
            <fieldset className="mt-3 border-t pt-3">
              <legend className="sr-only">{t("attempt.outcomeQuestion")}</legend>
              <p aria-hidden className="mb-2 text-14 font-medium">
                {t("attempt.outcomeQuestion")}
              </p>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2">
                {OUTCOMES.map((o) => (
                  <label key={o} className={cn(CHOICE, "flex-col items-start", OUTCOME_CHECKED[o])}>
                    <input
                      type="radio"
                      name={outcomeName}
                      className="sr-only"
                      checked={outcome === o}
                      onChange={() => setOutcome(o)}
                    />
                    <span className="text-14 font-medium">{t(`outcome.${o}`)}</span>
                    <span className="text-12 text-muted-foreground">
                      {t(`attempt.outcomeHint.${o}`)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button type="submit" className="max-md:h-11" disabled={!complete}>
                {t("mock.log")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="max-md:h-11"
                onClick={() => mockActions.resume(Date.now())}
              >
                {t("mock.backToClock")}
              </Button>
              {!complete && <span className="text-12 text-faint">{t("mock.pickAll")}</span>}
            </div>
          </form>
        </Panel>
        <MockStatement mock={mock} />
      </div>
    </>
  )
}

/** Logged: now the patterns and the variant are shown */
function MockReveal({ mock }: { mock: Mock }) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const content = useContent()
  const samples = useSamples()
  const lang = useLang()
  const { problem } = mock
  const attempt = mock.attemptId ? getLive(nb.attempts, mock.attemptId) : undefined
  const patternIds = getLive(nb.problems, problem.id)?.patternIds ?? problem.patternIds
  const patterns = patternIds.map((id) => getLive(nb.patterns, id)).filter((p) => p !== undefined)
  const again = () => mockActions.end()
  const close = () => {
    mockActions.end()
    navigate(href.today)
  }

  return (
    <>
      <Header
        actions={
          <>
            <Button className="max-md:h-11" onClick={again}>
              {t("mock.again")}
            </Button>
            <Button variant="outline" className="max-md:h-11" onClick={close}>
              {t("session.backToday")}
            </Button>
          </>
        }
      />
      <div className="flex max-w-2xl flex-col gap-4">
        <Panel title={t("mock.reveal")}>
          <p className="flex flex-wrap items-center gap-2 text-15 font-semibold">
            {problem.title}
            {attempt && <OutcomeTag outcome={attempt.outcome} />}
            {attempt?.minutes != null && (
              <span className="font-mono text-12 font-normal text-muted-foreground">
                {t("duration.minutes", { count: attempt.minutes })}
              </span>
            )}
          </p>
          <ul className="mt-2 space-y-1.5">
            {patterns.map((pattern) => {
              const topic = getLive(nb.topics, pattern.topicId)
              const variantId = problemVariant(nb, problem.id, pattern, samples)
              const variant = patternVariants(content, pattern, lang).find(
                (v) => v.id === variantId
              )
              return (
                <li key={pattern.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  {topic && <TopicDot color={topic.color} />}
                  <a href={href.pattern(pattern.id)} className="text-14 font-medium max-md:py-3">
                    {pattern.name}
                  </a>
                  {variant && (
                    <span className="text-13 text-muted-foreground">
                      {t("mock.variant", { variant: variant.title })}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
          <Button asChild variant="outline" className="mt-3 max-md:h-11">
            <a href={href.problem(problem.id)} className="no-underline hover:no-underline">
              {t("mock.openProblem")}
              <ArrowRightIcon />
            </a>
          </Button>
        </Panel>
      </div>
    </>
  )
}

/** #/mock: a timed interview on a random problem, its patterns shown only at the end */
export function MockPage() {
  const mock = useMockStore((s) => s.mock)
  if (!mock) return <MockIntro />
  if (mock.attemptId) return <MockReveal mock={mock} />
  if (mock.stoppedAt !== null) return <MockAssess mock={mock} />
  return <MockRunning mock={mock} />
}
