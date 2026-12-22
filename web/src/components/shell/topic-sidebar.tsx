import { ArrowRightIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, ScrollTextIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { LevelBar, TopicDot } from "@/components/common/badges"
import { PlanSummary } from "@/components/common/interview-plan"
import { EditRoadmapToggle } from "@/components/shell/edit-controls"
import { TopicTree } from "@/components/shell/topic-tree"
import { TrackSwitch, useTopicNext, useTopicTrack } from "@/components/shell/track-switch"
import { Button } from "@/components/ui/button"
import { useContent } from "@/content/context"
import { useNow } from "@/lib/clock"
import { cn } from "@/lib/utils"
import { useNotebook, useSamples } from "@/notebook/hooks"
import { getLive, topicStatus } from "@/notebook/logic"
import { onTrack } from "@/notebook/plan"
import { href } from "@/state/router"
import { uiActions, useUiStore } from "@/state/ui"

// The workspace of one topic: its progress, what to learn next and its roadmap. Shown beside
// the topic's own screens (wide screens) or in a drawer (phones).

/** The sidebar's content; the shell decides where it sits */
export function TopicSidebar({
  topicId,
  onNavigate,
  onCollapse,
  className,
}: {
  topicId: string
  /** A link or row was followed (the phone drawer closes) */
  onNavigate?: () => void
  /** Shown as a "hide" button in the head when given */
  onCollapse?: () => void
  className?: string
}) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const now = useNow()
  const samples = useSamples()
  const content = useContent()
  const editing = useUiStore((s) => s.editRoadmap)
  const { track } = useTopicTrack(topicId)
  const next = useTopicNext(topicId)
  const topic = getLive(nb.topics, topicId)
  if (!topic) return null
  // Progress counts the patterns on the track; Next follows Today's rule within the topic
  const status = topicStatus(nb, topic.id, now, samples, (p) => onTrack(content, p, track))
  const allGotIt = status.total > 0 && status.byLevel[2] + status.byLevel[3] === status.total

  return (
    <aside
      aria-label={t("shell.roadmapOf", { name: topic.name })}
      className={cn("flex min-h-0 flex-col bg-background", className)}
    >
      <div className="shrink-0 space-y-2 border-b px-3 pt-3 pb-3">
        <div className="flex items-center gap-2">
          <TopicDot color={topic.color} className="size-2.5" />
          <a
            href={href.topic(topic.id)}
            onClick={onNavigate}
            className="min-w-0 flex-1 truncate text-14 font-semibold text-foreground no-underline hover:underline max-md:py-2.5"
          >
            {topic.name}
          </a>
          {onCollapse && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("shell.hideSidebar")}
              title={t("shell.hideSidebar")}
              onClick={onCollapse}
            >
              <PanelLeftCloseIcon />
            </Button>
          )}
        </div>
        <TrackSwitch topicId={topic.id} />
        <LevelBar byLevel={status.byLevel} />
        <p className="font-mono text-12 text-muted-foreground">
          {t("shell.patternsGot", {
            done: status.byLevel[2] + status.byLevel[3],
            total: status.total,
          })}
          {" · "}
          {t("shell.solvedAlone", { count: status.solvedAlone })}
        </p>
        {next ? (
          <a
            href={href.pattern(next.id)}
            onClick={onNavigate}
            className="flex items-center gap-1.5 text-13 max-md:min-h-11"
          >
            <ArrowRightIcon aria-hidden className="size-3.5 shrink-0" />
            <span className="min-w-0 truncate">{t("topic.next", { name: next.name })}</span>
          </a>
        ) : (
          allGotIt && <p className="text-13 text-ok">{t("topic.allGotIt")}</p>
        )}
        <PlanSummary topicId={topic.id} onNavigate={onNavigate} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto py-1">
        <TopicTree key={topic.id} topicId={topic.id} onNavigate={onNavigate} />
      </div>

      <div className="shrink-0 space-y-1.5 border-t px-3 py-2.5">
        {editing && <p className="text-12 text-muted-foreground">{t("tree.editHint")}</p>}
        <a
          href={href.cheatsheet(topic.id)}
          onClick={onNavigate}
          className="flex items-center gap-1.5 text-13 max-md:min-h-11"
        >
          <ScrollTextIcon aria-hidden className="size-3.5 shrink-0" />
          {t("nav.cheatsheet")}
        </a>
        <EditRoadmapToggle className="w-full justify-start" />
      </div>
    </aside>
  )
}

/** What is left of the sidebar while it is hidden: a button to show it again */
export function SidebarRail({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <div
      className={cn(
        "flex w-10 shrink-0 flex-col items-center border-r bg-background pt-2",
        className
      )}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("shell.showSidebar")}
        title={t("shell.showSidebar")}
        onClick={() => uiActions.setSidebarOpen(true)}
      >
        <PanelLeftOpenIcon />
      </Button>
    </div>
  )
}
