import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react"
import {
  dragAndDropFeature,
  hotkeysCoreFeature,
  selectionFeature,
  syncDataLoaderFeature,
  type DragTarget,
  type ItemInstance,
} from "@headless-tree/core"
import { useTree } from "@headless-tree/react"
import { CheckIcon, ChevronRightIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { LevelMeter } from "@/components/common/badges"
import { INPUT } from "@/components/common/editing"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { PriorityStar } from "@/components/shell/edit-controls"
import { useTopicTrack } from "@/components/shell/track-switch"
import { useContent } from "@/content/context"
import type { Content } from "@/content/load"
import type { Priority } from "@/content/schema"
import { useNow } from "@/lib/clock"
import { cn } from "@/lib/utils"
import { useNotebook, useSamples } from "@/notebook/hooks"
import { patternStatus, patternsOf, phasesOf, type Level, type SampleTexts } from "@/notebook/logic"
import { keptOnFast } from "@/notebook/plan"
import { patternPriority } from "@/notebook/roadmap"
import type { Notebook, Pattern } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { href, navigate, useRoute } from "@/state/router"
import { useUiStore } from "@/state/ui"

// The roadmap of one topic, like Obsidian's file explorer: phase > pattern. Read-only
// navigation until "Edit roadmap" is on; then rows drag to reorder (or to another phase),
// each open phase ends in "New pattern", the tree in "New phase", and rows can be deleted.
// Built on Headless Tree, which brings keyboard navigation and the ARIA tree roles.

const ROOT = "root"

type Node =
  | { kind: "root"; id: string }
  | { kind: "phase"; id: string; name: string; done: number; total: number }
  | {
      kind: "pattern"
      id: string
      name: string
      phaseId: string | null
      level: Level
      due: number
      priority: Priority | undefined
    }

interface Model {
  nodes: Map<string, Node>
  children: Map<string, string[]>
  phaseCount: number
  /** The first phase with a pattern not yet at "Got it": open when nothing else is */
  firstUnfinished: string | null
}

function buildModel(
  nb: Notebook,
  topicId: string,
  now: number,
  samples: SampleTexts,
  content: Content,
  /** The fast track, outside edit mode: only must-know patterns, and the phases holding one */
  fastOnly: boolean
): Model {
  const nodes = new Map<string, Node>([[ROOT, { kind: "root", id: ROOT }]])
  const children = new Map<string, string[]>()
  const shows = (pattern: Pattern) => !fastOnly || keptOnFast(content, pattern)
  // A phase the fast track empties drops out; one the user left empty stays
  const phases = phasesOf(nb, topicId).filter((phase) => {
    const patterns = patternsOf(nb, topicId, phase.id)
    return patterns.length === 0 || patterns.some(shows)
  })
  let firstUnfinished: string | null = null

  const addPatterns = (phaseId: string | null) => {
    const patterns = patternsOf(nb, topicId, phaseId).filter(shows)
    // The root lists the phases first, then the patterns in no phase
    children.set(phaseId ?? ROOT, [
      ...(phaseId ? [] : phases.map((p) => p.id)),
      ...patterns.map((p) => p.id),
    ])
    return patterns.map((pattern) => {
      const status = patternStatus(nb, pattern, now, samples)
      nodes.set(pattern.id, {
        kind: "pattern",
        id: pattern.id,
        name: pattern.name,
        phaseId,
        level: status.level,
        due: status.due,
        priority: patternPriority(content, pattern),
      })
      return status.level
    })
  }

  for (const phase of phases) {
    const levels = addPatterns(phase.id)
    const done = levels.filter((level) => level >= 2).length
    nodes.set(phase.id, {
      kind: "phase",
      id: phase.id,
      name: phase.name,
      done,
      total: levels.length,
    })
    if (done < levels.length) firstUnfinished ??= phase.id
  }
  addPatterns(null)
  return { nodes, children, phaseCount: phases.length, firstUnfinished }
}

const insertionIndex = (target: DragTarget<Node>, fallback: number) =>
  "childIndex" in target ? target.insertionIndex : fallback

const indentOf = (level: number): CSSProperties => ({ paddingLeft: 6 + level * 12 })

/** "New pattern" / "New phase": a quiet row that turns into a text field */
function AddRow({
  level,
  label,
  inputLabel,
  onAdd,
}: {
  level: number
  label: string
  inputLabel: string
  onAdd: (name: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  // A group, so the tree holds only tree items and groups
  return (
    <div role="group" aria-label={label} className="pr-2" style={indentOf(level)}>
      {open ? (
        <form
          className="flex h-7 items-center pl-5 max-md:h-11"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            onAdd(name.trim())
            setName("")
          }}
        >
          <input
            autoFocus
            aria-label={inputLabel}
            placeholder={label}
            className={cn(INPUT, "h-6 text-13 max-md:h-9")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Escape") return
              setOpen(false)
              setName("")
            }}
          />
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-7 w-full cursor-pointer items-center gap-1.5 rounded-sm text-12 text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset max-md:h-11"
        >
          <PlusIcon aria-hidden className="size-3.5 shrink-0" />
          {label}
        </button>
      )}
    </div>
  )
}

