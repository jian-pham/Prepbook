import { describe, expect, it } from "vitest"
import { buildContent } from "@/content/load"
import { dayKey } from "@/lib/dates"
import { EPOCH, patternFromItem, withDefaultTopics } from "@/notebook/migrate"
import { roadmapPath, type PathPhase } from "@/notebook/path"
import {
  FALLBACK_PATTERN_MINUTES,
  hasFastTrack,
  interviewPlan,
  keptOnFast,
  parseDay,
  patternsLeft,
  timeLeft,
  topicPlan,
  topicTrack,
  type PlannedPattern,
  type Track,
} from "@/notebook/plan"
import { emptyNotebook, type Notebook, type Pattern, type Phase } from "@/notebook/schema"
import { patternIdFor, samplesFrom } from "@/notebook/suggestions"
import { learnNext, type TodayInput } from "@/notebook/today"

const NOW = Date.parse("2026-11-16T12:00:00Z")
/** The local day `n` days from NOW, as YYYY-MM-DD */
const inDays = (n: number) => {
  const d = new Date(NOW)
  d.setDate(d.getDate() + n)
  return dayKey(d.getTime())
}

// Synthetic: the real data/ is being edited, so the tests never lean on it. Items with no
// problems are theory patterns: "Got it" once ticked done, which keeps the fixtures short.
const content = buildContent(
  new Map<string, unknown>([
    ["dsa/module.json", { topic: "t_dsa", title: "DSA" }],
    [
      "dsa/01-basics.json",
      {
        id: "basics",
        name: "Basics",
        items: [
          { id: "big", title: "Big-O", minutes: 60 },
          { id: "hash", title: "Hashing", priority: "must", minutes: 120 },
          { id: "sort", title: "Sorting", priority: "important" },
        ],
      },
    ],
    [
      "dsa/02-more.json",
      {
        id: "more",
        name: "More",
        items: [
          { id: "two", title: "Two Pointers", priority: "must", requires: ["big"], minutes: 160 },
          {
            id: "win",
            title: "Window",
            priority: "must",
            requires: ["two", "hash"],
            minutes: 160,
          },
          { id: "trie", title: "Trie", priority: "optional", minutes: 90 },
        ],
      },
    ],
    [
      "dsa/03-extra.json",
      {
        id: "extra",
        name: "Extra",
        items: [{ id: "seg", title: "Segment Tree", priority: "optional", minutes: 200 }],
      },
    ],
    ["java/module.json", { topic: "t_java", title: "Java" }],
    [
      "java/01-core.json",
      {
        id: "core",
        name: "Core",
        items: [
          { id: "jvm", title: "JVM" },
          { id: "gc", title: "GC" },
        ],
      },
    ],
  ])
)
const samples = samplesFrom(content)
const id = patternIdFor

/** A notebook holding the patterns of these data/ items, nothing done yet */
function notebookWith(...itemIds: string[]): Notebook {
  const nb = withDefaultTopics(emptyNotebook(), "vi")
  for (const itemId of itemIds) {
    const made = patternFromItem(content, itemId, "vi", EPOCH)!
    nb.phases[made.phase.id] = made.phase
    nb.patterns[made.pattern.id] = made.pattern
  }
  return nb
}

const patch = (nb: Notebook, patternId: string, change: Partial<Pattern>): Notebook => ({
  ...nb,
  patterns: { ...nb.patterns, [patternId]: { ...nb.patterns[patternId]!, ...change } },
})

/** A theory pattern ticked done: "Got it" */
const gotIt = (nb: Notebook, patternId: string) => patch(nb, patternId, { done: true })
/** Notes in the user's own words: being learned */
const started = (nb: Notebook, patternId: string) =>
  patch(nb, patternId, { sections: { recognition: "mine" } })

/** A pattern the user made, at the end of the phase of `besideId` */
function withOwn(nb: Notebook, patternId: string, name: string, besideId: string): Notebook {
  const beside = nb.patterns[besideId]!
  const own: Pattern = {
    id: patternId,
    updatedAt: EPOCH,
    topicId: beside.topicId,
    phaseId: beside.phaseId,
    name,
    order: 99,
    theory: true,
    sections: {},
    requires: [],
    related: [],
    createdAt: EPOCH,
  }
  return { ...nb, patterns: { ...nb.patterns, [patternId]: own } }
}

const ALL_DSA = ["big", "hash", "sort", "two", "win", "trie"]

