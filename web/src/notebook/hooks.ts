import { useTranslation } from "react-i18next"
import { useContent } from "@/content/context"
import { readLang, type Lang } from "@/i18n/languages"
import { withCardSchedule, type CardSchedule, type SampleTexts } from "@/notebook/logic"
import type { Notebook } from "@/notebook/schema"
import { useNotebookStore } from "@/notebook/store"
import { samplesFrom } from "@/notebook/suggestions"
import { useUiStore } from "@/state/ui"

/** The whole notebook; the page re-renders on every change (fine at one person's scale) */
export const useNotebook = (): Notebook => useNotebookStore((s) => s.doc)

export function useLang(): Lang {
  const { i18n } = useTranslation()
  return readLang(i18n.resolvedLanguage)
}

/** How Q&A cards are scheduled on this device (Settings); pass it to cardDueAt and dueCards */
export const useCardSchedule = (): CardSchedule => useUiStore((s) => s.cardSchedule)

/**
 * Sample theory from data/, to tell it apart from what the user wrote (levels, lesson), with
 * this device's card schedule on top (a card's due date feeds the level)
 */
export const useSamples = (): SampleTexts =>
  withCardSchedule(samplesFrom(useContent()), useCardSchedule())
