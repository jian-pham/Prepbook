import { CheckIcon, ChevronDownIcon, LayersIcon, PlusIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { TopicDot } from "@/components/common/badges"
import { enterTopic, topicHref } from "@/components/shell/topic-links"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useNotebook } from "@/notebook/hooks"
import { getLive, topicsOf } from "@/notebook/logic"
import { href, navigate } from "@/state/router"
import { useUiStore } from "@/state/ui"

/**
 * The topic tabs folded into one button ("● DSA ▾"): in the header when the tabs do not fit,
 * and in the phone's top bar. Each topic opens the screen last opened inside it.
 */
export function TopicMenu({
  shownId,
  onAddTopic,
  className,
}: {
  /** The topic on the button: the active one, else the one opened last */
  shownId: string | null
  /** Offer "New topic" (the header's inline form) */
  onAddTopic?: () => void
  className?: string
}) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const routes = useUiStore((s) => s.lastTopicRoutes)
  const lastPatternId = useUiStore((s) => s.lastPatternId)
  const shown = getLive(nb.topics, shownId)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          aria-label={shown ? t("shell.switchTopic", { name: shown.name }) : t("shell.pickTopic")}
          className={cn(
            "min-w-0 justify-start gap-2 px-2.5 text-13 text-foreground max-md:h-11",
            className
          )}
        >
          {shown && <TopicDot color={shown.color} className="size-2.5" />}
          <span className="min-w-0 truncate font-sans font-semibold">
            {shown ? shown.name : t("nav.topics")}
          </span>
          <ChevronDownIcon aria-hidden className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto min-w-56">
        {topicsOf(nb).map((topic) => {
          const to = topicHref(nb, topic.id, routes)
          return (
            <DropdownMenuItem
              key={topic.id}
              className="max-md:min-h-11"
              onSelect={() => {
                enterTopic(nb, topic.id, to, lastPatternId)
                navigate(to)
              }}
            >
              <TopicDot color={topic.color} className="size-2.5" />
              <span className="min-w-0 flex-1 truncate">{topic.name}</span>
              {topic.id === shown?.id && <CheckIcon aria-hidden className="text-link" />}
            </DropdownMenuItem>
          )
        })}
        <DropdownMenuSeparator />
        {onAddTopic && (
          <DropdownMenuItem className="max-md:min-h-11" onSelect={onAddTopic}>
            <PlusIcon aria-hidden />
            {t("topic.new")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className="max-md:min-h-11" onSelect={() => navigate(href.topics)}>
          <LayersIcon aria-hidden />
          {t("shell.allTopics")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