describe("the fast track", () => {
  it("keeps must-know patterns and the user's own, never a data/ item without a priority", () => {
    const nb = withOwn(notebookWith(...ALL_DSA), "pt_mine", "Mine", id("two"))
    const kept = Object.values(nb.patterns)
      .filter((p) => keptOnFast(content, p))
      .map((p) => p.name)
    expect(kept.sort()).toEqual(["Hashing", "Mine", "Two Pointers", "Window"])
  })

  it("is offered only to a topic that has a must-know pattern", () => {
    const nb = notebookWith("big", "jvm", "gc")
    expect(hasFastTrack(content, nb, "t_dsa")).toBe(false)
    expect(topicTrack(content, nb, "t_dsa", "fast")).toBe("full")
    const withMust = notebookWith("big", "hash", "jvm", "gc")
    expect(topicTrack(content, withMust, "t_dsa", "fast")).toBe("fast")
    expect(topicTrack(content, withMust, "t_dsa", undefined)).toBe("full")
    expect(topicTrack(content, withMust, "t_java", "fast")).toBe("full")
  })
})

describe("patternsLeft", () => {
  it("lists the track's patterns below Got it, must-know first, then in roadmap order", () => {
    let nb = withOwn(notebookWith(...ALL_DSA), "pt_mine", "Mine", id("two"))
    const names = (left: PlannedPattern[]) => left.map((l) => l.pattern.name)
    const full = patternsLeft(content, nb, "t_dsa", "full", NOW, samples)
    expect(names(full)).toEqual([
      "Hashing",
      "Two Pointers",
      "Window",
      "Big-O",
      "Sorting",
      "Trie",
      "Mine",
    ])
    // data/'s estimate, else the fallback (an item without minutes, the user's own)
    expect(full.map((l) => l.minutes)).toEqual([120, 160, 160, 60, 120, 90, 120])
    expect(FALLBACK_PATTERN_MINUTES).toBe(120)

    expect(names(patternsLeft(content, nb, "t_dsa", "fast", NOW, samples))).toEqual([
      "Hashing",
      "Two Pointers",
      "Window",
      "Mine",
    ])
    // Got it leaves the plan; being learned does not
    nb = started(gotIt(nb, id("hash")), id("two"))
    expect(names(patternsLeft(content, nb, "t_dsa", "fast", NOW, samples))).toEqual([
      "Two Pointers",
      "Window",
      "Mine",
    ])
  })
})

/** Patterns of these minutes, named p0, p1... */
const planned = (...minutes: number[]): PlannedPattern[] =>
  minutes.map((m, i) => ({ pattern: { id: `p${i}`, name: `p${i}` } as Pattern, minutes: m }))
const weekIds = (weeks: Pattern[][]) => weeks.map((w) => w.map((p) => p.id))

describe("interviewPlan", () => {
  // 5 hours a week: 300 minutes. The four patterns start at 0, 120, 240 and 360 minutes
  const left = planned(120, 120, 120, 200)

  it("fills the weeks in order: a pattern belongs to the week it starts in", () => {
    const plan = interviewPlan(left, NOW, inDays(14), 5)
    expect(weekIds(plan.weeks)).toEqual([["p0", "p1", "p2"], ["p3"]])
    expect(plan.minutes).toBe(560)
    // 560 minutes at 300 a week: 13.07 days, so the 14th day
    expect(plan.finish).toBe(inDays(14))
    expect(plan).toMatchObject({ daysLeft: 14, state: "onTrack", behind: 0, spareWeeks: 0 })
  })

  it("is behind by the patterns that end after the interview", () => {
    // 7 days: 300 minutes, so p0 and p1 end in time, p2 (ends at 360) does not
    const plan = interviewPlan(left, NOW, inDays(7), 5)
    expect(plan).toMatchObject({ daysLeft: 7, state: "behind", behind: 2, finish: inDays(14) })
  })

  it("is ahead by the whole weeks to spare, a week or more", () => {
    expect(interviewPlan(left, NOW, inDays(30), 5)).toMatchObject({
      state: "ahead",
      spareWeeks: 2, // 16 days
      behind: 0,
    })
    expect(interviewPlan(left, NOW, inDays(20), 5)).toMatchObject({
      state: "onTrack", // 6 days to spare
      spareWeeks: 0,
    })
  })

  it("counts in whole minutes: an exact fit is on track, a week's end starts the next", () => {
    // 7 hours a week: 420 minutes, exactly 3 × 140
    const plan = interviewPlan(planned(140, 140, 140, 10), NOW, inDays(7), 7)
    expect(weekIds(plan.weeks)).toEqual([["p0", "p1", "p2"], ["p3"]])
    expect(plan).toMatchObject({ state: "behind", behind: 1 })
    expect(interviewPlan(planned(140, 140, 140), NOW, inDays(7), 7)).toMatchObject({
      state: "onTrack",
      finish: inDays(7),
    })
  })

  it("leaves a week with nothing new while a long pattern runs on", () => {
    // 2 hours a week: the 300-minute pattern runs through weeks 0 to 2
    const plan = interviewPlan(planned(300, 60), NOW, inDays(60), 2)
    expect(weekIds(plan.weeks)).toEqual([["p0"], [], ["p1"]])
  })

  it("says so once the date has passed, and when nothing is left", () => {
    expect(interviewPlan(left, NOW, inDays(-3), 5)).toMatchObject({
      daysLeft: -3,
      state: "past",
      behind: 0,
    })
    // The interview is today: nothing fits any more
    expect(interviewPlan(left, NOW, inDays(0), 5)).toMatchObject({ state: "behind", behind: 4 })
    expect(interviewPlan([], NOW, inDays(14), 5)).toEqual({
      daysLeft: 14,
      left: [],
      weeks: [],
      minutes: 0,
      finish: undefined,
      state: "done",
      behind: 0,
      spareWeeks: 0,
    })
  })
})

