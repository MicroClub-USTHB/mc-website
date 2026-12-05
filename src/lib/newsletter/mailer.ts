import "server-only"

import nodemailer from "nodemailer"

import type { Send } from "@/lib/newsletter/delivery"

/**
 * The newsletter's SMTP server (`NEWSLETTER_SMTP_*`, see `.env.example`), or `null` when none is
 * configured. Any SMTP server works; each email carries one-click unsubscribe headers (RFC 8058).
 */
export function smtpSender(from: string): Send | null {
  const host = process.env.NEWSLETTER_SMTP_HOST
  if (!host) return null
  const port = Number(process.env.NEWSLETTER_SMTP_PORT || 587)
  const user = process.env.NEWSLETTER_SMTP_USER
  const pass = process.env.NEWSLETTER_SMTP_PASSWORD
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    ...(user && pass && { auth: { user, pass } }),
    // A server on the same private network usually has a self-signed certificate.
    ...(process.env.NEWSLETTER_SMTP_ALLOW_SELF_SIGNED === "true" && {
      tls: { rejectUnauthorized: false },
    }),
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  })
  return async ({ unsubscribe, ...message }) => {
    // The seed scripts' fake addresses never reach a real server.
    if (message.to.endsWith("@seed.test")) return
    const bounce = process.env.NEWSLETTER_BOUNCE_ADDRESS
    await transport.sendMail({
      from,
      ...message,
      // Where delivery reports come back (see `bounces.ts`).
      ...(bounce && { envelope: { from: bounce, to: message.to } }),
      headers: {
        "List-Unsubscribe": `<${unsubscribe}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    })
  }
}
