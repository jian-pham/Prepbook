import type { Localized, Predict, Scene, Tone, View } from "../types"
import { L, distinct, list, opt } from "./helpers"
import {
  LEVEL_ORDER_HINT,
  binaryTreeView,
  buildTree,
  checkTree,
  formatLevelOrder,
  inorder,
  parseLevelOrder,
  postorder,
  preorder,
  type TreeNode,
} from "./tree-helpers"

const CODE_VI = `void dfs(TreeNode node, List<Integer> res) {
    if (node == null) return;              // base case
    if (order == PRE) res.add(node.val);   // lần 1: vừa tới node
    dfs(node.left, res);
    if (order == IN) res.add(node.val);    // lần 2: left subtree xong
    dfs(node.right, res);
    if (order == POST) res.add(node.val);  // lần 3: right subtree xong
}`

const CODE_EN = `void dfs(TreeNode node, List<Integer> res) {
    if (node == null) return;              // base case
    if (order == PRE) res.add(node.val);   // pass 1: just arrived
    dfs(node.left, res);
    if (order == IN) res.add(node.val);    // pass 2: left subtree done
    dfs(node.right, res);
    if (order == POST) res.add(node.val);  // pass 3: right subtree done
}`

const ORDERS = ["pre", "in", "post"] as const
type Order = (typeof ORDERS)[number]

/** The line that writes the node, and the pass it writes on */
const WRITE: Record<Order, { line: number; pass: number }> = {
  pre: { line: 3, pass: 1 },
  in: { line: 5, pass: 2 },
  post: { line: 7, pass: 3 },
}

const NAME: Record<Order, string> = { pre: "Pre-order", in: "In-order", post: "Post-order" }

const RULE: Record<Order, Localized> = {
  pre: L("ghi node ở lần 1, ngay khi vừa tới", "writes a node on pass 1, as soon as it arrives"),
  in: L(
    "ghi node ở lần 2, khi left subtree vừa xong",
    "writes a node on pass 2, once its left subtree is done"
  ),
  post: L(
    "ghi node ở lần 3, khi cả hai subtree đã xong",
    "writes a node on pass 3, once both subtrees are done"
  ),
}

const vi = (text: Localized) => (typeof text === "string" ? text : text.vi)
const en = (text: Localized) => (typeof text === "string" ? text : (text.en ?? text.vi))

