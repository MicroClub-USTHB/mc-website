import { describe, expect, it } from "vitest"

import {
  classifyFailure,
  findPlaceholders,
  parseSubject,
  sendDuration,
  SUBJECT_LIMIT,
  unsubscribeUrl,
  withUnsubscribe,
} from "@/lib/newsletter/send-rules"

describe("parseSubject", () => {
  it("keeps one line", () => {
    expect(parseSubject("  May\r\nnews ")).toBe("May news")
  })

  it.each(["", "  ", 4, "a".repeat(SUBJECT_LIMIT + 1)])("refuses %j", (value) => {
    expect(parseSubject(value)).toBeNull()
  })
})

describe("findPlaceholders", () => {
  it("finds what was left to fill", () => {
    expect(findPlaceholders("Join [event name] in [room], [room]")).toEqual([
      "[event name]",
      "[room]",
    ])
  })

  it("ignores ordinary text", () => {
    expect(findPlaceholders("Chapter [1] and <p>hello</p>")).toEqual([])
  })
})

describe("withUnsubscribe", () => {
  const url = unsubscribeUrl("https://example.com/", "abc")

  it("builds the link", () => {
    expect(url).toBe("https://example.com/unsubscribe/abc")
  })

  it("adds the link inside the body", () => {
    const html = withUnsubscribe("<body><p>Hi</p></body></html>", url)
    expect(html.indexOf(url)).toBeLessThan(html.indexOf("</body>"))
  })
})

describe("classifyFailure", () => {
  it.each([
    [{ command: "CONN", code: "ETIMEDOUT" }, "unreachable"],
    [{ code: "EAUTH", responseCode: 535 }, "unreachable"],
    [{ responseCode: 451 }, "retry"],
    [{ responseCode: 550, response: "550 5.1.1 unknown user" }, "no-mailbox"],
    [{ responseCode: 554, response: "554 5.7.1 rejected as spam" }, "failed"],
    [{ code: "ETIMEDOUT", command: "DATA" }, "failed"],
  ])("reads %j as %s", (error, expected) => {
    expect(classifyFailure(error)).toBe(expected)
  })
})

describe("sendDuration", () => {
  it.each([
    [1, "about 1 minute"],
    [100, "about 10 minutes"],
    [10_000, "about 100 days"],
  ])("estimates %i emails", (count, expected) => {
    expect(sendDuration(count, 10, 100)).toBe(expected)
  })

  it("counts hours when the day allows it", () => {
    expect(sendDuration(3000, 10, 5000)).toBe("about 5 hours")
  })
})
