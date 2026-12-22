import {
  ArrowDownIcon,
  ArrowDownLeftIcon,
  ArrowDownRightIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ArrowUpLeftIcon,
  ArrowUpRightIcon,
  type LucideIcon,
} from "lucide-react"
import { motion } from "motion/react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { useLocalized } from "../text"
import type { Pointer, TableViewData, Value } from "../types"
import { PointerBand } from "./pointer-band"
import { FILL, PLAIN, VIEW_LABEL, isAbove, useSlide } from "./style"

// A DP table as a real <table>, so a screen reader reads it by row and column. Cells are 32px
// (28px on a phone); a wider table scrolls inside its own box. The cell being computed is ringed,
// the cells it reads get a dashed ring and an arrow pointing toward it (↘ the diagonal, ↓ the
// row above, → the cell to the left), and the traced answer is ringed in green at the end.

/** [row step, column step] from a read cell toward the current one → its arrow */
const ARROWS: Record<string, LucideIcon> = {
  "1,1": ArrowDownRightIcon,
  "1,0": ArrowDownIcon,
  "1,-1": ArrowDownLeftIcon,
  "0,1": ArrowRightIcon,
  "0,-1": ArrowLeftIcon,
  "-1,1": ArrowUpRightIcon,
  "-1,0": ArrowUpIcon,
  "-1,-1": ArrowUpLeftIcon,
}

const HEAD = "px-1 font-mono text-12 font-normal whitespace-nowrap text-muted-foreground"
const INDEX = "font-mono text-[10px] leading-none text-faint"

export function TableView({ data }: { data: TableViewData }) {
  const { t } = useTranslation()
  const loc = useLocalized()
  const slide = useSlide()
  const cols = Math.max(0, ...data.cells.map((row) => row.length), data.colHeaders?.length ?? 0)
  const key = (r: number, c: number) => `${r},${c}`
  const reads = new Set((data.reads ?? []).map(([r, c]) => key(r, c)))
  const path = new Set((data.path ?? []).map(([r, c]) => key(r, c)))
  const [cr, cc] = data.current ?? [-1, -1]
  const hasRowHead = data.rowHeaders !== undefined || data.rowIndex === true
  const hasColHead = data.colHeaders !== undefined || data.colIndex === true
  const corner = [data.rowAxis, data.colAxis].filter(Boolean).join(" \\ ")
  const show = (value: Value | null) => (value === null ? "" : value === " " ? "␣" : value)
  const dim = new Set(data.dim)
  const above = (data.pointers ?? []).filter(isAbove)
  const below = (data.pointers ?? []).filter((p) => !isAbove(p))
  // Named columns sit in a row of their own, one cell spanning every column, so the band's
  // equal slots line up with the columns
  const pointerRow = (pointers: Pointer[], side: "above" | "below") =>
    pointers.length > 0 && (
      <tr aria-hidden>
        {hasRowHead && <td />}
        <td colSpan={cols} className="p-0">
          <PointerBand pointers={pointers} slots={cols} side={side} />
        </td>
      </tr>
    )

  return (
    <figure className="min-w-0">
      {data.label !== undefined && (
        <figcaption className={VIEW_LABEL}>{loc(data.label)}</figcaption>
      )}
      <div className="overflow-x-auto pt-0.5 pb-1">
        <table className="border-separate border-spacing-0.5 [--cell:2rem] max-md:[--cell:1.75rem]">
          {(hasColHead || above.length > 0) && (
            <thead>
              {pointerRow(above, "above")}
              {hasColHead && (
                <tr>
                  {hasRowHead && (
                    <td className={cn(HEAD, "text-right text-11 text-faint")}>{corner}</td>
                  )}
                  {Array.from({ length: cols }, (_, c) => (
                    <th key={c} scope="col" className={cn(HEAD, "h-6 align-bottom")}>
                      <span className="flex flex-col items-center gap-0.5">
                        {data.colIndex && <span className={INDEX}>{c}</span>}
                        <span>{show(data.colHeaders?.[c] ?? "")}</span>
                      </span>
                    </th>
                  ))}
                </tr>
              )}
            </thead>
          )}
          <tbody>
            {data.cells.map((row, r) => (
              <tr key={r}>
                {hasRowHead && (
                  <th scope="row" className={cn(HEAD, "text-right")}>
                    <span className="inline-flex items-baseline gap-1">
                      {data.rowIndex && <span className={INDEX}>{r}</span>}
                      <span>{show(data.rowHeaders?.[r] ?? "")}</span>
                    </span>
                  </th>
                )}
                {Array.from({ length: cols }, (_, c) => {
                  const k = key(r, c)
                  const value = row[c] ?? null
                  const tone = data.tones?.[k]
                  const isCurrent = r === cr && c === cc
                  const isRead = reads.has(k) && !isCurrent
                  const onPath = path.has(k)
                  const Arrow = isRead
                    ? ARROWS[`${Math.sign(cr - r)},${Math.sign(cc - c)}`]
                    : undefined
                  const notes = [
                    isCurrent ? t("viz.tableCurrent") : "",
                    isRead ? t("viz.tableReads") : "",
                    onPath ? t("viz.tablePath") : "",
                  ].filter(Boolean)
                  return (
                    <td
                      key={c}
                      className={cn("p-0 transition-opacity", dim.has(k) && "opacity-35")}
                    >
                      <div
                        className={cn(
                          "relative flex size-(--cell) items-center justify-center rounded-sm border font-mono text-13 transition-colors duration-300",
                          tone ? FILL[tone] : value === null ? "border-border bg-card" : PLAIN,
                          isCurrent && "ring-2 ring-primary ring-offset-1 ring-offset-card",
                          isRead && "outline-2 outline-offset-1 outline-warn outline-dashed",
                          onPath && !isCurrent && "outline-2 outline-offset-1 outline-ok",
                          onPath && "font-bold"
                        )}
                      >
                        {Arrow && (
                          <Arrow
                            aria-hidden
                            className="absolute top-0 right-0 size-2.5 text-warn"
                            strokeWidth={3}
                          />
                        )}
                        {value === null ? (
                          <span className="sr-only">{t("viz.tableBlank")}</span>
                        ) : (
                          <motion.span
                            key={String(value)}
                            initial={{ opacity: 0, scale: 0.6 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={slide}
                          >
                            {show(value)}
                          </motion.span>
                        )}
                        {notes.length > 0 && <span className="sr-only"> ({notes.join(", ")})</span>}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
          {below.length > 0 && <tfoot>{pointerRow(below, "below")}</tfoot>}
        </table>
      </div>
    </figure>
  )
}
