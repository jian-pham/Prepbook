import { useState } from "react"
import {
  ArrowRightIcon,
  CheckIcon,
  CircleIcon,
  PlayIcon,
  SkipForwardIcon,
  SquareIcon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { PageHeader, Panel } from "@/components/common/page"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { formatClock, useTicker } from "@/components/problem/timer"
import { Tag, type Tone } from "@/components/tag"
import { Button } from "@/components/ui/button"
import { dueText, durationText } from "@/lib/time"
import { cn } from "@/lib/utils"
import { useCardSchedule, useNotebook } from "@/notebook/hooks"
import {
  attemptsOf,
  cardDueAt,
  cardsOf,
  problemSchedule,
  type CardSchedule,
} from "@/notebook/logic"
import type { Notebook } from "@/notebook/schema"
import { href, navigate } from "@/state/router"
import {
  countStatus,
  currentTask,
  isFinished,
  openTask,
  sessionActions,
  sessionTime,
  useSessionStore,
  type Session,
  type SessionTask,
  type TaskStatus,
} from "@/state/session"

const KIND_TONE: Record<string, Tone> = {
  review: "warn",
  cards: "purple",
  learn: "link",
  drill: "neutral",
}

function KindTag({ kind }: { kind: string }) {
  const { t } = useTranslation()
  return (
    <Tag tone={KIND_TONE[kind] ?? "neutral"}>
      {t(`session.kind.${kind}` as "session.kind.other", t("session.kind.other"))}
    </Tag>
  )
}

const STATUS_ICON = {
  done: <CheckIcon className="size-4 text-ok" aria-hidden />,
  skipped: <SkipForwardIcon className="size-4 text-faint" aria-hidden />,
  current: <PlayIcon className="size-4 text-link" aria-hidden />,
  pending: <CircleIcon className="size-4 text-faint" aria-hidden />,
}

/** Every task of the session with how it went */
function TaskList({ session }: { session: Session }) {
  const { t } = useTranslation()
  return (
    <Panel title={t("session.tasks")}>
      <ol className="-my-1">
        {session.tasks.map((task, i) => {
          const current = i === session.current
          const status: TaskStatus | "current" = current
            ? "current"
            : (session.status[i] ?? "pending")
          return (
            <li
              key={task.key}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex items-center gap-3 border-b py-2 last:border-b-0",
                current && "font-medium"
              )}
            >
              <span className="w-5 shrink-0 text-right font-mono text-12 text-muted-foreground">
                {i + 1}.
              </span>
              {STATUS_ICON[status]}
              <span className="sr-only">{t(`session.status.${status}`)}</span>
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate", status === "skipped" && "text-faint")}>
                  {task.title}
                </span>
                {task.detail && (
                  <span className="block truncate text-12 font-normal text-muted-foreground">
                    {task.detail}
                  </span>
                )}
              </span>
              <KindTag kind={task.kind} />
            </li>
          )
        })}
      </ol>
    </Panel>
  )
}

/** The task under way: what it is, and Open, Done or Skip */
function CurrentTask({ session, task }: { session: Session; task: SessionTask }) {
  const { t } = useTranslation()
  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-2 text-12 text-muted-foreground">
        <span className="font-mono">
          {t("session.taskOf", { k: session.current + 1, n: session.tasks.length })}
        </span>
        <KindTag kind={task.kind} />
        {task.minutes > 0 && (
          <span className="font-mono">
            {t("session.estimate", { time: durationText(task.minutes, t) })}
          </span>
        )}
      </div>
      <p className="mt-1 text-19 leading-snug font-semibold">{task.title}</p>
      {task.detail && <p className="text-14 text-muted-foreground">{task.detail}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button className="max-md:h-11" onClick={() => openTask(task)}>
          {t("session.open")}
          <ArrowRightIcon />
        </Button>
        <Button
          variant="outline"
          className="max-md:h-11"
          onClick={() => sessionActions.done(Date.now())}
        >
          <CheckIcon />
          {t("session.doneNext")}
        </Button>
        <Button
          variant="ghost"
          className="max-md:h-11"
          onClick={() => sessionActions.skip(Date.now())}
        >
          <SkipForwardIcon />
          {t("session.skip")}
        </Button>
      </div>
      {task.problemId && (
        <p className="mt-2 text-12 text-muted-foreground">{t("session.logHint")}</p>
      )}
    </Panel>
  )
}

interface NextDue {
  key: string
  title: string
  dueAt: string
}