interface PendingDelete {
  kind: "phase" | "pattern"
  id: string
  name: string
}

export function TopicTree({ topicId, onNavigate }: { topicId: string; onNavigate?: () => void }) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const route = useRoute()
  const now = useNow()
  const samples = useSamples()
  const content = useContent()
  const editing = useUiStore((s) => s.editRoadmap)
  // Edit mode shows every pattern, so drag indexes match the roadmap's order
  const fastOnly = useTopicTrack(topicId).track === "fast" && !editing
  const model = useMemo(
    () => buildModel(nb, topicId, now, samples, content, fastOnly),
    [nb, topicId, now, samples, content, fastOnly]
  )
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)

  const activeId = route.name === "pattern" ? route.id : null
  const phaseOf = (id: string | null) => {
    const node = id ? model.nodes.get(id) : undefined
    return node?.kind === "pattern" ? node.phaseId : null
  }

  // Open phases: the one holding the open pattern, else the first unfinished one, so
  // finished phases start closed. Until the user opens or closes a phase the default follows
  // the roadmap (adding a phase of suggestions opens it). Opening a pattern from elsewhere
  // opens its phase and leaves the others as they are (adjusting state while rendering).
  const [expanded, setExpanded] = useState<string[] | null>(() => {
    const phase = phaseOf(activeId)
    return phase ? [phase] : null
  })
  const defaults = useMemo(
    () => (model.firstUnfinished ? [model.firstUnfinished] : []),
    [model.firstUnfinished]
  )
  const open = expanded ?? defaults
  const [revealed, setRevealed] = useState(activeId)
  if (activeId !== revealed) {
    setRevealed(activeId)
    const phase = phaseOf(activeId)
    if (phase && !open.includes(phase)) setExpanded([...open, phase])
  }

  function canDrop(items: ItemInstance<Node>[], target: DragTarget<Node>): boolean {
    const dragged = items[0]?.getItemData()
    const parent = target.item.getItemData()
    if (!editing || !dragged || items.length !== 1) return false
    if (dragged.kind === "phase") return parent.kind === "root" && "childIndex" in target
    if (dragged.kind === "pattern") return parent.kind === "phase" || parent.kind === "root"
    return false
  }

  function onDrop(items: ItemInstance<Node>[], target: DragTarget<Node>) {
    const dragged = items[0]?.getItemData()
    const parent = target.item.getItemData()
    if (!dragged) return
    const index = insertionIndex(target, model.children.get(parent.id)?.length ?? 0)
    if (dragged.kind === "phase") {
      notebookActions.movePhase(dragged.id, Math.min(index, model.phaseCount - 1))
    } else if (dragged.kind === "pattern" && parent.kind === "phase") {
      notebookActions.movePattern(dragged.id, topicId, parent.id, index)
    } else if (dragged.kind === "pattern" && parent.kind === "root") {
      notebookActions.movePattern(dragged.id, topicId, null, Math.max(0, index - model.phaseCount))
    }
  }

  const tree = useTree<Node>({
    rootItemId: ROOT,
    state: { expandedItems: open },
    setExpandedItems: (updater) =>
      setExpanded(typeof updater === "function" ? updater(open) : updater),
    getItemName: (item) => {
      const node = item.getItemData()
      return node.kind === "root" ? "" : node.name
    },
    isItemFolder: (item) => item.getItemData().kind !== "pattern",
    dataLoader: {
      getItem: (id) => model.nodes.get(id) ?? { kind: "root", id },
      getChildren: (id) => model.children.get(id) ?? [],
    },
    onPrimaryAction: (item) => {
      const node = item.getItemData()
      if (node.kind !== "pattern") return
      navigate(href.pattern(node.id))
      onNavigate?.()
    },
    hotkeys: {
      // Enter on a row opens the pattern, or opens and closes the phase; not when it is
      // pressed on a delete button inside the row
      customOpenItem: {
        hotkey: "Enter",
        handler: (e, instance) => {
          if (!(e.target instanceof HTMLElement) || e.target.getAttribute("role") !== "treeitem")
            return
          const item = instance.getFocusedItem()
          if (!item.isFolder()) item.primaryAction()
          else if (item.isExpanded()) item.collapse()
          else item.expand()
        },
      },
    },
    canReorder: true,
    canDrag: (items) => editing && items.length === 1,
    canDrop,
    onDrop,
    indent: 12,
    features: [syncDataLoaderFeature, selectionFeature, hotkeysCoreFeature, dragAndDropFeature],
  })

  useEffect(() => {
    tree.rebuildTree()
  }, [model, open, tree])

  const items = tree.getItems().filter((item) => item.getItemData().kind !== "root")
  const hasLoose = (model.children.get(ROOT)?.length ?? 0) > model.phaseCount

  function deleteButton(node: PendingDelete) {
    const label =
      node.kind === "phase"
        ? t("phase.delete", { name: node.name })
        : t("tree.deletePatternNamed", { name: node.name })
    return (
      <button
        type="button"
        aria-label={label}
        title={label}
        className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-sm text-muted-foreground outline-none hover:bg-background hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring max-md:size-11"
        onClick={(e) => {
          // Not a click on the row: that would open the pattern
          e.stopPropagation()
          setPendingDelete(node)
        }}
      >
        <Trash2Icon aria-hidden className="size-3.5" />
      </button>
    )
  }

  // One flat, keyed list: a phase's "New pattern" row keeps its text field open while the
  // pattern just added above it becomes the phase's last row
  const rows: ReactNode[] = []
  for (const item of items) {
    const node = item.getItemData()
    if (node.kind === "root") continue
    const meta = item.getItemMeta()
    const finished = node.kind === "phase" && node.total > 0 && node.done === node.total
    // Long names are cut to fit the sidebar: hovering shows the whole name (and, for a
    // pattern, its level and what is due; for a phase, how many patterns it holds)
    const tooltip = (
      node.kind === "pattern"
        ? [node.name, t(`level.${node.level}`), node.due ? t("tree.due", { count: node.due }) : ""]
        : [
            node.name,
            t("tree.patterns", { count: node.total }),
            finished ? t("tree.phaseDone") : "",
          ]
    )
      .filter(Boolean)
      .join(" · ")
    rows.push(
      <div
        {...item.getProps()}
        key={item.getId()}
        draggable={editing}
        title={tooltip}
        className={cn(
          "flex h-7 cursor-pointer items-center gap-1.5 pr-1 text-13 outline-none select-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset max-md:h-11",
          node.id === activeId && "bg-info-bg text-link hover:bg-info-bg",
          item.isUnorderedDragTarget() && "bg-info-bg"
        )}
        style={indentOf(meta.level)}
      >
        {item.isFolder() ? (
          <ChevronRightIcon
            aria-hidden
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground transition-transform duration-100",
              item.isExpanded() && "rotate-90"
            )}
          />
        ) : (
          <span className="w-3.5 shrink-0" aria-hidden />
        )}
        {node.kind === "pattern" && <LevelMeter level={node.level} />}
        <span className={cn("min-w-0 flex-1 truncate", node.kind === "phase" && "font-medium")}>
          {node.name}
        </span>
        {node.kind === "pattern" && <PriorityStar priority={node.priority} />}
        {node.kind === "pattern" && node.due > 0 && (
          <span className="font-mono text-11 text-warn">{node.due}</span>
        )}
        {finished && <CheckIcon aria-hidden className="size-3.5 shrink-0 text-ok" />}
        {node.kind === "phase" && (
          <span className="font-mono text-11 text-faint">
            {node.done}/{node.total}
          </span>
        )}
        {editing && deleteButton({ kind: node.kind, id: node.id, name: node.name })}
      </div>
    )
    // In edit mode an open phase ends in "New pattern": after its last pattern, or right
    // after the phase itself while it is empty
    const parent = model.nodes.get(meta.parentId)
    const endOf =
      node.kind === "phase"
        ? node.total === 0 && item.isExpanded()
          ? node
          : undefined
        : parent?.kind === "phase" && meta.posInSet === meta.setSize - 1
          ? parent
          : undefined
    if (editing && endOf) {
      rows.push(
        <AddRow
          key={`add-${endOf.id}`}
          level={1}
          label={t("tree.newPattern")}
          inputLabel={t("tree.newPatternIn", { name: endOf.name })}
          onAdd={(name) => notebookActions.addPattern(topicId, endOf.id, name)}
        />
      )
    }
  }

  return (
    <>
      <div
        {...tree.getContainerProps(editing ? t("tree.labelEditing") : t("tree.label"))}
        className="relative outline-none"
      >
        {rows}
        <div style={tree.getDragLineStyle()} className="h-0.5 bg-primary" />
        {editing && (model.phaseCount === 0 || hasLoose) && (
          <AddRow
            level={0}
            label={t("tree.newPattern")}
            inputLabel={t("tree.newPatternIn", { name: t("phase.none") })}
            onAdd={(name) => notebookActions.addPattern(topicId, null, name)}
          />
        )}
        {editing && (
          <AddRow
            level={0}
            label={t("tree.newPhase")}
            inputLabel={t("tree.newPhase")}
            onAdd={(name) => {
              const id = notebookActions.addPhase(topicId, name)
              setExpanded([...open, id])
            }}
          />
        )}
      </div>
      {items.length === 0 && !editing && (
        <p className="px-3 py-2 text-12 text-faint">{t("tree.empty")}</p>
      )}
      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPendingDelete(null)
        }}
        title={
          pendingDelete?.kind === "phase"
            ? t("phase.deleteTitle", { name: pendingDelete.name })
            : t("pattern.deleteTitle", { name: pendingDelete?.name ?? "" })
        }
        description={
          pendingDelete?.kind === "phase" ? t("phase.deleteText") : t("pattern.deleteText")
        }
        action={
          pendingDelete?.kind === "phase" ? t("phase.deleteAction") : t("pattern.deleteAction")
        }
        destructive
        onConfirm={() => {
          if (pendingDelete?.kind === "phase") notebookActions.deletePhase(pendingDelete.id)
          else if (pendingDelete) notebookActions.deletePattern(pendingDelete.id)
        }}
      />
    </>
  )
}
