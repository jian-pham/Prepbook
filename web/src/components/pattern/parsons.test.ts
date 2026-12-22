import { describe, expect, it } from "vitest"
import {
  diffLines,
  misplaced,
  moveItem,
  normalizeCode,
  parseParsons,
  sameCode,
  shuffledOrder,
  sideBySide,
  type ParsonsLine,
} from "@/components/pattern/parsons"

const SOURCE = [
  "title: Longest window without repeats",
  "---",
  "int left = 0, best = 0;",
  "for (int right = 0; right < s.length(); right++) {",
  "    count[s.charAt(right)]++;                       // @key",
  "    while (count[s.charAt(right)] > 1) {            // @key",
  "        count[s.charAt(left++)]--;                  // @key",
  "    }",
  "    best = Math.max(best, right - left + 1);        // @key",
  "}",
  "return best;",
].join("\n")

const linesOf = (...codes: string[]): ParsonsLine[] => codes.map((code) => ({ code, key: false }))

describe("parseParsons", () => {
  it("reads the title and the code; // @key marks a key line and is cut", () => {
    const result = parseParsons(SOURCE)
    expect(result.ok && result.spec).toEqual({
      title: "Longest window without repeats",
      lines: [
        { code: "int left = 0, best = 0;", key: false },
        { code: "for (int right = 0; right < s.length(); right++) {", key: false },
        { code: "    count[s.charAt(right)]++;", key: true },
        { code: "    while (count[s.charAt(right)] > 1) {", key: true },
        { code: "        count[s.charAt(left++)]--;", key: true },
        { code: "    }", key: false },
        { code: "    best = Math.max(best, right - left + 1);", key: true },
        { code: "}", key: false },
        { code: "return best;", key: false },
      ],
    })
  })

  it("skips blank lines, drops the shared indentation and reads tabs as 4 spaces", () => {
    const result = parseParsons(
      ["", "TITLE:  T  ", "", "---", "", "  if (a) {", "  \tb();  //@key ", "", "  }", ""].join(
        "\r\n"
      )
    )
    expect(result.ok && result.spec).toEqual({
      title: "T",
      lines: [
        { code: "if (a) {", key: false },
        { code: "    b();", key: true },
        { code: "}", key: false },
      ],
    })
  })

  it("needs no title, and keeps a // comment that is not the marker", () => {
    const result = parseParsons("---\nx++; // grow // @key\n")
    expect(result.ok && result.spec).toEqual({
      title: undefined,
      lines: [{ code: "x++; // grow", key: true }],
    })
  })

  const errorOf = (source: string) => {
    const result = parseParsons(source)
    return result.ok ? undefined : result.error
  }

  it("reports a malformed block", () => {
    expect(errorOf("title: T\nint x = 0; // @key")).toEqual({ code: "noRule" })
    expect(errorOf("title: T\n---\n\n  \n")).toEqual({ code: "noCode" })
    expect(errorOf("---\nint x = 0;\n")).toEqual({ code: "noKey" })
    expect(errorOf("title: T\njust words\n---\nx; // @key")).toEqual({ code: "badLine", line: 2 })
    expect(errorOf("\nlang: java\n---\nx; // @key")).toEqual({
      code: "unknownKey",
      line: 2,
      key: "lang",
    })
  })
})

describe("shuffledOrder", () => {
  const result = parseParsons(SOURCE)
  const lines = result.ok ? result.spec.lines : []

  it("is a permutation, the same every time, and never the right order", () => {
    const order = shuffledOrder(lines)
    expect([...order].sort((a, b) => a - b)).toEqual(lines.map((_, i) => i))
    expect(shuffledOrder(lines)).toEqual(order)
    expect(misplaced(lines, order)).toContain(true)
  })

  it("never lands in order, even for two lines or with repeated lines", () => {
    for (const two of [linesOf("a", "b"), linesOf("b", "a"), linesOf("}", "x", "}", "y")]) {
      expect(misplaced(two, shuffledOrder(two))).toContain(true)
    }
  })

  it("leaves lines that all read the same as they are", () => {
    expect(shuffledOrder(linesOf("}", "}"))).toHaveLength(2)
    expect(shuffledOrder(linesOf("x"))).toEqual([0])
  })
})

