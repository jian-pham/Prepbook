import type { Predict, Scene, Tone, View } from "../types"
import { L, list, opt } from "./helpers"
import {
  LEVEL_ORDER_HINT,
  binaryTreeView,
  buildTree,
  checkTree,
  formatLevelOrder,
  inorder,
  parseLevelOrder,
  preorder,
  type TreeNode,
} from "./tree-helpers"

const CODE_VI = `TreeNode search(TreeNode node, int target) {
    while (node != null && node.val != target)
        node = target < node.val ? node.left : node.right;
    return node;                          // null: không có
}

// Trả về root mới của subtree sau khi thêm
TreeNode insert(TreeNode node, int val) {
    if (node == null) return new TreeNode(val); // chỗ trống
    if (val < node.val) node.left = insert(node.left, val);
    else node.right = insert(node.right, val);  // nhớ gán lại
    return node;
}`

const CODE_EN = `TreeNode search(TreeNode node, int target) {
    while (node != null && node.val != target)
        node = target < node.val ? node.left : node.right;
    return node;                          // null: not there
}

// Returns the subtree's new root after adding
TreeNode insert(TreeNode node, int val) {
    if (node == null) return new TreeNode(val); // the empty spot
    if (val < node.val) node.left = insert(node.left, val);
    else node.right = insert(node.right, val);  // assign it back
    return node;
}`

const NEW_ID = "new"

