import type { Scene } from "../types"
import { binarySearchLowerBound } from "./binary-search-lower-bound"
import { fastSlowCycle } from "./fast-slow-cycle"
import { hashmapComplement } from "./hashmap-complement"
import { linkedListReverse } from "./linked-list-reverse"
import { matrixSpiral } from "./matrix-spiral"
import { monotonicStack } from "./monotonic-stack"
import { prefixSumCount } from "./prefix-sum-count"
import { queueBfsGrid } from "./queue-bfs-grid"
import { slidingWindowFixed } from "./sliding-window-fixed"
import { slidingWindowLongest } from "./sliding-window-longest"
import { slidingWindowShortest } from "./sliding-window-shortest"
import { stackBrackets } from "./stack-brackets"
import { twoPointersOpposite } from "./two-pointers-opposite"
import { twoPointersSame } from "./two-pointers-same"
import { bstSearch } from "./bst-search"
import { heapTopK } from "./heap-top-k"
import { kwayMerge } from "./kway-merge"
import { recursionSubsets } from "./recursion-subsets"
import { treeBfsLevels } from "./tree-bfs-levels"
import { treeBottomUp } from "./tree-bottom-up"
import { treeDfsOrder } from "./tree-dfs-order"
import { trieInsertSearch } from "./trie-insert-search"
import { twoHeapsMedian } from "./two-heaps-median"
import { binarySearchAnswer } from "./binary-search-answer"
import { dijkstra } from "./dijkstra"
import { dp1d } from "./dp-1d"
import { dpKnapsack01 } from "./dp-knapsack-01"
import { dpLcs } from "./dp-lcs"
import { dpLis } from "./dp-lis"
import { graphBfs } from "./graph-bfs"
import { graphDfs } from "./graph-dfs"
import { gridFloodFill } from "./grid-flood-fill"
import { kadane } from "./kadane"
import { mergeIntervals } from "./merge-intervals"
import { topoSortKahn } from "./topo-sort-kahn"
import { unionFind } from "./union-find"

// Every scene a ```viz block can name with `scene: <id>`. A new scene: one file in this folder,
// one line below; scenes.test.ts checks it like the others.
const ALL: Scene[] = [
  slidingWindowLongest,
  slidingWindowShortest,
  slidingWindowFixed,
  twoPointersOpposite,
  twoPointersSame,
  hashmapComplement,
  prefixSumCount,
  binarySearchLowerBound,
  stackBrackets,
  monotonicStack,
  linkedListReverse,
  fastSlowCycle,
  queueBfsGrid,
  matrixSpiral,
  // Trees, heaps, tries, recursion: drawn with the tree view
  treeDfsOrder,
  treeBfsLevels,
  bstSearch,
  treeBottomUp,
  heapTopK,
  twoHeapsMedian,
  kwayMerge,
  recursionSubsets,
  trieInsertSearch,
  // Graphs and DP tables: drawn with the graph and table views
  graphBfs,
  graphDfs,
  gridFloodFill,
  topoSortKahn,
  unionFind,
  dijkstra,
  dp1d,
  dpKnapsack01,
  dpLcs,
  dpLis,
  binarySearchAnswer,
  kadane,
  mergeIntervals,
]

export const SCENES: Record<string, Scene> = Object.fromEntries(
  ALL.map((scene) => [scene.id, scene])
)

export const SCENE_IDS: string[] = ALL.map((scene) => scene.id)
