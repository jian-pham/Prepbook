// The animation engine's data model. A scene is a TypeScript tracer: it runs the algorithm on
// an input and records a Frame after each step worth seeing. A frame holds plain data only
// (what to draw, which code lines ran, the caption), so the player can jump to any step and the
// views can animate from one frame to the next.

/** Text in both languages. A plain string reads the same in every language (code, numbers). */
export type Localized = string | { vi: string; en?: string }

/** Colours of cells, ranges and pointers: the app's status tones (components/tag.tsx) */
export type Tone = "link" | "ok" | "warn" | "danger" | "neutral" | "purple"

export type Value = string | number

/** A named index drawn above or below the cells it points at (left, right, mid...) */
export interface Pointer {
  name: string
  /** Outside the cells (-1, or past the end without `end`) the pointer is hidden */
  index: number
  /** Default: above */
  side?: "above" | "below"
  tone?: Tone
}

/** A box around cells from..to, both included (a window, the candidates left). to < from: empty */
export interface Range {
  from: number
  to: number
  tone?: Tone
}

interface ViewBase {
  /** Stable across the frames of a trace: the view keeps its place and animates between frames */
  id: string
  /** Shown above the view: the variable it draws ("s", "count") */
  label?: Localized
}

export interface ArrayViewData extends ViewBase {
  kind: "array"
  values: Value[]
  /** Adds a dashed slot after the last cell, for an index equal to the length (lo = a.length) */
  end?: boolean
  pointers?: Pointer[]
  ranges?: Range[]
  /** Cell index → tone */
  tones?: Record<number, Tone>
  /** Cells that left (removed from a window, dropped by two pointers): struck through */
  struck?: number[]
  /** Cells out of play (eliminated by Binary Search, past the result) */
  dim?: number[]
}

export interface MapViewData extends ViewBase {
  kind: "map"
  /** In insertion order, like the chips are drawn */
  entries: { key: Value; value: Value }[]
  /** String(key) → tone: the key just read or written */
  tones?: Record<string, Tone>
}

export interface VarsViewData extends ViewBase {
  kind: "vars"
  vars: { name: string; value: Value | boolean | null; tone?: Tone }[]
}

export interface ItemData {
  /** Unique per pushed item, so push and pop animate the right element */
  id: string
  value: Value
  tone?: Tone
}

export interface StackViewData extends ViewBase {
  kind: "stack"
  /** Bottom → top */
  items: ItemData[]
}

export interface QueueViewData extends ViewBase {
  kind: "queue"
  /** Front → back */
  items: ItemData[]
}

export interface ListNodeData {
  id: string
  value: Value
  tone?: Tone
  /** Drawn as the word null, without a box: an end of the list */
  null?: boolean
}

export interface ListViewData extends ViewBase {
  kind: "list"
  /** Drawn left to right in this order; the order never changes during a trace */
  nodes: ListNodeData[]
  /** Node id → the node id its next arrow points at; no entry, no arrow */
  next: Record<string, string>
  pointers?: { name: string; node: string; side?: "above" | "below"; tone?: Tone }[]
  /** Node id → tone of its next arrow (the arrow just changed) */
  arrowTones?: Record<string, Tone>
}

export interface GridViewData extends ViewBase {
  kind: "grid"
  /** Rows of cells; "" draws an empty cell */
  cells: Value[][]
  /** "r,c" → tone */
  tones?: Record<string, Tone>
  /** "r,c" → a small letter in the cell's corner (S, E) */
  marks?: Record<string, string>
  /** "r,c" of cells out of play */
  dim?: string[]
  /** The cell being looked at, ringed */
  current?: [number, number]
  /** Named rows (top, bottom), drawn left of the grid */
  rowPointers?: Pointer[]
  /** Named columns (left, right), drawn above the grid */
  colPointers?: Pointer[]
}

export interface TreeNodeData {
  /**
   * Unique, and stable across the frames of a trace: a node keeps its place, a new node grows
   * out of its parent, and a node that changes place (a heap swap) slides there
   */
  id: string
  /** "" draws an empty node (a trie node: its letter sits on the edge above it) */
  value: Value
  tone?: Tone
  /** A small note on the node's top-right corner: a returned value, a list number */
  badge?: Value
  badgeTone?: Tone
  /** Drawn with a double outline: something ends here (a trie's isEnd) */
  end?: boolean
}

/**
 * A rooted tree with any number of children per node: a binary tree, a heap, a trie, a
 * recursion tree. The view lays it out itself (tidy: parents centred over their children,
 * subtrees packed as close as they fit) and scrolls inside its own box when wide.
 */
export interface TreeViewData extends ViewBase {
  kind: "tree"
  /** Every node, in any order; only nodes reached from `root` through `children` are drawn */
  nodes: TreeNodeData[]
  /** No root, or an unknown id: an empty tree */
  root?: string
  /**
   * Node id → its children, left to right; no entry: a leaf. In a binary tree `null` holds the
   * place of a missing child, so a lone right child still hangs to the right: [null, "n4"]
   */
  children: Record<string, (string | null)[]>
  /** Child id → the label on the edge from its parent (a trie letter, a choice "+2") */
  edgeLabels?: Record<string, string>
  /** Child id → tone of the edge from its parent (the path being walked) */
  edgeTones?: Record<string, Tone>
  /** The node being looked at, ringed */
  current?: string
  /** Ids of nodes out of play (the side a BST search left behind), drawn faint */
  dim?: string[]
  /** Named pointers, drawn above their node */
  pointers?: { name: string; node: string; tone?: Tone }[]
}

export interface GraphNodeData {
  id: string
  label: Value
  tone?: Tone
  /** Drawn under the node: a distance, an in-degree ("∞", 3); "" draws nothing */
  badge?: Value
  badgeTone?: Tone
}

