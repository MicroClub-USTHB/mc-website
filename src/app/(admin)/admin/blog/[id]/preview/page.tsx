import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { Article } from "@/components/blog/article"
import { blogPostRoute } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { asSaved, findPost } from "@/lib/blog/store"

export const metadata: Metadata = { title: "Preview" }

export default async function PreviewPage({ params }: PageProps<"/admin/blog/[id]/preview">) {
  await requireStaff({ permissions: { blog: ["manage"] } })
  const stored = await findPost((await params).id)
  if (!stored) notFound()
  const post = asSaved(stored)

  return (
    <div className="px-4 py-8 sm:px-6">
      <Link
        href={blogPostRoute(post.id)}
        className="paragraph-sm font-medium text-primary underline-offset-3 hover:underline"
      >
        Back to the editor
      </Link>
      <Article post={post} />
    </div>
  )
}
