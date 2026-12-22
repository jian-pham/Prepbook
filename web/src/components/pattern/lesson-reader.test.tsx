import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import i18n from "@/i18n"
import { LessonReader, lessonParts, splitLesson } from "@/components/pattern/lesson-reader"
import { KEYS, storage } from "@/lib/storage"

const LESSON = [
  "Intro line.",
  "",
  "## What is it? {#what}",
  "",
  "First body.",
  "",
  "## A worked example",
  "",
  "```text",
  "## not a step: inside a fence",
  "```",
  "",
  "### Shortest window {#shortest}",
  "",
  "Second body.",
  "",
  "## Check yourself",
  "",
  "Third body.",
].join("\n")

describe("splitLesson", () => {
  it("splits at ## outside fences; text before the first ## belongs to step 1", () => {
    expect(splitLesson(LESSON)).toEqual([
      {
        intro: "Intro line.",
        title: "What is it?",
        id: "what",
        body: "First body.",
        anchors: ["what"],
      },
      {
        intro: "",
        title: "A worked example",
        id: undefined,
        body: [
          "```text",
          "## not a step: inside a fence",
          "```",
          "",
          "### Shortest window {#shortest}",
          "",
          "Second body.",
        ].join("\n"),
        anchors: ["shortest"],
      },
      { intro: "", title: "Check yourself", id: undefined, body: "Third body.", anchors: [] },
    ])
  })

  it("keeps a text without ## as one untitled part", () => {
    expect(splitLesson("### Sub {#sub}\n\nText.\n")).toEqual([
      { intro: "", title: "", body: "### Sub {#sub}\n\nText.", anchors: ["sub"] },
    ])
  })
})

const PARTS = [
  "Before any part.",
  "",
  "# Theory {#theory}",
  "",
  "Theory intro.",
  "",
  "## Problem {#problem}",
  "",
  "Problem body.",
  "",
  "```text",
  "# not a part: inside a fence",
  "```",
  "",
  "## Idea",
  "",
  "Idea body.",
  "",
  "# Practice {#practice}",
  "",
  "## Worked example {#worked-example}",
  "",
  "### Dry run {#dry-run}",
  "",
  "Example body.",
  "",
  "## Template drill {#template-drill}",
  "",
  "Drill body.",
].join("\n")

describe("lessonParts", () => {
  it("splits at # outside fences; text before the first # is an untitled part", () => {
    expect(lessonParts(PARTS)).toEqual([
      { title: "", text: "Before any part." },
      {
        id: "theory",
        title: "Theory",
        text: [
          "Theory intro.",
          "",
          "## Problem {#problem}",
          "",
          "Problem body.",
          "",
          "```text",
          "# not a part: inside a fence",
          "```",
          "",
          "## Idea",
          "",
          "Idea body.",
        ].join("\n"),
      },
      {
        id: "practice",
        title: "Practice",
        text: [
          "## Worked example {#worked-example}",
          "",
          "### Dry run {#dry-run}",
          "",
          "Example body.",
          "",
          "## Template drill {#template-drill}",
          "",
          "Drill body.",
        ].join("\n"),
      },
    ])
  })

  it("leaves out a blank lead; a lesson without # is one untitled part", () => {
    expect(lessonParts("\n# Theory\r\n\r\nA.\n")).toEqual([{ title: "Theory", text: "A." }])
    expect(lessonParts("No parts.\n\n## Step\n")).toEqual([
      { title: "", text: "No parts.\n\n## Step" },
    ])
    expect(lessonParts("")).toEqual([{ title: "", text: "" }])
    expect(lessonParts("#hashtag, not a heading")).toEqual([
      { title: "", text: "#hashtag, not a heading" },
    ])
  })
})

