import { describe, expect, it } from "vitest"

import { deadAddresses } from "@/lib/newsletter/bounce-report"

const report = (action: string, status: string) =>
  [
    "Content-Type: multipart/report; report-type=delivery-status",
    "",
    "Content-Type: message/delivery-status",
    "",
    "Reporting-MTA: dns; mail.example.com",
    "",
    "Final-Recipient: rfc822; Gone@Example.com",
    `Action: ${action}`,
    `Status: ${status}`,
  ].join("\r\n")

describe("deadAddresses", () => {
  it("reads a mailbox that does not exist", () => {
    expect(deadAddresses(report("failed", "5.1.1"))).toEqual(["gone@example.com"])
  })

  it.each([
    ["delayed", "4.4.1"],
    ["failed", "5.7.1"],
    ["failed", "5.2.2"],
  ])("keeps the address when %s with %s", (action, status) => {
    expect(deadAddresses(report(action, status))).toEqual([])
  })

  it("ignores an ordinary email quoting the fields", () => {
    expect(
      deadAddresses("Final-Recipient: rfc822; a@b.com\nAction: failed\nStatus: 5.1.1"),
    ).toEqual([])
  })
})
