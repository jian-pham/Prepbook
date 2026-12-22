import type { Localized, Tone, TreeViewData, Value } from "../types"
import { L } from "./helpers"

// Binary trees for the tree scenes: read LeetCode's level order, build the nodes, draw them.

export interface TreeNode {
  /** "t" + the value's place in the level-order input: unique, and stable for the whole trace */
  id: string
  val: number
  left: TreeNode | null
  right: TreeNode | null
}

export const LEVEL_ORDER_HINT = L(
  "level order như LeetCode, `null` cho chỗ trống: `3 9 20 null null 15 7`",
  "level order as on LeetCode, `null` for a missing child: `3 9 20 null null 15 7`"
)

/**
 * "3 9 20 null null 15 7", "[3,9,20,null,null,15,7]": numbers and nulls. Trailing nulls are
 * dropped, as LeetCode writes them; null when a part is neither, or no value is left.
 */
export function parseLevelOrder(text: string): (number | null)[] | null {
  const body = text
    .trim()
    .replace(/^\[(.*)\]$/s, "$1")
    .trim()
  if (!body) return null
  const values: (number | null)[] = []
  for (const part of body.split(/[\s,;]+/).filter(Boolean)) {
    if (/^null$/i.test(part)) values.push(null)
    else if (/^-?\d{1,6}$/.test(part)) values.push(Number(part))
    else return null
  }
  while (values.length > 0 && values.at(-1) === null) values.pop()
  return values.length > 0 ? values : null
}

export const formatLevelOrder = (values: (number | null)[]) =>
  values.map((v) => (v === null ? "null" : String(v))).join(" ")

/**
 * LeetCode's level order → nodes: each node, in queue order, takes the next two values as its
 * left and right child. null when the root is null or values are left over (children of null).
 */
export function buildTree(values: (number | null)[]): TreeNode | null {
  const first = values[0]
  if (first === null || first === undefined) return null
  const root: TreeNode = { id: "t0", val: first, left: null, right: null }
  const queue = [root]
  let i = 1
  while (queue.length > 0 && i < values.length) {
    const node = queue.shift()!
    for (const side of ["left", "right"] as const) {
      if (i >= values.length) break
      const value = values[i]
      if (value !== null && value !== undefined) {
        const child: TreeNode = { id: `t${i}`, val: value, left: null, right: null }
        node[side] = child
        queue.push(child)
      }
      i++
    }
  }
  return i < values.length ? null : root
}

/** Every node, root first, then the left subtree, then the right (preorder) */
export function preorder(root: TreeNode | null): TreeNode[] {
  if (!root) return []
  return [root, ...preorder(root.left), ...preorder(root.right)]
}

export function inorder(root: TreeNode | null): TreeNode[] {
  if (!root) return []
  return [...inorder(root.left), root, ...inorder(root.right)]
}

export function postorder(root: TreeNode | null): TreeNode[] {
  if (!root) return []
  return [...postorder(root.left), ...postorder(root.right), root]
}

/** Edges on the longest path from the node down to a leaf */
export function height(root: TreeNode | null): number {
  return root ? 1 + Math.max(height(root.left), height(root.right)) : -1
}

interface TreeRules {
  maxNodes: number
  maxHeight: number
  min: number
  max: number
  /** The values must form a BST: left subtree < node < right subtree */
  bst?: boolean
}

/** The checks every level-order input shares; the reason, or null when the tree is fine */
export function checkTree(values: (number | null)[], rules: TreeRules): Localized | null {
  if (values[0] === null) return L("Root không được là `null`.", "The root cannot be `null`.")
  const root = buildTree(values)
  if (!root) {
    return L(
      "Còn giá trị thừa: chúng sẽ là child của `null`. Mỗi node chỉ nhận đúng hai giá trị kế tiếp (left, right).",
      "Values are left over: they would be children of `null`. Each node takes exactly the next two values (left, right)."
    )
  }
  const nodes = preorder(root)
  if (nodes.length > rules.maxNodes) {
    return L(
      `Tối đa ${rules.maxNodes} node, để hình còn dễ theo dõi.`,
      `At most ${rules.maxNodes} nodes, so the drawing stays easy to follow.`
    )
  }
  if (height(root) > rules.maxHeight) {
    return L(
      `Tree cao tối đa ${rules.maxHeight} edge (${rules.maxHeight + 1} level).`,
      `The tree may be at most ${rules.maxHeight} edges high (${rules.maxHeight + 1} levels).`
    )
  }
  if (nodes.some((node) => node.val < rules.min || node.val > rules.max)) {
    return L(
      `Mỗi giá trị phải từ ${rules.min} đến ${rules.max}.`,
      `Each value must be from ${rules.min} to ${rules.max}.`
    )
  }
  if (rules.bst) {
    const sorted = inorder(root).map((node) => node.val)
    if (sorted.some((v, i) => i > 0 && v <= sorted[i - 1]!)) {
      return L(
        "Đây không phải BST: in-order phải tăng dần (left subtree < node < right subtree, không duplicate).",
        "This is not a BST: the in-order must increase (left subtree < node < right subtree, no duplicates)."
      )
    }
  }
  return null
}

interface Drawing {
  label?: Localized
  tones?: Record<string, Tone>
  badges?: Record<string, Value>
  current?: string
  dim?: string[]
  edgeTones?: Record<string, Tone>
}

/** A binary tree as a tree view; a node with one child keeps a hole on the other side */
export function binaryTreeView(
  id: string,
  root: TreeNode | null,
  drawing: Drawing = {}
): TreeViewData {
  const nodes = preorder(root)
  const children: Record<string, (string | null)[]> = {}
  for (const node of nodes) {
    if (node.left || node.right) children[node.id] = [node.left?.id ?? null, node.right?.id ?? null]
  }
  return {
    kind: "tree",
    id,
    label: drawing.label,
    root: root?.id,
    nodes: nodes.map((node) => ({
      id: node.id,
      value: node.val,
      tone: drawing.tones?.[node.id],
      badge: drawing.badges?.[node.id],
    })),
    children,
    current: drawing.current,
    dim: drawing.dim,
    edgeTones: drawing.edgeTones,
  }
}
