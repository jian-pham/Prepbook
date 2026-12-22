import { useId } from "react"
import { useTranslation } from "react-i18next"
import { SELECT } from "@/components/common/editing"
import { cn } from "@/lib/utils"
import { useContent } from "@/content/context"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import { problemVariant } from "@/notebook/logic"
import type { Pattern, Problem } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { patternVariants } from "@/notebook/variants"

/**
 * Which of the pattern's variants the problem trains. The first choice is data/'s (or none),
 * so picking it again drops the user's choice rather than pinning a copy of data/'s.
 * Nothing shows on a pattern without variants.
 */
export function VariantSelect({ problem, pattern }: { problem: Problem; pattern: Pattern }) {
  const { t } = useTranslation()
  const id = useId()
  const content = useContent()
  const lang = useLang()
  const nb = useNotebook()
  const samples = useSamples()
  const variants = patternVariants(content, pattern, lang)
  if (!variants.length) return null
  const fromData = samples.dataProblems(pattern).get(problem.id)
  const dataTitle = variants.find((v) => v.id === fromData)?.title
  const current = problemVariant(nb, problem.id, pattern, samples)
  const value = current === fromData ? "" : (current ?? "")
  return (
    <span className="flex min-w-0 items-center gap-2">
      <label htmlFor={id} className="text-13 text-muted-foreground">
        {t("variant.select")}
      </label>
      <select
        id={id}
        className={cn(SELECT, "max-w-full min-w-0 max-md:h-11")}
        value={value}
        onChange={(e) =>
          notebookActions.setProblemVariant(problem.id, pattern.id, e.target.value || null)
        }
      >
        <option value="">
          {dataTitle ? t("variant.default", { variant: dataTitle }) : t("variant.none")}
        </option>
        {variants
          .filter((v) => v.id !== fromData)
          .map((v) => (
            <option key={v.id} value={v.id}>
              {v.title}
            </option>
          ))}
      </select>
    </span>
  )
}
