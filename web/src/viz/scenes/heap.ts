import type { ArrayViewData, Localized, Tone, TreeViewData } from "../types"

// java.util.PriorityQueue, step by step: the same array, the same sift-up and sift-down (ties
// go left, equal keys never swap), so the drawn heap matches what Java holds after each call.

export interface HeapItem {
  /** Unique per offered value, so a node slides when it swaps */
  id: string
  value: number
}

/** Called after each swap, with the array already changed: i moved up to j */
type OnSwap = (from: number, to: number) => void

export class JavaHeap<T extends HeapItem = HeapItem> {
  readonly items: T[] = []
  private readonly compare: (a: T, b: T) => number

  /** compare: negative when a comes first (a min-heap: a.value - b.value) */
  constructor(compare: (a: T, b: T) => number) {
    this.compare = compare
  }

  get size() {
    return this.items.length
  }

  peek(): T | undefined {
    return this.items[0]
  }

  offer(item: T, onSwap?: OnSwap): void {
    this.items.push(item)
    this.siftUp(this.items.length - 1, onSwap)
  }

  /** Takes the root out; the last leaf becomes the root (onMove) and sifts down */
  poll(onMove?: () => void, onSwap?: OnSwap): T | undefined {
    const top = this.items[0]
    const last = this.items.pop()
    if (top === undefined || last === undefined) return undefined
    if (this.items.length > 0) {
      this.items[0] = last
      onMove?.()
      this.siftDown(0, onSwap)
    }
    return top
  }

  /** Where the item at i would stop if it sifted up now */
  stopOf(i: number): number {
    const items = [...this.items]
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (this.compare(items[i]!, items[parent]!) >= 0) break
      ;[items[i], items[parent]] = [items[parent]!, items[i]!]
      i = parent
    }
    return i
  }

  private siftUp(i: number, onSwap?: OnSwap) {
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (this.compare(this.items[i]!, this.items[parent]!) >= 0) return
      this.swap(i, parent)
      onSwap?.(i, parent)
      i = parent
    }
  }

  private siftDown(i: number, onSwap?: OnSwap) {
    const n = this.items.length
    while (2 * i + 1 < n) {
      let child = 2 * i + 1
      const right = child + 1
      if (right < n && this.compare(this.items[child]!, this.items[right]!) > 0) child = right
      if (this.compare(this.items[i]!, this.items[child]!) <= 0) return
      this.swap(i, child)
      onSwap?.(i, child)
      i = child
    }
  }

  private swap(a: number, b: number) {
    const items = this.items
    ;[items[a], items[b]] = [items[b]!, items[a]!]
  }
}

interface HeapDrawing {
  label?: Localized
  /** Item id → tone */
  tones?: Record<string, Tone>
  /** Item id → badge */
  badges?: Record<string, string | number>
  badgeTones?: Record<string, Tone>
  current?: string
}

/** The heap's array read as a complete binary tree: index i has children 2i + 1 and 2i + 2 */
export function heapTreeView(
  id: string,
  items: HeapItem[],
  drawing: HeapDrawing = {}
): TreeViewData {
  const children: Record<string, (string | null)[]> = {}
  items.forEach((item, i) => {
    const l = items[2 * i + 1]
    const r = items[2 * i + 2]
    if (l) children[item.id] = [l.id, r?.id ?? null]
  })
  return {
    kind: "tree",
    id,
    label: drawing.label,
    root: items[0]?.id,
    nodes: items.map((item) => ({
      id: item.id,
      value: item.value,
      tone: drawing.tones?.[item.id],
      badge: drawing.badges?.[item.id],
      badgeTone: drawing.badgeTones?.[item.id],
    })),
    children,
    current: drawing.current,
  }
}

/** The same heap as its array, cells toned like the tree's nodes */
export function heapArrayView(
  id: string,
  items: HeapItem[],
  drawing: Pick<HeapDrawing, "label" | "tones"> = {}
): ArrayViewData {
  const tones: Record<number, Tone> = {}
  items.forEach((item, i) => {
    const tone = drawing.tones?.[item.id]
    if (tone) tones[i] = tone
  })
  return {
    kind: "array",
    id,
    label: drawing.label,
    values: items.map((item) => item.value),
    tones,
    end: items.length === 0,
  }
}
