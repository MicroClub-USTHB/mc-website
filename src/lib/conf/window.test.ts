import { describe, expect, it } from "vitest"

import { CONF_PERIOD_ENDS_AT } from "@/config/conf"
import { isConfPeriod } from "@/lib/conf/window"

describe("isConfPeriod", () => {
  const end = Date.parse(CONF_PERIOD_ENDS_AT)

  it("is the conference period until the end of the event", () => {
    expect(isConfPeriod(Date.parse("2026-12-20T00:00:00+01:00"))).toBe(true)
    expect(isConfPeriod(end - 1)).toBe(true)
  })

  it("ends once the event is over", () => {
    expect(isConfPeriod(end)).toBe(false)
    expect(isConfPeriod(end + 86_400_000)).toBe(false)
  })
})
