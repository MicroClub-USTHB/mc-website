import { ArticleBody } from "@/components/blog/article-body"
import { PostMeta } from "@/components/blog/post-meta"
import { Reveal } from "@/components/blog/reveal"
import { safeUrl } from "@/lib/blog/schema"
import type { Post } from "@/lib/blog/store"

/** An article's page: title, details and body. Also the admin preview. */
export function Article({ post }: { post: Post }) {
  const cover = safeUrl(post.coverUrl, ["https:"])
  // Imported articles open with their cover picture: not shown twice.
  const repeated = post.blocks.some((block) => block.props.url === cover)

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <Reveal className="flex flex-col gap-4">
        {post.tags.length > 0 && (
          <p className="paragraph-sm font-medium text-primary uppercase">{post.tags.join(" · ")}</p>
        )}
        <h1 className="header-md font-heading font-semibold text-primary sm:header-lg">
          {post.title}
        </h1>
        <PostMeta post={post} />
      </Reveal>
      {cover && !repeated && (
        // eslint-disable-next-line @next/next/no-img-element -- any address the editor gives
        <img src={cover} alt="" className="w-full rounded-lg" />
      )}
      <ArticleBody blocks={post.blocks} />
    </article>
  )
}
