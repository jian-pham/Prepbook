import { useMemo } from "react"
import { AnimatePresence, motion } from "motion/react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { useLocalized } from "../text"
import type { TreeNodeData, TreeViewData, Value } from "../types"
import { LEVEL, NODE_H, layoutTree, type PlacedNode } from "./tree-layout"
import { SVG_BOX, SVG_STROKE, SVG_TEXT, VIEW_LABEL, useSlide } from "./style"

// A tree drawn in SVG at its natural size: on a narrow screen it scrolls inside its own box,
// so the page never widens and the drawing never shrinks from one step to the next. Nodes
// slide to their new place when the tree changes shape; a new node grows out of its parent.

const PAD = 6
const LINE = 13 // px per stacked pointer name
const ARROW = 8
const BADGE_H = 15
const BADGE_CHAR = 6.2 // one character at 10px
/** Text drawn over edges keeps a halo of the card colour, so it stays readable */
const HALO = "stroke-card [paint-order:stroke]"

const badgeWidth = (badge: Value) => Math.max(BADGE_H, String(badge).length * BADGE_CHAR + 8)

export function TreeView({ data }: { data: TreeViewData }) {
  const { t } = useTranslation()
  const loc = useLocalized()
  const slide = useSlide()
  const layout = useMemo(() => layoutTree(data), [data])
  const byId = new Map(data.nodes.map((node) => [node.id, node]))
  const placed = new Map(layout.nodes.map((node) => [node.id, node]))
  const dim = new Set(data.dim)

  // Pointers on one node are stacked upwards, the first one nearest the node
  const pointers = (data.pointers ?? []).filter((p) => placed.has(p.node))
  const level = new Map<string, number>()
  const stacked = pointers.map((p) => {
    const at = level.get(p.node) ?? 0
    level.set(p.node, at + 1)
    return { ...p, level: at }
  })

  // What sticks out of the node boxes: badges to the right, pointer names on both sides
  let left = 0
  let right = layout.width
  for (const node of layout.nodes) {
    const badge = byId.get(node.id)?.badge
    if (badge !== undefined && badge !== "") {
      right = Math.max(right, node.x + node.w / 2 + badgeWidth(badge) - 8)
    }
  }
  for (const p of stacked) {
    const node = placed.get(p.node)!
    const half = (p.name.length * BADGE_CHAR * 1.1) / 2
    left = Math.min(left, node.x - half)
    right = Math.max(right, node.x + half)
  }
  const rootLevels = Math.max(
    0,
    ...stacked.filter((p) => p.node === data.root).map((p) => p.level + 1)
  )
  const top = PAD + 6 + (rootLevels ? ARROW + LINE * rootLevels : 0)
  const width = Math.ceil(right - left + PAD * 2)
  const height = Math.ceil(top + NODE_H + Math.max(0, layout.depth) * LEVEL + PAD)
  const at = (node: PlacedNode) => ({
    x: node.x - left + PAD,
    y: top + NODE_H / 2 + node.depth * LEVEL,
  })

  const edges = layout.nodes.flatMap((node) => {
    const parent = node.parent === null ? undefined : placed.get(node.parent)
    return parent ? [{ parent, child: node }] : []
  })
  const edgePath = (from: { x: number; y: number }, to: { x: number; y: number }) =>
    `M ${from.x} ${from.y + NODE_H / 2} L ${to.x} ${to.y - NODE_H / 2}`

  const description = useDescription(data, layout.nodes, byId)

  return (
    <figure className="min-w-0">
      {data.label !== undefined && (
        <figcaption className={VIEW_LABEL}>{loc(data.label)}</figcaption>
      )}
      <p className="sr-only">{description}</p>
      {layout.nodes.length === 0 ? (
        <p aria-hidden className="font-mono text-12 text-faint">
          {t("viz.empty")}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <svg
            aria-hidden
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="block max-w-none font-mono"
          >
            <AnimatePresence initial={false}>
              {edges.map(({ parent, child }) => {
                const tone = data.edgeTones?.[child.id]
                const from = at(parent)
                // Keyed by the pair, so a parent and child that swap places (a heap) keep their edge
                const key = [parent.id, child.id].sort().join("~")
                return (
                  <motion.path
                    key={key}
                    fill="none"
                    strokeWidth={tone ? 2 : 1.25}
                    className={tone ? SVG_STROKE[tone] : "stroke-border-strong"}
                    initial={{ opacity: 0, d: edgePath(from, from) }}
                    animate={{
                      opacity: dim.has(child.id) ? 0.35 : 1,
                      d: edgePath(from, at(child)),
                    }}
                    exit={{ opacity: 0 }}
                    transition={slide}
                  />
                )
              })}
            </AnimatePresence>

            <AnimatePresence initial={false}>
              {edges.map(({ parent, child }) => {
                const label = data.edgeLabels?.[child.id]
                if (label === undefined || label === "") return null
                const a = at(parent)
                const b = at(child)
                const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
                const tone = data.edgeTones?.[child.id]
                return (
                  <motion.g
                    key={`label-${child.id}`}
                    initial={{ opacity: 0, x: a.x, y: a.y }}
                    animate={{ opacity: dim.has(child.id) ? 0.35 : 1, ...mid }}
                    exit={{ opacity: 0 }}
                    transition={slide}
                  >
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={12}
                      fontWeight={600}
                      strokeWidth={4}
                      className={cn(HALO, tone ? SVG_TEXT[tone] : "fill-foreground")}
                    >
                      {label}
                    </text>
                  </motion.g>
                )
              })}
            </AnimatePresence>

            <AnimatePresence initial={false}>
              {layout.nodes.map((node) => {
                const item = byId.get(node.id)!
                const parent = node.parent === null ? undefined : placed.get(node.parent)
                const start = at(parent ?? node)
                return (
                  <motion.g
                    key={node.id}
                    initial={{ opacity: 0, ...start }}
                    animate={{ opacity: dim.has(node.id) ? 0.35 : 1, ...at(node) }}
                    exit={{ opacity: 0 }}
                    transition={slide}
                  >
                    <NodeShape item={item} w={node.w} current={data.current === node.id} />
                  </motion.g>
                )
              })}
            </AnimatePresence>

            {stacked.map((p) => {
              const tone = p.tone ?? "link"
              return (
                <motion.g
                  key={`pointer-${p.name}`}
                  className={SVG_TEXT[tone]}
                  initial={false}
                  animate={at(placed.get(p.node)!)}
                  transition={slide}
                >
                  <text
                    y={-NODE_H / 2 - ARROW - 3 - p.level * LINE}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    strokeWidth={3}
                    className={HALO}
                  >
                    {p.name}
                  </text>
                  {p.level === 0 && (
                    <path
                      d={`M 0 ${-NODE_H / 2 - ARROW} L 0 ${-NODE_H / 2 - 2} M -3 ${-NODE_H / 2 - 5} L 0 ${-NODE_H / 2 - 2} L 3 ${-NODE_H / 2 - 5}`}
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
      )}
    </figure>
  )
}

/** One node, centred on 0,0: its box (a circle when the label is short), ring, end mark, badge */
function NodeShape({ item, w, current }: { item: TreeNodeData; w: number; current: boolean }) {
  const box = item.tone ? SVG_BOX[item.tone] : "fill-card stroke-border-strong"
  const badge = item.badge
  return (
    <>
      {current && (
        <rect
          x={-w / 2 - 4}
          y={-NODE_H / 2 - 4}
          width={w + 8}
          height={NODE_H + 8}
          rx={NODE_H / 2 + 4}
          fill="none"
          strokeWidth={2}
          className="stroke-primary"
        />
      )}
      <rect
        x={-w / 2}
        y={-NODE_H / 2}
        width={w}
        height={NODE_H}
        rx={NODE_H / 2}
        strokeWidth={1.25}
        className={cn("transition-colors duration-300", box)}
      />
      {item.end && (
        <rect
          x={-w / 2 + 3}
          y={-NODE_H / 2 + 3}
          width={w - 6}
          height={NODE_H - 6}
          rx={NODE_H / 2 - 3}
          fill="none"
          strokeWidth={1.25}
          className={item.tone ? SVG_STROKE[item.tone] : "stroke-foreground"}
        />
      )}
      {item.value !== "" && (
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={13}
          className={item.tone ? SVG_TEXT[item.tone] : "fill-foreground"}
        >
          {item.value}
        </text>
      )}
      {badge !== undefined && badge !== "" && (
        <g transform={`translate(${w / 2 - 8} ${-NODE_H / 2 - 4})`}>
          <rect
            width={badgeWidth(badge)}
            height={BADGE_H}
            rx={BADGE_H / 2}
            strokeWidth={1}
            className={item.badgeTone ? SVG_BOX[item.badgeTone] : "fill-card stroke-border-strong"}
          />
          <text
            x={badgeWidth(badge) / 2}
            y={BADGE_H / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10}
            fontWeight={600}
            className={item.badgeTone ? SVG_TEXT[item.badgeTone] : "fill-foreground"}
          >
            {badge}
          </text>
        </g>
      )}
    </>
  )
}

/**
 * The tree in words for screen readers: each parent with its children ("3 → 9, 20"), a missing
 * child as null, then the current node and the pointers. An empty node (a trie node) is named
 * by the edge labels from the root down to it.
 */
function useDescription(
  data: TreeViewData,
  nodes: PlacedNode[],
  byId: Map<string, TreeNodeData>
): string {
  const { t } = useTranslation()
  const placed = new Map(nodes.map((node) => [node.id, node]))
  const name = (id: string): string => {
    const item = byId.get(id)
    let text = item ? String(item.value) : ""
    if (text === "") {
      const letters: string[] = []
      for (let at = placed.get(id); at && at.parent !== null; at = placed.get(at.parent)) {
        letters.unshift(data.edgeLabels?.[at.id] ?? "")
      }
      text = letters.join("") || "·"
    }
    if (item?.badge !== undefined && item.badge !== "") text += ` (${item.badge})`
    return item?.end ? t("viz.treeEnd", { node: text }) : text
  }
  if (nodes.length === 0) return t("viz.empty")
  const parts = nodes.flatMap((node) => {
    const kids = (data.children[node.id] ?? []).map((kid) =>
      kid !== null && placed.get(kid)?.parent === node.id ? name(kid) : "null"
    )
    return kids.some((kid) => kid !== "null") ? [`${name(node.id)} → ${kids.join(", ")}`] : []
  })
  if (parts.length === 0) parts.push(name(nodes[0]!.id))
  if (data.current !== undefined && placed.has(data.current)) {
    parts.push(t("viz.treeCurrent", { node: name(data.current) }))
  }
  for (const p of data.pointers ?? []) {
    if (placed.has(p.node)) parts.push(`${p.name}: ${name(p.node)}`)
  }
  return parts.join("; ")
}
