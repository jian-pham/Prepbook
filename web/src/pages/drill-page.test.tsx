import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"
import i18n from "@/i18n"
import { ContentProvider } from "@/content/context"
import { buildContent } from "@/content/load"
import { liveValues } from "@/notebook/logic"
import { EPOCH, patternFromItem, withDefaultTopics } from "@/notebook/migrate"
import { emptyNotebook, type Notebook } from "@/notebook/schema"
import { notebookActions } from "@/notebook/store"
import { DrillPage, RecognitionLine, openDrill } from "@/pages/drill-page"

const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`
const brief = (slug: string, extra: Record<string, unknown> = {}) => ({
  title: `Problem ${slug}`,
  url: lc(slug),
  level: "Easy",
  brief: `đề ${slug}`,
  ...extra,
})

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
            id: "arr",
            title: "Array",
            problems: [brief("a1"), brief("a2")],
            notes: { recognition: "- index access" },
          },
          { id: "hash", title: "Hashing", problems: [brief("h1"), brief("h2")] },
          { id: "sort", title: "Sorting", problems: [{ title: "s1", url: lc("s1") }] },
          {
            id: "win",
            title: "Window",
            variants: [
              { id: "fixed", title: "Fixed size", signal: "a window of size k" },
              { id: "longest", title: "Longest" },
            ],
            problems: [brief("w1", { variant: "fixed" }), brief("w2", { variant: "longest" })],
          },
        ],
      },
    ],
  ])
)

/** Item id <- the slug in a brief */
const ITEM_OF: Record<string, string> = { a: "Array", h: "Hashing", w: "Window" }

function notebook(started: string[]): Notebook {
  const nb = withDefaultTopics(emptyNotebook(), "vi")
  for (const itemId of started) {
    const { phase, pattern } = patternFromItem(content, itemId, "vi", EPOCH)!
    nb.phases[phase.id] = phase
    nb.patterns[pattern.id] = { ...pattern, sections: { recognition: "my own words" } }
  }
  return nb
}

function renderPage() {
  return render(
    <ContentProvider content={content}>
      <DrillPage />
    </ContentProvider>
  )
}

/** The name of the right option, read from the brief on screen ("đề a1" -> Array) */
function rightName() {
  const text = screen.getByRole("region", { name: "Đề tóm tắt" }).textContent ?? ""
  return ITEM_OF[text.replace("đề ", "")[0] ?? ""]!
}

const optionsOf = (group: string) =>
  within(screen.getByRole("group", { name: group })).getAllByRole("button")

/** An option as named: without its key number (hidden from screen readers) */
const label = (button: HTMLElement) => (button.textContent ?? "").replace(/^\d/, "")

beforeEach(async () => {
  await i18n.changeLanguage("vi")
})

describe("DrillPage", () => {
  it("explains what unlocks it while fewer than two patterns are being learned", () => {
    notebookActions.init(notebook(["arr"]))
    renderPage()
    expect(screen.getByText("Hiện có: 1/2")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Mở lộ trình DSA/ })).toBeInTheDocument()
  })

  it("runs a round: answer by click or key, see the answer, then the score and mix-ups", async () => {
    notebookActions.init(notebook(["arr", "hash"]))
    const user = userEvent.setup()
    renderPage()
    expect(screen.getByRole("heading", { name: "Câu 1/4" })).toBeInTheDocument()

    // A wrong pick: the right answer is named, the problem shown, the guess saved
    const right = rightName()
    const wrong = optionsOf("Pattern nào?").find((b) => label(b) !== right)!
    await user.click(wrong)
    expect(screen.getByText(`Chưa đúng: đây là ${right}.`)).toBeInTheDocument()
    expect(screen.getByText(/^Problem [ah]\d$/)).toBeInTheDocument()
    const guesses = liveValues(notebookActions.get().guesses)
    expect(guesses).toHaveLength(1)
    expect(guesses[0]?.guess).not.toBe(guesses[0]?.answer)

    // Enter goes on; the keys 1-4 answer
    await user.keyboard("{Enter}")
    for (let n = 2; n <= 4; n++) {
      expect(screen.getByRole("heading", { name: `Câu ${n}/4` })).toBeInTheDocument()
      const index = optionsOf("Pattern nào?").findIndex((b) => label(b) === rightName())
      await user.keyboard(String(index + 1))
      expect(screen.getByText("Đúng.")).toBeInTheDocument()
      await user.keyboard("{Enter}")
    }

    expect(screen.getByText("Đúng 3/4")).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`${right} ↔|↔ ${right}`))).toBeInTheDocument()
    expect(screen.getByText("×1")).toBeInTheDocument()
    expect(liveValues(notebookActions.get().guesses)).toHaveLength(4)
  })

  it("asks for the variant after a right guess on a problem that has one", async () => {
    notebookActions.init(notebook(["arr", "win"]))
    const user = userEvent.setup()
    renderPage()
    let asked = false
    for (let n = 1; n <= 4; n++) {
      const name = rightName()
      await user.click(optionsOf("Pattern nào?").find((b) => label(b) === name)!)
      if (name === "Window") {
        asked = true
        const variant = screen
          .getByRole("region", { name: "Đề tóm tắt" })
          .textContent?.includes("w1")
          ? "Fixed size"
          : "Longest"
        await user.click(optionsOf("Đúng rồi. Dạng nào?").find((b) => label(b) === variant)!)
        expect(screen.getByText("Đúng dạng.")).toBeInTheDocument()
      }
      await user.click(screen.getByRole("button", { name: n === 4 ? "Xem kết quả" : "Câu sau" }))
    }
    expect(asked).toBe(true)
    const withVariant = liveValues(notebookActions.get().guesses).filter((g) => g.variantAnswer)
    expect(withVariant).toHaveLength(2)
    for (const g of withVariant) expect(g.variantGuess).toBe(g.variantAnswer)
    expect(screen.getByText("Dạng: đúng 2/2")).toBeInTheDocument()
  })

  it("opens on a shorter round from Today", () => {
    notebookActions.init(notebook(["arr", "hash"]))
    openDrill(2)
    renderPage()
    expect(screen.getByRole("heading", { name: "Câu 1/2" })).toBeInTheDocument()
  })
})

describe("RecognitionLine", () => {
  it("shows the pattern's share right over 30 days, nothing without answers", () => {
    notebookActions.init(notebook(["arr", "hash"]))
    const pattern = () => notebookActions.get().patterns.pt_arr!
    const { container, rerender } = render(<RecognitionLine pattern={pattern()} />)
    expect(container).toBeEmptyDOMElement()
    notebookActions.logGuess({ problemId: "pb_a1", answer: "arr", guess: "arr" })
    notebookActions.logGuess({ problemId: "pb_a2", answer: "arr", guess: "hash" })
    rerender(<RecognitionLine pattern={pattern()} />)
    expect(screen.getByText("Nhận diện: 1/2 đúng · 30 ngày")).toBeInTheDocument()
  })
})
