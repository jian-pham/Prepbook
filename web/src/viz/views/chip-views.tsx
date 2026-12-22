import { AnimatePresence, motion } from "motion/react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { useLocalized } from "../text"
import type { MapViewData, Value, VarsViewData } from "../types"
import { FILL, VIEW_LABEL, useSlide } from "./style"

const CHIP =
  "inline-flex items-baseline gap-0.5 rounded-sm border px-1.5 py-px font-mono text-13 transition-colors duration-300"

/** A hash map as key:value chips, in insertion order; new keys pop in, removed ones fade out */
export function MapView({ data }: { data: MapViewData }) {
  const { t } = useTranslation()
  const loc = useLocalized()
  const slide = useSlide()
  return (
    <figure className="min-w-0">
      {data.label !== undefined && (
        <figcaption className={VIEW_LABEL}>{loc(data.label)}</figcaption>
      )}
      <div className="relative flex min-h-7 flex-wrap items-center gap-1.5">
        <span aria-hidden className="font-mono text-13 text-faint">
          {"{"}
        </span>
        <AnimatePresence initial={false} mode="popLayout">
          {data.entries.map(({ key, value }) => {
            const tone = data.tones?.[String(key)]
            return (
              <motion.span
                layout="position"
                key={String(key)}
                className={cn(CHIP, tone ? FILL[tone] : "border-border bg-background")}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={slide}
              >
                <span>{key}</span>
                <span className="text-faint">:</span>
                <Flash value={value} />
              </motion.span>
            )
          })}
        </AnimatePresence>
        {data.entries.length === 0 && (
          <span className="font-mono text-12 text-faint">{t("viz.empty")}</span>
        )}
        <span aria-hidden className="font-mono text-13 text-faint">
          {"}"}
        </span>
      </div>
    </figure>
  )
}

/** Variables as name = value; a changed value fades in */
export function VarsView({ data }: { data: VarsViewData }) {
  const loc = useLocalized()
  return (
    <figure className="min-w-0">
      {data.label !== undefined && (
        <figcaption className={VIEW_LABEL}>{loc(data.label)}</figcaption>
      )}
      <dl className="flex flex-wrap gap-1.5">
        {data.vars.map((v) => (
          <div
            key={v.name}
            className={cn(CHIP, "gap-1", v.tone ? FILL[v.tone] : "border-border bg-background")}
          >
            <dt className={cn(!v.tone && "text-muted-foreground")}>{v.name}</dt>
            <span aria-hidden className="text-faint">
              =
            </span>
            <dd>
              <Flash value={v.value} />
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  )
}

function Flash({ value }: { value: Value | boolean | null }) {
  const slide = useSlide()
  const text = value === null ? "null" : String(value)
  return (
    <motion.span
      key={text}
      className="inline-block"
      initial={{ opacity: 0.2, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={slide}
    >
      {text}
    </motion.span>
  )
}
