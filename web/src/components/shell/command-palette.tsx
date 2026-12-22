import { useEffect, useId, useMemo, useState, type KeyboardEvent, type ReactNode } from "react"
import {
  BookOpenIcon,
  CrosshairIcon,
  HashIcon,
  HomeIcon,
  InboxIcon,
  KeyboardIcon,
  MessagesSquareIcon,
  NotebookPenIcon,
  PanelLeftIcon,
  PlayIcon,
  RotateCcwIcon,
  ScrollTextIcon,
  SearchIcon,
  SettingsIcon,
  SunMoonIcon,
  WaypointsIcon,
} from "lucide-react"
import type { TFunction } from "i18next"
import { useTranslation } from "react-i18next"
import { create } from "zustand"
import { TopicDot } from "@/components/common/badges"
import { INPUT } from "@/components/common/editing"
import {
  hitHref,
  lessonEntries,
  rankPalette,
  type LessonTarget,
  type PaletteEntry,
  type PaletteGroup,
} from "@/components/shell/palette"
import { Keys, MOD_KEY, shortcutsActions } from "@/components/shell/shortcuts-dialog"
import { enterTopic, learnTopicId, topicHref } from "@/components/shell/topic-links"
import { Tag, type Tone } from "@/components/tag"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useContent } from "@/content/context"
import { LANG_CODES } from "@/i18n/languages"
import { setTheme, useThemeStore } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { useLang, useNotebook } from "@/notebook/hooks"
import { getLive, search, topicsOf, type SearchHit } from "@/notebook/logic"
import { patternIdFor } from "@/notebook/suggestions"
import { href, navigate } from "@/state/router"
import { uiActions, useUiStore } from "@/state/ui"

// Ctrl K (or "/", or the header's search button): one box to find a note, a lesson or a
// command, over any screen. The #/search page shows the same results full page, for phones.
// What matches and in which order is decided in palette.ts.

interface OpenState {
  open: boolean
}

export const usePaletteStore = create<OpenState>()(() => ({ open: false }))

export const paletteActions = {
  setOpen: (open: boolean) => usePaletteStore.setState({ open }),
  toggle: () => usePaletteStore.setState((s) => ({ open: !s.open })),
}

type PaletteValue =
  | { kind: "action"; icon: ReactNode; run: () => void; keys?: string[] }
  | { kind: "hit"; hit: SearchHit }
  | { kind: "lesson"; target: LessonTarget }

type Entry = PaletteEntry<PaletteValue>

const KIND_TONE: Record<SearchHit["kind"], Tone> = {
  topic: "purple",
  pattern: "link",
  problem: "ok",
  resource: "neutral",
}

/** Rows per group once something is typed; an empty box lists every action */
const LIMITS: Record<"dialog" | "page", Partial<Record<PaletteGroup, number>>> = {
  dialog: { actions: 6, notes: 6, lessons: 8 },
  page: { actions: 6, notes: 30, lessons: 20 },
}

