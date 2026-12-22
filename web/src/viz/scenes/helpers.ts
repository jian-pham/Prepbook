import type { Localized, Predict } from "../types"

/** Vietnamese and English text of a caption, question or reason */
export const L = (vi: string, en: string): Localized => ({ vi, en })

/** A predict option whose label reads the same in both languages ("index 2", "7") */
export const opt = (value: string | number, label?: Localized): Predict["options"][number] => ({
  value: String(value),
  label: label ?? String(value),
})

/** Options with duplicate values dropped (a distractor that equals the answer), first kept */
export function distinct(options: Predict["options"]): Predict["options"] {
  const seen = new Set<string>()
  return options.filter((o) => !seen.has(o.value) && seen.add(o.value))
}

/** A number list typed as "1, 2, 3", "1 2 3" or "[1, 2, 3]"; null when any part is not an integer */
export function parseInts(text: string): number[] | null {
  const body = text
    .trim()
    .replace(/^\[(.*)\]$/s, "$1")
    .trim()
  if (!body) return null
  const parts = body.split(/[\s,;]+/).filter(Boolean)
  if (!parts.every((part) => /^-?\d{1,6}$/.test(part))) return null
  return parts.map(Number)
}

export const formatInts = (values: number[]) => values.join(", ")

export const INTS_HINT = L(
  "các số nguyên, cách nhau bằng dấu phẩy: `1, 2, 4`",
  "whole numbers separated by commas: `1, 2, 4`"
)

interface IntRules {
  minLength?: number
  maxLength: number
  min: number
  max: number
  sorted?: boolean
}

/** The checks every number-list input shares; the reason, or null when the list is fine */
export function checkInts(values: number[], rules: IntRules): Localized | null {
  const minLength = rules.minLength ?? 1
  if (values.length < minLength) {
    return L(`Cần ít nhất ${minLength} số.`, `Needs at least ${minLength} numbers.`)
  }
  if (values.length > rules.maxLength) {
    return L(
      `Tối đa ${rules.maxLength} số, để animation còn dễ theo dõi.`,
      `At most ${rules.maxLength} numbers, so the animation stays easy to follow.`
    )
  }
  if (values.some((v) => v < rules.min || v > rules.max)) {
    return L(
      `Mỗi số phải từ ${rules.min} đến ${rules.max}.`,
      `Each number must be from ${rules.min} to ${rules.max}.`
    )
  }
  if (rules.sorted && values.some((v, i) => i > 0 && v < values[i - 1]!)) {
    return L(
      "Array phải sorted (không giảm), vì pattern này dựa vào thứ tự đó.",
      "The array must be sorted (non-decreasing): the pattern relies on that order."
    )
  }
  return null
}

/** Rows typed as "S..#./##.#." or "1 2 3 / 4 5 6": split on "/", "|" or line breaks */
export const splitRows = (text: string) =>
  text
    .split(/[/|\n]/)
    .map((row) => row.trim())
    .filter(Boolean)

/** "[0..2]", the way the lessons write a window */
export const span = (from: number, to: number) => `[${from}..${to}]`

/** Values joined for a caption: "1, 2, 4" */
export const list = (values: (string | number)[]) => values.join(", ")
