import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"
import i18n from "@/i18n"
import { ContentProvider } from "@/content/context"
import { buildContent } from "@/content/load"
import { EPOCH, withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook, type Attempt, type Notebook } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { MistakesPage } from "@/pages/mistakes-page"

const content = buildContent(new Map())
const yesterday = () => new Date(Date.now() - 86_400_000).toISOString()

function attempt(id: string, problemId: string, mistakes: string[], note = ""): Attempt {
  const at = yesterday()
  return {
    id,
    updatedAt: at,
    problemId,
    at,
    minutes: 20,
    outcome: "hint",
    mistakes,
    note,
    code: "",
    lang: "",
  }
}

function notebook(attempts: Attempt[]): Notebook {
  const nb = withDefaultTopics(emptyNotebook(), "vi")
  nb.patterns.pt_win = {
    id: "pt_win",
    updatedAt: EPOCH,
    topicId: "t_dsa",
    phaseId: null,
    name: "Sliding Window",
    order: 0,
    theory: false,
    sections: {},
    requires: [],
    related: [],
    createdAt: EPOCH,
  }
  nb.problems.p1 = {
    id: "p1",
    updatedAt: EPOCH,
    url: "https://leetcode.com/problems/minimum-window-substring/",
    title: "Minimum Window Substring",
    level: "hard",
    patternIds: ["pt_win"],
    notes: "",
    variants: {},
    createdAt: EPOCH,
  }
  for (const a of attempts) nb.attempts[a.id] = a
  return nb
}

const renderPage = () =>
  render(
    <ContentProvider content={content}>
      <MistakesPage />
    </ContentProvider>
  )

beforeEach(async () => {
  await i18n.changeLanguage("vi")
})

describe("MistakesPage", () => {
  it("explains where tags come from when none is logged", () => {
    notebookActions.init(notebook([]))
    renderPage()
    expect(screen.getByRole("heading", { level: 1, name: "Sổ lỗi" })).toBeInTheDocument()
    expect(screen.getByText("Chưa ghi lỗi nào.")).toBeInTheDocument()
    expect(screen.getByText(/chọn lỗi đã mắc ở mục “Sai ở đâu”/)).toBeInTheDocument()
  })

  it("groups attempts by tag, with the problem, its pattern and the note", async () => {
    const user = userEvent.setup()
    notebookActions.init(
      notebook([
        attempt("a1", "p1", ["edge", "boundary"], "quên chuỗi rỗng"),
        attempt("a2", "p1", ["edge"]),
      ])
    )
    renderPage()
    const edge = screen.getByRole("region", { name: "Quên edge case" })
    expect(within(edge).getByText(/2 lần trong 30 ngày qua/)).toBeInTheDocument()
    expect(within(edge).getAllByRole("link", { name: "Minimum Window Substring" })).toHaveLength(2)
    expect(within(edge).getByRole("link", { name: "Sliding Window" })).toHaveAttribute(
      "href",
      "#/pattern/pt_win"
    )
    expect(within(edge).getByText("quên chuỗi rỗng")).toBeInTheDocument()
    expect(
      screen.getByRole("region", { name: "Sai biên, lệch 1 (off-by-one)" })
    ).toBeInTheDocument()

    // Another topic: nothing logged there
    await user.selectOptions(screen.getByRole("combobox", { name: "Chủ đề" }), "t_java")
    expect(screen.queryByRole("region", { name: "Quên edge case" })).toBeNull()
    expect(screen.getByText("Chưa ghi lỗi nào ở chủ đề Java Core.")).toBeInTheDocument()
  })
})
