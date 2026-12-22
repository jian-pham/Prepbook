import { MicIcon, PlayIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { durationText } from "@/lib/time"
import type { LearnTask, TodayPlan } from "@/notebook/today"
import { href, navigate } from "@/state/router"
import {
  isFinished,
  sessionActions,
  sessionTasks,
  useSessionStore,
  type TaskWords,
} from "@/state/session"

/**
 * Today's main actions: "Start session" runs today's plan one task after another (or resumes
 * the session under way), and "Mock interview" opens a timed interview on a random problem.
 */
export function SessionStart({
  plan,
  learnText,
}: {
  plan: TodayPlan
  /** How Today words a learning step */
  learnText: (task: LearnTask) => string
}) {
  const { t } = useTranslation()
  const session = useSessionStore((s) => s.session)
  const words: TaskWords = {
    learn: learnText,
    cards: (count) => t("today.cardsTask", { count }),
    drill: (task) =>
      t("drill.today", { count: task.questions, time: durationText(task.minutes, t) }),
    kind: (kind) => t(`session.kind.${kind}` as "session.kind.other", t("session.kind.other")),
  }
  const tasks = sessionTasks(plan, words)
  const active = session !== null && !isFinished(session)

  function start() {
    if (sessionActions.start(tasks, Date.now())) navigate(href.session)
  }

  return (
    <>
      {active ? (
        <Button className="max-md:h-11" onClick={() => navigate(href.session)}>
          <PlayIcon />
          {t("session.resume")}
        </Button>
      ) : (
        tasks.length > 0 && (
          <Button className="max-md:h-11" onClick={start}>
            <PlayIcon />
            {t("session.start")}
          </Button>
        )
      )}
      <Button asChild variant="outline" className="max-md:h-11">
        <a href={href.mock} className="no-underline hover:no-underline">
          <MicIcon />
          {t("nav.mock")}
        </a>
      </Button>
    </>
  )
}
