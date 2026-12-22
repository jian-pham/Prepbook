import type { Content } from "@/content/load"
import { localize } from "@/content/localize"
import type { Lang } from "@/i18n/languages"
import { problemIdFor } from "@/notebook/ids"
import type { Pattern } from "@/notebook/schema"

// What data/ says about a pattern's variants (sub-types): which ones it has and which variant
// each of its problems trains. The level (logic.ts) and the learning path (lesson.ts) read it
// through the `samples` argument, which every screen already passes along. Which variant a
// problem sits under, with the user's choice on top, is decided in logic.ts.

export interface VariantRef {
  id: string
  /** Counts towards "Got it" (`core` in data/, default true) */
  core: boolean
}

export interface VariantLookups {
  /** The variants of the item the pattern was made from, in teaching order; [] for none */
  variants(pattern: Pattern): readonly VariantRef[]
  /**
   * The problems data/ lists for that item, in data/'s order: problem id -> the variant data/
   * gives it (undefined: none, or one the item does not have)
   */
  dataProblems(pattern: Pattern): ReadonlyMap<string, string | undefined>
}

interface ItemVariants {
  variants: VariantRef[]
  problems: Map<string, string | undefined>
}

const NONE: ItemVariants = { variants: [], problems: new Map() }

export const NO_VARIANTS: VariantLookups = {
  variants: () => NONE.variants,
  dataProblems: () => NONE.problems,
}

/** A variant as the screens name it */
export interface VariantChoice extends VariantRef {
  title: string
}

/** The variants of the item the pattern was made from, in teaching order, with their titles */
export function patternVariants(content: Content, pattern: Pattern, lang: Lang): VariantChoice[] {
  const item = pattern.sourceId ? content.items.get(pattern.sourceId)?.item : undefined
  return (item?.variants ?? []).map((v) => ({
    id: v.id,
    core: v.core !== false,
    title: localize(v.title, lang),
  }))
}

const cache = new WeakMap<Content, VariantLookups>()

export function variantLookups(content: Content): VariantLookups {
  const cached = cache.get(content)
  if (cached) return cached
  const byItem = new Map<string, ItemVariants>()
  const of = (pattern: Pattern): ItemVariants => {
    const item = pattern.sourceId ? content.items.get(pattern.sourceId)?.item : undefined
    if (!item) return NONE
    let found = byItem.get(item.id)
    if (!found) {
      const variants = (item.variants ?? []).map((v) => ({ id: v.id, core: v.core !== false }))
      const ids = new Set(variants.map((v) => v.id))
      const problems = new Map<string, string | undefined>()
      for (const p of item.problems ?? []) {
        const id = problemIdFor(p.url)
        if (!problems.has(id))
          problems.set(id, p.variant && ids.has(p.variant) ? p.variant : undefined)
      }
      byItem.set(item.id, (found = { variants, problems }))
    }
    return found
  }
  const lookups: VariantLookups = {
    variants: (pattern) => of(pattern).variants,
    dataProblems: (pattern) => of(pattern).problems,
  }
  cache.set(content, lookups)
  return lookups
}
