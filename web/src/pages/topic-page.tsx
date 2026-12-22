import { useId, useState, type ReactNode } from "react"
import { useNow } from "@/lib/clock"
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronRightIcon,
  ListPlusIcon,
  PlusIcon,
  ScrollTextIcon,
  SettingsIcon,
  Trash2Icon,
  WaypointsIcon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { ContextMenu as ContextMenuPrimitive } from "radix-ui"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { LevelBar, LevelMeter, TopicDot } from "@/components/common/badges"
import { EditableText, InlineAdd, SELECT } from "@/components/common/editing"
import { PlanPanel } from "@/components/common/interview-plan"
import { PageHeader, Panel } from "@/components/common/page"
import { TopicCompares } from "@/components/pattern/compare-links"
import {
  EditRoadmapToggle,
  MoveButtons,
  PriorityLegend,
  PriorityStar,
} from "@/components/shell/edit-controls"
import { TrackSwitch, useTopicNext, useTopicTrack } from "@/components/shell/track-switch"
import { Tag } from "@/components/tag"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useContent } from "@/content/context"
import { modulesOf, type Module } from "@/content/load"
import { localize } from "@/content/localize"
import { cn } from "@/lib/utils"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import { getLive, phasesOf, topicStatus } from "@/notebook/logic"
import { roadmapPath, type PathPattern, type PathPhase } from "@/notebook/path"
import { onTrack } from "@/notebook/plan"
import { TOPIC_COLORS, TOPIC_KINDS, type Phase, type Topic } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { moduleSuggestions, patternIdFor, type SuggestedItem } from "@/notebook/suggestions"
import { patternPriority } from "@/notebook/roadmap"
import { href, navigate } from "@/state/router"
import { useUiStore } from "@/state/ui"

/** Right-click on a row in edit mode: delete it */
function DeleteMenu({ children, onDelete }: { children: ReactNode; onDelete: () => void }) {
  const { t } = useTranslation()
  return (
    <ContextMenuPrimitive.Root>
      <ContextMenuPrimitive.Trigger asChild>{children}</ContextMenuPrimitive.Trigger>
      <ContextMenuPrimitive.Portal>
        <ContextMenuPrimitive.Content className="z-50 min-w-36 rounded-md bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10">
          <ContextMenuPrimitive.Item
            className="flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-destructive outline-none select-none focus:bg-destructive/10"
            onSelect={onDelete}
          >
            <Trash2Icon className="size-4" />
            {t("tree.deletePattern")}
          </ContextMenuPrimitive.Item>
        </ContextMenuPrimitive.Content>
      </ContextMenuPrimitive.Portal>
    </ContextMenuPrimitive.Root>
  )
}

function PatternRow({
  item,
  index,
  count,
  onMove,
}: {
  item: PathPattern
  index: number
  count: number
  onMove: (index: number) => void
}) {
  const { pattern, status, next, waitsFor } = item
  const { t } = useTranslation()
  const content = useContent()
  const editing = useUiStore((s) => s.editRoadmap)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const waitsId = useId()
  // Dimmed, never locked: the link still opens it, and the tooltip says what to learn first
  const waits =
    !next && waitsFor.length > 0
      ? t("topic.waitsFor", { names: waitsFor.map((p) => p.name).join(", ") })
      : undefined
  const row = (
    <li
      title={waits}
      className={cn(
        "flex items-center gap-2.5 border-b px-3 py-2 last:border-b-0",
        next && "bg-info-bg"
      )}
    >
      <LevelMeter level={status.level} />
      <PriorityStar priority={patternPriority(content, pattern)} />
      <a
        href={href.pattern(pattern.id)}
        aria-describedby={waits ? waitsId : undefined}
        className={cn(
          "min-w-0 flex-1 truncate",
          next ? "font-semibold" : waits ? "text-muted-foreground" : "font-medium"
        )}
      >
        {pattern.name}
      </a>
      {waits && (
        <span id={waitsId} className="sr-only">
          {waits}
        </span>
      )}
      {next && (
        <span className="inline-flex shrink-0 items-center gap-1 text-12 font-medium text-link">
          <ArrowRightIcon aria-hidden className="size-3.5" />
          {t("topic.pathNext")}
        </span>
      )}
      {pattern.theory && <Tag tone="link">{t("pattern.theory")}</Tag>}
      {status.due > 0 && <Tag tone="warn">{t("pattern.due", { count: status.due })}</Tag>}
      <span className="font-mono text-12 text-muted-foreground max-sm:hidden">
        {pattern.theory
          ? t(`level.${status.level}`)
          : t("pattern.problemCount", { count: status.problems })}
      </span>
      {editing && (
        <>
          <MoveButtons index={index} count={count} name={pattern.name} onMove={onMove} />
          <Button
            variant="ghost"
            size="icon-xs"
            className="max-md:size-11"
            aria-label={t("tree.deletePatternNamed", { name: pattern.name })}
            title={t("tree.deletePatternNamed", { name: pattern.name })}
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2Icon />
          </Button>
        </>
      )}
    </li>
  )
  return (
    <>
      {editing ? <DeleteMenu onDelete={() => setConfirmDelete(true)}>{row}</DeleteMenu> : row}
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("pattern.deleteTitle", { name: pattern.name })}
        description={t("pattern.deleteText")}
        action={t("pattern.deleteAction")}
        destructive
        onConfirm={() => notebookActions.deletePattern(pattern.id)}
      />
    </>
  )
}

