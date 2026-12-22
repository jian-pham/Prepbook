import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"
import "@/i18n"
import i18n from "@/i18n"
import { App } from "@/app"
import { ContentProvider } from "@/content/context"
import { buildContent, dataFiles, modulesOf } from "@/content/load"
import { localize } from "@/content/localize"
import { dayKey } from "@/lib/dates"
import { KEYS, storage } from "@/lib/storage"
import { liveValues } from "@/notebook/logic"
import { withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook, type Notebook } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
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

const saved = () => storage.get(KEYS.notebook) as Notebook

beforeEach(async () => {
  await i18n.changeLanguage("vi")
  notebookActions.init(withDefaultTopics(emptyNotebook(), "vi"))
  uiActions.setProblemSort([])
  uiActions.setProblemFilters([])
  uiActions.setSuggestSort("order")
  uiActions.setSuggestFilter("platform", [])
  uiActions.setSuggestFilter("level", [])
  uiActions.setAiMode("hint")
  uiActions.setSolveStepsOpen(true)
  uiActions.setEditRoadmap(false)
  uiActions.setSidebarOpen(true)
  useUiStore.setState({ lastTopicId: null, lastTopicRoutes: {}, lastPatternId: null })
  useUiStore.setState({ trackByTopic: {}, interviewDate: null, hoursPerWeek: 7 })
  window.location.hash = ""
})

/** Follow a link: jsdom changes the hash, the app needs to hear about it */
async function follow(user: ReturnType<typeof userEvent.setup>, link: HTMLElement) {
  const to = link.getAttribute("href")!
  await user.click(link)
  await waitFor(() => expect(window.location.hash).toBe(to))
  await act(async () => window.dispatchEvent(new HashChangeEvent("hashchange")))
}

const roadmapOf = (name: string) => screen.findByRole("complementary", { name: `Lộ trình ${name}` })

/** A tab of the open pattern page: Học, Bài, Ghi chú, Thẻ & tài liệu */
const patternTab = (name: RegExp) =>
  within(screen.getByRole("navigation", { name: "Các phần của pattern" })).getByRole("link", {
    name,
  })

