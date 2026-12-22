import { beforeEach, describe, expect, it } from "vitest"
import { KEYS } from "@/lib/storage"
import type { LearnTask, ReviewTask, TodayPlan } from "@/notebook/today"
import type { Pattern, Problem } from "@/notebook/schema"
import {
  attemptLogged,
  countStatus,
  currentTask,
  finishCurrent,
  isFinished,
  sessionActions,
  sessionTasks,
  sessionTime,
  startSession,
  useSessionStore,
  type Session,
  type SessionTask,
  type TaskWords,
} from "@/state/session"

const T0 = Date.parse("2026-11-17T08:00:00Z")
const MIN = 60_000

const task = (key: string, extra: Partial<SessionTask> = {}): SessionTask => ({
  key,
  kind: "review",
  title: key,
  detail: "",
  href: `#/problem/${key}`,
  minutes: 10,
  ...extra,
})

const started = (...tasks: SessionTask[]): Session => startSession(tasks, T0)!

describe("the session state machine", () => {
  it("has nothing to run without tasks", () => {
    expect(startSession([], T0)).toBeNull()
  })

  it("starts on the first task, everything pending", () => {
    const s = started(task("a"), task("b"))
    expect(currentTask(s)?.key).toBe("a")
    expect(s.status).toEqual(["pending", "pending"])
    expect(isFinished(s)).toBe(false)
  })

  it("moves on when a task is done or skipped, and finishes after the last", () => {
    let s = started(task("a"), task("b"), task("c"))
    s = finishCurrent(s, "done", T0 + 5 * MIN)
    expect(currentTask(s)?.key).toBe("b")
    s = finishCurrent(s, "skipped", T0 + 6 * MIN)
    expect(currentTask(s)?.key).toBe("c")
    s = finishCurrent(s, "done", T0 + 30 * MIN)
    expect(isFinished(s)).toBe(true)
    expect(currentTask(s)).toBeUndefined()
    expect(s.status).toEqual(["done", "skipped", "done"])
    expect(countStatus(s, "done")).toBe(2)
    // The time stops at the end
    expect(sessionTime(s, T0 + 90 * MIN)).toBe(30 * MIN)
    // Nothing moves a finished session
    expect(finishCurrent(s, "done", T0 + 91 * MIN)).toBe(s)
  })

  it("counts the time since the start while it runs", () => {
    expect(sessionTime(started(task("a")), T0 + 12 * MIN + 40_000)).toBe(12 * MIN + 40_000)
  })

  it("moves on when an attempt is logged on the current task's problem", () => {
    let s = started(task("a", { problemId: "pb_a" }), task("b", { problemId: "pb_b" }))
    s = attemptLogged(s, "pb_a", T0 + MIN)
    expect(currentTask(s)?.key).toBe("b")
    expect(s.status[0]).toBe("done")
  })

  it("marks a later task on the same problem done where it stands, then passes over it", () => {
    let s = started(task("a"), task("b", { problemId: "pb_b" }), task("c"))
    s = attemptLogged(s, "pb_b", T0 + MIN)
    expect(currentTask(s)?.key).toBe("a")
    expect(s.status).toEqual(["pending", "done", "pending"])
    s = finishCurrent(s, "done", T0 + 2 * MIN)
    expect(currentTask(s)?.key).toBe("c")
  })

  it("ignores an attempt on a problem the session does not hold", () => {
    const s = started(task("a", { problemId: "pb_a" }))
    expect(attemptLogged(s, "pb_other", T0)).toBe(s)
  })
})

describe("sessionTasks", () => {
  const words: TaskWords = {
    learn: () => "learn step",
    cards: (count) => `${count} cards`,
    drill: (d) => `${d.questions} questions`,
    kind: (kind) => `kind:${kind}`,
  }
  const problem = { id: "pb_1", title: "Two Sum" } as Problem
  const pattern = { id: "pt_win", name: "Sliding Window" } as Pattern
  const reviews: ReviewTask[] = [
    { kind: "problem", problem, dueAt: "2026-11-16", overdue: 1, minutes: 25 },
    { kind: "cards", pattern, cards: [], overdue: 0, minutes: 4 },
  ]
  const practice = {
    role: "solo",
    id: "pb_new",
    url: "https://leetcode.com/problems/new/",
    title: "New One",
    level: "easy",
    linked: false,
  }
  const learn = {
    pattern,
    minutes: 20,
    step: { kind: "practice", index: 1, problem: practice, practice: [practice] },
  } as unknown as LearnTask
  const plan = (change: Partial<TodayPlan>): TodayPlan =>
    ({ reviews: [], drill: undefined, learn: undefined, ...change }) as TodayPlan

  it("takes the reviews, the drill, then the learning step, in that order", () => {
    const tasks = sessionTasks(plan({ reviews, drill: { questions: 5, minutes: 5 }, learn }), words)
    expect(tasks.map((x) => x.kind)).toEqual(["review", "cards", "drill", "learn"])
    expect(tasks[0]).toMatchObject({ href: "#/problem/pb_1", problemId: "pb_1", minutes: 25 })
    expect(tasks[1]).toMatchObject({ href: "#/review", detail: "0 cards", patternId: "pt_win" })
    expect(tasks[2]).toMatchObject({ href: "#/drill", title: "kind:drill", detail: "5 questions" })
    // A problem of the learning path not added yet is added to its pattern when opened
    expect(tasks[3]).toMatchObject({
      href: "#/problem/pb_new",
      problemId: "pb_new",
      detail: "learn step",
      add: { url: practice.url, patternId: "pt_win" },
    })
    expect(new Set(tasks.map((x) => x.key)).size).toBe(tasks.length)
  })

  it("opens the pattern page for a learning step that is not a problem", () => {
    const explain = { ...learn, step: { kind: "explain" } } as LearnTask
    const [only] = sessionTasks(plan({ learn: explain }), words)
    expect(only).toMatchObject({ href: "#/pattern/pt_win", patternId: "pt_win" })
    expect(only?.problemId).toBeUndefined()
  })

  it("links a review of a kind it does not know to the review queue", () => {
    const odd = { kind: "essay", minutes: 7 } as unknown as ReviewTask
    const [only] = sessionTasks(plan({ reviews: [odd] }), words)
    expect(only).toMatchObject({ kind: "essay", href: "#/review", title: "kind:essay", minutes: 7 })
  })
})

describe("the session store", () => {
  beforeEach(() => sessionActions.end())

  it("keeps the session in this tab and forgets it when ended", () => {
    expect(sessionActions.start([task("a", { problemId: "pb_a" }), task("b")], T0)).toBe(true)
    expect(JSON.parse(sessionStorage.getItem(KEYS.session)!)).toMatchObject({ current: 0 })
    sessionActions.attemptLogged("pb_a", T0 + MIN)
    expect(useSessionStore.getState().session?.current).toBe(1)
    expect(JSON.parse(sessionStorage.getItem(KEYS.session)!)).toMatchObject({ current: 1 })
    sessionActions.end()
    expect(useSessionStore.getState().session).toBeNull()
    expect(sessionStorage.getItem(KEYS.session)).toBeNull()
  })

  it("starts nothing without tasks", () => {
    expect(sessionActions.start([], T0)).toBe(false)
    expect(useSessionStore.getState().session).toBeNull()
  })
})
