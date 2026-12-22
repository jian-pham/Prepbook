import { useId, useMemo } from "react"
import type { TFunction } from "i18next"
import { ArrowRightIcon, LayersIcon, ListXIcon, RotateCcwIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { LevelBar, OutcomeTag, TopicDot } from "@/components/common/badges"
import { SELECT } from "@/components/common/editing"
import { TodayPlanLine } from "@/components/common/interview-plan"
import { PageHeader, Panel } from "@/components/common/page"
import { practiceLabel } from "@/components/pattern/pattern-lesson"
import { LABEL } from "@/components/section"
import { SessionStart } from "@/components/session/session-start"
import { useTopicNext } from "@/components/shell/track-switch"
import { Tag, type Tone } from "@/components/tag"
import { Button } from "@/components/ui/button"
import { useContent } from "@/content/context"
import type { Priority } from "@/content/schema"
import { DrillTaskCard } from "@/pages/drill-page"
import { InboxQuickAdd } from "@/pages/inbox-page"
import { useNow } from "@/lib/clock"
import { dayKey } from "@/lib/dates"
import { dueText, durationText } from "@/lib/time"
import { cn } from "@/lib/utils"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import {
  GOT_IT_PROBLEMS,
  activityByDay,
  attemptsOf,
  getLive,
  inboxOf,
  liveValues,
  streakDays,
  topicStatus,
  topicsOf,
  weekActivity,
} from "@/notebook/logic"
import { trackFilter } from "@/notebook/plan"
import type { Notebook, Topic } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import {
  planTaskCount,
  todayPlan,
  type LearnTask,
  type ReviewTask,
  type TodayPlan,
} from "@/notebook/today"
import { href, navigate } from "@/state/router"
import { DAILY_MINUTES, uiActions, useUiStore } from "@/state/ui"

/** Opens the step: the pattern, or the problem of a practice step (added to the pattern first) */
function openLearn(task: LearnTask) {
  const { step, pattern } = task
  if (step.kind !== "practice") return navigate(href.pattern(pattern.id))
  const { problem } = step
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

const reviewHref = (task: ReviewTask) =>
  task.kind === "problem" ? href.problem(task.problem.id) : href.review

function stepText(task: LearnTask, t: TFunction): string {
  const { step } = task
  switch (step.kind) {
    case "explain":
      return t("today.step.explain")
    case "checkpoint":
      return t("today.step.checkpoint", { section: t(`section.${step.key}.title`) })
    case "practice":
      return t("today.step.practice", {
        role: practiceLabel(t, step.practice, step.index),
        title: step.problem.title,
      })
    case "more":
      return t("today.step.more", { n: GOT_IT_PROBLEMS, level: t("level.2") })
    case "study":
      return step.theory
        ? t("today.step.theory", { done: t("pattern.theoryDone") })
        : t("today.step.study")
  }
}

const PRIORITY_TONE: Partial<Record<Priority, Tone>> = { must: "warn", important: "link" }

/** The daily budget, in minutes: Today plans the due reviews first, then new learning */
export function DailyBudgetSelect({ className }: { className?: string }) {
  const { t } = useTranslation()
  const id = useId()
  const value = useUiStore((s) => s.dailyMinutes)
  const choices: readonly number[] = DAILY_MINUTES
  // A value saved by hand outside the choices stays selectable
  const options = choices.includes(value) ? choices : [...choices, value].sort((a, b) => a - b)
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <label htmlFor={id} className="text-13 text-muted-foreground">
        {t("today.budget")}
      </label>
      <select
        id={id}
        className={cn(SELECT, "max-md:h-11")}
        value={value}
        onChange={(e) => uiActions.setDailyMinutes(Number(e.target.value))}
      >
        {options.map((minutes) => (
          <option key={minutes} value={minutes}>
            {durationText(minutes, t)}
          </option>
        ))}
      </select>
    </span>
  )
}

function LearnCard({ plan }: { plan: TodayPlan }) {
  const { t } = useTranslation()
  const { learn } = plan
  const tone = learn?.priority && PRIORITY_TONE[learn.priority]

  return (
    <Panel title={t("today.learnNext")} actions={<DailyBudgetSelect />}>
      {learn ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="min-w-0 flex-[1_1_16rem]">
            <div className="flex items-center gap-2 text-12 text-muted-foreground">
              <TopicDot color={learn.topic.color} />
              <span className="truncate">{learn.topic.name}</span>
            </div>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <a href={href.pattern(learn.pattern.id)} className="text-16 font-semibold">
                {learn.pattern.name}
              </a>
              {tone && learn.priority && learn.priority !== "optional" && (
                <Tag tone={tone}>{t(`today.priority.${learn.priority}`)}</Tag>
              )}
            </p>
            <p className="text-13 text-muted-foreground">
              {learn.stepNumber !== undefined && learn.stepCount !== undefined && (
                <span className="font-mono">
                  {t("today.stepOf", { k: learn.stepNumber, n: learn.stepCount })}
                  {" · "}
                </span>
              )}
              {stepText(learn, t)}
              {" · "}
              <span className="font-mono whitespace-nowrap">{durationText(learn.minutes, t)}</span>
            </p>
          </div>
          <Button className="max-md:h-11 max-md:w-full" onClick={() => openLearn(learn)}>
            {learn.level > 0 ? t("today.continue") : t("today.startLearning")}
            <ArrowRightIcon />
          </Button>
        </div>
      ) : (
        <p className="text-13 text-muted-foreground">
          {plan.learnWaits ? t("today.learnWaits") : t("today.nothingToLearn")}
        </p>
      )}
    </Panel>
  )
}

