import { useId } from "react"
import { AnimatePresence, motion } from "motion/react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { useLocalized } from "../text"
import type { GraphViewData, Tone } from "../types"
import { R, edgePath, layoutGraph } from "./graph-layout"
import { SVG_BOX, SVG_STROKE, SVG_TEXT, VIEW_LABEL, useSlide } from "./style"

// A graph drawn in SVG. Node places come from graph-layout.ts; a node that moves (a Union-Find
// tree re-hung under a new root) slides there, an edge morphs with it, the current-node ring
// glides from node to node. Edges are drawn first, so nodes and badges sit on top of them.

const TONES: Tone[] = ["link", "ok", "warn", "danger", "neutral", "purple"]
const ARROW = 5 // room left at an edge's end for its arrowhead
const BADGE_H = 15

export function GraphView({ data }: { data: GraphViewData }) {
  const { t } = useTranslation()
  const loc = useLocalized()
  const slide = useSlide()
  const uid = useId().replace(/[^\w-]/g, "")
  const { pos, width, height } = layoutGraph(data)
  const visited = data.visited ? new Set(data.visited) : null
  const current = data.current !== undefined ? pos.get(data.current) : undefined
  const labelOf = new Map(data.nodes.map((node) => [node.id, String(node.label)]))

  const edges = data.edges.flatMap((edge) => {
    const a = pos.get(edge.from)
    const b = pos.get(edge.to)
    if (!a || !b || edge.from === edge.to) return []
    const others = data.nodes
      .filter((node) => node.id !== edge.from && node.id !== edge.to)
      .map((node) => pos.get(node.id)!)
    return [{ edge, ...edgePath(a, b, others, data.directed ? ARROW : 0) }]
  })

  const arrow = data.directed ? "→" : "–"
  const description = [
    t("viz.graphNodes", {
      list: data.nodes
        .map((node) => {
          const notes = [
            node.id === data.current ? t("viz.graphCurrent") : "",
            visited && !visited.has(node.id) ? t("viz.graphUnvisited") : "",
            node.badge !== undefined && node.badge !== "" ? String(node.badge) : "",
          ].filter(Boolean)
          return notes.length ? `${node.label} (${notes.join(", ")})` : String(node.label)
        })
        .join(", "),
    }),
    t("viz.graphEdges", {
      list: data.edges
        .map(
          (e) =>
            `${labelOf.get(e.from) ?? e.from} ${arrow} ${labelOf.get(e.to) ?? e.to}` +
            (e.weight !== undefined ? ` (${e.weight})` : "")
        )
        .join(", "),
    }),
  ].join(". ")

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
          className="mx-auto block h-auto font-mono"
          style={{ width: `min(100%, ${width}px)`, minWidth: width * 0.8 }}
        >
          {data.directed && (
            <defs>
              {[...TONES, "dim" as const].map((tone) => (
                <marker
                  key={tone}
                  id={`${uid}-${tone}`}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto"
                >
                  <path
                    d="M 0 0 L 10 5 L 0 10 z"
                    className={tone === "dim" ? "fill-border-strong" : SVG_TEXT[tone]}
                  />
                </marker>
              ))}
            </defs>
          )}

          <AnimatePresence initial={false}>
            {edges.map(({ edge, d }) => {
              const tone = edge.tone ?? "neutral"
              return (
                <motion.path
                  key={`${edge.from}>${edge.to}`}
                  fill="none"
                  strokeWidth={edge.tone && !edge.dim ? 2.5 : 1.5}
                  strokeDasharray={edge.dim ? "4 4" : undefined}
                  className={cn(
                    "transition-[stroke] duration-300",
                    edge.dim ? "stroke-border-strong" : SVG_STROKE[tone]
                  )}
                  markerEnd={data.directed ? `url(#${uid}-${edge.dim ? "dim" : tone})` : undefined}
                  initial={{ opacity: 0, d }}
                  animate={{ opacity: 1, d }}
                  exit={{ opacity: 0 }}
                  transition={slide}
                />
              )
            })}
          </AnimatePresence>

          {edges.map(({ edge, mid }) =>
            edge.weight === undefined ? null : (
              <motion.g
                key={`w${edge.from}>${edge.to}`}
                initial={false}
                animate={{ x: mid.x, y: mid.y }}
                transition={slide}
              >
                <rect
                  x={-(String(edge.weight).length * 7 + 8) / 2}
                  y={-8}
                  width={String(edge.weight).length * 7 + 8}
                  height={16}
                  rx={3}
                  className="fill-card stroke-border"
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={11}
                  className={edge.tone && !edge.dim ? SVG_TEXT[edge.tone] : "fill-muted-foreground"}
                >
                  {edge.weight}
                </text>
              </motion.g>
            )
          )}

          {data.nodes.map((node) => {
            const p = pos.get(node.id)!
            const unseen = visited !== null && !visited.has(node.id)
            const badge = node.badge === undefined ? "" : String(node.badge)
            const badgeWidth = badge.length * 7 + 8
            return (
              <motion.g
                key={node.id}
                initial={false}
                animate={{ x: p.x, y: p.y }}
                transition={slide}
              >
                <circle
                  r={R}
                  strokeWidth={1.5}
                  strokeDasharray={unseen ? "4 3" : undefined}
                  className={cn(
                    "transition-colors duration-300",
                    node.tone ? SVG_BOX[node.tone] : "fill-card stroke-border-strong"
                  )}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={13}
                  fontWeight={600}
                  className={
                    node.tone
                      ? SVG_TEXT[node.tone]
                      : unseen
                        ? "fill-muted-foreground"
                        : "fill-foreground"
                  }
                >
                  {node.label}
                </text>
                {badge && (
                  <g transform={`translate(0 ${R + 4 + BADGE_H / 2})`}>
                    <rect
                      x={-badgeWidth / 2}
                      y={-BADGE_H / 2}
                      width={badgeWidth}
                      height={BADGE_H}
                      rx={BADGE_H / 2}
                      className={cn(
                        "fill-card",
                        node.badgeTone ? SVG_STROKE[node.badgeTone] : "stroke-border"
                      )}
                    />
                    <motion.text
                      key={badge}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={11}
                      className={
                        node.badgeTone ? SVG_TEXT[node.badgeTone] : "fill-muted-foreground"
                      }
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={slide}
                    >
                      {badge}
                    </motion.text>
                  </g>
                )}
              </motion.g>
            )
          })}

          {current && (
            <motion.circle
              r={R + 4}
              fill="none"
              strokeWidth={2}
              className="stroke-primary"
              initial={false}
              animate={{ cx: current.x, cy: current.y }}
              transition={slide}
            />
          )}
        </svg>
      </div>
    </figure>
  )
}
