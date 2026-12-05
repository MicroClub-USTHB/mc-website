import { readingMinutes, type Block } from "@/lib/blog/schema"
import { formatClubTime } from "@/lib/dates"

export function PostMeta({
  post,
}: {
  post: { authorName: string; publishedAt?: Date; blocks: Block[] }
}) {
  return (
    <p className="paragraph-sm text-muted-foreground">
      {post.authorName && <>{post.authorName} · </>}
      {post.publishedAt && (
        <>
          <time dateTime={post.publishedAt.toISOString()}>
            {formatClubTime(post.publishedAt, "d MMMM yyyy")}
          </time>{" "}
          ·{" "}
        </>
      )}
      {readingMinutes(post.blocks)} min read
    </p>
  )
}