function patternNames(nb: Notebook, ids: string[]) {
  return ids
    .map((id) => getLive(nb.patterns, id)?.name)
    .filter(Boolean)
    .join(", ")
}

/** One review; the whole row opens it */
function ReviewRow({ task, nb, now }: { task: ReviewTask; nb: Notebook; now: number }) {
  const { t } = useTranslation()
  const row =
    "relative flex items-center gap-3 border-b px-4 py-2.5 last:border-b-0 hover:bg-muted/50 max-md:min-h-11"
  const minutes = (
    <span className="shrink-0 font-mono text-12 text-muted-foreground">
      {durationText(task.minutes, t)}
    </span>
  )
  if (task.kind === "problem") {
    const { problem } = task
    const last = attemptsOf(nb, problem.id).at(-1)
    const topic = getLive(nb.topics, getLive(nb.patterns, problem.patternIds[0])?.topicId)
    return (
      <li className={row}>
        <RotateCcwIcon className="size-4 shrink-0 text-warn" aria-hidden />
        <div className="min-w-0 flex-1">
          <a href={reviewHref(task)} className="font-medium after:absolute after:inset-0">
            {problem.title}
          </a>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-12 text-muted-foreground">
            {topic && <TopicDot color={topic.color} />}
            <span>{patternNames(nb, problem.patternIds)}</span>
            <span aria-hidden>·</span>
            <span className={cn(task.overdue > 0 && "text-warn")}>
              {dueText(task.dueAt, t, now)}
            </span>
            {last && <OutcomeTag outcome={last.outcome} />}
          </div>
        </div>
        {minutes}
      </li>
    )
  }
  const topic = getLive(nb.topics, task.pattern.topicId)
  return (
    <li className={row}>
      <LayersIcon className="size-4 shrink-0 text-purple" aria-hidden />
      <div className="min-w-0 flex-1">
        <a href={reviewHref(task)} className="font-medium after:absolute after:inset-0">
          {t("today.cardsTask", { count: task.cards.length })}
        </a>
        <div className="flex flex-wrap items-center gap-x-2 text-12 text-muted-foreground">
          {topic && <TopicDot color={topic.color} />}
          <span>{task.pattern.name}</span>
        </div>
      </div>
      {minutes}
    </li>
  )
}

const reviewKey = (task: ReviewTask) =>
  task.kind === "problem" ? task.problem.id : `cards-${task.pattern.id}`

