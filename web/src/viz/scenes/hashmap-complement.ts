import type { Predict, Scene, Tone, View } from "../types"
import { INTS_HINT, L, checkInts, formatInts, opt, parseInts } from "./helpers"

const CODE_VI = `int[] twoSum(int[] nums, int target) {
    // value → index, chỉ gồm các số đã đi qua
    Map<Integer, Integer> indexOf = new HashMap<>();
    for (int i = 0; i < nums.length; i++) {
        int need = target - nums[i];         // số cần tìm
        if (indexOf.containsKey(need)) {     // đã gặp ở phía trước
            return new int[]{indexOf.get(need), i};
        }
        indexOf.put(nums[i], i);             // hỏi xong mới ghi
    }
    return new int[0];                       // không có pair nào
}`

const CODE_EN = `int[] twoSum(int[] nums, int target) {
    // value → index, only numbers already passed
    Map<Integer, Integer> indexOf = new HashMap<>();
    for (int i = 0; i < nums.length; i++) {
        int need = target - nums[i];         // the number we look for
        if (indexOf.containsKey(need)) {     // seen earlier
            return new int[]{indexOf.get(need), i};
        }
        indexOf.put(nums[i], i);             // ask first, then write
    }
    return new int[0];                       // no pair
}`

/** Two Sum with a hash map: at each number, ask the map for its complement, then remember it */
export const hashmapComplement: Scene<number[], { target: number }> = {
  id: "hashmap-complement",
  title: L("Hash map: Two Sum tra complement", "Hash map: Two Sum by looking up the complement"),
  code: { vi: CODE_VI, en: CODE_EN },
  params: { target: { default: 10, min: -999, max: 999 } },
  input: {
    default: "8, 5, 11, 6, 3, 4",
    hint: INTS_HINT,
    parse: parseInts,
    validate: (nums) => checkInts(nums, { minLength: 2, maxLength: 10, min: -99, max: 99 }),
    format: formatInts,
  },
  trace(nums, t, { target }) {
    const indexOf = new Map<number, number>()
    let askedWrite = false
    let askedSelf = false
    let askedFound = false

    const draw = (
      i: number,
      vars: { x?: number; need?: number },
      tones: Record<number, Tone> = {},
      mapTone: Record<string, Tone> = {}
    ): View[] => [
      {
        kind: "array",
        id: "nums",
        label: "nums",
        values: nums,
        pointers: [{ name: "i", index: i }],
        tones,
      },
      {
        kind: "map",
        id: "indexOf",
        label: L("indexOf (value → index)", "indexOf (value → index)"),
        entries: [...indexOf].map(([key, value]) => ({ key, value })),
        tones: mapTone,
      },
      {
        kind: "vars",
        id: "vars",
        vars: [
          { name: "target", value: target },
          { name: "i", value: i < 0 ? "-" : i },
          { name: "x", value: vars.x ?? "-" },
          { name: "need", value: vars.need ?? "-" },
        ],
      },
    ]

    t.frame({
      say: L(
        "Map `indexOf` rỗng: chưa đi qua số nào.",
        "The map `indexOf` is empty: no number passed yet."
      ),
      lines: [2, 3],
      views: draw(-1, {}),
    })

    for (let i = 0; i < nums.length; i++) {
      const x = nums[i]!
      const need = target - x
      t.frame({
        say: L(
          `\`i = ${i}\`, \`x = ${x}\`: cần \`need = ${target} - ${x} = ${need}\`.`,
          `\`i = ${i}\`, \`x = ${x}\`: we need \`need = ${target} - ${x} = ${need}\`.`
        ),
        lines: [4, 5],
        views: draw(i, { x, need }, { [i]: "link" }),
      })

      const j = indexOf.get(need)
      const found = j !== undefined
      let predict: Predict | undefined
      if (!found && need === x && !askedSelf) {
        askedSelf = true
        predict = {
          ask: L(
            `\`need = ${need}\` bằng chính \`x\`. Map có ${need} chưa?`,
            `\`need = ${need}\` is \`x\` itself. Does the map have ${need} yet?`
          ),
          options: [
            opt("yes", L(`Có: chính \`x\` ở index ${i}`, `Yes: \`x\` itself at index ${i}`)),
            opt("no", L("Chưa có", "Not yet")),
          ],
          answer: "no",
          why: L(
            `Code hỏi map **trước** khi ghi \`x\`, nên map chỉ chứa các số đứng trước index ${i}. Nhờ vậy ${x} không bị ghép với chính nó.`,
            `The code asks the map **before** writing \`x\`, so the map only holds numbers before index ${i}. That is why ${x} is never paired with itself.`
          ),
        }
      } else if (found && !askedFound) {
        askedFound = true
        predict = {
          ask: L(`Map có ${need} không?`, `Does the map have ${need}?`),
          options: [
            opt("no", L("Chưa có", "Not yet")),
            opt(`at${j}`, L(`Có, ở index ${j}`, `Yes, at index ${j}`)),
            opt(`at${i}`, L(`Có, ở index ${i}`, `Yes, at index ${i}`)),
          ],
          answer: `at${j}`,
          why: L(
            `Số ${need} đã đi qua ở index ${j} và được ghi vào map lúc đó (\`${need}:${j}\`). Đáp án là [${j}, ${i}].`,
            `${need} was passed at index ${j} and written into the map then (\`${need}:${j}\`). The answer is [${j}, ${i}].`
          ),
        }
      } else if (!found && i === 0 && !askedWrite) {
        askedWrite = true
        predict = {
          ask: L(
            `Map chưa có ${need}. Code làm gì với ${x}?`,
            `The map has no ${need}. What does the code do with ${x}?`
          ),
          options: [
            opt("skip", L(`Bỏ qua ${x}, đi tiếp`, `Skip ${x}, move on`)),
            opt("put", L(`Ghi \`${x}:${i}\` vào map`, `Write \`${x}:${i}\` into the map`)),
          ],
          answer: "put",
          why: L(
            `Số nào đến sau mà cần ${x} sẽ hỏi map. Không ghi \`${x}:${i}\` thì lúc đó map trả lời "chưa có" và bỏ sót đáp án.`,
            `A later number that needs ${x} will ask the map. Without \`${x}:${i}\` the map would say "not yet" and the answer would be missed.`
          ),
        }
      }
      t.frame({
        say: predict
          ? L(`Hỏi map: có \`${need}\` chưa?`, `Ask the map: is \`${need}\` there?`)
          : found
            ? L(
                `Hỏi map: có \`${need}\` ở index ${j}.`,
                `Ask the map: \`${need}\` is at index ${j}.`
              )
            : L(`Hỏi map: chưa có \`${need}\`.`, `Ask the map: no \`${need}\` yet.`),
        lines: [6],
        // A question must not be answered by the highlight
        views: draw(
          i,
          { x, need },
          { [i]: "link" },
          found && !predict ? { [String(need)]: "ok" } : {}
        ),
        predict,
      })
      if (found) {
        t.frame({
          say: L(
            `Trả về [${j}, ${i}]: ${need} + ${x} = ${target}.`,
            `Return [${j}, ${i}]: ${need} + ${x} = ${target}.`
          ),
          lines: [7],
          views: draw(i, { x, need }, { [j]: "ok", [i]: "ok" }, { [String(need)]: "ok" }),
        })
        return
      }
      const overwrite = indexOf.has(x)
      indexOf.set(x, i)
      t.frame({
        say: overwrite
          ? L(
              `Ghi \`${x}:${i}\` vào map (đè index cũ của ${x}).`,
              `Write \`${x}:${i}\` into the map (over the old index of ${x}).`
            )
          : L(
              `Ghi \`${x}:${i}\` vào map rồi đi tiếp.`,
              `Write \`${x}:${i}\` into the map and move on.`
            ),
        lines: [9],
        views: draw(i, { x, need }, { [i]: "link" }, { [String(x)]: "ok" }),
      })
    }
    t.frame({
      say: L(
        `Hết array, không có pair nào có tổng ${target}.`,
        `End of the array: no pair sums to ${target}.`
      ),
      lines: [11],
      views: draw(nums.length, {}),
    })
  },
}
