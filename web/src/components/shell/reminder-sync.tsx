import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useContent } from "@/content/context"
import { useNow } from "@/lib/clock"
import {
  nextOccurrence,
  planSummary,
  reminderText,
  remindersAvailable,
  scheduleReminder,
} from "@/lib/reminders"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import { todayPlan } from "@/notebook/today"
import { useUiStore } from "@/state/ui"

// Keeps the daily study reminder (Android app) in step with the plan: the next one is
// scheduled again whenever the app comes to the foreground or what it would say changes.
// Turning it off cancels it (Settings).

export function ReminderSync() {
  const reminder = useUiStore((s) => s.reminder)
  if (!remindersAvailable() || !reminder.on) return null
  return <ScheduleReminder time={reminder.time} />
}

function ScheduleReminder({ time }: { time: string }) {
  const { t } = useTranslation()
  const content = useContent()
  const nb = useNotebook()
  const now = useNow()
  const samples = useSamples()
  const lang = useLang()
  const budget = useUiStore((s) => s.dailyMinutes)
  const lastTopicId = useUiStore((s) => s.lastTopicId)
  const tracks = useUiStore((s) => s.trackByTopic)
  const [foreground, setForeground] = useState(0)

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") setForeground((n) => n + 1)
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [])

  const at = nextOccurrence(now, time)
  // The plan of the day the reminder goes off, as the notebook stands now: what is due by then
  const summary = useMemo(
    () =>
      planSummary(todayPlan({ content, nb, now: at, samples, lang, lastTopicId, tracks }, budget)),
    [content, nb, at, samples, lang, lastTopicId, tracks, budget]
  )
  const { title, body } = reminderText(summary, t)

  useEffect(() => {
    // A failure (plugin missing, notifications blocked) leaves the app as it is
    scheduleReminder(at, { title, body }).catch(() => {})
  }, [at, title, body, foreground])

  return null
}
