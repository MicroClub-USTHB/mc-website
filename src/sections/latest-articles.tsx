import Link from "next/link"

import { PostCard } from "@/components/blog/post-card"
import { Reveal } from "@/components/blog/reveal"
import { SectionContainer } from "@/components/shared/section-container"
import { siteRoutes } from "@/config/site"
import { listLatest } from "@/lib/blog/store"

/** The three newest articles. Nothing at all without one, or without a database (the build). */
export async function LatestArticles() {
  const posts = await listLatest(3).catch((error) => {
    console.error("Latest articles: reading failed", error)
    return []
  })
  if (posts.length === 0) return null

  return (
    <SectionContainer id="latest-articles" aria-labelledby="latest-articles-title" bleed>
      <div className="mx-auto max-w-site px-4 pt-below-menu pb-20 sm:px-6 lg:px-20">
        <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2
            id="latest-articles-title"
            className="header-md text-primary uppercase sm:header-lg lg:header-xl short:header-md"
          >
            From our blog
          </h2>
          <Link
            href={siteRoutes.blogs}
            className="paragraph-lg font-medium text-primary underline-offset-3 hover:underline"
          >
            All articles
          </Link>
        </header>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, index) => (
            <li key={post.id}>
              <Reveal delay={index * 0.1} className="h-full">
                <PostCard post={post} />
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </SectionContainer>
  )
}
