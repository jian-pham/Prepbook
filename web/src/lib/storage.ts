// localStorage with JSON values. The keys and the JSON encoding are the ones the previous
// (plain JS) app used, so progress and settings carry over to this version untouched.

export const KEYS = {
  // The notebook (notebook/schema.ts) and its Drive sync state
  notebook: "prep_notebook_v1",
  notebookSync: "prep_drive_sync",
  /** The notebook as last synced with Drive: the base of the next three-way merge */
  notebookBase: "prep_drive_base",
  /** Sort of the pattern pages' problem tables (this device only) */
  problemSort: "prep_problem_sort",
  /** Order of the suggested problems on pattern pages (this device only) */
  suggestSort: "prep_suggest_sort",
  /** Whether the problem page's solving steps start open (this device only) */
  solveStepsOpen: "prep_solve_steps_open",
  /**
   * Problems the solving steps were read open on, until there are 3; then "done": they were
   * closed once by themselves, and from then on stay as the user leaves them (this device only)
   */
  solveStepsSeen: "prep_solve_steps_seen",
  /** sessionStorage (this tab only): the study session under way */
  session: "prep_session",
  /** sessionStorage (this tab only): the mock interview under way */
  mock: "prep_mock",
  /** sessionStorage (this tab only): a problem's solving timer, the problem id appended */
  timerPrefix: "prep_timer_",
  /** Minutes a day Today plans for: reviews first, then new learning (this device only) */
  dailyMinutes: "prep_daily_minutes",
  /** Topic id -> "fast" or "full": the track each topic's roadmap is read on (this device only) */
  trackByTopic: "prep_track_by_topic",
  /** Interview date (YYYY-MM-DD) and hours a week, for the interview plan (this device only) */
  interviewDate: "prep_interview_date",
  hoursPerWeek: "prep_hours_per_week",
  /** Topic opened last, and the screen opened last in each topic (this device only) */
  lastTopic: "prep_last_topic",
  lastTopicRoutes: "prep_last_topic_routes",
  /** Whether the topic sidebar is shown on wide screens (this device only) */
  sidebarOpen: "prep_sidebar_open",
  /** Whether lessons read as one page rather than a step at a time (this device only) */
  readerOnePage: "prep_reader_one_page",
  /** "fixed" or "fsrs": how Q&A cards are scheduled (notebook/logic.ts; this device only) */
  cardSchedule: "prep_card_schedule",
  /** { on, time: "HH:MM" }: the daily study reminder of the Android app (this device only) */
  reminder: "prep_reminder",
  /** { lessonText, lessonWidth }: text size and line width of lessons (this device only) */
  reading: "prep_reading",
  // Progress of the old roadmap: read once to carry it into the notebook, then left alone
  progress: "dsa_progress_v3",
  driveSync: "dsa_drive_sync",
  lang: "dsa_lang",
  theme: "dsa_theme",
  codeLang: "dsa_code_lang",
  aiMode: "dsa_ai_mode",
  // Progress from versions before v3 (ticks only); migrated once, see progress/legacy.ts
  legacyV2: "dsa_roadmap_v2",
  legacyV1: "dsa_roadmap_v1",
} as const

export const storage = {
  get(key: string): unknown {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as unknown) : null
    } catch {
      return null
    }
  },
  set(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage blocked or full: the app keeps working, it just cannot save
    }
  },
}

/** sessionStorage with JSON values: kept through a reload, gone when the tab closes */
export const tabStorage = {
  get(key: string): unknown {
    try {
      const raw = sessionStorage.getItem(key)
      return raw ? (JSON.parse(raw) as unknown) : null
    } catch {
      return null
    }
  },
  /** null removes the key */
  set(key: string, value: unknown): void {
    try {
      if (value === null) sessionStorage.removeItem(key)
      else sessionStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage blocked: it works until the tab is reloaded
    }
  },
}

/** Reads a string setting, falling back when it is missing or not one of `allowed`. */
export function readChoice<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  const value = storage.get(key)
  return allowed.includes(value as T) ? (value as T) : fallback
}
