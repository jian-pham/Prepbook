import { act, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"
import i18n from "@/i18n"
import { App } from "@/app"
import { paletteActions } from "@/components/shell/command-palette"
import { shortcutsActions } from "@/components/shell/shortcuts-dialog"
import { ContentProvider } from "@/content/context"
import { buildContent, dataFiles } from "@/content/load"
import { localize } from "@/content/localize"
import { setTheme, useThemeStore } from "@/lib/theme"
import { withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { patternIdFor } from "@/notebook/suggestions"
import { uiActions, useUiStore } from "@/state/ui"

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

/** jsdom changes the hash on navigate(); the app hears about it from the event */
async function settle(hash: string) {
  await waitFor(() => expect(window.location.hash).toBe(hash))
  await act(async () => window.dispatchEvent(new HashChangeEvent("hashchange")))
}

const palette = () => screen.findByRole("dialog", { name: "Bảng lệnh" })
const box = (dialog: HTMLElement) =>
  within(dialog).getByRole("combobox", { name: "Tìm hoặc gõ lệnh" })

beforeEach(async () => {
  await i18n.changeLanguage("vi")
  notebookActions.init(withDefaultTopics(emptyNotebook(), "vi"))
  uiActions.setSidebarOpen(true)
  useUiStore.setState({ lastTopicId: null, lastTopicRoutes: {}, lastPatternId: null })
  act(() => {
    paletteActions.setOpen(false)
    shortcutsActions.setOpen(false)
  })
  window.location.hash = ""
})

describe("CommandPalette", () => {
  it("opens with Ctrl K and with /, and lists the actions until something is typed", async () => {
    const user = userEvent.setup()
    renderApp()
    await user.keyboard("{Control>}k{/Control}")
    let dialog = await palette()
    expect(box(dialog)).toHaveFocus()
    const actions = within(dialog).getByRole("group", { name: "Lệnh" })
    expect(within(actions).getByRole("option", { name: "Bắt đầu buổi học" })).toBeInTheDocument()
    expect(within(actions).getByRole("option", { name: "Đoán pattern" })).toBeInTheDocument()
    expect(
      within(actions).getByRole("option", { name: "Chuyển sang Java Core" })
    ).toBeInTheDocument()
    // The first row is selected, and the box says so
    const first = within(dialog).getAllByRole("option")[0]!
    expect(first).toHaveAttribute("aria-selected", "true")
    expect(box(dialog)).toHaveAttribute("aria-activedescendant", first.id)

    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    await user.keyboard("/")
    dialog = await palette()
    expect(box(dialog)).toHaveValue("")
  })

  it("runs an action from the keyboard, accents optional", async () => {
    const user = userEvent.setup()
    renderApp()
    await user.keyboard("{Control>}k{/Control}")
    const dialog = await palette()
    await user.type(box(dialog), "so loi")
    expect(within(dialog).getAllByRole("option")[0]).toHaveAccessibleName("Mở sổ lỗi")
    await user.keyboard("{Enter}")
    await settle("#/mistakes")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("finds an action by its English title, and moves with the arrows", async () => {
    const user = userEvent.setup()
    setTheme("light")
    renderApp()
    act(() => paletteActions.setOpen(true))
    const dialog = await palette()
    await user.type(box(dialog), "theme")
    const options = within(dialog).getAllByRole("option")
    expect(options[0]).toHaveAccessibleName("Chuyển sang giao diện tối")
    // ↑ from the first row wraps to the last
    await user.keyboard("{ArrowUp}")
    expect(options.at(-1)).toHaveAttribute("aria-selected", "true")
    await user.keyboard("{ArrowDown}")
    expect(options[0]).toHaveAttribute("aria-selected", "true")
    await user.keyboard("{Enter}")
    expect(useThemeStore.getState().resolved).toBe("dark")
    act(() => setTheme("light"))
  })

  it("finds notes, and lesson headings that open the pattern's Learn tab", async () => {
    const user = userEvent.setup()
    const pattern = notebookActions.addPattern("t_dsa", null, "Monotonic Stack")
    notebookActions.setSection(pattern, "recognition", "next greater element")
    renderApp()
    act(() => paletteActions.setOpen(true))
    let dialog = await palette()

    // Found by a word in its notes
    await user.type(box(dialog), "greater elem")
    const notes = within(dialog).getByRole("group", { name: "Chủ đề, pattern, bài, tài liệu" })
    expect(within(notes).getByRole("option", { name: /Monotonic Stack/ })).toBeInTheDocument()

    // A heading of a lesson in data/: the pattern is not added, so it says so and opens the
    // topic page that offers it
    const entry = [...content.items.values()].find((e) => localize(e.item.lesson, "vi"))!
    const lesson = localize(entry.item.lesson, "vi")!
    const heading = lesson
      .split("\n")
      .find((line) => /^##\s/.test(line))!
      .replace(/^##\s+/, "")
      .replace(/\s*\{#[^}]*\}\s*$/, "")
      .replace(/`|\*\*/g, "")
    await user.clear(box(dialog))
    await user.type(box(dialog), heading)
    const lessons = within(dialog).getByRole("group", { name: "Bài giảng" })
    const row = within(lessons).getAllByRole("option", {
      name: new RegExp(`^${escape(heading)}`),
    })[0]!
    expect(row).toHaveTextContent("chưa thêm")
    await user.click(row)
    await settle(`#/topic/${entry.module.topicId}`)

    // Once added, it opens the pattern on Learn
    const added = notebookActions.addSuggestedPattern(content, entry.item.id, "vi")!
    expect(added).toBe(patternIdFor(entry.item.id))
    act(() => paletteActions.setOpen(true))
    dialog = await palette()
    await user.type(box(dialog), heading)
    const again = within(within(dialog).getByRole("group", { name: "Bài giảng" })).getAllByRole(
      "option",
      { name: new RegExp(`^${escape(heading)}`) }
    )[0]!
    expect(again).not.toHaveTextContent("chưa thêm")
    await user.click(again)
    await settle(`#/pattern/${added}/learn`)
  })

  it("opens from the header's search button and toggles the sidebar", async () => {
    const user = userEvent.setup()
    renderApp()
    await go("#/topic/t_dsa")
    await screen.findByRole("heading", { level: 1 })
    await user.click(screen.getByRole("button", { name: /^Tìm/ }))
    const dialog = await palette()
    await user.type(box(dialog), "an lo trinh")
    await user.keyboard("{Enter}")
    expect(useUiStore.getState().sidebarOpen).toBe(false)
  })

  it("says so when nothing matches", async () => {
    const user = userEvent.setup()
    renderApp()
    act(() => paletteActions.setOpen(true))
    const dialog = await palette()
    await user.type(box(dialog), "zzzqqq")
    expect(within(dialog).queryAllByRole("option")).toHaveLength(0)
    expect(within(dialog).getByText("Không tìm thấy gì.")).toBeInTheDocument()
  })
})

describe("ShortcutsDialog", () => {
  it("opens with ? outside a text field and lists the app's keys", async () => {
    const user = userEvent.setup()
    renderApp()
    await user.keyboard("?")
    const dialog = await screen.findByRole("dialog", { name: "Phím tắt" })
    expect(within(dialog).getByText("Mở bảng lệnh: tìm và chạy lệnh")).toBeInTheDocument()
    expect(within(dialog).getByText("Chọn đáp án theo số")).toBeInTheDocument()
    expect(within(dialog).getByText("Chạy hoặc dừng")).toBeInTheDocument()
    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  })

  it("leaves ? and / to a text field", async () => {
    const user = userEvent.setup()
    renderApp()
    await go("#/inbox")
    const field = await screen.findByRole("textbox", { name: "Link" })
    await user.type(field, "a?b/c")
    expect(field).toHaveValue("a?b/c")
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("is opened from the palette", async () => {
    const user = userEvent.setup()
    renderApp()
    act(() => paletteActions.setOpen(true))
    const dialog = await palette()
    await user.type(box(dialog), "phim tat")
    await user.keyboard("{Enter}")
    expect(await screen.findByRole("dialog", { name: "Phím tắt" })).toBeInTheDocument()
    expect(screen.queryByRole("dialog", { name: "Bảng lệnh" })).toBeNull()
  })
})

/** A heading as a literal inside a RegExp */
function escape(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}