/** The ranked results for `query`, and how to run one */
function usePalette(query: string, topicId: string | null, variant: "dialog" | "page") {
  const { t, i18n } = useTranslation()
  const nb = useNotebook()
  const content = useContent()
  const lang = useLang()
  const theme = useThemeStore((s) => s.resolved)
  const sidebarOpen = useUiStore((s) => s.sidebarOpen)
  const lastTopicId = useUiStore((s) => s.lastTopicId)
  const routes = useUiStore((s) => s.lastTopicRoutes)
  const lastPatternId = useUiStore((s) => s.lastPatternId)

  const lessons = useMemo(
    () =>
      lessonEntries(content, lang).map((e): Entry => ({
        ...e,
        value: { kind: "lesson", target: e.value },
      })),
    [content, lang]
  )

  // An action is found by its title in any language: "theme" finds "giao diện tối"
  const others = LANG_CODES.filter((code) => code !== lang)
  const action = (
    id: string,
    title: (tt: TFunction) => string,
    icon: ReactNode,
    run: () => void,
    keys?: string[]
  ): Entry => ({
    key: `action:${id}`,
    group: "actions",
    title: title(t),
    keywords: others.map((code) => title(i18n.getFixedT(code))).join(" "),
    value: { kind: "action", icon, run, keys },
  })
  const go = (to: string) => () => navigate(to)
  // The cheat sheet of the topic on screen, else of the topic opened last
  const current = getLive(nb.topics, topicId ?? learnTopicId(nb, lastTopicId))

  const actions: Entry[] = [
    action("session", (tt) => tt("palette.action.session"), <PlayIcon />, go(href.session)),
    action("drill", (tt) => tt("palette.action.drill"), <CrosshairIcon />, go(href.drill)),
    action("mock", (tt) => tt("palette.action.mock"), <MessagesSquareIcon />, go(href.mock)),
    action(
      "mistakes",
      (tt) => tt("palette.action.mistakes"),
      <NotebookPenIcon />,
      go(href.mistakes)
    ),
    ...(current
      ? [
          action(
            "cheatsheet",
            (tt) => tt("palette.action.cheatsheet", { name: current.name }),
            <ScrollTextIcon />,
            go(href.cheatsheet(current.id))
          ),
        ]
      : []),
    ...topicsOf(nb)
      .filter((topic) => topic.id !== topicId)
      .map((topic) =>
        action(
          `topic:${topic.id}`,
          (tt) => tt("palette.action.switchTopic", { name: topic.name }),
          <TopicDot color={topic.color} />,
          () => {
            // Like the topic's tab in the header: back to the screen opened last in it
            const to = topicHref(nb, topic.id, routes)
            enterTopic(nb, topic.id, to, lastPatternId)
            navigate(to)
          }
        )
      ),
    action(
      "sidebar",
      (tt) => tt(sidebarOpen ? "palette.action.hideSidebar" : "palette.action.showSidebar"),
      <PanelLeftIcon />,
      () => uiActions.setSidebarOpen(!sidebarOpen),
      [MOD_KEY, "B"]
    ),
    action("settings", (tt) => tt("palette.action.settings"), <SettingsIcon />, go(href.settings)),
    action(
      "theme",
      (tt) => tt(theme === "dark" ? "palette.action.themeLight" : "palette.action.themeDark"),
      <SunMoonIcon />,
      () => setTheme(theme === "dark" ? "light" : "dark")
    ),
    action("today", (tt) => tt("palette.action.today"), <HomeIcon />, go(href.today)),
    action("review", (tt) => tt("palette.action.review"), <RotateCcwIcon />, go(href.review)),
    action("inbox", (tt) => tt("palette.action.inbox"), <InboxIcon />, go(href.inbox)),
    action("map", (tt) => tt("palette.action.map"), <WaypointsIcon />, go(href.graph)),
    action(
      "shortcuts",
      (tt) => tt("palette.action.shortcuts"),
      <KeyboardIcon />,
      () => shortcutsActions.setOpen(true),
      ["?"]
    ),
  ]

  // Names and notes of the notebook: `search` matches inside the notes too
  const notes: Entry[] = (query.trim() ? search(nb, query, 30) : []).map((hit) => ({
    key: `hit:${hit.kind}:${hit.id}`,
    group: "notes",
    title: hit.title,
    detail: hit.kind === "pattern" ? getLive(nb.topics, hit.topicId)?.name : undefined,
    matched: true,
    value: { kind: "hit", hit },
  }))

  const groups = rankPalette([...actions, ...notes, ...lessons], query, {
    ...(query.trim() ? LIMITS[variant] : {}),
  })

  function run(value: PaletteValue) {
    switch (value.kind) {
      case "action":
        value.run()
        return
      case "hit": {
        const to = hitHref(value.hit)
        if (to.startsWith("#")) navigate(to)
        else window.open(to, "_blank", "noopener,noreferrer")
        return
      }
      case "lesson": {
        // The pattern's Learn tab; not added yet, the topic page that offers it
        const { itemId, topicId: lessonTopic } = value.target
        const pattern = getLive(nb.patterns, patternIdFor(itemId))
        if (pattern) navigate(href.pattern(pattern.id, "learn"))
        else navigate(getLive(nb.topics, lessonTopic) ? href.topic(lessonTopic) : href.topics)
      }
    }
  }

  const added = (target: LessonTarget) => Boolean(getLive(nb.patterns, patternIdFor(target.itemId)))

  return { groups, run, added }
}

function OptionRow({ entry, added }: { entry: Entry; added: (target: LessonTarget) => boolean }) {
  const { t } = useTranslation()
  const { value } = entry
  const icon =
    value.kind === "action" ? (
      value.icon
    ) : value.kind === "lesson" ? (
      value.target.heading ? (
        <HashIcon />
      ) : (
        <BookOpenIcon />
      )
    ) : null
  return (
    <>
      {icon && (
        <span
          aria-hidden
          className="grid size-5 shrink-0 place-items-center text-muted-foreground [&_svg]:size-4"
        >
          {icon}
        </span>
      )}
      {value.kind === "hit" && (
        <Tag tone={KIND_TONE[value.hit.kind]} className="shrink-0">
          {t(`search.kind.${value.hit.kind}`)}
        </Tag>
      )}
      <span className="min-w-0 flex-1 truncate">{entry.title}</span>
      {entry.detail && (
        <span className="max-w-[45%] shrink-0 truncate text-12 text-muted-foreground">
          {entry.detail}
        </span>
      )}
      {value.kind === "lesson" && !added(value.target) && (
        <span title={t("palette.notAddedHint")} className="shrink-0">
          <Tag tone="neutral">{t("palette.notAdded")}</Tag>
          <span className="sr-only">{t("palette.notAddedHint")}</span>
        </span>
      )}
      {value.kind === "lesson" && !value.target.heading && (
        <Tag tone="link" className="shrink-0">
          {t("palette.kind.lesson")}
        </Tag>
      )}
      {value.kind === "action" && value.keys && (
        <span aria-hidden className="shrink-0 max-md:hidden">
          <Keys keys={[value.keys]} />
        </span>
      )}
    </>
  )
}

