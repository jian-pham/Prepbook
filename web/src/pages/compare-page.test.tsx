import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"
import i18n from "@/i18n"
import { App } from "@/app"
import { ContentProvider } from "@/content/context"
import { buildContent, dataFiles } from "@/content/load"
import { withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { useUiStore } from "@/state/ui"

const content = buildContent(dataFiles)

function renderApp() {
  return render(
    <ContentProvider content={content}>
      <App />
    </ContentProvider>
  )
}

async function go(hash: string) {
  await act(async () => {
    window.location.hash = hash
    window.dispatchEvent(new HashChangeEvent("hashchange"))
  })
}

beforeEach(async () => {
  await i18n.changeLanguage("vi")
  notebookActions.init(withDefaultTopics(emptyNotebook(), "vi"))
  useUiStore.setState({ lastTopicId: null, lastTopicRoutes: {}, lastPatternId: null })
  window.location.hash = ""
})

describe("ComparePage", () => {
  it("shows the page in its topic, with the patterns it compares", async () => {
    const user = userEvent.setup()
    renderApp()
    await go("#/compare/bfs-vs-dfs")
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("BFS vs DFS")
    // It belongs to the DSA topic: that topic's roadmap sits beside it
    expect(screen.getByRole("complementary", { name: "Lộ trình DSA" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Tóm tắt" })).toBeInTheDocument()

    // Patterns not in the notebook yet can be added from here, then link to the pattern
    const chips = screen.getByRole("list", { name: "Các pattern được so sánh" })
    expect(within(chips).queryAllByRole("link")).toHaveLength(0)
    await user.click(within(chips).getAllByRole("button", { name: /^Thêm .* vào notebook$/ })[0]!)
    expect(within(chips).getByRole("link")).toHaveAttribute("href", "#/pattern/pt_p3-graph")
  })

  it("is linked from the pattern's material tab and from the topic page", async () => {
    notebookActions.addSuggestedPattern(content, "p3-graph", "vi")
    renderApp()
    await go("#/pattern/pt_p3-graph/more")
    // Named after the other pattern of the page, by its title in data/ (not added yet)
    const link = await screen.findByRole("link", { name: "BFS tìm shortest path (unweighted)" })
    expect(link).toHaveAttribute("href", "#/compare/bfs-vs-dfs")

    await go("#/topic/t_dsa")
    const panel = (await screen.findByText("Pattern dễ nhầm")).closest("section")!
    expect(within(panel).getByRole("link", { name: "BFS vs DFS" })).toHaveAttribute(
      "href",
      "#/compare/bfs-vs-dfs"
    )
  })

  it("says so for an unknown page", async () => {
    renderApp()
    await go("#/compare/nope")
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(
      "Không tìm thấy trang này"
    )
  })
})