describe("App", () => {
  it("opens on Today with the default topics, and no topic sidebar", () => {
    renderApp()
    // Today's own copy is checked by its own tests; here only that it opens
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument()
    expect(screen.getAllByText("System Design").length).toBeGreaterThan(0)
    // Today is shared by every topic: one tab per topic in the header, no roadmap beside it
    const tabs = screen.getByRole("navigation", { name: "Chủ đề" })
    expect(within(tabs).getByRole("link", { name: "DSA" })).toHaveAttribute("href", "#/topic/t_dsa")
    expect(screen.queryByRole("complementary", { name: /^Lộ trình/ })).toBeNull()
    expect(screen.queryByRole("tree")).toBeNull()
  })

  it("builds a roadmap: a phase, a pattern, notes, a problem and an attempt", async () => {
    const user = userEvent.setup()
    renderApp()
    await go("#/topic/t_dsa")
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("DSA")

    // Adding and reordering wait for edit mode
    const main = screen.getByRole("main")
    expect(within(main).queryByRole("textbox", { name: "Thêm giai đoạn" })).toBeNull()
    await user.click(within(main).getByRole("button", { name: "Sửa lộ trình" }))
    await user.type(screen.getByRole("textbox", { name: "Thêm giai đoạn" }), "Giai đoạn 1{Enter}")
    const addPattern = await screen.findAllByRole("textbox", { name: "Thêm pattern" })
    await user.type(addPattern[0]!, "Sliding Window{Enter}")
    const link = await screen.findByRole("link", { name: "Sliding Window" })

    // The pattern page: write the first section
    await user.click(link)
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/pattern\//))
    await act(async () => window.dispatchEvent(new HashChangeEvent("hashchange")))
    await screen.findByRole("heading", { level: 1, name: /Sliding Window/ })
    // A DSA pattern is a learning path: its notes open from their step
    await user.click(screen.getByRole("button", { name: /^Nhận diện/ }))
    await user.click(screen.getByRole("button", { name: "Sửa: Nhận diện" }))
    await user.type(screen.getByRole("textbox", { name: "Nhận diện" }), "đoạn con liên tiếp")
    const pattern = liveValues(saved().patterns).find((p) => p.name === "Sliding Window")!
    expect(pattern.sections.recognition).toBe("đoạn con liên tiếp")

    // Add a problem by its link, on the Problems tab
    await follow(user, patternTab(/^Bài/))
    await user.type(
      screen.getByRole("textbox", { name: "Link bài" }),
      "https://leetcode.com/problems/longest-substring-without-repeating-characters/"
    )
    await user.click(screen.getByRole("button", { name: "Thêm bài" }))
    const problem = liveValues(saved().problems)[0]!
    expect(problem.title).toBe("Longest Substring Without Repeating Characters") // known from data/

    // Log an attempt on the problem's page
    await go(`#/problem/${problem.id}`)
    await screen.findByRole("heading", { level: 1, name: /Longest Substring/ })
    expect(screen.getByText("Chưa làm")).toBeInTheDocument()
    // The form opens from Done, beside the timer
    await user.click(screen.getByRole("button", { name: "Xong, ghi lần làm" }))
    await user.click(screen.getByRole("radio", { name: /Cần gợi ý/ }))
    await user.type(screen.getByRole("spinbutton", { name: "Số phút" }), "35")
    await user.click(screen.getByRole("button", { name: "Lưu lần làm" }))
    const attempts = liveValues(saved().attempts)
    expect(attempts).toHaveLength(1)
    expect(attempts[0]).toMatchObject({ outcome: "hint", minutes: 35 })
    // The status comes from the attempts: done, and how the latest one went
    expect(screen.getByText("Đã giải · cần gợi ý")).toBeInTheDocument()
    expect(screen.getByText("1 lần làm")).toBeInTheDocument()
    expect(screen.getByText("Làm lại: sau 3 ngày")).toBeInTheDocument()
    // Three pages and ~100 typed keys, each a save and a render: near 5 s on a busy machine
  }, 15_000)

  it("sorts a pattern's problem table, and the problem page steps in that order", async () => {
    const user = userEvent.setup()
    const pattern = notebookActions.addPattern("t_dsa", null, "Two Pointers")
    const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`
    const [twoSum] = notebookActions.addProblems([
      { url: lc("two-sum"), title: "Two Sum", level: "easy", patternIds: [pattern] },
      { url: lc("4sum"), title: "4Sum", patternIds: [pattern] },
      { url: lc("3sum"), title: "3Sum", level: "medium", patternIds: [pattern] },
    ])
    renderApp()
    await go(`#/pattern/${pattern}/problems`)
    const table = await screen.findByRole("table")
    const order = () =>
      within(screen.getByRole("table"))
        .getAllByRole("link")
        .map((link) => link.textContent)
    expect(order()).toEqual(["Two Sum", "4Sum", "3Sum"]) // the order added

    // Ascending, descending, then the order added again
    const byTitle = within(table).getByRole("button", { name: "Bài" })
    await user.click(byTitle)
    expect(order()).toEqual(["3Sum", "4Sum", "Two Sum"])
    expect(byTitle.closest("th")).toHaveAttribute("aria-sort", "ascending")
    await user.click(byTitle)
    expect(order()).toEqual(["Two Sum", "4Sum", "3Sum"])
    expect(byTitle.closest("th")).toHaveAttribute("aria-sort", "descending")
    await user.click(byTitle)
    expect(byTitle.closest("th")).not.toHaveAttribute("aria-sort")

    // A problem with no level goes last, both ways
    const byLevel = within(table).getByRole("button", { name: "Mức" })
    await user.click(byLevel)
    expect(order()).toEqual(["Two Sum", "3Sum", "4Sum"])
    await user.click(byLevel)
    expect(order()).toEqual(["3Sum", "Two Sum", "4Sum"])
    expect(storage.get(KEYS.problemSort)).toEqual([{ id: "level", desc: true }])

    // The arrows on the problem page follow the sorted table
    await go(`#/problem/${twoSum}`)
    await screen.findByRole("heading", { level: 1, name: /Two Sum/ })
    expect(screen.getByRole("button", { name: "Bài trước: 3Sum" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Bài sau: 4Sum" })).toBeEnabled()

    await go(`#/pattern/${pattern}/problems`)
    await user.click(await screen.findByRole("button", { name: "Về thứ tự đã thêm" }))
    expect(order()).toEqual(["Two Sum", "4Sum", "3Sum"])
    expect(screen.queryByRole("button", { name: "Về thứ tự đã thêm" })).not.toBeInTheDocument()
  })

  it("filters the problem table by level and status, and the arrows follow", async () => {
    const user = userEvent.setup()
    const pattern = notebookActions.addPattern("t_dsa", null, "Two Pointers")
    const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`
    const [alpha, beta, gamma] = notebookActions.addProblems([
      { url: lc("alpha"), title: "Alpha", level: "easy", patternIds: [pattern] },
      // Capitalised, as the old roadmap writes it
      { url: lc("beta"), title: "Beta", level: "Medium", patternIds: [pattern] },
      { url: lc("gamma"), title: "Gamma", level: "medium", patternIds: [pattern] },
      { url: lc("delta"), title: "Delta", patternIds: [pattern] },
    ])
    const attempt = (id: string | undefined, outcome: "alone" | "hint") =>
      notebookActions.logAttempt(id!, {
        outcome,
        minutes: null,
        mistakes: [],
        note: "",
        code: "",
        lang: "",
      })
    attempt(alpha, "alone")
    attempt(beta, "hint")
    renderApp()
    await go(`#/pattern/${pattern}/problems`)
    await screen.findByRole("table")
    const order = () =>
      within(screen.getByRole("table"))
        .getAllByRole("link")
        .map((link) => link.textContent)
    // The filters sit in the column titles: a funnel opens a menu of values
    const openFilter = async (name: RegExp) => {
      await user.click(screen.getByRole("button", { name }))
      return screen.findByRole("menu")
    }
    const option = (menu: HTMLElement, name: RegExp) =>
      within(menu).getByRole("menuitemcheckbox", { name })

    let menu = await openFilter(/^Lọc theo mức/)
    await user.click(option(menu, /^Medium/))
    // The menu stays open, so several values can be picked in a row
    expect(option(menu, /^Medium/)).toHaveAttribute("aria-checked", "true")
    await user.keyboard("{Escape}")
    expect(order()).toEqual(["Beta", "Gamma"])
    expect(screen.getByText("Hiện 2/4 bài")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Lọc theo mức (đang chọn 1)" })).toBeInTheDocument()

    // The status counts only count what the level filter keeps
    menu = await openFilter(/^Lọc theo trạng thái/)
    expect(option(menu, /^Tự làm được/)).toHaveTextContent(/0$/)
    expect(option(menu, /^Cần gợi ý/)).toHaveTextContent(/1$/)
    await user.click(option(menu, /^Chưa làm/))
    await user.keyboard("{Escape}")
    expect(order()).toEqual(["Gamma"])

    menu = await openFilter(/^Lọc theo mức/)
    await user.click(within(menu).getByRole("menuitem", { name: "Bỏ lọc cột này" }))
    expect(order()).toEqual(["Gamma", "Delta"])

    // The arrows on the problem page step through the filtered rows only
    await go(`#/problem/${gamma}`)
    await screen.findByRole("heading", { level: 1, name: /Gamma/ })
    expect(
      screen.getByRole("navigation", { name: "Các bài trong Two Pointers" })
    ).toHaveTextContent("1 / 2")
    expect(screen.getByRole("button", { name: "Bài sau: Delta" })).toBeEnabled()
    // Solved now, so Gamma no longer matches "not done"; the arrows still go on to Delta
    await user.click(screen.getByRole("button", { name: "Xong, ghi lần làm" }))
    await user.click(screen.getByRole("radio", { name: /Tự làm được/ }))
    await user.click(screen.getByRole("button", { name: "Lưu lần làm" }))
    expect(screen.getByRole("button", { name: "Bài sau: Delta" })).toBeEnabled()

    await go(`#/pattern/${pattern}/problems`)
    await user.click(await screen.findByRole("button", { name: "Bỏ lọc" }))
    expect(order()).toEqual(["Alpha", "Beta", "Gamma", "Delta"])
  })

  it("sorts and filters the problem table by platform", async () => {
    const user = userEvent.setup()
    const pattern = notebookActions.addPattern("t_dsa", null, "Arrays")
    notebookActions.addProblems([
      { url: "https://leetcode.com/problems/two-sum/", title: "Two Sum", patternIds: [pattern] },
      {
        url: "https://www.hackerrank.com/challenges/pairs/problem",
        title: "Pairs",
        patternIds: [pattern],
      },
      {
        url: "https://cses.fi/problemset/task/1068",
        title: "Weird Algorithm",
        patternIds: [pattern],
      },
      { url: "https://leetcode.com/problems/3sum/", title: "3Sum", patternIds: [pattern] },
    ])
    renderApp()
    await go(`#/pattern/${pattern}/problems`)
    const table = await screen.findByRole("table")
    const order = () =>
      within(table)
        .getAllByRole("link")
        .map((link) => link.textContent)
    expect(within(table).getAllByText("LeetCode")).toHaveLength(2)

    await user.click(within(table).getByRole("button", { name: "Nền tảng" }))
    expect(order()).toEqual(["Weird Algorithm", "Pairs", "Two Sum", "3Sum"])
    await user.click(within(table).getByRole("button", { name: "Nền tảng" }))
    expect(order()).toEqual(["Two Sum", "3Sum", "Pairs", "Weird Algorithm"])

    await user.click(screen.getByRole("button", { name: /^Lọc theo nền tảng/ }))
    const menu = await screen.findByRole("menu")
    expect(within(menu).getByRole("menuitemcheckbox", { name: /^LeetCode/ })).toHaveTextContent(
      /2$/
    )
    await user.click(within(menu).getByRole("menuitemcheckbox", { name: /^HackerRank/ }))
    await user.keyboard("{Escape}")
    expect(order()).toEqual(["Pairs"])
    expect(screen.getByText("Hiện 1/4 bài")).toBeInTheDocument()
  })

  it("filters and sorts the suggested problems, and adds only those shown", async () => {
    const user = userEvent.setup()
    const entry = [...content.items.values()].find((e) => {
      const sites = new Set(e.item.problems?.map((p) => new URL(p.url).hostname))
      const links = e.item.resources?.length ?? 0
      return sites.has("leetcode.com") && sites.has("www.hackerrank.com") && links > 1
    })!
    const id = notebookActions.addSuggestedPattern(content, entry.item.id, "vi")!
    // Everything comes in with the pattern: taken out again, its tab offers it back
    notebookActions.unlinkProblems(
      liveValues(saved().problems).map((p) => p.id),
      id
    )
    notebookActions.unlinkResources(
      liveValues(saved().resources).map((r) => r.id),
      id
    )
    const noteKeys = Object.keys(saved().patterns[id]!.sections)
    for (const key of noteKeys) notebookActions.setSection(id, key, "")
    const fromLeetCode = entry.item.problems!.filter((p) => p.url.includes("leetcode.com"))
    renderApp()
    await go(`#/pattern/${id}/problems`)
    await screen.findByRole("heading", { level: 1 })
    // The Problems tab adds problems only: notes and links are offered on their own tabs
    expect(
      screen.getByRole("button", { name: `Thêm tất cả (${entry.item.problems!.length})` })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Nền tảng" }))
    const menu = await screen.findByRole("menu")
    await user.click(within(menu).getByRole("menuitemcheckbox", { name: /^LeetCode/ }))
    await user.keyboard("{Escape}")
    expect(
      screen.getByText(`Hiện ${fromLeetCode.length}/${entry.item.problems!.length} bài`)
    ).toBeInTheDocument()
    expect(screen.queryByText(/^HackerRank/)).not.toBeInTheDocument()

    // By level: easy first
    await user.click(screen.getByRole("button", { name: "Sắp xếp" }))
    await user.click(await screen.findByRole("menuitemradio", { name: "Theo mức" }))
    const levels = screen.getAllByText(/^LeetCode · /).map((el) => el.textContent)
    expect(levels[0]).toBe("LeetCode · easy")
    expect(storage.get(KEYS.suggestSort)).toBe("level")

    // "Add all" adds what is shown: the LeetCode problems
    await user.click(screen.getByRole("button", { name: `Thêm tất cả (${fromLeetCode.length})` }))
    const problems = liveValues(saved().problems)
    expect(problems).toHaveLength(fromLeetCode.length)
    expect(problems.every((p) => p.url.includes("leetcode.com"))).toBe(true)
    expect(Object.values(saved().patterns[id]!.sections).some(Boolean)).toBe(false)
    expect(liveValues(saved().resources)).toHaveLength(0)

    // The theory comes back on the Notes tab, the links on Cards & material
    await follow(user, patternTab(/^Ghi chú/))
    await user.click(screen.getByRole("button", { name: `Chép tất cả vào (${noteKeys.length})` }))
    expect(Object.values(saved().patterns[id]!.sections).every(Boolean)).toBe(true)
    await follow(user, patternTab(/^Thẻ & tài liệu/))
    const links = entry.item.resources!.length
    await user.click(screen.getByRole("button", { name: `Thêm tất cả (${links})` }))
    expect(liveValues(saved().resources)).toHaveLength(links)
  })

  it("steps through a pattern's problems, then goes back to the pattern", async () => {
    const user = userEvent.setup()
    const sorting = notebookActions.addPattern("t_dsa", null, "Sorting")
    const pointers = notebookActions.addPattern("t_dsa", null, "Two Pointers")
    const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`
    notebookActions.addProblem({
      url: lc("sort-colors"),
      title: "Sort Colors",
      patternIds: [sorting],
    })
    const [, threeSum] = notebookActions.addProblems([
      { url: lc("two-sum"), title: "Two Sum", patternIds: [pointers] },
      { url: lc("3sum"), title: "3Sum", patternIds: [sorting, pointers] },
      { url: lc("4sum"), title: "4Sum", patternIds: [pointers] },
    ])
    renderApp()
    await go(`#/pattern/${pointers}`)
    await screen.findByRole("heading", { level: 1, name: /Two Pointers/ })
    await go(`#/problem/${threeSum}`)
    await screen.findByRole("heading", { level: 1, name: /3Sum/ })
    // 3Sum is in two patterns: it steps through the one it was opened from
    expect(
      screen.getByRole("navigation", { name: "Các bài trong Two Pointers" })
    ).toHaveTextContent("2 / 3")

    await user.click(screen.getByRole("button", { name: "Bài sau: 4Sum" }))
    await screen.findByRole("heading", { level: 1, name: /4Sum/ })
    expect(screen.getByRole("button", { name: "Bài sau" })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Bài trước: 3Sum" }))
    await screen.findByRole("heading", { level: 1, name: /3Sum/ })

    // Stepping added no history entries: Back skips the problems stepped through
    await user.click(screen.getByRole("button", { name: "Quay lại" }))
    await screen.findByRole("heading", { level: 1, name: /Two Pointers/ })
  })

  it("shows a DSA pattern as a learning path in two parts: theory, then practice", async () => {
    const user = userEvent.setup()
    const pattern = notebookActions.addSuggestedPattern(content, "p1-twoptr", "vi")!
    const item = content.items.get("p1-twoptr")!.item
    const variant = item.variants![0]!
    const example = item.problems!.find((p) => p.variant === variant.id && p.role === "example")!
    renderApp()
    await go(`#/pattern/${pattern}`)
    await screen.findByRole("heading", { level: 1, name: /Two Pointers/ })
    const lesson = screen.getByRole("region", { name: "Lộ trình học" })
    // The path is the Learn tab alone: the note sections live inside it, problems on their tab
    expect(screen.queryByRole("heading", { level: 2, name: /^1. Nhận diện/ })).toBeNull()
    expect(screen.queryByRole("heading", { level: 2, name: "Bài đã làm" })).toBeNull()

    // Two parts, each with its progress; nothing in your own words yet, so theory comes first
    const theoryTab = within(lesson).getByRole("tab", { name: /^Phần 1 · Lý thuyết/ })
    const practiceTab = within(lesson).getByRole("tab", { name: /^Phần 2 · Thực hành/ })
    expect(theoryTab).toHaveAttribute("aria-selected", "true")
    expect(theoryTab).toHaveTextContent("Tiếp theo")
    expect(theoryTab).toHaveTextContent("Đã ghi lại 0/3 mục")
    expect(practiceTab).toHaveAttribute("aria-selected", "false")
    expect(practiceTab).toHaveTextContent(/Xong 0\/\d+ dạng/)
    const theory = within(lesson).getByRole("tabpanel", { name: /^Phần 1/ })
    // Hidden until its tab is picked, so found through the tab
    const practice = document.getElementById(practiceTab.getAttribute("aria-controls")!)!
    expect(practice).not.toBeVisible()

    // Part 1 reads the lesson's theory alone: its steps stop before the worked example
    const steps = within(theory).getByRole("navigation", { name: "Các bước" })
    expect(within(steps).getByRole("button", { name: /Bài toán/ })).toBeInTheDocument()
    expect(within(steps).queryByRole("button", { name: /Bài mẫu/ })).toBeNull()
    expect(within(theory).getByRole("heading", { name: "Bài toán" })).toBeInTheDocument()

    // Then the theory written in your own words: the notes to rewrite start closed
    expect(
      within(theory).getByRole("heading", { name: "Ghi lại bằng lời của bạn" })
    ).toBeInTheDocument()
    const recognition = within(theory).getByRole("button", { name: /^Nhận diện/ })
    expect(recognition).toHaveAttribute("aria-expanded", "false")

    // A step opens to its explanation (a table here) and a quiz answered on the spot
    await user.click(recognition)
    expect(
      within(theory).getByRole("columnheader", { name: "Dấu hiệu trong đề" })
    ).toBeInTheDocument()
    const quiz = within(theory).getByRole("region", { name: "Luyện nhận diện" })
    await user.click(within(quiz).getByRole("radio", { name: "Same Direction (read / write)" }))
    expect(quiz).toHaveTextContent("Chưa đúng.")
    expect(quiz).toHaveTextContent("Câu 1/5 · đúng 0/1")
    await user.click(within(quiz).getByRole("button", { name: "Câu sau" }))
    await user.click(within(quiz).getByRole("radio", { name: "Same Direction (read / write)" }))
    expect(quiz).toHaveTextContent("Câu 2/5 · đúng 1/2")

    // The notes, still the copied sample, are folded under the explanation; edited in place
    const notes = within(theory).getByRole("button", { name: /^Ghi chú của bạn/ })
    expect(notes).toHaveAttribute("aria-expanded", "false")
    await user.click(notes)
    expect(within(theory).getByRole("button", { name: "Sửa: Nhận diện" })).toBeInTheDocument()

    // Words of your own tick a step; the sample alone does not
    const copied = saved().patterns[pattern]!.sections.idea!
    act(() =>
      notebookActions.setSection(
        pattern,
        "idea",
        `${copied}

Opposite Direction: hai đầu đi vào giữa`
      )
    )
    expect(theoryTab).toHaveTextContent("Đã ghi lại 1/3 mục")

    // Part 2: the lesson's worked example first, then a ladder per variant; the theory is
    // not read again there
    await user.click(practiceTab)
    expect(practiceTab).toHaveAttribute("aria-selected", "true")
    expect(within(practice).getByRole("heading", { name: /^Bài mẫu:/ })).toBeInTheDocument()
    expect(within(practice).queryByRole("heading", { name: "Bài toán" })).toBeNull()
    expect(within(practice).getByRole("heading", { name: "Bài tập theo dạng" })).toBeInTheDocument()

    // A variant's link goes back to Part 1, on that variant's heading
    await user.click(
      within(practice).getAllByRole("button", { name: "Đọc phần này trong bài giảng" })[0]!
    )
    expect(theoryTab).toHaveAttribute("aria-selected", "true")
    const variantHeading = document.getElementById(`lesson-${variant.id}`)
    expect(theory).toContainElement(variantHeading)
    expect(variantHeading).toHaveFocus()

    // The first variant's example opens its problem, named by its place on the ladder
    await user.click(practiceTab)
    await user.click(within(practice).getAllByRole("button", { name: "Học qua bài mẫu" })[0]!)
    await act(async () => window.dispatchEvent(new HashChangeEvent("hashchange")))
    await screen.findByRole("heading", {
      level: 1,
      name: (name) => name.includes(localize(example.title, "vi")),
    })
    const label = `${localize(variant.title, "vi")} · Bài mẫu`
    expect(screen.getByText(label)).toBeInTheDocument()

    // The example opens its help on the step-by-step explanation, leaving the saved choice alone
    expect(screen.getByRole("button", { name: "Bí? Xem gợi ý" })).toHaveAttribute(
      "aria-expanded",
      "true"
    )
    expect(screen.getByRole("radio", { name: "Giải thích từng bước" })).toHaveAttribute(
      "aria-checked",
      "true"
    )
    expect(storage.get(KEYS.aiMode)).toBe("hint")

    // A Java pattern keeps its own sections, with no path: with no lesson either, it opens
    // on its notes
    const java = notebookActions.addPattern("t_java", null, "HashMap")
    await go(`#/pattern/${java}`)
    await screen.findByRole("heading", { level: 1, name: /HashMap/ })
    expect(screen.queryByRole("region", { name: "Lộ trình học" })).toBeNull()
    expect(patternTab(/^Ghi chú/)).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("heading", { level: 2, name: "1. Là gì" })).toBeInTheDocument()
  })

  it("opens a DSA pattern on Part 2 once its theory is written up", async () => {
    const pattern = notebookActions.addSuggestedPattern(content, "p1-twoptr", "vi")!
    for (const key of ["recognition", "idea", "template"])
      notebookActions.setSection(pattern, key, "của tôi")
    renderApp()
    await go(`#/pattern/${pattern}`)
    await screen.findByRole("heading", { level: 1, name: /Two Pointers/ })
    const lesson = screen.getByRole("region", { name: "Lộ trình học" })
    const practiceTab = within(lesson).getByRole("tab", { name: /^Phần 2 · Thực hành/ })
    expect(practiceTab).toHaveAttribute("aria-selected", "true")
    expect(practiceTab).toHaveTextContent("Tiếp theo")
    expect(within(lesson).getByRole("tab", { name: /^Phần 1/ })).toHaveTextContent(
      "Đã ghi lại 3/3 mục"
    )
    expect(within(lesson).getByRole("heading", { name: "Bài tập theo dạng" })).toBeInTheDocument()
  })

  it("splits a pattern page into tabs kept in the URL; old links open the default tab", async () => {
    const user = userEvent.setup()
    const bigO = notebookActions.addSuggestedPattern(content, "p1-bigo", "vi")!
    const pattern = notebookActions.addSuggestedPattern(content, "p1-twoptr", "vi")!
    const problems = liveValues(saved().problems).filter((p) => p.patternIds.includes(pattern))
    expect(problems.length).toBeGreaterThan(0)
    renderApp()

    // A link from before the tabs: a DSA pattern opens on Learn, its learning path
    await go(`#/pattern/${pattern}`)
    await screen.findByRole("heading", { level: 1, name: /Two Pointers/ })
    expect(patternTab(/^Học$/)).toHaveAttribute("aria-current", "page")
    expect(patternTab(/^Học$/)).toHaveAttribute("href", `#/pattern/${pattern}/learn`)
    expect(screen.getByRole("region", { name: "Lộ trình học" })).toBeInTheDocument()
    expect(screen.queryByRole("table")).toBeNull()

    // Problems: the count on the tab; the table, with nothing beside it
    expect(patternTab(/^Bài/)).toHaveAccessibleName(`Bài ${problems.length}`)
    await follow(user, patternTab(/^Bài/))
    const table = await screen.findByRole("table")
    expect(within(table).getAllByRole("link")).toHaveLength(problems.length)
    expect(patternTab(/^Bài/)).toHaveAttribute("aria-current", "page")
    expect(patternTab(/^Học$/)).not.toHaveAttribute("aria-current")
    expect(screen.queryByRole("region", { name: "Lộ trình học" })).toBeNull()

    // Notes: every note section, numbered, the same text the path edits
    await go(`#/pattern/${pattern}/notes`)
    expect(patternTab(/^Ghi chú$/)).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("heading", { level: 2, name: "1. Nhận diện" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 2, name: "4. Bẫy đã dính" })).toBeInTheDocument()
    expect(screen.queryByRole("table")).toBeNull()

    // Cards & material: what was read, the questions, and what to learn first (data/ names
    // Big-O for Two Pointers)
    await go(`#/pattern/${pattern}/more`)
    const main = within(screen.getByRole("main"))
    expect(main.getByRole("heading", { level: 2, name: "Tài liệu đã đọc" })).toBeInTheDocument()
    expect(
      main.getByRole("heading", { level: 2, name: "Câu hỏi phỏng vấn tự soạn" })
    ).toBeInTheDocument()
    const first = main.getByRole("link", { name: saved().patterns[bigO]!.name })
    expect(first).toHaveAttribute("href", `#/pattern/${bigO}`)
    expect(first.closest("li")).toHaveTextContent("theo lộ trình gợi ý")

    // An unknown tab falls back to the default one
    await go(`#/pattern/${pattern}/history`)
    expect(patternTab(/^Học$/)).toHaveAttribute("aria-current", "page")

    // Pure theory with a lesson: Learn holds the lesson and the numbered notes; no count
    await go(`#/pattern/${bigO}`)
    await screen.findByRole("heading", { level: 1, name: /Big-O/ })
    expect(patternTab(/^Học$/)).toHaveAttribute("aria-current", "page")
    expect(screen.queryByRole("region", { name: "Lộ trình học" })).toBeNull()
    expect(screen.getByRole("region", { name: "Hiểu pattern" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 2, name: "1. Nhận diện" })).toBeInTheDocument()
    expect(patternTab(/^Bài/)).toHaveAccessibleName("Bài")
    await follow(user, patternTab(/^Bài/))
    expect(screen.getByText(/^Pattern lý thuyết thuần không có bài tập/)).toBeInTheDocument()
  })

  it("lists the solving steps above the attempt form, and remembers closing them", async () => {
    const user = userEvent.setup()
    const pattern = notebookActions.addPattern("t_dsa", null, "Two Pointers")
    const problem = notebookActions.addProblem({
      url: "https://leetcode.com/problems/3sum/",
      title: "3Sum",
      patternIds: [pattern],
    })
    renderApp()
    await go(`#/problem/${problem}`)
    await screen.findByRole("heading", { level: 1, name: /3Sum/ })
    const steps = screen.getByRole("button", { name: "Các bước giải một bài" })
    expect(steps).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByText("n ≤ 20 → O(2ⁿ)")).toBeInTheDocument()
    expect(screen.getByText("Bí quá 20 phút")).toBeInTheDocument()

    await user.click(steps)
    expect(steps).toHaveAttribute("aria-expanded", "false")
    expect(storage.get(KEYS.solveStepsOpen)).toBe(false)
  })

  it("collects a link in the inbox and files it as a problem", async () => {
    const user = userEvent.setup()
    const pattern = notebookActions.addPattern("t_dsa", null, "Graphs")
    renderApp()
    await go("#/inbox")
    await screen.findByRole("heading", { level: 1, name: "Hộp thu" })
    const main = screen.getByRole("main")
    await user.type(
      within(main).getByRole("textbox", { name: "Link" }),
      "https://leetcode.com/problems/number-of-islands/"
    )
    await user.click(within(main).getByRole("button", { name: "Thêm vào hộp thu" }))
    expect(liveValues(saved().inbox)).toHaveLength(1)

    await user.click(await within(main).findByRole("button", { name: "Thành bài tập" }))
    await user.click(within(main).getByRole("checkbox", { name: "Graphs" }))
    await user.click(within(main).getByRole("button", { name: "Lưu" }))
    const doc = saved()
    expect(liveValues(doc.inbox)).toHaveLength(0)
    expect(liveValues(doc.problems)[0]?.patternIds).toEqual([pattern])
  })

  it("adds a whole phase of suggestions with one click", async () => {
    const user = userEvent.setup()
    renderApp()
    await go("#/topic/t_dsa")
    await screen.findByRole("heading", { level: 1 })
    const module = modulesOf(content, "t_dsa")[0]!
    const firstPhase = module.phases[0]!
    const phaseName = localize(firstPhase.name, "vi")
    // The suggestions open in a dialog, every phase already unfolded
    await user.click(
      screen.getByRole("button", {
        name: `Mở gợi ý lộ trình: ${localize(module.title, "vi")}`,
      })
    )
    const dialog = await screen.findByRole("dialog")
    const addPhase = within(dialog).getAllByRole("button", {
      name: `Thêm cả giai đoạn (${firstPhase.items.length})`,
    })[0]!
    await user.click(addPhase)
    const names = liveValues(saved().patterns).map((p) => p.name)
    expect(names).toHaveLength(firstPhase.items.length)
    expect(within(dialog).getByRole("button", { name: /^Thêm tất cả/ })).toBeInTheDocument()
    await user.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())

    // Sidebar rows are cut to fit: hovering shows the whole name, and what is inside
    const sidebar = await roadmapOf("DSA")
    const phaseRow = within(sidebar).getByRole("treeitem", { name: phaseName })
    expect(phaseRow).toHaveAttribute("title", `${phaseName} · ${names.length} pattern`)
    // The first unfinished phase is open; a pattern row adds its level
    expect(phaseRow).toHaveAttribute("aria-expanded", "true")
    const longest = [...names].sort((x, y) => y.length - x.length)[0]!
    expect(within(sidebar).getByRole("treeitem", { name: longest })).toHaveAttribute(
      "title",
      `${longest} · Chưa học`
    )
  })

  it("switches topics from the header tabs and comes back to the last screen of a topic", async () => {
    const user = userEvent.setup()
    const pattern = notebookActions.addPattern("t_dsa", null, "Two Pointers")
    renderApp()
    await go(`#/pattern/${pattern}`)
    await screen.findByRole("heading", { level: 1, name: /Two Pointers/ })
    const tabs = screen.getByRole("navigation", { name: "Chủ đề" })
    expect(within(tabs).getByRole("link", { name: "DSA" })).toHaveAttribute("aria-current", "true")

    // Java was never opened: its tab opens the topic page
    const java = within(tabs).getByRole("link", { name: "Java Core" })
    expect(java).toHaveAttribute("href", "#/topic/t_java")
    await follow(user, java)
    await screen.findByRole("heading", { level: 1, name: /Java Core/ })
    expect(within(tabs).getByRole("link", { name: "Java Core" })).toHaveAttribute(
      "aria-current",
      "true"
    )
    expect(within(tabs).getByRole("link", { name: "DSA" })).not.toHaveAttribute("aria-current")

    // DSA's tab goes back to the pattern open there
    const dsa = within(tabs).getByRole("link", { name: "DSA" })
    expect(dsa).toHaveAttribute("href", `#/pattern/${pattern}`)
    await follow(user, dsa)
    await screen.findByRole("heading", { level: 1, name: /Two Pointers/ })

    // A screen that is gone no longer counts: the tab falls back to the topic page
    act(() => notebookActions.deletePattern(pattern))
    expect(within(tabs).getByRole("link", { name: "DSA" })).toHaveAttribute("href", "#/topic/t_dsa")
  })

  it("shows only the active topic's roadmap, read-only until edit mode", async () => {
    const user = userEvent.setup()
    const arrays = notebookActions.addPhase("t_dsa", "Arrays")
    notebookActions.addPattern("t_dsa", arrays, "Two Pointers")
    notebookActions.addPattern("t_java", null, "HashMap")
    renderApp()
    await go("#/topic/t_dsa")
    const sidebar = await roadmapOf("DSA")
    expect(within(sidebar).getByRole("treeitem", { name: "Two Pointers" })).toBeInTheDocument()
    expect(within(sidebar).queryByRole("treeitem", { name: "HashMap" })).toBeNull()

    // No edit controls, in the sidebar or on the page, until edit mode is on
    const main = screen.getByRole("main")
    expect(within(sidebar).queryByRole("button", { name: "Pattern mới" })).toBeNull()
    expect(within(sidebar).queryByRole("button", { name: /^Xoá pattern/ })).toBeNull()
    expect(within(sidebar).getByRole("treeitem", { name: "Two Pointers" })).toHaveAttribute(
      "draggable",
      "false"
    )
    expect(within(main).queryByRole("button", { name: /^Đưa lên/ })).toBeNull()
    expect(within(main).queryByRole("button", { name: /^Xoá giai đoạn/ })).toBeNull()
    expect(within(main).queryByRole("textbox", { name: "Thêm pattern" })).toBeNull()

    await user.click(within(sidebar).getByRole("button", { name: "Sửa lộ trình" }))
    // One switch for the sidebar and the page
    expect(within(main).getByRole("button", { name: "Sửa lộ trình" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(within(main).getByRole("button", { name: "Đưa lên: Two Pointers" })).toBeInTheDocument()
    expect(within(main).getByRole("button", { name: "Xoá giai đoạn Arrays" })).toBeInTheDocument()
    expect(within(sidebar).getByRole("treeitem", { name: "Two Pointers" })).toHaveAttribute(
      "draggable",
      "true"
    )

    // "New pattern" at the end of the phase, right in the tree
    await user.click(within(sidebar).getByRole("button", { name: "Pattern mới" }))
    await user.type(
      within(sidebar).getByRole("textbox", { name: "Pattern mới trong Arrays" }),
      "Sliding Window{Enter}"
    )
    const added = liveValues(saved().patterns).find((p) => p.name === "Sliding Window")
    expect(added?.phaseId).toBe(arrays)
    expect(within(sidebar).getByRole("treeitem", { name: "Sliding Window" })).toBeInTheDocument()

    // Ctrl+B hides the sidebar, a button brings it back
    await user.click(main)
    await user.keyboard("{Control>}b{/Control}")
    expect(screen.queryByRole("complementary", { name: "Lộ trình DSA" })).toBeNull()
    await user.click(screen.getByRole("button", { name: "Hiện lộ trình (Ctrl B)" }))
    await roadmapOf("DSA")

    // Another topic, another roadmap; the problem page is focus mode, with none
    await go("#/topic/t_java")
    const java = await roadmapOf("Java Core")
    expect(within(java).getByRole("treeitem", { name: "HashMap" })).toBeInTheDocument()
    expect(within(java).queryByRole("treeitem", { name: "Two Pointers" })).toBeNull()
    const problem = notebookActions.addProblem({
      url: "https://leetcode.com/problems/3sum/",
      title: "3Sum",
      patternIds: [added!.id],
    })
    await go(`#/problem/${problem}`)
    await screen.findByRole("heading", { level: 1, name: /3Sum/ })
    expect(screen.queryByRole("complementary", { name: /^Lộ trình/ })).toBeNull()
    // ...yet it belongs to its topic: DSA's tab is the active one
    expect(
      within(screen.getByRole("navigation", { name: "Chủ đề" })).getByRole("link", { name: "DSA" })
    ).toHaveAttribute("aria-current", "true")
  })

  it("adds a suggested pattern with its theory, and offers a cleared note again", async () => {
    const user = userEvent.setup()
    const entry = [...content.items.values()].find(
      (e) => e.item.notes?.recognition && e.item.notes.template
    )!
    const id = notebookActions.addSuggestedPattern(content, entry.item.id, "vi")!
    const sample = [localize(entry.item.notes!.recognition!, "vi")].flat()[0]!
    expect(saved().patterns[id]?.sections.recognition).toContain(sample)
    expect(saved().patterns[id]?.sections.template).toMatch(/^```java\n/)

    notebookActions.setSection(id, "recognition", "")
    notebookActions.setSection(id, "template", "- mine")
    renderApp()
    await go(`#/pattern/${id}/notes`)
    await screen.findByRole("heading", { level: 1 })

    // On the Notes tab, each section missing its sample offers it: copy it straight in
    const recognitionSection = screen.getByRole("heading", { level: 2, name: "1. Nhận diện" })
      .parentElement!.parentElement!
    await user.click(
      within(recognitionSection).getByRole("button", { name: "Chép Nhận diện vào ghi chú" })
    )
    const recognition = saved().patterns[id]?.sections.recognition ?? ""
    expect(recognition).toContain(sample)
    expect(screen.queryByRole("button", { name: "Chép Nhận diện vào ghi chú" })).toBeNull()

    // Read first, then copy from the dialog: it goes below what is already there
    await user.click(screen.getByRole("button", { name: "Đọc bản mẫu: Template code" }))
    const dialog = await screen.findByRole("dialog", { name: "Template code · gợi ý" })
    await user.click(within(dialog).getByRole("button", { name: "Chép vào" }))
    expect(saved().patterns[id]?.sections.template).toMatch(/^- mine\n\n```java\n/)
    expect(saved().patterns[id]?.sections.recognition).toBe(recognition)
  })

  it("switches the app to English from the settings", async () => {
    const user = userEvent.setup()
    renderApp()
    await go("#/settings")
    await user.click(await screen.findByRole("radio", { name: "EN" }))
    expect(await screen.findByRole("heading", { level: 1, name: "Settings" })).toBeInTheDocument()
    expect(storage.get(KEYS.lang)).toBe("en")
  })

  it("switches a topic to the fast track, and plans the weeks to an interview date", async () => {
    const user = userEvent.setup()
    const dsa = [...content.items.values()].filter((e) => e.module.topicId === "t_dsa")
    const mustId = dsa.find((e) => e.item.priority === "must")!.item.id
    const otherId = dsa.find((e) => e.item.priority === "important")!.item.id
    const ids = [mustId, otherId].map((itemId) =>
      notebookActions.addSuggestedPattern(content, itemId, "vi")
    )
    const [must, other] = ids.map((patternId) => saved().patterns[patternId!]!)
    if (!must || !other) throw new Error("the suggested patterns were not added")
    renderApp()
    await go("#/topic/t_dsa")
    await screen.findByRole("heading", { level: 1, name: /DSA/ })
    const main = screen.getByRole("main")
    const sidebar = await roadmapOf("DSA")
    // Only the phase being learned starts open: open the other pattern's phase to see it
    const otherPhase = saved().phases[other.phaseId!]!.name
    await user.click(within(main).getByRole("button", { name: otherPhase }))
    expect(within(main).getByRole("link", { name: other.name })).toBeInTheDocument()
    expect(within(sidebar).getByText(/^0\/2 pattern đã nắm/)).toBeInTheDocument()

    // Fast: only the must-know pattern, on the page and in the sidebar, which follows the switch
    await user.click(within(main).getByRole("radio", { name: "Cấp tốc" }))
    expect(within(main).queryByRole("link", { name: other.name })).toBeNull()
    expect(within(main).getByRole("link", { name: must.name })).toBeInTheDocument()
    expect(within(sidebar).getByText(/^0\/1 pattern đã nắm/)).toBeInTheDocument()
    expect(within(sidebar).queryByRole("treeitem", { name: other.name })).toBeNull()
    expect(within(sidebar).getByRole("treeitem", { name: must.name })).toBeInTheDocument()
    expect(within(main).getByText("Đang ẩn 1 pattern")).toBeInTheDocument()
    expect(within(sidebar).getByRole("radio", { name: "Cấp tốc" })).toHaveAttribute(
      "aria-checked",
      "true"
    )
    expect(storage.get(KEYS.trackByTopic)).toEqual({ t_dsa: "fast" })

    // Edit mode shows every pattern, so nothing is reordered around a hidden one
    await user.click(within(main).getByRole("button", { name: "Sửa lộ trình" }))
    expect(within(main).getByRole("link", { name: other.name })).toBeInTheDocument()
    await user.click(within(main).getByRole("button", { name: "Sửa lộ trình" }))

    // No interview date: the plan only invites to set one, and the sidebar says nothing
    expect(within(sidebar).queryByText(/^Phỏng vấn/)).toBeNull()
    const date = new Date()
    date.setDate(date.getDate() + 42)
    fireEvent.change(within(main).getByLabelText("Ngày phỏng vấn"), {
      target: { value: dayKey(date.getTime()) },
    })
    expect(storage.get(KEYS.interviewDate)).toBe(dayKey(date.getTime()))
    const panelTitle = within(main).getByRole("heading", { name: "Kế hoạch phỏng vấn" })
    const panel = panelTitle.parentElement!.parentElement!
    expect(within(panel).getByText("Phỏng vấn còn 6 tuần")).toBeInTheDocument()
    expect(within(panel).getByRole("link", { name: must.name })).toBeInTheDocument()
    expect(within(sidebar).getByText(/^Phỏng vấn còn 6 tuần/)).toBeInTheDocument()

    // Back to the full track from the sidebar: the roadmap and the plan both hold it again
    await user.click(within(sidebar).getByRole("radio", { name: "Đầy đủ" }))
    const roadmap = within(main).getByRole("region", { name: "Lộ trình" })
    // The fast track had dropped that phase, so it starts folded again
    await user.click(within(roadmap).getByRole("button", { name: otherPhase }))
    expect(within(roadmap).getByRole("link", { name: other.name })).toBeInTheDocument()
    expect(within(panel).getByRole("link", { name: other.name })).toBeInTheDocument()
    expect(within(main).queryByText("Đang ẩn 1 pattern")).toBeNull()
  })
})
