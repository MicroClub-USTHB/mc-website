import "server-only"

import { connectToDatabase } from "@/lib/mongodb"
import { CampaignModel, DeliveryModel, HeartbeatModel } from "@/lib/newsletter/campaign-model"
import { SubscriberModel } from "@/lib/newsletter/model"
import {
  classifyFailure,
  MAX_ATTEMPTS,
  unsubscribeUrl,
  withUnsubscribe,
  type SmtpFailure,
} from "@/lib/newsletter/send-rules"

const RETRY_AFTER_MS = 15 * 60 * 1000
/** A claimed delivery this old was interrupted. */
const STUCK_AFTER_MS = 10 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export type NewsletterMessage = {
  to: string
  subject: string
  html: string
  text: string
  unsubscribe: string
}

export type Send = (message: NewsletterMessage) => Promise<void>

export type StepResult = "sent" | "handled" | "idle" | "limit" | "unreachable"

async function finish(delivery: { _id: unknown }, update: Record<string, unknown>) {
  await DeliveryModel.updateOne({ _id: delivery._id }, update)
}

/** Closes the campaigns with nothing left to send. */
async function closeFinished() {
  for (const { _id } of await CampaignModel.find({ status: "sending" }, { _id: 1 }).lean()) {
    const left = await DeliveryModel.exists({
      campaignId: _id,
      status: { $in: ["pending", "sending"] },
    })
    if (!left) {
      await CampaignModel.updateOne(
        { _id, status: "sending" },
        { status: "done", finishedAt: new Date() },
      )
    }
  }
}

/**
 * Sends at most one email. The delivery is claimed atomically before it leaves, so two workers
 * never send it, and one interrupted halfway is marked failed rather than sent again.
 */
export async function deliverNext({
  send,
  dailyLimit,
  siteUrl,
}: {
  send: Send
  dailyLimit: number
  siteUrl: string
}): Promise<StepResult> {
  await connectToDatabase()
  const now = new Date()
  await HeartbeatModel.updateOne({ _id: "newsletter" }, { at: now }, { upsert: true })
  await DeliveryModel.updateMany(
    { status: "sending", claimedAt: { $lt: new Date(now.getTime() - STUCK_AFTER_MS) } },
    { status: "failed", error: "Interrupted: it may or may not have been sent" },
  )

  await CampaignModel.updateMany(
    { status: "scheduled", scheduledAt: { $lte: now } },
    { status: "sending" },
  )

  const sentToday = await DeliveryModel.countDocuments({
    sentAt: { $gte: new Date(now.getTime() - DAY_MS) },
  })
  if (sentToday >= dailyLimit) return "limit"

  const active = await CampaignModel.find({ status: "sending" }, { _id: 1 })
    .sort({ createdAt: 1 })
    .lean()
  const delivery = await DeliveryModel.findOneAndUpdate(
    {
      campaignId: { $in: active.map(({ _id }) => _id) },
      status: "pending",
      nextAttemptAt: { $lte: now },
    },
    { status: "sending", claimedAt: now },
    { sort: { _id: 1 }, returnDocument: "after" },
  ).lean()
  if (!delivery) {
    await closeFinished()
    return "idle"
  }

  const [campaign, subscriber] = await Promise.all([
    CampaignModel.findById(delivery.campaignId).lean(),
    SubscriberModel.findOne({ email: delivery.email, status: "subscribed" }).lean(),
  ])
  // Unsubscribed or removed since the campaign was queued.
  if (!campaign || !subscriber) {
    await finish(delivery, { status: "skipped" })
    return "handled"
  }

  const unsubscribe = unsubscribeUrl(siteUrl, subscriber.unsubscribeToken)
  try {
    await send({
      to: delivery.email,
      subject: campaign.subject,
      html: withUnsubscribe(campaign.html, unsubscribe),
      text: `${campaign.subject}\n\nOpen this email in an HTML app to read it.\n\nUnsubscribe: ${unsubscribe}`,
      unsubscribe,
    })
  } catch (error) {
    const failure = classifyFailure(error as SmtpFailure)
    const message = error instanceof Error ? error.message.slice(0, 300) : "Unknown error"
    if (failure === "unreachable") {
      await finish(delivery, { status: "pending", error: message })
      return "unreachable"
    }
    const attempts = (delivery.attempts ?? 0) + 1
    if (failure === "retry" && attempts < MAX_ATTEMPTS) {
      await finish(delivery, {
        status: "pending",
        attempts,
        error: message,
        nextAttemptAt: new Date(Date.now() + RETRY_AFTER_MS),
      })
    } else {
      await finish(delivery, { status: "failed", attempts, error: message })
      if (failure === "no-mailbox") {
        await SubscriberModel.updateOne({ _id: subscriber._id }, { status: "unsubscribed" })
      }
    }
    return "handled"
  }

  await finish(delivery, { status: "sent", sentAt: new Date(), $unset: { error: 1 } })
  return "sent"
}
