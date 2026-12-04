"use server"

import { headers } from "next/headers"

import { buildClubEmail, buildConfirmationEmail } from "@/lib/contact/email"
import { sendEmail } from "@/lib/email"
import { normalizeEmail } from "@/lib/newsletter/schema"
import { subscribe } from "@/lib/newsletter/subscribe"
import {
  HONEYPOT_FIELD,
  readContactValues,
  validateContact,
  type ContactErrors,
  type ContactValues,
} from "@/lib/contact/schema"
import { clientIp, isRateLimited } from "@/lib/rate-limit"

export type ContactState = {
  status: "idle" | "success" | "error"
  message?: string
  errors?: ContactErrors
  /** Submitted values, so the form can keep them when the submission fails. */
  values?: ContactValues
}

const RATE_LIMIT = { limit: 3, windowMs: 10 * 60 * 1000 }

const SUCCESS = "Thank you! Your message has been sent. A confirmation was sent to your email."
const SEND_ERROR = "We could not send your message. Please try again later."

/**
 * Validates the contact form, then through Resend:
 * 1. emails the submission to the club inbox (reply-to is the sender), and
 * 2. emails a confirmation with a copy of the message to the sender, and subscribes them to the
 *    newsletter (the form says so under its button).
 *
 * Spam: a filled honeypot gets a fake success (bots learn nothing), and each IP can send 3 messages
 * per 10 minutes. Needs `RESEND_API_KEY`, `CONTACT_TO_EMAIL` and `CONTACT_FROM_EMAIL`
 * (see `.env.example`). The club email decides success; the confirmation and
 * the subscription only log.
 */
export async function sendContactMessage(
  _previous: ContactState,
  formData: FormData,
): Promise<ContactState> {
  if (formData.get(HONEYPOT_FIELD)) return { status: "success", message: SUCCESS }

  const values = readContactValues(formData)
  const errors = validateContact(values)
  if (Object.keys(errors).length > 0) return { status: "error", errors, values }

  const requestHeaders = await headers()
  const ip = clientIp(requestHeaders)
  if (await isRateLimited(`contact:${ip}`, RATE_LIMIT.limit, RATE_LIMIT.windowMs)) {
    return {
      status: "error",
      message: "Too many messages sent. Please try again in a few minutes.",
      values,
    }
  }

  const to = process.env.CONTACT_TO_EMAIL
  const from = process.env.CONTACT_FROM_EMAIL
  if (!to || !from) {
    console.error("Contact form: CONTACT_TO_EMAIL or CONTACT_FROM_EMAIL is missing")
    return { status: "error", message: SEND_ERROR, values }
  }

  try {
    await sendEmail({ from, to, replyTo: values.email, ...buildClubEmail(values) })
  } catch (error) {
    console.error("Contact form: sending to the club failed", error)
    return { status: "error", message: SEND_ERROR, values }
  }

  try {
    await sendEmail({ from, to: values.email, replyTo: to, ...buildConfirmationEmail(values) })
  } catch (error) {
    console.error("Contact form: sending the confirmation failed", error)
  }

  try {
    await subscribe(normalizeEmail(values.email), "contact")
  } catch (error) {
    console.error("Contact form: subscribing to the newsletter failed", error)
  }

  return {
    status: "success",
    message: SUCCESS,
  }
}
