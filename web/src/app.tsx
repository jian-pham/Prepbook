import { Suspense, lazy, useEffect } from "react"
import { useTranslation } from "react-i18next"
import { BottomBar } from "@/components/shell/bottom-bar"
import { CommandPalette, paletteActions } from "@/components/shell/command-palette"
import { Header } from "@/components/shell/header"
import { PhoneBar } from "@/components/shell/phone-bar"
import { ReminderSync } from "@/components/shell/reminder-sync"
import { ShortcutsDialog, shortcutsActions } from "@/components/shell/shortcuts-dialog"
import { SidebarRail, TopicSidebar } from "@/components/shell/topic-sidebar"
import { Toaster } from "@/components/ui/sonner"
import { useNotebook } from "@/notebook/hooks"
import { CheatsheetPage } from "@/pages/cheatsheet-page"
import { ComparePage } from "@/pages/compare-page"
import { InboxPage } from "@/pages/inbox-page"
import { MistakesPage } from "@/pages/mistakes-page"
import { PatternPage } from "@/pages/pattern-page"
import { DrillPage } from "@/pages/drill-page"
import { MockPage } from "@/pages/mock-page"
import { ProblemPage } from "@/pages/problem-page"
import { ReviewPage } from "@/pages/review-page"
import { SearchPage } from "@/pages/search-page"
import { SessionPage } from "@/pages/session-page"
import { SettingsPage } from "@/pages/settings-page"
import { TodayPage } from "@/pages/today-page"
import { TopicPage } from "@/pages/topic-page"
import { TopicsPage } from "@/pages/topics-page"
import { useRoute, type Route } from "@/state/router"
import { uiActions, useUiStore } from "@/state/ui"
import { activeTopicId, isFocusRoute } from "@/state/workspace"
import { isTyping } from "@/lib/keyboard"

// The graph pulls in a canvas force-layout library: loaded only when opened
const GraphPage = lazy(() => import("@/pages/graph-page"))

function RoutePage({ route }: { route: Route }) {
  switch (route.name) {
    case "today":
      return <TodayPage />
    case "inbox":
      return <InboxPage />
    case "review":
      return <ReviewPage />
    case "topics":
      return <TopicsPage />
    case "topic":
      return <TopicPage key={route.id} id={route.id} />
    case "pattern":
      return <PatternPage key={route.id} id={route.id} />
    case "problem":
      return <ProblemPage key={route.id} id={route.id} />
    case "graph":
      return <GraphPage />
    case "search":
      return <SearchPage />
    case "settings":
      return <SettingsPage />
    case "drill":
      return <DrillPage />
    case "mistakes":
      return <MistakesPage />
    case "mock":
      return <MockPage />
    case "session":
      return <SessionPage />
    case "cheatsheet":
      return <CheatsheetPage key={route.id} id={route.id} />
    case "compare":
      return <ComparePage key={route.id} id={route.id} />
  }
}

/** A dialog or menu is open around the focus: single keys belong to it */
const inOverlay = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]') !== null

/** Below the 44px header: the sidebar stays put while the page scrolls */
const BESIDE_HEADER = "sticky top-11 h-[calc(100dvh-2.75rem)] max-md:hidden"

export function App() {
  const route = useRoute()
  const { t } = useTranslation()
  const nb = useNotebook()
  const lastPatternId = useUiStore((s) => s.lastPatternId)
  const sidebarOpen = useUiStore((s) => s.sidebarOpen)
  // Each topic is its own workspace: the screens inside one get its sidebar and its tab
  const topicId = activeTopicId(route, nb, lastPatternId)
  const showSidebar = topicId !== null && !isFocusRoute(route)

  // Ctrl+K anywhere, or "/" outside a text field: the command palette. "?" outside a text
  // field: the keyboard shortcuts (keep shortcuts-dialog.tsx in step with this block). Ctrl+B
  // outside a text field: show or hide the topic sidebar.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey
      if (ctrl && e.key.toLowerCase() === "k") {
        e.preventDefault()
        shortcutsActions.setOpen(false)
        paletteActions.toggle()
      } else if (ctrl && e.key.toLowerCase() === "b" && !isTyping(e.target)) {
        e.preventDefault()
        uiActions.setSidebarOpen(!useUiStore.getState().sidebarOpen)
      } else if (
        (e.key === "/" || e.key === "?") &&
        !ctrl &&
        !e.altKey &&
        !e.defaultPrevented &&
        !isTyping(e.target) &&
        !inOverlay(e.target)
      ) {
        e.preventDefault()
        if (e.key === "/") paletteActions.setOpen(true)
        else shortcutsActions.setOpen(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  // A new screen starts at the top
  const routeKey = JSON.stringify(route)
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [routeKey])

  // Remember the screen per topic: its tab (and the phone's "Learn") come back to it
  useEffect(() => {
    if (topicId) uiActions.visitTopic(topicId, window.location.hash)
  }, [topicId, routeKey])

  return (
    <div className="flex min-h-dvh flex-col">
      <Header route={route} topicId={topicId} className="max-md:hidden" />
      <PhoneBar route={route} topicId={topicId} className="md:hidden" />
      <div className="flex flex-1">
        {showSidebar &&
          (sidebarOpen ? (
            <TopicSidebar
              key={topicId}
              topicId={topicId}
              onCollapse={() => uiActions.setSidebarOpen(false)}
              className={`${BESIDE_HEADER} w-64 shrink-0 border-r`}
            />
          ) : (
            <SidebarRail className={BESIDE_HEADER} />
          ))}
        <main className="min-w-0 flex-1 bg-card pb-24 md:pb-0">
          <div className="mx-auto max-w-270 px-4 pt-5 pb-12 md:px-8 md:pt-7">
            <Suspense fallback={<p className="text-14 text-faint">{t("app.loading")}</p>}>
              <RoutePage route={route} />
            </Suspense>
          </div>
        </main>
      </div>
      <BottomBar route={route} topicId={topicId} className="md:hidden" />
      <Toaster position="bottom-center" offset={{ bottom: 72 }} mobileOffset={{ bottom: 72 }} />
      <ReminderSync />
      <CommandPalette topicId={topicId} />
      <ShortcutsDialog />
    </div>
  )
}
