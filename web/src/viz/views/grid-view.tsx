import { ArrowRightIcon } from "lucide-react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { useLocalized } from "../text"
import type { GridViewData, Pointer } from "../types"
import { PointerBand } from "./pointer-band"
import { FILL, PLAIN, TEXT, VIEW_LABEL, stackPointers, useSlide } from "./style"

/**
 * A matrix or grid: cells with tones, the current cell ringed, row names (top, bottom) on the
 * left and column names (left, right) above. Cells are 36px, 30px on a phone; a wider grid
 * scrolls inside its own box.
 */
export function GridView({ data }: { data: GridViewData }) {
  const loc = useLocalized()
  const rows = data.cells.length
  const cols = Math.max(0, ...data.cells.map((row) => row.length))
  const dim = new Set(data.dim)
  const [cr, cc] = data.current ?? [-1, -1]
  const rowPointers = data.rowPointers ?? []

  return (
    <figure className="min-w-0">
      {data.label !== undefined && (
        <figcaption className={VIEW_LABEL}>{loc(data.label)}</figcaption>
      )}
      <div className="overflow-x-auto pb-0.5">
        <div
          className="inline-grid [--cell:2.25rem] max-md:[--cell:1.875rem]"
          style={{ gridTemplateColumns: "auto auto" }}
        >
          <div />
          <div style={{ width: `calc(var(--cell) * ${cols})` }}>
            <PointerBand pointers={data.colPointers ?? []} slots={cols} side="above" />
          </div>
          <RowPointers pointers={rowPointers} rows={rows} />
          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${cols}, var(--cell))`,
              gridAutoRows: "var(--cell)",
            }}
          >
            {data.cells.flatMap((row, r) =>
              Array.from({ length: cols }, (_, c) => {
                const key = `${r},${c}`
                const tone = data.tones?.[key]
                const mark = data.marks?.[key]
                const value = row[c] ?? ""
                return (
                  <div key={key} className={cn("p-0.5", dim.has(key) && "opacity-35")}>
                    <div
                      className={cn(
                        "relative flex size-full items-center justify-center rounded-sm border font-mono text-13 transition-colors duration-300",
                        tone ? FILL[tone] : PLAIN,
                        r === cr && c === cc && "ring-2 ring-primary ring-offset-1 ring-offset-card"
                      )}
                    >
                      {mark && (
                        <span className="absolute top-0 left-0.5 text-[10px] leading-none font-bold">
                          {mark}
                        </span>
                      )}
                      {value}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </figure>
  )
}

/** Row names beside the grid, each with an arrow to its row; they slide between rows */
function RowPointers({ pointers, rows }: { pointers: Pointer[]; rows: number }) {
  const slide = useSlide()
  if (pointers.length === 0 || rows === 0) return <div />
  const stacked = stackPointers(pointers, (p) => p.index)
  const count = new Map<number, number>()
  for (const p of stacked) count.set(p.index, (count.get(p.index) ?? 0) + 1)
  return (
    <div aria-hidden className="relative min-w-16 pr-0.5">
      {stacked.map((p) => {
        const visible = p.index >= 0 && p.index < rows
        const index = Math.min(Math.max(p.index, 0), rows - 1)
        const offset = (p.level - ((count.get(p.index) ?? 1) - 1) / 2) * 13
        return (
          <motion.div
            key={p.name}
            className={cn(
              "absolute right-0.5 flex items-center justify-end gap-0.5",
              TEXT[p.tone ?? "link"]
            )}
            style={{ height: `${100 / rows}%` }}
            initial={false}
            animate={{ top: `${(index / rows) * 100}%`, y: offset, opacity: visible ? 1 : 0 }}
            transition={slide}
          >
            <span className="font-mono text-11 font-semibold">{p.name}</span>
            <ArrowRightIcon className="size-3" strokeWidth={2.5} />
          </motion.div>
        )
      })}
    </div>
  )
}
