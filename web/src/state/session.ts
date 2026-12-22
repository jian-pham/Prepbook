import { z } from "zod"
import { create } from "zustand"
import { KEYS, tabStorage } from "@/lib/storage"
import type { DrillTask } from "@/notebook/drill"
import { getLive } from "@/notebook/logic"
import { notebookActions } from "@/notebook/store"
import type { LearnTask, ReviewTask, TodayPlan } from "@/notebook/today"
import { href, navigate } from "@/state/router"

// A study session runs today's plan one task after another: Today's "Start" takes the tasks as
// they are planned at that moment, and the session page, plus a slim bar on the problem and
// pattern pages, walks through them. Kept in this tab (sessionStorage): it survives a reload and
// ends when it is finished and closed, or abandoned. The transitions are pure functions; the
// store only saves their results.

const TaskSchema = z.object({
  /** Unique within the session */
  key: z.string(),
  /** "review", "cards", "learn", "drill"; a kind this file does not know is only linked to */
  kind: z.string(),
  /** What the task is about: a problem title, a pattern name */
  title: z.string(),
  /** The step to take, as the plan put it */
  detail: z.string(),
  /** Where Open goes */
  href: z.string(),
  /** A problem to solve: logging an attempt on it finishes the task */
  problemId: z.string().optional(),
  /** The pattern the task works on, when it is a pattern page's task */
  patternId: z.string().optional(),
  /** A problem of the learning path not in the notebook yet: added to its pattern on Open */
  add: z
    .object({ url: z.string(), title: z.string(), level: z.string(), patternId: z.string() })
    .optional(),
  minutes: z.number(),
})

export type SessionTask = z.infer<typeof TaskSchema>

export const TASK_STATUSES = ["pending", "done", "skipped"] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]

const SessionSchema = z.object({
  tasks: z.array(TaskSchema).min(1),
  /** One per task */
  status: z.array(z.enum(TASK_STATUSES)),
  /** Index of the task under way; tasks.length once finished */
  current: z.number().int().min(0),
  startedAt: z.number(),
  /** Set when the last task is done or skipped */
  endedAt: z.number().nullable(),
})

export type Session = z.infer<typeof SessionSchema>

// ---------------------------------------------------------------------------------------------
// From today's plan

/** The words a task is shown with: the plan's objects are worded where the plan is shown */
export interface TaskWords {
  learn: (task: LearnTask) => string
  cards: (count: number) => string
  drill: (task: DrillTask) => string
  /** Title of a task with no title of its own: the drill, a kind added to the plan later */
  kind: (kind: string) => string
}

function reviewTask(task: ReviewTask, index: number, words: TaskWords): SessionTask {
  switch (task.kind) {
    case "problem":
      return {
        key: `review:${task.problem.id}`,
        kind: "review",
        title: task.problem.title,
        detail: "",
        href: href.problem(task.problem.id),
        problemId: task.problem.id,
        minutes: task.minutes,
      }
    case "cards":
      return {
        key: `cards:${task.pattern.id}`,
        kind: "cards",
        title: task.pattern.name,
        detail: words.cards(task.cards.length),
        href: href.review,
        patternId: task.pattern.id,
        minutes: task.minutes,
      }
    default: {
      // A kind added to the plan later: link to the review queue, where every review lives
      const other = task as { kind: string; minutes?: number }
      return {
        key: `${other.kind}:${index}`,
        kind: other.kind,
        title: words.kind(other.kind),
        detail: "",
        href: href.review,
        minutes: other.minutes ?? 0,
      }
    }
  }
}

function learnTask(task: LearnTask, words: TaskWords): SessionTask {
  const { pattern, step } = task
  const base = {
    key: `learn:${pattern.id}`,
    kind: "learn",
    title: pattern.name,
    detail: words.learn(task),
    patternId: pattern.id,
    minutes: task.minutes,
  }
  if (step.kind !== "practice") return { ...base, href: href.pattern(pattern.id) }
  const { problem } = step
  return {
    ...base,
    href: href.problem(problem.id),
    problemId: problem.id,
    ...(problem.linked
      ? {}
      : {
          add: {
            url: problem.url,
            title: problem.title,
            level: problem.level,
            patternId: pattern.id,
          },
        }),
  }
}

/**
 * The session's tasks, in the order the plan makes them: the reviews within the budget, the
 * drill when it fits, then the learning step. Reviews beyond the budget stay out.
 */
