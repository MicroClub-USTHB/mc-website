import { describe, expect, it } from "vitest"

import { escapeVCard, toVCard } from "@/lib/conf/vcard"

const person = {
  firstName: "Cerine",
  lastName: "Foufa",
  organization: "USTHB",
  role: "Student, Computer Science",
  vip: false,
  edition: "2026",
}

describe("escapeVCard", () => {
  it("escapes the characters that would split or add fields", () => {
    expect(escapeVCard("a,b;c\\d\ne")).toBe("a\\,b\;c\\\\d\\ne")
  })
})

describe("toVCard", () => {
  it("builds a vCard 3.0 with only the shared fields", () => {
    const card = toVCard(person)
    expect(card.split("\r\n")).toEqual([
      "BEGIN:VCARD",
      "VERSION:3.0",
      "N:Foufa;Cerine;;;",
      "FN:Cerine Foufa",
      "ORG:USTHB",
      "TITLE:Student\\, Computer Science",
      "NOTE:Met at MC Conf 2026 · Micro Club",
      "END:VCARD",
    ])
  })

  it("adds the contact details, the labelled links and the VIP title", () => {
    const card = toVCard({
      ...person,
      vip: true,
      email: "c@example.com",
      phone: "+213555123456",
      linkedin: "cerine-foufa",
      github: "cfoufa",
    })
    expect(card).toContain("TITLE:VIP · Student\\, Computer Science")
    expect(card).toContain("EMAIL;TYPE=INTERNET:c@example.com")
    expect(card).toContain("TEL;TYPE=CELL:+213555123456")
    expect(card).toContain(
      "item1.URL:https://www.linkedin.com/in/cerine-foufa\r\nitem1.X-ABLabel:LinkedIn",
    )
    expect(card).toContain("item2.URL:https://github.com/cfoufa\r\nitem2.X-ABLabel:GitHub")
  })

  it("keeps a name with a line break from adding a field", () => {
    const card = toVCard({ ...person, firstName: "Eve\nEMAIL:evil@example.com" })
    expect(card.split("\r\n").filter((line) => line.startsWith("EMAIL"))).toEqual([])
  })

  it("numbers the GitHub link first when there is no LinkedIn", () => {
    expect(toVCard({ ...person, github: "octocat" })).toContain(
      "item1.URL:https://github.com/octocat",
    )
  })
})
