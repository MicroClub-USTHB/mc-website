import type { OpeningWindow } from "@/lib/window"

/** The MC Conf edition registrations go to: next year's reuses the same collection. */
export const CONF_EDITION = "2026"

/**
 * MC Conf registrations window, read like `REGISTRATIONS_WINDOW` (ISO 8601 dates with their
 * offset, Algeria is UTC+1, or `null`): "Coming soon" before `opensAt`, open until `closesAt`, then
 * `/mc-conf` is a 404. VIP invitation links keep working outside it.
 */
export const CONF_WINDOW: OpeningWindow = {
  opensAt: "2026-12-20T18:00:00+01:00",
  closesAt: "2026-12-28T16:00:00+01:00",
}

/**
 * End of the MC Conf period (the end of its last day): until then the site wears the conference
 * look (the reveal of the level up button, the conference logo in the hero playground, the
 * "if (mic) CONF" badge, the pixel hover and page transition of the MC Conf button).
 */
export const CONF_PERIOD_ENDS_AT = "2026-12-29T00:00:00+01:00"

/** Days a VIP invitation link stays valid. */
export const CONF_INVITE_DAYS = 14

/** When and where MC Conf takes place, for the emails. */
export const CONF_EVENT = {
  dates: "26, 27 and 28 December 2026",
  place: "Centre Culturel Mohamed Aïssa Messaoudi",
  mapUrl: "https://maps.app.goo.gl/5RsgvTVZMbYutqCX9",
} as const
