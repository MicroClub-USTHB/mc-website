import { excerptOf, inlineText, plainText, safeUrl, type Block } from "@/lib/blog/schema"

/** What search results usually show before cutting. */
export const SEO_RANGE = { title: [30, 60], description: [70, 160] } as const

type Article = {
  title: string
  excerpt?: string
  coverUrl?: string
  tags?: string[]
  blocks: Block[]
  seoTitle?: string
  seoDescription?: string
  keywords?: string[]
}

function cut(text: string, limit: number) {
  if (text.length <= limit) return text
  return `${text.slice(0, text.lastIndexOf(" ", limit - 1) || limit - 1)}…`
}

/** The SEO values of an article: what the writer set, otherwise generated from the content. */
export function seoOf(article: Article) {
  const [, titleLimit] = SEO_RANGE.title
  const [, descriptionLimit] = SEO_RANGE.description
  const firstImage = article.blocks.find((block) => block.type === "image")?.props.url
  return {
    title: article.seoTitle || cut(article.title, titleLimit),
    description:
      article.seoDescription ||
      cut(article.excerpt || excerptOf(article.blocks) || article.title, descriptionLimit),
    keywords: article.keywords?.length ? article.keywords : (article.tags ?? []),
    image: safeUrl(article.coverUrl || firstImage, ["https:"]),
  }
}

export function wordCount(blocks: Block[]) {
  return plainText(blocks).split(" ").filter(Boolean).length
}

/** The checklist of the editor's SEO panel. */
export function seoChecks(article: Article) {
  const seo = seoOf(article)
  const within = (text: string, [min, max]: readonly [number, number]) =>
    text.length >= min && text.length <= max
  const images = article.blocks.filter((block) => block.type === "image")
  const keyword = seo.keywords[0]?.toLowerCase().replaceAll("-", " ")
  const opening = `${article.title} ${seo.title} ${seo.description}`.toLowerCase()
  return [
    {
      label: `Search title of ${SEO_RANGE.title.join(" to ")} characters`,
      ok: within(seo.title, SEO_RANGE.title),
    },
    {
      label: `Description of ${SEO_RANGE.description.join(" to ")} characters`,
      ok: within(seo.description, SEO_RANGE.description),
    },
    {
      label: "Main keyword in the title or description",
      ok: Boolean(keyword) && opening.includes(keyword),
    },
    { label: "At least 300 words", ok: wordCount(article.blocks) >= 300 },
    {
      label: "Section headings",
      ok: article.blocks.some((block) => block.type === "heading" && inlineText(block.content)),
    },
    { label: "A picture for social previews", ok: Boolean(seo.image) },
    {
      label: "Every picture has a caption (its description for screen readers)",
      ok: images.every((block) => block.props.caption),
    },
  ]
}
