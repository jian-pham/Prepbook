import type { ColumnFiltersState, SortingState } from "@tanstack/react-table"
import { create } from "zustand"
import { AI_MODES, type AiMode } from "@/content/problems"
import { KEYS, readChoice, storage } from "@/lib/storage"
import { DEFAULT_HOURS_PER_WEEK, TRACKS, parseDay, type Track } from "@/notebook/plan"
import { applyReading, savedReading, type Reading } from "@/lib/reading"
import { savedReminder, type Reminder } from "@/lib/reminders"
import { CARD_SCHEDULES, type CardSchedule } from "@/notebook/logic"

// Preferences of this device that are not part of the notebook

interface UiState {
  /** Language of the code box; the next attempt starts on it too */
  codeLang: string
  /** Kind of prompt sent to the AI from "Stuck?" */
  aiMode: AiMode
  /** The pattern page opened last: a problem in several patterns steps through this one */
  lastPatternId: string | null
  /** Sort of the problem tables, shared by every pattern; empty: the order added */
  problemSort: SortingState
  /** Platform, level and status filters of the problem tables; kept until the app is closed */
  problemFilters: ColumnFiltersState
  /** Order of the suggested problems on a pattern page, shared by every pattern */
  suggestSort: SuggestSort
  /** Platforms and levels of suggested problems to show; kept until the app is closed */
  suggestFilters: SuggestFilters
  /** The problem page's solving steps start open */
  solveStepsOpen: boolean
  /** Minutes a day Today plans for: due reviews first, then new learning while time is left */
  dailyMinutes: number
  /** The topic opened last: the bottom bar's "Learn" and Today's next lesson start from it */
  lastTopicId: string | null
  /** topic id -> the hash (#/pattern/pt_x) opened last inside it: a topic tab returns there */
  lastTopicRoutes: Record<string, string>
  /** The topic sidebar is shown on wide screens (Ctrl+B) */
  sidebarOpen: boolean
  /** Roadmap edit mode: reorder, add and delete controls are shown only while it is on */
  editRoadmap: boolean
  /** topic id -> the track its roadmap is read on (plan.ts); a topic not listed is on "full" */
  trackByTopic: Record<string, Track>
  /** The interview date, YYYY-MM-DD; null until set. The plan of every topic counts down to it */
  interviewDate: string | null
  /** Hours a week for study: the interview plan fills the weeks left at this pace */
  hoursPerWeek: number
  /** How Q&A cards are scheduled (logic.ts); every screen reads it through useSamples */
  cardSchedule: CardSchedule
  /** The daily study reminder (Android app only, lib/reminders.ts) */
  reminder: Reminder
  /** Text size and line width of lessons and notes (lib/reading.ts) */
  reading: Reading
}

export const SUGGEST_SORTS = ["order", "level", "platform"] as const
export type SuggestSort = (typeof SUGGEST_SORTS)[number]
export interface SuggestFilters {
  platform: string[]
  level: string[]
}

/** Choices offered for the daily budget, in minutes */
export const DAILY_MINUTES = [30, 45, 60, 90, 120, 180] as const
export const DEFAULT_DAILY_MINUTES = 60

const savedCodeLang = storage.get(KEYS.codeLang)

function readSorting(key: string): SortingState {
  const value = storage.get(key)
  if (!Array.isArray(value)) return []
  return value.flatMap((s: unknown) =>
    typeof s === "object" &&
    s !== null &&
    "id" in s &&
    "desc" in s &&
    typeof s.id === "string" &&
    typeof s.desc === "boolean"
      ? [{ id: s.id, desc: s.desc }]
      : []
  )
}

function readMinutes(): number {
  const value = storage.get(KEYS.dailyMinutes)
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 24 * 60
    ? value
    : DEFAULT_DAILY_MINUTES
}

function readTopicRoutes(): Record<string, string> {
  const value = storage.get(KEYS.lastTopicRoutes)
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && entry[1].startsWith("#/")
    )
  )
}

function readTracks(): Record<string, Track> {
  const value = storage.get(KEYS.trackByTopic)
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, Track] =>
      TRACKS.includes(entry[1] as Track)
    )
  )
}

function readInterviewDate(): string | null {
  const value = storage.get(KEYS.interviewDate)
  return typeof value === "string" && parseDay(value) !== undefined ? value : null
}

function readHoursPerWeek(): number {
  const value = storage.get(KEYS.hoursPerWeek)
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 7 * 24
    ? value
    : DEFAULT_HOURS_PER_WEEK
}

const savedTopic = storage.get(KEYS.lastTopic)

