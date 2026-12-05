import "server-only"

import { parseMediumFeed } from "@/lib/blog/medium"

/** The club's Medium account. Its feed carries the full text of the 10 latest articles. */
const FEED_URL = "https://medium.com/feed/@microclub_usthb"

export async function fetchMediumArticles() {
  const response = await fetch(FEED_URL, { cache: "no-store", signal: AbortSignal.timeout(20_000) })
  if (!response.ok) throw new Error(`Medium answered ${response.status}`)
  return parseMediumFeed(await response.text())
}
