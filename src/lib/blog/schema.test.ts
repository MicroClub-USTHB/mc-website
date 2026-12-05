import { describe, expect, it } from "vitest"

import { blocksSchema, excerptOf, safeUrl, slugify } from "@/lib/blog/schema"

describe("safeUrl", () => {
  it.each(["javascript:alert(1)", "data:text/html,x", "/relative", 4])("refuses %j", (url) => {
    expect(safeUrl(url)).toBe("")
  })

  it("keeps web addresses", () => {
    expect(safeUrl("https://example.com/a")).toBe("https://example.com/a")
  })
})

describe("slugify", () => {
  it("makes a readable address", () => {
    expect(slugify("  L'Été: C++ & Rust! ")).toBe("l-ete-c-rust")
  })

  it("never is empty", () => {
    expect(slugify("!!!")).toBe("article")
  })
})

describe("blocksSchema", () => {
  it("keeps what the editor writes and drops other settings", () => {
    const [block] = blocksSchema.parse([
      { type: "paragraph", props: { textColor: "red" }, content: [] },
    ])
    expect(block).toEqual({ type: "paragraph", props: {}, content: [], children: [] })
  })

  it("refuses unknown blocks", () => {
    expect(blocksSchema.safeParse([{ type: "video" }]).success).toBe(false)
  })

  it("summarises the paragraphs", () => {
    const blocks = blocksSchema.parse([
      { type: "heading", content: [{ type: "text", text: "Title" }] },
      { type: "paragraph", content: [{ type: "text", text: "one two three" }] },
    ])
    expect(excerptOf(blocks, 8)).toBe("one two…")
  })
})
