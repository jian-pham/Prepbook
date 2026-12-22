import { TriangleAlertIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { InlineText } from "@/components/inline-text"
import type { VizProblem } from "./run"
import { useLocalized } from "./text"

/** The problem in words, in the current language */
export function useProblemText() {
  const { t } = useTranslation()
  const loc = useLocalized()
  return (problem: VizProblem): string => {
    switch (problem.kind) {
      case "noScene":
        return t("viz.error.noScene")
      case "unknownScene":
        return t("viz.error.unknownScene", { id: problem.id })
      case "badLine":
        return t("viz.error.badLine", { line: problem.line, text: problem.text })
      case "badPredict":
        return t("viz.error.badPredict", { value: problem.value })
      case "unknownKey":
        return t("viz.error.unknownKey", { key: problem.key, scene: problem.scene })
      case "badParam":
        return t("viz.error.badParam", { name: problem.name, min: problem.min, max: problem.max })
      case "badInput":
        return t("viz.error.badInput", { text: problem.text, hint: loc(problem.hint) })
      case "invalidInput":
        return loc(problem.reason)
      case "traceFailed":
        return t("viz.error.traceFailed", { message: problem.message })
    }
  }
}

/** Shown instead of the player when a ```viz block cannot be drawn: never a crash */
export function VizProblemBox({ problem, source }: { problem: VizProblem; source: string }) {
  const { t } = useTranslation()
  const text = useProblemText()
  return (
    <div
      role="alert"
      className="my-4 rounded-md border border-destructive/50 bg-danger-bg px-3 py-2.5 text-14"
    >
      <p className="flex items-center gap-2 font-medium text-destructive">
        <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
        {t("viz.error.title")}
      </p>
      <p className="mt-1">
        <InlineText text={text(problem)} />
      </p>
      <pre className="mt-2 overflow-x-auto rounded-sm bg-background px-2 py-1 font-mono text-12 text-muted-foreground">
        {source.trim()}
      </pre>
    </div>
  )
}
