import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { Segmented } from "@/components/segmented"
import { useContent } from "@/content/context"
import { useNow } from "@/lib/clock"
import { cn } from "@/lib/utils"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import { patternsOfTopic } from "@/notebook/logic"
import { hasFastTrack, keptOnFast, topicTrack, type Track } from "@/notebook/plan"
import type { Pattern } from "@/notebook/schema"
import { learnNext } from "@/notebook/today"
import { uiActions, useUiStore } from "@/state/ui"

// A topic's roadmap is read on one of two tracks: Full (every pattern) or Fast (the must-know
// ones only). One choice per topic on this device, shared by the sidebar, the topic page, the
// plan and Today. Edit mode always shows every pattern, so reordering never skips hidden ones.

export interface TopicTrack {
  track: Track
  /** The topic has must-know patterns: the fast track is offered */
  offered: boolean
  /** Patterns the fast track hides; 0 on the full track */
  hidden: number
}

export function useTopicTrack(topicId: string): TopicTrack {
  const content = useContent()
  const nb = useNotebook()
  const chosen = useUiStore((s) => s.trackByTopic[topicId])
  return useMemo(() => {
    const track = topicTrack(content, nb, topicId, chosen)
    return {
      track,
      offered: hasFastTrack(content, nb, topicId),
      hidden:
        track === "fast"
          ? patternsOfTopic(nb, topicId).filter((p) => !keptOnFast(content, p)).length
          : 0,
    }
  }, [content, nb, topicId, chosen])
}

/** The pattern marked Next in a topic: Today's rule (`learnNext`) kept to the topic and its track */
export function useTopicNext(topicId: string): Pattern | undefined {
  const content = useContent()
  const nb = useNotebook()
  const now = useNow()
  const samples = useSamples()
  const lang = useLang()
  const tracks = useUiStore((s) => s.trackByTopic)
  return useMemo(
    () =>
      learnNext({ content, nb, now, samples, lang, lastTopicId: topicId, tracks }, topicId)
        ?.pattern,
    [content, nb, now, samples, lang, topicId, tracks]
  )
}

/** "Lộ trình: Cấp tốc / Đầy đủ", and how many patterns the fast track hides */
export function TrackSwitch({ topicId, className }: { topicId: string; className?: string }) {
  const { t } = useTranslation()
  const { track, offered, hidden } = useTopicTrack(topicId)
  const editing = useUiStore((s) => s.editRoadmap)
  // Without a must-know pattern the fast track would be empty: nothing to choose
  if (!offered) return null
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1", className)}>
      <span aria-hidden className="text-12 text-muted-foreground">
        {t("track.label")}
      </span>
      <Segmented
        label={t("track.label")}
        value={track}
        onChange={(value) => uiActions.setTrack(topicId, value)}
        className="max-md:*:h-11"
        options={[
          { value: "fast", label: t("track.fast"), title: t("track.fastTitle") },
          { value: "full", label: t("track.full"), title: t("track.fullTitle") },
        ]}
      />
      {track === "fast" && (
        <span className="text-12 text-muted-foreground">
          {editing ? t("track.editShowsAll") : t("track.hidden", { count: hidden })}
        </span>
      )}
    </div>
  )
}
