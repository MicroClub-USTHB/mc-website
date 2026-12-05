import type { Metadata } from "next"
import Link from "next/link"

import { newPost } from "@/actions/admin/blog"
import { AiArticleForm } from "@/components/admin/blog/ai-article-form"
import { CopyPictures } from "@/components/admin/blog/copy-pictures"
import { MediumImport } from "@/components/admin/blog/medium-import"
import { McBadge } from "@/components/ui/mc-badge"
import { McButton } from "@/components/ui/mc-button"
import { blogPostRoute } from "@/config/admin"
import { aiMode } from "@/lib/ai"
import { requireStaff } from "@/lib/auth/session"
import { listPosts } from "@/lib/blog/store"
import { formatClubTime } from "@/lib/dates"
import { imageUploadsEnabled } from "@/lib/media/cloudinary-images"

export const metadata: Metadata = { title: "Blog" }

export default async function AdminBlogPage() {
  await requireStaff({ permissions: { blog: ["manage"] } })
  const posts = await listPosts()
  const ai = aiMode()

  return (
    <div className="mx-auto flex w-full max-w-site flex-col gap-6 px-4 py-12 sm:px-8">
      <div className="flex flex-col gap-2">
        <h1 className="header-md font-heading text-foreground">Blog</h1>
        <p className="paragraph-md text-muted-foreground">
          Write articles block by block. Drafts stay private until you publish them.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <form action={newPost}>
          <McButton type="submit" className="border-0">
            New article
          </McButton>
        </form>
        <MediumImport />
        {imageUploadsEnabled() && <CopyPictures />}
      </div>
      {ai !== "off" && <AiArticleForm mock={ai === "mock"} />}
      {posts.length === 0 ? (
        <p className="paragraph-md text-muted-foreground">No article yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {posts.map((post) => (
            <li key={post.id}>
              <Link
                href={blogPostRoute(post.id)}
                prefetch={false}
                className="flex flex-wrap items-center gap-3 px-4 py-3 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring"
              >
                <span className="min-w-60 flex-1 paragraph-md font-medium text-card-foreground">
                  {post.title}
                </span>
                <McBadge variant="secondary">{post.status}</McBadge>
                <span className="paragraph-sm text-muted-foreground">
                  {formatClubTime(post.publishedAt ?? post.updatedAt, "d MMM yyyy")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
