import { useState } from "react"
import { useNow } from "@/lib/clock"
import { PencilIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { LevelMeter } from "@/components/common/badges"
import { PatternPicker } from "@/components/common/pattern-picker"
import { Button } from "@/components/ui/button"
import { useContent } from "@/content/context"
import { useNotebook, useSamples } from "@/notebook/hooks"
import { getLive, patternStatus } from "@/notebook/logic"
import { patternRequires } from "@/notebook/roadmap"
import type { Pattern } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { href } from "@/state/router"

/**
 * "Learn first" or "Related": links to other patterns, edited with the picker. "Learn first"
 * also lists the prerequisites data/ names; the picker edits only the ones set by hand.
 */
export function PatternLinks({
  pattern,
  field,
  title,
  emptyText,
}: {
  pattern: Pattern
  field: "requires" | "related"
  title: string
  emptyText: string
}) {
  const { t } = useTranslation()
  const nb = useNotebook()
  const content = useContent()
  const samples = useSamples()
  const [editing, setEditing] = useState(false)
  const now = useNow()
  const own = new Set(pattern[field])
  const linked =
    field === "requires"
      ? patternRequires(content, nb, pattern)
      : pattern.related.map((id) => getLive(nb.patterns, id)).filter((p) => p !== undefined)

  return (
    <div>
      <div className="mb-1.5 flex items-center gap-2">
        <h3 className="flex-1 text-13 font-semibold">{title}</h3>
        <Button
          size="xs"
          variant="ghost"
          className="max-md:h-11"
          aria-expanded={editing}
          aria-label={t("edit.editNamed", { name: title })}
          onClick={() => setEditing((e) => !e)}
        >
          <PencilIcon />
          {editing ? t("edit.done") : t("edit.edit")}
        </Button>
      </div>
      {editing ? (
        <PatternPicker
          label={title}
          value={pattern[field]}
          exclude={[pattern.id]}
          onChange={(ids) => notebookActions.updatePattern(pattern.id, { [field]: ids })}
        />
      ) : linked.length ? (
        <ul className="space-y-1">
          {linked.map((p) => (
            <li key={p.id} className="flex items-center gap-2 text-14 max-md:min-h-11">
              <LevelMeter level={patternStatus(nb, p, now, samples).level} />
              <a href={href.pattern(p.id)} className="min-w-0 truncate">
                {p.name}
              </a>
              {!own.has(p.id) && (
                <span className="shrink-0 text-12 text-muted-foreground">
                  {t("pattern.requiresFromData")}
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-13 text-faint">{emptyText}</p>
      )}
    </div>
  )
}
