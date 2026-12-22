import { createContext, useContext } from "react"
import { useReducedMotion, type Transition } from "motion/react"
import type { Pointer, Tone } from "../types"

// Class names are written out in full so Tailwind finds them. Colours come from the app's
// tokens only (index.css), the same pairs as the Tag tones.

/** A cell or chip filled with a tone */
export const FILL: Record<Tone, string> = {
  link: "border-link/60 bg-info-bg text-link",
  ok: "border-ok/60 bg-ok-bg text-ok",
  warn: "border-warn/60 bg-warn-bg text-warn",
  danger: "border-destructive/60 bg-danger-bg text-destructive",
  neutral: "border-border-strong bg-muted text-muted-foreground",
  purple: "border-purple/60 bg-purple-bg text-purple",
}

/** A cell or chip with no tone */
export const PLAIN = "border-border-strong bg-card text-foreground"

export const BORDER: Record<Tone, string> = {
  link: "border-link",
  ok: "border-ok",
  warn: "border-warn",
  danger: "border-destructive",
  neutral: "border-border-strong",
  purple: "border-purple",
}

export const TEXT: Record<Tone, string> = {
  link: "text-link",
  ok: "text-ok",
  warn: "text-warn",
  danger: "text-destructive",
  neutral: "text-muted-foreground",
  purple: "text-purple",
}

// SVG (the linked list): fill and stroke
export const SVG_BOX: Record<Tone, string> = {
  link: "fill-info-bg stroke-link",
  ok: "fill-ok-bg stroke-ok",
  warn: "fill-warn-bg stroke-warn",
  danger: "fill-danger-bg stroke-destructive",
  neutral: "fill-muted stroke-border-strong",
  purple: "fill-purple-bg stroke-purple",
}

export const SVG_TEXT: Record<Tone, string> = {
  link: "fill-link",
  ok: "fill-ok",
  warn: "fill-warn",
  danger: "fill-destructive",
  neutral: "fill-muted-foreground",
  purple: "fill-purple",
}

export const SVG_STROKE: Record<Tone, string> = {
  link: "stroke-link",
  ok: "stroke-ok",
  warn: "stroke-warn",
  danger: "stroke-destructive",
  neutral: "stroke-muted-foreground",
  purple: "stroke-purple",
}

/** The small name above a view: a variable, so not uppercased */
export const VIEW_LABEL = "mb-1 font-mono text-11 text-muted-foreground"

/** Seconds a pointer takes to slide to its next place; the player sets it from the speed */
export const SlideContext = createContext(0.35)

/** The transition of everything that moves; instant when the system asks for reduced motion */
export function useSlide(): Transition {
  const seconds = useContext(SlideContext)
  const reduce = useReducedMotion()
  return reduce ? { duration: 0 } : { duration: seconds, ease: [0.25, 0.1, 0.25, 1] }
}

/**
 * Pointers on the same index and side are stacked: the first sits next to the cells (level 0),
 * the next one a line further out.
 */
export function stackPointers<T extends { side?: "above" | "below" }>(
  pointers: T[],
  at: (pointer: T) => number | string
): (T & { level: number })[] {
  const seen = new Map<string, number>()
  return pointers.map((pointer) => {
    const key = `${pointer.side ?? "above"}:${at(pointer)}`
    const level = seen.get(key) ?? 0
    seen.set(key, level + 1)
    return { ...pointer, level }
  })
}

export const isAbove = (pointer: { side?: Pointer["side"] }) =>
  (pointer.side ?? "above") === "above"