describe("timeLeft and dates", () => {
  it("says days under two weeks, else weeks rounded to the nearest", () => {
    expect(timeLeft(0)).toEqual({ unit: "days", count: 0 })
    expect(timeLeft(13)).toEqual({ unit: "days", count: 13 })
    expect(timeLeft(14)).toEqual({ unit: "weeks", count: 2 })
    expect(timeLeft(38)).toEqual({ unit: "weeks", count: 5 })
    expect(timeLeft(39)).toEqual({ unit: "weeks", count: 6 })
    expect(timeLeft(-3)).toEqual({ unit: "days", count: 0 })
  })

  it("reads a YYYY-MM-DD date as local midnight, and only a real one", () => {
    expect(parseDay("2026-12-31")).toBe(new Date(2026, 11, 31).getTime())
    expect(parseDay("2026-02-30")).toBeUndefined()
    expect(parseDay("31/12/2026")).toBeUndefined()
  })

  it("plans a topic only once a date is set", () => {
    const nb = notebookWith(...ALL_DSA)
    const settings = (interviewDate: string | null) => ({ interviewDate, hoursPerWeek: 7 })
    expect(topicPlan(content, nb, "t_dsa", "fast", NOW, samples, settings(null))).toBeUndefined()
    const plan = topicPlan(content, nb, "t_dsa", "fast", NOW, samples, settings(inDays(21)))
    // Hashing 120 + Two Pointers 160 = 280 of this week's 420; Window starts at 280
    expect(plan?.weeks[0]?.map((p) => p.name)).toEqual(["Hashing", "Two Pointers", "Window"])
    // 440 minutes at 420 a week end on day 8: 13 days to spare, one whole week
    expect(plan).toMatchObject({ minutes: 440, state: "ahead", spareWeeks: 1 })
  })
})

const input = (
  nb: Notebook,
  tracks: TodayInput["tracks"],
  lastTopicId: string | null = "t_dsa"
): TodayInput => ({ content, nb, now: NOW, samples, lang: "vi", lastTopicId, tracks })

describe("learnNext on a track", () => {
  it("skips what the fast track hides, and prerequisites it hides hold nothing up", () => {
    let nb = notebookWith(...ALL_DSA)
    const fast = { t_dsa: "fast" as const }
    expect(learnNext(input(nb, {}))?.pattern.id).toBe(id("hash"))
    expect(learnNext(input(nb, fast))?.pattern.id).toBe(id("hash"))

    nb = gotIt(nb, id("hash"))
    // Full: the rest of the first phase. Fast: on to Two Pointers, whose Big-O is off the track
    expect(learnNext(input(nb, {}))?.pattern.id).toBe(id("big"))
    expect(learnNext(input(nb, fast))?.pattern.id).toBe(id("two"))
  })

  it("does not continue a pattern the fast track hides", () => {
    const nb = started(notebookWith(...ALL_DSA), id("sort"))
    expect(learnNext(input(nb, {}))).toMatchObject({
      pattern: { id: id("sort") },
      reason: "continue",
    })
    expect(learnNext(input(nb, { t_dsa: "fast" }))).toMatchObject({
      pattern: { id: id("hash") },
      reason: "roadmap",
    })
  })

  it("keeps to one topic when asked, on that topic's track", () => {
    const nb = started(notebookWith(...ALL_DSA, "jvm", "gc"), id("sort"))
    // Java has no must-know pattern: "fast" there is the full track
    expect(learnNext(input(nb, { t_java: "fast" }), "t_java")?.pattern.id).toBe(id("jvm"))
    expect(learnNext(input(nb, {}, null), "t_dsa")?.pattern.id).toBe(id("sort"))
  })
})

// ---------------------------------------------------------------------------------------------
// The roadmap drawn as a path (path.ts): its fixtures are the ones above

