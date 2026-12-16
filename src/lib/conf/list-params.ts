/**
 * State of the MC Conf participants list in the URL (`?q=&badge=&page=`), shared by the page, its
 * links and the CSV export: search, badge filter and page, no client state.
 */
export const CONF_PER_PAGE = 20

export type ConfListParams = { q: string; badge: "attendee" | "vip" | null; page: number }

export const DEFAULT_CONF_PARAMS: ConfListParams = { q: "", badge: null, page: 1 }

type RawParams = Record<string, string | string[] | undefined>

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

export function parseConfParams(raw: RawParams): ConfListParams {
  const badge = first(raw.badge)
  const page = Number.parseInt(first(raw.page) ?? "", 10)
  return {
    q: (first(raw.q) ?? "").trim().slice(0, 100),
    badge: badge === "attendee" || badge === "vip" ? badge : null,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }
}

/** `?q=...` for `params` with `overrides`, leaving out the defaults (`""` when all are). */
export function confQuery(params: ConfListParams, overrides: Partial<ConfListParams> = {}) {
  const next = { ...params, ...overrides }
  const search = new URLSearchParams()
  if (next.q) search.set("q", next.q)
  if (next.badge) search.set("badge", next.badge)
  if (next.page > 1) search.set("page", String(next.page))
  const query = search.toString()
  return query ? `?${query}` : ""
}
