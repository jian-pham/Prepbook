import type { Predict, Scene, Tone, View } from "../types"
import { L, distinct, opt } from "./helpers"
import {
  LEVEL_ORDER_HINT,
  binaryTreeView,
  buildTree,
  checkTree,
  formatLevelOrder,
  parseLevelOrder,
  type TreeNode,
} from "./tree-helpers"

const CODE_VI = `int best = 0;                                  // path dài nhất đã thấy (số edge)

int diameterOfBinaryTree(TreeNode root) {
    height(root);
    return best;
}

int height(TreeNode node) {                    // số node trên nhánh dài nhất đi xuống
    if (node == null) return 0;                // base: tree rỗng
    int left = height(node.left);              // left child báo lên
    int right = height(node.right);
    best = Math.max(best, left + right);       // path bẻ cong tại node: left + right edge
    return 1 + Math.max(left, right);          // parent chỉ nối tiếp MỘT nhánh
}`

const CODE_EN = `int best = 0;                                  // longest path seen so far (edges)

int diameterOfBinaryTree(TreeNode root) {
    height(root);
    return best;
}

int height(TreeNode node) {                    // nodes on the longest downward path
    if (node == null) return 0;                // base: empty tree
    int left = height(node.left);              // what the left child reports
    int right = height(node.right);
    best = Math.max(best, left + right);       // path bent at node: left + right edges
    return 1 + Math.max(left, right);          // the parent extends ONE side only
}`