describe("LessonReader", () => {
  let scrolled: Element[] = []

  beforeEach(async () => {
    await i18n.changeLanguage("en")
    scrolled = []
    vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element) {
      scrolled.push(this)
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const steps = () =>
    within(screen.getByRole("navigation", { name: "Steps" })).getAllByRole("button")

  it("shows one step at a time and walks them with Previous / Next", async () => {
    render(<LessonReader text={LESSON} />)
    expect(screen.getAllByText("Step 1/3")).toHaveLength(2)
    expect(screen.getByText("Intro line.")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "What is it?" })).toBeInTheDocument()
    expect(screen.queryByText("Second body.")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled()
    // Opening the reader does not move focus
    expect(document.body).toHaveFocus()

    await userEvent.click(screen.getByRole("button", { name: "Next" }))
    expect(screen.getAllByText("Step 2/3")).toHaveLength(2)
    expect(screen.queryByText("First body.")).not.toBeInTheDocument()
    expect(screen.getByText("Second body.")).toBeInTheDocument()
    // Focus lands on the new step's heading
    expect(screen.getByRole("heading", { name: "A worked example" })).toHaveFocus()

    await userEvent.click(screen.getByRole("button", { name: "Next" }))
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()
    await userEvent.click(screen.getByRole("button", { name: "Previous" }))
    expect(screen.getByText("Second body.")).toBeInTheDocument()
  })

  it("lists the steps, marks the current one and ticks the ones read", async () => {
    render(<LessonReader text={LESSON} />)
    expect(steps().map((b) => b.textContent)).toEqual([
      "1. What is it?",
      "2. A worked example",
      "3. Check yourself",
    ])
    expect(steps()[0]).toHaveAttribute("aria-current", "step")

    await userEvent.click(steps()[2]!)
    expect(screen.getByText("Third body.")).toBeInTheDocument()
    expect(steps()[2]).toHaveAttribute("aria-current", "step")
    expect(steps()[0]).toHaveAccessibleName("1. What is it? read")
    // Never shown: not ticked
    expect(steps()[1]).toHaveAccessibleName("2. A worked example")
    expect(screen.getByRole("heading", { name: "Check yourself" })).toHaveFocus()
  })

  it("reads as one page on request", async () => {
    render(<LessonReader text={LESSON} />)
    const toggle = screen.getByRole("button", { name: "Read as one page" })
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute("aria-pressed", "true")
    for (const body of ["First body.", "Second body.", "Third body."])
      expect(screen.getByText(body)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument()
    expect(screen.queryByText("Step 1/3")).not.toBeInTheDocument()
    // The step list jumps to a heading on the page
    await userEvent.click(steps()[2]!)
    expect(screen.getByRole("heading", { name: "Check yourself" })).toHaveFocus()

    await userEvent.click(toggle)
    expect(screen.queryByText("First body.")).not.toBeInTheDocument()
    expect(screen.getByText("Third body.")).toBeInTheDocument()
  })

  it("opens the step holding openHeading and scrolls that heading into view", () => {
    const { rerender } = render(<LessonReader text={LESSON} openHeading="shortest" />)
    const heading = screen.getByRole("heading", { name: "Shortest window" })
    expect(heading).toHaveAttribute("id", "lesson-shortest")
    expect(screen.getAllByText("Step 2/3")).toHaveLength(2)
    expect(scrolled).toEqual([heading])

    rerender(<LessonReader text={LESSON} openHeading="what" />)
    expect(screen.getByText("First body.")).toBeInTheDocument()
    expect(scrolled.at(-1)).toBe(screen.getByRole("heading", { name: "What is it?" }))
    // Both steps were shown in this view
    expect(steps()[1]).toHaveAccessibleName("2. A worked example read")
  })

  it("ignores an openHeading the lesson does not have", () => {
    render(<LessonReader text={LESSON} openHeading="nope" />)
    expect(screen.getByText("First body.")).toBeInTheDocument()
    expect(scrolled).toEqual([])
  })

  it("shows a lesson without ## as plain Markdown", () => {
    render(<LessonReader text={"Just a paragraph.\n\n### Part {#part}"} openHeading="part" />)
    expect(screen.getByText("Just a paragraph.")).toBeInTheDocument()
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
    expect(scrolled).toEqual([screen.getByRole("heading", { name: "Part" })])
  })

  it("starts a new lesson at its first step", async () => {
    const { rerender } = render(<LessonReader text={LESSON} />)
    await userEvent.click(screen.getByRole("button", { name: "Next" }))
    rerender(<LessonReader text={"## One\n\nA.\n\n## Two\n\nB."} />)
    expect(screen.getAllByText("Step 1/2")).toHaveLength(2)
    expect(screen.getByText("A.")).toBeInTheDocument()
  })

  it("remembers reading as one page on this device", async () => {
    const { unmount } = render(<LessonReader text={LESSON} />)
    await userEvent.click(screen.getByRole("button", { name: "Read as one page" }))
    expect(storage.get(KEYS.readerOnePage)).toBe(true)
    unmount()

    render(<LessonReader text={LESSON} />)
    expect(screen.getByRole("button", { name: "Read as one page" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(screen.getByText("Third body.")).toBeInTheDocument()
    // Opening the reader does not move focus
    expect(document.body).toHaveFocus()
  })

  describe("parts", () => {
    const nav = () => screen.getByRole("navigation", { name: "Steps" })

    it("groups the steps under the part titles, numbered across the parts", async () => {
      render(<LessonReader text={PARTS} />)
      expect(steps().map((b) => b.textContent)).toEqual([
        "1. Step 1/5",
        "2. Problem",
        "3. Idea",
        "4. Worked example",
        "5. Template drill",
      ])
      const theory = within(nav()).getByRole("list", { name: "Theory" })
      expect(
        within(theory)
          .getAllByRole("button")
          .map((b) => b.textContent)
      ).toEqual(["2. Problem", "3. Idea"])
      expect(within(nav()).getByRole("list", { name: "Practice" })).toBeInTheDocument()

      // The untitled lead part has no title above it
      expect(screen.getByText("Before any part.")).toBeInTheDocument()
      expect(document.getElementById("lesson-theory")).toBeNull()

      // A step shows its part's title above it; the part's intro opens its first step
      await userEvent.click(screen.getByRole("button", { name: "Next" }))
      expect(document.getElementById("lesson-theory")).toHaveTextContent("Theory")
      expect(screen.getByText("Theory intro.")).toBeInTheDocument()
      expect(screen.getByRole("heading", { name: "Problem" })).toHaveFocus()

      await userEvent.click(steps()[3]!)
      expect(document.getElementById("lesson-theory")).toBeNull()
      expect(document.getElementById("lesson-practice")).toHaveTextContent("Practice")
      expect(screen.getByText("Example body.")).toBeInTheDocument()
    })

    it("shows each part's title once when read as one page", async () => {
      render(<LessonReader text={PARTS} />)
      await userEvent.click(screen.getByRole("button", { name: "Read as one page" }))
      for (const body of ["Before any part.", "Problem body.", "Example body.", "Drill body."])
        expect(screen.getByText(body)).toBeInTheDocument()
      expect(document.getElementById("lesson-theory")).toHaveTextContent("Theory")
      expect(document.getElementById("lesson-practice")).toHaveTextContent("Practice")
      expect(screen.getAllByText("Practice")).toHaveLength(2) // the list's group, the page's
    })

    it("opens a part by its id", () => {
      render(<LessonReader text={PARTS} openHeading="practice" />)
      expect(screen.getAllByText("Step 4/5")).toHaveLength(2)
      expect(scrolled).toEqual([document.getElementById("lesson-practice")])
    })

    it("shows only the part asked for, without its title", () => {
      render(<LessonReader text={PARTS} part="practice" />)
      expect(steps().map((b) => b.textContent)).toEqual(["1. Worked example", "2. Template drill"])
      expect(screen.getAllByText("Step 1/2")).toHaveLength(2)
      expect(screen.queryByText("Practice")).not.toBeInTheDocument()
      expect(screen.queryByText("Theory")).not.toBeInTheDocument()
      expect(screen.queryByText("Before any part.")).not.toBeInTheDocument()
      expect(screen.queryByText("Problem body.")).not.toBeInTheDocument()
      expect(screen.getByText("Example body.")).toBeInTheDocument()
    })

    it("opens a heading inside the part asked for, and ignores one in another part", () => {
      const { rerender } = render(
        <LessonReader text={PARTS} part="practice" openHeading="template-drill" />
      )
      expect(screen.getAllByText("Step 2/2")).toHaveLength(2)
      const drill = screen.getByRole("heading", { name: "Template drill" })
      expect(scrolled).toEqual([drill])

      rerender(<LessonReader text={PARTS} part="practice" openHeading="problem" />)
      expect(screen.getAllByText("Step 2/2")).toHaveLength(2)
      expect(scrolled).toEqual([drill])

      // Another part starts over
      rerender(<LessonReader text={PARTS} part="theory" openHeading="problem" />)
      expect(steps().map((b) => b.textContent)).toEqual(["1. Problem", "2. Idea"])
      expect(screen.getByText("Problem body.")).toBeInTheDocument()
      expect(scrolled.at(-1)).toBe(screen.getByRole("heading", { name: "Problem" }))
    })

    it("shows a part of one step as plain Markdown, and nothing for a part it lacks", () => {
      const text = "# Theory {#theory}\n\nIntro.\n\n# Practice {#practice}\n\n## Only\n\nOne."
      const { rerender, container } = render(<LessonReader text={text} part="practice" />)
      expect(screen.getByRole("heading", { name: "Only" })).toBeInTheDocument()
      expect(screen.getByText("One.")).toBeInTheDocument()
      expect(screen.queryByRole("navigation")).not.toBeInTheDocument()
      expect(screen.queryByText("Intro.")).not.toBeInTheDocument()

      rerender(<LessonReader text={text} part="nope" />)
      expect(container).toBeEmptyDOMElement()
      rerender(<LessonReader text={"No parts at all.\n\n## A\n\n## B"} part="theory" />)
      expect(container).toBeEmptyDOMElement()
    })
  })
})