/**
 * The search box and its results: inside the palette dialog, or as the #/search page. ↑ ↓
 * move through every row (focus stays in the box), Enter or a click runs it.
 */
export function PaletteSearch({
  topicId,
  variant,
  onDone,
}: {
  /** The topic of the screen behind; null on the shared screens */
  topicId: string | null
  variant: "dialog" | "page"
  /** Called before a row runs: the dialog closes */
  onDone?: () => void
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const { groups, run, added } = usePalette(query, topicId, variant)
  const flat = groups.flatMap((g) => g.entries)
  const index = flat.length ? Math.min(active, flat.length - 1) : -1
  const baseId = useId()
  const listId = `${baseId}-list`
  const optionId = (i: number) => `${baseId}-option-${i}`
  // Where each group's rows start in the flat list
  const starts = groups.map((_, g) => groups.slice(0, g).reduce((n, x) => n + x.entries.length, 0))

  // Keep the selected row in sight while ↑ ↓ move past the edge of the list
  useEffect(() => {
    if (index >= 0)
      document.getElementById(`${baseId}-option-${index}`)?.scrollIntoView({ block: "nearest" })
  }, [baseId, index])

  function choose(entry: Entry) {
    onDone?.()
    run(entry.value)
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing || !flat.length) return
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      const by = e.key === "ArrowDown" ? 1 : -1
      setActive((index + by + flat.length) % flat.length)
    } else if (e.key === "Enter") {
      const entry = flat[index]
      if (!entry) return
      e.preventDefault()
      choose(entry)
    }
  }

  const dialog = variant === "dialog"
  const input = (
    <input
      autoFocus
      type="text"
      role="combobox"
      aria-label={t("palette.label")}
      aria-expanded={flat.length > 0}
      aria-controls={listId}
      aria-autocomplete="list"
      aria-activedescendant={index >= 0 ? optionId(index) : undefined}
      autoComplete="off"
      spellCheck={false}
      value={query}
      placeholder={t("palette.placeholder")}
      onChange={(e) => {
        setQuery(e.target.value)
        setActive(0)
      }}
      onKeyDown={onKeyDown}
      className={
        dialog
          ? "h-12 min-w-0 flex-1 bg-transparent text-15 outline-none placeholder:text-faint"
          : cn(INPUT, "h-10 text-15")
      }
    />
  )

  return (
    <>
      {dialog ? (
        <div className="flex shrink-0 items-center gap-2 border-b px-3">
          <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          {input}
        </div>
      ) : (
        <div className="mb-3 max-w-160">{input}</div>
      )}
      {!dialog && !query.trim() && (
        <p className="mb-3 max-w-160 text-13 text-faint">{t("search.hint")}</p>
      )}
      <div
        role="listbox"
        id={listId}
        aria-label={t("palette.results")}
        className={
          dialog
            ? "min-h-0 flex-1 overflow-y-auto py-1"
            : cn("max-w-160 rounded-md py-1", flat.length > 0 && "border bg-card")
        }
      >
        {groups.map(({ group, entries }, g) => {
          const headingId = `${baseId}-${group}`
          return (
            <div key={group} role="group" aria-labelledby={headingId} className="py-1">
              <div
                aria-hidden
                id={headingId}
                className="px-3 pt-1 pb-1 text-11 font-semibold text-faint"
              >
                {t(`palette.group.${group}`)}
              </div>
              {entries.map((entry, e) => {
                const i = (starts[g] ?? 0) + e
                const selected = i === index
                return (
                  <div
                    key={entry.key}
                    id={optionId(i)}
                    role="option"
                    aria-selected={selected}
                    // Moving the pointer selects; scrolling under a still pointer does not
                    onMouseMove={() => !selected && setActive(i)}
                    // Keep the focus in the box
                    onMouseDown={(ev) => ev.preventDefault()}
                    onClick={() => choose(entry)}
                    className={cn(
                      "mx-1 flex min-h-9 cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1 text-14 max-md:min-h-11",
                      selected ? "bg-info-bg text-link" : "text-foreground"
                    )}
                  >
                    <OptionRow entry={entry} added={added} />
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
      {query.trim() && !flat.length && (
        <p className={cn("text-14 text-faint", dialog && "px-3 pb-6 text-center")}>
          {t("search.none")}
        </p>
      )}
      {dialog && (
        <p className="shrink-0 border-t px-3 py-1.5 text-11 text-faint max-md:hidden">
          {t("palette.keysHint")}
        </p>
      )}
    </>
  )
}

/** The palette over the screen; open it with paletteActions */
export function CommandPalette({ topicId }: { topicId: string | null }) {
  const { t } = useTranslation()
  const open = usePaletteStore((s) => s.open)
  return (
    <Dialog open={open} onOpenChange={paletteActions.setOpen}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-[12dvh] flex max-h-[min(36rem,80dvh)] translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <DialogTitle className="sr-only">{t("palette.title")}</DialogTitle>
        <PaletteSearch
          variant="dialog"
          topicId={topicId}
          onDone={() => paletteActions.setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
