import { describe, expect, it } from "vitest"

import { EMAIL_LIMIT, normalizeEmail, validateEmail, parseEmailList } from "@/lib/newsletter/schema"

describe("normalizeEmail", () => {
  it("trims and lowercases", () => {
    expect(normalizeEmail("  Ana@Example.COM ")).toBe("ana@example.com")
  })

  it("reads anything but a string as empty", () => {
    expect(normalizeEmail(null)).toBe("")
  })
})

describe("validateEmail", () => {
  it("accepts an address", () => {
    expect(validateEmail("ana@example.com")).toBeUndefined()
  })

  it.each(["", "ana", "ana@example", "ana @example.com"])("refuses %j", (email) => {
    expect(validateEmail(email)).toBeDefined()
  })

  it("refuses a too long address", () => {
    expect(validateEmail(`${"a".repeat(EMAIL_LIMIT)}@example.com`)).toBeDefined()
  })
})

describe("parseEmailList", () => {
  it("finds each address of a CSV once", () => {
    expect(
      parseEmailList('name,email\r\n"Ana",ANA@example.com\nBo;bo@example.com, ana@example.com'),
    ).toEqual(["ana@example.com", "bo@example.com"])
  })
})