describe("misplaced", () => {
  it("compares the text at each place, so two equal lines can swap", () => {
    const lines = linesOf("a", "}", "b", "}")
    expect(misplaced(lines, [0, 3, 2, 1])).toEqual([false, false, false, false])
    expect(misplaced(lines, [2, 1, 0, 3])).toEqual([true, false, true, false])
  })
})

describe("moveItem", () => {
  it("moves one item and leaves the input alone", () => {
    const order = [0, 1, 2, 3]
    expect(moveItem(order, 2, 1)).toEqual([0, 2, 1, 3])
    expect(moveItem(order, 0, 3)).toEqual([1, 2, 3, 0])
    expect(order).toEqual([0, 1, 2, 3])
  })
})

describe("normalizeCode / sameCode", () => {
  it("ignores spacing around symbols and trailing comments", () => {
    expect(normalizeCode("  for (int i = 0; i < n; i++) {  // loop")).toBe("for(int i=0;i<n;i++){")
    expect(sameCode("best = Math.max(best, r - l + 1);", "best=Math.max(best,r-l+1);")).toBe(true)
    expect(sameCode("int  x = 0;", "int x=0;")).toBe(true)
  })

  it("still tells words apart, and keeps // inside a string", () => {
    expect(sameCode("intx = 0;", "int x = 0;")).toBe(false)
    expect(sameCode('s = "a//b";', 's = "a//c";')).toBe(false)
    expect(normalizeCode('s = "a\\"//b"; // c')).toBe('s="a\\"//b";')
  })
})

describe("diffLines", () => {
  const original = ["int a = 0;", "// a comment only", "for (;;) {", "    a++;", "}"]

  it("matches lines ignoring whitespace; blank and comment-only lines are left out", () => {
    expect(diffLines("int a=0;\n\nfor(;;){\n  a++;\n}\n", original)).toEqual([
      { kind: "same", user: "int a=0;", original: "int a = 0;" },
      { kind: "same", user: "for(;;){", original: "for (;;) {" },
      { kind: "same", user: "  a++;", original: "    a++;" },
      { kind: "same", user: "}", original: "}" },
    ])
  })

  it("marks lines missing from the user's code and lines it has extra", () => {
    expect(diffLines("int a = 0;\nfor (;;) {\n    a--;\n}\nreturn a;", original)).toEqual([
      { kind: "same", user: "int a = 0;", original: "int a = 0;" },
      { kind: "same", user: "for (;;) {", original: "for (;;) {" },
      { kind: "missing", original: "    a++;" },
      { kind: "extra", user: "    a--;" },
      { kind: "same", user: "}", original: "}" },
      { kind: "extra", user: "return a;" },
    ])
  })

  it("shows everything missing for an empty text", () => {
    expect(diffLines("", ["x;", "y;"])).toEqual([
      { kind: "missing", original: "x;" },
      { kind: "missing", original: "y;" },
    ])
  })
})

describe("sideBySide", () => {
  it("pairs the extra and missing lines between two matching ones", () => {
    expect(
      sideBySide([
        { kind: "same", user: "a", original: "a" },
        { kind: "missing", original: "b" },
        { kind: "missing", original: "c" },
        { kind: "extra", user: "B" },
        { kind: "same", user: "d", original: "d" },
        { kind: "extra", user: "e" },
      ])
    ).toEqual([
      { same: true, user: "a", original: "a" },
      { same: false, user: "B", original: "b" },
      { same: false, user: undefined, original: "c" },
      { same: true, user: "d", original: "d" },
      { same: false, user: "e", original: undefined },
    ])
  })
})
