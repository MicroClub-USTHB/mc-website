import { describe, expect, it } from "vitest"

import { buildDraft, parseDraft } from "@/lib/newsletter/draft"
import { parseTemplateContent } from "@/lib/newsletter/template-schema"

const draft = { title: "News", intro: "Hello", sections: [], buttonLabel: "Read" }

describe("parseDraft", () => {
  it("reads JSON wrapped in a code fence", () => {
    expect(parseDraft("```json\n" + JSON.stringify(draft) + "\n```")).toEqual(draft)
  })

  it.each(["no json", "{ broken", JSON.stringify({ title: "Only a title" })])(
    "refuses %j",
    (answer) => {
      expect(parseDraft(answer)).toBeNull()
    },
  )
})

describe("buildDraft", () => {
  it("builds a template where the model's markup stays text", () => {
    const content = buildDraft({ ...draft, intro: "<script>alert(1)</script>" })
    expect(parseTemplateContent(content)).not.toBeNull()
    expect(JSON.stringify(content)).not.toContain("<script>")
  })
})
