import type { Predict, Scene, Tone, View } from "../types"
import { INTS_HINT, L, checkInts, formatInts, list, opt, parseInts } from "./helpers"

const CODE_VI = `int lengthOfLIS(int[] a) {                  // O(n log n)
    int[] tails = new int[a.length];        // tails[k]: đuôi nhỏ nhất của dãy tăng dài k + 1
    int size = 0;                           // số ô đã dùng
    for (int x : a) {
        int lo = 0, hi = size;              // index đầu tiên có tails[i] >= x
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (tails[mid] < x) lo = mid + 1; else hi = mid;
        }
        tails[lo] = x;                      // thay, hoặc nối vào cuối
        if (lo == size) size++;
    }
    return size;
}`

const CODE_EN = `int lengthOfLIS(int[] a) {                  // O(n log n)
    int[] tails = new int[a.length];        // tails[k]: smallest tail of an increasing run of length k + 1
    int size = 0;                           // cells in use
    for (int x : a) {
        int lo = 0, hi = size;              // first index with tails[i] >= x
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (tails[mid] < x) lo = mid + 1; else hi = mid;
        }
        tails[lo] = x;                      // replace, or append at the end
        if (lo == size) size++;
    }
    return size;
}`

/** LIS in O(n log n): tails keeps the smallest end of each length, binary search finds the slot */
export const dpLis: Scene<number[]> = {
  id: "dp-lis",
  title: L("LIS: mảng tails và Binary Search", "LIS: the tails array and Binary Search"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "10 9 2 5 3 7 101 18",
    hint: INTS_HINT,
    parse: parseInts,
    validate: (a) => checkInts(a, { maxLength: 10, min: -999, max: 999 }),
    format: formatInts,
  },
  trace(a, t) {
    const tails: number[] = []
    let askedReplace = false
    const firstReplace = (() => {
      // The element worth asking about: one that replaces a tail past index 0, else any replace
      const sim: number[] = []
      let any = -1
      for (const [k, x] of a.entries()) {
        const lo = sim.findIndex((v) => v >= x)
        if (lo >= 0) {
          if (lo >= 1) return k
          if (any < 0) any = k
          sim[lo] = x
        } else sim.push(x)
      }
      return any
    })()

    const draw = (
      k: number | null,
      search?: { lo: number; hi: number; mid?: number },
      tones: Record<number, Tone> = {}
    ): View[] => [
      {
        kind: "array",
        id: "a",
        label: "a",
        values: a,
        pointers: k === null ? [] : [{ name: "x", index: k }],
        dim: k === null ? [] : Array.from({ length: k }, (_, i) => i),
      },
      {
        kind: "array",
        id: "tails",
        label: L(
          "tails, ô k: đuôi nhỏ nhất của một dãy tăng dài k + 1",
          "tails, cell k: the smallest tail of an increasing run of length k + 1"
        ),
        values: tails,
        end: true,
        pointers: search
          ? [
              { name: "mid", index: search.mid ?? -1 },
              { name: "lo", index: search.lo, side: "below" },
              { name: "hi", index: search.hi, side: "below" },
            ]
          : [],
        ranges: search ? [{ from: search.lo, to: search.hi }] : [],
        tones,
      },
      {
        kind: "vars",
        id: "vars",
        vars: [
          { name: "x", value: k === null ? "-" : a[k]! },
          { name: "size", value: tails.length },
        ],
      },
    ]

    t.frame({
      say: L(
        "`tails` rỗng, `size = 0`. Mỗi số x tìm ô đầu tiên trong tails có giá trị ≥ x.",
        "`tails` is empty, `size = 0`. Each number x looks for the first cell of tails holding a value ≥ x."
      ),
      lines: [2, 3],
      views: draw(null),
    })

    for (const [k, x] of a.entries()) {
      let lo = 0
      let hi = tails.length
      let predict: Predict | undefined
      if (!askedReplace && k === firstReplace) {
        askedReplace = true
        const slot = tails.findIndex((v) => v >= x)
        predict = {
          ask: L(
            `\`x = ${x}\`, \`tails = [${list(tails)}]\`. Sau bước này, x nằm ở đâu?`,
            `\`x = ${x}\`, \`tails = [${list(tails)}]\`. Where does x end up after this step?`
          ),
          options: [
            opt("append", L("Nối vào cuối tails", "Appended to the end of tails")),
            opt(
              "replace",
              L(
                `Thay \`tails[${slot}] = ${tails[slot]}\``,
                `Replacing \`tails[${slot}] = ${tails[slot]}\``
              )
            ),
            opt("skip", L("Bị bỏ qua", "Skipped")),
          ],
          answer: "replace",
          why: L(
            `${x} không nối dài được dãy dài nhất (đuôi ${tails.at(-1)} ≥ ${x}), nhưng nó là đuôi nhỏ hơn cho dãy dài ${slot + 1}: thay \`tails[${slot}]\`. Đuôi càng nhỏ, số sau càng dễ nối vào. Bỏ qua ${x} là mất cơ hội đó.`,
            `${x} cannot extend the longest run (its tail ${tails.at(-1)} ≥ ${x}), but it is a smaller tail for length ${slot + 1}: replace \`tails[${slot}]\`. The smaller the tail, the easier later numbers join. Skipping ${x} throws that chance away.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`x = ${x}\`: tìm trong \`tails[0..${hi})\`, \`lo = 0\`, \`hi = size = ${hi}\`.`,
          `\`x = ${x}\`: search \`tails[0..${hi})\`, \`lo = 0\`, \`hi = size = ${hi}\`.`
        ),
        lines: [4, 5],
        views: draw(k, { lo, hi }),
        predict,
      })
      while (lo < hi) {
        const mid = (lo + hi) >>> 1
        const less = tails[mid]! < x
        if (less) lo = mid + 1
        else hi = mid
        t.frame({
          say: less
            ? L(
                `\`mid = ${mid}\`: \`tails[${mid}] = ${tails[mid]} < ${x}\`, ô cần tìm ở bên phải: \`lo = ${lo}\`.`,
                `\`mid = ${mid}\`: \`tails[${mid}] = ${tails[mid]} < ${x}\`, the slot is to the right: \`lo = ${lo}\`.`
              )
            : L(
                `\`mid = ${mid}\`: \`tails[${mid}] = ${tails[mid]} ≥ ${x}\`, mid có thể là ô cần tìm: \`hi = ${hi}\`.`,
                `\`mid = ${mid}\`: \`tails[${mid}] = ${tails[mid]} ≥ ${x}\`, mid may be the slot: \`hi = ${hi}\`.`
              ),
          lines: [6, 7, 8],
          views: draw(k, { lo, hi, mid }, { [mid]: less ? "neutral" : "warn" }),
        })
      }
      const append = lo === tails.length
      const old = tails[lo]
      tails[lo] = x
      t.frame({
        say: append
          ? L(
              `\`lo = size = ${lo}\`: mọi đuôi đều < ${x}. Nối ${x} vào cuối, \`size = ${tails.length}\`: có dãy tăng dài ${tails.length}.`,
              `\`lo = size = ${lo}\`: every tail is < ${x}. Append ${x}, \`size = ${tails.length}\`: an increasing run of length ${tails.length} exists.`
            )
          : L(
              `\`tails[${lo}] = ${old}\` là ô đầu tiên ≥ ${x}: thay bằng ${x}. Dãy dài ${lo + 1} giờ có đuôi nhỏ hơn.`,
              `\`tails[${lo}] = ${old}\` is the first cell ≥ ${x}: replace it with ${x}. Length ${lo + 1} now has a smaller tail.`
            ),
        lines: append ? [10, 11] : [10],
        views: draw(k, undefined, { [lo]: append ? "ok" : "warn" }),
      })
    }

    t.frame({
      say: L(
        `Trả về \`size = ${tails.length}\`: LIS dài ${tails.length}.`,
        `Return \`size = ${tails.length}\`: the LIS has length ${tails.length}.`
      ),
      lines: [13],
      views: draw(null),
      predict: {
        ask: L(
          `\`tails = [${list(tails)}]\`. tails có luôn là một LIS thật của a không?`,
          `\`tails = [${list(tails)}]\`. Is tails always a real LIS of a?`
        ),
        options: [
          opt("yes", L("Luôn luôn", "Always")),
          opt(
            "no",
            L("Không: chỉ độ dài size là chắc chắn đúng", "No: only its length size is sure")
          ),
        ],
        answer: "no",
        why: L(
          "Mỗi ô của tails có thể được thay bởi một số đến sau, nên các ô không nhất thiết theo đúng thứ tự trong a. Với `a = 3 4 1`: tails cuối là [1, 4], nhưng 1 đứng sau 4 trong a. Muốn in ra dãy thì lưu thêm index và parent.",
          "Any cell of tails can be replaced by a later number, so the cells need not follow a's order. With `a = 3 4 1`: tails ends as [1, 4], yet 1 comes after 4 in a. To print the run itself, also keep indices and parents."
        ),
      },
    })
  },
}
