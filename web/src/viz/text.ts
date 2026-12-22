import { useCallback } from "react"
import { useTranslation } from "react-i18next"
import { readLang, type Lang } from "@/i18n/languages"
import type { Localized } from "./types"

/** The text in the given language, falling back to Vietnamese (the language every scene has) */
export function localized(value: Localized, lang: Lang): string {
  if (typeof value === "string") return value
  return (lang === "en" ? value.en : undefined) ?? value.vi
}

export function useLocalized() {
  const { i18n } = useTranslation()
  const lang = readLang(i18n.resolvedLanguage)
  return useCallback((value: Localized) => localized(value, lang), [lang])
}