/** When the problems and cards done in the session come up again, soonest first */
function nextDues(session: Session, nb: Notebook, schedule: CardSchedule): NextDue[] {
  return session.tasks
    .flatMap((task, i): NextDue[] => {
      if (session.status[i] !== "done") return []
      if (task.problemId) {
        const { dueAt } = problemSchedule(attemptsOf(nb, task.problemId))
        return dueAt ? [{ key: task.key, title: task.title, dueAt }] : []
      }
      if (task.kind === "cards" && task.patternId) {
        const dueAt = cardsOf(nb, task.patternId)
          .map((card) => cardDueAt(card, schedule))
          .sort()[0]
        return dueAt ? [{ key: task.key, title: task.detail || task.title, dueAt }] : []
      }
      return []
    })
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 bg-card px-3 py-2">
      <dt className="text-12 text-muted-foreground">{label}</dt>
      <dd className="font-mono text-15 font-semibold">{value}</dd>
    </div>
  )
}

/** The end screen: what was done, how long it took, and when it comes back */
function Summary({ session, now }: { session: Session; now: number }) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const done = countStatus(session, "done")
  const skipped = countStatus(session, "skipped")
  const minutes = Math.max(1, Math.round(sessionTime(session, now) / 60_000))
  const schedule = useCardSchedule()
  const dues = nextDues(session, nb, schedule)
  const close = () => {
    sessionActions.end()
    navigate(href.today)
  }

  return (
    <>
      <PageHeader
        title={t("session.doneTitle")}
        crumbs={[{ label: t("nav.today"), href: href.today }, { label: t("nav.session") }]}
        actions={
          <Button className="max-md:h-11" onClick={close}>
            {t("session.backToday")}
          </Button>
        }
      />
      <div className="flex max-w-2xl flex-col gap-4">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border">
          <Stat label={t("session.statDone")} value={`${done}/${session.tasks.length}`} />
          <Stat label={t("session.statTime")} value={durationText(minutes, t)} />
        </dl>
        {skipped > 0 && (
          <p className="text-13 text-muted-foreground">
            {t("session.skipped", { count: skipped })}
          </p>
        )}
        <Panel title={t("session.nextDue")}>
          {dues.length ? (
            <ul className="-my-1">
              {dues.map((due) => (
                <li
                  key={due.key}
                  className="flex flex-wrap items-baseline gap-x-3 border-b py-2 last:border-b-0"
                >
                  <span className="min-w-0 flex-1">{due.title}</span>
                  <span className="font-mono text-12 text-muted-foreground">
                    {dueText(due.dueAt, t, now)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-13 text-muted-foreground">{t("session.noNextDue")}</p>
          )}
        </Panel>
        <TaskList session={session} />
      </div>
    </>
  )
}

/** #/session: today's tasks one after another, with the time spent */
export function SessionPage() {
  const { t } = useTranslation()
  const session = useSessionStore((s) => s.session)
  const running = session !== null && !isFinished(session)
  const now = useTicker(running)
  const [confirmStop, setConfirmStop] = useState(false)

  if (!session) {
    return (
      <>
        <PageHeader
          title={t("nav.session")}
          crumbs={[{ label: t("nav.today"), href: href.today }]}
        />
        <Panel>
          <p className="text-14 text-muted-foreground">{t("session.none")}</p>
          <Button asChild className="mt-3 max-md:h-11">
            <a href={href.today} className="no-underline hover:no-underline">
              {t("session.backToday")}
              <ArrowRightIcon />
            </a>
          </Button>
        </Panel>
      </>
    )
  }

  const task = currentTask(session)
  if (!task) return <Summary session={session} now={now} />

  return (
    <>
      <PageHeader
        title={t("nav.session")}
        crumbs={[{ label: t("nav.today"), href: href.today }]}
        actions={
          <Button
            variant="destructive"
            className="max-md:h-11"
            onClick={() => setConfirmStop(true)}
          >
            <SquareIcon />
            {t("session.stop")}
          </Button>
        }
      >
        <p className="mt-1 flex items-baseline gap-2 text-14 text-muted-foreground">
          {t("session.elapsed")}
          <span
            role="timer"
            className="font-mono text-15 font-semibold text-foreground tabular-nums"
          >
            {formatClock(sessionTime(session, now))}
          </span>
        </p>
      </PageHeader>
      <ConfirmDialog
        open={confirmStop}
        onOpenChange={setConfirmStop}
        title={t("session.stopTitle")}
        description={t("session.stopText")}
        action={t("session.stopAction")}
        destructive
        onConfirm={() => {
          sessionActions.end()
          navigate(href.today)
        }}
      />
      <div className="flex max-w-2xl flex-col gap-4">
        <CurrentTask session={session} task={task} />
        <TaskList session={session} />
      </div>
    </>
  )
}
