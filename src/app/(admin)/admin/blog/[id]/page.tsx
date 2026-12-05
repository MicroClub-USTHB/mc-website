import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { History } from "@/components/admin/blog/history"
import { PostForm } from "@/components/admin/blog/post-form"
import { adminRoutes } from "@/config/admin"
import { aiMode } from "@/lib/ai"
import { requireStaff } from "@/lib/auth/session"
import { slugify } from "@/lib/blog/schema"
import { asSaved, findPost, listVersions } from "@/lib/blog/store"
import { formatClubTime } from "@/lib/dates"
import { imageUploadsEnabled } from "@/lib/media/cloudinary-images"

export const metadata: Metadata = { title: "Edit article" }

export default async function EditPostPage({ params }: PageProps<"/admin/blog/[id]">) {
  await requireStaff({ permissions: { blog: ["manage"] } })
  const stored = await findPost((await params).id)
  if (!stored) notFound()
  const post = asSaved(stored)
  const versions = (await listVersions(post.id)).map((version) => ({
    id: version.id,
    label: `${formatClubTime(version.createdAt, "d MMM yyyy, HH:mm:ss")} · ${version.authorName}`,
  }))

  return (
    <div className="mx-auto flex w-full max-w-site flex-col gap-4 px-4 py-8 sm:px-8">
      <Link
        href={adminRoutes.blog}
        className="self-start paragraph-sm font-medium text-primary underline-offset-3 hover:underline"
      >
        Back to the blog
      </Link>
      <PostForm
        id={post.id}
        slug={post.slug}
        published={post.status === "published"}
        hasPending={Boolean(stored.pending)}
        slugLocked={post.slugLocked ?? false}
        ai={aiMode() !== "off"}
        uploads={imageUploadsEnabled()}
        seo={{
          // Empty while the address still follows the title.
          slug:
            !post.slugLocked &&
            (post.slug.startsWith("untitled-article") || post.slug === slugify(post.title))
              ? ""
              : post.slug,
          seoTitle: post.seoTitle ?? "",
          seoDescription: post.seoDescription ?? "",
          keywords: (post.keywords ?? []).join(", "),
          canonicalUrl: post.canonicalUrl ?? "",
          noindex: post.noindex ?? false,
        }}
        initial={{
          title: post.title,
          excerpt: post.excerpt,
          authorName: post.authorName,
          coverUrl: post.coverUrl,
          tags: [...post.tags],
          // Plain objects only cross to the browser.
          blocks: JSON.parse(JSON.stringify(post.blocks)),
        }}
      />
      <History id={post.id} versions={versions} />
    </div>
  )
}
