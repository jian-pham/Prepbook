import { useEffect, useId, useState, type FormEvent, type KeyboardEvent } from "react"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  LightbulbIcon,
  PauseIcon,
  PlayIcon,
  RotateCcwIcon,
} from "lucide-react"
import { MotionConfig } from "motion/react"
import { useTranslation } from "react-i18next"
import { InlineText } from "@/components/inline-text"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { CodePanel } from "./code-panel"
import { PredictCard } from "./predict-card"
import { useProblemText } from "./problem"
import { paramSpecs, readParams, runScene, type Run, type VizProblem } from "./run"
import { useLocalized } from "./text"
import type { Scene } from "./types"
import { SlideContext } from "./views/style"
import { ViewOf } from "./views/view"

const SPEEDS = ["0.5", "1", "2"] as const
type Speed = (typeof SPEEDS)[number]
/** Milliseconds a frame stays on screen at 1x while playing */
const STEP_MS = 1400

const ICON_BUTTON = "max-md:size-11"

/**
 * Plays a scene's frames: the views on a stage, the caption, the Java code with the lines that
 * ran, and the controls (start over, back, play / pause, forward, a slider, speed). The input
 * can be edited to trace again. With "Guess first" on, playing stops at a frame that asks a
 * question until it is answered or skipped; the score lasts only while the page is open.
 * Keys, while focus is inside: ← → step, Space plays or pauses.
 */
