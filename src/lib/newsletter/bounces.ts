import "server-only"

import { ImapFlow } from "imapflow"

import { connectToDatabase } from "@/lib/mongodb"
import { deadAddresses } from "@/lib/newsletter/bounce-report"
import { DeliveryModel } from "@/lib/newsletter/campaign-model"
import { SubscriberModel } from "@/lib/newsletter/model"

const BATCH = 100
/** A report only counts for an address written to this recently. */
const RECENT_MS = 7 * 24 * 60 * 60 * 1000

async function unsubscribeDead(email: string) {
  // Anyone can write to the bounce mailbox: only believe reports about mail we just sent.
  const delivery = await DeliveryModel.findOneAndUpdate(
    { email, status: "sent", sentAt: { $gte: new Date(Date.now() - RECENT_MS) } },
    { status: "failed", error: "Bounced: the mailbox does not exist" },
    { sort: { sentAt: -1 } },
  )
  if (!delivery) return false
  await SubscriberModel.updateOne({ email }, { status: "unsubscribed" })
  return true
}

/**
 * Reads the unread delivery reports of the bounce mailbox (`NEWSLETTER_BOUNCE_IMAP_*`) and
 * unsubscribes the addresses that no longer exist. Returns how many, or `null` without a mailbox.
 */
export async function processBounces() {
  const host = process.env.NEWSLETTER_BOUNCE_IMAP_HOST
  const user = process.env.NEWSLETTER_BOUNCE_IMAP_USER
  const pass = process.env.NEWSLETTER_BOUNCE_IMAP_PASSWORD
  if (!host || !user || !pass) return null
  await connectToDatabase()

  const client = new ImapFlow({
    host,
    port: Number(process.env.NEWSLETTER_BOUNCE_IMAP_PORT || 993),
    secure: true,
    auth: { user, pass },
    logger: false,
  })
  await client.connect()
  let removed = 0
  try {
    const lock = await client.getMailboxLock("INBOX")
    try {
      const unread = (await client.search({ seen: false }, { uid: true })) || []
      for (const uid of unread.slice(0, BATCH)) {
        const message = await client.fetchOne(String(uid), { source: true }, { uid: true })
        if (!message || !message.source) continue
        for (const email of deadAddresses(message.source.toString("utf8"))) {
          if (await unsubscribeDead(email)) removed++
        }
        await client.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true })
      }
    } finally {
      lock.release()
    }
  } finally {
    await client.logout()
  }
  return removed
}
