/** Where a subscriber's address came from. */
export const SUBSCRIBER_SOURCES = ["footer", "popup", "contact", "google", "import"] as const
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

export const IMPORT_LIMIT = 20_000

/** Every address in a CSV or a plain list, once each. Other cells are ignored. */
export function parseEmailList(text: string) {
  const cells = text.split(/[\s,;"'<>]+/).map(normalizeEmail)
  return [...new Set(cells.filter((cell) => cell.includes("@") && !validateEmail(cell)))]
}
