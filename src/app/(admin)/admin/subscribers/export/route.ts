import type { NextRequest } from "next/server"

import { requireStaff } from "@/lib/auth/session"
import { toCsv } from "@/lib/csv"
import { formatClubTime } from "@/lib/dates"
import { parseSubscriberParams } from "@/lib/newsletter/subscriber-params"
import { exportSubscribers } from "@/lib/newsletter/subscribers"

/** The subscribers list as a CSV file: the search and filters of the URL, every page. */
export async function GET(request: NextRequest) {
  await requireStaff({ permissions: { newsletter: ["manage"] } })
  const params = parseSubscriberParams(Object.fromEntries(request.nextUrl.searchParams))
  const subscribers = await exportSubscribers(params)
  const rows = subscribers.map((subscriber) => [
    subscriber.email,
    subscriber.source,
    subscriber.status,
    formatClubTime(subscriber.createdAt, "yyyy-MM-dd HH:mm"),
  ])
  const filename = `subscribers-${formatClubTime(new Date(), "yyyy-MM-dd")}.csv`
  return new Response(toCsv(["Email", "Source", "Status", "Subscribed at"], rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
}
