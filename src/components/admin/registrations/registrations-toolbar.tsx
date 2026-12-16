import Form from "next/form"
import { OUTLINE_BUTTON } from "@/components/admin/button-styles"
import Link from "next/link"
import { SearchIcon, XIcon } from "lucide-react"

import { SearchShortcut } from "@/components/admin/registrations/search-shortcut"
import { Kbd } from "@/components/admin/shortcuts/kbd"
import { McButton } from "@/components/ui/mc-button"
import { McInput } from "@/components/ui/mc-input"
import { adminRoutes } from "@/config/admin"
import {
  DEFAULT_LIST_PARAMS,
  listQuery,
  type RegistrationListParams,
} from "@/lib/registrations/list-params"
import {
  REGISTRATION_FILTERS,
  REGISTRATION_FILTER_LABELS,
  type RegistrationFilter,
} from "@/lib/registrations/status"
import { cn } from "@/lib/utils"

type StatusCounts = Record<RegistrationFilter | "all", number>

/** The search field, focused with `/`. */
const SEARCH_ID = "registrations-search"

/**
 * Search (submitted with Enter, back to page 1) and the status filter with its counts ("2nd
 * Review" is the pending applications one HR member reviewed, also counted in Pending). Plain
 * links and a GET form: the server renders every state from the URL. `/` focuses the search.
 */
export function RegistrationsToolbar({
  params,
  counts,
}: {
  params: RegistrationListParams
  counts: StatusCounts
}) {
  const filters: { status: RegistrationFilter | null; label: string; count: number }[] = [
    { status: null, label: "All", count: counts.all },
    ...REGISTRATION_FILTERS.map((status) => ({
      status,
      label: REGISTRATION_FILTER_LABELS[status],
      count: counts[status],
    })),
  ]
  const keepSort =
    params.sort !== DEFAULT_LIST_PARAMS.sort || params.order !== DEFAULT_LIST_PARAMS.order

  return (
    <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {filters.map((filter) => {
          const active = params.status === filter.status
          return (
            <Link
              key={filter.label}
              href={`${adminRoutes.registrations}${listQuery(params, { status: filter.status, page: 1 })}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 paragraph-sm font-medium transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {filter.label}
              <span className="font-normal tabular-nums opacity-70">{filter.count}</span>
            </Link>
          )
        })}
      </nav>

      <Form
        action={adminRoutes.registrations}
        className="flex w-full gap-2 lg:max-w-md"
        key={params.q}
      >
        {params.status && <input type="hidden" name="status" value={params.status} />}
        {keepSort && (
          <>
            <input type="hidden" name="sort" value={params.sort} />
            <input type="hidden" name="order" value={params.order} />
          </>
        )}
        <SearchShortcut inputId={SEARCH_ID} />
        <McInput
          id={SEARCH_ID}
          type="search"
          name="q"
          aria-keyshortcuts="/"
          defaultValue={params.q}
          placeholder="Name, email or Discord"
          aria-label="Search registrations"
          className="flex-1"
          addonStart={<SearchIcon className="size-4" />}
          addonEnd={
            params.q ? (
              <Link
                href={`${adminRoutes.registrations}${listQuery(params, { q: "", page: 1 })}`}
                aria-label="Clear the search"
                className="text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-4" />
              </Link>
            ) : (
              <Kbd className="hidden sm:inline-flex">/</Kbd>
            )
          }
        />
        <McButton type="submit" variant="tertiary" className={OUTLINE_BUTTON}>
          Search
        </McButton>
      </Form>
    </div>
  )
}
