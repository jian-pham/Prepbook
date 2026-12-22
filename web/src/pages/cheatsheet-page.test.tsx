import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import i18n from "@/i18n"
import { Toaster } from "@/components/ui/sonner"
import { ContentProvider } from "@/content/context"
import { buildContent } from "@/content/load"
import { EPOCH, patternFromItem, withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { CheatsheetPage } from "@/pages/cheatsheet-page"

// Synthetic: the real data/ is being edited, so the tests never lean on it
const content = buildContent(
  new Map<string, unknown>([
    ["dsa/module.json", { topic: "t_dsa", title: "DSA" }],
    [
      "dsa/01-basics.json",
      {
        id: "basics",
        name: "Basics",
        items: [
          {
            id: "win",
            title: "Sliding Window",
            problems: [{ title: "w", url: "https://leetcode.com/problems/w/", level: "Easy" }],
            notes: {
              recognition: { vi: "- đoạn con liên tiếp", en: "- contiguous subarray" },
              pitfalls: { vi: "- quên co cửa sổ", en: "- forgetting to shrink" },
            },
          },
          {
            id: "two",
            title: "Two Pointers",
            problems: [{ title: "t", url: "https://leetcode.com/problems/t/", level: "Easy" }],
          },
        ],
      },
    ],
  ])
)

function setUp() {
  const nb = withDefaultTopics(emptyNotebook(), "vi")
  for (const itemId of ["win", "two"]) {
    const made = patternFromItem(content, itemId, "vi", EPOCH)!
    nb.phases[made.phase.id] = made.phase
    nb.patterns[made.pattern.id] = made.pattern
  }
  nb.patterns.pt_win!.sections = {
    recognition: "- tìm max/min trên đoạn con",
    template: "int l = 0;",
    pitfalls: "- quên co cửa sổ",
  }
  notebookActions.init(nb)
}

const renderPage = () =>
  render(
    <ContentProvider content={content}>
      <CheatsheetPage id="t_dsa" />
      <Toaster />
    </ContentProvider>
  )

beforeEach(async () => {
  await i18n.changeLanguage("vi")
  setUp()
})

describe("CheatsheetPage", () => {
  it("shows the patterns started, own words first and samples marked", async () => {
    const user = userEvent.setup()
    renderPage()
    expect(
      screen.getByRole("heading", { level: 1, name: "DSA · Sổ tay một trang" })
    ).toBeInTheDocument()
    expect(screen.getByText("Đang hiện 1/2 pattern")).toBeInTheDocument()

    const win = screen.getByRole("article", { name: "Sliding Window" })
    expect(within(win).getByText("Đang học")).toBeInTheDocument()
    expect(within(win).getByText("tìm max/min trên đoạn con")).toBeInTheDocument()
    // The pitfalls hold only the sample: shown, marked
    expect(within(win).getByText("quên co cửa sổ")).toBeInTheDocument()
    expect(within(win).getAllByText("mẫu")).toHaveLength(1)
    expect(screen.queryByRole("article", { name: "Two Pointers" })).toBeNull()

    await user.click(screen.getByRole("checkbox", { name: "Chỉ pattern đã bắt đầu" }))
    expect(screen.getByRole("article", { name: "Two Pointers" })).toHaveTextContent("Chưa viết gì.")
    expect(screen.getByText("Đang hiện 2/2 pattern")).toBeInTheDocument()
  })

  it("copies the sheet as Markdown, and says so when the clipboard refuses", async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    // After setup(): user-event puts its own clipboard stub on navigator
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    renderPage()
    await user.click(screen.getByRole("button", { name: "Copy dạng Markdown" }))
    expect(writeText).toHaveBeenCalledTimes(1)
    const text = writeText.mock.calls[0]![0] as string
    expect(text).toContain("# DSA · Sổ tay một trang")
    expect(text).toContain("### Sliding Window · Đang học")
    expect(text).toContain("**Template code**\n\n```\nint l = 0;\n```")
    expect(text).toContain("**Bẫy đã dính** _(mẫu)_")
    expect(await screen.findByText("Đã copy sổ tay dạng Markdown.")).toBeInTheDocument()

    writeText.mockRejectedValue(new Error("denied"))
    await user.click(screen.getByRole("button", { name: "Copy dạng Markdown" }))
    await waitFor(() => expect(screen.getByText(/Không copy được/)).toBeInTheDocument())
  })
})
