import { describe, expect, it } from "vitest"

import type { Block } from "@/lib/blog/schema"
import { SEO_RANGE, seoChecks, seoOf } from "@/lib/blog/seo"

const paragraph = (text: string): Block => ({
  type: "paragraph",
  props: {},
  content: [{ type: "text", text, styles: {} }],
  children: [],
})

describe("seoOf", () => {
  it("generates what the writer left empty", () => {
    const seo = seoOf({
      title: "word ".repeat(30).trim(),
      tags: ["tech"],
      blocks: [paragraph("Hello world")],
    })
    expect(seo.title.length).toBeLessThanOrEqual(SEO_RANGE.title[1])
    expect(seo.description).toBe("Hello world")
    expect(seo.keywords).toEqual(["tech"])
    expect(seo.image).toBe("")
  })

  it("keeps what the writer set", () => {
    const seo = seoOf({ title: "A", seoTitle: "B", seoDescription: "C", blocks: [] })
    expect([seo.title, seo.description]).toEqual(["B", "C"])
  })
})

describe("seoChecks", () => {
  it("passes the keyword check when the title holds it", () => {
    const checks = seoChecks({ title: "Game development", tags: ["game-development"], blocks: [] })
    expect(checks.find(({ label }) => label.startsWith("Main keyword"))?.ok).toBe(true)
  })
})