/** Height computed bottom-up (post-order), each node reporting to its parent; diameter on the way */
export const treeBottomUp: Scene<(number | null)[]> = {
  id: "tree-bottom-up",
  title: L("Tree DFS bottom-up: height và diameter", "Bottom-up tree DFS: height and diameter"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "3 9 20 null null 15 7",
    hint: LEVEL_ORDER_HINT,
    parse: parseLevelOrder,
    validate: (values) => checkTree(values, { maxNodes: 15, maxHeight: 4, min: -99, max: 99 }),
    format: formatLevelOrder,
  },
  trace(values, t) {
    const root = buildTree(values)!
    const stack: TreeNode[] = []
    const returned = new Map<string, number>()
    // The locals of each call still running
    const locals = new Map<string, { left?: number; right?: number }>()
    let best = 0
    // Set inside visit(): typed by assertion so the checks after the call are not narrowed to null
    let bestAt = null as TreeNode | null
    let askedLeaf = false
    let askedJoin = false

    const draw = (current: TreeNode | null, tones: Record<string, Tone> = {}): View[] => {
      const toned: Record<string, Tone> = {}
      const badges: Record<string, number> = {}
      for (const [id, h] of returned) {
        toned[id] = "ok"
        badges[id] = h
      }
      for (const node of stack) toned[node.id] = "link"
      Object.assign(toned, tones)
      const top = stack.at(-1)
      const mine = top ? locals.get(top.id) : undefined
      return [
        binaryTreeView("tree", root, {
          label: L(
            "binary tree · số nhỏ: giá trị height() trả về",
            "binary tree · small number: what height() returned"
          ),
          tones: toned,
          badges,
          current: current?.id,
        }),
        {
          kind: "stack",
          id: "calls",
          label: "call stack",
          items: stack.map((node) => ({
            id: node.id,
            value: `height(${node.val})`,
            tone: node === current ? "link" : undefined,
          })),
        },
        {
          kind: "vars",
          id: "vars",
          vars: [
            { name: "left", value: mine?.left ?? "-" },
            { name: "right", value: mine?.right ?? "-" },
            { name: "best", value: best, tone: bestAt && bestAt === current ? "ok" : undefined },
          ],
        },
      ]
    }

    const visit = (node: TreeNode): number => {
      stack.push(node)
      locals.set(node.id, {})
      const mine = locals.get(node.id)!
      const v = node.val
      t.frame({
        say: L(
          `Gọi \`height(${v})\`: node ≠ null. Trước khi trả lời, nó phải hỏi hai child.`,
          `Call \`height(${v})\`: not null. Before it can answer, it must ask both children.`
        ),
        lines: node === root ? [4, 8, 9] : [8, 9],
        views: draw(node),
      })

      if (!node.left && !node.right) {
        mine.left = 0
        mine.right = 0
        t.frame({
          say: L(
            `Cả hai child là null: \`height(null)\` trả về 0 (base case). \`left = 0\`, \`right = 0\`.`,
            `Both children are null: \`height(null)\` returns 0 (the base case). \`left = 0\`, \`right = 0\`.`
          ),
          lines: [10, 11, 9],
          views: draw(node),
        })
      } else {
        for (const side of ["left", "right"] as const) {
          const child = node[side]
          const h = child ? visit(child) : 0
          mine[side] = h
          t.frame({
            say: child
              ? L(
                  `\`height(${child.val})\` trả về ${h}: \`${side} = ${h}\`. Trở lại node ${v}.`,
                  `\`height(${child.val})\` returns ${h}: \`${side} = ${h}\`. Back at node ${v}.`
                )
              : L(
                  `\`node.${side}\` là null: \`height(null) = 0\`, \`${side} = 0\`.`,
                  `\`node.${side}\` is null: \`height(null) = 0\`, \`${side} = 0\`.`
                ),
            lines: child ? [side === "left" ? 10 : 11] : [side === "left" ? 10 : 11, 9],
            views: draw(node),
          })
        }
      }

      const left = mine.left!
      const right = mine.right!
      const h = 1 + Math.max(left, right)
      let predict: Predict | undefined
      if (!askedLeaf && !node.left && !node.right) {
        askedLeaf = true
        predict = {
          ask: L(
            `Leaf ${v}: \`left = 0\`, \`right = 0\`. \`height(${v})\` trả về bao nhiêu?`,
            `Leaf ${v}: \`left = 0\`, \`right = 0\`. What does \`height(${v})\` return?`
          ),
          options: [opt(0), opt(1), opt(2)],
          answer: "1",
          why: L(
            "`1 + max(0, 0) = 1`: hàm này đếm số **node** trên nhánh dài nhất, và leaf là một node. (Bản đếm theo edge dùng base `-1`, khi đó leaf là 0.)",
            "`1 + max(0, 0) = 1`: this function counts the **nodes** on the longest branch, and a leaf is one node. (The version counting edges uses a base of `-1`, and then a leaf is 0.)"
          ),
        }
      } else if (!askedJoin && left > 0 && right > 0) {
        askedJoin = true
        predict = {
          ask: L(
            `Node ${v} nhận \`left = ${left}\`, \`right = ${right}\`. Nó trả về bao nhiêu cho parent?`,
            `Node ${v} gets \`left = ${left}\`, \`right = ${right}\`. What does it return to its parent?`
          ),
          options: distinct([
            opt(1 + left + right, `1 + ${left} + ${right} = ${1 + left + right}`),
            opt(h, `1 + max(${left}, ${right}) = ${h}`),
            opt(Math.max(left, right), `max(${left}, ${right}) = ${Math.max(left, right)}`),
          ]),
          answer: String(h),
          why: L(
            `Parent chỉ nối tiếp được **một** nhánh đi xuống: một path không rẽ đôi. Nên trả về \`1 + max = ${h}\`. Path bẻ cong tại ${v} (${left} + ${right} = ${left + right} edge) không gửi lên được; nó đã được tính vào \`best\` ở dòng trên.`,
            `The parent can extend only **one** downward branch: a path does not fork. So it returns \`1 + max = ${h}\`. The path bent at ${v} (${left} + ${right} = ${left + right} edges) cannot go up; it was already counted in \`best\` on the line above.`
          ),
        }
      }

      const before = best
      if (left + right > best) {
        best = left + right
        bestAt = node
      }
      t.frame({
        say:
          best > before
            ? L(
                `Path bẻ cong tại ${v} dài \`left + right = ${left + right}\` edge, dài hơn \`best\` cũ (${before}): \`best = ${best}\`.`,
                `The path bent at ${v} is \`left + right = ${left + right}\` edges, longer than the old \`best\` (${before}): \`best = ${best}\`.`
              )
            : L(
                `Path bẻ cong tại ${v} dài \`left + right = ${left + right}\` edge, không hơn \`best = ${best}\`.`,
                `The path bent at ${v} is \`left + right = ${left + right}\` edges, no better than \`best = ${best}\`.`
              ),
        lines: [12],
        views: draw(node),
        predict,
      })

      returned.set(node.id, h)
      t.frame({
        say: L(
          `\`return 1 + max(${left}, ${right}) = ${h}\`: node ${v} báo lên ${h}.`,
          `\`return 1 + max(${left}, ${right}) = ${h}\`: node ${v} reports ${h}.`
        ),
        lines: [13],
        views: draw(node, { [node.id]: "ok" }),
      })
      stack.pop()
      locals.delete(node.id)
      return h
    }

    const depth = visit(root)
    t.frame({
      say: L(
        `\`height(${root.val}) = ${depth}\`: maximum depth là ${depth} node. \`diameterOfBinaryTree\` trả về \`best = ${best}\` edge${bestAt ? `, path dài nhất bẻ cong tại ${bestAt.val}` : ""}.`,
        `\`height(${root.val}) = ${depth}\`: the maximum depth is ${depth} nodes. \`diameterOfBinaryTree\` returns \`best = ${best}\` edges${bestAt ? `, the longest path bent at ${bestAt.val}` : ""}.`
      ),
      lines: [4, 5],
      views: draw(null),
    })
  },
}
