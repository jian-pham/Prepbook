import { PlusIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { LevelMeter } from "@/components/common/badges"
import { Markdown } from "@/components/common/markdown"
import { PageHeader } from "@/components/common/page"
import { useCompareTitle, useItemName } from "@/components/pattern/compare-links"
import { Button } from "@/components/ui/button"
import { splitTitle } from "@/content/compares"
import { useContent } from "@/content/context"
import { localize } from "@/content/localize"
import { useNow } from "@/lib/clock"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import { getLive, patternStatus } from "@/notebook/logic"
import { notebookActions } from "@/notebook/store"
import { patternIdFor } from "@/notebook/suggestions"
import { href } from "@/state/router"

// #/compare/<id>: two or more patterns that are easy to confuse, side by side. The page is
// Markdown from data/<module>/compare/<id>.<lang>.md; it belongs to its module's topic.

const CHIP =
  "inline-flex max-w-full items-center gap-2 rounded-full border bg-background px-3 py-1 text-13 max-md:min-h-11"

/** The patterns compared: the user's pattern when added, else its name and a button to add it */
function PatternChips({ items }: { items: string[] }) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const content = useContent()
  const lang = useLang()
  const samples = useSamples()
  const now = useNow()
  const name = useItemName()
  return (
    <ul aria-label={t("compare.patterns")} className="mt-3 flex flex-wrap gap-2">
      {items.map((itemId) => {
        const pattern = getLive(nb.patterns, patternIdFor(itemId))
        return (
          <li key={itemId} className="max-w-full">
            {pattern ? (
              <a
                href={href.pattern(pattern.id)}
                className={`${CHIP} hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none`}
              >
                <LevelMeter level={patternStatus(nb, pattern, now, samples).level} />
                <span className="min-w-0 truncate">{pattern.name}</span>
              </a>
            ) : (
              <span className={`${CHIP} py-0.5 pr-1`}>
                <span className="min-w-0 truncate text-muted-foreground">{name(itemId)}</span>
                <Button
                  size="xs"
                  variant="ghost"
                  className="rounded-full max-md:h-11"
                  aria-label={t("compare.addNamed", { name: name(itemId) })}
                  onClick={() => notebookActions.addSuggestedPattern(content, itemId, lang)}
                >
                  <PlusIcon />
                  {t("compare.add")}
                </Button>
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function ComparePage({ id }: { id: string }) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const content = useContent()
  const lang = useLang()
  const titleOf = useCompareTitle()
  const compare = content.compares.get(id)
  if (!compare) {
    return (
      <PageHeader title={t("notFound.title")}>
        <p className="mt-2 text-14">
          <a href={href.today}>{t("notFound.back")}</a>
        </p>
      </PageHeader>
    )
  }
  const topic = getLive(nb.topics, compare.module.topicId)
  const { body } = splitTitle(localize(compare.text, lang) ?? "")

  return (
    <>
      <PageHeader
        crumbs={[
          ...(topic ? [{ label: topic.name, href: href.topic(topic.id) }] : []),
          { label: t("compare.crumb") },
        ]}
        title={titleOf(compare)}
      >
        <PatternChips items={compare.items} />
      </PageHeader>
      <Markdown text={body} />
    </>
  )
}
