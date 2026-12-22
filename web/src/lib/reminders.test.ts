import { describe, expect, it } from "vitest"
import i18n from "@/i18n"
import {
  DEFAULT_REMINDER,
  nextOccurrence,
  parseTime,
  planSummary,
  reminderText,
  savedReminder,
} from "@/lib/reminders"
import { KEYS, storage } from "@/lib/storage"
import type { TodayPlan } from "@/notebook/today"

// Local times, so the tests hold in any time zone
const local = (day: number, hour: number, minute = 0) =>
  new Date(2026, 10, day, hour, minute).getTime()

describe("parseTime", () => {
  it("reads 24 h HH:MM only", () => {
    expect(parseTime("07:30")).toEqual({ hour: 7, minute: 30 })
    expect(parseTime("23:59")).toEqual({ hour: 23, minute: 59 })
    for (const bad of ["7:30", "24:00", "12:60", "", "07:30:00", "ab:cd"]) {
      expect(parseTime(bad)).toBeUndefined()
    }
  })
})

describe("nextOccurrence", () => {
  it("is later today while the time has not come yet", () => {
    expect(nextOccurrence(local(16, 10), "20:00")).toBe(local(16, 20))
  })
  it("is tomorrow once the time has passed, or is right now", () => {
    expect(nextOccurrence(local(16, 21), "20:00")).toBe(local(17, 20))
    expect(nextOccurrence(local(16, 20), "20:00")).toBe(local(17, 20))
  })
  it("crosses the end of a month", () => {
    expect(nextOccurrence(local(30, 22, 15), "07:05")).toBe(new Date(2026, 11, 1, 7, 5).getTime())
  })
})

describe("savedReminder", () => {
  it("is off at 20:00 until set", () => {
    expect(savedReminder()).toEqual(DEFAULT_REMINDER)
  })
  it("keeps a valid choice and drops anything else", () => {
    storage.set(KEYS.reminder, { on: true, time: "06:45" })
    expect(savedReminder()).toEqual({ on: true, time: "06:45" })
    storage.set(KEYS.reminder, { on: "yes", time: "6:45" })
    expect(savedReminder()).toEqual(DEFAULT_REMINDER)
  })
})

describe("reminder text", () => {
  const plan = (parts: Partial<TodayPlan>): TodayPlan => ({
    reviews: [],
    overflow: [],
    drill: undefined,
    learn: undefined,
    learnWaits: false,
    minutes: 0,
    overflowMinutes: 0,
    budget: 60,
    ...parts,
  })

  it("counts tasks like Today's heading: reviews, the drill and the next lesson", () => {
    const summary = planSummary(
      plan({
        reviews: [{} as TodayPlan["reviews"][number], {} as TodayPlan["reviews"][number]],
        learn: {} as TodayPlan["learn"],
        minutes: 40,
      })
    )
    expect(summary).toEqual({ tasks: 3, minutes: 40 })
  })

  it("says the plan in the app's language", () => {
    const en = i18n.getFixedT("en")
    expect(reminderText({ tasks: 3, minutes: 40 }, en).body).toBe("Today: 3 tasks, about 40 min")
    expect(reminderText({ tasks: 1, minutes: 90 }, en).body).toBe("Today: 1 task, about 1 h 30 min")
    expect(reminderText({ tasks: 0, minutes: 0 }, en).body).toBe(en("reminder.bodyEmpty"))
    const vi = i18n.getFixedT("vi")
    expect(reminderText({ tasks: 3, minutes: 40 }, vi).body).toBe("Hôm nay: 3 việc, khoảng 40 phút")
  })
})
