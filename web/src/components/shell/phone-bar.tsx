import { useState } from "react"
import { ListTreeIcon, SearchIcon, SettingsIcon } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { useTranslation } from "react-i18next"
import { TopicMenu } from "@/components/shell/topic-menu"
import { TopicSidebar } from "@/components/shell/topic-sidebar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { useNotebook } from "@/notebook/hooks"
import { getLive } from "@/notebook/logic"
import { href, type Route } from "@/state/router"
import { useUiStore } from "@/state/ui"

// The phone's top bar: which topic you are in (and a switch to the others), its roadmap in
// a drawer from the left, and search. The bottom bar holds the rest.

const ICON_LINK =
  "grid size-11 shrink-0 place-items-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"

export function PhoneBar({
  route,
  topicId,
  className,
}: {
  route: Route
  topicId: string | null
  className?: string
}) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const lastTopicId = useUiStore((s) => s.lastTopicId)
  // The drawer is open for the screen it was opened on: any navigation closes it
  const routeKey = JSON.stringify(route)
  const [drawerFor, setDrawerFor] = useState<string | null>(null)
  const topic = getLive(nb.topics, topicId)

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center gap-1 border-b bg-background px-2",
        className
      )}
    >
      {topic && (
        <Dialog
          open={drawerFor === routeKey}
          onOpenChange={(open) => setDrawerFor(open ? routeKey : null)}
        >
          <DialogTrigger asChild>
            <Button variant="ghost" className="h-11 shrink-0 px-2.5">
              <ListTreeIcon />
              {t("topic.roadmap")}
            </Button>
          </DialogTrigger>
          <DialogPortal>
            <DialogOverlay />
            <DialogPrimitive.Content
              aria-describedby={undefined}
              className="fixed inset-y-0 left-0 z-50 flex w-[min(20rem,85vw)] flex-col border-r bg-background outline-none data-open:animate-in data-open:slide-in-from-left data-closed:animate-out data-closed:slide-out-to-left"
            >
              <DialogTitle className="sr-only">
                {t("shell.roadmapOf", { name: topic.name })}
              </DialogTitle>
              <TopicSidebar
                topicId={topic.id}
                className="min-h-0 flex-1"
                onNavigate={() => setDrawerFor(null)}
              />
            </DialogPrimitive.Content>
          </DialogPortal>
        </Dialog>
      )}
      <TopicMenu
        shownId={topic?.id ?? getLive(nb.topics, lastTopicId)?.id ?? null}
        className="min-w-0 flex-1"
      />
      <a
        href={href.search}
        aria-label={t("nav.search")}
        title={t("nav.search")}
        className={ICON_LINK}
      >
        <SearchIcon aria-hidden className="size-5" />
      </a>
      <a
        href={href.settings}
        aria-label={t("nav.settings")}
        title={t("nav.settings")}
        aria-current={route.name === "settings" ? "page" : undefined}
        className={ICON_LINK}
      >
        <SettingsIcon aria-hidden className="size-5" />
      </a>
    </header>
  )
}
