import type { Metadata } from "next"
import { TitleWithCount } from "@/components/admin/table-count"
import { CrownIcon } from "lucide-react"

import { cancelGuestInvite, resendGuestInvite, sendGuestBadgeNow } from "@/actions/admin/conf"
import { ConfActionButton } from "@/components/admin/conf/conf-action-button"
import { ConfHeader } from "@/components/admin/conf/conf-header"
import { InviteGuestDialog } from "@/components/admin/conf/invite-guest-dialog"
import { McBadge } from "@/components/ui/mc-badge"
import {
  McDataTableCard,
  McDataTableEmpty,
  McDataTableHeader,
  McTable,
  McTableBody,
  McTableCell,
  McTableHead,
  McTableHeader,
  McTableRow,
} from "@/components/ui/mc-data-table"
import { adminRoutes } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { confOverview, listGuests, type ConfGuestRow } from "@/lib/conf/list"
import { formatClubTime } from "@/lib/dates"

export const metadata: Metadata = { title: "MC Conf VIP guests" }

const STATUS: Record<
  ConfGuestRow["status"],
  { label: string; variant: "info" | "warning" | "success" }
> = {
  invited: { label: "Invited", variant: "info" },
  expired: { label: "Link expired", variant: "warning" },
  confirmed: { label: "Confirmed", variant: "success" },
}

/**
 * VIPs (speakers and guests): invited by the team, never through the public form. Each one
 * confirms from their private link, or the team sends their badge directly.
 */
export default async function ConfGuestsPage() {
  await requireStaff({ permissions: { conf: ["manage"] } })
  const [guests, overview] = await Promise.all([listGuests(), confOverview()])

  return (
    <div className="mx-auto flex w-full max-w-site flex-col gap-6 px-4 py-12 sm:px-8">
      <ConfHeader current={adminRoutes.confGuests} overview={overview} />

      <McDataTableCard>
        <McDataTableHeader
          title={<TitleWithCount title="VIP guests" count={guests.length} />}

          description="Confirmed VIPs also appear in the participants list and its export."
          actions={<InviteGuestDialog />}
        />
        {guests.length > 0 ? (
          <McTable>
            <McTableHeader>
              <McTableRow>
                <McTableHead>Guest</McTableHead>
                <McTableHead>Organization</McTableHead>
                <McTableHead>Status</McTableHead>
                <McTableHead>Invited</McTableHead>
                <McTableHead>
                  <span className="sr-only">Actions</span>
                </McTableHead>
              </McTableRow>
            </McTableHeader>
            <McTableBody>
              {guests.map((guest) => (
                <McTableRow key={guest.id}>
                  <McTableCell>
                    <div className="flex max-w-72 min-w-48 flex-col">
                      <span className="truncate font-medium text-foreground">
                        {guest.firstName} {guest.lastName}
                      </span>
                      <span className="truncate text-muted-foreground">{guest.email}</span>
                    </div>
                  </McTableCell>
                  <McTableCell>
                    <div className="flex max-w-64 flex-col">
                      <span className="truncate text-foreground">{guest.organization}</span>
                      <span className="truncate text-muted-foreground">{guest.role}</span>
                    </div>
                  </McTableCell>
                  <McTableCell>
                    <McBadge variant={STATUS[guest.status].variant}>
                      {STATUS[guest.status].label}
                    </McBadge>
                  </McTableCell>
                  <McTableCell className="whitespace-nowrap text-muted-foreground">
                    {guest.invitedAt
                      ? `${formatClubTime(guest.invitedAt, "d MMM")}${guest.invitedBy ? ` by ${guest.invitedBy}` : ""}`
                      : "—"}
                  </McTableCell>
                  <McTableCell>
                    {guest.status !== "confirmed" && (
                      <div className="flex justify-end gap-2">
                        <ConfActionButton
                          label="Resend invitation"
                          action={resendGuestInvite.bind(null, guest.id)}
                        />
                        <ConfActionButton
                          label="Send badge now"
                          variant="primary"
                          confirm={`Send ${guest.firstName}'s VIP badge now, with the details you entered? Their invitation link will stop working.`}
                          action={sendGuestBadgeNow.bind(null, guest.id)}
                        />
                        <ConfActionButton
                          label="Cancel"
                          variant="tertiary"
                          confirm={`Cancel ${guest.firstName}'s invitation? Their link stops working and they are removed.`}
                          action={cancelGuestInvite.bind(null, guest.id)}
                        />
                      </div>
                    )}
                  </McTableCell>
                </McTableRow>
              ))}
            </McTableBody>
          </McTable>
        ) : (
          <McDataTableEmpty
            icon={<CrownIcon />}
            title="No VIP invited yet"
            description="Invite speakers and guests: they confirm their details and get a VIP badge."
          />
        )}
      </McDataTableCard>
    </div>
  )
}
