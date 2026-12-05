import { z } from "zod"

import { POST_LIMITS, type Block } from "@/lib/blog/schema"

/** The JSON object in a model's answer, which may be wrapped in text or code fences. */
function json(answer: string) {
  try {
    return JSON.parse(answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1)) as unknown
  } catch {
    return null
  }
}

const short = (limit: number) => z.string().transform((text) => text.trim().slice(0, limit))
const words = (count: number) =>
  z
    .array(short(POST_LIMITS.tag))
    .transform((list) => list.filter(Boolean).slice(0, count))
    .default([])

const seoSchema = z.object({
  seoTitle: short(POST_LIMITS.seoTitle),
  seoDescription: short(POST_LIMITS.seoDescription),
  keywords: words(POST_LIMITS.keywords),
})

const draftSchema = z.object({
  title: short(POST_LIMITS.title),
  excerpt: short(POST_LIMITS.excerpt),
  tags: words(POST_LIMITS.tags),
  sections: z
    .array(z.object({ heading: short(200), paragraphs: z.array(short(4000)).max(10) }))
    .min(1)
    .max(8),
})

export type ArticleDraft = z.infer<typeof draftSchema>

export function parseSeoAnswer(answer: string) {
  return seoSchema.safeParse(json(answer)).data ?? null
}

export function parseArticleAnswer(answer: string) {
  return draftSchema.safeParse(json(answer)).data ?? null
}

/** A drafted article as editor blocks. The model's text stays text, never markup. */
export function draftBlocks({ sections }: ArticleDraft): Block[] {
  const block = (type: Block["type"], text: string, props: Block["props"] = {}): Block => ({
    type,
    props,
    content: [{ type: "text", text, styles: {} }],
    children: [],
  })
  return sections.flatMap(({ heading, paragraphs }) => [
    ...(heading ? [block("heading", heading, { level: 2 })] : []),
    ...paragraphs.filter(Boolean).map((text) => block("paragraph", text)),
  ])
}
