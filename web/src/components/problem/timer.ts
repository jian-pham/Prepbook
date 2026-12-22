import { useEffect, useState } from "react"
import { useNow } from "@/lib/clock"
import { KEYS, tabStorage } from "@/lib/storage"

// Clocks that count seconds: the problem page's solving timer, the study session's elapsed time
// and the mock interview's countdown. The time is worked out from timestamps, so a clock keeps
// counting while the tab sleeps and across a reload; only the redraw ticks.

const pad = (n: number) => String(n).padStart(2, "0")

/** 75_000 -> "01:15", 3_725_000 -> "1:02:05"; a negative time gets a leading "-" */
export function formatClock(ms: number): string {
  const sign = ms < 0 ? "-" : ""
  const total = Math.floor(Math.abs(ms) / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h ? `${sign}${h}:${pad(m)}:${pad(s)}` : `${sign}${pad(m)}:${pad(s)}`
}

/** Whole minutes to log for a time: at least 1 once the clock has run; null when it has not */
export function minutesOf(ms: number): number | null {
  if (ms < 1000) return null
  return Math.max(1, Math.round(ms / 60_000))
}

/**
 * A stopwatch that can pause: `elapsed` is the time counted before the current run, and
 * `startedAt` the moment the current run began (null while paused).
 */
export interface Stopwatch {
  startedAt: number | null
  elapsed: number
}

export const STOPPED: Stopwatch = { startedAt: null, elapsed: 0 }

export const stopwatchTime = (sw: Stopwatch, now: number) =>
  sw.elapsed + (sw.startedAt === null ? 0 : Math.max(0, now - sw.startedAt))

export const startStopwatch = (sw: Stopwatch, now: number): Stopwatch =>
  sw.startedAt === null ? { startedAt: now, elapsed: sw.elapsed } : sw

export const pauseStopwatch = (sw: Stopwatch, now: number): Stopwatch =>
  sw.startedAt === null ? sw : { startedAt: null, elapsed: stopwatchTime(sw, now) }

const timerKey = (problemId: string) => `${KEYS.timerPrefix}${problemId}`

export function readStopwatch(problemId: string): Stopwatch {
  const value = tabStorage.get(timerKey(problemId))
  if (typeof value !== "object" || value === null) return STOPPED
  const { startedAt, elapsed } = value as Partial<Record<keyof Stopwatch, unknown>>
  return {
    startedAt: typeof startedAt === "number" && Number.isFinite(startedAt) ? startedAt : null,
    elapsed: typeof elapsed === "number" && elapsed >= 0 ? elapsed : 0,
  }
}

export function writeStopwatch(problemId: string, sw: Stopwatch) {
  const unused = sw.startedAt === null && sw.elapsed === 0
  tabStorage.set(timerKey(problemId), unused ? null : sw)
}

/**
 * "Now", redrawn every second while `active`. Rendering must not read the clock, so this keeps
 * its own copy, set from an interval, and falls back on the app's minute clock (useNow).
 */
export function useTicker(active: boolean): number {
  const minuteClock = useNow()
  const [now, setNow] = useState(0)
  useEffect(() => {
    if (!active) return
    const update = () => setNow(Date.now())
    const first = setTimeout(update, 0)
    const id = setInterval(update, 1000)
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [active])
  return Math.max(minuteClock, now)
}

/** The problem page's solving timer: kept in this tab, so it runs on across a reload */
export function useStopwatch(problemId: string) {
  const [sw, setSw] = useState(() => readStopwatch(problemId))
  const running = sw.startedAt !== null
  const now = useTicker(running)
  // Called from event handlers only, where reading the clock is fine
  const change = (next: (sw: Stopwatch, now: number) => Stopwatch) => {
    const updated = next(sw, Date.now())
    writeStopwatch(problemId, updated)
    setSw(updated)
  }
  return {
    /** Time on the clock as drawn */
    time: stopwatchTime(sw, now),
    running,
    start: () => change(startStopwatch),
    pause: () => change(pauseStopwatch),
    reset: () => change(() => STOPPED),
    /** Time on the clock right now: for event handlers, not for rendering */
    read: () => stopwatchTime(sw, Date.now()),
  }
}
