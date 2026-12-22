import { Fragment, useId, useMemo } from "react"
import type { TFunction } from "i18next"
import { CalendarClockIcon, XIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { TopicDot } from "@/components/common/badges"
import { INPUT, SELECT } from "@/components/common/editing"
import { Panel } from "@/components/common/page"
import { useTopicTrack } from "@/components/shell/track-switch"
import { Tag, type Tone } from "@/components/tag"
import { Button } from "@/components/ui/button"
import { useContent } from "@/content/context"
import { localeOf, type Lang } from "@/i18n/languages"
import { useNow } from "@/lib/clock"
import { dayKey } from "@/lib/dates"
import { durationText } from "@/lib/time"
import { cn } from "@/lib/utils"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import { getLive, topicsOf } from "@/notebook/logic"
import {
  FALLBACK_PATTERN_MINUTES,
  HOURS_PER_WEEK,
  parseDay,
  timeLeft,
  topicPlan,
  type InterviewPlan,
  type PlanState,
  type Track,
} from "@/notebook/plan"
import type { Pattern } from "@/notebook/schema"
import { href } from "@/state/router"
import { uiActions, useUiStore } from "@/state/ui"

// The interview plan of a topic (notebook/plan.ts): the date and hours a week are set on the
// topic page; the sidebar and Today show one line of it. Nothing shows until a date is set.

export function useTopicPlan(topicId: string, track: Track): InterviewPlan | undefined {
  const content = useContent()
  const nb = useNotebook()
  const now = useNow()
  const samples = useSamples()
  const interviewDate = useUiStore((s) => s.interviewDate)
  const hoursPerWeek = useUiStore((s) => s.hoursPerWeek)
  return useMemo(
    () => topicPlan(content, nb, topicId, track, now, samples, { interviewDate, hoursPerWeek }),
    [content, nb, topicId, track, now, samples, interviewDate, hoursPerWeek]
  )
}

/** "còn 6 tuần", "còn 9 ngày", "hôm nay": read inside "Phỏng vấn {{time}}" */
function timeLeftText(daysLeft: number, t: TFunction): string {
  if (daysLeft === 0) return t("plan.isToday")
  const { unit, count } = timeLeft(daysLeft)
  return unit === "days" ? t("plan.daysLeft", { count }) : t("plan.weeksLeft", { count })
}

const STATE_TONE: Record<PlanState, Tone> = {
  done: "ok",
  onTrack: "ok",
  ahead: "ok",
  behind: "warn",
  past: "neutral",
}

function stateText(plan: InterviewPlan, t: TFunction): string {
  switch (plan.state) {
    case "behind":
      return t("plan.state.behind", { count: plan.behind })
    case "ahead":
      return t("plan.state.ahead", { count: plan.spareWeeks })
    default:
      return t(`plan.state.${plan.state}`)
  }
}

/** A YYYY-MM-DD day in the reader's locale */
const formatDay = (day: string, lang: Lang) =>
  new Date(parseDay(day) ?? 0).toLocaleDateString(localeOf(lang))

/** "Tuần này: Sliding Window, Prefix Sum", each a link to its pattern */
function WeekLine({ label, patterns }: { label: string; patterns: Pattern[] }) {
  return (
    <p className="text-13">
      <span className="text-muted-foreground">{label}: </span>
      {patterns.map((pattern, i) => (
        <Fragment key={pattern.id}>
          {i > 0 && ", "}
          <a href={href.pattern(pattern.id)} className="max-md:inline-block max-md:py-2.5">
            {pattern.name}
          </a>
        </Fragment>
      ))}
    </p>
  )
}

function PlanBody({
  plan,
  track,
  offered,
}: {
  plan: InterviewPlan
  track: Track
  offered: boolean
}) {
  const { t } = useTranslation()
  const lang = useLang()
  const [thisWeek = [], nextWeek = []] = plan.weeks
  return (
    <div className="mb-3 space-y-1.5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-15 font-semibold">
          {t("plan.summary", { time: timeLeftText(plan.daysLeft, t) })}
        </span>
        <Tag tone={STATE_TONE[plan.state]}>{stateText(plan, t)}</Tag>
      </p>
      {plan.state !== "done" && (
        <p className="font-mono text-12 text-muted-foreground">
          {t("plan.left", { count: plan.left.length, time: durationText(plan.minutes, t) })}
          {plan.finish && ` · ${t("plan.finish", { date: formatDay(plan.finish, lang) })}`}
        </p>
      )}
      {plan.state === "behind" && (
        <p className="text-12 text-muted-foreground">
          {offered && track === "full" ? t("plan.behindHintFast") : t("plan.behindHint")}
        </p>
      )}
      {plan.state === "past" && (
        <p className="text-12 text-muted-foreground">{t("plan.pastHint")}</p>
      )}
      {plan.state !== "past" && thisWeek.length > 0 && (
        <WeekLine label={t("plan.thisWeek")} patterns={thisWeek} />
      )}
      {plan.state !== "past" && nextWeek.length > 0 && (
        <WeekLine label={t("plan.nextWeek")} patterns={nextWeek} />
      )}
    </div>
  )
}

/** The topic page's plan: the interview date and hours a week, set inline, and the weeks ahead */
export function PlanPanel({ topicId, className }: { topicId: string; className?: string }) {
  const { t } = useTranslation()
  const now = useNow()
  const dateId = useId()
  const hoursId = useId()
  const { track, offered } = useTopicTrack(topicId)
  const plan = useTopicPlan(topicId, track)
  const date = useUiStore((s) => s.interviewDate)
  const hours = useUiStore((s) => s.hoursPerWeek)
  const choices: readonly number[] = HOURS_PER_WEEK
  // A value saved outside the choices stays selectable
  const options = choices.includes(hours) ? choices : [...choices, hours].sort((a, b) => a - b)

  return (
    <Panel title={t("plan.title")} className={className}>
      {plan ? (
        <PlanBody plan={plan} track={track} offered={offered} />
      ) : (
        <p className="mb-3 text-13 text-muted-foreground">{t("plan.invite")}</p>
      )}
      <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
        <div className="space-y-1">
          <label htmlFor={dateId} className="block text-12 text-muted-foreground">
            {t("plan.date")}
          </label>
          <input
            id={dateId}
            type="date"
            className={cn(INPUT, "w-auto text-13 max-md:h-11")}
            value={date ?? ""}
            min={dayKey(now)}
            onChange={(e) =>
              uiActions.setInterviewDate(
                parseDay(e.target.value) === undefined ? null : e.target.value
              )
            }
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={hoursId} className="block text-12 text-muted-foreground">
            {t("plan.hours")}
          </label>
          <select
            id={hoursId}
            className={cn(SELECT, "max-md:h-11")}
            value={hours}
            onChange={(e) => uiActions.setHoursPerWeek(Number(e.target.value))}
          >
            {options.map((h) => (
              <option key={h} value={h}>
                {durationText(h * 60, t)}
              </option>
            ))}
          </select>
        </div>
        {date && (
          <Button
            variant="ghost"
            size="sm"
            className="max-md:h-11"
            onClick={() => uiActions.setInterviewDate(null)}
          >
            <XIcon />
            {t("plan.clear")}
          </Button>
        )}
      </div>
      {plan && (
        <p className="mt-2 text-12 text-faint">
          {t("plan.note", { time: durationText(FALLBACK_PATTERN_MINUTES, t) })}
        </p>
      )}
    </Panel>
  )
}

/** One line for the topic sidebar: "Phỏng vấn còn 6 tuần · Kịp tiến độ"; nothing without a date */
export function PlanSummary({ topicId, onNavigate }: { topicId: string; onNavigate?: () => void }) {
  const { t } = useTranslation()
  const { track } = useTopicTrack(topicId)
  const plan = useTopicPlan(topicId, track)
  if (!plan) return null
  return (
    <a
      href={href.topic(topicId)}
      onClick={onNavigate}
      className="flex items-center gap-1.5 text-12 text-muted-foreground no-underline hover:text-foreground max-md:min-h-11"
    >
      <CalendarClockIcon aria-hidden className="size-3.5 shrink-0" />
      <span className="min-w-0">
        {t("plan.summary", { time: timeLeftText(plan.daysLeft, t) })}
        {" · "}
        <span className={cn(plan.state === "behind" && "text-warn")}>{stateText(plan, t)}</span>
      </span>
    </a>
  )
}

/**
 * Today's header line: "DSA · Phỏng vấn còn 6 tuần · tuần này: Sliding Window", for the topic
 * opened last (else the first). Nothing without a date, once it has passed, or when all is done.
 */
export function TodayPlanLine() {
  const { t } = useTranslation()
  const nb = useNotebook()
  const lastTopicId = useUiStore((s) => s.lastTopicId)
  const topic = getLive(nb.topics, lastTopicId) ?? topicsOf(nb)[0]
  const { track } = useTopicTrack(topic?.id ?? "")
  const plan = useTopicPlan(topic?.id ?? "", track)
  if (!topic || !plan || plan.state === "done" || plan.state === "past") return null
  const thisWeek = plan.weeks[0] ?? []
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-14 text-muted-foreground">
      <CalendarClockIcon aria-hidden className="size-4 shrink-0" />
      <TopicDot color={topic.color} />
      <a href={href.topic(topic.id)}>{topic.name}</a>
      <span aria-hidden>·</span>
      <span>{t("plan.summary", { time: timeLeftText(plan.daysLeft, t) })}</span>
      <span aria-hidden>·</span>
      <span>{t("plan.thisWeekLine", { names: thisWeek.map((p) => p.name).join(", ") })}</span>
      {plan.state === "behind" && (
        <>
          <span aria-hidden>·</span>
          <span className="text-warn">{stateText(plan, t)}</span>
        </>
      )}
    </p>
  )
}
