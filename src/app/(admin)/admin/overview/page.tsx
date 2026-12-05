import type { Metadata } from "next"
import Link from "next/link"

import { newPost } from "@/actions/admin/blog"
import { McButton } from "@/components/ui/mc-button"
import { adminRoutes, blogPostRoute } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { listPosts } from "@/lib/blog/store"
import { formatClubTime } from "@/lib/dates"
import { isWorkerAlive, listCampaigns } from "@/lib/newsletter/campaigns"
import { countRecent, countSubscribed } from "@/lib/newsletter/subscribers"

export const metadata: Metadata = { title: "Overview" }

const CARD = "flex flex-col gap-2 rounded-lg border border-border bg-card p-5 text-card-foreground"
const LINK = "paragraph-sm font-medium text-primary underline-offset-3 hover:underline"

export default async function OverviewPage() {
  const { user } = await requireStaff({ permissions: { newsletter: ["manage"] } })
  const [subscribed, recent, campaigns, alive, posts] = await Promise.all([
    countSubscribed(),
    countRecent(30),
    listCampaigns(),
    isWorkerAlive(),
    listPosts(),
  ])
  const campaign = campaigns[0]
  const published = posts.filter((post) => post.status === "published")
  const waiting = posts.filter((post) => post.status === "draft" || post.pending)

  return (
    <div className="mx-auto flex w-full max-w-site flex-col gap-6 px-4 py-10 sm:px-8">
      <h1 className="header-md font-heading text-foreground">Hello, {user.name}</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <section className={CARD}>
          <h2 className="paragraph-sm text-muted-foreground">Subscribers</h2>
          <p className="header-md font-heading">{subscribed}</p>
          <p className="paragraph-sm text-muted-foreground">{recent} new in 30 days</p>
          <Link href={adminRoutes.subscribers} className={LINK}>
            Manage subscribers
          </Link>
        </section>
        <section className={CARD}>
          <h2 className="paragraph-sm text-muted-foreground">Last sending</h2>
          {campaign ? (
            <>
              <p className="paragraph-lg font-medium">{campaign.subject}</p>
              <p className="paragraph-sm text-muted-foreground">
                {campaign.status} · {campaign.sent} of {campaign.total} sent
              </p>
            </>
          ) : (
            <p className="paragraph-md">Nothing sent yet.</p>
          )}
          {!alive && (
            <p className="paragraph-sm text-destructive">The sending worker is not running.</p>
          )}
          <Link href={adminRoutes.newsletters} className={LINK}>
            Write a newsletter
          </Link>
        </section>
        <section className={CARD}>
          <h2 className="paragraph-sm text-muted-foreground">Blog</h2>
          <p className="header-md font-heading">{published.length}</p>
          <p className="paragraph-sm text-muted-foreground">published · {waiting.length} waiting</p>
          <form action={newPost}>
            <McButton type="submit" size="sm" className="border-0">
              New article
            </McButton>
          </form>
        </section>
      </div>
      {waiting.length > 0 && (
        <section aria-labelledby="waiting-title" className={CARD}>
          <h2 id="waiting-title" className="font-heading paragraph-lg font-semibold">
            Waiting to be published
          </h2>
          <ul className="divide-y divide-border">
            {waiting.slice(0, 6).map((post) => (
              <li key={post.id} className="flex flex-wrap justify-between gap-2 py-2">
                <Link href={blogPostRoute(post.id)} prefetch={false} className={LINK}>
                  {post.title}
                </Link>
                <span className="paragraph-sm text-muted-foreground">
                  {post.pending ? "unpublished changes" : "draft"} ·{" "}
                  {formatClubTime(post.updatedAt, "d MMM")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
