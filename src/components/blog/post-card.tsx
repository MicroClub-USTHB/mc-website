import Link from "next/link"

import { PostMeta } from "@/components/blog/post-meta"
import { safeUrl } from "@/lib/blog/schema"
import type { Post } from "@/lib/blog/store"

export function PostCard({ post }: { post: Post }) {
  const cover = safeUrl(post.coverUrl, ["https:"])

  return (
    <Link
      href={`/blogs/${post.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card text-card-foreground transition-transform duration-500 ease-out-expo outline-none hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-ring motion-reduce:transform-none"
    >
      <div className="aspect-video overflow-hidden bg-muted">
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element -- any address the editor gives
          <img
            src={cover}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-105 motion-reduce:transform-none"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        {post.tags.length > 0 && (
          <p className="paragraph-sm font-medium text-primary uppercase">{post.tags[0]}</p>
        )}
        <h2 className="header-sm font-heading font-semibold group-hover:text-primary">
          {post.title}
        </h2>
        <p className="line-clamp-3 paragraph-md text-muted-foreground">{post.excerpt}</p>
        <div className="mt-auto pt-2">
          <PostMeta post={post} />
        </div>
      </div>
    </Link>
  )
}
