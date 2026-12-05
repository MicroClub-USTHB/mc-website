import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { Article } from "@/components/blog/article"
import { requireStaff } from "@/lib/auth/session"
import { asSaved, findPost, findVersion } from "@/lib/blog/store"

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } }

/** An article alone, as readers would see it: shown in the frame of the admin preview. */
export default async function PreviewFramePage({
  params,
  searchParams,
}: PageProps<"/admin/blog-preview/[id]">) {
  await requireStaff({ permissions: { blog: ["manage"] } })
  const stored = await findPost((await params).id)
  if (!stored) notFound()
  const { version } = await searchParams
  let post = asSaved(stored)
  if (typeof version === "string") {
    const old = await findVersion(stored.id, version)
    if (!old) notFound()
    post = asSaved({ ...stored, pending: { details: old.details, blocks: old.blocks } })
  }

  return (
    <main className="px-4 py-8 sm:px-6">
      <Article post={post} />
    </main>
  )
}
