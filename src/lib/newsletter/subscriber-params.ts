import { SUBSCRIBER_SOURCES, SUBSCRIBER_STATUSES } from "@/lib/newsletter/schema"

/** State of the subscribers list, kept in the URL. */
export type SubscriberParams = {
  q: string
  source?: (typeof SUBSCRIBER_SOURCES)[number]
  status?: (typeof SUBSCRIBER_STATUSES)[number]
  page: number
}

type Query = Record<string, string | string[] | undefined>

function oneOf<T extends string>(values: readonly T[], value: unknown) {
  return values.find((candidate) => candidate === value)
}

export function parseSubscriberParams(query: Query): SubscriberParams {
  const page = Number(query.page)
  return {
    q: typeof query.q === "string" ? query.q.trim().slice(0, 254) : "",
    source: oneOf(SUBSCRIBER_SOURCES, query.source),
    status: oneOf(SUBSCRIBER_STATUSES, query.status),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

/** `?...` of a list state, empty for the default one. */
export function subscriberQuery({ q, source, status, page }: SubscriberParams) {
  const query = new URLSearchParams()
  if (q) query.set("q", q)
  if (source) query.set("source", source)
  if (status) query.set("status", status)
  if (page > 1) query.set("page", String(page))
  const text = query.toString()
  return text ? `?${text}` : ""
}
