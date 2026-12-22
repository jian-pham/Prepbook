import { useMemo } from "react"
import {
  columnFacetingFeature,
  columnFilteringFeature,
  createColumnHelper,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createSortedRowModel,
  functionalUpdate,
  metaHelper,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type Column,
  type ColumnFiltersState,
  type FilterFn,
  type SortFn,
  type SortingState,
  type Updater,
} from "@tanstack/react-table"
import type { ParseKeys, TFunction } from "i18next"
import { useTranslation } from "react-i18next"
import { LevelBadgeForProblemLevel, OutcomeTag } from "@/components/common/badges"
import { platformKey, sourceOf } from "@/content/problems"
import { useNow } from "@/lib/clock"
import { dueText, formatDate, formatShortDate } from "@/lib/time"
import { cn } from "@/lib/utils"
import { useContent } from "@/content/context"
import { useLang, useNotebook, useSamples } from "@/notebook/hooks"
import {
  attemptsOf,
  getLive,
  isDue,
  problemSchedule,
  problemVariant,
  problemsOf,
} from "@/notebook/logic"
import type { Attempt, Outcome, Problem } from "@/notebook/schema"
import { patternVariants, type VariantChoice } from "@/notebook/variants"
import { href } from "@/state/router"
import { uiActions, useUiStore } from "@/state/ui"

// A pattern's problem table: its columns, how each one sorts, and the platform, level, status
// and variant filters. The problem page's previous / next arrows read the same table, so
// "next" is always the row below. The Variant column shows only on a pattern with variants.

export interface ProblemRow {
  problem: Problem
  attempts: Attempt[]
  last: Attempt | null
  dueAt: string | null
  /** The variant it sits under in this pattern, with its place in teaching order */
  variant: (VariantChoice & { order: number }) | undefined
}

interface TableMeta {
  /** The pattern's variants in teaching order; [] when it has none */
  variants: VariantChoice[]
}

interface ColumnMeta {
  label: ParseKeys
  /** Numbers line up on the right, header included */
  align?: "end"
  /** Classes for the column's cells */
  className?: string
  /**
   * Fixed width, so sorting and filtering never move the columns. Wider on phones, where
   * the funnel is a 44px target. The problem column has none: it takes what is left.
   */
  width?: string
}

const features = tableFeatures({
  columnFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  // Facets: how many rows each filter choice would keep, given the other column's filter
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  columnMeta: metaHelper<ColumnMeta>(),
  tableMeta: metaHelper<TableMeta>(),
})

export type ProblemColumn = Column<typeof features, ProblemRow, unknown>
export type ProblemTable = ReturnType<typeof useProblemTable>

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" })
const byText: SortFn<typeof features, ProblemRow> = (a, b, id) =>
  collator.compare(a.getValue<string>(id), b.getValue<string>(id))
const byNumber: SortFn<typeof features, ProblemRow> = (a, b, id) =>
  a.getValue<number>(id) - b.getValue<number>(id)

const LEVEL_RANK: Record<string, number> = { easy: 0, medium: 1, hard: 2 }
/** Ascending: not done first, then from the weakest latest attempt to the strongest */
const STATUS_RANK: Record<Outcome | "todo", number> = { todo: 0, solution: 1, hint: 2, alone: 3 }

const levelRank = (level: string) => (level ? (LEVEL_RANK[level.toLowerCase()] ?? 3) : undefined)
const time = (iso: string | null | undefined) => (iso ? Date.parse(iso) : undefined)

/** Filter keys. Levels from the old roadmap are capitalised ("Medium"); no level is "none" */
export const levelKey = (level: string) => (level ? level.toLowerCase() : "none")
export const LEVEL_KEYS = ["easy", "medium", "hard"]
export const STATUS_KEYS = ["todo", "alone", "hint", "solution"] as const

/** Filter choices in menu order: easy, medium, hard, other levels A-Z, then no level */
export const orderLevelKeys = (keys: Iterable<string>) => {
  const present = new Set(keys)
  const others = [...present].filter((k) => k !== "none" && !LEVEL_KEYS.includes(k)).sort()
  return [...LEVEL_KEYS, ...others, "none"].filter((k) => present.has(k))
}

/** Filter choices in menu order: platforms A-Z, then "none" */
export const orderPlatformKeys = (keys: Iterable<string>) => {
  const present = [...new Set(keys)]
  return [...present.filter((k) => k !== "none").sort(collator.compare), "none"].filter((k) =>
    present.includes(k)
  )
}

const variantsOf = (table: ProblemTable) => table.options.meta?.variants ?? []

/** Filter choices in menu order: the pattern's variants in teaching order, then "none" */
export const orderVariantKeys = (table: ProblemTable, keys: Iterable<string>) => {
  const present = new Set(keys)
  return [...variantsOf(table).map((v) => v.id), "none"].filter((k) => present.has(k))
}

