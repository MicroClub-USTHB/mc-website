import { seoOf } from "@/lib/blog/seo"
import type { Block } from "@/lib/blog/schema"

function xml(text: string) {
  return text.replace(/[<>&'"]/g, (char) => `&#${char.charCodeAt(0)};`)
}

type Entry = { title: string; slug: string; publishedAt?: Date; blocks: Block[] }

export function blogFeed(site: { url: string; name: string; path: string }, posts: Entry[]) {
  const items = posts.map((post) => {
    const link = xml(`${site.url}${site.path}/${post.slug}`)
    return `<item><title>${xml(post.title)}</title><link>${link}</link><guid>${link}</guid>${post.publishedAt ? `<pubDate>${post.publishedAt.toUTCString()}</pubDate>` : ""}<description>${xml(seoOf(post).description)}</description></item>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(site.name)} Blog</title><link>${xml(`${site.url}${site.path}`)}</link><description>Articles by ${xml(site.name)}</description>${items.join("")}</channel></rss>`
}