describe("roadmapPath", () => {
  /** A phase the user made and left empty */
  const emptyPhase: Phase = {
    id: "ph_empty",
    updatedAt: EPOCH,
    topicId: "t_dsa",
    name: "Empty",
    order: 10,
  }
  const withEmpty = (nb: Notebook): Notebook => ({
    ...nb,
    phases: { ...nb.phases, [emptyPhase.id]: emptyPhase },
  })
  /** The path as the topic page draws it: Next is Today's pick within the topic */
  const pathOf = (nb: Notebook, track: Track, editing = false) =>
    roadmapPath({
      content,
      nb,
      topicId: "t_dsa",
      now: NOW,
      samples,
      track,
      editing,
      next: learnNext(input(nb, { t_dsa: track }), "t_dsa")?.pattern,
    })
  const shape = (phases: PathPhase[]) =>
    phases.map((p) => ({
      name: p.phase?.name ?? null,
      patterns: p.patterns.map((i) => i.pattern.name),
      state: p.state,
      current: p.current,
      folded: p.folded,
    }))
  const item = (phases: PathPhase[], name: string) =>
    phases.flatMap((p) => p.patterns).find((i) => i.pattern.name === name)!
  const names = (patterns: Pattern[]) => patterns.map((p) => p.name)

  it("on the fast track drops the phases it empties, and opens the phase holding Next", () => {
    const nb = withEmpty(notebookWith(...ALL_DSA, "seg"))
    const path = pathOf(nb, "fast")
    expect(shape(path)).toEqual([
      { name: "Basics", patterns: ["Hashing"], state: "todo", current: true, folded: false },
      // Not the phase being learned: folded to one line until opened
      {
        name: "More",
        patterns: ["Two Pointers", "Window"],
        state: "todo",
        current: false,
        folded: true,
      },
      // "Extra" holds only an optional pattern: gone. The user's empty phase stays
      { name: "Empty", patterns: [], state: "todo", current: false, folded: false },
    ])
    expect(item(path, "Hashing").next).toBe(true)
    expect(item(path, "Window")).toMatchObject({ next: false })
    expect(names(item(path, "Window").waitsFor)).toEqual(["Two Pointers", "Hashing"])
  })

  it("folds a finished phase, moves Next on, and dims by the track's prerequisites only", () => {
    const nb = gotIt(notebookWith(...ALL_DSA, "seg"), id("hash"))
    const fast = pathOf(nb, "fast")
    expect(shape(fast).slice(0, 2)).toMatchObject([
      { name: "Basics", state: "done", current: false, folded: true },
      { name: "More", state: "todo", current: true, folded: false },
    ])
    expect(item(fast, "Two Pointers")).toMatchObject({ next: true, waitsFor: [] })
    expect(names(item(fast, "Window").waitsFor)).toEqual(["Two Pointers"])

    // Full: Big-O is on the roadmap, so Two Pointers waits for it, and it is Next
    const full = pathOf(nb, "full")
    expect(shape(full)[0]).toMatchObject({ name: "Basics", state: "started", current: true })
    expect(item(full, "Big-O").next).toBe(true)
    expect(names(item(full, "Two Pointers").waitsFor)).toEqual(["Big-O"])
    expect(shape(full).map((p) => p.name)).toEqual(["Basics", "More", "Extra"])
  })

  it("shows every phase and pattern in edit mode, and folds nothing", () => {
    let nb = withEmpty(notebookWith(...ALL_DSA, "seg"))
    nb = gotIt(gotIt(gotIt(nb, id("big")), id("hash")), id("sort"))
    expect(shape(pathOf(nb, "fast"))[0]).toMatchObject({ name: "Basics", folded: true })
    expect(shape(pathOf(nb, "fast", true))).toEqual([
      {
        name: "Basics",
        patterns: ["Big-O", "Hashing", "Sorting"],
        state: "done",
        current: false,
        folded: false,
      },
      {
        name: "More",
        patterns: ["Two Pointers", "Window", "Trie"],
        state: "todo",
        current: true,
        folded: false,
      },
      { name: "Extra", patterns: ["Segment Tree"], state: "todo", current: false, folded: false },
      { name: "Empty", patterns: [], state: "todo", current: false, folded: false },
    ])
  })

  it("without a Next, marks the first phase with patterns not done", () => {
    // Each waits for the other: nothing is offered, both are dimmed, yet the phase is current
    let nb = withEmpty(notebookWith("two", "win"))
    nb = patch(nb, id("two"), { requires: [id("win")] })
    const path = pathOf(nb, "full")
    expect(learnNext(input(nb, {}), "t_dsa")).toBeUndefined()
    expect(shape(path)).toMatchObject([
      { name: "More", current: true },
      { name: "Empty", current: false },
    ])
    expect(names(item(path, "Two Pointers").waitsFor)).toEqual(["Window"])
  })
})
