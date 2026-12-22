import type { Localized, Predict, Scene, Tone, View } from "../types"
import { L, list, opt } from "./helpers"

const CODE_VI = `class TrieNode {
    TrieNode[] children = new TrieNode[26];  // child theo c - 'a'
    boolean isEnd;                           // có từ kết thúc ở đây
}
TrieNode root = new TrieNode();

void insert(String word) {
    TrieNode node = root;
    for (char c : word.toCharArray()) {
        if (node.children[c - 'a'] == null)
            node.children[c - 'a'] = new TrieNode(); // chưa có: tạo
        node = node.children[c - 'a'];               // đi xuống
    }
    node.isEnd = true;
}

TrieNode walk(String s) {                // null nếu rơi khỏi trie
    TrieNode node = root;
    for (char c : s.toCharArray()) {
        node = node.children[c - 'a'];
        if (node == null) return null;
    }
    return node;
}

boolean search(String w) {
    TrieNode n = walk(w);
    return n != null && n.isEnd;         // phải KẾT THÚC ở đây
}
boolean startsWith(String p) { return walk(p) != null; }`

const CODE_EN = `class TrieNode {
    TrieNode[] children = new TrieNode[26];  // child by c - 'a'
    boolean isEnd;                           // a word ends here
}
TrieNode root = new TrieNode();

void insert(String word) {
    TrieNode node = root;
    for (char c : word.toCharArray()) {
        if (node.children[c - 'a'] == null)
            node.children[c - 'a'] = new TrieNode(); // missing: create
        node = node.children[c - 'a'];               // go down
    }
    node.isEnd = true;
}

TrieNode walk(String s) {                // null if it falls off the trie
    TrieNode node = root;
    for (char c : s.toCharArray()) {
        node = node.children[c - 'a'];
        if (node == null) return null;
    }
    return node;
}

boolean search(String w) {
    TrieNode n = walk(w);
    return n != null && n.isEnd;         // must END here
}
boolean startsWith(String p) { return walk(p) != null; }`

interface TrieInput {
  words: string[]
  query: string
}

const MAX_WORDS = 5
const MAX_LETTERS = 6
const MAX_NODES = 18

/** Every prefix of the words (the trie's nodes, the root being "") */
const prefixes = (words: string[]) => {
  const out = new Set<string>([""])
  for (const word of words) for (let k = 1; k <= word.length; k++) out.add(word.slice(0, k))
  return out
}

