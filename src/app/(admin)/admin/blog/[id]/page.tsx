import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { PostForm } from "@/components/admin/blog/post-form"
import { adminRoutes } from "@/config/admin"
import { aiMode } from "@/lib/ai"
import { requireStaff } from "@/lib/auth/session"
import { findPost } from "@/lib/blog/store"

export const metadata: Metadata = { title: "Edit article" }

export default async function EditPostPage({ params }: PageProps<"/admin/blog/[id]">) {
  await requireStaff({ permissions: { blog: ["manage"] } })
  const post = await findPost((await params).id)
  if (!post) notFound()

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-8 sm:px-8">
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
        slugLocked={post.slugLocked ?? false}
        ai={aiMode() !== "off"}
        seo={{
          slug: post.slug.startsWith("untitled-article") ? "" : post.slug,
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
    </div>
  )
}
