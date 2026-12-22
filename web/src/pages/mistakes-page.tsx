import { useId, useState } from "react"
import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { OutcomeTag } from "@/components/common/badges"
import { SELECT } from "@/components/common/editing"
import { PageHeader, Panel } from "@/components/common/page"
import { LABEL } from "@/components/section"
import { Button } from "@/components/ui/button"
import { useNow } from "@/lib/clock"
import { formatDate } from "@/lib/time"
import { cn } from "@/lib/utils"
import { useLang, useNotebook } from "@/notebook/hooks"
import { getLive, topicsOf } from "@/notebook/logic"
import {
  RECENT_DAYS,
  WEEK_DAYS,
  mistakeLog,
  weekTrend,
  type MistakeHit,
  type MistakeSummary,
} from "@/notebook/mistakes"
import { href } from "@/state/router"

// The mistake log: every mistake tag picked on an attempt, gathered across problems, to see
// which mistakes keep coming back and where. Read only: tags are picked in the attempt form.

/** Attempts listed per tag before "Show all" */
const HITS_SHOWN = 5
/** Patterns named per tag; the rest are counted */
const PATTERNS_SHOWN = 5

const TREND_ICON = { up: TrendingUpIcon, down: TrendingDownIcon, same: MinusIcon } as const
// More of a mistake than the week before is the warning; fewer is the good news
const TREND_CLASS = { up: "text-warn", down: "text-ok", same: "text-muted-foreground" } as const

/** One attempt that carried the tag; the whole row opens the problem */
function HitRow({ hit }: { hit: MistakeHit }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { attempt, problem, patterns } = hit
  return (
    <li className="relative border-b px-4 py-2 last:border-b-0 hover:bg-muted/50 max-md:min-h-11">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <a
          href={href.problem(problem.id)}
          className="min-w-0 font-medium after:absolute after:inset-0"
        >
          {problem.title}
        </a>
        <OutcomeTag outcome={attempt.outcome} />
        <span className="ml-auto font-mono text-12 text-muted-foreground">
          {formatDate(attempt.at, lang)}
        </span>
      </div>
      <p className="text-12 text-muted-foreground">
        {patterns.length ? patterns.map((p) => p.name).join(", ") : t("mistakes.noPattern")}
      </p>
      {attempt.note.trim() && (
        <p className="mt-1 text-13 whitespace-pre-line">{attempt.note.trim()}</p>
      )}
    </li>
  )
}

function TagCard({ summary }: { summary: MistakeSummary }) {
  const { t } = useTranslation()
  const headingId = useId()
  const [showAll, setShowAll] = useState(false)
  const { tag, hits, patterns } = summary
  const trend = weekTrend(summary)
  const TrendIcon = TREND_ICON[trend]
  const shownHits = showAll ? hits : hits.slice(0, HITS_SHOWN)
  const morePatterns = patterns.length - PATTERNS_SHOWN

  return (
    <section aria-labelledby={headingId} className="rounded-md border bg-card">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b px-4 py-2.5">
        <h2 id={headingId} className="min-w-0 flex-[1_1_14rem] text-15 font-semibold">
          {t(`mistake.${tag}`)}
        </h2>
        <span className="font-mono text-12 text-muted-foreground">
          {t("mistakes.recent", { count: summary.recent, days: RECENT_DAYS })}
          {" · "}
          {t("mistakes.total", { count: summary.total })}
        </span>
      </div>

      <div className="space-y-3 px-4 pt-2.5 pb-3">
        <p className="flex flex-wrap items-center gap-x-1.5 text-13 text-muted-foreground">
          <TrendIcon aria-hidden className={cn("size-4 shrink-0", TREND_CLASS[trend])} />
          <span>
            {t("mistakes.week", {
              days: WEEK_DAYS,
              now: summary.thisWeek,
              before: summary.lastWeek,
            })}
          </span>
          <span className={TREND_CLASS[trend]}>({t(`mistakes.trend.${trend}`)})</span>
        </p>

        {patterns.length > 0 && (
          <div>
            <h3 className={LABEL}>{t("mistakes.patterns")}</h3>
            <ul className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-13">
              {patterns.slice(0, PATTERNS_SHOWN).map(({ pattern, count }) => (
                <li key={pattern.id} className="flex items-baseline gap-1.5">
                  <a
                    href={href.pattern(pattern.id)}
                    className="max-md:inline-flex max-md:min-h-11 max-md:items-center"
                  >
                    {pattern.name}
                  </a>
                  <span className="font-mono text-12 text-muted-foreground">
                    {t("mistakes.times", { count })}
                  </span>
                </li>
              ))}
              {morePatterns > 0 && (
                <li className="text-12 text-muted-foreground">
                  {t("mistakes.morePatterns", { count: morePatterns })}
                </li>
              )}
            </ul>
          </div>
        )}

        <div>
          <h3 className={LABEL}>{t("mistakes.attempts", { count: hits.length })}</h3>
          <ul className="-mx-4 mt-1.5 border-t">
            {shownHits.map((hit) => (
              <HitRow key={hit.attempt.id} hit={hit} />
            ))}
          </ul>
          {hits.length > HITS_SHOWN && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-1 -ml-2 max-md:h-11"
              aria-expanded={showAll}
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? t("mistakes.showFewer") : t("mistakes.showAll", { count: hits.length })}
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

export function MistakesPage() {
  const { t } = useTranslation()
  const nb = useNotebook()
  const now = useNow()
  const filterId = useId()
  // "": every topic
  const [topicId, setTopicId] = useState("")
  const topic = getLive(nb.topics, topicId)
  const log = mistakeLog(nb, now, topic?.id)

  return (
    <>
      <PageHeader
        title={t("nav.mistakes")}
        crumbs={[{ label: t("nav.review"), href: href.review }]}
        actions={
          <span className="flex items-center gap-2">
            <label htmlFor={filterId} className="text-13 text-muted-foreground">
              {t("mistakes.topic")}
            </label>
            <select
              id={filterId}
              className={cn(SELECT, "max-md:h-11")}
              value={topic ? topic.id : ""}
              onChange={(e) => setTopicId(e.target.value)}
            >
              <option value="">{t("mistakes.allTopics")}</option>
              {topicsOf(nb).map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </span>
        }
      >
        <p className="mt-1 text-14 text-muted-foreground">{t("mistakes.intro")}</p>
      </PageHeader>

      {log.length ? (
        <div className="flex flex-col gap-4">
          {log.map((summary) => (
            <TagCard key={summary.tag} summary={summary} />
          ))}
        </div>
      ) : (
        <Panel>
          <p className="text-14 font-medium">
            {topic ? t("mistakes.emptyTopic", { name: topic.name }) : t("mistakes.empty")}
          </p>
          <p className="mt-1 text-14 text-muted-foreground">
            {t("mistakes.howTo", { field: t("attempt.mistakes") })}
          </p>
        </Panel>
      )}
    </>
  )
}
