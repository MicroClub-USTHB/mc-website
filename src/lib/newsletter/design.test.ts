import { describe, expect, it } from "vitest"

import { buildDesign, emailText, parseDesign } from "@/lib/newsletter/design"

const answer = JSON.stringify({
  title: "Git <workshop>",
  pieces: [
    { type: "banner", title: "Saturday" },
    {
      type: "columns",
      columns: [
        { title: "A", text: "<script>x</script>" },
        { title: "B", text: "b" },
      ],
    },
    { type: "button", label: "Join" },
  ],
})

describe("parseDesign", () => {
  it("reads a fenced answer", () => {
    expect(parseDesign(`Here:\n${answer}\n`)?.pieces).toHaveLength(3)
  })

  it("refuses unknown pieces", () => {
    expect(parseDesign('{"title":"T","pieces":[{"type":"html","code":"<b>"}]}')).toBeNull()
  })
})

describe("buildDesign", () => {
  const content = buildDesign(parseDesign(answer)!)

  it("never turns the model's words into markup", () => {
    expect(JSON.stringify(content.blocks)).not.toContain("<script>")
  })

  it("draws columns", () => {
    expect(content.blocks.some((block) => block.type === "section")).toBe(true)
  })

  it("can be read back as words", () => {
    expect(emailText(content.blocks)).toContain("Saturday")
  })
})
