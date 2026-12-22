import { useEffect, useId, useMemo, useRef, useState } from "react"
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, EyeIcon, RotateCcwIcon, XIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { MarkdownInline } from "@/components/common/markdown"
import { BlockError } from "@/components/common/markdown-blocks"
import { LABEL } from "@/components/section"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import {
  diffLines,
  misplaced,
  moveItem,
  parseParsons,
  sameCode,
  shuffledOrder,
  sideBySide,
  type DiffOp,
  type ParsonsError,
  type ParsonsLine,
  type ParsonsSpec,
} from "./parsons"

// A ```parsons block (format in parsons.ts and data/README.md): practise a template at three
// levels the reader picks: put shuffled lines in order, fill in the key lines, write it all.
// Nothing is saved: it is practice, not a level. Loaded lazily by markdown-blocks.tsx.

const LEVELS = ["order", "fill", "write"] as const
type Level = (typeof LEVELS)[number]

/** Code rows: the same font and line height as CodeBlock */
const CODE_BOX = "rounded-md border bg-code font-mono text-13 leading-[1.6] text-code-foreground"
const GUTTER = "w-9 shrink-0 pr-2 text-right text-gutter select-none"
const PHONE_TARGET = "max-md:h-11"

export default function ParsonsBlock({ source }: { source: string }) {
  const { t } = useTranslation()
  const result = useMemo(() => parseParsons(source), [source])
  if (!result.ok) {
    return (
      <BlockError title={t("parsons.invalid")}>
        <ErrorText error={result.error} />
      </BlockError>
    )
  }
  return <Parsons key={source} spec={result.spec} />
}

function ErrorText({ error }: { error: ParsonsError }) {
  const { t } = useTranslation()
  switch (error.code) {
    case "badLine":
      return t("parsons.error.badLine", { line: error.line })
    case "unknownKey":
      return t("parsons.error.unknownKey", { line: error.line, key: error.key })
    default:
      return t(`parsons.error.${error.code}`)
  }
}

