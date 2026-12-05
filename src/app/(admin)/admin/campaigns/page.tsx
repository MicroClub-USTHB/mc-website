import type { Metadata } from "next"

import { AutoRefresh } from "@/components/admin/newsletter/auto-refresh"
import { CampaignActions } from "@/components/admin/newsletter/campaign-actions"
import { McBadge } from "@/components/ui/mc-badge"
import { requireStaff } from "@/lib/auth/session"
import { formatClubTime } from "@/lib/dates"
import { isWorkerAlive, listCampaigns } from "@/lib/newsletter/campaigns"

export const metadata: Metadata = { title: "Sent newsletters" }

export default async function CampaignsPage() {
  await requireStaff({ permissions: { newsletter: ["manage"] } })
  const [campaigns, alive] = await Promise.all([listCampaigns(), isWorkerAlive()])

  return (
    <div className="mx-auto flex w-full max-w-site flex-col gap-6 px-4 py-12 sm:px-8">
      {campaigns.some(({ status }) => status === "sending" || status === "scheduled") && (
        <AutoRefresh />
      )}
      <div className="flex flex-col gap-2">
        <h1 className="header-md font-heading text-foreground">Sent newsletters</h1>
        <p className="paragraph-md text-muted-foreground">
          Emails leave slowly, to keep the mail server trusted. The progress updates on its own.
        </p>
        {!alive && (
          <p role="alert" className="paragraph-sm text-destructive">
            The sending worker is not running: queued emails are waiting.
          </p>
        )}
      </div>
      {campaigns.length === 0 ? (
        <p className="paragraph-md text-muted-foreground">Nothing sent yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {campaigns.map((campaign) => (
            <li
              key={campaign.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="paragraph-md font-medium text-card-foreground">
                  {campaign.subject}
                </span>
                <McBadge variant="secondary">{campaign.status}</McBadge>
              </div>
              <progress
                aria-label={`Progress of ${campaign.subject}`}
                value={campaign.total - campaign.waiting}
                max={campaign.total || 1}
                className="h-2 w-full accent-primary"
              />
              <p className="paragraph-sm text-muted-foreground">
                {campaign.sent} sent · {campaign.waiting} waiting · {campaign.failed} failed ·{" "}
                {campaign.skipped} skipped · {campaign.createdBy},{" "}
                {formatClubTime(campaign.createdAt, "d MMM yyyy, HH:mm")}
                {campaign.scheduledAt &&
                  ` · starts ${formatClubTime(campaign.scheduledAt, "d MMM yyyy, HH:mm")}`}
              </p>
              {campaign.failures.length > 0 && (
                <details className="paragraph-sm">
                  <summary className="cursor-pointer text-destructive">Failed addresses</summary>
                  <ul className="mt-2 space-y-1 text-muted-foreground">
                    {campaign.failures.map((failure) => (
                      <li key={failure.email}>
                        {failure.email}: {failure.error}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              <CampaignActions id={campaign.id} status={campaign.status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
