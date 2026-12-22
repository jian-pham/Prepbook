import { ArrowLeftRightIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Panel } from "@/components/common/page"
import { comparesOfTopic, comparesWith, splitTitle } from "@/content/compares"
import { useContent } from "@/content/context"
import type { Compare } from "@/content/load"
import { localize } from "@/content/localize"
import { useLang, useNotebook } from "@/notebook/hooks"
import { getLive } from "@/notebook/logic"
import type { Pattern } from "@/notebook/schema"
import { patternIdFor } from "@/notebook/suggestions"
import { href } from "@/state/router"

// Links to the comparison pages (data/<module>/compare/): from a pattern to the pages that
// include it, and from a topic to all of its pages.

/** What a compared item is called: the user's pattern made from it, else its title in data/ */
export function useItemName(): (itemId: string) => string {
  const nb = useNotebook()
  const content = useContent()
  const lang = useLang()
  return (itemId) =>
    getLive(nb.patterns, patternIdFor(itemId))?.name ??
    localize(content.items.get(itemId)?.item.title, lang) ??
    itemId
}

/** A page's title: its opening heading, else the names of the patterns it compares */
export function useCompareTitle(): (compare: Compare) => string {
  const { t } = useTranslation()
  const lang = useLang()
  const name = useItemName()
  return (compare) =>
    splitTitle(localize(compare.text, lang) ?? "").title ??
    compare.items.map(name).join(` ${t("compare.versus")} `)
}

const ROW = "flex items-center gap-2 text-14 max-md:min-h-11"
const ICON = "size-3.5 shrink-0 text-muted-foreground"

/** "Compare with": the pages that include the item this pattern was made from */
export function CompareLinks({ pattern }: { pattern: Pattern }) {
  const { t } = useTranslation()
  const content = useContent()
  const name = useItemName()
  const sourceId = pattern.sourceId
  const compares = sourceId ? comparesWith(content, sourceId) : []
  if (!sourceId || !compares.length) return null
  return (
    <div>
      <h3 className="mb-1.5 text-13 font-semibold">{t("compare.with")}</h3>
      <ul className="space-y-1">
        {compares.map((compare) => (
          <li key={compare.id} className={ROW}>
            <ArrowLeftRightIcon aria-hidden className={ICON} />
            <a href={href.compare(compare.id)} className="min-w-0 truncate">
              {compare.items
                .filter((id) => id !== sourceId)
                .map(name)
                .join(", ")}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** "Patterns that are easy to confuse": every comparison page of the topic */
export function TopicCompares({ topicId }: { topicId: string }) {
  const { t } = useTranslation()
  const content = useContent()
  const title = useCompareTitle()
  const compares = comparesOfTopic(content, topicId)
  if (!compares.length) return null
  return (
    <Panel title={t("compare.confusable")}>
      <p className="mb-2 text-12 text-muted-foreground">{t("compare.confusableHint")}</p>
      <ul className="space-y-1">
        {compares.map((compare) => (
          <li key={compare.id} className={ROW}>
            <ArrowLeftRightIcon aria-hidden className={ICON} />
            <a href={href.compare(compare.id)} className="min-w-0">
              {title(compare)}
            </a>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
