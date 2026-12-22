import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { useLocalized } from "../text"
import type { ArrayViewData } from "../types"
import { PointerBand } from "./pointer-band"
import { BORDER, FILL, PLAIN, VIEW_LABEL, isAbove, useSlide } from "./style"

// Cells are as wide as CELL_MAX when there is room, shrink down to CELL_MIN on a narrow screen,
// and below that the view scrolls sideways inside its own box: the page never widens.
const CELL_MAX = 44
const CELL_MIN = 26

/** An array or string as a row of cells, with index labels, pointers and window boxes */
export function ArrayView({ data }: { data: ArrayViewData }) {
  const loc = useLocalized()
  const slide = useSlide()
  const n = data.values.length
  const slots = n + (data.end ? 1 : 0)
  const pointers = data.pointers ?? []
  const struck = new Set(data.struck)
  const dim = new Set(data.dim)
  const columns = { gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }

  return (
    <figure className="min-w-0">
      {data.label !== undefined && (
        <figcaption className={VIEW_LABEL}>{loc(data.label)}</figcaption>
      )}
      <div className="overflow-x-auto pt-1 pb-0.5">
        <div
          className="relative"
          style={{ width: `min(100%, ${slots * CELL_MAX}px)`, minWidth: slots * CELL_MIN }}
        >
          <PointerBand pointers={pointers.filter(isAbove)} slots={slots} side="above" />
          <div className="relative grid" style={columns}>
            {data.values.map((value, i) => {
              const tone = data.tones?.[i]
              return (
                <div key={i} className={cn("p-0.5 transition-opacity", dim.has(i) && "opacity-35")}>
                  <div
                    className={cn(
                      "flex h-9 items-center justify-center overflow-hidden rounded-sm border font-mono text-14 transition-colors duration-300",
                      tone ? FILL[tone] : PLAIN,
                      struck.has(i) && "line-through decoration-2",
                      struck.has(i) && !tone && "text-faint"
                    )}
                  >
                    <motion.span
                      key={String(value)}
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={slide}
                    >
                      {value === " " ? "␣" : value}
                    </motion.span>
                  </div>
                </div>
              )
            })}
            {data.end && (
              <div className="p-0.5">
                <div className="h-9 rounded-sm border border-dashed border-border-strong" />
              </div>
            )}
            {(data.ranges ?? []).map((range, k) => {
              const empty = range.to < range.from
              const from = Math.max(0, Math.min(range.from, slots - 1))
              const span = empty ? 0 : Math.min(range.to, slots - 1) - from + 1
              return (
                <motion.div
                  key={k}
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute rounded-md border-2",
                    BORDER[range.tone ?? "link"]
                  )}
                  style={{ top: -1 - 3 * k, bottom: -1 - 3 * k }}
                  initial={false}
                  animate={{
                    left: `${(from / slots) * 100}%`,
                    width: `${(span / slots) * 100}%`,
                    opacity: empty ? 0 : 1,
                  }}
                  transition={slide}
                />
              )
            })}
          </div>
          <div aria-hidden className="grid font-mono text-11 text-faint" style={columns}>
            {Array.from({ length: slots }, (_, i) => (
              <span key={i} className="text-center leading-4">
                {i}
              </span>
            ))}
          </div>
          <PointerBand pointers={pointers.filter((p) => !isAbove(p))} slots={slots} side="below" />
        </div>
      </div>
    </figure>
  )
}
