/** Where a subscriber's address came from. */
export const SUBSCRIBER_SOURCES = ["footer", "popup", "contact", "google"] as const
export type SubscriberSource = (typeof SUBSCRIBER_SOURCES)[number]

export const SUBSCRIBER_STATUSES = ["subscribed", "unsubscribed"] as const

export const EMAIL_LIMIT = 254

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** The form an address is stored in, so one person is one subscriber. */
export function normalizeEmail(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : ""
}

/** Shared by the form (instant feedback) and the Server Action (the source of truth). */
export function validateEmail(email: string) {
  if (!email) return "Please enter your email."
  if (email.length > EMAIL_LIMIT || !EMAIL_PATTERN.test(email))
    return "Please enter a valid email address."
}