export const useUiStore = create<UiState>()(() => ({
  codeLang: typeof savedCodeLang === "string" ? savedCodeLang : "python",
  aiMode: readChoice(KEYS.aiMode, AI_MODES, "hint"),
  lastPatternId: null,
  problemSort: readSorting(KEYS.problemSort),
  problemFilters: [],
  suggestSort: readChoice(KEYS.suggestSort, SUGGEST_SORTS, "order"),
  suggestFilters: { platform: [], level: [] },
  // Open for a beginner; closed once, it stays closed on this device
  solveStepsOpen: storage.get(KEYS.solveStepsOpen) !== false,
  dailyMinutes: readMinutes(),
  lastTopicId: typeof savedTopic === "string" ? savedTopic : null,
  lastTopicRoutes: readTopicRoutes(),
  sidebarOpen: storage.get(KEYS.sidebarOpen) !== false,
  editRoadmap: false,
  trackByTopic: readTracks(),
  interviewDate: readInterviewDate(),
  hoursPerWeek: readHoursPerWeek(),
  cardSchedule: readChoice(KEYS.cardSchedule, CARD_SCHEDULES, "fixed"),
  reminder: savedReminder(),
  reading: savedReading(),
}))

const set = useUiStore.setState

export const uiActions = {
  setCodeLang: (codeLang: string) => {
    storage.set(KEYS.codeLang, codeLang)
    set({ codeLang })
  },
  setAiMode: (aiMode: AiMode) => {
    storage.set(KEYS.aiMode, aiMode)
    set({ aiMode })
  },
  setLastPattern: (lastPatternId: string) => set({ lastPatternId }),
  setProblemSort: (problemSort: SortingState) => {
    storage.set(KEYS.problemSort, problemSort)
    set({ problemSort })
  },
  setProblemFilters: (problemFilters: ColumnFiltersState) => set({ problemFilters }),
  setSuggestSort: (suggestSort: SuggestSort) => {
    storage.set(KEYS.suggestSort, suggestSort)
    set({ suggestSort })
  },
  setSuggestFilter: (kind: keyof SuggestFilters, keys: string[]) =>
    set((s) => ({ suggestFilters: { ...s.suggestFilters, [kind]: keys } })),
  setSolveStepsOpen: (solveStepsOpen: boolean) => {
    storage.set(KEYS.solveStepsOpen, solveStepsOpen)
    set({ solveStepsOpen })
  },
  setDailyMinutes: (dailyMinutes: number) => {
    storage.set(KEYS.dailyMinutes, dailyMinutes)
    set({ dailyMinutes })
  },
  /** A screen inside a topic was opened: remember the topic, and the screen for its tab */
  visitTopic: (topicId: string, hash: string) => {
    const { lastTopicId, lastTopicRoutes } = useUiStore.getState()
    if (lastTopicId === topicId && lastTopicRoutes[topicId] === hash) return
    const routes = { ...lastTopicRoutes, [topicId]: hash }
    storage.set(KEYS.lastTopic, topicId)
    storage.set(KEYS.lastTopicRoutes, routes)
    set({ lastTopicId: topicId, lastTopicRoutes: routes })
  },
  setSidebarOpen: (sidebarOpen: boolean) => {
    storage.set(KEYS.sidebarOpen, sidebarOpen)
    set({ sidebarOpen })
  },
  setEditRoadmap: (editRoadmap: boolean) => set({ editRoadmap }),
  setTrack: (topicId: string, track: Track) => {
    const trackByTopic = { ...useUiStore.getState().trackByTopic, [topicId]: track }
    storage.set(KEYS.trackByTopic, trackByTopic)
    set({ trackByTopic })
  },
  /** null clears the date: no plan is shown */
  setInterviewDate: (interviewDate: string | null) => {
    storage.set(KEYS.interviewDate, interviewDate)
    set({ interviewDate })
  },
  setHoursPerWeek: (hoursPerWeek: number) => {
    storage.set(KEYS.hoursPerWeek, hoursPerWeek)
    set({ hoursPerWeek })
  },
  setCardSchedule: (cardSchedule: CardSchedule) => {
    storage.set(KEYS.cardSchedule, cardSchedule)
    set({ cardSchedule })
  },
  /** Only the setting; reminder-sync.tsx schedules the notification from it */
  setReminder: (change: Partial<Reminder>) => {
    const reminder = { ...useUiStore.getState().reminder, ...change }
    storage.set(KEYS.reminder, reminder)
    set({ reminder })
  },
  setReading: (change: Partial<Reading>) => {
    const reading = { ...useUiStore.getState().reading, ...change }
    storage.set(KEYS.reading, reading)
    set({ reading })
    applyReading(reading)
  },
}
