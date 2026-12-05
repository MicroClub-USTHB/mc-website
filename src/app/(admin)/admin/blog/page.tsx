import type { Metadata } from "next"
import Link from "next/link"

import { newPost } from "@/actions/admin/blog"
import { AiArticleForm } from "@/components/admin/blog/ai-article-form"
import { CopyPictures } from "@/components/admin/blog/copy-pictures"
import { MediumImport } from "@/components/admin/blog/medium-import"
import { McBadge } from "@/components/ui/mc-badge"
import { McButton } from "@/components/ui/mc-button"
import { McInput } from "@/components/ui/mc-input"
import { adminRoutes, blogPostRoute } from "@/config/admin"
import { aiMode } from "@/lib/ai"
import { requireStaff } from "@/lib/auth/session"
import { listPosts } from "@/lib/blog/store"
import { formatClubTime } from "@/lib/dates"
import { imageUploadsEnabled } from "@/lib/media/cloudinary-images"

export const metadata: Metadata = { title: "Blog" }

const FILTERS = {
  all: "All",
  published: "Published",
  draft: "Drafts",
  changes: "Unpublished changes",
} as const

type Filter = keyof typeof FILTERS

export default async function AdminBlogPage({ searchParams }: PageProps<"/admin/blog">) {
  await requireStaff({ permissions: { blog: ["manage"] } })
  const query = await searchParams
  const search = typeof query.q === "string" ? query.q.trim().toLowerCase() : ""
  const filter: Filter =
    typeof query.show === "string" && query.show in FILTERS ? (query.show as Filter) : "all"
  const all = await listPosts()
  const posts = all.filter(
    (post) =>
      post.title.toLowerCase().includes(search) &&
      (filter === "all" || (filter === "changes" ? Boolean(post.pending) : post.status === filter)),
  )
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
      <form action={adminRoutes.blog} className="flex flex-wrap items-center gap-3">
        <McInput
          className="min-w-60 flex-1"
          name="q"
          aria-label="Search by title"
          placeholder="Search by title"
          defaultValue={search}
        />
        <input type="hidden" name="show" value={filter} />
        <McButton type="submit" variant="secondary">
          Search
        </McButton>
      </form>
      <nav aria-label="Filter articles" className="flex flex-wrap gap-4">
        {Object.entries(FILTERS).map(([key, label]) => (
          <Link
            key={key}
            href={`${adminRoutes.blog}?${new URLSearchParams({ show: key, ...(search && { q: search }) })}`}
            aria-current={key === filter ? "page" : undefined}
            className={`paragraph-sm font-medium underline-offset-8 ${key === filter ? "text-primary underline" : "text-muted-foreground hover:text-foreground"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {posts.length === 0 ? (
        <p className="paragraph-md text-muted-foreground">
          {all.length === 0
            ? "No article yet: write one, draft it with AI or import from Medium."
            : "No article matches."}
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {posts.map((post) => (
            <li key={post.id}>
              <Link
                href={blogPostRoute(post.id)}
                prefetch={false}
                className="flex flex-wrap items-center gap-3 px-4 py-3 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring"
              >
                <span className="h-12 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                  {post.coverUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- any address the editor gives
                    <img
                      src={post.coverUrl}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  )}
                </span>
                <span className="min-w-60 flex-1 paragraph-md font-medium text-card-foreground">
                  {post.title}
                </span>
                <McBadge variant="secondary">{post.status}</McBadge>
                {post.pending && <McBadge variant="secondary">changes</McBadge>}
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
