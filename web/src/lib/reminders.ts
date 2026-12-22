import { Capacitor } from "@capacitor/core"
import type { TFunction } from "i18next"
import { KEYS, storage } from "@/lib/storage"
import { durationText } from "@/lib/time"
import { planTaskCount, type TodayPlan } from "@/notebook/today"

// The daily study reminder, Android app only: one local notification at the time the user
// picks, saying what today's plan holds ("3 tasks, about 40 min"). Only the next one is
// scheduled; the app replaces it whenever it comes to the foreground or the plan changes
// (components/shell/reminder-sync.tsx). Nothing leaves the device.

export interface Reminder {
  on: boolean
  /** Local time of day, "HH:MM" (24 h) */
  time: string
}

export const DEFAULT_REMINDER: Reminder = { on: false, time: "20:00" }

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/

/** "07:30" -> 7 h 30 min; undefined when not a valid 24 h time */
export function parseTime(time: string): { hour: number; minute: number } | undefined {
  const match = TIME.exec(time)
  return match ? { hour: Number(match[1]), minute: Number(match[2]) } : undefined
}

/** The saved reminder; anything unknown falls back to the default */
export function savedReminder(): Reminder {
  const value = storage.get(KEYS.reminder)
  const saved = typeof value === "object" && value !== null ? (value as Partial<Reminder>) : {}
  return {
    on: saved.on === true,
    time:
      typeof saved.time === "string" && parseTime(saved.time) ? saved.time : DEFAULT_REMINDER.time,
  }
}

/** The next moment, after `now`, when the local clock shows `time` (today or tomorrow) */
export function nextOccurrence(now: number, time: string): number {
  const { hour, minute } = parseTime(time) ?? parseTime(DEFAULT_REMINDER.time)!
  const at = new Date(now)
  at.setHours(hour, minute, 0, 0)
  if (at.getTime() <= now) {
    // By calendar day, then the hour again: a DST change makes some days 23 or 25 hours long
    at.setDate(at.getDate() + 1)
    at.setHours(hour, minute, 0, 0)
  }
  return at.getTime()
}

/** Tasks and minutes of a plan, counted as Today's heading counts them */
export const planSummary = (plan: TodayPlan) => ({
  tasks: planTaskCount(plan),
  minutes: plan.minutes,
})

/** The notification's text for a plan summary */
export function reminderText(
  summary: { tasks: number; minutes: number },
  t: TFunction
): { title: string; body: string } {
  return {
    title: t("reminder.title"),
    body: summary.tasks
      ? t("reminder.body", { count: summary.tasks, time: durationText(summary.minutes, t) })
      : t("reminder.bodyEmpty"),
  }
}

// ---------------------------------------------------------------------------------------------
// The notification itself (the Capacitor plugin, loaded only in the Android app)

/** The one notification this app schedules */
const REMINDER_ID = 1

/** Reminders need the Android app: a browser tab cannot wake the phone */
export const remindersAvailable = () => Capacitor.isNativePlatform()

const plugin = async () => (await import("@capacitor/local-notifications")).LocalNotifications

// Plugin calls run one after another: turning the reminder off must not lose a race with a
// schedule still on its way
let queue: Promise<unknown> = Promise.resolve()
function inOrder<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task)
  queue = run.catch(() => {})
  return run
}

/** Whether notifications may be shown; `ask` shows Android's prompt (Android 13+) when it can */
export const notificationsAllowed = (ask: boolean) =>
  inOrder(async () => {
    const notifications = await plugin()
    let { display } = await notifications.checkPermissions()
    if (ask && (display === "prompt" || display === "prompt-with-rationale")) {
      ;({ display } = await notifications.requestPermissions())
    }
    return display === "granted"
  })

/** Replaces the scheduled reminder with one at `at` (ms) */
export const scheduleReminder = (at: number, text: { title: string; body: string }) =>
  inOrder(async () => {
    const notifications = await plugin()
    // Never ask from here: the prompt belongs to turning the reminder on in Settings
    if ((await notifications.checkPermissions()).display !== "granted") return
    await notifications.cancel({ notifications: [{ id: REMINDER_ID }] })
    await notifications.schedule({
      notifications: [
        { id: REMINDER_ID, ...text, schedule: { at: new Date(at), allowWhileIdle: true } },
      ],
    })
  })

export const cancelReminder = () =>
  inOrder(async () => {
    const notifications = await plugin()
    await notifications.cancel({ notifications: [{ id: REMINDER_ID }] })
  })
