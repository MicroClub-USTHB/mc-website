import { describe, expect, it } from "vitest"

import { isPresetId, PRESETS } from "@/lib/newsletter/presets"
import {
  parseTemplateContent,
  parseTemplateName,
  TEMPLATE_LIMITS,
} from "@/lib/newsletter/template-schema"

describe("parseTemplateName", () => {
  it("trims the name", () => {
    expect(parseTemplateName("  May  ")).toBe("May")
  })

  it.each(["", "   ", 3, "a".repeat(TEMPLATE_LIMITS.name + 1)])("refuses %j", (value) => {
    expect(parseTemplateName(value)).toBeNull()
  })
})

describe("parseTemplateContent", () => {
  it.each(Object.values(PRESETS))("accepts the $label preset", ({ build }) => {
    expect(parseTemplateContent(build())).not.toBeNull()
  })

  it("refuses what is not a template", () => {
    expect(parseTemplateContent({ hello: "world" })).toBeNull()
  })

  it("refuses a too large template", () => {
    const huge = { ...PRESETS.blank.build(), note: "a".repeat(TEMPLATE_LIMITS.contentBytes) }
    expect(parseTemplateContent(huge)).toBeNull()
  })
})

describe("isPresetId", () => {
  it("knows the presets only", () => {
    expect(isPresetId("monthly")).toBe(true)
    expect(isPresetId("toString")).toBe(false)
  })
})
