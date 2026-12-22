import type { Predict, Scene, Tone, View } from "../types"
import { L, distinct, list, opt } from "./helpers"
import {
  LEVEL_ORDER_HINT,
  binaryTreeView,
  buildTree,
  checkTree,
  formatLevelOrder,
  parseLevelOrder,
  type TreeNode,
} from "./tree-helpers"

const CODE_VI = `List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> res = new ArrayList<>();
    Deque<TreeNode> queue = new ArrayDeque<>();
    if (root != null) queue.offer(root); // ArrayDeque không nhận null
    while (!queue.isEmpty()) {
        int size = queue.size();         // chụp trước: đúng một level
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            TreeNode node = queue.poll();
            level.add(node.val);         // việc của mỗi level ở đây
            if (node.left != null) queue.offer(node.left);
            if (node.right != null) queue.offer(node.right);
        }
        res.add(level);                  // zigzag: reverse level lẻ
    }
    return res;
}`

const CODE_EN = `List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> res = new ArrayList<>();
    Deque<TreeNode> queue = new ArrayDeque<>();
    if (root != null) queue.offer(root); // ArrayDeque refuses null
    while (!queue.isEmpty()) {
        int size = queue.size();         // taken first: exactly one level
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            TreeNode node = queue.poll();
            level.add(node.val);         // the per-level work goes here
            if (node.left != null) queue.offer(node.left);
            if (node.right != null) queue.offer(node.right);
        }
        res.add(level);                  // zigzag: reverse odd levels
    }
    return res;
}`

const kids = (node: TreeNode) => [node.left, node.right].filter((n): n is TreeNode => n !== null)

