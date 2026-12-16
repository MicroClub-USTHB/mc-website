/**
 * Opening windows (`opensAt` / `closesAt`, ISO 8601 dates with their offset, or `null`) shared by
 * the club registrations and MC Conf: parsing, checked when the module loads so `next build` fails
 * on a misread date, and the phase at a given time.
 */
export type OpeningWindow = { opensAt: string | null; closesAt: string | null }

/**
 * Where a window stands at `now` (ms): `upcoming` and `open` carry the time their countdown runs
 * to (`null`: open with no end).
 */
export type WindowPhase =
  | { status: "closed" }
  | { status: "upcoming"; until: number }
  | { status: "open"; until: number | null }

/** `2026-11-10T09:00:00+01:00`: a date, a time and an explicit offset (`Z` or `±hh:mm`). */
const ISO_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/

/**
 * Reads one date of the window named `label`, throwing on a value that would be misread: no offset
 * (read in the server's timezone), a date alone (midnight UTC) or an impossible date (`NaN`, which
 * would leave the window open).
 */
export function parseOpeningDate(label: string, name: string, value: string | null) {
  if (value === null) return null
  const time = Date.parse(value)
  if (!ISO_WITH_OFFSET.test(value) || Number.isNaN(time)) {
    throw new Error(
      `${label}.${name} must be a date with its offset, like "2026-11-10T09:00:00+01:00" (got "${value}")`,
    )
  }
  return time
}

/** Both dates of the window, checked: `opensAt` must come before `closesAt`. */
export function parseOpeningWindow(label: string, window: OpeningWindow) {
  const opens = parseOpeningDate(label, "opensAt", window.opensAt)
  const closes = parseOpeningDate(label, "closesAt", window.closesAt)
  if (opens !== null && closes !== null && opens >= closes) {
    throw new Error(`${label}.opensAt must be before closesAt`)
  }
  return { opensAt: opens, closesAt: closes }
}

/** The phase of a parsed window at `now` (ms): closed when it has no date at all. */
export function windowPhase(
  { opensAt, closesAt }: { opensAt: number | null; closesAt: number | null },
  now: number,
): WindowPhase {
  if (opensAt === null && closesAt === null) return { status: "closed" }
  if (opensAt !== null && now < opensAt) return { status: "upcoming", until: opensAt }
  if (closesAt !== null && now >= closesAt) return { status: "closed" }
  return { status: "open", until: closesAt }
}
