import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import i18n from "@/i18n"
import { SolvePanel } from "@/components/problem/solve-panel"
import { readStopwatch, writeStopwatch } from "@/components/problem/timer"
import { THINK_MINUTES } from "@/content/problems"
import { liveValues } from "@/notebook/logic"
import { withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { sessionActions, useSessionStore } from "@/state/session"

const MIN = 60_000
let problemId = ""

beforeEach(async () => {
  await i18n.changeLanguage("vi")
  sessionStorage.clear()
  sessionActions.end()
  notebookActions.init(withDefaultTopics(emptyNotebook(), "vi"))
  const pattern = notebookActions.addPattern("t_dsa", null, "Two Pointers")
  problemId = notebookActions.addProblem({
    url: "https://leetcode.com/problems/3sum/",
    title: "3Sum",
    patternIds: [pattern],
  })
})

/** A timer stopped at this many minutes, as a reload of the page finds it */
const timerAt = (minutes: number) =>
  writeStopwatch(problemId, { startedAt: null, elapsed: minutes * MIN + 10_000 })

describe("SolvePanel", () => {
  it("opens the attempt form on Done with the minutes from the timer, still editable", async () => {
    const user = userEvent.setup()
    timerAt(12)
    render(<SolvePanel problemId={problemId} onStuck={() => {}} />)
    // The timer came back from this tab's storage
    expect(screen.getByRole("timer")).toHaveTextContent("12:10")
    // The form is not open until Done
    expect(screen.queryByRole("spinbutton", { name: "Số phút" })).toBeNull()

    await user.click(screen.getByRole("button", { name: "Xong, ghi lần làm" }))
    const minutes = screen.getByRole("spinbutton", { name: "Số phút" })
    expect(minutes).toHaveValue(12)
    await user.clear(minutes)
    await user.type(minutes, "15")

    await user.click(screen.getByRole("radio", { name: /Cần gợi ý/ }))
    await user.click(screen.getByRole("button", { name: "Lưu lần làm" }))
    const attempts = liveValues(notebookActions.get().attempts)
    expect(attempts).toHaveLength(1)
    expect(attempts[0]).toMatchObject({ problemId, outcome: "hint", minutes: 15 })
    // Logged: the form closes and the timer starts over
    expect(screen.getByRole("button", { name: "Xong, ghi lần làm" })).toBeInTheDocument()
    expect(screen.getByRole("timer")).toHaveTextContent("00:00")
    expect(readStopwatch(problemId)).toEqual({ startedAt: null, elapsed: 0 })
  })

  it("leaves the minutes empty when the timer was not used", async () => {
    const user = userEvent.setup()
    render(<SolvePanel problemId={problemId} onStuck={() => {}} />)
    await user.click(screen.getByRole("button", { name: "Xong, ghi lần làm" }))
    expect(screen.getByRole("spinbutton", { name: "Số phút" })).toHaveValue(null)
    // Closed without saving: Done comes back
    await user.click(screen.getByRole("button", { name: "Đóng" }))
    expect(screen.getByRole("button", { name: "Xong, ghi lần làm" })).toBeInTheDocument()
  })

  it("points to “Stuck?” once the thinking time is over", async () => {
    const user = userEvent.setup()
    const onStuck = vi.fn()
    timerAt(THINK_MINUTES - 1)
    const { unmount } = render(<SolvePanel problemId={problemId} onStuck={onStuck} />)
    expect(screen.queryByRole("button", { name: /^Mở “Bí/ })).toBeNull()
    unmount()

    timerAt(THINK_MINUTES + 1)
    render(<SolvePanel problemId={problemId} onStuck={onStuck} />)
    await user.click(screen.getByRole("button", { name: /^Mở “Bí/ }))
    expect(onStuck).toHaveBeenCalledOnce()
  })

  it("moves a study session on when the attempt is on its current task", async () => {
    const user = userEvent.setup()
    sessionActions.start(
      [
        {
          key: "a",
          kind: "review",
          title: "3Sum",
          detail: "",
          href: `#/problem/${problemId}`,
          problemId,
          minutes: 20,
        },
        { key: "b", kind: "drill", title: "Drill", detail: "", href: "#/drill", minutes: 5 },
      ],
      Date.now()
    )
    render(<SolvePanel problemId={problemId} onStuck={() => {}} />)
    await user.click(screen.getByRole("button", { name: "Xong, ghi lần làm" }))
    await user.click(screen.getByRole("radio", { name: /Tự làm được/ }))
    await user.click(screen.getByRole("button", { name: "Lưu lần làm" }))
    expect(useSessionStore.getState().session).toMatchObject({
      current: 1,
      status: ["done", "pending"],
    })
  })
})
