import { KEYS, storage } from "@/lib/storage"

// Reading comfort for lessons and notes: text size and line width, set in Settings and kept on
// this device. They reach the page as CSS variables on the document root (--lesson-text,
// --lesson-width, defaults in index.css), which the Markdown container reads. Tables and code
// keep their own size and scroll inside their boxes.

export const LESSON_TEXT_SIZES = ["small", "medium", "large"] as const
export type LessonTextSize = (typeof LESSON_TEXT_SIZES)[number]
export const LESSON_WIDTHS = ["narrow", "normal", "wide"] as const
export type LessonWidth = (typeof LESSON_WIDTHS)[number]

export interface Reading {
  lessonText: LessonTextSize
  lessonWidth: LessonWidth
}

/** The look before these settings existed: 14px text, lines up to 76 characters */
export const DEFAULT_READING: Reading = { lessonText: "medium", lessonWidth: "normal" }

const TEXT_SIZE: Record<LessonTextSize, string> = { small: "13px", medium: "14px", large: "16px" }
const LINE_WIDTH: Record<LessonWidth, string> = { narrow: "60ch", normal: "76ch", wide: "90ch" }

/** The CSS variables for a choice */
export const readingVars = (reading: Reading) => ({
  "--lesson-text": TEXT_SIZE[reading.lessonText],
  "--lesson-width": LINE_WIDTH[reading.lessonWidth],
})

/** The saved choice; anything unknown falls back to the default */
export function savedReading(): Reading {
  const value = storage.get(KEYS.reading)
  const saved = typeof value === "object" && value !== null ? (value as Partial<Reading>) : {}
  return {
    lessonText: LESSON_TEXT_SIZES.find((s) => s === saved.lessonText) ?? DEFAULT_READING.lessonText,
    lessonWidth: LESSON_WIDTHS.find((w) => w === saved.lessonWidth) ?? DEFAULT_READING.lessonWidth,
  }
}

export function applyReading(reading: Reading, root: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(readingVars(reading))) {
    root.style.setProperty(name, value)
  }
}

/** Call once at startup, before the first render */
export const initReading = () => applyReading(savedReading())
