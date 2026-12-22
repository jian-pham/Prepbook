import { ArrowDownIcon, ArrowUpIcon, PencilIcon, StarIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import type { Priority } from "@/content/schema"
import { cn } from "@/lib/utils"
import { uiActions, useUiStore } from "@/state/ui"

// The roadmap is read-only navigation until "Edit roadmap" is on: only then do the reorder,
// add and delete controls show. One switch, shared by the topic sidebar and the topic pages.

/** Turns roadmap edit mode on and off */
export function EditRoadmapToggle({ className }: { className?: string }) {
  const { t } = useTranslation()
  const editing = useUiStore((s) => s.editRoadmap)
  return (
    <Button
      variant="outline"
      aria-pressed={editing}
      className={cn(
        "aria-pressed:border-link aria-pressed:bg-info-bg aria-pressed:text-link max-md:h-11",
        className
      )}
      onClick={() => uiActions.setEditRoadmap(!editing)}
    >
      <PencilIcon />
      {t("edit.roadmap")}
    </Button>
  )
}

/** Up and down by one place; shown in edit mode only */
export function MoveButtons({
  index,
  count,
  name,
  onMove,
}: {
  index: number
  count: number
  name: string
  onMove: (index: number) => void
}) {
  const { t } = useTranslation()
  return (
    <span className="flex shrink-0">
      <Button
        variant="ghost"
        size="icon-xs"
        className="max-md:size-11"
        disabled={index === 0}
        aria-label={t("edit.moveUp", { name })}
        onClick={() => onMove(index - 1)}
      >
        <ArrowUpIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon-xs"
        className="max-md:size-11"
        disabled={index === count - 1}
        aria-label={t("edit.moveDown", { name })}
        onClick={() => onMove(index + 1)}
      >
        <ArrowDownIcon />
      </Button>
    </span>
  )
}

/** Interview priority from data/: a filled star for "must know", an outline one for "important" */
export function PriorityStar({
  priority,
  className,
}: {
  priority: Priority | undefined
  className?: string
}) {
  const { t } = useTranslation()
  if (priority !== "must" && priority !== "important") return null
  const label = t(`suggest.priority.${priority}`)
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn("inline-flex shrink-0", className)}
    >
      <StarIcon
        aria-hidden
        className={cn("size-3.5", priority === "must" ? "fill-current text-warn" : "text-link")}
      />
    </span>
  )
}

/** One line saying what the two stars mean */
export function PriorityLegend({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 text-12 text-muted-foreground",
        className
      )}
    >
      <span>{t("topic.legend")}</span>
      <span className="inline-flex items-center gap-1">
        <StarIcon aria-hidden className="size-3.5 fill-current text-warn" />
        {t("topic.legendMust")}
      </span>
      <span className="inline-flex items-center gap-1">
        <StarIcon aria-hidden className="size-3.5 text-link" />
        {t("topic.legendImportant")}
      </span>
    </p>
  )
}