function ReviewsPanel({ plan, nb, now }: { plan: TodayPlan; nb: Notebook; now: number }) {
  const { t } = useTranslation()
  const overflowId = useId()
  const { reviews, overflow } = plan

  return (
    <Panel title={t("today.reviews", { count: reviews.length + overflow.length })}>
      {reviews.length ? (
        <div className="-mx-4 -my-3">
          <ul>
            {reviews.map((task) => (
              <ReviewRow key={reviewKey(task)} task={task} nb={nb} now={now} />
            ))}
          </ul>
          {overflow.length > 0 && (
            <section aria-labelledby={overflowId} className="border-t">
              <div className="bg-muted/50 px-4 py-2">
                <h3 id={overflowId} className={LABEL}>
                  {t("today.overflow", {
                    count: overflow.length,
                    time: durationText(plan.overflowMinutes, t),
                  })}
                </h3>
                <p className="text-12 text-muted-foreground">{t("today.overflowHint")}</p>
              </div>
              <ul className="border-t">
                {overflow.map((task) => (
                  <ReviewRow key={reviewKey(task)} task={task} nb={nb} now={now} />
                ))}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <p className="text-13 text-muted-foreground">{t("today.noReviews")}</p>
      )}
    </Panel>
  )
}

function Stat({
  label,
  value,
  unit,
  valueClass,
}: {
  label: string
  value: number
  unit?: string
  valueClass?: string
}) {
  return (
    <div className="min-w-0 bg-card px-3 py-2">
      <dt className="text-12 text-muted-foreground">{label}</dt>
      <dd className="flex flex-wrap items-baseline gap-x-1.5">
        <span className={cn("font-mono text-16 font-semibold", valueClass)}>{value}</span>
        {unit && <span className="text-12 text-muted-foreground">{unit}</span>}
      </dd>
    </div>
  )
}

/** Streak, due, solved alone, last 7 days: a small row, not the point of the page */
function StatsRow({
  plan,
  nb,
  now,
  activity,
}: {
  plan: TodayPlan
  nb: Notebook
  now: number
  activity: Map<string, number>
}) {
  const { t } = useTranslation()
  const due = [...plan.reviews, ...plan.overflow]
  const dueCount = due.reduce((n, x) => n + (x.kind === "cards" ? x.cards.length : 1), 0)
  const overdue = due.filter((x) => x.overdue > 0).length
  const solvedAlone = liveValues(nb.problems).filter((p) =>
    attemptsOf(nb, p.id).some((a) => a.outcome === "alone")
  ).length

  return (
    <div>
      <dl
        aria-label={t("today.stats")}
        className="grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border sm:grid-cols-4"
      >
        <Stat
          label={t("today.streak")}
          value={streakDays(activity, now)}
          unit={t("today.streakUnit")}
        />
        <Stat
          label={t("today.due")}
          value={dueCount}
          unit={overdue ? t("today.overdue", { count: overdue }) : undefined}
          valueClass={dueCount > 0 ? "text-warn" : undefined}
        />
        <Stat
          label={t("today.solvedAlone")}
          value={solvedAlone}
          unit={t("today.solvedAloneUnit")}
          valueClass="text-ok"
        />
        <Stat
          label={t("today.week")}
          value={weekActivity(activity, now)}
          unit={t("today.weekUnit")}
        />
      </dl>
      <a
        href={href.mistakes}
        className="mt-1.5 inline-flex items-center gap-1.5 text-13 max-md:min-h-11"
      >
        <ListXIcon aria-hidden className="size-3.5 shrink-0" />
        {t("mistakes.openLog")}
      </a>
    </div>
  )
}

const HEAT = ["bg-border", "bg-ok-fill/30", "bg-ok-fill/55", "bg-ok-fill/80", "bg-ok-fill"] as const

/** The last 20 weeks, one square per day, darker for more problems tried and cards reviewed */
function ActivityGrid({ activity, now }: { activity: Map<string, number>; now: number }) {
  const { t } = useTranslation()
  const weeks = 20
  const cells = useMemo(() => {
    const today = new Date(now)
    const end = new Date(today)
    end.setDate(end.getDate() + (6 - ((today.getDay() + 6) % 7))) // through Sunday
    const list: { key: string; count: number; future: boolean }[] = []
    const d = new Date(end)
    d.setDate(d.getDate() - weeks * 7 + 1)
    for (let i = 0; i < weeks * 7; i++) {
      const key = dayKey(d.getTime())
      list.push({ key, count: activity.get(key) ?? 0, future: d.getTime() > now })
      d.setDate(d.getDate() + 1)
    }
    return list
  }, [activity, now])
  const total = cells.reduce((sum, c) => sum + c.count, 0)
  const level = (n: number) => (n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4)

  return (
    <div>
      <div
        role="img"
        aria-label={t("today.activityLabel", { count: total, weeks })}
        className="grid grid-flow-col grid-rows-7 gap-0.75"
        style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 10px))` }}
      >
        {cells.map((c) => (
          <span
            key={c.key}
            title={`${c.key}: ${c.count}`}
            className={cn(
              "size-2.5 rounded-[2px]",
              c.future ? "bg-transparent" : HEAT[level(c.count)]
            )}
          />
        ))}
      </div>
      <p className="mt-2 text-12 text-muted-foreground">
        {t("today.activitySummary", { count: total, weeks })}
      </p>
    </div>
  )
}

export function TodayPage() {
  const { t } = useTranslation()
  const content = useContent()
  const lang = useLang()
  const nb = useNotebook()
  const now = useNow()
  const samples = useSamples()
  const budget = useUiStore((s) => s.dailyMinutes)
  const lastTopicId = useUiStore((s) => s.lastTopicId)
  const tracks = useUiStore((s) => s.trackByTopic)
  const plan = useMemo(
    () => todayPlan({ content, nb, now, samples, lang, lastTopicId, tracks }, budget),
    [content, nb, now, samples, lang, lastTopicId, tracks, budget]
  )
  const activity = useMemo(() => activityByDay(nb), [nb])
  // Topic cards count the patterns of each topic's track, like its sidebar
  const onTracks = useMemo(() => trackFilter(content, nb, tracks), [content, nb, tracks])
  const isNew = liveValues(nb.patterns).length === 0
  const taskCount = planTaskCount(plan)
  const inbox = inboxOf(nb)
  const date = new Date(now).toLocaleDateString(lang === "vi" ? "vi-VN" : "en-US", {
    weekday: "long",
    day: "numeric",
    month: "numeric",
  })

  return (
    <>
      <PageHeader
        title={
          isNew
            ? t("today.titleNew")
            : taskCount
              ? t("today.title", { count: taskCount, time: durationText(plan.minutes, t) })
              : t("today.titleEmpty")
        }
        docTitle={t("nav.today")}
        crumbs={[{ label: date }]}
        actions={<SessionStart plan={plan} learnText={(task) => stepText(task, t)} />}
      >
        {taskCount > 0 && (
          <p className="mt-1 text-14 text-muted-foreground">
            {t("today.ofBudget", { time: durationText(plan.budget, t) })}
          </p>
        )}
        <TodayPlanLine />
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-4">
          {isNew ? (
            <Panel>
              <p className="text-14 text-muted-foreground">{t("today.newNotebook")}</p>
              <Button asChild className="mt-3 max-md:h-11">
                <a href={href.topic("t_dsa")} className="no-underline hover:no-underline">
                  {t("today.openSuggestions")}
                  <ArrowRightIcon />
                </a>
              </Button>
            </Panel>
          ) : (
            <LearnCard plan={plan} />
          )}
          {(!isNew || plan.reviews.length > 0) && <ReviewsPanel plan={plan} nb={nb} now={now} />}
          {plan.drill && <DrillTaskCard task={plan.drill} />}
          {!isNew && <StatsRow plan={plan} nb={nb} now={now} activity={activity} />}
        </div>

        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <Panel
            title={t("today.inbox", { count: inbox.length })}
            actions={
              <a href={href.inbox} className="text-13 max-md:py-3">
                {t("today.openInbox")}
              </a>
            }
          >
            <InboxQuickAdd compact />
            {inbox.length > 0 && (
              <ul className="mt-2.5 space-y-1">
                {inbox.slice(0, 3).map((item) => (
                  <li key={item.id} className="truncate text-13">
                    <a href={href.inbox} className="max-md:inline-block max-md:py-3">
                      {item.title || item.url}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title={t("today.activity")}>
            <ActivityGrid activity={activity} now={now} />
          </Panel>
        </div>
      </div>

      <h2 className="mb-2.5 text-15 font-semibold">{t("today.topics")}</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
        {topicsOf(nb).map((topic) => (
          <TopicCard
            key={topic.id}
            topic={topic}
            status={topicStatus(nb, topic.id, now, samples, onTracks)}
          />
        ))}
      </div>
    </>
  )
}

/** A topic's progress on its track, and the same Next as its sidebar and Today's rule */
function TopicCard({ topic, status }: { topic: Topic; status: ReturnType<typeof topicStatus> }) {
  const { t } = useTranslation()
  const next = useTopicNext(topic.id)
  return (
    <a
      href={href.topic(topic.id)}
      className="block rounded-md border bg-card px-3.5 py-3 text-foreground no-underline hover:border-border-strong hover:no-underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <div className="flex items-center gap-2 font-semibold">
        <TopicDot color={topic.color} />
        <span className="min-w-0 flex-1 truncate">{topic.name}</span>
        <span className="font-mono text-13 font-normal text-muted-foreground">{status.pct}%</span>
      </div>
      <div className="my-2">
        <LevelBar byLevel={status.byLevel} />
      </div>
      <div className="font-mono text-12 text-muted-foreground">
        {t("topic.counts", {
          done: status.byLevel[2] + status.byLevel[3],
          total: status.total,
          solved: status.solvedAlone,
        })}
      </div>
      <div className="truncate text-13 text-muted-foreground">
        {next
          ? t("topic.next", { name: next.name })
          : status.total
            ? t("topic.allGotIt")
            : t("topic.noPatterns")}
      </div>
    </a>
  )
}
