import { describe, expect, it } from "vitest"

import {
  EMPTY_CONF_VALUES,
  confEmailKey,
  confInviteSchema,
  confRegistrationSchema,
  githubHandle,
  linkedinHandle,
  normalizeConfPhone,
  normalizeConfValues,
} from "@/lib/conf/schema"

const valid = {
  ...EMPTY_CONF_VALUES,
  firstName: "Cerine",
  lastName: "Foufa",
  email: "Cerine@Example.com",
  organization: "USTHB",
  role: "Student",
  phone: "0555 12 34 56",
}

describe("handles", () => {
  it("reads a LinkedIn handle from a link or the handle", () => {
    expect(linkedinHandle("https://www.linkedin.com/in/cerine-foufa/")).toBe("cerine-foufa")
    expect(linkedinHandle("linkedin.com/in/cerine-foufa?utm=x")).toBe("cerine-foufa")
    expect(linkedinHandle("in/cerine-foufa")).toBe("cerine-foufa")
    expect(linkedinHandle("cerine-foufa")).toBe("cerine-foufa")
  })

  it("reads a GitHub username from a link, @name or the name", () => {
    expect(githubHandle("https://github.com/octocat/repo")).toBe("octocat")
    expect(githubHandle("@octocat")).toBe("octocat")
    expect(githubHandle("octocat")).toBe("octocat")
  })
})

describe("normalizeConfPhone", () => {
  it("keeps international numbers and reads Algerian local ones", () => {
    expect(normalizeConfPhone("+33 6 12 34 56 78")).toBe("+33612345678")
    expect(normalizeConfPhone("0033 6 12 34 56 78")).toBe("+33612345678")
    expect(normalizeConfPhone("0555 12 34 56")).toBe("+213555123456")
    expect(normalizeConfPhone("+213 (0)21 24 79 10")).toBe("+21321247910")
  })
})

describe("confRegistrationSchema", () => {
  it("accepts a minimal registration", () => {
    expect(confRegistrationSchema.safeParse(valid).success).toBe(true)
  })

  it("requires a phone number", () => {
    const result = confRegistrationSchema.safeParse({ ...valid, phone: " " })
    expect(result.success).toBe(false)
  })

  it.each([
    ["github", "not a/user"],
    ["github", "-octocat"],
    ["linkedin", "https://evil.example.com/x"],
    ["phone", "12"],
    ["phone", "0555 12 34 5a"],
    // Algerian numbers missing digits, or with a prefix no operator uses.
    ["phone", "0555 12 34"],
    ["phone", "0555 12 34 567"],
    ["phone", "0155 12 34 56"],
    ["email", "nope"],
  ])("refuses an invalid %s", (field, value) => {
    const result = confRegistrationSchema.safeParse({ ...valid, [field]: value })
    expect(result.success).toBe(false)
  })

  it("lets an invited VIP leave the phone empty, not invalid", () => {
    expect(confInviteSchema.safeParse({ ...valid, phone: "" }).success).toBe(true)
    expect(confInviteSchema.safeParse({ ...valid, phone: "12" }).success).toBe(false)
  })

  it("hides an empty phone", () => {
    const values = confInviteSchema.parse({ ...valid, phone: "", showPhone: true })
    expect(normalizeConfValues(values)).toMatchObject({ phone: undefined, showPhone: false })
  })

  it("stores handles, a lowercased email and a normalized phone", () => {
    const values = confRegistrationSchema.parse({
      ...valid,
      github: "https://github.com/octocat",
      linkedin: "linkedin.com/in/cerine-foufa",
      showPhone: true,
    })
    expect(normalizeConfValues(values)).toMatchObject({
      email: "cerine@example.com",
      github: "octocat",
      linkedin: "cerine-foufa",
      phone: "+213555123456",
      showPhone: true,
    })
  })
})

describe("confEmailKey", () => {
  it("reads Gmail dots, + aliases and googlemail as one inbox", () => {
    expect(confEmailKey("Had.Jarab+conf1@Gmail.com")).toBe("hadjarab@gmail.com")
    expect(confEmailKey("hadjarab@googlemail.com")).toBe("hadjarab@gmail.com")
  })

  it("only lowercases other providers", () => {
    expect(confEmailKey(" First.Last+tag@USTHB.edu.dz ")).toBe("first.last+tag@usthb.edu.dz")
  })
})
