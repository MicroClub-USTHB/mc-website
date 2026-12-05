import "server-only"

import mongoose, { Schema, type InferSchemaType } from "mongoose"

import { SUBSCRIBER_SOURCES, SUBSCRIBER_STATUSES } from "@/lib/newsletter/schema"

const subscriberDocument = new Schema(
  {
    email: { type: String, required: true, unique: true },
    /** Where the address first came from. */
    source: { type: String, enum: SUBSCRIBER_SOURCES, required: true },
    status: { type: String, enum: SUBSCRIBER_STATUSES, required: true },
    /** Last time the person gave their address to subscribe. */
    consentAt: { type: Date, required: true },
    /** Secret of this subscriber's unsubscribe link. */
    unsubscribeToken: { type: String, required: true, unique: true },
  },
  { timestamps: true },
)

export type SubscriberDocument = InferSchemaType<typeof subscriberDocument> & {
  createdAt: Date
  updatedAt: Date
}

/** `models.Subscriber` is reused across hot reloads, a second `model()` call would throw. */
export const SubscriberModel =
  (mongoose.models.Subscriber as mongoose.Model<SubscriberDocument> | undefined) ??
  mongoose.model<SubscriberDocument>("Subscriber", subscriberDocument)
