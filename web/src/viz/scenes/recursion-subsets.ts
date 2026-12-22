import type { Predict, Scene, Tone, TreeViewData, View } from "../types"
import { INTS_HINT, L, checkInts, distinct, formatInts, list, opt, parseInts } from "./helpers"

const CODE_VI = `List<List<Integer>> subsets(int[] nums) {
    List<List<Integer>> res = new ArrayList<>();
    dfs(nums, 0, new ArrayList<>(), res);
    return res;
}

void dfs(int[] nums, int start, List<Integer> path,
         List<List<Integer>> res) {
    res.add(new ArrayList<>(path));      // ghi COPY, ở mọi node
    for (int i = start; i < nums.length; i++) {
        path.add(nums[i]);               // chọn
        dfs(nums, i + 1, path, res);     // đi tiếp: chỉ số sau i
        path.remove(path.size() - 1);    // bỏ chọn: xoá theo index
    }
}`

const CODE_EN = `List<List<Integer>> subsets(int[] nums) {
    List<List<Integer>> res = new ArrayList<>();
    dfs(nums, 0, new ArrayList<>(), res);
    return res;
}

void dfs(int[] nums, int start, List<Integer> path,
         List<List<Integer>> res) {
    res.add(new ArrayList<>(path));      // record a COPY, at every node
    for (int i = start; i < nums.length; i++) {
        path.add(nums[i]);               // choose
        dfs(nums, i + 1, path, res);     // go on: only numbers after i
        path.remove(path.size() - 1);    // unchoose: remove by index
    }
}`

const show = (values: number[]) => `[${values.join(", ")}]`

