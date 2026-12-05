import { z } from "zod"

export const POST_LIMITS = {
  title: 160,
  excerpt: 300,
  tag: 40,
  tags: 5,
  blocks: 1000,
  seoTitle: 70,
  seoDescription: 200,
  keywords: 10,
  slug: 80,
} as const

/** Links and images: web addresses only, never `javascript:` or `data:`. */
export function safeUrl(value: unknown, protocols = ["https:", "http:", "mailto:"]) {
  if (typeof value !== "string") return ""
  try {
    return protocols.includes(new URL(value).protocol) ? value : ""
  } catch {
    return ""
  }
}

const styles = z
  .object({
    bold: z.boolean(),
    italic: z.boolean(),
    underline: z.boolean(),
    strike: z.boolean(),
    code: z.boolean(),
  })
  .partial()

const textSchema = z.object({
  type: z.literal("text"),
  text: z.string(),
  styles: styles.default({}),
})
const linkSchema = z.object({
  type: z.literal("link"),
  href: z.string(),
  content: z.array(textSchema),
})
const inlineSchema = z.discriminatedUnion("type", [textSchema, linkSchema])

export const BLOCK_TYPES = [
  "paragraph",
  "heading",
  "quote",
  "bulletListItem",
  "numberedListItem",
  "codeBlock",
  "image",
  "divider",
] as const

export type TextSpan = z.infer<typeof textSchema>
export type Inline = z.infer<typeof inlineSchema>

/** An article block, in the editor's own format (BlockNote), reduced to what the site draws. */
export type Block = {
  id?: string
  type: (typeof BLOCK_TYPES)[number]
  props: { level?: number; url?: string; caption?: string; name?: string; language?: string }
  content?: Inline[]
  children: Block[]
}

const blockSchema: z.ZodType<Block> = z.lazy(() =>
  z.object({
    id: z.string().optional(),
    type: z.enum(BLOCK_TYPES),
    props: z
      .object({
        level: z.number().int().min(1).max(6).optional(),
        url: z.string().optional(),
        caption: z.string().optional(),
        name: z.string().optional(),
        language: z.string().optional(),
      })
      .default({}),
    content: z.array(inlineSchema).optional(),
    children: z.array(blockSchema).default([]),
  }),
)

export const blocksSchema = z.array(blockSchema).max(POST_LIMITS.blocks)

export function inlineText(content: Inline[] = []) {
  return content
    .map((part) =>
      part.type === "text" ? part.text : part.content.map(({ text }) => text).join(""),
    )
    .join("")
}

export function plainText(blocks: Block[]): string {
  return blocks
    .map((block) => `${inlineText(block.content)} ${plainText(block.children)}`)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
}

export function excerptOf(blocks: Block[], limit = 180) {
  const text = plainText(blocks.filter((block) => block.type === "paragraph"))
  if (text.length <= limit) return text
  return `${text.slice(0, text.lastIndexOf(" ", limit) || limit)}…`
}

export function readingMinutes(blocks: Block[]) {
  return Math.max(1, Math.round(plainText(blocks).split(" ").length / 220))
}

export function slugify(title: string) {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "")
  return slug || "article"
}

export const postDetailsSchema = z.object({
  title: z.string().trim().min(1, "Write a title.").max(POST_LIMITS.title),
  excerpt: z.string().trim().max(POST_LIMITS.excerpt).default(""),
  authorName: z.string().trim().max(80).default(""),
  coverUrl: z
    .string()
    .trim()
    .default("")
    .refine((url) => !url || safeUrl(url, ["https:"]), "The cover must be an https:// address."),
  tags: z
    .array(z.string().trim().min(1).max(POST_LIMITS.tag))
    .max(POST_LIMITS.tags, "Five tags at most."),
  // SEO: each one left empty is filled from the article (see `seo.ts`).
  slug: z.string().trim().max(POST_LIMITS.slug).default(""),
  seoTitle: z.string().trim().max(POST_LIMITS.seoTitle).default(""),
  seoDescription: z.string().trim().max(POST_LIMITS.seoDescription).default(""),
  keywords: z
    .array(z.string().trim().min(1).max(POST_LIMITS.tag))
    .max(POST_LIMITS.keywords, "Ten keywords at most.")
    .default([]),
  canonicalUrl: z
    .string()
    .trim()
    .default("")
    .refine((url) => !url || safeUrl(url, ["https:"]), "The original address must be https://."),
  noindex: z.boolean().default(false),
})

export type PostDetails = z.infer<typeof postDetailsSchema>
