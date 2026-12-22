import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"
import i18n from "@/i18n"
import { App } from "@/app"
import { ContentProvider } from "@/content/context"
import { buildContent, dataFiles } from "@/content/load"
import { liveValues } from "@/notebook/logic"
import { withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { mockActions, useMockStore } from "@/state/mock"
import { sessionActions, useSessionStore } from "@/state/session"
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

/** navigate() changed the hash: let the app hear it */
const settle = () => act(async () => window.dispatchEvent(new HashChangeEvent("hashchange")))

beforeEach(async () => {
  await i18n.changeLanguage("vi")
  sessionStorage.clear()
  sessionActions.end()
  mockActions.end()
  notebookActions.init(withDefaultTopics(emptyNotebook(), "vi"))
  useUiStore.setState({ lastTopicId: null, lastTopicRoutes: {}, lastPatternId: null })
  window.location.hash = ""
})

describe("study session", () => {
  it("runs Today's plan from Start to the end screen", async () => {
    const user = userEvent.setup()
    const pattern = notebookActions.addPattern("t_dsa", null, "Two Pointers")
    renderApp()
    await go("#/")
    await user.click(await screen.findByRole("button", { name: "Bắt đầu buổi học" }))
    await settle()
    expect(window.location.hash).toBe("#/session")
    await screen.findByRole("heading", { level: 1, name: "Buổi học" })
    expect(screen.getAllByText("Việc 1/1").length).toBeGreaterThan(0)

    // Open goes to the task's screen, where the session bar finishes it
    await user.click(screen.getByRole("button", { name: /^Mở/ }))
    await settle()
    expect(window.location.hash).toBe(`#/pattern/${pattern}`)
    const bar = await screen.findByRole("region", { name: "Buổi học đang chạy" })
    await user.click(within(bar).getByRole("button", { name: /Xong buổi học/ }))
    await settle()
    expect(window.location.hash).toBe("#/session")
    await screen.findByRole("heading", { level: 1, name: "Xong buổi học" })
    expect(screen.getByText("1/1")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Về trang Hôm nay" }))
    expect(useSessionStore.getState().session).toBeNull()
  })
})

describe("mock interview", () => {
  it("hides the pattern, logs the rubric as an attempt, then reveals the pattern", async () => {
    const user = userEvent.setup()
    const pattern = notebookActions.addPattern("t_dsa", null, "Two Pointers")
    const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`
    const [tried, fresh] = notebookActions.addProblems([
      { url: lc("alpha"), title: "Alpha", patternIds: [pattern] },
      { url: lc("beta"), title: "Beta Problem", patternIds: [pattern] },
    ])
    // Tried today: the pattern is being learned, and Alpha is too recent for a mock
    notebookActions.logAttempt(tried!, {
      outcome: "hint",
      minutes: 20,
      mistakes: [],
      note: "",
      code: "",
      lang: "",
    })
    renderApp()
    await go("#/mock")
    await screen.findByRole("heading", { level: 1, name: "Phỏng vấn thử" })
    expect(screen.getByText("1 bài có thể ra")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /^Bắt đầu/ }))

    expect(screen.getByText("Beta Problem")).toBeInTheDocument()
    expect(screen.queryByText("Two Pointers")).toBeNull()
    expect(screen.getByRole("timer")).toHaveTextContent(/^4[45]:\d\d$/)
    await user.click(screen.getByRole("checkbox", { name: /Làm rõ đề/ }))
    await user.click(screen.getByRole("button", { name: "Dừng và tự chấm" }))

    const log = screen.getByRole("button", { name: "Ghi lại và xem pattern" })
    expect(log).toBeDisabled()
    for (const three of screen.getAllByRole("radio", { name: "3" })) await user.click(three)
    await user.click(screen.getByRole("radio", { name: /Cần gợi ý/ }))
    await user.click(log)

    const attempt = liveValues(notebookActions.get().attempts).find((a) => a.problemId === fresh)!
    expect(attempt).toMatchObject({ outcome: "hint", minutes: 1 })
    expect(attempt.note).toBe(
      [
        "Phỏng vấn thử: 1/45 phút",
        "Giao tiếp: 3/4 · Giải quyết vấn đề: 3/4 · Code: 3/4 · Test: 3/4",
        "Đã nói: Làm rõ đề",
      ].join("\n")
    )
    // Now the pattern is shown
    expect(screen.getByRole("link", { name: "Two Pointers" })).toHaveAttribute(
      "href",
      `#/pattern/${pattern}`
    )
    await user.click(screen.getByRole("button", { name: "Phỏng vấn bài khác" }))
    expect(useMockStore.getState().mock).toBeNull()
  })
})
