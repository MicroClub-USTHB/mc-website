import "server-only"

import { isValidObjectId, Types } from "mongoose"

import { connectToDatabase } from "@/lib/mongodb"
import { CampaignModel, DeliveryModel, HeartbeatModel } from "@/lib/newsletter/campaign-model"
import { SubscriberModel } from "@/lib/newsletter/model"
import type { CampaignStatus } from "@/lib/newsletter/send-rules"

const BATCH = 1000
const ACTIVE: CampaignStatus[] = ["preparing", "scheduled", "sending", "paused"]

export async function hasActiveCampaign(templateId: string) {
  await connectToDatabase()
  return Boolean(await CampaignModel.exists({ templateId, status: { $in: ACTIVE } }))
}

/** Queues the newsletter for everyone subscribed now. The worker does the sending. */
export async function createCampaign(input: {
  templateId: string
  subject: string
  html: string
  author: { id: string; name: string }
  /** Leave empty to send now. */
  scheduledAt?: Date | null
}) {
  await connectToDatabase()
  await DeliveryModel.init()
  const now = new Date()
  const campaign = await CampaignModel.create({
    templateId: input.templateId,
    subject: input.subject,
    html: input.html,
    status: "preparing",
    createdById: input.author.id,
    createdByName: input.author.name,
    createdAt: now,
  })

  const subscribers = SubscriberModel.find({ status: "subscribed" }, { email: 1 }).lean().cursor()
  let batch: {
    campaignId: Types.ObjectId
    email: string
    status: "pending"
    nextAttemptAt: Date
  }[] = []
  for await (const { email } of subscribers) {
    batch.push({ campaignId: campaign._id, email, status: "pending", nextAttemptAt: now })
    if (batch.length === BATCH) {
      await DeliveryModel.insertMany(batch)
      batch = []
    }
  }
  if (batch.length > 0) await DeliveryModel.insertMany(batch)
  await CampaignModel.updateOne(
    { _id: campaign._id },
    input.scheduledAt
      ? { status: "scheduled", scheduledAt: input.scheduledAt }
      : { status: "sending" },
  )
}

/** Pause, resume or cancel. Finished and cancelled campaigns never move again. */
export async function setCampaignStatus(id: string, status: "paused" | "sending" | "cancelled") {
  if (!isValidObjectId(id)) return
  await connectToDatabase()
  const from: CampaignStatus[] =
    status === "paused" ? ["sending"] : status === "sending" ? ["paused"] : ACTIVE
  await CampaignModel.updateOne(
    { _id: id, status: { $in: from } },
    { status, ...(status === "cancelled" && { finishedAt: new Date() }) },
  )
}

export async function listCampaigns() {
  await connectToDatabase()
  const campaigns = await CampaignModel.find({}, { html: 0 })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean()
  const counts = await DeliveryModel.aggregate<{
    _id: { campaignId: Types.ObjectId; status: string }
    count: number
  }>([
    { $match: { campaignId: { $in: campaigns.map(({ _id }) => _id) } } },
    { $group: { _id: { campaignId: "$campaignId", status: "$status" }, count: { $sum: 1 } } },
  ])
  const failures = await Promise.all(
    campaigns.map(({ _id }) =>
      DeliveryModel.find({ campaignId: _id, status: "failed" }, { email: 1, error: 1 })
        .limit(50)
        .lean(),
    ),
  )
  return campaigns.map((campaign, index) => {
    const of = (status: string) =>
      counts.find(
        (entry) => entry._id.campaignId.equals(campaign._id) && entry._id.status === status,
      )?.count ?? 0
    const [pending, sending, sent, failed, skipped] = [
      "pending",
      "sending",
      "sent",
      "failed",
      "skipped",
    ].map(of)
    return {
      id: String(campaign._id),
      subject: campaign.subject,
      status: campaign.status,
      createdBy: campaign.createdByName,
      createdAt: campaign.createdAt,
      failures: failures[index].map(({ email, error }) => ({ email, error: error ?? "" })),
      scheduledAt: campaign.status === "scheduled" ? campaign.scheduledAt : undefined,
      sent,
      failed,
      skipped,
      waiting: pending + sending,
      total: pending + sending + sent + failed + skipped,
    }
  })
}

/** Whether the worker showed up in the last few minutes. */
export async function isWorkerAlive() {
  await connectToDatabase()
  const heartbeat = await HeartbeatModel.findById("newsletter").lean()
  return Boolean(heartbeat && Date.now() - heartbeat.at.getTime() < 3 * 60 * 1000)
}
