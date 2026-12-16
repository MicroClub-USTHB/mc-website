import { describe, expect, it } from "vitest"

import { parseOpeningWindow, windowPhase } from "@/lib/window"

describe("parseOpeningWindow", () => {
  it("names the window in its errors", () => {
    expect(() =>
      parseOpeningWindow("CONF_WINDOW", { opensAt: "2026-12-20", closesAt: null }),
    ).toThrow(/CONF_WINDOW\.opensAt/)
  })
})

describe("windowPhase", () => {
  const window = { opensAt: 1000, closesAt: 2000 }

  it("is upcoming, open, then closed", () => {
    expect(windowPhase(window, 500)).toEqual({ status: "upcoming", until: 1000 })
    expect(windowPhase(window, 1000)).toEqual({ status: "open", until: 2000 })
    expect(windowPhase(window, 2000)).toEqual({ status: "closed" })
  })

  it("is closed with no date and open with no end", () => {
    expect(windowPhase({ opensAt: null, closesAt: null }, 0)).toEqual({ status: "closed" })
    expect(windowPhase({ opensAt: 1000, closesAt: null }, 5000)).toEqual({
      status: "open",
      until: null,
    })
  })
})
