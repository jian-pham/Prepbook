import { describe, expect, it } from "vitest"
import { href, parseHash } from "@/state/router"

describe("parseHash", () => {
  it("reads a pattern's tab from the URL", () => {
    expect(parseHash("#/pattern/pt_x/notes")).toEqual({ name: "pattern", id: "pt_x", tab: "notes" })
    expect(parseHash("#/pattern/pt_x/more")).toEqual({ name: "pattern", id: "pt_x", tab: "more" })
  })

  it("leaves the tab to the page when it is missing or unknown", () => {
    // Links made before the tabs existed keep working
    expect(parseHash("#/pattern/pt_x")).toEqual({ name: "pattern", id: "pt_x" })
    expect(parseHash("#/pattern/pt_x/")).toEqual({ name: "pattern", id: "pt_x" })
    expect(parseHash("#/pattern/pt_x/history")).toEqual({ name: "pattern", id: "pt_x" })
  })

  it("keeps the other routes as they were", () => {
    expect(parseHash("#/problem/pr_1/notes")).toEqual({ name: "problem", id: "pr_1" })
    expect(parseHash("#/topic/t_dsa")).toEqual({ name: "topic", id: "t_dsa" })
    expect(parseHash("#/pattern")).toEqual({ name: "today" })
    expect(parseHash("")).toEqual({ name: "today" })
  })
})

describe("href.pattern", () => {
  it("adds the tab only when one is given, and round-trips through parseHash", () => {
    expect(href.pattern("pt_x")).toBe("#/pattern/pt_x")
    expect(href.pattern("pt_x", "problems")).toBe("#/pattern/pt_x/problems")
    expect(parseHash(href.pattern("pt a/b", "learn"))).toEqual({
      name: "pattern",
      id: "pt a/b",
      tab: "learn",
    })
  })
})
