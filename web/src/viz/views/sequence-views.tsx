import { ArrowLeftIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { useLocalized } from "../text"
import type { ItemData, QueueViewData, StackViewData } from "../types"
import { FILL, PLAIN, VIEW_LABEL, useSlide } from "./style"

// Stack and queue are drawn sideways, like the "bottom → top" columns of the lessons' dry runs:
// short on a phone, and they scroll inside their own box when long.

const ITEM =
  "flex h-8 min-w-8 shrink-0 items-center justify-center rounded-sm border px-1.5 font-mono text-13 whitespace-nowrap transition-colors duration-300"

/** Bottom → top, left to right: a push slides in at the top end, a pop lifts off */
export function StackView({ data }: { data: StackViewData }) {
  const { t } = useTranslation()
  const loc = useLocalized()
  const slide = useSlide()
  return (
    <figure className="min-w-0">
      {data.label !== undefined && (
        <figcaption className={VIEW_LABEL}>{loc(data.label)}</figcaption>
      )}
      <div className="overflow-x-auto py-1">
        <div className="relative flex w-max min-w-0 items-center gap-1 border-l-2 border-border-strong pl-1.5">
          <span className="sr-only">{t("viz.stackBottom")}</span>
          <Items items={data.items} enter={{ x: 12 }} leave={{ y: -14 }} slide={slide} />
          {data.items.length === 0 ? (
            <span className="font-mono text-12 text-faint">{t("viz.empty")}</span>
          ) : (
            <span className="ml-0.5 flex items-center gap-0.5 font-mono text-11 font-semibold text-link">
              <ArrowLeftIcon aria-hidden className="size-3" strokeWidth={2.5} />
              {t("viz.stackTop")}
            </span>
          )}
        </div>
      </div>
    </figure>
  )
}

/** Front → back, left to right: an item joins at the back and leaves from the front */
export function QueueView({ data }: { data: QueueViewData }) {
  const { t } = useTranslation()
  const loc = useLocalized()
  const slide = useSlide()
  return (
    <figure className="min-w-0">
      {data.label !== undefined && (
        <figcaption className={VIEW_LABEL}>{loc(data.label)}</figcaption>
      )}
      <div className="overflow-x-auto py-1">
        <div className="relative flex w-max min-w-0 items-center gap-1">
          <span className="font-mono text-11 text-muted-foreground">{t("viz.queueFront")}</span>
          <Items items={data.items} enter={{ x: 12 }} leave={{ x: -14 }} slide={slide} />
          {data.items.length === 0 && (
            <span className="font-mono text-12 text-faint">{t("viz.empty")}</span>
          )}
          <span className="font-mono text-11 text-muted-foreground">{t("viz.queueBack")}</span>
        </div>
      </div>
    </figure>
  )
}

function Items({
  items,
  enter,
  leave,
  slide,
}: {
  items: ItemData[]
  enter: { x?: number; y?: number }
  leave: { x?: number; y?: number }
  slide: ReturnType<typeof useSlide>
}) {
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {items.map((item) => (
        <motion.span
          layout="position"
          key={item.id}
          className={cn(ITEM, item.tone ? FILL[item.tone] : PLAIN)}
          initial={{ opacity: 0, ...enter }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={{ opacity: 0, ...leave }}
          transition={slide}
        >
          {item.value}
        </motion.span>
      ))}
    </AnimatePresence>
  )
}
