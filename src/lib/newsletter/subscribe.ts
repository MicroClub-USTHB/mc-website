import "server-only"

import { randomUUID } from "node:crypto"

import { connectToDatabase } from "@/lib/mongodb"
import { SubscriberModel } from "@/lib/newsletter/model"
import type { SubscriberSource } from "@/lib/newsletter/schema"

/**
 * Subscribes a normalized, validated address. One document per address: subscribing again keeps its
 * first source and unsubscribe link, and brings back someone who had unsubscribed.
 */
export async function subscribe(email: string, source: SubscriberSource) {
  await connectToDatabase()
  await SubscriberModel.updateOne(
    { email },
    {
      $set: { status: "subscribed", consentAt: new Date() },
      $setOnInsert: { source, unsubscribeToken: randomUUID() },
    },
    { upsert: true },
  )
}