/** A variant filter choice as the menu shows it */
export const variantLabel = (table: ProblemTable, key: string, t: TFunction) =>
  variantsOf(table).find((v) => v.id === key)?.title ?? t("variant.none")

/**
 * The table's least width: every fixed column plus room for the problem's name; past it, the
 * table scrolls sideways in its box
 */
export const tableMinWidth = (table: ProblemTable) =>
  variantsOf(table).length ? "min-w-221 max-md:min-w-246" : "min-w-189 max-md:min-w-210"

/**
 * Keeps a row whose key is one of the chosen ones. The key is the column's getUniqueValues,
 * which the facet counts read too: the filter and its counts cannot disagree.
 */
const inKeys: FilterFn<typeof features, ProblemRow> = Object.assign(
  (row: { getUniqueValues: <T>(id: string) => T[] }, id: string, keys: unknown) =>
    Array.isArray(keys) && keys.includes(row.getUniqueValues<string>(id)[0]),
  { autoRemove: (keys: unknown) => !Array.isArray(keys) || keys.length === 0 }
)

function TitleCell({ problem }: { problem: Problem }) {
  const { t } = useTranslation()
  return (
    <>
      <a href={href.problem(problem.id)} className="font-medium">
        {problem.title}
      </a>
      {problem.patternIds.length > 1 && (
        <span className="ml-1.5 font-mono text-11 text-faint">
          {t("problem.inPatterns", { count: problem.patternIds.length })}
        </span>
      )}
    </>
  )
}

function StatusCell({ last }: { last: Attempt | null }) {
  const { t } = useTranslation()
  return (
    <>
      {/* Wraps rather than spill into the next column if a label is too long */}
      <OutcomeTag outcome={last?.outcome ?? "todo"} className="max-w-full whitespace-normal" />
      {last?.imported && <span className="ml-1 text-11 text-faint">{t("attempt.imported")}</span>}
    </>
  )
}

/** Day and month only when it is this year: keeps the column narrow */
function LastCell({ last }: { last: Attempt | null }) {
  const lang = useLang()
  const now = useNow()
  if (!last) return "—"
  const thisYear = new Date(last.at).getFullYear() === new Date(now).getFullYear()
  const full = formatDate(last.at, lang)
  return <span title={full}>{thisYear ? formatShortDate(last.at, lang) : full}</span>
}

function RedoCell({ row }: { row: ProblemRow }) {
  const { t } = useTranslation()
  const now = useNow()
  if (!row.last) return "—"
  return (
    <span className={cn(isDue(row.dueAt, now) && "font-semibold text-warn")}>
      {dueText(row.dueAt, t, now)}
    </span>
  )
}

const MONO = "font-mono text-12 text-muted-foreground"
const helper = createColumnHelper<typeof features, ProblemRow>()

const titleColumn = helper.accessor((r) => r.problem.title, {
  id: "title",
  sortFn: byText,
  enableColumnFilter: false,
  meta: { label: "problem.colProblem", className: "wrap-break-word" },
  cell: ({ row }) => <TitleCell problem={row.original.problem} />,
})

/** Sorts in teaching order; a problem under no variant goes last */
const variantColumn = helper.accessor((r) => r.variant?.order, {
  id: "variant",
  sortFn: byNumber,
  sortUndefined: "last",
  getUniqueValues: (r) => [r.variant?.id ?? "none"],
  filterFn: inKeys,
  meta: {
    label: "variant.column",
    className: "text-13 text-muted-foreground wrap-break-word",
    width: "w-32 max-md:w-36",
  },
  cell: ({ row }) => row.original.variant?.title ?? "—",
})

