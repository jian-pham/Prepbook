import { useId } from "react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { useLocalized } from "../text"
import type { ListViewData, Tone } from "../types"
import {
  SVG_BOX,
  SVG_STROKE,
  SVG_TEXT,
  VIEW_LABEL,
  isAbove,
  stackPointers,
  useSlide,
} from "./style"

// A linked list drawn in SVG: nodes stay in one row, and each next arrow is a path from its
// node to the node it points at. A path always has the same shape (M x y Q cx cy x y), so when
// `cur.next = prev` flips an arrow, motion morphs it from one target to the other. Arrows to a
// node that is not a neighbour (a cycle's back edge) bend below the row.

const W = 38 // node box
const H = 30
const GAP = 22
const PAD = 8
const LINE = 14 // px per stacked pointer name
const ARROW = 10
const DEPTH = 22 // how far an arrow to a far node bends below the row

const TONES: Tone[] = ["link", "ok", "warn", "danger", "neutral", "purple"]

export function ListView({ data }: { data: ListViewData }) {
  const loc = useLocalized()
  const slide = useSlide()
  const uid = useId().replace(/[^\w-]/g, "")
  const n = data.nodes.length
  const index = new Map(data.nodes.map((node, i) => [node.id, i]))
  const pointers = stackPointers(
    (data.pointers ?? []).filter((p) => index.has(p.node)),
    (p) => p.node
  )
  const above = pointers.filter(isAbove)
  const below = pointers.filter((p) => !isAbove(p))
  const levels = (list: { level: number }[]) =>
    list.length ? Math.max(...list.map((p) => p.level)) + 1 : 0
  const edges = Object.entries(data.next).flatMap(([from, to]) => {
    const a = index.get(from)
    const b = index.get(to)
    return a === undefined || b === undefined ? [] : [{ from, a, b }]
  })
  const far = edges.some((e) => Math.abs(e.a - e.b) !== 1)

  const top = levels(above) ? ARROW + LINE * levels(above) + 4 : 4
  const cy = top + H / 2
  const base = top + H // bottom edge of the nodes
  const bottom = base + (far ? DEPTH + 4 : 0)
  const width = PAD * 2 + n * W + Math.max(0, n - 1) * GAP
  const height = bottom + (levels(below) ? ARROW + LINE * levels(below) + 4 : 4)
  const x = (i: number) => PAD + i * (W + GAP)

  function path(a: number, b: number) {
    if (b === a + 1) return `M ${x(a) + W} ${cy} Q ${x(a) + W + GAP / 2} ${cy} ${x(b) - 1} ${cy}`
    if (b === a - 1) return `M ${x(a)} ${cy} Q ${x(a) - GAP / 2} ${cy} ${x(b) + W + 1} ${cy}`
    if (a === b) {
      return `M ${x(a) + W} ${cy} Q ${x(a) + W + DEPTH} ${base + DEPTH} ${x(a) + W / 2 + 6} ${base + 1}`
    }
    const mid = (x(a) + x(b)) / 2 + W / 2
    return `M ${x(a) + W / 2} ${base} Q ${mid} ${base + DEPTH * 2} ${x(b) + W / 2} ${base + 1}`
  }

  const value = (id: string) => String(data.nodes[index.get(id) ?? -1]?.value ?? "")
  const description = [
    ...edges.map((e) => `${value(e.from)} → ${value(data.nodes[e.b]!.id)}`),
    ...pointers.map((p) => `${p.name}: ${value(p.node)}`),
  ].join(", ")

  return (
    <figure className="min-w-0">
      {data.label !== undefined && (
        <figcaption className={VIEW_LABEL}>{loc(data.label)}</figcaption>
      )}
      <p className="sr-only">{description}</p>
      <div className="overflow-x-auto">
        <svg
          aria-hidden
          viewBox={`0 0 ${width} ${height}`}
          className="block h-auto font-mono"
          style={{ width: `min(100%, ${width}px)`, minWidth: width * 0.8 }}
        >
          <defs>
            {TONES.map((tone) => (
              <marker
                key={tone}
                id={`${uid}-${tone}`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" className={SVG_TEXT[tone]} />
              </marker>
            ))}
          </defs>

          <AnimatePresence initial={false}>
            {edges.map(({ from, a, b }) => {
              const tone = data.arrowTones?.[from] ?? "neutral"
              return (
                <motion.path
                  key={from}
                  fill="none"
                  strokeWidth={1.5}
                  className={SVG_STROKE[tone]}
                  markerEnd={`url(#${uid}-${tone})`}
                  initial={{ opacity: 0, d: path(a, b) }}
                  animate={{ opacity: 1, d: path(a, b) }}
                  exit={{ opacity: 0 }}
                  transition={slide}
                />
              )
            })}
          </AnimatePresence>

          {data.nodes.map((node, i) =>
            node.null ? (
              <text
                key={node.id}
                x={x(i) + W / 2}
                y={cy}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={11}
                className="fill-faint"
              >
                null
              </text>
            ) : (
              <g key={node.id}>
                <rect
                  x={x(i)}
                  y={top}
                  width={W}
                  height={H}
                  rx={4}
                  strokeWidth={1.25}
                  className={cn(
                    "transition-colors duration-300",
                    node.tone ? SVG_BOX[node.tone] : "fill-card stroke-border-strong"
                  )}
                />
                <text
                  x={x(i) + W / 2}
                  y={cy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={13}
                  className={node.tone ? SVG_TEXT[node.tone] : "fill-foreground"}
                >
                  {node.value}
                </text>
              </g>
            )
          )}

          {pointers.map((p) => {
            const i = index.get(p.node)!
            const up = isAbove(p)
            const tone = p.tone ?? "link"
            return (
              <motion.g
                key={p.name}
                className={SVG_TEXT[tone]}
                initial={false}
                animate={{
                  x: x(i) + W / 2,
                  y: up ? top - 2 - p.level * LINE : bottom + 2 + p.level * LINE,
                }}
                transition={slide}
              >
                <text
                  y={up ? -ARROW - 3 : ARROW + 3}
                  textAnchor="middle"
                  dominantBaseline={up ? "auto" : "hanging"}
                  fontSize={11}
                  fontWeight={600}
                >
                  {p.name}
                </text>
                {p.level === 0 && (
                  <path
                    d={
                      up
                        ? `M 0 ${-ARROW} L 0 -1 M -3 -4 L 0 -1 L 3 -4`
                        : `M 0 ${ARROW} L 0 1 M -3 4 L 0 1 L 3 4`
                    }
                    fill="none"
                    strokeWidth={1.5}
                    className={SVG_STROKE[tone]}
                  />
                )}
              </motion.g>
            )
          })}
        </svg>
      </div>
    </figure>
  )
}
