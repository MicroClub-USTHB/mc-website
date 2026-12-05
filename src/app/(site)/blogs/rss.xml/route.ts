import { siteConfig, siteRoutes } from "@/config/site"
import { blogFeed } from "@/lib/blog/rss"
import { listPublished } from "@/lib/blog/store"

export const dynamic = "force-dynamic"

export async function GET() {
  const posts = (await listPublished()).filter((post) => !post.noindex)
  const feed = blogFeed(
    { url: siteConfig.url, name: siteConfig.name, path: siteRoutes.blogs },
    posts,
  )
  return new Response(feed, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } })
}