export interface GraphEdgeData {
  from: string
  to: string
  /** Drawn at the middle of the edge */
  weight?: Value
  tone?: Tone
  /** Out of play (an edge Kahn's algorithm has used up): faint and dashed */
  dim?: boolean
}

/**
 * Nodes and edges. Where a node sits is worked out from the nodes and edges alone (no physics),
 * so frames of the same graph keep every node in its place:
 * - "circle" (default): `nodes` order, clockwise from the top
 * - "layers": one row per BFS depth from `roots` (directed: the longest path from a source)
 * - "forest": every edge points child → parent and each tree hangs under its root (Union-Find);
 *   a node whose parent changes slides to its new place
 */
export interface GraphViewData extends ViewBase {
  kind: "graph"
  nodes: GraphNodeData[]
  edges: GraphEdgeData[]
  /** Arrows from → to; plain lines otherwise */
  directed?: boolean
  layout?: "circle" | "layers" | "forest"
  /** "layers": the nodes at depth 0; default: the first node */
  roots?: string[]
  /** Ringed */
  current?: string
  /** When given, every node not in it is drawn dashed: not reached yet */
  visited?: string[]
}

export interface TableViewData extends ViewBase {
  kind: "table"
  /** Rows of cells, top to bottom; null is a cell not filled yet. A 1D table is one row */
  cells: (Value | null)[][]
  /** Above the columns: characters of a string, capacities, values */
  colHeaders?: Value[]
  /** Left of the rows: characters, items */
  rowHeaders?: Value[]
  /** Names of the two indices ("i", "j"), shown in the corner */
  rowAxis?: string
  colAxis?: string
  /** Show each row's (column's) index beside its header, faint: dp[i][j] reads off the table */
  rowIndex?: boolean
  colIndex?: boolean
  /** "r,c" → tone */
  tones?: Record<string, Tone>
  /** The cell being computed, ringed */
  current?: [number, number]
  /** Cells the current cell reads from: a dashed ring and an arrow pointing toward `current` */
  reads?: [number, number][]
  /** The answer traced back at the end: ringed, its values bold */
  path?: [number, number][]
  /** Named columns (lo, mid, hi), drawn above the header row or below the last row */
  pointers?: Pointer[]
  /** "r,c" of cells out of play (outside [lo, hi]) */
  dim?: string[]
}

export type View =
  | ArrayViewData
  | MapViewData
  | VarsViewData
  | StackViewData
  | QueueViewData
  | ListViewData
  | GridViewData
  | TreeViewData
  | GraphViewData
  | TableViewData

/** A question asked before the next frames show the answer: guess first, then watch */
export interface Predict {
  ask: Localized
  /** At least two, with distinct values */
  options: { label: Localized; value: string }[]
  /** The value of the right option */
  answer: string
  /** Shown after the guess, right or wrong */
  why: Localized
}

export interface Frame {
  /** The caption: what this step did, in plain words */
  say: Localized
  /** Code lines (1-based) that ran in this step */
  lines: number[]
  /** Drawn top to bottom */
  views: View[]
  predict?: Predict
}

/** A whole-number parameter of a scene (target, k), set in the ```viz block or the player */
export interface ParamSpec {
  /** Shown before the box; default: the key */
  label?: string
  default: number
  min: number
  max: number
}

export type Params = Record<string, number>

/** How the editable input box reads, checks and writes the scene's input */
export interface InputSpec<I, P extends Params = Params> {
  /** The text the box starts with */
  default: string
  /** The shape the text must have, shown under the box: "1, 2, 4, 3" */
  hint: Localized
  /** Text → value; null when the text does not have that shape */
  parse(text: string): I | null
  /** Why a parsed value cannot be animated (too long, not sorted...), or null */
  validate(value: I, params: P): Localized | null
  /** Value → text in the shape parse reads, shown in the box after a run */
  format(value: I): string
}

// Methods (not function properties) on purpose: their parameters are checked bivariantly, so a
// Scene<string> is still a Scene<unknown> and every scene fits in one registry.
export interface Scene<I = unknown, P extends Params = Params> {
  /** Kebab-case, the value of `scene:` in a ```viz block */
  id: string
  title: Localized
  /** Java, matching the lesson's template; both languages have the same lines */
  code: Localized
  input: InputSpec<I, P>
  params?: { [K in keyof P]: ParamSpec }
  /** Runs the algorithm on the input, recording frames on the tracer */
  trace(input: I, tracer: Tracer, params: P): void
}

/** A runaway trace (a bug, a huge input) stops here instead of freezing the page */
export const MAX_FRAMES = 400

/**
 * Records frames. Each frame is copied and frozen as it is recorded, so a scene can keep
 * mutating its own arrays and maps between steps: no two frames ever share an object.
 */
export class Tracer {
  readonly frames: Frame[] = []
  readonly limit: number

  constructor(limit = MAX_FRAMES) {
    this.limit = limit
  }

  frame(frame: Frame): void {
    if (this.frames.length >= this.limit) {
      throw new Error(`a trace may record at most ${this.limit} frames`)
    }
    this.frames.push(freeze(snapshot(frame)))
  }
}

/** A deep copy of plain data (arrays, objects, primitives); undefined fields are dropped */
function snapshot<T>(value: T): T {
  if (Array.isArray(value)) return value.map(snapshot) as T
  if (value !== null && typeof value === "object") {
    const copy: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value)) {
      if (item !== undefined) copy[key] = snapshot(item)
    }
    return copy as T
  }
  return value
}

function freeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const item of Object.values(value)) freeze(item)
    Object.freeze(value)
  }
  return value
}