/** A node of the path: a phase, open to its patterns or folded to one line */
function PhaseBlock({
  topic,
  item,
  index,
  count,
  last,
}: {
  topic: Topic
  item: PathPhase
  /** The phase's place among all of the topic's phases: its number, and what Move shifts */
  index: number
  count: number
  last: boolean
}) {
  const { phase, patterns, done, state, current, folded } = item
  const { t } = useTranslation()
  const editing = useUiStore((s) => s.editRoadmap)
  const [confirmDelete, setConfirmDelete] = useState(false)
  // Until the user opens or closes it, the path decides: only the current phase starts open
  const [open, setOpen] = useState<boolean | null>(null)
  const expanded = editing || (open ?? !folded)
  const name = phase ? phase.name : t("phase.none")

  return (
    <li className="flex gap-4">
      <div className="flex w-7 shrink-0 flex-col items-center" aria-hidden>
        <span
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-full border-2 font-mono text-12",
            state === "done"
              ? "border-link bg-link text-primary-foreground"
              : state === "started"
                ? "border-link bg-card"
                : "border-border-strong bg-card text-muted-foreground",
            current && !editing && "ring-4 ring-info-bg"
          )}
        >
          {state === "done" ? (
            <CheckIcon className="size-3.5 stroke-3" />
          ) : state === "started" ? (
            <span className="size-2.5 rounded-full bg-link" />
          ) : phase ? (
            index + 1
          ) : (
            "·"
          )}
        </span>
        {!last && (
          <span className={cn("w-0.5 flex-1", state === "done" ? "bg-link" : "bg-border")} />
        )}
      </div>
      <div className={cn("min-w-0 flex-1", expanded ? "pb-7" : "pb-4")}>
        <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1", expanded && "mb-2")}>
          {editing ? (
            phase ? (
              <EditableText
                className="min-w-0 flex-1 text-15 font-semibold"
                value={phase.name}
                label={t("phase.name")}
                onSave={(name) => notebookActions.renamePhase(phase.id, name)}
              />
            ) : (
              <span className="min-w-0 flex-1 text-15 font-semibold">{name}</span>
            )
          ) : (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setOpen(!expanded)}
              className="-ml-1 flex min-h-7 min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-sm px-1 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring max-md:min-h-11"
            >
              <ChevronRightIcon
                aria-hidden
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-100",
                  expanded && "rotate-90"
                )}
              />
              <span className="min-w-0 text-15 font-semibold">{name}</span>
            </button>
          )}
          {current && !editing && <Tag tone="link">{t("topic.pathCurrent")}</Tag>}
          <span className="font-mono text-12 text-muted-foreground">
            {t("phase.progress", { done, total: patterns.length })}
          </span>
          {phase && editing && (
            <>
              <MoveButtons
                index={index}
                count={count}
                name={phase.name}
                onMove={(to) => notebookActions.movePhase(phase.id, to)}
              />
              <Button
                variant="ghost"
                size="icon-xs"
                className="max-md:size-11"
                aria-label={t("phase.delete", { name: phase.name })}
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2Icon />
              </Button>
              <ConfirmDialog
                open={confirmDelete}
                onOpenChange={setConfirmDelete}
                title={t("phase.deleteTitle", { name: phase.name })}
                description={t("phase.deleteText")}
                action={t("phase.deleteAction")}
                destructive
                onConfirm={() => notebookActions.deletePhase(phase.id)}
              />
            </>
          )}
        </div>
        {expanded && patterns.length > 0 && (
          <ul className="mb-2 rounded-md border bg-card">
            {patterns.map((p, i) => (
              <PatternRow
                key={p.pattern.id}
                item={p}
                index={i}
                count={patterns.length}
                onMove={(to) =>
                  notebookActions.movePattern(p.pattern.id, topic.id, phase?.id ?? null, to)
                }
              />
            ))}
          </ul>
        )}
        {editing && (
          <InlineAdd
            label={t("pattern.add")}
            placeholder={t("pattern.namePlaceholder")}
            onAdd={(name) => notebookActions.addPattern(topic.id, phase?.id ?? null, name)}
          />
        )}
      </div>
    </li>
  )
}

