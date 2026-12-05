import type { MetadataRoute } from "next"

import { siteConfig, siteRoutes } from "@/config/site"
import { listPublished } from "@/lib/blog/store"
import { areRegistrationsOpen } from "@/lib/registrations/window"

/** Regenerated every hour: the registrations page is listed only while it accepts members. */
export const revalidate = 3600

/** The published articles, or none when the database cannot be reached (as during the build). */
async function articles(): Promise<MetadataRoute.Sitemap> {
  try {
    // Hidden articles and ones first published elsewhere are not ours to list.
    const posts = (await listPublished()).filter((post) => !post.noindex && !post.canonicalUrl)
    return posts.map((post) => ({
      url: `${siteConfig.url}${siteRoutes.blogs}/${post.slug}`,
      lastModified: post.updatedAt,
    }))
  } catch {
    return []
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    { url: siteConfig.url, changeFrequency: "monthly", priority: 1 },
    // A 404 outside the registrations window: listed only while it is open.
    ...(areRegistrationsOpen()
      ? [
          {
            url: `${siteConfig.url}${siteRoutes.registrations}`,
            changeFrequency: "weekly" as const,
            priority: 0.8,
          },
        ]
      : []),
    { url: `${siteConfig.url}${siteRoutes.blogs}`, changeFrequency: "weekly", priority: 0.7 },
    ...(await articles()),
  ]
}
