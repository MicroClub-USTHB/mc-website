import type { Metadata } from "next"

import Link from "next/link"

import { PostCard } from "@/components/blog/post-card"
import { Reveal } from "@/components/blog/reveal"
import { siteConfig, siteRoutes } from "@/config/site"
import { listPublishedPage } from "@/lib/blog/store"
import { cn } from "@/lib/utils"

/** Read from the database on each visit: publishing shows at once, and builds need no database. */
export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Blog",
  description: "Articles written by the members of Micro Club on technology and computer science.",
  alternates: {
    canonical: siteRoutes.blogs,
    types: { "application/rss+xml": `${siteRoutes.blogs}/rss.xml` },
  },
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: `Blog | ${siteConfig.name}`,
    url: siteRoutes.blogs,
    images: ["/opengraph-image.png"],
  },
}

function listHref(tag: string, page: number) {
  const query = new URLSearchParams({ ...(tag && { tag }), ...(page > 1 && { page: `${page}` }) })
  return query.size ? `${siteRoutes.blogs}?${query}` : siteRoutes.blogs
}

const CHIP =
  "rounded-full border border-border px-4 py-1.5 paragraph-sm font-medium transition-colors duration-300 outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-4 focus-visible:ring-ring"

const PAGE_LINK = "font-medium text-primary underline-offset-3 hover:underline"

export default async function BlogsPage({ searchParams }: PageProps<"/blogs">) {
  const query = await searchParams
  const tag = typeof query.tag === "string" ? query.tag.slice(0, 40) : ""
  const page = Math.max(1, Math.trunc(Number(query.page)) || 1)
  const { posts, pages, tags } = await listPublishedPage(tag, page)

  return (
    <div className="mx-auto max-w-site px-4 pt-below-menu pb-20 sm:px-6 lg:px-20 lg:pt-[calc(var(--menu-top)+var(--menu-size)+3rem)]">
      <Reveal className="mb-10 flex flex-col gap-3">
        <h1 className="header-md font-heading text-primary uppercase sm:header-lg lg:header-xl">
          Our Blog
        </h1>
        <p className="max-w-2xl paragraph-lg text-muted-foreground">
          Articles written by our members.
        </p>
      </Reveal>
      {tags.length > 0 && (
        <nav aria-label="Topics" className="mb-8 flex flex-wrap gap-2">
          {["", ...tags].map((topic) => (
            <Link
              key={topic}
              href={listHref(topic, 1)}
              aria-current={topic === tag ? "page" : undefined}
              className={cn(CHIP, topic === tag && "bg-primary text-primary-foreground")}
            >
              {topic || "All"}
            </Link>
          ))}
        </nav>
      )}
      {posts.length === 0 ? (
        <p className="paragraph-lg text-muted-foreground">Our first articles are coming soon.</p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, i) => (
            <li key={post.id}>
              <Reveal delay={(i % 3) * 0.1} className="h-full">
                <PostCard post={post} />
              </Reveal>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-10 flex justify-center gap-6 paragraph-md">
          {page > 1 && (
            <Link href={listHref(tag, page - 1)} className={PAGE_LINK}>
              Newer
            </Link>
          )}
          <span className="text-muted-foreground">
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link href={listHref(tag, page + 1)} className={PAGE_LINK}>
              Older
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}
