import { describe, expect, it } from "vitest"

import { draftBlocks, parseArticleAnswer, parseSeoAnswer } from "@/lib/blog/ai-answer"

describe("parseSeoAnswer", () => {
  it("reads a fenced answer and trims it to the limits", () => {
    const seo = parseSeoAnswer(
      `\`\`\`json\n{"seoTitle":"${"a".repeat(100)}","seoDescription":"d","keywords":["x",""]}\n\`\`\``,
    )
    expect(seo?.seoTitle).toHaveLength(70)
    expect(seo?.keywords).toEqual(["x"])
  })

  it("refuses anything else", () => {
    expect(parseSeoAnswer("no")).toBeNull()
  })
})

describe("draftBlocks", () => {
  it("builds headings and paragraphs", () => {
    const draft = parseArticleAnswer(
      '{"title":"T","excerpt":"E","sections":[{"heading":"H","paragraphs":["<b>p</b>"]}]}',
    )
    const blocks = draftBlocks(draft!)
    expect(blocks.map((block) => block.type)).toEqual(["heading", "paragraph"])
    expect(blocks[1].content?.[0]).toMatchObject({ text: "<b>p</b>" })
  })
})
