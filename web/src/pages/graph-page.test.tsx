import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"
import i18n from "@/i18n"
import { ContentProvider } from "@/content/context"
import { buildContent } from "@/content/load"
import { withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import GraphPage from "@/pages/graph-page"
import { useUiStore } from "@/state/ui"

const content = buildContent(new Map())

const renderPage = () =>
  render(
    <ContentProvider content={content}>
      <GraphPage />
    </ContentProvider>
  )

beforeEach(async () => {
  await i18n.changeLanguage("vi")
  notebookActions.init(withDefaultTopics(emptyNotebook(), "vi"))
  useUiStore.setState({ trackByTopic: {}, lastTopicId: null })
})

describe("GraphPage", () => {
  it("opens on the prerequisite map of the topic opened last, with a topic picker", async () => {
    const user = userEvent.setup()
    notebookActions.addPattern("t_dsa", null, "Arrays")
    notebookActions.addPattern("t_java", null, "HashMap")
    useUiStore.setState({ lastTopicId: "t_java" })
    renderPage()
    expect(screen.getByRole("heading", { level: 1, name: "Bản đồ học trước" })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "Bản đồ học trước" })).toHaveAttribute(
      "aria-checked",
      "true"
    )
    const map = screen.getByRole("region", { name: "Bản đồ học trước của Java Core" })
    expect(within(map).getByRole("link", { name: /^HashMap/ })).toBeInTheDocument()

    await user.selectOptions(screen.getByRole("combobox", { name: "Chủ đề" }), "t_dsa")
    const dsa = screen.getByRole("region", { name: "Bản đồ học trước của DSA" })
    expect(within(dsa).getByRole("link", { name: /^Arrays/ })).toBeInTheDocument()
  })
})
