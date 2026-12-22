import { describe, expect, it } from "vitest"
import { DEFAULT_READING, applyReading, readingVars, savedReading } from "@/lib/reading"
import { KEYS, storage } from "@/lib/storage"

describe("reading settings", () => {
  it("default to the look before they existed: 14px text, 76ch lines", () => {
    expect(savedReading()).toEqual(DEFAULT_READING)
    expect(readingVars(DEFAULT_READING)).toEqual({
      "--lesson-text": "14px",
      "--lesson-width": "76ch",
    })
  })

  it("grow and shrink in order", () => {
    const px = (lessonText: "small" | "medium" | "large") =>
      parseFloat(readingVars({ lessonText, lessonWidth: "normal" })["--lesson-text"])
    const ch = (lessonWidth: "narrow" | "normal" | "wide") =>
      parseFloat(readingVars({ lessonText: "medium", lessonWidth })["--lesson-width"])
    expect(px("small")).toBeLessThan(px("medium"))
    expect(px("medium")).toBeLessThan(px("large"))
    expect(ch("narrow")).toBe(60)
    expect(ch("wide")).toBe(90)
  })

  it("keep a saved choice and drop unknown values one by one", () => {
    storage.set(KEYS.reading, { lessonText: "large", lessonWidth: "huge" })
    expect(savedReading()).toEqual({ lessonText: "large", lessonWidth: "normal" })
    storage.set(KEYS.reading, "large")
    expect(savedReading()).toEqual(DEFAULT_READING)
  })

  it("are set as CSS variables on the root", () => {
    const root = document.createElement("div")
    applyReading({ lessonText: "small", lessonWidth: "wide" }, root)
    expect(root.style.getPropertyValue("--lesson-text")).toBe("13px")
    expect(root.style.getPropertyValue("--lesson-width")).toBe("90ch")
  })
})
