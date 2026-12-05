/**
 * Sends the queued newsletters, one email at a time. Runs beside the website as its own process.
 *
 *   pnpm newsletter:worker
 *
 * `NEWSLETTER_PER_MINUTE` and `NEWSLETTER_DAILY_LIMIT` keep a new mail server's reputation safe.
 * Without `NEWSLETTER_SMTP_HOST`, and only against a LOCAL database, emails are printed instead.
 */
import { setTimeout as sleep } from "node:timers/promises"

import { processBounces } from "@/lib/newsletter/bounces"
import { deliverNext, type Send } from "@/lib/newsletter/delivery"
import { smtpSender } from "@/lib/newsletter/mailer"

import { assertLocalDatabase } from "./local-database"
import { run } from "./run"

function positive(value: string | undefined, fallback: number) {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : fallback
}

const print: Send = async ({ to, subject, unsubscribe }) => {
  console.info(`(not sent) to ${to}: ${subject} | unsubscribe: ${unsubscribe}`)
}

run(async () => {
  const perMinute = positive(process.env.NEWSLETTER_PER_MINUTE, 10)
  const dailyLimit = positive(process.env.NEWSLETTER_DAILY_LIMIT, 100)
  const siteUrl = process.env.BETTER_AUTH_URL
  const from = process.env.NEWSLETTER_FROM_EMAIL
  if (!siteUrl) throw new Error("BETTER_AUTH_URL is missing")

  let send = from ? smtpSender(from) : null
  if (!send) {
    // Printing marks emails as sent: never do that to the real list.
    assertLocalDatabase()
    send = print
    console.info("NEWSLETTER_SMTP_HOST or NEWSLETTER_FROM_EMAIL is not set: printing emails.")
  }
  console.info(`Newsletter worker: ${perMinute} per minute, ${dailyLimit} per day.`)

  let stopping = false
  process.once("SIGTERM", () => (stopping = true))
  process.once("SIGINT", () => (stopping = true))

  let nextBounceCheck = 0
  while (!stopping) {
    if (Date.now() >= nextBounceCheck) {
      nextBounceCheck = Date.now() + 5 * 60_000
      try {
        const removed = await processBounces()
        if (removed) console.info(`Unsubscribed ${removed} bounced addresses.`)
      } catch (error) {
        console.error("Newsletter bounces:", error)
      }
    }
    let pause = 10_000
    try {
      const result = await deliverNext({ send, dailyLimit, siteUrl })
      if (result === "sent") pause = Math.ceil(60_000 / perMinute)
      else if (result === "handled") pause = 1000
      else if (result === "limit" || result === "unreachable") pause = 60_000
      if (result === "unreachable") console.error("The mail server cannot be reached.")
    } catch (error) {
      console.error("Newsletter worker:", error)
      pause = 60_000
    }
    await sleep(pause)
  }
})
