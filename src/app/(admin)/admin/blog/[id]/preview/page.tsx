import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { blogPostRoute } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { findPost } from "@/lib/blog/store"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Preview" }

const LINK = "paragraph-sm font-medium text-primary underline-offset-3 hover:underline"

export default async function PreviewPage({
  params,
  searchParams,
}: PageProps<"/admin/blog/[id]/preview">) {
  await requireStaff({ permissions: { blog: ["manage"] } })
  const post = await findPost((await params).id)
  if (!post) notFound()
  const { version, device } = await searchParams
  const old = typeof version === "string" ? version : ""
  const phone = device === "phone"
  const here = (next: string) => {
    const query = new URLSearchParams({ ...(old && { version: old }), device: next })
    return `${blogPostRoute(post.id)}/preview?${query}`
  }

  return (
    <div className="flex flex-col gap-3 px-4 py-4 sm:px-8">
      <div className="flex flex-wrap items-center gap-5">
        <Link href={blogPostRoute(post.id)} className={LINK}>
          Back to the editor
        </Link>
        <Link
          href={here("desktop")}
          aria-current={!phone}
          className={cn(LINK, !phone && "underline")}
        >
          Desktop
        </Link>
        <Link href={here("phone")} aria-current={phone} className={cn(LINK, phone && "underline")}>
          Phone
        </Link>
        <span className="paragraph-sm text-muted-foreground">
          {old ? "An older version from the history" : "The saved version"}
        </span>
      </div>
      <iframe
        title="Article preview"
        src={`/admin/blog-preview/${post.id}${old ? `?version=${encodeURIComponent(old)}` : ""}`}
        className={cn(
          "mx-auto h-[75svh] rounded-lg border border-border bg-white",
          phone ? "w-97.5 max-w-full" : "w-full",
        )}
      />
    </div>
  )
}
