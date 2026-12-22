import { useEffect, useId, useMemo, useRef, useState } from "react"
import { ArrowRightIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { LevelMeter } from "@/components/common/badges"
import { useTopicNext, useTopicTrack } from "@/components/shell/track-switch"
import { useContent } from "@/content/context"
import { useNow } from "@/lib/clock"
import { cn } from "@/lib/utils"
import { useNotebook, useSamples } from "@/notebook/hooks"
import { getLive, patternStatus, patternsOfTopic, type Level } from "@/notebook/logic"
import { onTrack } from "@/notebook/plan"
import { MAP_SIZE, layoutPrereqMap, neighbourIds } from "@/notebook/prereq-map"
import { patternRequires } from "@/notebook/roadmap"
import { href } from "@/state/router"

// The prerequisite map of one topic (layout rule in notebook/prereq-map.ts): the arrows are
// an SVG drawn behind, the patterns real links on top, so they take the app's classes, focus
// rings and keyboard. Colours are Tailwind tokens, so a theme change repaints it by itself.

/** Same meanings as LevelMeter: hollow, ringed, ringed green, filled green */
const LEVEL_BOX: Record<Level, string> = {
  0: "border border-border-strong bg-card",
  1: "border-2 border-link bg-card",
  2: "border-2 border-ok-fill bg-card",
  3: "border-2 border-ok-fill bg-ok-bg",
}

function LegendBox({ level }: { level: Level }) {
  return <span aria-hidden className={cn("inline-block h-3 w-5 rounded-sm", LEVEL_BOX[level])} />
}

export function PrereqMap({ topicId }: { topicId: string }) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const content = useContent()
  const now = useNow()
  const samples = useSamples()
  const { track } = useTopicTrack(topicId)
  const next = useTopicNext(topicId)
  // The box under the pointer or the focus: its arrows light up, the rest fades
  const [pointed, setPointed] = useState<string | null>(null)
  const markerId = `map-arrow-${useId().replace(/[^\w-]/g, "")}`

  const patterns = useMemo(
    () => patternsOfTopic(nb, topicId).filter((p) => onTrack(content, p, track)),
    [nb, topicId, content, track]
  )
  const layout = useMemo(
    () =>
      layoutPrereqMap(
        patterns.map((p) => ({
          id: p.id,
          requires: patternRequires(content, nb, p).map((r) => r.id),
        }))
      ),
    [patterns, content, nb]
  )

  // A wide map opens scrolled to the pattern marked Next
  const scroller = useRef<HTMLDivElement>(null)
  const nextX = layout.nodes.find((n) => n.id === next?.id)?.x
  useEffect(() => {
    const el = scroller.current
    if (!el || nextX === undefined) return
    if (nextX < el.scrollLeft || nextX + MAP_SIZE.nodeWidth > el.scrollLeft + el.clientWidth)
      el.scrollLeft = Math.max(0, nextX - MAP_SIZE.gapX)
  }, [nextX])

  const topic = getLive(nb.topics, topicId)
  if (!topic) return null
  if (!patterns.length)
    return <p className="text-14 text-muted-foreground">{t("prereqMap.empty")}</p>

  const byId = new Map(patterns.map((p) => [p.id, p]))
  const nameOf = (id: string) => byId.get(id)?.name ?? id
  const lit = pointed ? neighbourIds(layout, pointed) : null
  const touches = (from: string, to: string) => pointed === from || pointed === to
  const hasLoop = layout.edges.some((e) => e.cyclic)
  const { nodeWidth, nodeHeight } = MAP_SIZE

  return (
    <section aria-label={t("prereqMap.label", { name: topic.name })}>
      <div ref={scroller} className="overflow-x-auto rounded-md border bg-card">
        <div className="relative" style={{ width: layout.width, height: layout.height }}>
          <svg
            aria-hidden
            width={layout.width}
            height={layout.height}
            className="pointer-events-none absolute inset-0"
          >
            <defs>
              {(["", "-lit"] as const).map((suffix) => (
                <marker
                  key={suffix}
                  id={`${markerId}${suffix}`}
                  viewBox="0 0 8 8"
                  refX="8"
                  refY="4"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto"
                >
                  <path
                    d="M0 0L8 4L0 8z"
                    className={suffix ? "fill-link" : "fill-muted-foreground"}
                  />
                </marker>
              ))}
            </defs>
            {layout.edges.map((edge) => {
              const on = touches(edge.from, edge.to)
              return (
                <path
                  key={`${edge.from}-${edge.to}`}
                  data-from={edge.from}
                  data-to={edge.to}
                  d={edge.path}
                  fill="none"
                  strokeWidth={on ? 2 : 1.25}
                  strokeDasharray={edge.cyclic ? "4 3" : undefined}
                  markerEnd={`url(#${markerId}${on ? "-lit" : ""})`}
                  className={cn(
                    on ? "stroke-link" : "stroke-muted-foreground",
                    lit && !on && "opacity-25"
                  )}
                />
              )
            })}
          </svg>
          <ul>
            {layout.nodes.map((node) => {
              const pattern = byId.get(node.id)
              if (!pattern) return null
              const level = patternStatus(nb, pattern, now, samples).level
              const isNext = next?.id === node.id
              const relations = [
                node.requires.length > 0 &&
                  t("prereqMap.learnFirst", { names: node.requires.map(nameOf).join(", ") }),
                node.unlocks.length > 0 &&
                  t("prereqMap.unlocks", { names: node.unlocks.map(nameOf).join(", ") }),
              ].filter(Boolean)
              // Spoken: the name first (as shown), its level, Next, then what it needs and opens
              const shown = [pattern.name, t(`level.${level}`), isNext && t("topic.pathNext")]
              const label = [`${shown.filter(Boolean).join(", ")}.`, ...relations].join(" ")
              return (
                <li
                  key={node.id}
                  className="absolute"
                  style={{ left: node.x, top: node.y, width: nodeWidth, height: nodeHeight }}
                >
                  <a
                    href={href.pattern(node.id)}
                    aria-label={label}
                    title={pattern.name}
                    onPointerEnter={() => setPointed(node.id)}
                    onPointerLeave={() => setPointed(null)}
                    onFocus={() => setPointed(node.id)}
                    onBlur={() => setPointed(null)}
                    className={cn(
                      "flex h-full flex-col justify-center rounded-md px-2.5 leading-tight text-foreground no-underline transition-opacity hover:no-underline focus-visible:ring-2 focus-visible:ring-ring",
                      LEVEL_BOX[level],
                      isNext ? "outline-2 outline-offset-2 outline-link" : "outline-none",
                      lit && !lit.has(node.id) && "opacity-45"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span aria-hidden className="flex shrink-0">
                        <LevelMeter level={level} />
                      </span>
                      <span
                        className={cn(
                          "min-w-0 truncate text-13",
                          isNext ? "font-semibold" : "font-medium"
                        )}
                      >
                        {pattern.name}
                      </span>
                    </span>
                    <span className="mt-0.5 flex min-w-0 items-center gap-1 text-11 text-muted-foreground">
                      <span className="truncate">{t(`level.${level}`)}</span>
                      {isNext && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-link">
                          <span aria-hidden>·</span>
                          <ArrowRightIcon aria-hidden className="size-3" />
                          {t("topic.pathNext")}
                        </span>
                      )}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-12 text-muted-foreground">
        {([0, 1, 2, 3] as const).map((level) => (
          <span key={level} className="inline-flex items-center gap-1.5">
            <LegendBox level={level} />
            {t(`level.${level}`)}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="inline-block h-3 w-5 rounded-sm border border-border-strong outline-2 outline-offset-1 outline-link"
          />
          {t("topic.pathNext")}
        </span>
        {layout.edges.length > 0 && <span>{t("prereqMap.legendArrow")}</span>}
        {hasLoop && <span>{t("prereqMap.legendLoop")}</span>}
      </div>
      {layout.edges.length === 0 && (
        <p className="mt-2 text-13 text-faint">{t("prereqMap.noLinks")}</p>
      )}
    </section>
  )
}