/** Search a BST for x, then insert x where the search fell off the tree */
export const bstSearch: Scene<(number | null)[], { x: number }> = {
  id: "bst-search",
  title: L("BST: search rồi insert", "BST: search, then insert"),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { x: { default: 7, min: -99, max: 99 } },
  input: {
    default: "8 3 10 1 6 null 14",
    hint: LEVEL_ORDER_HINT,
    parse: parseLevelOrder,
    validate: (values) =>
      checkTree(values, { maxNodes: 14, maxHeight: 4, min: -99, max: 99, bst: true }),
    format: formatLevelOrder,
  },
  trace(values, t, { x }) {
    const root = buildTree(values)!
    const all = preorder(root)
    const within = (node: TreeNode | null) => new Set(preorder(node).map((n) => n.id))
    const calls: TreeNode[] = []
    let inserting = false

    const draw = (
      current: TreeNode | null,
      {
        keep = all.map((n) => n.id),
        path = [] as TreeNode[],
        tones = {} as Record<string, Tone>,
      } = {}
    ): View[] => {
      const kept = new Set(keep)
      const toned: Record<string, Tone> = {}
      const edgeTones: Record<string, Tone> = {}
      for (const node of path) {
        toned[node.id] = "link"
        edgeTones[node.id] = "link"
      }
      Object.assign(toned, tones)
      const views: View[] = [
        binaryTreeView("tree", root, {
          label: "BST",
          tones: toned,
          current: current?.id,
          dim: all.filter((n) => !kept.has(n.id)).map((n) => n.id),
          edgeTones,
        }),
      ]
      if (inserting) {
        views.push({
          kind: "stack",
          id: "calls",
          label: "call stack",
          items: calls.map((node) => ({
            id: node.id,
            value: `insert(${node.id === NEW_ID ? "null" : node.val})`,
          })),
        })
      }
      views.push({
        kind: "vars",
        id: "vars",
        vars: [
          { name: inserting ? "val" : "target", value: x },
          { name: "node", value: current && current.id !== NEW_ID ? current.val : null },
        ],
      })
      return views
    }

    // Search: one frame per node, the side left behind dimmed
    const path: TreeNode[] = []
    let node: TreeNode | null = root
    let parent: TreeNode | null = null
    t.frame({
      say: L(
        `Tìm \`target = ${x}\` từ root. Mỗi bước so với một node rồi bỏ hẳn một bên.`,
        `Look for \`target = ${x}\` from the root. Each step compares with one node and drops one side for good.`
      ),
      lines: [1],
      views: draw(root),
    })
    while (node && node.val !== x) {
      const goLeft: boolean = x < node.val
      const next: TreeNode | null = goLeft ? node.left : node.right
      let predict: Predict | undefined
      if (node === root) {
        const keepSize = preorder(next).length
        const otherSize = all.length - 1
        predict = {
          ask: L(
            `${x} ${goLeft ? "<" : ">"} ${node.val}, nên \`node = node.${goLeft ? "left" : "right"}\`. Sau bước này, còn phải xét những node nào?`,
            `${x} ${goLeft ? "<" : ">"} ${node.val}, so \`node = node.${goLeft ? "left" : "right"}\`. After this step, which nodes are still worth checking?`
          ),
          options: [
            opt(
              "side",
              L(
                `Chỉ ${goLeft ? "left" : "right"} subtree của ${node.val} (${keepSize} node)`,
                `Only the ${goLeft ? "left" : "right"} subtree of ${node.val} (${keepSize} nodes)`
              )
            ),
            opt(
              "rest",
              L(
                `Mọi node trừ ${node.val} (${otherSize} node)`,
                `Every node but ${node.val} (${otherSize} nodes)`
              )
            ),
            opt(
              "both",
              L("Cả hai subtree, bên đã chọn trước", "Both subtrees, the chosen one first")
            ),
          ],
          answer: "side",
          why: L(
            `BST: mọi node bên ${goLeft ? "phải" : "trái"} của ${node.val} đều ${goLeft ? "lớn" : "nhỏ"} hơn ${node.val}, nên ${goLeft ? "lớn" : "nhỏ"} hơn ${x}. Không node nào ở đó có thể bằng ${x}: bỏ hẳn, mỗi bước xuống một level.`,
            `BST: every node ${goLeft ? "right" : "left"} of ${node.val} is ${goLeft ? "larger" : "smaller"} than ${node.val}, so ${goLeft ? "larger" : "smaller"} than ${x}. None of them can equal ${x}: drop them all, one level per step.`
          ),
        }
      }
      // The asked frame keeps quiet about what is dropped: the next frame shows it
      const drop = predict
        ? { vi: "", en: "" }
        : {
            vi: ` Bỏ ${node.val} và ${goLeft ? "right" : "left"} subtree của nó.`,
            en: ` Drop ${node.val} and its ${goLeft ? "right" : "left"} subtree.`,
          }
      t.frame({
        say: L(
          `${x} ${goLeft ? "<" : ">"} ${node.val}: \`node = node.${goLeft ? "left" : "right"}\`.${drop.vi}`,
          `${x} ${goLeft ? "<" : ">"} ${node.val}: \`node = node.${goLeft ? "left" : "right"}\`.${drop.en}`
        ),
        lines: [2, 3],
        views: draw(node, { keep: [...within(node)], path }),
        predict,
      })
      path.push(node)
      parent = node
      node = next
    }

    if (node) {
      t.frame({
        say: L(
          `\`node.val == ${x}\`: tìm thấy sau ${path.length + 1} lần so. ${x} đã có trong BST, không cần insert.`,
          `\`node.val == ${x}\`: found after ${path.length + 1} comparisons. ${x} is already in the BST, nothing to insert.`
        ),
        lines: [2, 4],
        views: draw(node, { keep: [node.id], path, tones: { [node.id]: "ok" } }),
      })
      return
    }

    const spot = parent!
    const side = x < spot.val ? "left" : "right"
    t.frame({
      say: L(
        `\`node = null\`: rơi khỏi tree ở ${side} child của ${spot.val}. \`search\` trả về null: không có ${x}.`,
        `\`node = null\`: fell off the tree at the ${side} child of ${spot.val}. \`search\` returns null: ${x} is not there.`
      ),
      lines: [2, 4],
      views: draw(null, { keep: [], path }),
      predict: {
        ask: L(
          `Bây giờ insert ${x}. Node mới nằm ở đâu?`,
          `Now insert ${x}. Where does the new node go?`
        ),
        options: [
          opt("root", L(`Thay root ${root.val}`, `In place of the root ${root.val}`)),
          opt(
            "spot",
            L(
              `Đúng chỗ search rơi khỏi tree: ${side} child của ${spot.val}`,
              `Exactly where the search fell off: the ${side} child of ${spot.val}`
            )
          ),
          opt(
            "other",
            L(
              `${side === "left" ? "Right" : "Left"} child của ${spot.val}`,
              `The ${side === "left" ? "right" : "left"} child of ${spot.val}`
            )
          ),
        ],
        answer: "spot",
        why: L(
          `Insert đi lại đúng các bước so sánh của search, nên dừng ở đúng chỗ trống đó. Đặt ${x} ở đó giữ nguyên thứ tự BST, không node nào phải dời.`,
          `Insert repeats the search's comparisons, so it stops at that same empty spot. Putting ${x} there keeps the BST order, and no node has to move.`
        ),
      },
    })

    // Insert: the same walk, recursive, then each call assigns its child back on the way up
    inserting = true
    for (const at of path) {
      calls.push(at)
      const left = x < at.val
      t.frame({
        say: L(
          `\`insert(${at.val}, ${x})\`: ${x} ${left ? "<" : "≥"} ${at.val}, gọi \`node.${left ? "left" : "right"} = insert(node.${left ? "left" : "right"}, ${x})\`.`,
          `\`insert(${at.val}, ${x})\`: ${x} ${left ? "<" : "≥"} ${at.val}, call \`node.${left ? "left" : "right"} = insert(node.${left ? "left" : "right"}, ${x})\`.`
        ),
        lines: [left ? 10 : 11],
        views: draw(at, { path: calls.slice(0, -1) }),
      })
    }
    const fresh: TreeNode = { id: NEW_ID, val: x, left: null, right: null }
    calls.push(fresh)
    t.frame({
      say: L(
        `\`insert(null, ${x})\`: chỗ trống. \`return new TreeNode(${x})\`, chưa gắn vào đâu cả.`,
        `\`insert(null, ${x})\`: the empty spot. \`return new TreeNode(${x})\`, not attached to anything yet.`
      ),
      lines: [9],
      views: draw(null, { path: calls.slice(0, -1) }),
    })
    calls.pop()

    for (let k = path.length - 1; k >= 0; k--) {
      const at = path[k]!
      const left = x < at.val
      const child = k === path.length - 1 ? fresh : path[k + 1]!
      const views = () => draw(at, { path: calls.slice(0, -1), tones: { [NEW_ID]: "ok" } })
      if (child !== fresh) {
        t.frame({
          say: L(
            `Về lại \`insert(${at.val})\`: \`node.${left ? "left" : "right"} = \` node ${child.val}, gán lại đúng như cũ. \`return node\` (${at.val}).`,
            `Back in \`insert(${at.val})\`: \`node.${left ? "left" : "right"} = \` node ${child.val}, the same child as before. \`return node\` (${at.val}).`
          ),
          lines: [left ? 10 : 11, 12],
          views: views(),
        })
        calls.pop()
        continue
      }
      at[left ? "left" : "right"] = fresh
      t.frame({
        say: L(
          `Về lại \`insert(${at.val})\`: \`node.${left ? "left" : "right"} = \` node mới ${x}. Giờ ${x} là ${left ? "left" : "right"} child của ${at.val}.`,
          `Back in \`insert(${at.val})\`: \`node.${left ? "left" : "right"} = \` the new node ${x}. ${x} is now the ${left ? "left" : "right"} child of ${at.val}.`
        ),
        lines: [left ? 10 : 11],
        views: views(),
        predict:
          k > 0
            ? {
                ask: L(
                  `\`insert(${at.val}, ${x})\` trả về gì cho lời gọi ở node ${path[k - 1]!.val}?`,
                  `What does \`insert(${at.val}, ${x})\` return to the call at node ${path[k - 1]!.val}?`
                ),
                options: [
                  opt("new", L(`Node mới ${x}`, `The new node ${x}`)),
                  opt("self", L(`Node ${at.val}`, `Node ${at.val}`)),
                  opt("null", "null"),
                ],
                answer: "self",
                why: L(
                  `Mỗi lời gọi trả về root của subtree của nó, và subtree gốc ${at.val} vẫn có root là ${at.val}. Nên node ${path[k - 1]!.val} gán lại đúng child cũ. Chỉ lời gọi ở chỗ trống mới trả về node mới; quên gán lại (\`insert(node.left, val);\` không có \`node.left =\`) thì node mới bị mất.`,
                  `Each call returns the root of its subtree, and the subtree rooted at ${at.val} still has ${at.val} as its root. So node ${path[k - 1]!.val} assigns back the same child. Only the call at the empty spot returns the new node; drop the assignment (\`insert(node.left, val);\` without \`node.left =\`) and the new node is lost.`
                ),
              }
            : undefined,
      })
      t.frame({
        say: L(
          `\`return node\`: \`insert(${at.val})\` trả về node ${at.val}, root của subtree của nó.`,
          `\`return node\`: \`insert(${at.val})\` returns node ${at.val}, the root of its subtree.`
        ),
        lines: [12],
        views: views(),
      })
      calls.pop()
    }

    t.frame({
      say: L(
        `\`insert\` trả về root ${root.val}. In-order vẫn tăng dần: ${list(inorder(root).map((n) => n.val))}.`,
        `\`insert\` returns the root ${root.val}. The in-order still increases: ${list(inorder(root).map((n) => n.val))}.`
      ),
      lines: [12],
      views: draw(null, { tones: { [NEW_ID]: "ok" } }),
    })
  },
}
