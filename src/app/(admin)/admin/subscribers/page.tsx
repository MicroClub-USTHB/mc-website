import type { Metadata } from "next"
import Link from "next/link"

import { BulkRemove } from "@/components/admin/newsletter/bulk-remove"
import { ImportForm } from "@/components/admin/newsletter/import-form"
import { RemoveSubscriber } from "@/components/admin/newsletter/remove-subscriber"
import { McButton } from "@/components/ui/mc-button"
import { McInput } from "@/components/ui/mc-input"
import { adminRoutes } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { formatClubTime } from "@/lib/dates"
import { SUBSCRIBER_SOURCES, SUBSCRIBER_STATUSES } from "@/lib/newsletter/schema"
import { parseSubscriberParams, subscriberQuery } from "@/lib/newsletter/subscriber-params"
import { listSubscribers } from "@/lib/newsletter/subscribers"

export const metadata: Metadata = { title: "Subscribers" }

const SELECT =
  "h-10.5 rounded-lg border border-border bg-input px-3 paragraph-sm text-foreground outline-none focus-visible:ring-4 focus-visible:ring-ring"

const LINK = "paragraph-sm font-medium text-primary underline-offset-3 hover:underline"

export default async function SubscribersPage({ searchParams }: PageProps<"/admin/subscribers">) {
  await requireStaff({ permissions: { newsletter: ["manage"] } })
  const params = parseSubscriberParams(await searchParams)
  const { rows, total, subscribed, pages } = await listSubscribers(params)
  const pageHref = (page: number) =>
    `${adminRoutes.subscribers}${subscriberQuery({ ...params, page })}`

  return (
    <div className="mx-auto flex w-full max-w-site flex-col gap-6 px-4 py-12 sm:px-8">
      <div className="flex flex-col gap-2">
        <h1 className="header-md font-heading text-foreground">Subscribers</h1>
        <p className="paragraph-md text-muted-foreground">
          {subscribed} subscribed to the newsletter.
        </p>
      </div>

      <ImportForm />

      <form className="flex flex-wrap items-center gap-3" action={adminRoutes.subscribers}>
        <McInput
          className="min-w-60 flex-1"
          aria-label="Search by email"
          name="q"
          placeholder="Search by email"
          defaultValue={params.q}
        />
        <select aria-label="Source" name="source" defaultValue={params.source} className={SELECT}>
          <option value="">All sources</option>
          {SUBSCRIBER_SOURCES.map((source) => (
            <option key={source} value={source}>
              {source}
            </option>
          ))}
        </select>
        <select aria-label="Status" name="status" defaultValue={params.status} className={SELECT}>
          <option value="">All statuses</option>
          {SUBSCRIBER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        <McButton type="submit" className="border-0">
          Search
        </McButton>
        <McButton
          variant="secondary"
          nativeButton={false}
          render={<a href={`${adminRoutes.subscribers}/export${subscriberQuery(params)}`} />}
        >
          Export CSV
        </McButton>
      </form>

      {rows.length === 0 ? (
        <p className="paragraph-md text-muted-foreground">No subscriber found.</p>
      ) : (
        <BulkRemove>
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
                <input
                  type="checkbox"
                  name="subscriber"
                  value={row.id}
                  aria-label={`Select ${row.email}`}
                  className="size-4 accent-primary"
                />
                <span className="min-w-60 flex-1 paragraph-sm font-medium text-card-foreground">
                  {row.email}
                </span>
                <span className="paragraph-sm text-muted-foreground">{row.source}</span>
                <span className="paragraph-sm text-muted-foreground">{row.status}</span>
                <span className="paragraph-sm text-muted-foreground">
                  {formatClubTime(row.createdAt, "d MMM yyyy")}
                </span>
                <RemoveSubscriber id={row.id} email={row.email} />
              </li>
            ))}
          </ul>
        </BulkRemove>
      )}

      <nav aria-label="Pages" className="flex items-center gap-4">
        {params.page > 1 && (
          <Link href={pageHref(params.page - 1)} className={LINK}>
            Previous
          </Link>
        )}
        <span className="paragraph-sm text-muted-foreground">
          Page {params.page} of {pages} · {total} found
        </span>
        {params.page < pages && (
          <Link href={pageHref(params.page + 1)} className={LINK}>
            Next
          </Link>
        )}
      </nav>
    </div>
  )
}
