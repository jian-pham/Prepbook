import { describe, expect, it } from "vitest"
import { EPOCH, withDefaultTopics } from "@/notebook/migrate"
import { mistakeLog, weekTrend, type MistakeSummary } from "@/notebook/mistakes"
import {
  emptyNotebook,
  type Attempt,
  type Notebook,
  type Outcome,
  type Pattern,
  type Problem,
} from "@/notebook/schema"

const NOW = Date.parse("2026-11-16T12:00:00")
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString()

function pattern(id: string, topicId: string, extra: Partial<Pattern> = {}): Pattern {
  return {
    id,
    updatedAt: EPOCH,
    topicId,
    phaseId: null,
    name: id,
    order: 0,
    theory: false,
    sections: {},
    requires: [],
    related: [],
    createdAt: EPOCH,
    ...extra,
  }
}

function problem(id: string, patternIds: string[], extra: Partial<Problem> = {}): Problem {
  return {
    id,
    updatedAt: EPOCH,
    url: `https://leetcode.com/problems/${id}/`,
    title: `Problem ${id}`,
    level: "medium",
    patternIds,
    notes: "",
    variants: {},
    createdAt: EPOCH,
    ...extra,
  }
}

let seq = 0
function attempt(
  problemId: string,
  at: string,
  mistakes: string[],
  extra: Partial<Attempt> & { outcome?: Outcome } = {}
): Attempt {
  return {
    id: `a${String(++seq).padStart(3, "0")}`,
    updatedAt: at,
    problemId,
    at,
    minutes: 20,
    outcome: "hint",
    mistakes,
    note: "",
    code: "",
    lang: "",
    ...extra,
  }
}

function notebook(parts: { patterns: Pattern[]; problems: Problem[]; attempts: Attempt[] }) {
  const nb: Notebook = withDefaultTopics(emptyNotebook(), "vi")
  const map = <T extends { id: string }>(list: T[]) =>
    Object.fromEntries(list.map((x) => [x.id, x]))
  return {
    ...nb,
    patterns: map(parts.patterns),
    problems: map(parts.problems),
    attempts: map(parts.attempts),
  }
}

const byTag = (log: MistakeSummary[], tag: string) => log.find((s) => s.tag === tag)

