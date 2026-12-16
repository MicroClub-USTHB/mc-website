import type { MetadataRoute } from "next"

import { siteConfig, siteRoutes } from "@/config/site"
import { isConfOpen } from "@/lib/conf/window"
import { areRegistrationsOpen } from "@/lib/registrations/window"

/** Regenerated every hour: the registrations and MC Conf pages are listed only while open. */
export const revalidate = 3600

export default function sitemap(): MetadataRoute.Sitemap {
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
    ...(isConfOpen()
      ? [
          {
            url: `${siteConfig.url}${siteRoutes.conf}`,
            changeFrequency: "weekly" as const,
            priority: 0.8,
          },
        ]
      : []),
  ]
}
