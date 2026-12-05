import type { Metadata } from "next"

import { PostCard } from "@/components/blog/post-card"
import { Reveal } from "@/components/blog/reveal"
import { siteConfig, siteRoutes } from "@/config/site"
import { listPublished } from "@/lib/blog/store"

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

export default async function BlogsPage() {
  const posts = await listPublished()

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
    </div>
  )
}