describe("mistakeLog", () => {
  const patterns = [
    pattern("pt_win", "t_dsa", { name: "Sliding Window" }),
    pattern("pt_two", "t_dsa", { name: "Two Pointers" }),
    pattern("pt_bs", "t_dsa", { name: "Binary Search" }),
    pattern("pt_jvm", "t_java", { name: "JVM" }),
    pattern("pt_gone", "t_dsa", { name: "Deleted", deleted: true }),
  ]
  const problems = [
    problem("p1", ["pt_win", "pt_two"]),
    problem("p2", ["pt_win", "pt_gone"]),
    problem("p3", ["pt_bs"]),
    problem("p4", ["pt_jvm"]),
    problem("p5", ["pt_win"], { deleted: true }),
  ]

  it("counts each tag all time, in the last 30 days and week by week", () => {
    const nb = notebook({
      patterns,
      problems,
      attempts: [
        attempt("p1", daysAgo(0), ["edge"]),
        attempt("p2", daysAgo(3), ["edge", "boundary"]),
        attempt("p3", daysAgo(9), ["edge"]),
        attempt("p1", daysAgo(13), ["boundary"]),
        attempt("p3", daysAgo(40), ["edge"]),
      ],
    })
    const log = mistakeLog(nb, NOW)
    expect(log.map((s) => s.tag)).toEqual(["edge", "boundary"])
    expect(byTag(log, "edge")).toMatchObject({ total: 4, recent: 3, thisWeek: 2, lastWeek: 1 })
    expect(byTag(log, "boundary")).toMatchObject({ total: 2, recent: 2, thisWeek: 1, lastWeek: 1 })
    expect(weekTrend(byTag(log, "edge")!)).toBe("up")
    expect(weekTrend(byTag(log, "boundary")!)).toBe("same")
  })

  it("leaves out imported, deleted and untagged attempts, deleted problems and unknown tags", () => {
    const nb = notebook({
      patterns,
      problems,
      attempts: [
        attempt("p1", daysAgo(1), ["bug"]),
        attempt("p1", daysAgo(1), ["bug"], { imported: true }),
        attempt("p1", daysAgo(1), ["bug"], { deleted: true }),
        attempt("p5", daysAgo(1), ["bug"]),
        attempt("p1", daysAgo(1), []),
        attempt("p1", daysAgo(1), ["no-such-tag", "bug", "bug"]),
      ],
    })
    const log = mistakeLog(nb, NOW)
    expect(log).toHaveLength(1)
    expect(log[0]).toMatchObject({ tag: "bug", total: 2 })
  })

  it("lists the attempts latest first, with the problem and its live patterns", () => {
    const old = attempt("p2", daysAgo(5), ["api"], { note: "forgot getOrDefault" })
    const recent = attempt("p1", daysAgo(1), ["api"], { outcome: "solution" })
    const nb = notebook({ patterns, problems, attempts: [old, recent] })
    const [api] = mistakeLog(nb, NOW)
    expect(api!.hits.map((h) => h.attempt.id)).toEqual([recent.id, old.id])
    expect(api!.hits[0]!.problem.id).toBe("p1")
    expect(api!.hits[0]!.patterns.map((p) => p.name)).toEqual(["Sliding Window", "Two Pointers"])
    // The deleted pattern is not named
    expect(api!.hits[1]!.patterns.map((p) => p.name)).toEqual(["Sliding Window"])
    expect(api!.hits[1]!.attempt.note).toBe("forgot getOrDefault")
  })

  it("ranks the patterns where a tag happens most", () => {
    const nb = notebook({
      patterns,
      problems,
      attempts: [
        attempt("p3", daysAgo(1), ["edge"]),
        attempt("p1", daysAgo(2), ["edge"]),
        attempt("p2", daysAgo(3), ["edge"]),
      ],
    })
    const [edge] = mistakeLog(nb, NOW)
    expect(edge!.patterns.map((p) => [p.pattern.name, p.count])).toEqual([
      ["Sliding Window", 2],
      // Ties: the latest first
      ["Binary Search", 1],
      ["Two Pointers", 1],
    ])
  })

  it("filters by topic: only problems of the topic, only its patterns", () => {
    const nb = notebook({
      patterns,
      problems: [...problems, problem("p6", ["pt_win", "pt_jvm"])],
      attempts: [
        attempt("p4", daysAgo(1), ["api"]),
        attempt("p6", daysAgo(2), ["api"]),
        attempt("p1", daysAgo(2), ["edge"]),
      ],
    })
    const java = mistakeLog(nb, NOW, "t_java")
    expect(java.map((s) => [s.tag, s.total])).toEqual([["api", 2]])
    expect(java[0]!.patterns.map((p) => p.pattern.name)).toEqual(["JVM"])
    const dsa = mistakeLog(nb, NOW, "t_dsa")
    expect(dsa.map((s) => [s.tag, s.total])).toEqual([
      ["edge", 1],
      ["api", 1],
    ])
    expect(byTag(dsa, "api")!.hits[0]!.patterns.map((p) => p.name)).toEqual(["Sliding Window"])
    expect(mistakeLog(nb, NOW)).toHaveLength(2)
  })

  it("orders tags by recent count, then all time, then the tag list", () => {
    const nb = notebook({
      patterns,
      problems,
      attempts: [
        attempt("p1", daysAgo(50), ["pattern"]),
        attempt("p1", daysAgo(51), ["pattern"]),
        attempt("p1", daysAgo(1), ["complexity"]),
        attempt("p1", daysAgo(60), ["bug"]),
        attempt("p1", daysAgo(2), ["boundary"]),
      ],
    })
    expect(mistakeLog(nb, NOW).map((s) => s.tag)).toEqual([
      "boundary",
      "complexity",
      "pattern",
      "bug",
    ])
  })

  it("is empty without tagged attempts", () => {
    expect(mistakeLog(notebook({ patterns, problems, attempts: [] }), NOW)).toEqual([])
  })
})
