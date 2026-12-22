import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import i18n from "@/i18n"
import { PatternLesson, lessonSplit, practiceLabel } from "@/components/pattern/pattern-lesson"
import { VariantSelect } from "@/components/problem/variant-select"
import { ContentProvider } from "@/content/context"
import { buildContent } from "@/content/load"
import { problemIdFor } from "@/notebook/ids"
import { CHECKPOINTS, patternLesson } from "@/notebook/lesson"
import { withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { patternIdFor } from "@/notebook/suggestions"

// The animation player is another part of the app; the lessons here have no viz block anyway
vi.mock("@/viz/viz-block", () => ({ default: () => null }))

const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`

/** A lesson in the two parts data/README.md asks for */
const SPLIT_LESSON = `# Theory {#theory}

## The problem {#problem}
Pairs inside a window.

## Variants {#variants}
### Fixed size {#fixed}
The window keeps k items.

# Practice {#practice}

## Worked example: W {#worked-example}
Solve W by hand first.

## References {#references}
CLRS, chapter 2.`

// Synthetic, so the tests do not move with the real lessons
const content = buildContent(
  new Map<string, unknown>([
    ["dsa/module.json", { topic: "t_dsa", title: "DSA" }],
    [
      "dsa/01-a.json",
      {
        id: "p1",
        name: "P1",
        items: [
          { id: "win", title: "Window", problems: [{ title: "W", url: lc("w") }] },
          {
            id: "vwin",
            title: "Window with variants",
            variants: [
              {
                id: "fixed",
                title: "Fixed size",
                signal: "k in a row",
                twist: "Add one, drop one",
              },
              { id: "longest", title: "Longest" },
              { id: "count", title: "Count", core: false, see: "win" },
            ],
            problems: [
              { title: "F easy", url: lc("f-easy"), level: "Easy", variant: "fixed" },
              { title: "F med", url: lc("f-med"), level: "Medium", variant: "fixed" },
              { title: "L one", url: lc("l-one"), level: "Easy", variant: "longest" },
              { title: "C one", url: lc("c-one"), level: "Easy", variant: "count" },
            ],
          },
          {
            id: "swin",
            title: "Window in two parts",
            variants: [{ id: "fixed", title: "Fixed size" }],
            problems: [{ title: "S easy", url: lc("s-easy"), level: "Easy", variant: "fixed" }],
          },
        ],
      },
    ],
    // Not split into parts yet: read whole in Part 1
    [
      "dsa/lessons/vwin.en.md",
      "## What it is\nTwo ends move right.\n\n## Fixed size {#fixed}\nThe window keeps k items.",
    ],
    ["dsa/lessons/swin.en.md", SPLIT_LESSON],
  ])
)

const PATTERN = patternIdFor("vwin")
const SPLIT = patternIdFor("swin")

/** Adds the item's pattern, with `written` checkpoints in the user's own words */
function addPattern(item: string, written: number) {
  notebookActions.addSuggestedPatterns(content, [item], "en")
  for (const key of CHECKPOINTS.slice(0, written))
    notebookActions.setSection(patternIdFor(item), key, "mine")
}

const pattern = (id = PATTERN) => notebookActions.get().patterns[id]!

const renderLesson = (id = PATTERN) =>
  render(
    <ContentProvider content={content}>
      <PatternLesson
        pattern={pattern(id)}
        sectionOf={(key) => ({ id: key, title: `Section ${key}` })}
      />
    </ContentProvider>
  )

const tab = (name: RegExp) => screen.getByRole("tab", { name })
const theoryTab = () => tab(/^Part 1 · Theory/)
const practiceTab = () => tab(/^Part 2 · Practice/)

beforeEach(async () => {
  await i18n.changeLanguage("en")
  notebookActions.init(withDefaultTopics(emptyNotebook(), "en"))
})

describe("PatternLesson with variants", () => {
  // The theory in the user's own words: the problems are next
  beforeEach(() => addPattern("vwin", 3))

  it("shows a ladder per variant, the first one not covered open", () => {
    renderLesson()
    expect(practiceTab()).toHaveTextContent("Variants covered 0/2")
    expect(theoryTab()).toHaveTextContent("Written up 3/3")
    const fixed = screen.getByRole("button", { name: /Fixed size/ })
    expect(fixed.getAttribute("aria-expanded")).toBe("true")
    expect(fixed.textContent).toContain("k in a row")
    expect(fixed.textContent).toContain("0/2")
    expect(screen.getByText("Add one, drop one")).toBeTruthy()
    expect(screen.getByText("F easy")).toBeTruthy()
    // The next problem is the example of the first variant
    expect(screen.getByRole("button", { name: "Learn from the example" })).toBeTruthy()
    expect(screen.getByRole("button", { name: /Longest/ }).getAttribute("aria-expanded")).toBe(
      "false"
    )
  })

  it("labels an extra variant and says where it is taught", async () => {
    renderLesson()
    await userEvent.click(screen.getByRole("button", { name: /Count/ }))
    expect(screen.getByText("Extra")).toBeTruthy()
    expect(screen.getByText(/Taught in depth in/)).toBeTruthy()
    // "Window" is not a pattern in the notebook: its name, not a link
    expect(screen.queryByRole("link", { name: "Window" })).toBeNull()
    expect(screen.getByText("Window")).toBeTruthy()
  })

  it("names the variant in a problem's label", () => {
    const { practice } = patternLesson(content, notebookActions.get(), pattern(), "en")
    expect(practiceLabel(i18n.t, practice, 1)).toBe("Fixed size · Solve alone")
  })
})

describe("PatternLesson in two parts", () => {
  it("opens on the part that holds the next step", () => {
    // Nothing in the user's own words yet: reading the theory is next
    addPattern("swin", 0)
    const { unmount } = renderLesson(SPLIT)
    expect(theoryTab()).toHaveAttribute("aria-selected", "true")
    expect(theoryTab()).toHaveTextContent("Next")
    expect(theoryTab()).toHaveTextContent("Written up 0/3")
    expect(practiceTab()).toHaveAttribute("aria-selected", "false")
    expect(practiceTab()).not.toHaveTextContent("Next")
    const theory = screen.getByRole("tabpanel", { name: /^Part 1 · Theory/ })
    expect(within(theory).getByRole("heading", { name: "Write it in your own words" })).toBeTruthy()
    unmount()

    // One checkpoint written: the next one is still theory
    notebookActions.setSection(SPLIT, "recognition", "mine")
    const second = renderLesson(SPLIT)
    expect(theoryTab()).toHaveAttribute("aria-selected", "true")
    expect(theoryTab()).toHaveTextContent("Written up 1/3")
    second.unmount()

    // All three written: the problems are next
    for (const key of CHECKPOINTS) notebookActions.setSection(SPLIT, key, "mine")
    renderLesson(SPLIT)
    expect(practiceTab()).toHaveAttribute("aria-selected", "true")
    expect(practiceTab()).toHaveTextContent("Next")
    expect(screen.getByRole("heading", { name: "Exercises by variant" })).toBeTruthy()
  })

  it("reads each part in its own tab, and the lesson only once", async () => {
    addPattern("swin", 0)
    renderLesson(SPLIT)
    // Part 1: the theory's steps only
    const steps = screen.getByRole("navigation", { name: "Steps" })
    expect(
      within(steps)
        .getAllByRole("button")
        .map((b) => b.textContent)
    ).toEqual(["1. The problem", "2. Variants"])
    const theory = screen.getByRole("tabpanel", { name: /^Part 1 · Theory/ })
    expect(within(theory).getByRole("heading", { name: "The problem" })).toBeTruthy()
    expect(within(theory).queryByText("Solve W by hand first.")).toBeNull()

    // Part 2: the practice's steps, then the exercises
    await userEvent.click(practiceTab())
    expect(practiceTab()).toHaveAttribute("aria-selected", "true")
    const practice = screen.getByRole("tabpanel", { name: /^Part 2 · Practice/ })
    expect(within(practice).getByRole("heading", { name: "Worked example: W" })).toBeTruthy()
    expect(within(practice).getByText("Solve W by hand first.")).toBeTruthy()
    expect(within(practice).getByRole("heading", { name: "Exercises by variant" })).toBeTruthy()
    expect(screen.queryByRole("heading", { name: "The problem" })).toBeNull()
    // Each step of the lesson is in one panel only, shown or not
    expect(screen.getAllByRole("heading", { name: "The problem", hidden: true })).toHaveLength(1)
    expect(
      screen.getAllByRole("heading", { name: "Worked example: W", hidden: true })
    ).toHaveLength(1)

    // The arrow keys move between the parts
    await userEvent.keyboard("{ArrowLeft}")
    expect(theoryTab()).toHaveAttribute("aria-selected", "true")
    expect(theoryTab()).toHaveFocus()
    await userEvent.keyboard("{End}")
    expect(practiceTab()).toHaveFocus()
  })

  it("opens a variant's heading in Part 1 from its ladder", async () => {
    addPattern("swin", 3)
    renderLesson(SPLIT)
    expect(practiceTab()).toHaveAttribute("aria-selected", "true")
    await userEvent.click(screen.getByRole("button", { name: "Read this part of the lesson" }))
    expect(theoryTab()).toHaveAttribute("aria-selected", "true")
    const heading = screen.getByRole("heading", { name: "Fixed size" })
    // The step holding it is open, not the first one; focus moves from the hidden button to it
    expect(screen.queryByText("Pairs inside a window.")).toBeNull()
    expect(heading).toHaveFocus()
  })

  it("shows a lesson without parts whole in Part 1, and only the exercises in Part 2", async () => {
    addPattern("vwin", 3)
    renderLesson()
    // Part 2 has no lesson of its own to read
    const practice = screen.getByRole("tabpanel", { name: /^Part 2 · Practice/ })
    expect(within(practice).queryByRole("navigation", { name: "Steps" })).toBeNull()
    expect(within(practice).queryByRole("heading", { name: "Lesson" })).toBeNull()

    // Its variant link opens Part 1 on the variant's step
    expect(screen.getAllByRole("button", { name: "Read this part of the lesson" })).toHaveLength(1)
    await userEvent.click(screen.getByRole("button", { name: "Read this part of the lesson" }))
    expect(theoryTab()).toHaveAttribute("aria-selected", "true")
    const theory = screen.getByRole("tabpanel", { name: /^Part 1 · Theory/ })
    const steps = within(theory).getByRole("navigation", { name: "Steps" })
    expect(within(steps).getAllByRole("button")).toHaveLength(2)
    expect(within(theory).getByRole("heading", { name: "Fixed size" })).toBeTruthy()
    expect(within(theory).queryByText("Two ends move right.")).toBeNull()
    // The lesson is read once, in Part 1 only
    expect(screen.getAllByRole("navigation", { name: "Steps", hidden: true })).toHaveLength(1)
  })
})

describe("lessonSplit", () => {
  it("finds the two parts, or neither in a lesson not split yet", () => {
    const split = lessonSplit(SPLIT_LESSON)
    expect(split.theory).toMatch(/^## The problem/)
    expect(split.practice).toMatch(/^## Worked example: W/)
    expect(lessonSplit("## What it is\nTwo ends move right.")).toEqual({
      theory: undefined,
      practice: undefined,
    })
    expect(lessonSplit(undefined)).toEqual({ theory: undefined, practice: undefined })
  })
})

describe("VariantSelect", () => {
  beforeEach(() => addPattern("vwin", 3))

  it("shows data/'s variant as the default and sets the user's own", async () => {
    const id = problemIdFor(lc("f-med"))
    const view = () => (
      <ContentProvider content={content}>
        <VariantSelect problem={notebookActions.get().problems[id]!} pattern={pattern()} />
      </ContentProvider>
    )
    const { rerender } = render(view())
    const select = screen.getByLabelText("Variant") as HTMLSelectElement
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent)
    ).toEqual(["Fixed size (default)", "Longest", "Count"])
    await userEvent.selectOptions(select, "longest")
    expect(notebookActions.get().problems[id]?.variants).toEqual({ [PATTERN]: "longest" })
    rerender(view())
    await userEvent.selectOptions(screen.getByLabelText("Variant"), "")
    expect(notebookActions.get().problems[id]?.variants).toEqual({})
  })
})
