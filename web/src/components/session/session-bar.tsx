import { ArrowRightIcon, CheckIcon, TimerIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatClock, useTicker } from "@/components/problem/timer"
import { Button } from "@/components/ui/button"
import { href, navigate } from "@/state/router"
import {
  currentTask,
  isFinished,
  openTask,
  sessionActions,
  sessionTime,
  useSessionStore,
  type SessionTask,
} from "@/state/session"

/** The current task is the one this page shows */
function isHere(task: SessionTask, at: { problemId?: string; patternId?: string }) {
  if (task.problemId) return task.problemId === at.problemId
  // A cards review names its pattern too, but is done on the review page
  return task.href === href.pattern(at.patternId ?? "") && task.patternId === at.patternId
}

/**
 * A slim strip at the top of the problem and pattern pages while a study session runs:
 * "Task 2/5 · 12:40 · Next". On the current task's page, Next finishes it and opens the next;
 * elsewhere the strip offers to open the current task.
 */
export function SessionBar({ problemId, patternId }: { problemId?: string; patternId?: string }) {
  const { t } = useTranslation()
  const session = useSessionStore((s) => s.session)
  const now = useTicker(session !== null && !isFinished(session))
  if (!session) return null
  const task = currentTask(session)
  const k = session.current + 1
  const n = session.tasks.length

  function next() {
    sessionActions.done(Date.now())
    const after = useSessionStore.getState().session
    const upcoming = after && currentTask(after)
    if (upcoming) openTask(upcoming)
    else navigate(href.session)
  }

  return (
    <section
      aria-label={t("session.bar")}
      className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border bg-muted px-3 py-1.5 text-13"
    >
      <TimerIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <a href={href.session} className="font-medium max-md:py-3">
        {t("nav.session")}
      </a>
      {task ? (
        <>
          <span className="font-mono text-12 text-muted-foreground">
            {t("session.taskOf", { k, n })}
            {" · "}
            <span className="tabular-nums">{formatClock(sessionTime(session, now))}</span>
          </span>
          <span className="ml-auto flex items-center gap-1.5">
            {isHere(task, { problemId, patternId }) ? (
              <Button size="sm" variant="outline" className="max-md:h-11" onClick={next}>
                {k < n ? t("session.next") : t("session.finish")}
                <ArrowRightIcon />
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="max-md:h-11"
                title={task.title}
                onClick={() => openTask(task)}
              >
                {t("session.openTask", { k })}
                <ArrowRightIcon />
              </Button>
            )}
          </span>
        </>
      ) : (
        <>
          <span className="flex items-center gap-1 text-muted-foreground">
            <CheckIcon className="size-4 text-ok" aria-hidden />
            {t("session.finishedBar")}
          </span>
          <a href={href.session} className="ml-auto max-md:py-3">
            {t("session.seeSummary")}
          </a>
        </>
      )}
    </section>
  )
}
