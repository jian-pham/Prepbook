import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import i18n from "@/i18n"
import { Markdown } from "@/components/common/markdown"

// The real player is built elsewhere; these tests only check what the renderer hands it
vi.mock("@/viz/viz-block", () => ({
  default: ({ source }: { source: string }) => {
    if (source === "boom") throw new Error("broken scene")
    return <div data-testid="viz">{source}</div>
  },
}))

beforeEach(async () => {
  await i18n.changeLanguage("en")
})

it("renders `code` inside **bold**", () => {
  const { container } = render(<Markdown text="**dời `R` sang trái**" />)
  expect(container.querySelector("strong code")?.textContent).toBe("R")
  expect(container.textContent).toBe("dời R sang trái")
})

describe("a paragraph's lead label", () => {
  it("sets a short bold label apart above the text", () => {
    const { container } = render(<Markdown text={"**Ví dụ.** 3Sum, `[-1, 0, 1]`.\nDòng hai."} />)
    const label = container.querySelector("p > span.uppercase")
    expect(label).toHaveTextContent(/^Ví dụ$/)
    expect(container.querySelector("p")).toHaveTextContent("Ví dụ3Sum, [-1, 0, 1].Dòng hai.")
  })

  it("keeps a long or mid-sentence bold label inline", () => {
    const long = render(
      <Markdown text="**Bài (Longest Substring Without Repeating Characters):** tìm..." />
    )
    expect(long.container.querySelector("p > span.uppercase")).toBeNull()
    const middle = render(<Markdown text="Tìm **dài nhất.** rồi dừng" />)
    expect(middle.container.querySelector("p > span.uppercase")).toBeNull()
  })
})

it("renders a | table |, with inline Markdown in its cells", () => {
  const text = [
    "| Dấu hiệu | Dạng |",
    "| --- | --- |",
    "| Mảng **đã sort**, tìm cặp | Hai đầu |",
    "| Linked list có vòng | `fast` & `slow` |",
  ].join("\n")
  const { container } = render(<Markdown text={text} />)
  expect([...container.querySelectorAll("th")].map((th) => th.textContent)).toEqual([
    "Dấu hiệu",
    "Dạng",
  ])
  expect(container.querySelectorAll("tbody tr")).toHaveLength(2)
  expect(container.querySelector("td strong")?.textContent).toBe("đã sort")
  expect(container.querySelectorAll("td code")).toHaveLength(2)
  // A wide table scrolls in its own box instead of widening the page
  expect(container.querySelector("table")?.parentElement).toHaveClass("overflow-x-auto")
})

describe("headings", () => {
  it("renders a ## heading as a heading", () => {
    const { container } = render(<Markdown text={"## Là gì?\n\nMột đoạn."} />)
    expect(container.querySelector("h3")?.textContent).toBe("Là gì?")
  })

  it("turns {#id} into a prefixed DOM id at any level, and smaller parts into h4", () => {
    const { container } = render(
      <Markdown
        text={"## Shortest window {#shortest}\n\n### The twist {#shortest-twist}\n\n# Top"}
      />
    )
    const [h2, h3] = [container.querySelector("h3"), container.querySelector("h4")]
    expect(h2).toHaveTextContent(/^Shortest window$/)
    expect(h2).toHaveAttribute("id", "lesson-shortest")
    expect(h3).toHaveTextContent(/^The twist$/)
    expect(h3).toHaveAttribute("id", "lesson-shortest-twist")
    expect(screen.getByRole("heading", { name: "Top" })).not.toHaveAttribute("id")
  })

  it("sets the levels apart: ## a ruled part, ### a section, #### a small label", () => {
    const { container } = render(<Markdown text={"## Part\n\n### Section\n\n#### Label"} />)
    const [part, section, label] = [...container.querySelectorAll("h3, h4")]
    expect(part).toHaveClass("text-19", "border-b")
    expect(section).toHaveClass("text-16")
    expect(label).toHaveClass("text-12", "uppercase")
  })

  it("keeps an id that is not kebab-case as typed, so the author sees it", () => {
    const { container } = render(<Markdown text="## Title {#Not An Id}" />)
    expect(container.querySelector("h3")).toHaveTextContent("Title {#Not An Id}")
    expect(container.querySelector("h3")).not.toHaveAttribute("id")
  })
})

describe("fenced blocks", () => {
  it("keeps an unknown language as code", () => {
    const { container } = render(<Markdown text={"```java\nint x = 1;\n```"} />)
    expect(container.querySelector("pre code")).toHaveTextContent("int x = 1;")
  })

  it("hands a ```viz block's raw source to the animation player", async () => {
    const source = "scene: two-pointers\ninput: [1, 2, 3]"
    render(<Markdown text={"Trước.\n\n```viz\n" + source + "\n```\n\nSau."} />)
    expect((await screen.findByTestId("viz")).textContent).toBe(source)
    expect(screen.getByText("Sau.")).toBeInTheDocument()
  })

  it("shows a block that throws as an error box, and the rest of the text still renders", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    render(<Markdown text={"```viz\nboom\n```\n\nStill here."} />)
    expect(await screen.findByText("This viz block could not be shown.")).toBeInTheDocument()
    expect(screen.getByText("Still here.")).toBeInTheDocument()
    error.mockRestore()
  })

  it("renders a ```quiz block as a quiz answered in place", async () => {
    const text = [
      "```quiz",
      "q: Which pattern finds a pair in a **sorted** array?",
      "- Sliding Window",
      "- Two Pointers *",
      "why: The ends move towards each other.",
      "```",
    ].join("\n")
    render(<Markdown text={text} />)
    const quiz = screen.getByRole("region", { name: "Check yourself" })
    expect(quiz).toHaveTextContent("Which pattern finds a pair in a sorted array?")
    await userEvent.click(screen.getByRole("radio", { name: "Sliding Window" }))
    expect(quiz).toHaveTextContent("Not quite. The ends move towards each other.")
  })

  it("shows a malformed ```quiz block as an error, not a crash", () => {
    render(<Markdown text={"```quiz\nq: Pick one\n- a *\n- b *\nwhy: because\n```"} />)
    expect(screen.getByText("This quiz block is malformed")).toBeInTheDocument()
    expect(
      screen.getByText(
        "The question on line 1 marks more than one option with “ *”: mark exactly one."
      )
    ).toBeInTheDocument()
  })
})
