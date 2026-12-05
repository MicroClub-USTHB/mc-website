import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { cache } from "react"

import { Article } from "@/components/blog/article"
import { PostCard } from "@/components/blog/post-card"
import { Reveal } from "@/components/blog/reveal"
import { Share } from "@/components/blog/share"
import { JsonLd } from "@/components/shared/json-ld"
import { siteConfig, siteRoutes } from "@/config/site"
import { seoOf, wordCount } from "@/lib/blog/seo"
import { findPublished, listRelated, type Post } from "@/lib/blog/store"

export const dynamic = "force-dynamic"

const getPost = cache(findPublished)

export async function generateMetadata({ params }: PageProps<"/blogs/[slug]">): Promise<Metadata> {
  const post = await getPost(decodeURIComponent((await params).slug))
  if (!post) return {}
  const url = `${siteRoutes.blogs}/${post.slug}`
  const seo = seoOf(post)
  // A page's `openGraph` replaces the site's, picture included: fall back to the site's.
  const images = [seo.image || "/opengraph-image.png"]
  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    authors: [{ name: post.authorName || siteConfig.name }],
    alternates: { canonical: post.canonicalUrl || url },
    ...(post.noindex && { robots: { index: false, follow: true } }),
    openGraph: {
      type: "article",
      siteName: siteConfig.name,
      title: seo.title,
      description: seo.description,
      url,
      images,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images,
    },
  }
}

/** schema.org: the article and where it sits on the site. */
function structuredData(post: Post) {
  const seo = seoOf(post)
  const url = `${siteConfig.url}${siteRoutes.blogs}/${post.slug}`
  const organization = {
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.url,
    logo: `${siteConfig.url}/brand/mc-logo.svg`,
  }
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: seo.description,
        keywords: seo.keywords.join(", "),
        wordCount: wordCount(post.blocks),
        datePublished: post.publishedAt?.toISOString(),
        dateModified: post.updatedAt.toISOString(),
        author: { ...organization, name: post.authorName || siteConfig.name },
        publisher: organization,
        mainEntityOfPage: url,
        url,
        ...(seo.image && { image: seo.image }),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { name: "Home", item: siteConfig.url },
          { name: "Blog", item: `${siteConfig.url}${siteRoutes.blogs}` },
          { name: post.title, item: url },
        ].map((crumb, i) => ({ "@type": "ListItem", position: i + 1, ...crumb })),
      },
    ],
  }
}

export default async function BlogPostPage({ params }: PageProps<"/blogs/[slug]">) {
  const post = await getPost(decodeURIComponent((await params).slug))
  if (!post) notFound()
  const related = await listRelated(post)

  return (
    <div className="px-4 pt-below-menu pb-20 sm:px-6 lg:pt-[calc(var(--menu-top)+var(--menu-size)+3rem)]">
      <JsonLd data={structuredData(post)} />
      <Article post={post} />
      <div className="mx-auto mt-12 max-w-3xl">
        <Share url={`${siteConfig.url}${siteRoutes.blogs}/${post.slug}`} title={post.title} />
      </div>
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
      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mx-auto mt-16 max-w-site lg:px-14">
          <h2 id="related-title" className="mb-6 header-sm font-heading font-semibold text-primary">
            Read next
          </h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((other, index) => (
              <li key={other.id}>
                <Reveal delay={index * 0.1} className="h-full">
                  <PostCard post={other} />
                </Reveal>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