/** Insert words into a trie, then ask search and startsWith for one query */
export const trieInsertSearch: Scene<TrieInput> = {
  id: "trie-insert-search",
  title: L("Trie: insert, search và startsWith", "Trie: insert, search and startsWith"),
  code: { vi: CODE_VI, en: CODE_EN },
  input: {
    default: "app apple bat ? appl",
    hint: L(
      "các từ để insert (chữ thường a-z), rồi `?` và một từ để tìm: `app apple bat ? appl`",
      "the words to insert (lowercase a-z), then `?` and one word to look up: `app apple bat ? appl`"
    ),
    parse: (text) => {
      const parts = text.split("?")
      if (parts.length !== 2) return null
      const split = (part: string) =>
        part
          .trim()
          .split(/[\s,;]+/)
          .filter(Boolean)
      const words = split(parts[0]!)
      const query = split(parts[1]!)
      if (words.length === 0 || query.length !== 1) return null
      if (![...words, ...query].every((w) => /^[a-z]+$/.test(w))) return null
      return { words, query: query[0]! }
    },
    validate: ({ words, query }): Localized | null => {
      if (words.length > MAX_WORDS) {
        return L(`Tối đa ${MAX_WORDS} từ.`, `At most ${MAX_WORDS} words.`)
      }
      if ([...words, query].some((w) => w.length > MAX_LETTERS)) {
        return L(`Mỗi từ tối đa ${MAX_LETTERS} chữ.`, `At most ${MAX_LETTERS} letters per word.`)
      }
      if (prefixes(words).size > MAX_NODES) {
        return L(
          `Trie sẽ có hơn ${MAX_NODES} node: bớt từ, hoặc chọn các từ chung prefix.`,
          `The trie would have more than ${MAX_NODES} nodes: use fewer words, or words sharing prefixes.`
        )
      }
      return null
    },
    format: ({ words, query }) => `${words.join(" ")} ? ${query}`,
  },
  trace({ words, query }, t) {
    // A node is named by its prefix: "" is the root, "ap" the node under a → p
    const made = new Set<string>([""])
    const ends = new Set<string>()
    const id = (prefix: string) => `p:${prefix}`
    let askedNew = false

    const draw = (
      at: string | null,
      { path = "", tones = {} as Record<string, Tone>, fresh = "" } = {}
    ): View[] => {
      const nodes = [...made].sort()
      const children: Record<string, string[]> = {}
      const edgeLabels: Record<string, string> = {}
      const edgeTones: Record<string, Tone> = {}
      const toned: Record<string, Tone> = {}
      for (const prefix of nodes) {
        if (prefix === "") continue
        const parent = prefix.slice(0, -1)
        // Sorted, so children come in letter order, like children[c - 'a']
        children[id(parent)] = [...(children[id(parent)] ?? []), id(prefix)]
        edgeLabels[id(prefix)] = prefix.at(-1)!
      }
      for (let k = 1; k <= path.length; k++) {
        edgeTones[id(path.slice(0, k))] = "link"
        toned[id(path.slice(0, k))] = "link"
      }
      if (fresh) toned[id(fresh)] = "warn"
      Object.assign(toned, tones)
      return [
        {
          kind: "tree",
          id: "trie",
          label: L(
            "trie · chữ nằm trên edge, viền đôi: isEnd = true",
            "trie · letters sit on the edges, a double outline: isEnd = true"
          ),
          root: id(""),
          nodes: nodes.map((prefix) => ({
            id: id(prefix),
            value: prefix === "" ? "root" : "",
            tone: toned[id(prefix)],
            end: ends.has(prefix),
          })),
          children,
          edgeLabels,
          edgeTones,
          current: at === null ? undefined : id(at),
        },
        {
          kind: "vars",
          id: "vars",
          vars: [
            { name: "prefix", value: at === null ? "null" : `"${at}"` },
            { name: "words", value: [...ends].sort().join(", ") || "-" },
          ],
        },
      ]
    }

    t.frame({
      say: L(
        "Trie rỗng: chỉ có `root`. Mỗi node ứng với một prefix: đường đi từ root, đọc các chữ trên edge.",
        "An empty trie: just the `root`. Each node stands for a prefix: the path from the root, reading the letters on the edges."
      ),
      lines: [5],
      views: draw(""),
    })

    for (const word of words) {
      const shared = [...word].findIndex((_, k) => !made.has(word.slice(0, k + 1)))
      const reused = shared === -1 ? word.length : shared
      const created = word.length - reused
      let predict: Predict | undefined
      if (!askedNew && reused > 0) {
        askedNew = true
        predict = {
          ask: L(
            `Insert "${word}". Prefix "${word.slice(0, reused)}" đã có trong trie. Tạo thêm bao nhiêu node mới?`,
            `Insert "${word}". The prefix "${word.slice(0, reused)}" is already in the trie. How many new nodes are created?`
          ),
          options: [opt(created), opt(word.length), opt(reused)].filter(
            (o, k, all) => all.findIndex((x) => x.value === o.value) === k
          ),
          answer: String(created),
          why: L(
            `${reused} chữ đầu đi theo các node đã có (\`children[c - 'a'] != null\`), chỉ ${created} chữ sau mới tạo node. Các từ chung prefix dùng chung node: đó là cách trie tiết kiệm.`,
            `The first ${reused} letters follow existing nodes (\`children[c - 'a'] != null\`); only the last ${created} create nodes. Words sharing a prefix share its nodes: that is how a trie saves space.`
          ),
        }
      }
      t.frame({
        say: L(
          `\`insert("${word}")\`: \`node = root\`.`,
          `\`insert("${word}")\`: \`node = root\`.`
        ),
        lines: [7, 8],
        views: draw(""),
        predict,
      })
      for (let k = 1; k <= word.length; k++) {
        const prefix = word.slice(0, k)
        const c = word[k - 1]!
        const isNew = !made.has(prefix)
        made.add(prefix)
        t.frame({
          say: isNew
            ? L(
                `\`c = '${c}'\`: \`children['${c}' - 'a']\` là null, tạo node mới rồi đi xuống. Giờ ở prefix "${prefix}".`,
                `\`c = '${c}'\`: \`children['${c}' - 'a']\` is null, create a node and go down. Now at the prefix "${prefix}".`
              )
            : L(
                `\`c = '${c}'\`: đã có child '${c}', đi xuống, không tạo gì. Giờ ở prefix "${prefix}".`,
                `\`c = '${c}'\`: the child '${c}' exists, go down, nothing created. Now at the prefix "${prefix}".`
              ),
          lines: isNew ? [9, 10, 11, 12] : [9, 10, 12],
          views: draw(prefix, { path: prefix, fresh: isNew ? prefix : "" }),
        })
      }
      ends.add(word)
      t.frame({
        say: L(
          `Hết chữ: \`node.isEnd = true\`. Node "${word}" đánh dấu một từ kết thúc ở đây.`,
          `No letters left: \`node.isEnd = true\`. The node "${word}" marks that a word ends here.`
        ),
        lines: [14],
        views: draw(word, { path: word, tones: { [id(word)]: "ok" } }),
      })
    }

    const found = made.has(query)
    const isWord = ends.has(query)
    const verdict = (s: boolean, p: boolean) => `search = ${s}, startsWith = ${p}`
    t.frame({
      say: L(
        `Tìm "${query}": cả \`search\` và \`startsWith\` đều gọi \`walk("${query}")\` từ root.`,
        `Look up "${query}": both \`search\` and \`startsWith\` call \`walk("${query}")\` from the root.`
      ),
      lines: [26, 27, 17, 18],
      views: draw(""),
      predict: {
        ask: L(
          `Trie có các từ ${list(words.map((w) => `"${w}"`))}. Với "${query}", \`search\` và \`startsWith\` trả về gì?`,
          `The trie holds ${list(words.map((w) => `"${w}"`))}. For "${query}", what do \`search\` and \`startsWith\` return?`
        ),
        options: [
          opt("tt", verdict(true, true)),
          opt("ft", verdict(false, true)),
          opt("ff", verdict(false, false)),
        ],
        answer: isWord ? "tt" : found ? "ft" : "ff",
        why: isWord
          ? L(
              `\`walk\` đi hết "${query}" và dừng ở node có \`isEnd = true\`: "${query}" là một từ đã insert, nên cả hai là true.`,
              `\`walk\` follows all of "${query}" and stops at a node with \`isEnd = true\`: "${query}" was inserted, so both are true.`
            )
          : found
            ? L(
                `\`walk\` đi hết "${query}" nhưng node cuối có \`isEnd = false\`: có từ bắt đầu bằng "${query}", nhưng chưa từ nào **kết thúc** ở đó. \`startsWith\` chỉ cần node tồn tại; \`search\` cần cả \`isEnd\`.`,
                `\`walk\` follows all of "${query}" but the last node has \`isEnd = false\`: some word starts with "${query}", yet none **ends** there. \`startsWith\` only needs the node to exist; \`search\` also needs \`isEnd\`.`
              )
            : L(
                `\`walk\` rơi khỏi trie trước khi hết "${query}": không từ nào bắt đầu bằng "${query}", nên cả hai là false.`,
                `\`walk\` falls off the trie before "${query}" ends: no word starts with "${query}", so both are false.`
              ),
      },
    })

    let reached = ""
    for (let k = 1; k <= query.length; k++) {
      const prefix = query.slice(0, k)
      const c = query[k - 1]!
      if (!made.has(prefix)) {
        t.frame({
          say: L(
            `\`c = '${c}'\`: \`node.children['${c}' - 'a']\` là null. \`walk\` trả về null: rơi khỏi trie sau "${reached}".`,
            `\`c = '${c}'\`: \`node.children['${c}' - 'a']\` is null. \`walk\` returns null: it fell off the trie after "${reached}".`
          ),
          lines: [19, 20, 21],
          views: draw(null, { path: reached, tones: reached ? { [id(reached)]: "danger" } : {} }),
        })
        break
      }
      reached = prefix
      t.frame({
        say: L(
          `\`c = '${c}'\`: có child '${c}', đi xuống. Prefix "${prefix}".`,
          `\`c = '${c}'\`: the child '${c}' exists, go down. Prefix "${prefix}".`
        ),
        lines: [19, 20, 21],
        views: draw(prefix, { path: prefix }),
      })
    }

    const endTone: Record<string, Tone> = found ? { [id(query)]: isWord ? "ok" : "warn" } : {}
    t.frame({
      say: !found
        ? L(
            `\`search("${query}") = false\`, \`startsWith("${query}") = false\`: không có từ nào bắt đầu bằng "${query}".`,
            `\`search("${query}") = false\`, \`startsWith("${query}") = false\`: no word starts with "${query}".`
          )
        : isWord
          ? L(
              `\`walk\` trả về node "${query}", \`isEnd = true\`: \`search = true\`, \`startsWith = true\`. "${query}" là một từ.`,
              `\`walk\` returns the node "${query}", \`isEnd = true\`: \`search = true\`, \`startsWith = true\`. "${query}" is a word.`
            )
          : L(
              `\`walk\` trả về node "${query}", nhưng \`isEnd = false\`: \`search = false\`, \`startsWith = true\`. "${query}" chỉ là prefix.`,
              `\`walk\` returns the node "${query}", but \`isEnd = false\`: \`search = false\`, \`startsWith = true\`. "${query}" is only a prefix.`
            ),
      lines: found ? [23, 28, 30] : [28, 30],
      views: draw(found ? query : null, { path: found ? query : reached, tones: endTone }),
    })
  },
}
