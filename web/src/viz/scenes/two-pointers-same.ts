import type { Predict, Scene, Tone, View } from "../types"
import { L, checkInts, distinct, formatInts, list, opt, parseInts } from "./helpers"

const CODE_VI = `int removeDuplicates(int[] a) {
    if (a.length == 0) return 0;
    int write = 1;                        // a[0] luôn được giữ
    for (int read = 1; read < a.length; read++) {
        if (a[read] != a[write - 1]) {    // khác số giữ cuối cùng
            a[write] = a[read];           // ghi vào chỗ trống kế tiếp
            write++;
        }
    }
    return write;                         // a[0..write-1] là kết quả
}`

const CODE_EN = `int removeDuplicates(int[] a) {
    if (a.length == 0) return 0;
    int write = 1;                        // a[0] is always kept
    for (int read = 1; read < a.length; read++) {
        if (a[read] != a[write - 1]) {    // differs from the last kept
            a[write] = a[read];           // write it in the next free slot
            write++;
        }
    }
    return write;                         // a[0..write-1] is the result
}`

/** Remove Duplicates from Sorted Array, in-place: read walks ahead, write marks the next free slot */
export const twoPointersSame: Scene<number[]> = {
  id: "two-pointers-same",
  title: L(
    "Two Pointers (Same Direction): xoá duplicate in-place",
    "Two Pointers (same direction): remove duplicates in-place"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "1, 1, 2, 3, 3",
    hint: L(
      "các số nguyên **sorted** tăng dần, có thể lặp: `1, 1, 2, 3, 3`",
      "whole numbers **sorted** ascending, repeats allowed: `1, 1, 2, 3, 3`"
    ),
    parse: parseInts,
    validate: (a) => checkInts(a, { maxLength: 12, min: -99, max: 99, sorted: true }),
    format: formatInts,
  },
  trace(input, t) {
    const a = [...input]
    const n = a.length
    let write = 1
    let askedSkip = false
    let askedWrite = false

    const draw = (read: number, tones: Record<number, Tone> = {}, dim: number[] = []): View[] => [
      {
        kind: "array",
        id: "a",
        label: "a",
        values: a,
        pointers: [
          { name: "read", index: read },
          { name: "write", index: write, side: "below", tone: "ok" },
        ],
        ranges: [{ from: 0, to: write - 1, tone: "ok" }],
        tones,
        dim,
      },
      {
        kind: "vars",
        id: "vars",
        vars: [
          { name: "read", value: read < 0 ? "-" : read },
          { name: "write", value: write },
        ],
      },
    ]

    t.frame({
      say: L(
        `\`a[0] = ${a[0]}\` luôn được giữ (khung xanh). \`write = 1\`: chỗ ghi số giữ kế tiếp.`,
        `\`a[0] = ${a[0]}\` is always kept (the green box). \`write = 1\`: where the next kept number goes.`
      ),
      lines: [2, 3],
      views: draw(-1),
    })

    for (let read = 1; read < n; read++) {
      const value = a[read]!
      const kept = a[write - 1]!
      const same = value === kept
      let predict: Predict | undefined
      if (same && !askedSkip) {
        askedSkip = true
        predict = {
          ask: L(
            `\`a[read] = ${value}\` bằng số giữ cuối \`a[write - 1] = ${kept}\`. \`write\` làm gì?`,
            `\`a[read] = ${value}\` equals the last kept \`a[write - 1] = ${kept}\`. What does \`write\` do?`
          ),
          options: [
            opt("inc", L("Tăng 1", "Goes up by 1")),
            opt("stay", L("Đứng yên: không ghi gì", "Stays: nothing is written")),
          ],
          answer: "stay",
          why: L(
            "Duplicate không được giữ, nên không ghi gì và `write` vẫn chỉ vào chỗ trống. Chỉ `read` đi tiếp.",
            "A duplicate is not kept, so nothing is written and `write` still points at the free slot. Only `read` moves on."
          ),
        }
      } else if (!same && read !== write && !askedWrite) {
        askedWrite = true
        predict = {
          ask: L(
            `\`${value}\` là số mới. Ghi nó vào index nào?`,
            `\`${value}\` is a new number. Which index gets it?`
          ),
          options: distinct(
            [write, read, write - 1].sort((x, y) => x - y).map((i) => opt(i, `index ${i}`))
          ),
          answer: String(write),
          why: L(
            `\`write\` luôn chỉ vào chỗ trống ngay sau phần đã giữ: ghi vào \`a[${write}]\`, rồi \`write++\`. Ghi vào \`a[read]\` thì số không dời về phía trước.`,
            `\`write\` always points at the free slot right after the kept part: write into \`a[${write}]\`, then \`write++\`. Writing into \`a[read]\` would not move the number forward.`
          ),
        }
      }
      t.frame({
        say: predict
          ? L(
              `\`read = ${read}\`: so \`a[read] = ${value}\` với số giữ cuối \`a[write - 1] = ${kept}\`.`,
              `\`read = ${read}\`: compare \`a[read] = ${value}\` with the last kept \`a[write - 1] = ${kept}\`.`
            )
          : L(
              `\`read = ${read}\`: so \`a[read] = ${value}\` với số giữ cuối \`a[write - 1] = ${kept}\`. ` +
                (same ? "Bằng nhau: duplicate, bỏ qua." : "Khác nhau: số mới."),
              `\`read = ${read}\`: compare \`a[read] = ${value}\` with the last kept \`a[write - 1] = ${kept}\`. ` +
                (same ? "Equal: a duplicate, skip it." : "Different: a new number.")
            ),
        lines: [4, 5],
        views: draw(read, { [read]: same ? "warn" : "link", [write - 1]: "link" }),
        predict,
      })
      if (same) {
        // The question hid the outcome: show it before moving on
        if (predict) {
          t.frame({
            say: L(
              `Bằng nhau: duplicate, bỏ qua. \`write\` đứng yên ở ${write}, chỉ \`read\` đi tiếp.`,
              `Equal: a duplicate, skip it. \`write\` stays at ${write}, only \`read\` moves on.`
            ),
            lines: [5],
            views: draw(read, { [read]: "warn" }),
          })
        }
        continue
      }
      a[write] = value
      write++
      t.frame({
        say: L(
          `Ghi ${value} vào \`a[${write - 1}]\`, \`write = ${write}\`.`,
          `Write ${value} into \`a[${write - 1}]\`, \`write = ${write}\`.`
        ),
        lines: [6, 7],
        views: draw(read, { [write - 1]: "ok" }),
      })
    }

    t.frame({
      say: L(
        `Hết array. \`write = ${write}\`: ${write} số đầu [${list(a.slice(0, write))}] là kết quả; phần sau không còn quan trọng.`,
        `End of the array. \`write = ${write}\`: the first ${write} numbers [${list(a.slice(0, write))}] are the result; the rest no longer matters.`
      ),
      lines: [10],
      views: draw(
        n,
        {},
        Array.from({ length: n - write }, (_, i) => write + i)
      ),
    })
  },
}
