import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import {
  HomeIcon,
  InboxIcon,
  NetworkIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  SettingsIcon,
  XIcon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { TopicDot } from "@/components/common/badges"
import { InlineAdd } from "@/components/common/editing"
import { paletteActions } from "@/components/shell/command-palette"
import { MOD_KEY } from "@/components/shell/shortcuts-dialog"
import { SyncBadge } from "@/components/shell/sync-status"
import { enterTopic, topicHref } from "@/components/shell/topic-links"
import { TopicMenu } from "@/components/shell/topic-menu"
import { Button } from "@/components/ui/button"
import { useNow } from "@/lib/clock"
import { cn } from "@/lib/utils"
import { useCardSchedule, useNotebook } from "@/notebook/hooks"
import { dueCards, dueProblems, getLive, inboxOf, topicsOf } from "@/notebook/logic"
import { notebookActions } from "@/notebook/store"
import { href, navigate, type Route } from "@/state/router"
import { useUiStore } from "@/state/ui"

// The top bar on wide screens: the shared screens on the left, one tab per topic in the
// middle (each topic is its own workspace), search and the app's own places on the right.

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"

function HeaderLink({
  to,
  active,
  icon,
  label,
  count,
  countClass,
}: {
  to: string
  active: boolean
  icon: ReactNode
  label: string
  count?: number
  countClass?: string
}) {
  return (
    <a
      href={to}
      title={label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-8 items-center gap-1.5 rounded-sm px-2 text-13 text-muted-foreground no-underline hover:bg-muted hover:text-foreground hover:no-underline",
        FOCUS,
        active && "bg-info-bg font-semibold text-link hover:bg-info-bg hover:text-link"
      )}
    >
      <span aria-hidden className="[&_svg]:size-4">
        {icon}
      </span>
      {/* Labels from 2xl up, so the topic tabs keep their room on a laptop; narrower, the
          icon and the title say it */}
      <span className="max-2xl:sr-only">{label}</span>
      {count !== undefined && count > 0 && (
        <span className={cn("font-mono text-12", countClass)}>{count}</span>
      )}
    </a>
  )
}

/**
 * One tab per topic while they all fit; otherwise one button that opens the list. The tab
 * row is always laid out (hidden while folded) so its width can be compared with the room.
 */
function TopicTabs({ activeId, onAddTopic }: { activeId: string | null; onAddTopic: () => void }) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const routes = useUiStore((s) => s.lastTopicRoutes)
  const lastPatternId = useUiStore((s) => s.lastPatternId)
  const lastTopicId = useUiStore((s) => s.lastTopicId)
  const boxRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [folded, setFolded] = useState(false)

  useLayoutEffect(() => {
    const box = boxRef.current
    const list = listRef.current
    if (!box || !list) return
    // Called once on observe, then on every resize of the room or of the tab row
    const observer = new ResizeObserver(() => setFolded(list.scrollWidth > box.clientWidth))
    observer.observe(box)
    observer.observe(list)
    return () => observer.disconnect()
  }, [])

  const topics = topicsOf(nb)
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <div ref={boxRef} className="relative flex h-11 min-w-0 flex-1 items-center overflow-hidden">
        <nav
          ref={listRef}
          aria-label={t("nav.topics")}
          aria-hidden={folded || undefined}
          inert={folded}
          className={cn("flex h-11 w-max", folded && "invisible absolute top-0 left-0")}
        >
          {topics.map((topic) => {
            const to = topicHref(nb, topic.id, routes)
            const active = topic.id === activeId
            return (
              <a
                key={topic.id}
                href={to}
                aria-current={active ? "true" : undefined}
                onClick={() => enterTopic(nb, topic.id, to, lastPatternId)}
                className={cn(
                  "flex h-11 shrink-0 items-center gap-1.5 border-b-2 border-transparent px-2.5 text-13 whitespace-nowrap text-muted-foreground no-underline hover:bg-muted hover:text-foreground hover:no-underline",
                  FOCUS,
                  active && "border-link font-semibold text-foreground"
                )}
              >
                <TopicDot color={topic.color} />
                {topic.name}
              </a>
            )
          })}
        </nav>
        {folded && (
          <TopicMenu
            shownId={activeId ?? getLive(nb.topics, lastTopicId)?.id ?? null}
            onAddTopic={onAddTopic}
            className="max-w-full"
          />
        )}
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("topic.new")}
        title={t("topic.new")}
        onClick={onAddTopic}
      >
        <PlusIcon />
      </Button>
    </div>
  )
}

