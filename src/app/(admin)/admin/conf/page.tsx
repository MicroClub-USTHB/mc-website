import type { Metadata } from "next"
import { OUTLINE_BUTTON } from "@/components/admin/button-styles"
import { TitleWithCount } from "@/components/admin/table-count"
import Form from "next/form"
import Link from "next/link"
import { redirect } from "next/navigation"
import { DownloadIcon, SearchIcon, SearchXIcon, UsersIcon } from "lucide-react"

import { resendParticipantBadge } from "@/actions/admin/conf"
import { BadgeType } from "@/components/admin/conf/badge-type"
import { ConfActionButton } from "@/components/admin/conf/conf-action-button"
import { ConfHeader } from "@/components/admin/conf/conf-header"
import { ListPagination } from "@/components/admin/registrations/list-pagination"
import { McBadge } from "@/components/ui/mc-badge"
import { McButton } from "@/components/ui/mc-button"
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
import { McInput } from "@/components/ui/mc-input"
import { adminRoutes } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { confOverview, listParticipants } from "@/lib/conf/list"
import { confQuery, parseConfParams } from "@/lib/conf/list-params"
import { formatClubTime } from "@/lib/dates"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "MC Conf" }

const FILTERS = [
  { badge: null, label: "All" },
  { badge: "attendee", label: "Attendees" },
  { badge: "vip", label: "VIPs" },
] as const

/** Everyone registered for MC Conf (confirmed VIPs included), searched and paged from the URL. */
export default async function ConfParticipantsPage({ searchParams }: PageProps<"/admin/conf">) {
  await requireStaff({ permissions: { conf: ["manage"] } })

  const params = parseConfParams(await searchParams)
  const [page, overview] = await Promise.all([listParticipants(params), confOverview()])
  if (page.page !== params.page)
    redirect(`${adminRoutes.conf}${confQuery(params, { page: page.page })}`)
  const filtered = Boolean(params.q || params.badge)

  return (
    <div className="mx-auto flex w-full max-w-site flex-col gap-6 px-4 py-12 sm:px-8">
      <ConfHeader current={adminRoutes.conf} overview={overview} />

      <McDataTableCard>
        <McDataTableHeader
          title={<TitleWithCount title="Participants" count={page.total} />}

          description="Search with Enter. The export follows the search and the filter."
          actions={
            <McButton
              variant="tertiary"
              className={OUTLINE_BUTTON}
              size="sm"
              icon="leading"
              iconDefinition={<DownloadIcon className="size-4" />}
              nativeButton={false}
              render={<a href={`${adminRoutes.conf}/export${confQuery(params, { page: 1 })}`} />}
            >
              Export CSV
            </McButton>
          }
        />
        <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-1">
            {FILTERS.map((filter) => (
              <Link
                key={filter.label}
                href={`${adminRoutes.conf}${confQuery(params, { badge: filter.badge, page: 1 })}`}
                aria-current={params.badge === filter.badge ? "true" : undefined}
                className={cn(
                  "rounded-md px-3 py-1.5 paragraph-sm font-medium outline-none focus-visible:ring-4 focus-visible:ring-ring",
                  params.badge === filter.badge
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {filter.label}
              </Link>
            ))}
          </div>
          <Form action={adminRoutes.conf} className="flex w-full gap-2 lg:max-w-md" key={params.q}>
            {params.badge && <input type="hidden" name="badge" value={params.badge} />}
            <McInput
              type="search"
              name="q"
              defaultValue={params.q}
              placeholder="Name, email or organization"
              aria-label="Search participants"
              addonStart={<SearchIcon className="size-4 text-muted-foreground" aria-hidden />}
              className="flex-1"
            />
          </Form>
        </div>

        {page.rows.length > 0 ? (
          <>
            <McTable>
              <McTableHeader>
                <McTableRow>
                  <McTableHead>Participant</McTableHead>
                  <McTableHead>Organization</McTableHead>
                  <McTableHead>Badge</McTableHead>
                  <McTableHead>Badge email</McTableHead>
                  <McTableHead>Registered</McTableHead>
                  <McTableHead>
                    <span className="sr-only">Actions</span>
                  </McTableHead>
                </McTableRow>
              </McTableHeader>
              <McTableBody>
                {page.rows.map((row) => (
                  <McTableRow key={row.id}>
                    <McTableCell>
                      <div className="flex max-w-72 min-w-48 flex-col">
                        <span className="truncate font-medium text-foreground">
                          {row.firstName} {row.lastName}
                        </span>
                        <span className="truncate text-muted-foreground">{row.email}</span>
                      </div>
                    </McTableCell>
                    <McTableCell>
                      <div className="flex max-w-64 flex-col">
                        <span className="truncate text-foreground">{row.organization}</span>
                        <span className="truncate text-muted-foreground">{row.role}</span>
                      </div>
                    </McTableCell>
                    <McTableCell>
                      <BadgeType badge={row.badge} />
                    </McTableCell>
                    <McTableCell>
                      {row.emailed ? (
                        <McBadge variant="success">Sent</McBadge>
                      ) : (
                        <McBadge variant="warning">Not sent</McBadge>
                      )}
                    </McTableCell>
                    <McTableCell className="whitespace-nowrap text-muted-foreground tabular-nums">
                      {formatClubTime(row.confirmedAt, "d MMM, HH:mm")}
                    </McTableCell>
                    <McTableCell className="text-right">
                      <ConfActionButton
                        label="Resend badge"
                        action={resendParticipantBadge.bind(null, row.id)}
                      />
                    </McTableCell>
                  </McTableRow>
                ))}
              </McTableBody>
            </McTable>
            <ListPagination
              page={page.page}
              pageCount={page.pageCount}
              total={page.total}
              href={(target) => `${adminRoutes.conf}${confQuery(params, { page: target })}`}
            />
          </>
        ) : filtered ? (
          <McDataTableEmpty
            icon={<SearchXIcon />}
            title="No participant matches"
            description="Check the spelling, or try another filter."
          />
        ) : (
          <McDataTableEmpty
            icon={<UsersIcon />}
            title="Nobody registered yet"
            description="Participants appear here as soon as they register or a VIP confirms."
          />
        )}
      </McDataTableCard>
    </div>
  )
}
