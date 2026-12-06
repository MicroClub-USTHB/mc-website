"use server"

import { headers } from "next/headers"

import {
  CONF_HONEYPOT_FIELD,
  confErrors,
  confInviteSchema,
  confRegistrationSchema,
  normalizeConfDetails,
  normalizeConfValues,
  type ConfErrors,
} from "@/lib/conf/schema"
import {
  MONGO_DUPLICATE_KEY,
  confirmInvite,
  emailRegistered,
  findInvite,
  registerAttendee,
} from "@/lib/conf/store"
import { isConfOpen } from "@/lib/conf/window"
import { clientIp, isRateLimited } from "@/lib/rate-limit"

/**
 * Outcome of an MC Conf form, shared by the public registration and the VIP invitation:
 * `success` carries the badge link's token (the page offers the download) and whether the email
 * went out; `invalid` shows messages next to the fields; the rest open a feedback modal.
 */
export type ConfResult =
  | { status: "success"; badgeToken: string; emailed: boolean }
  | { status: "invalid"; errors: ConfErrors }
  | { status: "duplicate" }
  | { status: "expired" }
  | { status: "rate-limited" }
  | { status: "error" }

/** Loose per IP (campus networks and mobile carriers share one), stricter per email. */
const IP_RATE_LIMIT = { limit: 30, windowMs: 60 * 60 * 1000 }
const EMAIL_RATE_LIMIT = { limit: 5, windowMs: 60 * 60 * 1000 }

/** The form's `values` JSON, or `null` when it is not JSON (then checked by a schema). */
function readValues(formData: FormData): Record<string, unknown> | null {
  try {
    const values: unknown = JSON.parse(String(formData.get("values")))
    return values && typeof values === "object" ? (values as Record<string, unknown>) : null
  } catch {
    return null
  }
}

async function rateLimited(scope: string, email: string) {
  const ip = clientIp(await headers())
  const [byIp, byEmail] = await Promise.all([
    isRateLimited(`${scope}:${ip}`, IP_RATE_LIMIT.limit, IP_RATE_LIMIT.windowMs),
    isRateLimited(`${scope}-email:${email}`, EMAIL_RATE_LIMIT.limit, EMAIL_RATE_LIMIT.windowMs),
  ])
  return byIp || byEmail
}

/**
 * Public MC Conf registration (`values`, JSON, and the honeypot): validate, rate limit, refuse an
 * email already registered for this edition, save an attendee, send the badge. The badge type is
 * never read from the request: only an invitation makes a VIP.
 */
export async function registerConf(formData: FormData): Promise<ConfResult> {
  if (formData.get(CONF_HONEYPOT_FIELD)) {
    console.warn("MC Conf: honeypot filled, registration dropped")
    return { status: "success", badgeToken: "", emailed: true }
  }
  if (!isConfOpen()) return { status: "error" }

  const raw = readValues(formData)
  if (!raw) return { status: "error" }
  const parsed = confRegistrationSchema.safeParse(raw)
  if (!parsed.success) return { status: "invalid", errors: confErrors(parsed.error.issues) }

  const values = normalizeConfValues(parsed.data)
  if (await rateLimited("conf", values.email)) return { status: "rate-limited" }

  try {
    if (await emailRegistered(values.email)) return { status: "duplicate" }
    return { status: "success", ...(await registerAttendee(values)) }
  } catch (error) {
    if ((error as { code?: number }).code === MONGO_DUPLICATE_KEY) return { status: "duplicate" }
    console.error("MC Conf: registration failed", error)
    return { status: "error" }
  }
}

/**
 * A VIP confirms their invitation (`token`, bound by the invitation page) with their details: the
 * email stays the invited one. Works outside the public registrations window.
 */
export async function confirmConfInvite(token: string, formData: FormData): Promise<ConfResult> {
  const raw = readValues(formData)
  if (!raw) return { status: "error" }

  try {
    const guest = await findInvite(token)
    if (!guest) return { status: "expired" }
    // The email field is locked to the invited one: validate the rest against it.
    const checked = confInviteSchema.safeParse({ ...raw, email: guest.email })
    if (!checked.success) return { status: "invalid", errors: confErrors(checked.error.issues) }
    if (await rateLimited("conf-invite", guest.email)) return { status: "rate-limited" }

    const confirmed = await confirmInvite(token, normalizeConfDetails(checked.data))
    return confirmed ? { status: "success", ...confirmed } : { status: "expired" }
  } catch (error) {
    console.error("MC Conf: invitation confirmation failed", error)
    return { status: "error" }
  }
}
