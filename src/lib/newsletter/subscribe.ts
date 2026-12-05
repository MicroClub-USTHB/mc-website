import "server-only"

import { randomUUID } from "node:crypto"

import { connectToDatabase } from "@/lib/mongodb"
import { SubscriberModel } from "@/lib/newsletter/model"
import type { SubscriberSource } from "@/lib/newsletter/schema"

/**
 * Subscribes a normalized, validated address. One document per address, keeping its first source and
 * unsubscribe link. The newsletter form brings back someone who had unsubscribed; a contact message
 * is not a request to subscribe, so it only adds new addresses.
 */
export async function subscribe(email: string, source: SubscriberSource) {
  await connectToDatabase()
  const consent = { status: "subscribed" as const, consentAt: new Date() }
  const created = { source, unsubscribeToken: randomUUID() }
  await SubscriberModel.updateOne(
    { email },
    source === "contact"
      ? { $setOnInsert: { ...consent, ...created } }
      : { $set: consent, $setOnInsert: created },
    { upsert: true },
  )
}

/** Unsubscribes the owner of an unsubscribe link. Says whether the link is a known one. */
export async function unsubscribe(token: string) {
  await connectToDatabase()
  const result = await SubscriberModel.updateOne(
    { unsubscribeToken: token },
    { status: "unsubscribed" },
  )
  return result.matchedCount === 1
}
