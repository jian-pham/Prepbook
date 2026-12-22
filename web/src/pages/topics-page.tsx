import { useMemo } from "react"
import { NetworkIcon, SettingsIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { LevelBar, TopicDot } from "@/components/common/badges"
import { InlineAdd } from "@/components/common/editing"
import { PageHeader } from "@/components/common/page"
import { EditRoadmapToggle, MoveButtons } from "@/components/shell/edit-controls"
import { enterTopic, topicHref } from "@/components/shell/topic-links"
import { Button } from "@/components/ui/button"
import { useContent } from "@/content/context"
import { useNow } from "@/lib/clock"
import { useNotebook, useSamples } from "@/notebook/hooks"
import { topicStatus, topicsOf } from "@/notebook/logic"
import { trackFilter } from "@/notebook/plan"
import { notebookActions } from "@/notebook/store"
import { href, navigate } from "@/state/router"
import { useUiStore } from "@/state/ui"

/** Every topic, each opening its own workspace; the order here is the order of the tabs */
export function TopicsPage() {
  const { t } = useTranslation()
  const nb = useNotebook()
  const now = useNow()
  const samples = useSamples()
  const routes = useUiStore((s) => s.lastTopicRoutes)
  const lastPatternId = useUiStore((s) => s.lastPatternId)
  const editing = useUiStore((s) => s.editRoadmap)
  const tracks = useUiStore((s) => s.trackByTopic)
  const content = useContent()
  // Counts follow each topic's track (fast: must-know only), like its sidebar
  const onTracks = useMemo(() => trackFilter(content, nb, tracks), [content, nb, tracks])
  const topics = topicsOf(nb)

  return (
    <>
      <PageHeader
        title={t("nav.topics")}
        actions={
          <>
            <EditRoadmapToggle />
            <Button asChild variant="outline" className="max-md:h-11">
              <a href={href.graph} className="no-underline hover:no-underline">
                <NetworkIcon />
                {t("nav.graph")}
              </a>
            </Button>
            <Button asChild variant="outline" className="max-md:h-11">
              <a href={href.settings} className="no-underline hover:no-underline">
                <SettingsIcon />
                {t("nav.settings")}
              </a>
            </Button>
          </>
        }
      >
        <p className="mt-1 text-14 text-muted-foreground">{t("topics.intro")}</p>
      </PageHeader>
      <ul aria-label={t("nav.topics")} className="max-w-160 rounded-md border bg-card">
        {topics.map((topic, i) => {
          const status = topicStatus(nb, topic.id, now, samples, onTracks)
          const to = topicHref(nb, topic.id, routes)
          return (
            <li
              key={topic.id}
              className="flex items-center gap-3 border-b px-3 py-2 last:border-b-0"
            >
              <TopicDot color={topic.color} className="size-2.5" />
              <a
                href={to}
                onClick={() => enterTopic(nb, topic.id, to, lastPatternId)}
                className="min-w-0 flex-1 truncate py-1.5 font-medium max-md:py-3"
              >
                {topic.name}
              </a>
              <div className="w-24 shrink-0 max-sm:hidden">
                <LevelBar byLevel={status.byLevel} />
              </div>
              <span className="shrink-0 font-mono text-12 text-muted-foreground">
                {t("topics.got", {
                  done: status.byLevel[2] + status.byLevel[3],
                  total: status.total,
                })}
              </span>
              {editing && (
                <MoveButtons
                  index={i}
                  count={topics.length}
                  name={topic.name}
                  onMove={(index) => notebookActions.moveTopic(topic.id, index)}
                />
              )}
            </li>
          )
        })}
      </ul>
      <InlineAdd
        className="mt-4 max-w-160"
        label={t("topic.add")}
        placeholder={t("topic.namePlaceholder")}
        onAdd={(name) => navigate(href.topic(notebookActions.addTopic(name, "concept", "gray")))}
      />
    </>
  )
}
