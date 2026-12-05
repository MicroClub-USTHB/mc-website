import { describe, expect, it } from "vitest"

import { parseSubscriberParams, subscriberQuery } from "@/lib/newsletter/subscriber-params"

describe("parseSubscriberParams", () => {
  it("reads a list state", () => {
    expect(
      parseSubscriberParams({ q: " ana ", source: "popup", status: "subscribed", page: "3" }),
    ).toEqual({ q: "ana", source: "popup", status: "subscribed", page: 3 })
  })

  it("ignores unknown values", () => {
    expect(parseSubscriberParams({ source: "x", status: ["subscribed"], page: "-2" })).toEqual({
      q: "",
      source: undefined,
      status: undefined,
      page: 1,
    })
  })
})

describe("subscriberQuery", () => {
  it("is empty for the default list", () => {
    expect(subscriberQuery(parseSubscriberParams({}))).toBe("")
  })

  it("round trips", () => {
    const params = parseSubscriberParams({ q: "a&b", source: "contact", page: "2" })
    const query = Object.fromEntries(new URLSearchParams(subscriberQuery(params)))
    expect(parseSubscriberParams(query)).toEqual(params)
  })
})
