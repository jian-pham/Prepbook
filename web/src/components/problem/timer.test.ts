import { beforeEach, describe, expect, it } from "vitest"
import {
  STOPPED,
  formatClock,
  minutesOf,
  pauseStopwatch,
  readStopwatch,
  startStopwatch,
  stopwatchTime,
  writeStopwatch,
} from "@/components/problem/timer"

describe("formatClock", () => {
  it("shows minutes and seconds, hours only when there are some", () => {
    expect(formatClock(0)).toBe("00:00")
    expect(formatClock(999)).toBe("00:00")
    expect(formatClock(75_000)).toBe("01:15")
    expect(formatClock(45 * 60_000)).toBe("45:00")
    expect(formatClock(3_725_000)).toBe("1:02:05")
  })

  it("puts a minus before a negative time", () => {
    expect(formatClock(-61_000)).toBe("-01:01")
  })
})

describe("minutesOf", () => {
  it("rounds to whole minutes, at least 1 once the clock ran", () => {
    expect(minutesOf(0)).toBeNull()
    expect(minutesOf(20_000)).toBe(1)
    expect(minutesOf(12 * 60_000 + 20_000)).toBe(12)
    expect(minutesOf(12 * 60_000 + 40_000)).toBe(13)
  })
})

describe("the stopwatch", () => {
  beforeEach(() => sessionStorage.clear())

  it("counts while running and keeps the time while paused", () => {
    let sw = startStopwatch(STOPPED, 1_000)
    expect(stopwatchTime(sw, 61_000)).toBe(60_000)
    sw = pauseStopwatch(sw, 61_000)
    expect(stopwatchTime(sw, 999_000)).toBe(60_000)
    sw = startStopwatch(sw, 100_000)
    expect(stopwatchTime(sw, 130_000)).toBe(90_000)
    // Starting a running stopwatch changes nothing
    expect(startStopwatch(sw, 120_000)).toBe(sw)
  })

  it("is kept in this tab per problem, and a reset one is removed", () => {
    writeStopwatch("pb_1", { startedAt: 5_000, elapsed: 30_000 })
    expect(readStopwatch("pb_1")).toEqual({ startedAt: 5_000, elapsed: 30_000 })
    expect(readStopwatch("pb_2")).toEqual(STOPPED)
    writeStopwatch("pb_1", STOPPED)
    expect(sessionStorage.length).toBe(0)
  })
})
