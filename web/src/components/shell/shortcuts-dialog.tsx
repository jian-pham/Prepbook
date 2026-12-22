import { Fragment } from "react"
import { useTranslation } from "react-i18next"
import { create } from "zustand"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

// "?" anywhere outside a text field: every keyboard shortcut the app has, in one list. A
// screen that adds keys adds a row here, so the list stays the one place to look.

interface OpenState {
  open: boolean
}

export const useShortcutsStore = create<OpenState>()(() => ({ open: false }))

export const shortcutsActions = {
  setOpen: (open: boolean) => useShortcutsStore.setState({ open }),
}

/** Macs press ⌘ where the others press Ctrl */
export const MOD_KEY =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || "")
    ? "⌘"
    : "Ctrl"

/** One way to press it: keys held together, e.g. ["Ctrl", "K"] */
type Combo = readonly string[]

const SHORTCUTS = [
  {
    group: "global",
    rows: [
      { id: "palette", keys: [[MOD_KEY, "K"]] },
      { id: "slash", keys: [["/"]] },
      { id: "sidebar", keys: [[MOD_KEY, "B"]] },
      { id: "help", keys: [["?"]] },
      { id: "close", keys: [["Esc"]] },
    ],
  },
  {
    group: "palette",
    rows: [
      { id: "paletteMove", keys: [["↑"], ["↓"]] },
      { id: "paletteRun", keys: [["Enter"]] },
    ],
  },
  {
    group: "player",
    rows: [
      { id: "playerStep", keys: [["←"], ["→"]] },
      { id: "playerPlay", keys: [["Space"]] },
    ],
  },
  {
    group: "drill",
    rows: [
      { id: "drillPick", keys: [["1–9"]] },
      { id: "drillNext", keys: [["Enter"]] },
    ],
  },
  {
    group: "problem",
    rows: [{ id: "problemStep", keys: [["J"], ["K"]] }],
  },
  {
    group: "lesson",
    rows: [{ id: "lessonParts", keys: [["←"], ["→"], ["Home"], ["End"]] }],
  },
  {
    group: "tree",
    rows: [
      { id: "treeMove", keys: [["↑"], ["↓"]] },
      { id: "treeFold", keys: [["←"], ["→"]] },
      { id: "treeOpen", keys: [["Enter"]] },
    ],
  },
  {
    group: "editing",
    rows: [
      { id: "codeTab", keys: [["Tab"]] },
      { id: "editSave", keys: [["Enter"]] },
      { id: "editCancel", keys: [["Esc"]] },
    ],
  },
] as const satisfies readonly {
  group: string
  rows: readonly { id: string; keys: readonly Combo[] }[]
}[]

export function Keys({ keys }: { keys: readonly Combo[] }) {
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-1">
      {keys.map((combo, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <span aria-hidden className="text-11 text-faint">
              /
            </span>
          )}
          {combo.map((key, j) => (
            <kbd
              key={j}
              className="inline-flex h-5 min-w-5 items-center justify-center rounded-sm border border-border-strong bg-code px-1 font-mono text-11 text-muted-foreground"
            >
              {key}
            </kbd>
          ))}
        </Fragment>
      ))}
    </span>
  )
}

export function ShortcutsDialog() {
  const { t } = useTranslation()
  const open = useShortcutsStore((s) => s.open)
  return (
    <Dialog open={open} onOpenChange={shortcutsActions.setOpen}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-18 font-semibold">{t("shortcuts.title")}</DialogTitle>
          <DialogDescription>{t("shortcuts.intro")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {SHORTCUTS.map(({ group, rows }) => (
            <section key={group} aria-labelledby={`shortcuts-${group}`}>
              <h3
                id={`shortcuts-${group}`}
                className="mb-1.5 text-12 font-semibold text-muted-foreground"
              >
                {t(`shortcuts.group.${group}`)}
              </h3>
              <dl className="divide-y">
                {rows.map((row) => (
                  <div key={row.id} className="flex items-center justify-between gap-3 py-1.5">
                    <dt className="min-w-0 text-13">{t(`shortcuts.keys.${row.id}`)}</dt>
                    <dd className="shrink-0">
                      <Keys keys={row.keys} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
