import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { cache } from "react"

import { Article } from "@/components/blog/article"
import { JsonLd } from "@/components/shared/json-ld"
import { siteConfig, siteRoutes } from "@/config/site"
import { findPublished } from "@/lib/blog/store"

export const dynamic = "force-dynamic"

const getPost = cache(findPublished)

export async function generateMetadata({ params }: PageProps<"/blogs/[slug]">): Promise<Metadata> {
  const post = await getPost(decodeURIComponent((await params).slug))
  if (!post) return {}
  const url = `${siteRoutes.blogs}/${post.slug}`
  return {
    title: post.title,
    description: post.excerpt,
    // Imported articles stay credited to where they were first published.
    alternates: { canonical: post.sourceUrl ?? url },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url,
      ...(post.coverUrl && { images: [post.coverUrl] }),
    },
  }
}

export default async function BlogPostPage({ params }: PageProps<"/blogs/[slug]">) {
  const post = await getPost(decodeURIComponent((await params).slug))
  if (!post) notFound()

  return (
    <div className="px-4 pt-below-menu pb-20 sm:px-6 lg:pt-[calc(var(--menu-top)+var(--menu-size)+3rem)]">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.excerpt,
          datePublished: post.publishedAt?.toISOString(),
          author: { "@type": "Organization", name: post.authorName || siteConfig.name },
          url: `${siteConfig.url}${siteRoutes.blogs}/${post.slug}`,
          ...(post.coverUrl && { image: post.coverUrl }),
        }}
      />
      <Article post={post} />
      <p className="mx-auto mt-12 flex max-w-3xl flex-wrap justify-between gap-3 paragraph-md">
        <Link
          href={siteRoutes.blogs}
          className="font-medium text-primary underline-offset-3 hover:underline"
        >
          All articles
        </Link>
        {post.sourceUrl && (
          <a
            href={post.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground underline-offset-3 hover:underline"
          >
            First published on Medium
          </a>
        )}
      </p>
    </div>
  )
}
