import { useState } from "react"
import { CheckIcon, PauseIcon, PlayIcon, RotateCcwIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Panel } from "@/components/common/page"
import { AttemptForm, hasDraft } from "@/components/problem/attempt-form"
import { formatClock, minutesOf, useStopwatch } from "@/components/problem/timer"
import { Button } from "@/components/ui/button"
import { THINK_MINUTES } from "@/content/problems"
import { sessionActions } from "@/state/session"

interface FormState {
  /** From the timer when Done was pressed; null leaves the draft's */
  minutes: number | null
  focus: boolean
}

/**
 * The problem page's working column: a timer, then Done, which opens the attempt form with the
 * minutes taken from the timer. Logging the attempt resets the timer and moves a study session
 * on when this problem is its current task.
 */
export function SolvePanel({ problemId, onStuck }: { problemId: string; onStuck: () => void }) {
  const { t } = useTranslation()
  const timer = useStopwatch(problemId)
  // A half-written attempt kept from before: the form is open on it
  const [form, setForm] = useState<FormState | null>(() =>
    hasDraft(problemId) ? { minutes: null, focus: false } : null
  )
  const thinkMs = THINK_MINUTES * 60_000

  function done() {
    const minutes = minutesOf(timer.read())
    // Filling in the form is not solving time
    timer.pause()
    setForm({ minutes, focus: true })
  }

  function saved() {
    timer.reset()
    setForm(null)
    sessionActions.attemptLogged(problemId, Date.now())
  }

  return (
    <>
      <Panel title={t("timer.title")}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span
            role="timer"
            className="min-w-[5ch] font-mono text-24 leading-tight font-semibold tabular-nums"
          >
            {formatClock(timer.time)}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {timer.running ? (
              <Button variant="outline" className="max-md:h-11" onClick={timer.pause}>
                <PauseIcon />
                {t("timer.pause")}
              </Button>
            ) : (
              <Button variant="outline" className="max-md:h-11" onClick={timer.start}>
                <PlayIcon />
                {timer.time > 0 ? t("timer.resume") : t("timer.start")}
              </Button>
            )}
            <Button
              variant="ghost"
              className="max-md:h-11"
              disabled={timer.time === 0}
              onClick={timer.reset}
            >
              <RotateCcwIcon />
              {t("timer.reset")}
            </Button>
          </div>
        </div>
        {timer.time === 0 && !timer.running && (
          <p className="mt-2 text-12 text-muted-foreground">{t("timer.idle")}</p>
        )}
        <div role="status">
          {timer.time >= thinkMs && (
            <p className="mt-2 text-13 text-muted-foreground">
              {t("timer.nudge", { minutes: THINK_MINUTES })}{" "}
              <button
                type="button"
                className="cursor-pointer text-link underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-md:py-3"
                onClick={onStuck}
              >
                {t("timer.openHelp", { help: t("help.toggle") })}
              </button>
            </p>
          )}
        </div>
      </Panel>

      {form ? (
        <Panel title={t("attempt.title")}>
          <AttemptForm
            problemId={problemId}
            minutes={form.minutes}
            autoFocus={form.focus}
            onSaved={saved}
            onClose={() => setForm(null)}
          />
        </Panel>
      ) : (
        <Button className="h-11 w-full text-14" onClick={done}>
          <CheckIcon />
          {t("attempt.done")}
        </Button>
      )}
    </>
  )
}
