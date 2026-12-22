import { useEffect, useId, useState, type ReactNode } from "react"
import { useNow } from "@/lib/clock"
import {
  ArrowUpDownIcon,
  BookOpenIcon,
  ClipboardPasteIcon,
  FunnelIcon,
  ListPlusIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import type { TFunction } from "i18next"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { AskAiButtons } from "@/components/common/ask-ai"
import { LevelTag, OutcomeBar } from "@/components/common/badges"
import { ConflictList } from "@/components/common/conflicts"
import { EditableText, NoteEditor } from "@/components/common/editing"
import { FilterMenu, levelLabel, platformLabel } from "@/components/common/filter-menu"
import { DocSection, PageHeader } from "@/components/common/page"
import { CardList } from "@/components/pattern/card-list"
import { SessionBar } from "@/components/session/session-bar"
import { CompareLinks } from "@/components/pattern/compare-links"
import { LessonReader } from "@/components/pattern/lesson-reader"
import { NoteDialog, useCopyNote, useNoteLabels } from "@/components/pattern/note-dialog"
import {
  LessonPartTabs,
  PatternLesson,
  lessonSplit,
  type LessonPartId,
  type SectionTarget,
} from "@/components/pattern/pattern-lesson"
import { PatternLinks } from "@/components/pattern/pattern-links"
import { ProblemList, ProblemTableActions } from "@/components/pattern/problem-list"
import { orderLevelKeys, orderPlatformKeys } from "@/components/pattern/problem-table"
import { ResourceList } from "@/components/pattern/resource-list"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { codeLangLabel } from "@/content/code-langs"
import { useContent } from "@/content/context"
import { localize } from "@/content/localize"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import { explainText } from "@/notebook/lesson"
import {
  DROP_AFTER_DAYS,
  GOT_IT_PROBLEMS,
  REVIEW_GAP_DAYS,
  getLive,
  patternStatus,
  phaseOfPattern,
  type PatternStatus,
} from "@/notebook/logic"
import type { Conflict, Pattern } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import {
  patternSuggestions,
  pickSuggestedProblems,
  type SuggestedNote,
  type SuggestedProblem,
  type SuggestedResource,
  type SuggestionInput,
} from "@/notebook/suggestions"
import { CODE_SECTIONS, SECTION_TEMPLATES } from "@/notebook/templates"
import { RecognitionLine } from "@/pages/drill-page"
import { PATTERN_TABS, href, navigate, useRoute, type PatternTab } from "@/state/router"
import { SUGGEST_SORTS, uiActions, useUiStore, type SuggestSort } from "@/state/ui"
import { cn } from "@/lib/utils"

// The pattern page is split into tabs, each doing one job, addressed by the URL
// (#/pattern/pt_x/notes): Learn, the problems done, the notes, then cards and material.

function MasteryStrip({ pattern, status }: { pattern: Pattern; status: PatternStatus }) {
  const { t } = useTranslation()
  const sentence = pattern.theory
    ? t(`mastery.theory.${status.level}`)
    : t(`mastery.practice.${status.level}`, {
        alone: status.aloneSolved,
        reviewed: status.reviewedAlone,
        need: GOT_IT_PROBLEMS,
        gap: REVIEW_GAP_DAYS,
      })
  return (
    <div className="mt-4 rounded-md border bg-background px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <LevelTag level={status.level} />
        <p className="min-w-0 flex-1 text-14">{sentence}</p>
        {!pattern.theory && (
          <span className="font-mono text-12 text-muted-foreground">
            {t("pattern.problemCount", { count: status.problems })}
          </span>
        )}
      </div>
      {!pattern.theory && status.problems > 0 && (
        <div className="mt-2.5">
          <OutcomeBar counts={status.outcomes} />
        </div>
      )}
      {status.overdue > DROP_AFTER_DAYS ? (
        <p className="mt-2 text-13 text-warn">{t("mastery.dropped", { days: status.overdue })}</p>
      ) : status.due > 0 ? (
        <p className="mt-2 text-13 text-warn">{t("mastery.due", { count: status.due })}</p>
      ) : null}
      <RecognitionLine pattern={pattern} />
      {pattern.theory && (
        <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-14">
          <Checkbox
            checked={Boolean(pattern.done)}
            onCheckedChange={(checked) =>
              notebookActions.updatePattern(pattern.id, { done: checked === true })
            }
          />
          {t("pattern.theoryDone")}
        </label>
      )}
    </div>
  )
}

const TAB_LABEL = {
  learn: "pattern.tab.learn",
  problems: "pattern.tab.problems",
  notes: "pattern.tab.notes",
  more: "pattern.tab.more",
} as const satisfies Record<PatternTab, string>

/** The tab row: links, so the URL says which tab is open and Back steps between them */
function PatternTabs({
  pattern,
  active,
  problems,
}: {
  pattern: Pattern
  active: PatternTab
  /** Shown on the Problems tab; null for pure theory */
  problems: number | null
}) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t("pattern.tabs")} className="mb-6 border-b">
      {/* Phone: the row scrolls on its own instead of widening the page */}
      <ul className="-mb-px flex overflow-x-auto">
        {PATTERN_TABS.map((tab) => {
          const current = tab === active
          return (
            <li key={tab} className="shrink-0">
              <a
                href={href.pattern(pattern.id, tab)}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center border-b-2 border-transparent px-3 text-13 whitespace-nowrap text-muted-foreground no-underline outline-none hover:bg-muted hover:text-foreground hover:no-underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset max-md:h-11",
                  current && "border-link font-semibold text-foreground"
                )}
              >
                {/* One inline run: the count reads as "Problems 12", not "Problems12" */}
                <span>
                  {t(TAB_LABEL[tab])}
                  {tab === "problems" && problems !== null && (
                    <>
                      {" "}
                      <span className="font-mono text-12 font-normal text-muted-foreground">
                        {problems}
                      </span>
                    </>
                  )}
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/**
 * The lesson data/ has for a pattern shown without a path (pure theory like Big-O, other
 * topics), read a step at a time; an AI can explain it again another way. A lesson split into
 * "# Theory" and "# Practice" shows them as Part 1 and Part 2, theory first.
 */
function LessonCard({ pattern, text }: { pattern: Pattern; text: string }) {
  const { t } = useTranslation()
  const titleId = useId()
  const codeLang = useUiStore((s) => s.codeLang)
  const [part, setPart] = useState<LessonPartId>("theory")
  const prompt = t("prompt.pattern", { pattern: pattern.name, lang: codeLangLabel(codeLang) })
  const split = lessonSplit(text)
  return (
    <section aria-labelledby={titleId} className="rounded-md border bg-card">
      <div className="border-b px-4 py-2.5">
        <h2 id={titleId} className="text-15 font-semibold">
          {t("lesson.explainTitle")}
        </h2>
        <p className="text-13 text-muted-foreground">{t("lesson.explainHint")}</p>
      </div>
      {split.theory && split.practice ? (
        <LessonPartTabs
          value={part}
          onChange={setPart}
          panels={{
            theory: <LessonReader text={text} part="theory" />,
            practice: <LessonReader text={text} part="practice" />,
          }}
          panelClassName="px-4 pt-3"
        />
      ) : (
        <div className="px-4 pt-3">
          <LessonReader text={text} />
        </div>
      )}
      <div className="px-4 pb-3">
        <p className="mt-4 mb-1.5 border-t pt-3 text-13 text-muted-foreground">
          {t("lesson.askAgain")}
        </p>
        <AskAiButtons prompt={prompt} />
      </div>
    </section>
  )
}

const NO_SUGGESTIONS: SuggestionInput = { notes: [], problems: [], resources: [] }

/** Several suggestions in one change, with Undo: problems and links unlinked, notes put back */
function addWithUndo(t: TFunction, pattern: Pattern, input: SuggestionInput) {
  const before = pattern.sections
  const count = input.notes.length + input.problems.length + input.resources.length
  const { problemIds, resourceIds } = notebookActions.addSuggestions(pattern.id, input)
  toast.success(t("suggest.addedItems", { count }), {
    action: {
      label: t("suggest.undo"),
      onClick: () => {
        notebookActions.unlinkProblems(problemIds, pattern.id)
        notebookActions.unlinkResources(resourceIds, pattern.id)
        for (const note of input.notes)
          notebookActions.setSection(pattern.id, note.key, before[note.key] ?? "")
      },
    },
  })
}

/** In a note section that does not hold its sample: read the sample in a dialog, or copy it in */
function SampleNote({ pattern, note }: { pattern: Pattern; note: SuggestedNote }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const { label } = useNoteLabels(note)
  const copy = useCopyNote(pattern, note)

  return (
    <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-dashed px-3 py-1.5 text-13">
      <BookOpenIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1 text-muted-foreground">{t("suggest.sampleLeft")}</span>
      <Button
        size="xs"
        variant="ghost"
        className="max-md:h-11"
        aria-label={t("suggest.readNamed", { name: label })}
        onClick={() => setOpen(true)}
      >
        {t("suggest.read")}
      </Button>
      <Button
        size="xs"
        variant="outline"
        className="max-md:h-11"
        aria-label={t("suggest.copyNamed", { name: label })}
        onClick={copy}
      >
        <ClipboardPasteIcon />
        {t("suggest.copy")}
      </Button>
      <NoteDialog pattern={pattern} note={note} open={open} onOpenChange={setOpen} />
    </div>
  )
}

/** The pattern's note sections, numbered, each edited in place: the same text the path edits */
function NoteSections({
  pattern,
  keys,
  sectionOf,
  samples,
}: {
  pattern: Pattern
  keys: readonly string[]
  sectionOf: (key: string) => SectionTarget
  /** Sample notes the sections do not hold yet */
  samples: SuggestedNote[]
}) {
  const { t } = useTranslation()
  return keys.map((key) => {
    const note = samples.find((n) => n.key === key)
    return (
      <DocSection
        key={key}
        {...sectionOf(key)}
        hint={t(`section.${key}.hint` as "section.idea.hint")}
      >
        {note && <SampleNote pattern={pattern} note={note} />}
        <NoteEditor
          value={pattern.sections[key] ?? ""}
          label={t(`section.${key}.title` as "section.idea.title")}
          mono={CODE_SECTIONS.has(key)}
          placeholder={t(`section.${key}.placeholder` as "section.idea.placeholder")}
          emptyText={t("section.empty")}
          onChange={(text) => notebookActions.setSection(pattern.id, key, text)}
        />
      </DocSection>
    )
  })
}

const SORT_LABEL = {
  order: "suggest.sortOrder",
  level: "suggest.sortLevel",
  platform: "suggest.sortPlatform",
} as const

/** Above the suggested problems: platform and level filters, and their order */
function SuggestionTools({
  platforms,
  levels,
  children,
}: {
  platforms: Map<string, number>
  levels: Map<string, number>
  children: ReactNode
}) {
  const { t } = useTranslation()
  const filters = useUiStore((s) => s.suggestFilters)
  const sort = useUiStore((s) => s.suggestSort)
  // Filters are shared by every pattern: a value chosen elsewhere stays offered, to untick it
  const menu = (kind: "platform" | "level", counts: Map<string, number>) => {
    const keys = [...counts.keys(), ...filters[kind]]
    const ordered = kind === "platform" ? orderPlatformKeys(keys) : orderLevelKeys(keys)
    const name = t(kind === "platform" ? "suggest.platform" : "suggest.level")
    const selected = filters[kind]
    return (
      <FilterMenu
        options={ordered.map((key) => ({
          key,
          label: kind === "platform" ? platformLabel(key, t) : levelLabel(key, t),
          count: counts.get(key) ?? 0,
        }))}
        selected={selected}
        onChange={(keys) => uiActions.setSuggestFilter(kind, keys)}
        clearLabel={t("problem.filterClear")}
        trigger={
          <Button
            size="xs"
            variant="outline"
            className={cn("max-md:h-11", selected.length > 0 && "text-link")}
          >
            <FunnelIcon className={cn(selected.length > 0 && "fill-current")} />
            {selected.length ? t("suggest.filterCount", { name, count: selected.length }) : name}
          </Button>
        }
      />
    )
  }

  return (
    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
      {menu("platform", platforms)}
      {menu("level", levels)}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="xs"
            variant="outline"
            className={cn("max-md:h-11", sort !== "order" && "text-link")}
          >
            <ArrowUpDownIcon />
            {t("suggest.sort")}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="min-w-48">
          <DropdownMenuRadioGroup
            value={sort}
            onValueChange={(value) => uiActions.setSuggestSort(value as SuggestSort)}
          >
            {SUGGEST_SORTS.map((key) => (
              <DropdownMenuRadioItem key={key} value={key} className="text-13">
                {t(SORT_LABEL[key])}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {children && (
        <span className="flex items-center gap-1 text-12 text-muted-foreground">
          {children}
          <Button
            size="xs"
            variant="ghost"
            className="max-md:h-11"
            onClick={() => {
              uiActions.setSuggestFilter("platform", [])
              uiActions.setSuggestFilter("level", [])
            }}
          >
            <XIcon />
            {t("problem.filterClear")}
          </Button>
        </span>
      )}
    </div>
  )
}

/** "Add all (n)" beside a list of suggestions; one item is added from its own row */
function AddAllButton({ count, onClick }: { count: number; onClick: () => void }) {
  const { t } = useTranslation()
  if (count < 2) return null
  return (
    <Button size="xs" className="max-md:h-11" onClick={onClick}>
      <ListPlusIcon />
      {t("suggest.addAll", { count })}
    </Button>
  )
}

/** One suggested problem or link: opens the site, Add puts it into the pattern */
function SuggestionRow({
  url,
  title,
  meta,
  onAdd,
}: {
  url: string
  title: string
  meta?: string
  onAdd: () => void
}) {
  const { t } = useTranslation()
  return (
    <li className="flex items-center gap-2 border-t py-1.5 text-13">
      <div className="min-w-0 flex-1">
        <a href={url} target="_blank" rel="noopener noreferrer" className="block truncate">
          {title}
        </a>
        {meta && <span className="block font-mono text-11 text-faint">{meta}</span>}
      </div>
      <Button
        size="xs"
        variant="outline"
        className="max-md:h-11"
        aria-label={t("suggest.addNamed", { name: title })}
        onClick={onAdd}
      >
        <PlusIcon />
        {t("suggest.add")}
      </Button>
    </li>
  )
}

/** Problems data/ suggests that the pattern does not hold: filter, sort, add one or all shown */
function SuggestedProblems({
  pattern,
  moduleName,
  problems,
}: {
  pattern: Pattern
  moduleName: string
  problems: SuggestedProblem[]
}) {
  const { t } = useTranslation()
  const filters = useUiStore((s) => s.suggestFilters)
  const sort = useUiStore((s) => s.suggestSort)
  if (!problems.length) return null
  const { shown, platforms, levels } = pickSuggestedProblems(problems, filters, sort)
  const filtered = filters.platform.length + filters.level.length > 0

  return (
    <DocSection
      id="section-suggested-problems"
      title={t("suggest.problemsTitle")}
      hint={t("suggest.problemsIntro", { name: moduleName })}
      actions={
        <AddAllButton
          count={shown.length}
          onClick={() => addWithUndo(t, pattern, { ...NO_SUGGESTIONS, problems: shown })}
        />
      }
    >
      {problems.length > 1 && (
        <SuggestionTools platforms={platforms} levels={levels}>
          {filtered && t("problem.filterShown", { shown: shown.length, total: problems.length })}
        </SuggestionTools>
      )}
      {shown.length === 0 ? (
        <p className="border-t py-2 text-13 text-faint">{t("problem.filterEmpty")}</p>
      ) : (
        <ul className="grid gap-x-8 lg:grid-cols-2">
          {shown.map((p) => (
            <SuggestionRow
              key={p.url}
              url={p.url}
              title={p.title}
              meta={`${platformLabel(p.platform, t)}${p.level ? ` · ${p.level}` : ""}`}
              onAdd={() =>
                notebookActions.addProblem({
                  url: p.url,
                  title: p.title,
                  level: p.level,
                  patternIds: [pattern.id],
                })
              }
            />
          ))}
        </ul>
      )}
    </DocSection>
  )
}

/** Links data/ suggests that the pattern does not hold */
function SuggestedResources({
  pattern,
  moduleName,
  resources,
}: {
  pattern: Pattern
  moduleName: string
  resources: SuggestedResource[]
}) {
  const { t } = useTranslation()
  if (!resources.length) return null
  return (
    <DocSection
      id="section-suggested-resources"
      title={t("suggest.resourcesTitle")}
      hint={t("suggest.resourcesIntro", { name: moduleName })}
      actions={
        <AddAllButton
          count={resources.length}
          onClick={() => addWithUndo(t, pattern, { ...NO_SUGGESTIONS, resources })}
        />
      }
    >
      <ul>
        {resources.map((r) => (
          <SuggestionRow
            key={r.url}
            url={r.url}
            title={r.title}
            meta={t(`resourceKind.${r.kind}`)}
            onAdd={() =>
              notebookActions.addResource({
                url: r.url,
                title: r.title,
                kind: r.kind,
                patternIds: [pattern.id],
              })
            }
          />
        ))}
      </ul>
    </DocSection>
  )
}

/** Above the note sections: every sample note not copied in yet, in one change */
function CopyAllNotes({
  pattern,
  notes,
  moduleName,
}: {
  pattern: Pattern
  notes: SuggestedNote[]
  moduleName: string
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border bg-background px-3 py-2 text-13">
      <p className="min-w-0 flex-[1_1_16rem] text-muted-foreground">
        {t("suggest.notesLeft", { count: notes.length, name: moduleName })}
      </p>
      <Button
        size="xs"
        variant="outline"
        className="max-md:h-11"
        onClick={() => addWithUndo(t, pattern, { ...NO_SUGGESTIONS, notes })}
      >
        <ClipboardPasteIcon />
        {t("suggest.copyAll", { count: notes.length })}
      </Button>
    </div>
  )
}

const LIST_TITLE = {
  problems: "pattern.problems",
  resources: "pattern.resources",
  cards: "pattern.cards",
  links: "pattern.links",
} as const

const isListKey = (key: string): key is keyof typeof LIST_TITLE => key in LIST_TITLE

// Blocks of a tab sit apart; the first section needs no rule under the tab row. Blocks that
// are not a DocSection are wrapped in a div so their own border stays.
const PANEL = "space-y-6 [&>section:first-child]:border-t-0 [&>section:first-child]:pt-0"
/** Reading tabs keep a comfortable line length; the problem table may use the full width */
const PROSE = "max-w-180"

export function PatternPage({ id }: { id: string }) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const content = useContent()
  const lang = useLang()
  const samples = useSamples()
  const route = useRoute()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const now = useNow()
  // Problems opened from here step through this pattern's table, and Back returns here
  useEffect(() => uiActions.setLastPattern(id), [id])
  const pattern = getLive(nb.patterns, id)
  const topic = getLive(nb.topics, pattern?.topicId)
  if (!pattern || !topic) {
    return (
      <PageHeader title={t("notFound.title")}>
        <p className="mt-2 text-14">
          <a href={href.today}>{t("notFound.back")}</a>
        </p>
      </PageHeader>
    )
  }
  const status = patternStatus(nb, pattern, now, samples)
  const phase = getLive(nb.phases, phaseOfPattern(nb, pattern))
  const sections = SECTION_TEMPLATES[topic.kind]
  const sectionTitle = (key: string) => t(`section.${key}.title` as "section.idea.title")
  const fieldLabel = (c: Conflict) =>
    c.field.startsWith("sections.") ? sectionTitle(c.field.slice("sections.".length)) : c.field
  // A DSA pattern with problems is learnt through its Learning path, which holds its notes too
  const hasPath = topic.kind === "dsa" && !pattern.theory
  const lessonText = explainText(content, pattern, lang)
  const tab = (route.name === "pattern" && route.tab) || (hasPath || lessonText ? "learn" : "notes")
  // The page's only numbering: the note sections, in the order of the topic's template. The
  // learning path names the same titles.
  const sectionOf = (key: string): SectionTarget => {
    const index = (sections as readonly string[]).indexOf(key)
    const title = isListKey(key) ? t(LIST_TITLE[key]) : sectionTitle(key)
    return { id: `section-${key}`, title: index < 0 ? title : `${index + 1}. ${title}` }
  }
  const suggestions = patternSuggestions(content, nb, pattern, lang)
  const moduleName = suggestions.module ? localize(suggestions.module.title, lang) : ""
  // Theory already in its section is not offered again
  const notesLeft = suggestions.notes.filter((n) => !n.copied)

  return (
    <>
      <SessionBar patternId={pattern.id} />
      <PageHeader
        crumbs={[
          { label: topic.name, href: href.topic(topic.id) },
          ...(phase ? [{ label: phase.name }] : []),
        ]}
        docTitle={pattern.name}
        title={
          <EditableText
            value={pattern.name}
            label={t("pattern.name")}
            onSave={(name) => notebookActions.updatePattern(pattern.id, { name })}
          />
        }
        actions={
          <>
            <label className="flex cursor-pointer items-center gap-2 text-13 text-muted-foreground">
              <Checkbox
                checked={pattern.theory}
                onCheckedChange={(checked) =>
                  notebookActions.updatePattern(pattern.id, { theory: checked === true })
                }
              />
              {t("pattern.theoryToggle")}
            </label>
            <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
              <Trash2Icon />
              {t("pattern.delete")}
            </Button>
          </>
        }
      >
        <MasteryStrip pattern={pattern} status={status} />
      </PageHeader>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("pattern.deleteTitle", { name: pattern.name })}
        description={t("pattern.deleteText")}
        action={t("pattern.deleteAction")}
        destructive
        onConfirm={() => {
          notebookActions.deletePattern(pattern.id)
          navigate(href.topic(topic.id))
        }}
      />

      <ConflictList entityIds={[pattern.id]} fieldLabel={fieldLabel} />

      <PatternTabs
        pattern={pattern}
        active={tab}
        problems={pattern.theory ? null : status.problems}
      />

      {tab === "learn" && (
        <div className={cn(PANEL, PROSE)}>
          {hasPath ? (
            <div>
              <PatternLesson key={pattern.id} pattern={pattern} sectionOf={sectionOf} />
            </div>
          ) : (
            <>
              {lessonText && (
                <div>
                  <LessonCard key={pattern.id} pattern={pattern} text={lessonText} />
                </div>
              )}
              <NoteSections
                pattern={pattern}
                keys={sections}
                sectionOf={sectionOf}
                samples={notesLeft}
              />
            </>
          )}
        </div>
      )}

      {tab === "problems" && (
        <div className={PANEL}>
          {pattern.theory ? (
            <p className="text-14 text-faint">{t("pattern.theoryNoProblems")}</p>
          ) : (
            <DocSection
              {...sectionOf("problems")}
              hint={t("pattern.problemsHint")}
              actions={<ProblemTableActions pattern={pattern} />}
            >
              <ProblemList pattern={pattern} now={now} />
            </DocSection>
          )}
          <SuggestedProblems
            pattern={pattern}
            moduleName={moduleName}
            problems={suggestions.problems}
          />
        </div>
      )}

      {tab === "notes" && (
        <div className={cn(PANEL, PROSE)}>
          {notesLeft.length > 1 && (
            <CopyAllNotes pattern={pattern} notes={notesLeft} moduleName={moduleName} />
          )}
          <NoteSections
            pattern={pattern}
            keys={sections}
            sectionOf={sectionOf}
            samples={notesLeft}
          />
        </div>
      )}

      {tab === "more" && (
        <div className={cn(PANEL, PROSE)}>
          <DocSection {...sectionOf("resources")} hint={t("pattern.resourcesHint")}>
            <ResourceList pattern={pattern} />
          </DocSection>
          <SuggestedResources
            pattern={pattern}
            moduleName={moduleName}
            resources={suggestions.resources}
          />
          <DocSection {...sectionOf("cards")} hint={t("pattern.cardsHint")}>
            <CardList pattern={pattern} now={now} />
          </DocSection>
          <DocSection {...sectionOf("links")}>
            <div className="grid gap-6 sm:grid-cols-2">
              <PatternLinks
                pattern={pattern}
                field="requires"
                title={t("pattern.requires")}
                emptyText={t("pattern.requiresEmpty")}
              />
              <PatternLinks
                pattern={pattern}
                field="related"
                title={t("pattern.related")}
                emptyText={t("pattern.relatedEmpty")}
              />
              <CompareLinks pattern={pattern} />
            </div>
          </DocSection>
        </div>
      )}
    </>
  )
}