/** Level order traversal: a queue, and the level's size taken before the level starts */
export const treeBfsLevels: Scene<(number | null)[]> = {
  id: "tree-bfs-levels",
  title: L("Tree BFS: level order với queue", "Tree BFS: level order with a queue"),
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
    const queue: TreeNode[] = []
    const res: number[][] = []
    let level: number[] = []
    let size: number | null = null
    const polled = new Set<string>()
    // Each level's nodes, worked out first: the questions need them ahead of time
    const levels: TreeNode[][] = []
    for (let row = [root]; row.length > 0; row = row.flatMap(kids)) levels.push(row)
    // The loop-count question goes to the first level of 2+ nodes that adds children
    const askLevel = levels.findIndex((row) => row.length >= 2 && row.some((n) => kids(n).length))

    const draw = (current?: TreeNode, fresh: TreeNode[] = []): View[] => {
      const tones: Record<string, Tone> = {}
      for (const id of polled) tones[id] = "ok"
      for (const node of queue) tones[node.id] = "link"
      for (const node of fresh) tones[node.id] = "warn"
      const isFresh = new Set(fresh.map((n) => n.id))
      return [
        binaryTreeView("tree", root, { label: "binary tree", tones, current: current?.id }),
        {
          kind: "queue",
          id: "queue",
          label: "queue",
          items: queue.map((node) => ({
            id: node.id,
            value: node.val,
            tone: isFresh.has(node.id) ? "warn" : undefined,
          })),
        },
        {
          kind: "array",
          id: "level",
          label: "level",
          values: level,
          tones: current ? { [level.length - 1]: "ok" } : {},
          end: level.length === 0,
        },
        {
          kind: "vars",
          id: "vars",
          vars: [
            { name: "size", value: size === null ? "-" : size },
            { name: "res", value: `[${res.map((row) => `[${list(row)}]`).join(", ")}]` },
          ],
        },
      ]
    }

    queue.push(root)
    t.frame({
      say: L(
        `Root ${root.val} ≠ null: đưa vào queue. Queue luôn giữ những node đã thấy nhưng chưa xử lý.`,
        `Root ${root.val} is not null: into the queue. The queue holds the nodes seen but not handled yet.`
      ),
      lines: [2, 3, 4],
      views: draw(),
    })

    levels.forEach((row, depth) => {
      size = queue.length
      level = []
      let predict: Predict | undefined
      if (depth === askLevel) {
        const added = row.flatMap(kids).length
        predict = {
          ask: L(
            `\`size = ${size}\`. Trong vòng \`for\`, children của các node này sẽ được offer vào cuối queue. Vòng \`for\` chạy bao nhiêu lần?`,
            `\`size = ${size}\`. During the \`for\` loop, these nodes' children are offered to the back of the queue. How many times does the loop run?`
          ),
          options: distinct([
            opt(size, L(`${size} lần`, `${size} times`)),
            opt(size + added, L(`${size + added} lần`, `${size + added} times`)),
            opt("empty", L("Tới khi queue rỗng", "Until the queue is empty")),
          ]),
          answer: String(size),
          why: L(
            `\`size\` được chụp trước vòng \`for\`, nên vòng lặp lấy ra đúng ${size} node của level ${depth}. Children offer trong lúc chạy nằm sau chúng trong queue, thuộc level ${depth + 1}. Viết \`i < queue.size()\` thì vòng lặp chạy cả chúng và trộn hai level.`,
            `\`size\` is taken before the \`for\` loop, so it takes out exactly the ${size} nodes of level ${depth}. Children offered meanwhile sit behind them in the queue and belong to level ${depth + 1}. With \`i < queue.size()\` the loop would run them too and mix two levels.`
          ),
        }
      }
      t.frame({
        say: L(
          `Level ${depth}: \`size = queue.size() = ${size}\`, \`level\` mới, rỗng.`,
          `Level ${depth}: \`size = queue.size() = ${size}\`, a new empty \`level\`.`
        ),
        lines: [5, 6, 7],
        views: draw(),
        predict,
      })

      for (const node of row) {
        queue.shift()
        polled.add(node.id)
        level.push(node.val)
        const fresh = kids(node)
        queue.push(...fresh)
        t.frame({
          say: L(
            `\`poll()\` node ${node.val}, \`level = [${list(level)}]\`. ${
              fresh.length
                ? `Offer ${list(fresh.map((n) => n.val))} vào cuối queue.`
                : "Không có child nào để offer."
            }`,
            `\`poll()\` node ${node.val}, \`level = [${list(level)}]\`. ${
              fresh.length
                ? `Offer ${list(fresh.map((n) => n.val))} to the back of the queue.`
                : "No child to offer."
            }`
          ),
          lines: fresh.length ? [8, 9, 10, 11, 12] : [8, 9, 10],
          views: draw(node, fresh),
        })
      }

      res.push([...level])
      const ended = levels[depth + 1]
      t.frame({
        say: L(
          `Hết ${size} lần: \`res.add([${list(level)}])\`.${
            ended ? ` Queue giờ là ${list(queue.map((n) => n.val))}.` : " Queue rỗng."
          }`,
          `${size} rounds done: \`res.add([${list(level)}])\`.${
            ended ? ` The queue is now ${list(queue.map((n) => n.val))}.` : " The queue is empty."
          }`
        ),
        lines: [14],
        views: draw(),
        predict:
          depth === 0 && ended
            ? {
                ask: L(
                  "Level 0 xong. Đầu vòng `while` kế tiếp, queue chứa những gì?",
                  "Level 0 is done. At the start of the next `while` round, what does the queue hold?"
                ),
                options: [
                  opt(
                    "more",
                    L("Level 1 và vài node của level 2", "Level 1 and some nodes of level 2")
                  ),
                  opt("all", L("Đúng mọi node của level 1", "Exactly every node of level 1")),
                  opt("less", L("Chỉ một phần của level 1", "Only part of level 1")),
                ],
                answer: "all",
                why: L(
                  "Vòng `for` lấy ra đúng `size` node của một level và chỉ offer children của chúng, tức level kế tiếp. Nên đầu mỗi vòng `while`, queue luôn là trọn một level: đó là invariant của level-order BFS.",
                  "The `for` loop takes out exactly `size` nodes of one level and offers only their children, which is the next level. So at the start of each `while` round the queue is exactly one whole level: the invariant of level-order BFS."
                ),
              }
            : undefined,
      })
    })

    level = []
    size = null
    t.frame({
      say: L(
        `Queue rỗng, vòng \`while\` dừng. Trả về ${res.length} level: [${res.map((row) => `[${list(row)}]`).join(", ")}].`,
        `The queue is empty, the \`while\` loop stops. Return ${res.length} levels: [${res.map((row) => `[${list(row)}]`).join(", ")}].`
      ),
      lines: [16],
      views: draw(),
    })
  },
}
