import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import i18n from "@/i18n"
import { Player } from "./player"
import { runScene } from "./run"
import type { Scene, View } from "./types"
import VizBlock from "./viz-block"

// A tiny scene: four frames, the second one asks a question
const views = (i: number): View[] => [
  { kind: "array", id: "a", values: [1, 2, 3], pointers: [{ name: "i", index: i }] },
]
const scene: Scene<number> = {
  id: "test-scene",
  title: "Test scene",
  code: "int a = 0;\nint b = 1;\nint c = 2;",
  input: {
    default: "3",
    hint: "a number",
    parse: (text) => (/^\d+$/.test(text.trim()) ? Number(text) : null),
    validate: (n) => (n > 9 ? "too big" : null),
    format: String,
  },
  trace(_n, t) {
    t.frame({ say: "Frame zero", lines: [1], views: views(0) })
    t.frame({
      say: "Frame one",
      lines: [2],
      views: views(1),
      predict: {
        ask: "Where does i go?",
        options: [
          { value: "left", label: "Left" },
          { value: "right", label: "Right" },
        ],
        answer: "right",
        why: "It always moves right.",
      },
    })
    t.frame({ say: "Frame two", lines: [3], views: views(2) })
    t.frame({ say: "Frame three", lines: [3], views: views(2) })
  },
}

function renderPlayer() {
  const run = runScene(scene as Scene, "3", {})
  if (!run.ok) throw new Error("the test scene must trace")
  return render(<Player scene={scene as Scene} initial={run.value} predict />)
}

const caption = () => screen.getByText(/^Frame /)

beforeAll(async () => {
  await i18n.changeLanguage("en")
})

afterEach(() => {
  vi.useRealTimers()
})

describe("Player", () => {
  it("steps forward and back with the buttons and the arrow keys", () => {
    renderPlayer()
    expect(caption()).toHaveTextContent("Frame zero")
    fireEvent.click(screen.getByRole("button", { name: "Next step" }))
    expect(caption()).toHaveTextContent("Frame one")
    fireEvent.click(screen.getByRole("button", { name: "Previous step" }))
    expect(caption()).toHaveTextContent("Frame zero")

    const stage = screen.getByRole("group", { name: /Step-by-step drawing/ })
    fireEvent.keyDown(stage, { key: "ArrowRight" })
    fireEvent.keyDown(stage, { key: "ArrowRight" })
    expect(caption()).toHaveTextContent("Frame two")
    fireEvent.keyDown(stage, { key: "ArrowLeft" })
    expect(caption()).toHaveTextContent("Frame one")
  })

  it("stops playing at a question until it is answered, then shows why and the score", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
    renderPlayer()
    fireEvent.click(screen.getByRole("button", { name: "Play" }))
    act(() => vi.advanceTimersByTime(1500))
    expect(caption()).toHaveTextContent("Frame one")
    // Paused on the question: time passes, the frame stays
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(5000))
    expect(caption()).toHaveTextContent("Frame one")

    const question = screen.getByRole("group", { name: /Where does i go\?/ })
    fireEvent.click(within(question).getByRole("radio", { name: "Right" }))
    expect(within(question).getByText("Right.")).toBeInTheDocument()
    expect(within(question).getByText("It always moves right.")).toBeInTheDocument()
    expect(screen.getByText("Guessed right 1/1")).toBeInTheDocument()

    fireEvent.click(within(question).getByRole("button", { name: "Continue" }))
    act(() => vi.advanceTimersByTime(1500))
    expect(caption()).toHaveTextContent("Frame two")
  })

  it("plays straight through with Guess first off", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
    renderPlayer()
    fireEvent.click(screen.getByRole("button", { name: /Guess first/ }))
    fireEvent.click(screen.getByRole("button", { name: "Play" }))
    for (let i = 0; i < 3; i++) act(() => vi.advanceTimersByTime(1500))
    expect(caption()).toHaveTextContent("Frame three")
    expect(screen.queryByRole("group", { name: /Where does i go\?/ })).toBeNull()
  })

  it("traces an edited input again, and explains an input it cannot use", () => {
    renderPlayer()
    fireEvent.click(screen.getByRole("button", { name: "Next step" }))
    const box = screen.getByRole("textbox", { name: "Input" })
    fireEvent.change(box, { target: { value: "42" } })
    fireEvent.click(screen.getByRole("button", { name: "Run again" }))
    expect(screen.getByRole("alert")).toHaveTextContent("too big")
    expect(caption()).toHaveTextContent("Frame one")

    fireEvent.change(box, { target: { value: "5" } })
    fireEvent.click(screen.getByRole("button", { name: "Run again" }))
    expect(screen.queryByRole("alert")).toBeNull()
    expect(caption()).toHaveTextContent("Frame zero")
  })
})

describe("VizBlock", () => {
  it("shows a box, not a crash, for a scene it does not know", () => {
    render(<VizBlock source={"scene: no-such-scene"} />)
    expect(screen.getByRole("alert")).toHaveTextContent("There is no scene named no-such-scene")
  })

  it("plays a registered scene", () => {
    render(<VizBlock source={"scene: stack-brackets\ninput: (())"} />)
    expect(screen.getByRole("region", { name: /Animation: Stack/ })).toBeInTheDocument()
    expect(screen.getByRole("textbox", { name: "Input" })).toHaveValue("(())")
  })
})
