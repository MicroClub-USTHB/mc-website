import "server-only"

import mongoose, { Schema, type InferSchemaType } from "mongoose"

import { CAMPAIGN_STATUSES, DELIVERY_STATUSES } from "@/lib/newsletter/send-rules"

/** One sending of a newsletter: a snapshot, so later edits of the template change nothing. */
const campaignDocument = new Schema(
  {
    templateId: { type: Schema.Types.ObjectId, required: true },
    subject: { type: String, required: true },
    html: { type: String, required: true },
    status: { type: String, enum: CAMPAIGN_STATUSES, required: true },
    createdById: { type: String, required: true },
    createdByName: { type: String, required: true },
    createdAt: { type: Date, required: true },
    scheduledAt: { type: Date },
    finishedAt: { type: Date },
  },
  { collection: "newsletter_campaigns" },
)

/** One address of a campaign. The unique index keeps anyone from getting it twice. */
const deliveryDocument = new Schema(
  {
    campaignId: { type: Schema.Types.ObjectId, required: true },
    email: { type: String, required: true },
    status: { type: String, enum: DELIVERY_STATUSES, required: true },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, required: true },
    claimedAt: { type: Date },
    sentAt: { type: Date },
    error: { type: String },
  },
  { collection: "newsletter_deliveries" },
)
deliveryDocument.index({ campaignId: 1, email: 1 }, { unique: true })
deliveryDocument.index({ status: 1, nextAttemptAt: 1 })
deliveryDocument.index({ sentAt: 1 })

/** The worker's last sign of life. */
const heartbeatDocument = new Schema(
  { _id: { type: String, required: true }, at: { type: Date, required: true } },
  { collection: "newsletter_worker" },
)

type CampaignDocument = InferSchemaType<typeof campaignDocument>
type DeliveryDocument = InferSchemaType<typeof deliveryDocument>
type HeartbeatDocument = InferSchemaType<typeof heartbeatDocument>

export const CampaignModel =
  (mongoose.models.NewsletterCampaign as mongoose.Model<CampaignDocument> | undefined) ??
  mongoose.model<CampaignDocument>("NewsletterCampaign", campaignDocument)

export const DeliveryModel =
  (mongoose.models.NewsletterDelivery as mongoose.Model<DeliveryDocument> | undefined) ??
  mongoose.model<DeliveryDocument>("NewsletterDelivery", deliveryDocument)

export const HeartbeatModel =
  (mongoose.models.NewsletterHeartbeat as mongoose.Model<HeartbeatDocument> | undefined) ??
  mongoose.model<HeartbeatDocument>("NewsletterHeartbeat", heartbeatDocument)
