"use server"

import { headers } from "next/headers"

import { HONEYPOT_FIELD } from "@/lib/contact/schema"
import { normalizeEmail, validateEmail } from "@/lib/newsletter/schema"
import { subscribe } from "@/lib/newsletter/subscribe"
import { clientIp, isRateLimited } from "@/lib/rate-limit"

export type SubscribeState = {
  status: "idle" | "success" | "error"
  message?: string
  /** Submitted address, kept in the field when the submission fails. */
  email?: string
}

const WINDOW_MS = 10 * 60 * 1000
const EMAIL_LIMIT_PER_WINDOW = 3
/** Loose backstop: campus networks and CGNAT share one IP. */
const IP_LIMIT_PER_WINDOW = 30

const SUCCESS = "Thank you! You are subscribed to our newsletter."

/** Subscribes from the form above the footer or in the popup. A filled honeypot gets a fake success. */
export async function subscribeNewsletter(
  _previous: SubscribeState,
  formData: FormData,
): Promise<SubscribeState> {
  if (formData.get(HONEYPOT_FIELD)) return { status: "success", message: SUCCESS }

  const email = normalizeEmail(formData.get("email"))
  const invalid = validateEmail(email)
  if (invalid) return { status: "error", message: invalid, email }

  const ip = clientIp(await headers())
  if (
    (await isRateLimited(`newsletter-ip:${ip}`, IP_LIMIT_PER_WINDOW, WINDOW_MS)) ||
    (await isRateLimited(`newsletter:${email}`, EMAIL_LIMIT_PER_WINDOW, WINDOW_MS))
  ) {
    return { status: "error", message: "Too many attempts. Please try again later.", email }
  }

  try {
    await subscribe(email, formData.get("source") === "popup" ? "popup" : "footer")
  } catch (error) {
    console.error("Newsletter: subscribing failed", error)
    return {
      status: "error",
      message: "We could not subscribe you. Please try again later.",
      email,
    }
  }

  return { status: "success", message: SUCCESS }
}