/** "+" in the header: a name field in place of the tabs until the topic is added */
function AddTopicForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // After a menu that opened the form has handed focus back
    const id = window.setTimeout(() => ref.current?.querySelector("input")?.focus(), 0)
    return () => window.clearTimeout(id)
  }, [])
  return (
    <div
      ref={ref}
      className="flex min-w-0 flex-1 items-center gap-1"
      onKeyDown={(e) => e.key === "Escape" && onDone()}
    >
      <InlineAdd
        className="w-88 max-w-full min-w-0"
        label={t("topic.add")}
        placeholder={t("topic.namePlaceholder")}
        onAdd={(name) => {
          onDone()
          navigate(href.topic(notebookActions.addTopic(name, "concept", "gray")))
        }}
      />
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("edit.cancel")}
        title={t("edit.cancel")}
        onClick={onDone}
      >
        <XIcon />
      </Button>
    </div>
  )
}

export function Header({
  route,
  topicId,
  className,
}: {
  route: Route
  /** The topic the screen belongs to; null on the shared screens */
  topicId: string | null
  className?: string
}) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const now = useNow()
  const schedule = useCardSchedule()
  const due = dueProblems(nb, now).length + dueCards(nb, now, schedule).length
  const inbox = inboxOf(nb).length
  const [adding, setAdding] = useState(false)

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-11 items-center gap-2 border-b bg-background px-3",
        className
      )}
    >
      <a
        href={href.today}
        className={cn(
          "shrink-0 rounded-sm px-1 font-mono text-13 text-muted-foreground no-underline hover:no-underline",
          FOCUS
        )}
      >
        <span className="text-ok-fill">❯</span> ~/
        <span className="text-foreground">interview-prep</span>
      </a>
      <nav aria-label={t("nav.main")} className="flex shrink-0 items-center gap-0.5">
        <HeaderLink
          to={href.today}
          active={route.name === "today"}
          icon={<HomeIcon />}
          label={t("nav.today")}
        />
        <HeaderLink
          to={href.review}
          active={route.name === "review"}
          icon={<RotateCcwIcon />}
          label={t("nav.review")}
          count={due}
          countClass="text-warn"
        />
        <HeaderLink
          to={href.inbox}
          active={route.name === "inbox"}
          icon={<InboxIcon />}
          label={t("nav.inbox")}
          count={inbox}
          countClass="text-link"
        />
      </nav>
      <span aria-hidden className="h-5 w-px shrink-0 bg-border" />

      {adding ? (
        <AddTopicForm onDone={() => setAdding(false)} />
      ) : (
        <TopicTabs activeId={topicId} onAddTopic={() => setAdding(true)} />
      )}

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => paletteActions.setOpen(true)}
          title={t("palette.open")}
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+K Meta+K"
          className={cn(
            "flex h-8 cursor-pointer items-center gap-2 rounded-sm px-2 text-13 text-muted-foreground hover:bg-muted hover:text-foreground lg:border lg:border-border-strong lg:bg-code",
            FOCUS
          )}
        >
          <SearchIcon aria-hidden className="size-4 lg:size-3.5" />
          <span className="max-2xl:sr-only">{t("nav.search")}</span>
          <kbd className="font-mono text-11 max-lg:hidden">{MOD_KEY} K</kbd>
        </button>
        <a
          href={href.graph}
          aria-label={t("nav.graph")}
          title={t("nav.graph")}
          aria-current={route.name === "graph" ? "page" : undefined}
          className={cn(
            "grid size-8 place-items-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground",
            FOCUS,
            route.name === "graph" && "bg-info-bg text-link"
          )}
        >
          <NetworkIcon aria-hidden className="size-4" />
        </a>
        {/* Below 2xl only the status dot shows; its words stay for screen readers */}
        <a
          href={href.settings}
          className={cn(
            "flex h-8 max-w-40 min-w-0 items-center rounded-sm px-2 text-muted-foreground no-underline hover:bg-muted hover:no-underline max-2xl:[&_span.truncate]:sr-only",
            FOCUS
          )}
        >
          <SyncBadge />
        </a>
        <a
          href={href.settings}
          aria-label={t("nav.settings")}
          title={t("nav.settings")}
          aria-current={route.name === "settings" ? "page" : undefined}
          className={cn(
            "grid size-8 place-items-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground",
            FOCUS,
            route.name === "settings" && "bg-info-bg text-link"
          )}
        >
          <SettingsIcon aria-hidden className="size-4" />
        </a>
      </div>
    </header>
  )
}