export function sessionTasks(plan: TodayPlan, words: TaskWords): SessionTask[] {
  const tasks = plan.reviews.map((task, i) => reviewTask(task, i, words))
  if (plan.drill) {
    tasks.push({
      key: "drill",
      kind: "drill",
      title: words.kind("drill"),
      detail: words.drill(plan.drill),
      href: href.drill,
      minutes: plan.drill.minutes,
    })
  }
  if (plan.learn) tasks.push(learnTask(plan.learn, words))
  return tasks
}

// ---------------------------------------------------------------------------------------------
// Transitions

export function startSession(tasks: SessionTask[], now: number): Session | null {
  if (!tasks.length) return null
  return {
    tasks,
    status: tasks.map(() => "pending"),
    current: 0,
    startedAt: now,
    endedAt: null,
  }
}

export const isFinished = (s: Session) => s.endedAt !== null

export const currentTask = (s: Session): SessionTask | undefined =>
  isFinished(s) ? undefined : s.tasks[s.current]

/** The next task still pending after the current one; finished when there is none */
function advance(s: Session, status: TaskStatus[], now: number): Session {
  const next = status.findIndex((x, i) => i > s.current && x === "pending")
  // A task before the current one is never pending: tasks are taken in order
  if (next >= 0) return { ...s, status, current: next }
  return { ...s, status, current: s.tasks.length, endedAt: now }
}

/** The current task is over: done, or skipped; the session moves to the next one */
export function finishCurrent(s: Session, how: Exclude<TaskStatus, "pending">, now: number) {
  if (isFinished(s)) return s
  const status = s.status.map((x, i) => (i === s.current ? how : x))
  return advance(s, status, now)
}

/**
 * An attempt was logged on a problem. On the current task's problem the session moves on; a
 * later task on the same problem counts as done where it stands.
 */
export function attemptLogged(s: Session, problemId: string, now: number): Session {
  if (isFinished(s)) return s
  if (s.tasks[s.current]?.problemId === problemId) return finishCurrent(s, "done", now)
  const index = s.tasks.findIndex(
    (task, i) => i > s.current && task.problemId === problemId && s.status[i] === "pending"
  )
  if (index < 0) return s
  return { ...s, status: s.status.map((x, i) => (i === index ? "done" : x)) }
}

/** Time since the start, up to the end once finished */
export const sessionTime = (s: Session, now: number) =>
  Math.max(0, (s.endedAt ?? now) - s.startedAt)

export const countStatus = (s: Session, status: TaskStatus) =>
  s.status.filter((x) => x === status).length

// ---------------------------------------------------------------------------------------------
// The store, kept in this tab

function readSession(): Session | null {
  const parsed = SessionSchema.safeParse(tabStorage.get(KEYS.session))
  if (!parsed.success) return null
  const s = parsed.data
  return s.status.length === s.tasks.length && s.current <= s.tasks.length ? s : null
}

export const useSessionStore = create<{ session: Session | null }>()(() => ({
  session: readSession(),
}))

function save(session: Session | null) {
  tabStorage.set(KEYS.session, session)
  useSessionStore.setState({ session })
}

const update = (change: (s: Session) => Session) => {
  const { session } = useSessionStore.getState()
  if (session) save(change(session))
}

export const sessionActions = {
  /** A new session over these tasks, replacing any other; false when there is nothing to do */
  start(tasks: SessionTask[], now: number): boolean {
    const session = startSession(tasks, now)
    if (session) save(session)
    return session !== null
  },
  done: (now: number) => update((s) => finishCurrent(s, "done", now)),
  skip: (now: number) => update((s) => finishCurrent(s, "skipped", now)),
  attemptLogged: (problemId: string, now: number) =>
    update((s) => attemptLogged(s, problemId, now)),
  /** Abandoned, or finished and closed */
  end: () => save(null),
}

/** Opens a task's screen; a problem of the learning path not added yet is added first */
export function openTask(task: SessionTask) {
  const known = task.problemId ? getLive(notebookActions.get().problems, task.problemId) : undefined
  if (task.add && !known?.patternIds.includes(task.add.patternId)) {
    const { url, title, level, patternId } = task.add
    navigate(
      href.problem(notebookActions.addProblem({ url, title, level, patternIds: [patternId] }))
    )
    return
  }
  navigate(task.href)
}
