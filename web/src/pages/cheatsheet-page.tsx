import { useId, useMemo, useState } from "react"
import { ClipboardCopyIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { LevelTag, TopicDot } from "@/components/common/badges"
import { Markdown } from "@/components/common/markdown"
import { PageHeader, Panel } from "@/components/common/page"
import { LABEL } from "@/components/section"
import { Tag } from "@/components/tag"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { useContent } from "@/content/context"
import { useNow } from "@/lib/clock"
import { cn } from "@/lib/utils"
import {
  cheatSheet,
  cheatSheetMarkdown,
  sampleNotesFrom,
  sectionMarkdown,
  type CheatPattern,
} from "@/notebook/cheatsheet"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import { getLive } from "@/notebook/logic"
import { href } from "@/state/router"

// One page per topic to skim before an interview: per pattern, in roadmap order, the sections
// worth rereading. The user's own words first; the sample note where they have none, marked.

/** The section's title, for any topic kind (the keys are those of templates.ts) */
const sectionTitleKey = (key: string) => `section.${key}.title` as "section.recognition.title"

function PatternSheet({ entry }: { entry: CheatPattern }) {
  const { t } = useTranslation()
  const headingId = useId()
  const { pattern, level, sections } = entry
  return (
    <article aria-labelledby={headingId} className="rounded-md border bg-card px-4 py-3">
      <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <a id={headingId} href={href.pattern(pattern.id)} className="text-15 font-semibold">
          {pattern.name}
        </a>
        <LevelTag level={level} />
      </h3>
      {sections.length ? (
        sections.map((section) => (
          <div key={section.key} className="mt-2.5">
            <h4 className={cn(LABEL, "mb-1 flex flex-wrap items-center gap-1.5")}>
              {t(sectionTitleKey(section.key))}
              {section.sample && (
                <Tag tone="neutral" className="tracking-normal normal-case">
                  {t("cheatsheet.sample")}
                </Tag>
              )}
            </h4>
            <Markdown
              text={sectionMarkdown(section)}
              className={cn(
                "space-y-2 text-13 leading-6",
                section.sample && "text-muted-foreground"
              )}
            />
          </div>
        ))
      ) : (
        <p className="mt-1 text-13 text-faint">{t("section.empty")}</p>
      )}
    </article>
  )
}

export function CheatsheetPage({ id }: { id: string }) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const now = useNow()
  const content = useContent()
  const samples = useSamples()
  const lang = useLang()
  const toggleId = useId()
  const [startedOnly, setStartedOnly] = useState(true)
  const topic = getLive(nb.topics, id)
  const sheet = useMemo(
    () =>
      topic &&
      cheatSheet({
        nb,
        topic,
        now,
        samples,
        sampleNote: sampleNotesFrom(content, topic.kind, lang),
        startedOnly,
      }),
    [nb, topic, now, samples, content, lang, startedOnly]
  )

  if (!topic || !sheet) {
    return (
      <PageHeader title={t("notFound.title")}>
        <p className="mt-2 text-14">
          <a href={href.today}>{t("notFound.back")}</a>
        </p>
      </PageHeader>
    )
  }
  const title = t("cheatsheet.title", { name: topic.name })

  const copy = async () => {
    const text = cheatSheetMarkdown(sheet, {
      title,
      noPhase: t("phase.none"),
      sample: t("cheatsheet.sample"),
      level: (level) => t(`level.${level}`),
      section: (key) => t(sectionTitleKey(key)),
    })
    try {
      await navigator.clipboard.writeText(text)
      toast.success(t("cheatsheet.copied"))
    } catch {
      // No clipboard (an insecure page, an old WebView) or permission refused
      toast.error(t("cheatsheet.copyFailed"))
    }
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: topic.name, href: href.topic(topic.id) }]}
        docTitle={title}
        title={
          <>
            <TopicDot color={topic.color} className="size-3" />
            <span className="min-w-0">{title}</span>
          </>
        }
        actions={
          <Button
            variant="outline"
            className="max-md:h-11"
            disabled={!sheet.shown}
            onClick={() => void copy()}
          >
            <ClipboardCopyIcon />
            {t("cheatsheet.copy")}
          </Button>
        }
      >
        <p className="mt-1 text-14 text-muted-foreground">{t("cheatsheet.intro")}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <label
            htmlFor={toggleId}
            className="flex cursor-pointer items-center gap-2 text-13 max-md:min-h-11"
          >
            <Checkbox
              id={toggleId}
              checked={startedOnly}
              onCheckedChange={(c) => setStartedOnly(c === true)}
            />
            {t("cheatsheet.startedOnly")}
          </label>
          <span className="font-mono text-12 text-muted-foreground">
            {t("cheatsheet.shown", { shown: sheet.shown, total: sheet.total })}
          </span>
        </div>
      </PageHeader>

      {sheet.shown ? (
        sheet.phases.map(({ phase, patterns }) => (
          <section key={phase?.id ?? "none"} className="mb-6 last:mb-0">
            <h2 className="mb-2 border-b pb-1 text-15 font-semibold">
              {phase ? phase.name : t("phase.none")}
            </h2>
            <div className="space-y-3">
              {patterns.map((entry) => (
                <PatternSheet key={entry.pattern.id} entry={entry} />
              ))}
            </div>
          </section>
        ))
      ) : (
        <Panel>
          <p className="text-14 text-muted-foreground">
            {sheet.total
              ? t("cheatsheet.noneStarted", { filter: t("cheatsheet.startedOnly") })
              : t("cheatsheet.noPatterns")}
          </p>
          {sheet.total > 0 ? (
            <Button
              variant="outline"
              className="mt-3 max-md:h-11"
              onClick={() => setStartedOnly(false)}
            >
              {t("cheatsheet.showAll")}
            </Button>
          ) : (
            <Button asChild variant="outline" className="mt-3 max-md:h-11">
              <a href={href.topic(topic.id)} className="no-underline hover:no-underline">
                {t("cheatsheet.openRoadmap")}
              </a>
            </Button>
          )}
        </Panel>
      )}
    </>
  )
}