export function Player({
  scene,
  initial,
  predict,
}: {
  scene: Scene
  /** The first run, already traced (viz-block.tsx shows a problem instead when it fails) */
  initial: Run
  /** "Guess first" starts on */
  predict: boolean
}) {
  const { t } = useTranslation()
  const loc = useLocalized()
  const problemText = useProblemText()
  const captionId = useId()
  const inputId = useId()

  const [run, setRun] = useState(initial)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<Speed>("1")
  const [guess, setGuess] = useState(predict)
  // Frame index → the value picked; null when the question was skipped
  const [picks, setPicks] = useState<Record<number, string | null>>({})

  const specs = paramSpecs(scene)
  const [draft, setDraft] = useState(initial.text)
  const [draftParams, setDraftParams] = useState<Record<string, string>>(() =>
    Object.fromEntries(specs.map(([key]) => [key, String(initial.params[key] ?? "")]))
  )
  const [problem, setProblem] = useState<VizProblem | null>(null)

  const frames = run.frames
  const last = frames.length - 1
  const frame = frames[Math.min(index, last)]!
  const delay = STEP_MS / Number(speed)
  const asking = guess && frame.predict !== undefined && picks[index] === undefined

  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      const next = index + 1
      if (next > last) {
        setPlaying(false)
        return
      }
      setIndex(next)
      const asks = guess && frames[next]?.predict !== undefined && picks[next] === undefined
      if (next === last || asks) setPlaying(false)
    }, delay)
    return () => clearTimeout(timer)
  }, [playing, index, last, delay, guess, frames, picks])

  const answers = frames.flatMap((f, i) => {
    const pick = picks[i]
    return f.predict && typeof pick === "string" ? [pick === f.predict.answer] : []
  })
  const right = answers.filter(Boolean).length

  function go(to: number) {
    setPlaying(false)
    setIndex(Math.max(0, Math.min(last, to)))
  }

  function togglePlay() {
    if (playing) {
      setPlaying(false)
      return
    }
    // Play on an open question skips it; play at the end starts over
    if (asking) setPicks((p) => ({ ...p, [index]: null }))
    if (index >= last) setIndex(0)
    setPlaying(true)
  }

  function reset() {
    setPlaying(false)
    setIndex(0)
    setPicks({})
  }

  function apply(event: FormEvent) {
    event.preventDefault()
    const params = readParams(scene, draftParams)
    const result = params.ok ? runScene(scene, draft, params.value) : params
    if (!result.ok) {
      setProblem(result.problem)
      return
    }
    setProblem(null)
    setRun(result.value)
    setDraft(result.value.text)
    setIndex(0)
    setPicks({})
    setPlaying(false)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target as HTMLElement
    if (target.closest("input, textarea, select, [contenteditable='true']")) return
    if (event.key === "ArrowRight") go(index + 1)
    else if (event.key === "ArrowLeft") go(index - 1)
    // Space on a button presses that button
    else if (event.key === " " && target.tagName !== "BUTTON") togglePlay()
    else return
    event.preventDefault()
  }

  const title = loc(scene.title)

  return (
    <MotionConfig reducedMotion="user">
      <SlideContext.Provider value={Math.min(0.4, (delay / 1000) * 0.35)}>
        <section
          aria-label={t("viz.player", { title })}
          onKeyDown={onKeyDown}
          className="@container my-4 min-w-0 rounded-md border bg-card"
        >
          <header className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b px-3 py-2">
            <h4 className="min-w-0 flex-1 text-14 font-semibold">
              <InlineText text={title} />
            </h4>
            {answers.length > 0 && (
              <span className="font-mono text-12 text-muted-foreground">
                {t("viz.score", { right, total: answers.length })}
              </span>
            )}
            <button
              type="button"
              aria-pressed={guess}
              title={t("viz.guessHint")}
              onClick={() => setGuess(!guess)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 font-mono text-12 outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:h-11",
                guess
                  ? "border-link/50 bg-info-bg text-link"
                  : "border-border-strong text-muted-foreground hover:bg-muted"
              )}
            >
              <LightbulbIcon aria-hidden className="size-3.5" />
              {t("viz.guess")}
              <span
                aria-hidden
                className={cn(
                  "relative h-3.5 w-6 rounded-full transition-colors",
                  guess ? "bg-link" : "bg-border-strong"
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 size-2.5 rounded-full bg-card transition-[left]",
                    guess ? "left-3" : "left-0.5"
                  )}
                />
              </span>
            </button>
          </header>

          <form
            onSubmit={apply}
            className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-b px-3 py-2"
          >
            <label htmlFor={inputId} className="font-mono text-12 text-muted-foreground">
              {t("viz.input")}
            </label>
            <input
              id={inputId}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={problem !== null}
              aria-describedby={`${inputId}-hint`}
              className="h-7 min-w-32 flex-1 rounded-sm border border-input bg-background px-2 font-mono text-13 outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive max-md:h-11"
            />
            {specs.map(([key, spec]) => (
              <label key={key} className="flex items-center gap-1.5 font-mono text-12">
                <span className="text-muted-foreground">{spec.label ?? key}</span>
                <input
                  type="number"
                  min={spec.min}
                  max={spec.max}
                  value={draftParams[key] ?? ""}
                  onChange={(e) => setDraftParams((p) => ({ ...p, [key]: e.target.value }))}
                  className="h-7 w-16 rounded-sm border border-input bg-background px-1.5 font-mono text-13 outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:h-11"
                />
              </label>
            ))}
            <Button type="submit" size="sm" variant="outline" className="max-md:h-11">
              <PlayIcon />
              {t("viz.run")}
            </Button>
            <p id={`${inputId}-hint`} className="w-full text-12 text-muted-foreground">
              {problem ? (
                <span role="alert" className="text-destructive">
                  <InlineText text={problemText(problem)} />
                </span>
              ) : (
                <InlineText text={t("viz.inputHint", { hint: loc(scene.input.hint) })} />
              )}
            </p>
          </form>

          <div className="grid gap-3 p-3 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-3">
              <div
                tabIndex={0}
                role="group"
                aria-label={t("viz.stage")}
                aria-describedby={captionId}
                className="min-w-0 space-y-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                {frame.views.map((view) => (
                  <ViewOf key={view.id} view={view} />
                ))}
              </div>
              <p id={captionId} aria-live="polite" className="text-14">
                <span className="mr-2 font-mono text-12 text-muted-foreground">
                  {index + 1}/{frames.length}
                </span>
                <InlineText text={loc(frame.say)} />
              </p>
              {guess && frame.predict && picks[index] !== null && (
                <PredictCard
                  key={index}
                  predict={frame.predict}
                  picked={picks[index] ?? undefined}
                  onPick={(value) => setPicks((p) => ({ ...p, [index]: value }))}
                  onSkip={() => {
                    setPicks((p) => ({ ...p, [index]: null }))
                    setPlaying(true)
                  }}
                  onContinue={() => setPlaying(true)}
                />
              )}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <div className="flex items-center gap-1">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className={ICON_BUTTON}
                    aria-label={t("viz.reset")}
                    title={t("viz.reset")}
                    onClick={reset}
                  >
                    <RotateCcwIcon />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    className={ICON_BUTTON}
                    aria-label={t("viz.prev")}
                    title={`${t("viz.prev")} (←)`}
                    disabled={index === 0}
                    onClick={() => go(index - 1)}
                  >
                    <ChevronLeftIcon />
                  </Button>
                  <Button
                    size="icon-sm"
                    className={ICON_BUTTON}
                    aria-label={playing ? t("viz.pause") : t("viz.play")}
                    title={playing ? t("viz.pause") : t("viz.play")}
                    onClick={togglePlay}
                  >
                    {playing ? <PauseIcon /> : <PlayIcon />}
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="outline"
                    className={ICON_BUTTON}
                    aria-label={t("viz.next")}
                    title={`${t("viz.next")} (→)`}
                    disabled={index === last}
                    onClick={() => go(index + 1)}
                  >
                    <ChevronRightIcon />
                  </Button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={last}
                  value={index}
                  onChange={(e) => go(Number(e.target.value))}
                  aria-label={t("viz.step")}
                  aria-valuetext={`${index + 1}/${frames.length}`}
                  className="h-7 min-w-24 flex-1 cursor-pointer accent-primary max-md:h-11"
                />
                <div
                  role="group"
                  aria-label={t("viz.speed")}
                  className="flex overflow-hidden rounded-sm border border-border-strong font-mono text-12"
                >
                  {SPEEDS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={speed === value}
                      onClick={() => setSpeed(value)}
                      className={cn(
                        "h-7 px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset max-md:h-11 max-md:px-3",
                        speed === value
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      {value}×
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <CodePanel code={loc(scene.code)} lines={frame.lines} />
          </div>
        </section>
      </SlideContext.Provider>
    </MotionConfig>
  )
}
