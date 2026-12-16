import type { NextRequest } from "next/server"

import { CONF_EDITION } from "@/config/conf"
import { requireStaff } from "@/lib/auth/session"
import { exportParticipants } from "@/lib/conf/list"
import { parseConfParams } from "@/lib/conf/list-params"
import { toCsv } from "@/lib/csv"
import { formatClubTime } from "@/lib/dates"

/**
 * The MC Conf participants as a CSV file (the search and badge filter of the URL, every page):
 * the list to check people against at the entrance.
 */
export async function GET(request: NextRequest) {
  await requireStaff({ permissions: { conf: ["manage"] } })

  const params = parseConfParams(Object.fromEntries(request.nextUrl.searchParams))
  const participants = await exportParticipants(params)
  const date = (value: Date | null | undefined) =>
    value ? formatClubTime(new Date(value), "yyyy-MM-dd HH:mm") : ""

  const header = [
    "First name",
    "Last name",
    "Email",
    "Phone",
    "Organization",
    "Role",
    "Badge",
    "LinkedIn",
    "GitHub",
    "Shares email",
    "Shares phone",
    "Registered at",
    "Badge email sent at",
  ]
  const rows = participants.map((participant) => [
    participant.firstName,
    participant.lastName,
    participant.email,
    participant.phone,
    participant.organization,
    participant.role,
    participant.badge === "vip" ? "VIP" : "Attendee",
    participant.linkedin && `https://www.linkedin.com/in/${participant.linkedin}`,
    participant.github && `https://github.com/${participant.github}`,
    participant.showEmail ? "Yes" : "No",
    participant.showPhone ? "Yes" : "No",
    date(participant.confirmedAt),
    date(participant.badgeEmail?.sentAt),
  ])

  const filename = `mc-conf-${CONF_EDITION}-${params.badge ?? "all"}-${formatClubTime(new Date(), "yyyy-MM-dd")}.csv`
  return new Response(toCsv(header, rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
}
