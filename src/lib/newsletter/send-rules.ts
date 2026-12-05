import { EMAIL_COLOR } from "@/lib/email-colors"

export const SUBJECT_LIMIT = 150
/** Tries of one address before giving up. */
export const MAX_ATTEMPTS = 3

export const CAMPAIGN_STATUSES = [
  "preparing",
  "scheduled",
  "sending",
  "paused",
  "done",
  "cancelled",
] as const
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number]
export const DELIVERY_STATUSES = ["pending", "sending", "sent", "failed", "skipped"] as const

export function parseSubject(value: unknown) {
  if (typeof value !== "string") return null
  const subject = value.replace(/\s+/g, " ").trim()
  return subject && subject.length <= SUBJECT_LIMIT ? subject : null
}

/** `[...]` placeholders of the presets still in the text. */
export function findPlaceholders(text: string) {
  return [...new Set(text.match(/\[[A-Za-z][^\][<>]{0,60}\]/g) ?? [])]
}

export function unsubscribeUrl(siteUrl: string, token: string) {
  return `${siteUrl.replace(/\/$/, "")}/unsubscribe/${encodeURIComponent(token)}`
}

/** Puts the unsubscribe line at the end of a compiled newsletter. */
export function withUnsubscribe(html: string, url: string) {
  const footer = `<p style="margin:0;padding:16px;text-align:center;font-family:Arial,sans-serif;font-size:12px;line-height:18px;color:${EMAIL_COLOR.muted}">You receive this email because you subscribed to the Micro Club newsletter. <a href="${url}" style="color:${EMAIL_COLOR.muted}">Unsubscribe</a></p>`
  const end = html.lastIndexOf("</body>")
  return end === -1 ? html + footer : html.slice(0, end) + footer + html.slice(end)
}

export type SmtpFailure = {
  code?: string
  command?: string
  responseCode?: number
  response?: string
}

/**
 * What to do with a failed send. `unreachable`: our server did not take it, try again without
 * counting. `retry`: refused for now. `failed`: refused for good, or nobody knows whether it left
 * (never risk sending twice). `no-mailbox`: the address does not exist.
 */
export function classifyFailure(error: SmtpFailure) {
  const { code, command, responseCode, response } = error
  if (code === "EAUTH" || code === "EDNS" || command === "CONN") return "unreachable"
  if (!responseCode) return "failed"
  if (responseCode < 500) return "retry"
  return /\b5\.1\.1\b/.test(response ?? "") ? "no-mailbox" : "failed"
}