function Parsons({ spec }: { spec: ParsonsSpec }) {
  const { t } = useTranslation()
  const [level, setLevel] = useState<Level>("order")
  const label = t("parsons.label")
  return (
    <section aria-label={spec.title ?? label} className="min-w-0 rounded-md border bg-background">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2">
        <div className="min-w-0 flex-1">
          <h4 className={LABEL}>{label}</h4>
          {spec.title && (
            <p className="text-14 font-medium">
              <MarkdownInline text={spec.title} />
            </p>
          )}
        </div>
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={0}
          value={level}
          // Radix sends "" when the chosen level is pressed again; keep it
          onValueChange={(next) => next && setLevel(next as Level)}
          aria-label={t("parsons.level")}
          className="rounded-sm font-mono shadow-none max-md:grid max-md:w-full max-md:grid-cols-3"
        >
          {LEVELS.map((value) => (
            <ToggleGroupItem
              key={value}
              value={value}
              className="h-6.5 min-w-0 cursor-pointer border-border-strong px-2.5 text-12 font-normal text-muted-foreground first:rounded-l-sm last:rounded-r-sm hover:text-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground max-md:h-11 max-md:leading-tight max-md:whitespace-normal"
            >
              {t(`parsons.levels.${value}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="px-3 py-2.5">
        <OrderLevel lines={spec.lines} hidden={level !== "order"} />
        <FillLevel lines={spec.lines} hidden={level !== "fill"} />
        <WriteLevel lines={spec.lines} hidden={level !== "write"} />
      </div>
    </section>
  )
}

/** The icon and the words (for screen readers) of a line marked right or wrong */
function Mark({ right, label }: { right: boolean; label: string }) {
  return (
    <>
      {right ? (
        <CheckIcon aria-hidden className="size-3.5 text-ok" />
      ) : (
        <XIcon aria-hidden className="size-3.5 text-destructive" />
      )}
      <span className="sr-only">{label}</span>
    </>
  )
}

/** A sentence about the last Check, read out when it changes */
function Status({ text, tone }: { text: string; tone?: "ok" | "danger" }) {
  return (
    <p
      aria-live="polite"
      className={cn(
        "text-13 empty:hidden",
        tone === "ok" && "text-ok",
        tone === "danger" && "text-destructive"
      )}
    >
      {text}
    </p>
  )
}

const indentOf = (code: string) => code.slice(0, code.length - code.trimStart().length)

// Level 1: the lines shuffled, moved back into place with Move up / Move down

function OrderLevel({ lines, hidden }: { lines: ParsonsLine[]; hidden: boolean }) {
  const { t } = useTranslation()
  const [order, setOrder] = useState(() => shuffledOrder(lines))
  const [state, setState] = useState<"moving" | "checked" | "shown">("moving")
  /** Where the last move put its line, for screen readers */
  const [moved, setMoved] = useState("")
  const buttons = useRef(new Map<string, HTMLButtonElement | null>())
  /** The button to focus once a move has rendered: "<line>:up" or "<line>:down" */
  const focusNext = useRef<string | null>(null)
  const wrong = misplaced(lines, order)
  const wrongCount = wrong.filter(Boolean).length
  const last = order.length - 1

  useEffect(() => {
    const target = focusNext.current
    focusNext.current = null
    if (target) buttons.current.get(target)?.focus()
  }, [order])

  function move(from: number, to: number) {
    const line = order[from]
    if (line === undefined || to < 0 || to > last) return
    // Focus stays with the line that moved; at the end it went to, on its other button
    const up = to < from
    const atEnd = up ? to === 0 : to === last
    focusNext.current = `${line}:${up !== atEnd ? "up" : "down"}`
    setOrder(moveItem(order, from, to))
    setState("moving")
    setMoved(t("parsons.moved", { n: to + 1, total: order.length }))
  }

  const status =
    state === "shown"
      ? t("parsons.orderShown")
      : state === "checked"
        ? wrongCount
          ? t("parsons.orderWrong", { count: wrongCount, total: order.length })
          : t("parsons.orderRight")
        : ""

  return (
    <div hidden={hidden} className="space-y-2.5">
      <p className="text-13 text-muted-foreground">{t("parsons.hint.order")}</p>
      {/* Long lines scroll inside the box; the move buttons stay in view on the right */}
      <div className={cn(CODE_BOX, "overflow-x-auto")}>
        <ol aria-label={t("parsons.lines")} className="grid w-max min-w-full py-1">
          {order.map((line, pos) => {
            const mark = state === "checked" ? !wrong[pos] : undefined
            return (
              <li key={line} className={cn("flex items-center", mark === false && "bg-danger-bg")}>
                <span aria-hidden className={GUTTER}>
                  {pos + 1}
                </span>
                <span className="flex w-5 shrink-0 justify-center">
                  {mark !== undefined && (
                    <Mark
                      right={mark}
                      label={mark ? t("parsons.rightPlace") : t("parsons.wrongPlace")}
                    />
                  )}
                </span>
                <code className="flex-1 pr-3 whitespace-pre">{lines[line]?.code}</code>
                <span
                  className={cn(
                    "sticky right-0 flex shrink-0 gap-0.5 px-1",
                    mark === false ? "bg-danger-bg" : "bg-code"
                  )}
                >
                  <Button
                    ref={(el) => {
                      buttons.current.set(`${line}:up`, el)
                    }}
                    size="icon-xs"
                    variant="ghost"
                    className="max-md:size-11"
                    aria-label={t("parsons.moveUp", { n: pos + 1 })}
                    disabled={pos === 0}
                    onClick={() => move(pos, pos - 1)}
                  >
                    <ArrowUpIcon />
                  </Button>
                  <Button
                    ref={(el) => {
                      buttons.current.set(`${line}:down`, el)
                    }}
                    size="icon-xs"
                    variant="ghost"
                    className="max-md:size-11"
                    aria-label={t("parsons.moveDown", { n: pos + 1 })}
                    disabled={pos === last}
                    onClick={() => move(pos, pos + 1)}
                  >
                    <ArrowDownIcon />
                  </Button>
                </span>
              </li>
            )
          })}
        </ol>
      </div>
      <p aria-live="polite" className="sr-only">
        {moved}
      </p>
      <Status
        text={status}
        tone={state === "checked" ? (wrongCount ? "danger" : "ok") : undefined}
      />
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" className={PHONE_TARGET} onClick={() => setState("checked")}>
          <CheckIcon />
          {t("parsons.check")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className={PHONE_TARGET}
          onClick={() => {
            setOrder(lines.map((_, i) => i))
            setState("shown")
            setMoved("")
          }}
        >
          <EyeIcon />
          {t("parsons.showAnswer")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className={PHONE_TARGET}
          onClick={() => {
            setOrder(shuffledOrder(lines))
            setState("moving")
            setMoved("")
          }}
        >
          <RotateCcwIcon />
          {t("parsons.again")}
        </Button>
      </div>
    </div>
  )
}

// Level 2: the key lines hidden behind inputs

function FillLevel({ lines, hidden }: { lines: ParsonsLine[]; hidden: boolean }) {
  const { t } = useTranslation()
  const [typed, setTyped] = useState<Record<number, string>>({})
  /** Whether each key line was right at the last Check; cleared by typing */
  const [results, setResults] = useState<Record<number, boolean> | null>(null)
  const [shown, setShown] = useState(false)
  const keys = lines.flatMap((line, i) => (line.key ? [i] : []))
  const rightCount = results ? keys.filter((i) => results[i]).length : 0

  function check() {
    setResults(
      Object.fromEntries(keys.map((i) => [i, sameCode(typed[i] ?? "", lines[i]?.code ?? "")]))
    )
  }

  const status = results
    ? rightCount === keys.length
      ? t("parsons.fillRight")
      : t("parsons.fillResult", { count: rightCount, total: keys.length })
    : shown
      ? t("parsons.fillShown")
      : ""

  return (
    <form
      hidden={hidden}
      className="space-y-2.5"
      onSubmit={(event) => {
        event.preventDefault()
        check()
      }}
    >
      <p className="text-13 text-muted-foreground">{t("parsons.hint.fill")}</p>
      <div className={cn(CODE_BOX, "overflow-x-auto")}>
        <div className="w-max min-w-full py-1">
          {lines.map((line, i) => {
            if (!line.key)
              return (
                <div key={i} className="flex">
                  <span aria-hidden className={GUTTER}>
                    {i + 1}
                  </span>
                  <span className="w-5 shrink-0" />
                  <code className="flex-1 pr-3 whitespace-pre">{line.code}</code>
                </div>
              )
            const mark = results?.[i]
            return (
              <div key={i} className={cn(mark === false && "bg-danger-bg")}>
                <div className="flex items-center py-0.5">
                  <span aria-hidden className={GUTTER}>
                    {i + 1}
                  </span>
                  <span className="flex w-5 shrink-0 justify-center">
                    {mark !== undefined && (
                      <Mark right={mark} label={mark ? t("parsons.right") : t("parsons.wrong")} />
                    )}
                  </span>
                  <span aria-hidden className="whitespace-pre">
                    {indentOf(line.code)}
                  </span>
                  <input
                    type="text"
                    aria-label={t("parsons.lineInput", { n: i + 1 })}
                    aria-invalid={mark === false || undefined}
                    value={typed[i] ?? ""}
                    onChange={(event) => {
                      setTyped({ ...typed, [i]: event.target.value })
                      setResults(null)
                    }}
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    className="mr-3 h-7 w-0 min-w-[24ch] flex-1 rounded-sm border border-input bg-background px-1.5 font-mono text-13 text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive max-md:h-11"
                  />
                </div>
                {shown && (
                  <div className="flex pb-0.5">
                    <span className="w-14 shrink-0" />
                    <span className="sr-only">{t("parsons.answer")}</span>
                    <code className="flex-1 pr-3 whitespace-pre text-ok">{line.code}</code>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <Status
        text={status}
        tone={results ? (rightCount === keys.length ? "ok" : "danger") : undefined}
      />
      <div className="flex flex-wrap gap-1.5">
        <Button type="submit" size="sm" className={PHONE_TARGET}>
          <CheckIcon />
          {t("parsons.check")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className={PHONE_TARGET}
          onClick={() => setShown(true)}
        >
          <EyeIcon />
          {t("parsons.showAnswer")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className={PHONE_TARGET}
          onClick={() => {
            setTyped({})
            setResults(null)
            setShown(false)
          }}
        >
          <RotateCcwIcon />
          {t("parsons.again")}
        </Button>
      </div>
    </form>
  )
}

// Level 3: the whole snippet from memory, then a line diff against the original

function WriteLevel({ lines, hidden }: { lines: ParsonsLine[]; hidden: boolean }) {
  const { t } = useTranslation()
  const inputId = useId()
  const [text, setText] = useState("")
  /** The text as it was at the last Compare */
  const [compared, setCompared] = useState<string | null>(null)
  const diff = useMemo(() => {
    if (compared === null) return null
    const ops = diffLines(
      compared,
      lines.map((line) => line.code)
    )
    const count = (kind: DiffOp["kind"]) => ops.filter((op) => op.kind === kind).length
    return {
      rows: sideBySide(ops),
      same: count("same"),
      missing: count("missing"),
      extra: count("extra"),
    }
  }, [compared, lines])

  return (
    <div hidden={hidden} className="space-y-2.5">
      <p className="text-13 text-muted-foreground">{t("parsons.hint.write")}</p>
      <div className="space-y-1">
        <label htmlFor={inputId} className={cn(LABEL, "block")}>
          {t("parsons.yourCode")}
        </label>
        <textarea
          id={inputId}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={Math.max(6, lines.length + 1)}
          wrap="off"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className={cn(
            CODE_BOX,
            "block w-full resize-y overflow-x-auto border-input px-3 py-2 outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring"
          )}
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" className={PHONE_TARGET} onClick={() => setCompared(text)}>
          {t("parsons.compare")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className={PHONE_TARGET}
          onClick={() => {
            setText("")
            setCompared(null)
          }}
        >
          <RotateCcwIcon />
          {t("parsons.again")}
        </Button>
      </div>
      {diff && (
        <div className="space-y-1.5">
          <p aria-live="polite" className="text-13">
            {diff.missing || diff.extra
              ? t("parsons.diffSummary", {
                  same: diff.same,
                  missing: diff.missing,
                  extra: diff.extra,
                })
              : t("parsons.diffAllSame", { count: diff.same })}
          </p>
          <div className={cn(CODE_BOX, "overflow-hidden")}>
            {/* Side by side from sm up; on phones one column, each line once */}
            <div aria-hidden className="grid grid-cols-2 border-b bg-code-bar max-sm:hidden">
              <span className={cn(LABEL, "px-2 py-1")}>{t("parsons.yourCode")}</span>
              <span className={cn(LABEL, "border-l px-2 py-1")}>{t("parsons.original")}</span>
            </div>
            <ul aria-label={t("parsons.diffLabel")} className="py-1">
              {diff.rows.map((row, i) => (
                <li key={i} className="grid sm:grid-cols-2">
                  <DiffCell
                    text={row.user}
                    kind={row.same ? "same" : "extra"}
                    // A matching line is read out once, from the original's side
                    duplicate={row.same}
                  />
                  <DiffCell
                    text={row.original}
                    kind={row.same ? "same" : "missing"}
                    className="sm:border-l"
                  />
                </li>
              ))}
            </ul>
          </div>
          <p className="text-12 text-muted-foreground">{t("parsons.selfGrade")}</p>
        </div>
      )}
    </div>
  )
}

function DiffCell({
  text,
  kind,
  duplicate,
  className,
}: {
  text: string | undefined
  kind: "same" | "missing" | "extra"
  duplicate?: boolean
  className?: string
}) {
  const { t } = useTranslation()
  if (text === undefined) return <div aria-hidden className={cn("max-sm:hidden", className)} />
  return (
    <div
      aria-hidden={duplicate || undefined}
      className={cn(
        "flex min-w-0 gap-1.5 px-2",
        kind === "missing" && "bg-danger-bg",
        kind === "extra" && "bg-warn-bg",
        duplicate && "max-sm:hidden",
        className
      )}
    >
      <span
        aria-hidden
        className={cn(
          "w-3 shrink-0 text-center select-none",
          kind === "missing" && "text-destructive",
          kind === "extra" && "text-warn"
        )}
      >
        {kind === "missing" ? "−" : kind === "extra" ? "+" : ""}
      </span>
      <span className="sr-only">{t(`parsons.diff.${kind}`)}</span>
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre">{text}</code>
    </div>
  )
}
