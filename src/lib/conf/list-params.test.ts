import { describe, expect, it } from "vitest"

import { confQuery, parseConfParams } from "@/lib/conf/list-params"

describe("parseConfParams", () => {
  it("reads the search, badge and page, and falls back on bad values", () => {
    expect(parseConfParams({ q: "  cerine ", badge: "vip", page: "3" })).toEqual({
      q: "cerine",
      badge: "vip",
      page: 3,
    })
    expect(parseConfParams({ badge: "admin", page: "-2" })).toEqual({
      q: "",
      badge: null,
      page: 1,
    })
  })
})

describe("confQuery", () => {
  it("leaves out the defaults", () => {
    expect(confQuery({ q: "", badge: null, page: 1 })).toBe("")
    expect(confQuery({ q: "a b", badge: "vip", page: 1 }, { page: 2 })).toBe(
      "?q=a+b&badge=vip&page=2",
    )
  })
})