/** Subsets by backtracking: the decision tree grows one choice at a time */
export const recursionSubsets: Scene<number[]> = {
  id: "recursion-subsets",
  title: L("Backtracking: liệt kê mọi subset", "Backtracking: list every subset"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "1, 2, 3",
    hint: INTS_HINT,
    parse: parseInts,
    validate: (nums) =>
      checkInts(nums, { maxLength: 4, min: -99, max: 99 }) ??
      (new Set(nums).size < nums.length
        ? L(
            "Các số phải khác nhau (có duplicate là bài Subsets II, cần thêm bước bỏ trùng).",
            "The numbers must be distinct (with duplicates it is Subsets II, which needs a skip step)."
          )
        : null),
    format: formatInts,
  },
  trace(nums, t) {
    const n = nums.length
    // Tree nodes are named by the indices chosen: "s", "s0", "s01"...
    const nodes: TreeViewData["nodes"] = []
    const children: Record<string, string[]> = {}
    const edgeLabels: Record<string, string> = {}
    const path: number[] = []
    const onPath: string[] = []
    const res: number[][] = []
    let askedBack = false

    const draw = (start: number | null): View[] => {
      const live = new Set(onPath)
      const tones: Record<string, Tone> = {}
      const edgeTones: Record<string, Tone> = {}
      for (const id of onPath) {
        tones[id] = "link"
        edgeTones[id] = "link"
      }
      return [
        {
          kind: "tree",
          id: "tree",
          label: L(
            "decision tree · mỗi node là một path, cũng là một subset",
            "decision tree · each node is a path, and a subset"
          ),
          root: "s",
          nodes: nodes.map((node) => ({
            ...node,
            tone: tones[node.id] ?? (live.has(node.id) ? undefined : "ok"),
          })),
          children,
          edgeLabels,
          edgeTones,
          current: onPath.at(-1),
        },
        {
          kind: "stack",
          id: "path",
          label: "path",
          items: path.map((value, k) => ({ id: onPath[k + 1]!, value })),
        },
        {
          kind: "vars",
          id: "vars",
          vars: [
            { name: "start", value: start ?? "-" },
            { name: "res", value: `[${res.map(show).join(", ")}]` },
          ],
        },
      ]
    }

    const count = 2 ** n
    const factorial = Array.from({ length: n }, (_, k) => k + 1).reduce((a, b) => a * b, 1)
    nodes.push({ id: "s", value: "[]" })
    onPath.push("s")
    t.frame({
      say: L(
        `\`nums = ${show(nums)}\`. Gọi \`dfs(start = 0)\` với \`path\` rỗng: root của decision tree.`,
        `\`nums = ${show(nums)}\`. Call \`dfs(start = 0)\` with an empty \`path\`: the root of the decision tree.`
      ),
      lines: [2, 3],
      views: draw(0),
      predict: {
        ask: L(
          `\`nums\` có ${n} số. \`res\` cuối cùng có bao nhiêu subset?`,
          `\`nums\` has ${n} numbers. How many subsets does \`res\` end up with?`
        ),
        options: distinct([opt(n + 1), opt(factorial), opt(count)]).sort(
          (a, b) => Number(a.value) - Number(b.value)
        ),
        answer: String(count),
        why: L(
          `Mỗi số có hai khả năng, có mặt hoặc không: ${n} số cho 2^${n} = ${count} subset, tính cả \`[]\`. Mỗi node của decision tree là đúng một subset, nên tree có ${count} node.`,
          `Each number is either in or out: ${n} numbers give 2^${n} = ${count} subsets, \`[]\` included. Each node of the decision tree is exactly one subset, so the tree has ${count} nodes.`
        ),
      },
    })

    // At the first leaf: what does path hold once this call returns?
    const leafAsk = (): Predict => {
      const back = path.slice(0, -1)
      return {
        ask: L(
          `\`dfs\` ở \`${show(path)}\` không chọn thêm được số nào và trả về. Sau \`path.remove\` ở node cha, \`path\` là gì?`,
          `\`dfs\` at \`${show(path)}\` cannot choose anything more and returns. After \`path.remove\` in the parent, what is \`path\`?`
        ),
        options: distinct([opt(show(path)), opt(show(back)), opt(show([]))]),
        answer: show(back),
        why: L(
          `Chỉ số vừa chọn (${path.at(-1)}) bị xoá: \`path\` quay về đúng như trước lần chọn đó, \`${show(back)}\`, để vòng \`for\` của node cha thử số kế tiếp. \`res\` không đổi vì nó giữ bản copy.`,
          `Only the number just chosen (${path.at(-1)}) is removed: \`path\` goes back to exactly what it was before that choice, \`${show(back)}\`, so the parent's \`for\` loop can try the next number. \`res\` does not change because it holds a copy.`
        ),
      }
    }

    const dfs = (start: number, id: string) => {
      res.push([...path])
      let predict: Predict | undefined
      if (!askedBack && start >= n && path.length > 0) {
        askedBack = true
        predict = leafAsk()
      } else if (path.length === 1 && start === 2 && n >= 2) {
        const after = nums.slice(start)
        const others = nums.filter((v) => v !== path[0])
        predict = {
          ask: L(
            `Ở node \`${show(path)}\`, \`start = ${start}\`. Vòng \`for\` chọn tiếp được những số nào?`,
            `At node \`${show(path)}\`, \`start = ${start}\`. Which numbers can the \`for\` loop choose next?`
          ),
          options: distinct([
            ...(after.length ? [opt("after", L(`Chỉ ${list(after)}`, `Only ${list(after)}`))] : []),
            opt("all", L(`Mọi số khác: ${list(others)}`, `Every other number: ${list(others)}`)),
            opt("none", L("Không số nào", "None")),
          ]),
          answer: after.length ? "after" : "none",
          why: L(
            `\`i\` chạy từ \`start = ${start}\`, nên chỉ chọn số đứng **sau** ${path[0]} trong \`nums\`${after.length ? `: ${list(after)}` : ": không còn số nào"}. Chọn lại ${nums[0]} sẽ ra \`${show([path[0]!, nums[0]!])}\`, cùng subset với \`${show([nums[0]!, path[0]!])}\` đã có: \`start\` là thứ chặn duplicate.`,
            `\`i\` runs from \`start = ${start}\`, so it only picks numbers **after** ${path[0]} in \`nums\`${after.length ? `: ${list(after)}` : ": there are none"}. Picking ${nums[0]} again would give \`${show([path[0]!, nums[0]!])}\`, the same subset as \`${show([nums[0]!, path[0]!])}\` already found: \`start\` is what blocks duplicates.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`res.add(copy của ${show(path)})\`: subset thứ ${res.length}.${start >= n ? ` \`start = ${start}\`: không còn số nào để chọn.` : ""}`,
          `\`res.add(a copy of ${show(path)})\`: subset number ${res.length}.${start >= n ? ` \`start = ${start}\`: no number left to choose.` : ""}`
        ),
        lines: [9],
        views: draw(start),
        predict,
      })

      for (let i = start; i < n; i++) {
        const child = `${id}${i}`
        path.push(nums[i]!)
        onPath.push(child)
        nodes.push({ id: child, value: show(path).replace(/, /g, ",") })
        children[id] = [...(children[id] ?? []), child]
        edgeLabels[child] = `+${nums[i]}`
        t.frame({
          say: L(
            `\`i = ${i}\`: chọn ${nums[i]}, \`path.add(${nums[i]})\` → \`${show(path)}\`. Gọi \`dfs(start = ${i + 1})\`.`,
            `\`i = ${i}\`: choose ${nums[i]}, \`path.add(${nums[i]})\` → \`${show(path)}\`. Call \`dfs(start = ${i + 1})\`.`
          ),
          lines: [10, 11, 12],
          views: draw(start),
        })
        dfs(i + 1, child)
        const removed = path.pop()!
        onPath.pop()
        t.frame({
          say: L(
            `\`dfs\` trả về. Bỏ chọn: \`path.remove(path.size() - 1)\` xoá ${removed} → \`${show(path)}\`.`,
            `\`dfs\` returns. Unchoose: \`path.remove(path.size() - 1)\` removes ${removed} → \`${show(path)}\`.`
          ),
          lines: [13],
          views: draw(start),
        })
      }
    }

    dfs(0, "s")

    t.frame({
      say: L(
        `\`dfs\` ở root trả về: ${res.length} subset, theo thứ tự DFS đi decision tree.`,
        `The root's \`dfs\` returns: ${res.length} subsets, in the order DFS walks the decision tree.`
      ),
      lines: [4],
      views: draw(null),
    })
  },
}
