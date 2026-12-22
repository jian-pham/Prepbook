import { useId } from "react"
import { CheckIcon, LightbulbIcon, PlayIcon, XIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { InlineText } from "@/components/inline-text"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useLocalized } from "./text"
import type { Predict } from "./types"

/**
 * "Guess first": the question of a frame, asked before the next frames show what happens.
 * Picking an option shows at once whether it was right, and why, like the recognition quiz.
 */
export function PredictCard({
  predict,
  picked,
  onPick,
  onSkip,
  onContinue,
}: {
  predict: Predict
  /** The value the user picked; undefined until then */
  picked: string | undefined
  onPick: (value: string) => void
  onSkip: () => void
  onContinue: () => void
}) {
  const { t } = useTranslation()
  const loc = useLocalized()
  const askId = useId()
  const right = picked === predict.answer

  return (
    <div
      role="group"
      aria-labelledby={askId}
      className="rounded-md border border-link/40 bg-background px-3 py-2.5"
    >
      <p id={askId} className="mb-2 flex gap-2 text-14 font-medium">
        <LightbulbIcon aria-hidden className="mt-1 size-4 shrink-0 text-link" />
        <span>
          <span className="sr-only">{t("viz.guess")}: </span>
          <InlineText text={loc(predict.ask)} />
        </span>
      </p>
      <div role="radiogroup" aria-labelledby={askId} className="grid gap-1.5">
        {predict.options.map((option) => {
          const state =
            picked === undefined
              ? "idle"
              : option.value === predict.answer
                ? "right"
                : option.value === picked
                  ? "wrong"
                  : "idle"
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={picked === option.value}
              disabled={picked !== undefined}
              onClick={() => onPick(option.value)}
              className={cn(
                "flex items-center gap-2 rounded-md border px-3 py-1.5 text-left text-14 outline-none focus-visible:ring-2 focus-visible:ring-ring enabled:cursor-pointer enabled:hover:bg-muted max-md:min-h-11",
                state === "right" && "border-ok bg-ok-bg",
                state === "wrong" && "border-destructive bg-danger-bg"
              )}
            >
              {state === "right" ? (
                <CheckIcon aria-hidden className="size-4 shrink-0 text-ok" />
              ) : state === "wrong" ? (
                <XIcon aria-hidden className="size-4 shrink-0 text-destructive" />
              ) : (
                <span
                  aria-hidden
                  className="size-4 shrink-0 rounded-full border border-border-strong"
                />
              )}
              <span className="min-w-0 flex-1">
                <InlineText text={loc(option.label)} />
              </span>
            </button>
          )
        })}
      </div>
      <p aria-live="polite" className="mt-2 text-13 empty:hidden">
        {picked !== undefined && (
          <>
            <strong className={right ? "text-ok" : "text-destructive"}>
              {right ? t("viz.right") : t("viz.wrong")}
            </strong>{" "}
            <InlineText text={loc(predict.why)} />
          </>
        )}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {picked === undefined ? (
          <Button size="xs" variant="ghost" className="max-md:h-11" onClick={onSkip}>
            {t("viz.skip")}
          </Button>
        ) : (
          <Button size="xs" className="max-md:h-11" onClick={onContinue}>
            <PlayIcon />
            {t("viz.continue")}
          </Button>
        )}
      </div>
    </div>
  )
}
