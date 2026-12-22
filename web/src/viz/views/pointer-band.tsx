import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import type { Pointer } from "../types"
import { TEXT, stackPointers, useSlide } from "./style"

const LINE = 14 // px per stacked name
const ARROW = 12

/**
 * Pointer names over (or under) a row of equal slots, each with an arrow to its slot. A pointer
 * slides when its index changes; outside the slots it fades out at the nearest edge.
 */
export function PointerBand({
  pointers,
  slots,
  side,
}: {
  pointers: Pointer[]
  slots: number
  side: "above" | "below"
}) {
  const slide = useSlide()
  if (pointers.length === 0 || slots === 0) return null
  const stacked = stackPointers(pointers, (p) => p.index)
  const levels = Math.max(...stacked.map((p) => p.level)) + 1
  return (
    <div aria-hidden className="relative" style={{ height: ARROW + LINE * levels }}>
      {stacked.map((pointer) => {
        const visible = pointer.index >= 0 && pointer.index < slots
        const index = Math.min(Math.max(pointer.index, 0), slots - 1)
        const offset = pointer.level * LINE
        const Arrow = side === "above" ? ArrowDownIcon : ArrowUpIcon
        return (
          <motion.div
            key={pointer.name}
            className={cn(
              "absolute flex items-center",
              side === "above" ? "bottom-0 flex-col" : "top-0 flex-col-reverse",
              TEXT[pointer.tone ?? "link"]
            )}
            style={{ width: `${100 / slots}%` }}
            initial={false}
            animate={{
              left: `${(index / slots) * 100}%`,
              y: side === "above" ? -offset : offset,
              opacity: visible ? 1 : 0,
            }}
            transition={slide}
          >
            <span className="font-mono text-11 leading-[14px] font-semibold whitespace-nowrap">
              {pointer.name}
            </span>
            {pointer.level === 0 ? (
              <Arrow className="size-3" strokeWidth={2.5} />
            ) : (
              <span className="h-3" />
            )}
          </motion.div>
        )
      })}
    </div>
  )
}
