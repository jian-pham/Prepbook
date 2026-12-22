import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"
import i18n from "@/i18n"
import { Markdown } from "@/components/common/markdown"
import ParsonsBlock from "@/components/pattern/parsons-block"
import { misplaced, parseParsons, shuffledOrder } from "@/components/pattern/parsons"

const SOURCE = [
  "title: Longest window without repeats",
  "---",
  "int left = 0, best = 0;",
  "for (int right = 0; right < s.length(); right++) {",
  "    count[s.charAt(right)]++;                       // @key",
  "    while (count[s.charAt(right)] > 1) {            // @key",
  "        count[s.charAt(left++)]--;                  // @key",
  "    }",
  "    best = Math.max(best, right - left + 1);        // @key",
  "}",
  "return best;",
].join("\n")

const parsed = parseParsons(SOURCE)
const LINES = parsed.ok ? parsed.spec.lines : []
const CODES = LINES.map((line) => line.code)

beforeEach(async () => {
  await i18n.changeLanguage("en")
})

/** The code of each line of the Order level, top to bottom */
const shown = () =>
  within(screen.getByRole("list", { name: "Lines" }))
    .getAllByRole("listitem")
    .map((item) => item.querySelector("code")?.textContent)

describe("ParsonsBlock", () => {
  it("shows what is wrong with a malformed block", () => {
    render(<ParsonsBlock source={"title: T\nint x = 0; // @key"} />)
    expect(screen.getByText("This parsons block is malformed")).toBeInTheDocument()
    expect(screen.getByText(/No “---” line/)).toBeInTheDocument()
  })

  it("is the ```parsons block of a lesson", async () => {
    render(<Markdown text={["```parsons", SOURCE, "```"].join("\n")} />)
    const block = await screen.findByRole("region", { name: "Longest window without repeats" })
    expect(within(block).getByRole("radio", { name: "1 · Order" })).toBeChecked()
    // The key marker is never shown
    expect(block).not.toHaveTextContent("@key")
  })

  describe("level 1, order", () => {
    it("shuffles the lines the same way every time, keeping their indentation", () => {
      render(<ParsonsBlock source={SOURCE} />)
      const order = shuffledOrder(LINES)
      expect(shown()).toEqual(order.map((i) => CODES[i]))
      expect(shown()).not.toEqual(CODES)
      expect(shown()).toContain("        count[s.charAt(left++)]--;")
    })

    it("marks the lines in the wrong place, and shows the answer", async () => {
      render(<ParsonsBlock source={SOURCE} />)
      const wrong = misplaced(LINES, shuffledOrder(LINES)).filter(Boolean).length
      await userEvent.click(screen.getByRole("button", { name: "Check" }))
      expect(
        screen.getByText(`${wrong} of ${CODES.length} lines are in the wrong place.`)
      ).toBeInTheDocument()
      expect(screen.getAllByText("in the wrong place")).toHaveLength(wrong)

      await userEvent.click(screen.getByRole("button", { name: "Show answer" }))
      expect(shown()).toEqual(CODES)
      expect(screen.getByText("The lines are in the right order now.")).toBeInTheDocument()
      expect(screen.queryByText("in the wrong place")).not.toBeInTheDocument()

      await userEvent.click(screen.getByRole("button", { name: "Start over" }))
      expect(shown()).toEqual(shuffledOrder(LINES).map((i) => CODES[i]))
    })

    it("moves lines with the arrow buttons; focus stays with the moved line", async () => {
      render(<ParsonsBlock source={SOURCE} />)
      const before = shown()
      expect(screen.getByRole("button", { name: "Move line 1 up" })).toBeDisabled()
      expect(screen.getByRole("button", { name: `Move line ${CODES.length} down` })).toBeDisabled()

      await userEvent.click(screen.getByRole("button", { name: "Move line 3 up" }))
      expect(shown()).toEqual([before[0], before[2], before[1], ...before.slice(3)])
      expect(screen.getByRole("button", { name: "Move line 2 up" })).toHaveFocus()
      // The keyboard keeps moving the same line; at the top, focus goes to its other button
      await userEvent.keyboard("{Enter}")
      expect(shown()[0]).toBe(before[2])
      expect(screen.getByRole("button", { name: "Move line 1 down" })).toHaveFocus()
      await userEvent.keyboard("{Enter}")
      expect(shown()[1]).toBe(before[2])
      expect(screen.getByRole("button", { name: "Move line 2 down" })).toHaveFocus()
    })

    it("says so when every line is back in place", async () => {
      const user = userEvent.setup()
      render(<ParsonsBlock source={SOURCE} />)
      // Selection sort with the Move up buttons
      for (let target = 0; target < CODES.length; target++) {
        const from = shown().findIndex((code, i) => i >= target && code === CODES[target])
        for (let at = from; at > target; at--)
          await user.click(screen.getByRole("button", { name: `Move line ${at + 1} up` }))
      }
      expect(shown()).toEqual(CODES)
      await user.click(screen.getByRole("button", { name: "Check" }))
      expect(screen.getByText("Every line is in place.")).toBeInTheDocument()
    })
  })

  describe("level 2, fill in", () => {
    it("hides the key lines behind inputs and checks them ignoring spaces", async () => {
      const user = userEvent.setup()
      render(<ParsonsBlock source={SOURCE} />)
      await user.click(screen.getByRole("radio", { name: "2 · Fill in" }))
      const inputs = screen.getAllByRole("textbox")
      expect(inputs.map((input) => input.getAttribute("aria-label"))).toEqual([
        "Line 3",
        "Line 4",
        "Line 5",
        "Line 7",
      ])
      const form = inputs[0]!.closest("form")!
      expect(within(form).getByText("return best;")).toBeInTheDocument()
      expect(within(form).queryByText(/count\[s\.charAt\(right\)\]\+\+/)).not.toBeInTheDocument()

      await user.click(screen.getByRole("textbox", { name: "Line 3" }))
      await user.paste("count[ s.charAt(right) ] ++ ;")
      await user.click(screen.getByRole("textbox", { name: "Line 4" }))
      await user.paste("while (count[s.charAt(right)] > 0) {")
      // Enter checks, like the button
      await user.keyboard("{Enter}")
      expect(screen.getByText("1 of 4 lines right.")).toBeInTheDocument()
      expect(screen.getByRole("textbox", { name: "Line 3" })).not.toHaveAttribute("aria-invalid")
      expect(screen.getByRole("textbox", { name: "Line 4" })).toHaveAttribute(
        "aria-invalid",
        "true"
      )

      // Typing clears the marks of the last check
      await user.type(screen.getByRole("textbox", { name: "Line 5" }), "x")
      expect(screen.queryByText("1 of 4 lines right.")).not.toBeInTheDocument()
      expect(screen.getByRole("textbox", { name: "Line 4" })).not.toHaveAttribute("aria-invalid")

      await user.click(screen.getByRole("button", { name: "Show answer" }))
      expect(within(form).getByText("while (count[s.charAt(right)] > 1) {")).toBeInTheDocument()
      expect(within(form).getAllByText("Answer:")).toHaveLength(4)

      await user.click(screen.getByRole("button", { name: "Start over" }))
      expect(screen.getByRole("textbox", { name: "Line 3" })).toHaveValue("")
      expect(within(form).queryByText("Answer:")).not.toBeInTheDocument()
    })

    it("says so when every line is right", async () => {
      const user = userEvent.setup()
      render(<ParsonsBlock source={SOURCE} />)
      await user.click(screen.getByRole("radio", { name: "2 · Fill in" }))
      for (const [n, at] of [
        [3, 2],
        [4, 3],
        [5, 4],
        [7, 6],
      ] as const) {
        await user.click(screen.getByRole("textbox", { name: `Line ${n}` }))
        await user.paste(CODES[at]!.trim())
      }
      await user.click(screen.getByRole("button", { name: "Check" }))
      expect(screen.getByText("Every line is right.")).toBeInTheDocument()
    })
  })

  describe("level 3, write", () => {
    it("compares the whole snippet with the original, line by line", async () => {
      const user = userEvent.setup()
      render(<ParsonsBlock source={SOURCE} />)
      await user.click(screen.getByRole("radio", { name: "3 · Write" }))
      const written = [...CODES.slice(0, 4), "count[s.charAt(left)]--;", ...CODES.slice(5)]
      await user.click(screen.getByRole("textbox", { name: "Your code" }))
      await user.paste([...written, "System.out.println(best);"].join("\n"))
      await user.click(screen.getByRole("button", { name: "Compare" }))

      expect(screen.getByText("8 match · 1 missing (−) · 2 extra (+)")).toBeInTheDocument()
      const rows = within(screen.getByRole("list", { name: "Your code against the original" }))
      expect(rows.getAllByText("missing:")).toHaveLength(1)
      expect(rows.getAllByText("extra:")).toHaveLength(2)
      // A line written differently sits beside the original it replaces
      const changed = rows.getByText("count[s.charAt(left)]--;").closest("li")!
      expect(changed).toHaveTextContent("count[s.charAt(left++)]--;")

      // Switching levels keeps what was written
      await user.click(screen.getByRole("radio", { name: "1 · Order" }))
      await user.click(screen.getByRole("radio", { name: "3 · Write" }))
      expect(screen.getByRole("textbox", { name: "Your code" })).toHaveValue(
        [...written, "System.out.println(best);"].join("\n")
      )

      await user.click(screen.getByRole("button", { name: "Start over" }))
      expect(screen.getByRole("textbox", { name: "Your code" })).toHaveValue("")
      expect(screen.queryByRole("list", { name: "Your code against the original" })).toBeNull()
    })

    it("says so when every line matches", async () => {
      const user = userEvent.setup()
      render(<ParsonsBlock source={SOURCE} />)
      await user.click(screen.getByRole("radio", { name: "3 · Write" }))
      await user.click(screen.getByRole("textbox", { name: "Your code" }))
      await user.paste(CODES.join("\n"))
      await user.click(screen.getByRole("button", { name: "Compare" }))
      expect(screen.getByText(`All ${CODES.length} lines match the original.`)).toBeInTheDocument()
    })
  })
})