// Empty values (no level, never tried) go last in both directions; ties keep the order added
export const problemColumns = helper.columns([
  titleColumn,
  helper.accessor((r) => sourceOf(r.problem.url) || undefined, {
    id: "platform",
    sortFn: byText,
    sortUndefined: "last",
    getUniqueValues: (r) => [platformKey(r.problem.url)],
    filterFn: inKeys,
    meta: {
      label: "problem.colPlatform",
      className: "text-13 text-muted-foreground wrap-break-word",
      width: "w-27 max-md:w-32",
    },
    cell: ({ getValue }) => getValue<string | undefined>() ?? "—",
  }),
  helper.accessor((r) => levelRank(r.problem.level), {
    id: "level",
    sortFn: byNumber,
    sortUndefined: "last",
    getUniqueValues: (r) => [levelKey(r.problem.level)],
    filterFn: inKeys,
    meta: { label: "problem.colLevel", width: "w-21 max-md:w-26" },
    cell: ({ row }) => <LevelBadgeForProblemLevel level={row.original.problem.level} />,
  }),
  helper.accessor((r) => STATUS_RANK[r.last?.outcome ?? "todo"], {
    id: "status",
    sortFn: byNumber,
    getUniqueValues: (r) => [r.last?.outcome ?? "todo"],
    filterFn: inKeys,
    meta: { label: "problem.colStatus", width: "w-30 max-md:w-35" },
    cell: ({ row }) => <StatusCell last={row.original.last} />,
  }),
  helper.accessor((r) => r.attempts.length, {
    id: "attempts",
    sortFn: byNumber,
    enableColumnFilter: false,
    meta: { label: "problem.colAttempts", align: "end", className: MONO, width: "w-21" },
    cell: ({ getValue }) => getValue(),
  }),
  helper.accessor((r) => time(r.last?.at), {
    id: "last",
    sortFn: byNumber,
    enableColumnFilter: false,
    sortUndefined: "last",
    meta: { label: "problem.colLast", className: cn(MONO, "whitespace-nowrap"), width: "w-22" },
    cell: ({ row }) => <LastCell last={row.original.last} />,
  }),
  helper.accessor((r) => time(r.dueAt), {
    id: "redo",
    sortFn: byNumber,
    enableColumnFilter: false,
    sortUndefined: "last",
    meta: { label: "problem.colRedo", className: MONO, width: "w-31" },
    cell: ({ row }) => <RedoCell row={row.original} />,
  }),
])

/** A pattern with variants: the Variant column comes right after the problem's name */
const variantColumns = helper.columns([titleColumn, variantColumn, ...problemColumns.slice(1)])

const COLUMN_IDS = new Set(problemColumns.map((c) => c.id))
const VARIANT_COLUMN_IDS = new Set(variantColumns.map((c) => c.id))
const rowId = (row: ProblemRow) => row.problem.id
const NO_VARIANTS: VariantChoice[] = []

function setSorting(updater: Updater<SortingState>) {
  uiActions.setProblemSort(functionalUpdate(updater, useUiStore.getState().problemSort))
}

function setFilters(updater: Updater<ColumnFiltersState>) {
  uiActions.setProblemFilters(functionalUpdate(updater, useUiStore.getState().problemFilters))
}

const NO_FILTERS: ColumnFiltersState = []

/**
 * The problem table of a pattern, sorted as the user last chose (one sort for every pattern,
 * remembered on this device). A header click sorts ascending, then descending, then goes back
 * to the order the problems were added in. The filters are shared by every pattern too, but
 * last only until the app is closed; a variant filter applies only to the variants the
 * pattern has. `filtered: false` gives every row, still sorted.
 */
export function useProblemTable(patternId: string, { filtered = true } = {}) {
  const nb = useNotebook()
  const content = useContent()
  const lang = useLang()
  const samples = useSamples()
  const savedSort = useUiStore((s) => s.problemSort)
  const savedFilters = useUiStore((s) => s.problemFilters)
  const pattern = getLive(nb.patterns, patternId)
  const variants = useMemo(
    () => (pattern ? patternVariants(content, pattern, lang) : NO_VARIANTS),
    [content, pattern, lang]
  )
  const columnIds = variants.length ? VARIANT_COLUMN_IDS : COLUMN_IDS
  const sorting = useMemo(
    () => savedSort.filter((s) => columnIds.has(s.id)),
    [savedSort, columnIds]
  )
  const columnFilters = useMemo(() => {
    if (!filtered) return NO_FILTERS
    const keys = new Set([...variants.map((v) => v.id), "none"])
    return savedFilters.flatMap((f) => {
      if (!columnIds.has(f.id)) return []
      if (f.id !== "variant" || !Array.isArray(f.value)) return [f]
      // Chosen on another pattern: only the variants this one has
      const value = (f.value as string[]).filter((k) => keys.has(k))
      return value.length ? [{ ...f, value }] : []
    })
  }, [filtered, savedFilters, columnIds, variants])
  const data = useMemo(
    () =>
      problemsOf(nb, patternId).map((problem): ProblemRow => {
        const attempts = attemptsOf(nb, problem.id)
        const id = pattern && problemVariant(nb, problem.id, pattern, samples)
        const order = variants.findIndex((v) => v.id === id)
        const variant = order >= 0 ? { ...variants[order]!, order } : undefined
        return { problem, attempts, ...problemSchedule(attempts), variant }
      }),
    [nb, patternId, pattern, samples, variants]
  )
  const meta = useMemo(() => ({ variants }), [variants])
  return useTable({
    features,
    columns: variants.length ? variantColumns : problemColumns,
    data,
    getRowId: rowId,
    state: { sorting, columnFilters },
    meta,
    onSortingChange: setSorting,
    onColumnFiltersChange: setFilters,
    sortDescFirst: false,
    enableMultiSort: false,
  })
}