/** Pre-, in- or post-order with one recursive template: only the line that writes moves */
export const treeDfsOrder: Scene<(number | null)[], { order: number }> = {
  id: "tree-dfs-order",
  title: L(
    "Tree DFS: pre-order, in-order, post-order",
    "Tree DFS: pre-order, in-order, post-order"
  ),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { order: { label: "order (1 pre, 2 in, 3 post)", default: 2, min: 1, max: 3 } },
  input: {
    default: "3 9 20 null null 15 7",
    hint: LEVEL_ORDER_HINT,
    parse: parseLevelOrder,
    validate: (values) => checkTree(values, { maxNodes: 15, maxHeight: 4, min: -99, max: 99 }),
    format: formatLevelOrder,
  },
  trace(values, t, { order }) {
    const root = buildTree(values)!
    const kind = ORDERS[order - 1] ?? "in"
    const write = WRITE[kind]
    const res: number[] = []
    const stack: TreeNode[] = []
    const pass = new Map<string, number>()
    const written = new Set<string>()
    let askedNext = false

    const draw = (current: TreeNode | undefined, fresh = false): View[] => {
      const tones: Record<string, Tone> = {}
      const badges: Record<string, number> = {}
      for (const id of written) tones[id] = "ok"
      for (const node of stack) {
        if (!written.has(node.id)) tones[node.id] = "link"
        badges[node.id] = pass.get(node.id)!
      }
      return [
        binaryTreeView("tree", root, {
          label: L(
            "binary tree · số nhỏ: lần đi qua thứ mấy",
            "binary tree · small number: which pass this is"
          ),
          tones,
          badges,
          current: current?.id,
        }),
        {
          kind: "stack",
          id: "calls",
          label: "call stack",
          items: stack.map((node) => ({
            id: node.id,
            value: `dfs(${node.val})`,
            tone: node === current ? "link" : undefined,
          })),
        },
        {
          kind: "array",
          id: "res",
          label: "res",
          values: res,
          tones: fresh ? { [res.length - 1]: "ok" } : {},
          end: res.length === 0,
        },
      ]
    }

    const sequence = { pre: preorder, in: inorder, post: postorder }[kind](root)
    const firstAsk = (): Predict | undefined => {
      const candidates = [root, inorder(root)[0]!, postorder(root)[0]!, root.left ?? root]
      const options = distinct(
        candidates.map((node) => opt(node.id, L(`node ${node.val}`, `node ${node.val}`)))
      )
      if (options.length < 2) return undefined
      const first = sequence[0]!
      const why: Record<Order, Localized> = {
        pre: L(
          `Pre-order ghi ở lần 1, và node đầu tiên recursion tới là root: node ${root.val}.`,
          `Pre-order writes on pass 1, and the first node the recursion reaches is the root: node ${root.val}.`
        ),
        in: L(
          `In-order chỉ ghi một node khi left subtree của nó xong. Recursion đi trái tới khi gặp null, nên node đầu tiên được ghi là node trái nhất: node ${first.val}.`,
          `In-order writes a node only once its left subtree is done. The recursion goes left until it meets null, so the first node written is the leftmost: node ${first.val}.`
        ),
        post: L(
          `Post-order ghi một node khi cả hai subtree xong, nên node đầu tiên được ghi là một leaf: leaf đầu tiên recursion chạm tới, node ${first.val}.`,
          `Post-order writes a node once both subtrees are done, so the first node written is a leaf: the first leaf the recursion reaches, node ${first.val}.`
        ),
      }
      return {
        ask: L(
          `${NAME[kind]} ${vi(RULE[kind])}. Node nào được ghi vào \`res\` đầu tiên?`,
          `${NAME[kind]} ${en(RULE[kind])}. Which node is written to \`res\` first?`
        ),
        options,
        answer: first.id,
        why: why[kind],
      }
    }

    const nextAsk = (node: TreeNode): Predict => {
      const v = node.val
      const why: Record<Order, Localized> = {
        pre: L(
          `Pre-order đã ghi ${v} ở lần 1. Dòng kế tiếp là \`dfs(node.right, res)\`.`,
          `Pre-order already wrote ${v} on pass 1. The next line is \`dfs(node.right, res)\`.`
        ),
        in: L(
          `Đây là lần 2: left subtree vừa xong, và dòng \`if (order == IN)\` nằm ngay trước lời gọi sang phải. In-order ghi ${v} bây giờ.`,
          `This is pass 2: the left subtree is done, and the \`if (order == IN)\` line sits right before the call to the right. In-order writes ${v} now.`
        ),
        post: L(
          `Post-order chỉ ghi ${v} ở lần 3, sau cả right subtree. Bây giờ là \`dfs(node.right, res)\`.`,
          `Post-order writes ${v} only on pass 3, after the right subtree too. Now comes \`dfs(node.right, res)\`.`
        ),
      }
      return {
        ask: L(
          `Trở lại node ${v}: left subtree vừa xong. Dòng nào chạy tiếp?`,
          `Back at node ${v}: its left subtree is done. What runs next?`
        ),
        options: [
          opt("write", L(`\`res.add(${v})\``, `\`res.add(${v})\``)),
          opt("right", L("Gọi `dfs(node.right, res)`", "Call `dfs(node.right, res)`")),
          opt("up", L("Trả về cho parent", "Return to the parent")),
        ],
        answer: kind === "in" ? "write" : "right",
        why: why[kind],
      }
    }

    const writeNode = (node: TreeNode) => {
      res.push(node.val)
      written.add(node.id)
      t.frame({
        say: L(
          `${NAME[kind]} ghi ở lần ${write.pass}: \`res.add(${node.val})\`. res = [${list(res)}].`,
          `${NAME[kind]} writes on pass ${write.pass}: \`res.add(${node.val})\`. res = [${list(res)}].`
        ),
        lines: [write.line],
        views: draw(node, true),
      })
    }

    const visit = (node: TreeNode, parent: TreeNode | null) => {
      stack.push(node)
      pass.set(node.id, 1)
      const v = node.val
      t.frame({
        say:
          parent === null
            ? L(
                `${NAME[kind]} ${vi(RULE[kind])}. Gọi \`dfs(${v})\` cho root: push lên call stack. Node ≠ null, đây là lần 1.`,
                `${NAME[kind]} ${en(RULE[kind])}. Call \`dfs(${v})\` on the root: pushed on the call stack. Not null, this is pass 1.`
              )
            : L(
                `Gọi \`dfs(${v})\` (child của ${parent.val}): push lên call stack. Lần 1 ở node ${v}.`,
                `Call \`dfs(${v})\` (a child of ${parent.val}): pushed on the call stack. Pass 1 at node ${v}.`
              ),
        lines: [1, 2],
        views: draw(node),
        predict: parent === null ? firstAsk() : undefined,
      })
      if (kind === "pre") writeNode(node)

      if (node.left) visit(node.left, node)
      pass.set(node.id, 2)
      let predict: Predict | undefined
      if (!askedNext && node.left) {
        askedNext = true
        predict = nextAsk(node)
      }
      t.frame({
        say: node.left
          ? L(
              `\`dfs(${node.left.val})\` trả về (pop). Trở lại node ${v}, lần 2: left subtree xong.`,
              `\`dfs(${node.left.val})\` returns (popped). Back at node ${v}, pass 2: its left subtree is done.`
            )
          : L(
              `\`node.left\` là null: \`dfs(null)\` trả về ngay. Node ${v}, lần 2: left subtree (rỗng) xong.`,
              `\`node.left\` is null: \`dfs(null)\` returns at once. Node ${v}, pass 2: its (empty) left subtree is done.`
            ),
        lines: node.left ? [4] : [4, 2],
        views: draw(node),
        predict,
      })
      if (kind === "in") writeNode(node)

      if (node.right) visit(node.right, node)
      pass.set(node.id, 3)
      t.frame({
        say: node.right
          ? L(
              `\`dfs(${node.right.val})\` trả về (pop). Trở lại node ${v}, lần 3: cả hai subtree xong.`,
              `\`dfs(${node.right.val})\` returns (popped). Back at node ${v}, pass 3: both subtrees are done.`
            )
          : L(
              `\`node.right\` là null: \`dfs(null)\` trả về ngay. Node ${v}, lần 3: cả hai subtree xong.`,
              `\`node.right\` is null: \`dfs(null)\` returns at once. Node ${v}, pass 3: both subtrees are done.`
            ),
        lines: node.right ? [6] : [6, 2],
        views: draw(node),
      })
      if (kind === "post") writeNode(node)
      stack.pop()
    }

    visit(root, null)
    t.frame({
      say: L(
        `\`dfs(${root.val})\` trả về, call stack rỗng. ${NAME[kind]}: ${list(res)}.`,
        `\`dfs(${root.val})\` returns, the call stack is empty. ${NAME[kind]}: ${list(res)}.`
      ),
      lines: [8],
      views: draw(undefined),
    })
  },
}