function TopicSettings({ topic }: { topic: Topic }) {
  const { t } = useTranslation()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const kindId = useId()
  return (
    <Panel title={t("topic.settings")} className="mb-5">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="space-y-1">
          <label htmlFor={kindId} className="block text-13 font-medium">
            {t("topic.kind")}
          </label>
          <select
            id={kindId}
            className={SELECT}
            value={topic.kind}
            onChange={(e) =>
              notebookActions.updateTopic(topic.id, { kind: e.target.value as Topic["kind"] })
            }
          >
            {TOPIC_KINDS.map((k) => (
              <option key={k} value={k}>
                {t(`topicKind.${k}`)}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="space-y-1">
          <legend className="text-13 font-medium">{t("topic.color")}</legend>
          <div className="flex gap-1">
            {TOPIC_COLORS.map((color) => (
              <label
                key={color}
                className={cn(
                  "grid size-8 cursor-pointer place-items-center rounded-sm border has-focus-visible:ring-2 has-focus-visible:ring-ring",
                  topic.color === color ? "border-foreground" : "border-transparent"
                )}
              >
                <input
                  type="radio"
                  name={`color-${topic.id}`}
                  className="sr-only"
                  checked={topic.color === color}
                  onChange={() => notebookActions.updateTopic(topic.id, { color })}
                  aria-label={t(`topicColor.${color}`)}
                />
                <TopicDot color={color} className="size-4" />
              </label>
            ))}
          </div>
        </fieldset>
        <Button variant="destructive" className="ml-auto" onClick={() => setConfirmDelete(true)}>
          <Trash2Icon />
          {t("topic.delete")}
        </Button>
      </div>
      <p className="mt-2 text-12 text-faint">{t("topic.kindHint")}</p>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t("topic.deleteTitle", { name: topic.name })}
        description={t("topic.deleteText")}
        action={t("topic.deleteAction")}
        destructive
        onConfirm={() => {
          notebookActions.deleteTopic(topic.id)
          navigate(href.today)
        }}
      />
    </Panel>
  )
}

/** A module of data/, offered phase by phase: an item becomes a pattern only when added */
function Suggestions({ module }: { module: Module }) {
  const { t } = useTranslation()
  const content = useContent()
  const nb = useNotebook()
  const lang = useLang()
  const [showAdded, setShowAdded] = useState(false)
  const phases = moduleSuggestions(module, nb, lang)
  const notAdded = (items: SuggestedItem[]) => items.filter((i) => !i.added).map((i) => i.itemId)
  const allLeft = notAdded(phases.flatMap((p) => p.items))
  const priorityOf = (item: SuggestedItem) => content.items.get(item.itemId)?.item.priority
  // Added items stay listed when they carry a star, so the stars read as a checklist
  const isVisible = (item: SuggestedItem) => {
    const priority = priorityOf(item)
    return showAdded || !item.added || priority === "must" || priority === "important"
  }

  // One change for the lot, with Undo in case of a slip: what it added is still empty
  function addAll(itemIds: string[]) {
    const added = notebookActions.addSuggestedPatterns(content, itemIds, lang)
    if (!added.length) return
    toast.success(t("suggest.addedPatterns", { count: added.length }), {
      action: { label: t("suggest.undo"), onClick: () => notebookActions.deletePatterns(added) },
    })
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full justify-start py-3 text-left">
          <ListPlusIcon />
          {t("suggest.openRoadmap", { name: localize(module.title, lang) })}
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] w-[89vw] max-w-[89vw] flex-col gap-4 overflow-hidden sm:max-w-[89vw] xl:max-w-[78rem]">
        <DialogHeader>
          <DialogTitle className="text-18 font-semibold">
            {t("suggest.title", { name: localize(module.title, lang) })}
          </DialogTitle>
          <DialogDescription>{t("suggest.roadmapIntro")}</DialogDescription>
          <PriorityLegend />
        </DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <Button
            variant={showAdded ? "secondary" : "outline"}
            onClick={() => setShowAdded((v) => !v)}
          >
            {showAdded ? t("suggest.hideAdded") : t("suggest.showAdded")}
          </Button>
          {allLeft.length > 0 && (
            <Button onClick={() => addAll(allLeft)}>
              <ListPlusIcon />
              {t("suggest.addAll", { count: allLeft.length })}
            </Button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {phases
            .filter((phase) => phase.items.some(isVisible))
            .map((phase, phaseIndex) => {
              const leftIds = notAdded(phase.items)
              const left = leftIds.length
              return (
                <Collapsible
                  key={phase.phaseId}
                  className="mb-3 overflow-hidden rounded-lg border bg-card last:mb-0"
                  defaultOpen
                >
                  <CollapsibleTrigger className="group/s flex w-full cursor-pointer items-center gap-3 bg-muted/50 px-4 py-3 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
                    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]/s:rotate-90" />
                    <span className="grid size-7 shrink-0 place-items-center rounded-full border bg-background font-mono text-12 text-muted-foreground">
                      {phaseIndex + 1}
                    </span>
                    <span className="min-w-0 flex-1 text-14 font-semibold">{phase.name}</span>
                    <span className="rounded-full border bg-background px-2.5 py-1 font-mono text-11 text-muted-foreground">
                      {t("suggest.left", { count: left })}
                    </span>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    {left > 0 && (
                      <Button
                        size="xs"
                        variant="outline"
                        className="mx-4 mt-3 mb-1"
                        onClick={() => addAll(leftIds)}
                      >
                        <ListPlusIcon />
                        {t("suggest.addPhase", { count: left })}
                      </Button>
                    )}
                    <ul className="mt-2 border-t">
                      {phase.items.filter(isVisible).map((item) => {
                        return (
                          <li
                            key={item.itemId}
                            className="flex items-center gap-3 border-b px-4 py-2.5 text-13 last:border-b-0 hover:bg-muted/20"
                          >
                            <span className="min-w-0 flex-1 leading-5 font-medium">
                              <PriorityStar
                                priority={priorityOf(item)}
                                className="mr-1.5 align-[-2px]"
                              />
                              {item.title}
                              <span className="text-10 ml-2 inline-flex rounded border bg-muted/40 px-1.5 py-0.5 align-middle font-mono font-normal text-muted-foreground">
                                {item.theory
                                  ? t("pattern.theory")
                                  : t("pattern.problemCount", { count: item.problems.length })}
                              </span>
                            </span>
                            {item.added ? (
                              <a
                                href={href.pattern(patternIdFor(item.itemId))}
                                className="shrink-0 rounded-full border border-ok/30 bg-ok/10 px-2.5 py-1 text-12 font-medium text-ok"
                              >
                                {t("suggest.added")}
                              </a>
                            ) : (
                              <Button
                                size="xs"
                                variant="outline"
                                className="shrink-0"
                                aria-label={t("suggest.addNamed", { name: item.title })}
                                onClick={() =>
                                  notebookActions.addSuggestedPattern(content, item.itemId, lang)
                                }
                              >
                                <PlusIcon />
                                {t("suggest.add")}
                              </Button>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </CollapsibleContent>
                </Collapsible>
              )
            })}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function TopicPage({ id }: { id: string }) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const [showSettings, setShowSettings] = useState(false)
  const now = useNow()
  const content = useContent()
  const samples = useSamples()
  const editing = useUiStore((s) => s.editRoadmap)
  const { track } = useTopicTrack(id)
  const next = useTopicNext(id)
  const topic = getLive(nb.topics, id)
  if (!topic) {
    return (
      <PageHeader title={t("notFound.title")}>
        <p className="mt-2 text-14">
          <a href={href.today}>{t("notFound.back")}</a>
        </p>
      </PageHeader>
    )
  }
  const modules = modulesOf(content, topic.id)
  // Progress counts the patterns on the track, as the sidebar does
  const status = topicStatus(nb, topic.id, now, samples, (p) => onTrack(content, p, track))
  const phases = phasesOf(nb, topic.id)
  const path = roadmapPath({ content, nb, topicId: topic.id, now, samples, track, editing, next })
  const placeOf = (phase: Phase | null) =>
    phase ? phases.findIndex((p) => p.id === phase.id) : phases.length
  // Edit mode on a topic with no phase yet: an empty "no phase" group takes the first pattern
  const emptyLoose: PathPhase | undefined =
    editing && phases.length === 0 && path.length === 0
      ? { phase: null, patterns: [], done: 0, state: "todo", current: false, folded: false }
      : undefined
  const nodes = emptyLoose ? [...path, emptyLoose] : path

  return (
    <>
      <PageHeader
        crumbs={[{ label: t("nav.topics"), href: href.topics }]}
        docTitle={topic.name}
        title={
          <>
            <TopicDot color={topic.color} className="size-3" />
            <EditableText
              value={topic.name}
              label={t("topic.name")}
              onSave={(name) => notebookActions.updateTopic(topic.id, { name })}
            />
          </>
        }
        actions={
          <>
            <Button asChild variant="outline" className="max-md:h-11">
              <a href={href.cheatsheet(topic.id)} className="no-underline hover:no-underline">
                <ScrollTextIcon />
                {t("nav.cheatsheet")}
              </a>
            </Button>
            {/* The map opens on the topic opened last: this one */}
            <Button asChild variant="outline" className="max-md:h-11">
              <a
                href={href.graph}
                title={t("prereqMap.openTitle")}
                className="no-underline hover:no-underline"
              >
                <WaypointsIcon />
                {t("prereqMap.open")}
              </a>
            </Button>
            <EditRoadmapToggle />
            <Button
              variant="outline"
              className="max-md:h-11"
              aria-expanded={showSettings}
              onClick={() => setShowSettings((s) => !s)}
            >
              <SettingsIcon />
              {t("topic.settings")}
            </Button>
          </>
        }
      >
        <div className="mt-3 max-w-160">
          <LevelBar byLevel={status.byLevel} />
          <p className="mt-1.5 font-mono text-12 text-muted-foreground">
            {t("topic.counts", {
              done: status.byLevel[2] + status.byLevel[3],
              total: status.total,
              solved: status.solvedAlone,
            })}
          </p>
          <TrackSwitch topicId={topic.id} className="mt-2" />
          <PriorityLegend className="mt-1.5" />
        </div>
      </PageHeader>

      {showSettings && <TopicSettings topic={topic} />}

      <div className="flex flex-wrap items-start gap-6">
        <section aria-label={t("topic.roadmap")} className="min-w-0 flex-[999_1_480px]">
          <ol>
            {nodes.map((node, i) => (
              <PhaseBlock
                key={node.phase?.id ?? "none"}
                topic={topic}
                item={node}
                index={placeOf(node.phase)}
                count={phases.length}
                last={i === nodes.length - 1}
              />
            ))}
          </ol>
          {nodes.length === 0 && !editing && (
            <p className="text-14 text-muted-foreground">{t("tree.empty")}</p>
          )}
          {editing && (
            <div className="mt-2 border-t pt-4">
              <InlineAdd
                label={t("phase.add")}
                placeholder={t("phase.namePlaceholder")}
                onAdd={(name) => notebookActions.addPhase(topic.id, name)}
              />
            </div>
          )}
        </section>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <PlanPanel topicId={topic.id} />
          {modules.map((module) => (
            <Suggestions key={module.id} module={module} />
          ))}
          {modules.length > 0 && <TopicCompares topicId={topic.id} />}
        </aside>
      </div>
    </>
  )
}
