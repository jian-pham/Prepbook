import { render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import i18n from "@/i18n"
import { PrereqMap } from "@/components/graph/prereq-map"
import { ContentProvider } from "@/content/context"
import { buildContent } from "@/content/load"
import { withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { useUiStore } from "@/state/ui"

const content = buildContent(new Map())

const renderMap = (topicId = "t_dsa") =>
  render(
    <ContentProvider content={content}>
      <PrereqMap topicId={topicId} />
    </ContentProvider>
  )

beforeEach(async () => {
  await i18n.changeLanguage("vi")
  notebookActions.init(withDefaultTopics(emptyNotebook(), "vi"))
  useUiStore.setState({ trackByTopic: {}, lastTopicId: null })
})

describe("PrereqMap", () => {
  it("draws the topic's patterns as links, an arrow per prerequisite", () => {
    const basics = notebookActions.addPattern("t_dsa", null, "Arrays")
    const pointers = notebookActions.addPattern("t_dsa", null, "Two Pointers")
    const window = notebookActions.addPattern("t_dsa", null, "Sliding Window")
    notebookActions.addPattern("t_java", null, "HashMap")
    notebookActions.updatePattern(pointers, { requires: [basics] })
    notebookActions.updatePattern(window, { requires: [basics, pointers] })
    const { container } = renderMap()

    const map = screen.getByRole("region", { name: "Bản đồ học trước của DSA" })
    const links = within(map).getAllByRole("link")
    // Column by column: Arrays, then Two Pointers, then Sliding Window; not Java's pattern
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      `#/pattern/${basics}`,
      `#/pattern/${pointers}`,
      `#/pattern/${window}`,
    ])
    const arrows = [...container.querySelectorAll("path[data-from]")].map(
      (p) => `${p.getAttribute("data-from")}>${p.getAttribute("data-to")}`
    )
    expect(arrows).toEqual([
      `${basics}>${pointers}`,
      `${basics}>${window}`,
      `${pointers}>${window}`,
    ])

    // The level is written out, and the relations are read out
    const middle = within(map).getByRole("link", { name: /^Two Pointers/ })
    expect(middle).toHaveTextContent("Chưa học")
    expect(middle).toHaveAccessibleName(
      "Two Pointers, Chưa học. Học trước: Arrays. Mở ra: Sliding Window."
    )
  })

  it("marks the pattern to learn next", () => {
    const first = notebookActions.addPattern("t_dsa", null, "Arrays")
    const second = notebookActions.addPattern("t_dsa", null, "Two Pointers")
    notebookActions.updatePattern(second, { requires: [first] })
    renderMap()
    expect(screen.getByRole("link", { name: /^Arrays/ })).toHaveTextContent("Tiếp theo")
    expect(screen.getByRole("link", { name: /^Two Pointers/ })).not.toHaveTextContent("Tiếp theo")
  })

  it("says when the topic has no pattern, or no prerequisite yet", () => {
    const { unmount } = renderMap()
    expect(screen.getByText(/^Chủ đề này chưa có pattern nào/)).toBeInTheDocument()
    unmount()
    notebookActions.addPattern("t_dsa", null, "Arrays")
    renderMap()
    expect(screen.getByText(/^Chưa pattern nào ở đây có quan hệ học trước/)).toBeInTheDocument()
  })
})
