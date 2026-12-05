import "server-only"

import { randomUUID } from "node:crypto"
import { isValidObjectId } from "mongoose"

import { connectToDatabase } from "@/lib/mongodb"
import { SubscriberModel } from "@/lib/newsletter/model"
import type { SubscriberParams } from "@/lib/newsletter/subscriber-params"

export const SUBSCRIBERS_PER_PAGE = 50

function filter({ q, source, status }: SubscriberParams) {
  return {
    // The search is text, not a pattern.
    ...(q && { email: { $regex: q.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") } }),
    ...(source && { source }),
    ...(status && { status }),
  }
}

export async function listSubscribers(params: SubscriberParams) {
  await connectToDatabase()
  const where = filter(params)
  const [documents, total, subscribed] = await Promise.all([
    SubscriberModel.find(where)
      .sort({ createdAt: -1 })
      .skip((params.page - 1) * SUBSCRIBERS_PER_PAGE)
      .limit(SUBSCRIBERS_PER_PAGE)
      .lean(),
    SubscriberModel.countDocuments(where),
    countSubscribed(),
  ])
  return {
    rows: documents.map((document) => ({
      id: String(document._id),
      email: document.email,
      source: document.source,
      status: document.status,
      createdAt: document.createdAt,
    })),
    total,
    subscribed,
    pages: Math.max(1, Math.ceil(total / SUBSCRIBERS_PER_PAGE)),
  }
}

export async function countSubscribed() {
  await connectToDatabase()
  return SubscriberModel.countDocuments({ status: "subscribed" })
}

/** Every subscriber of the current search and filters, for the CSV export. */
export async function exportSubscribers(params: SubscriberParams) {
  await connectToDatabase()
  return SubscriberModel.find(filter(params)).sort({ createdAt: -1 }).lean()
}

export async function deleteSubscriber(id: string) {
  if (!isValidObjectId(id)) return
  await connectToDatabase()
  await SubscriberModel.deleteOne({ _id: id })
}

/** Adds new addresses only: someone who unsubscribed stays unsubscribed. Returns how many. */
export async function importSubscribers(emails: string[]) {
  await connectToDatabase()
  const now = new Date()
  let added = 0
  for (let start = 0; start < emails.length; start += 1000) {
    const result = await SubscriberModel.bulkWrite(
      emails.slice(start, start + 1000).map((email) => ({
        updateOne: {
          filter: { email },
          update: {
            $setOnInsert: {
              email,
              source: "import" as const,
              status: "subscribed" as const,
              consentAt: now,
              unsubscribeToken: randomUUID(),
            },
          },
          upsert: true,
        },
      })),
    )
    added += result.upsertedCount
  }
  return added
}

export async function countRecent(days: number) {
  await connectToDatabase()
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  return SubscriberModel.countDocuments({ status: "subscribed", createdAt: { $gte: since } })
}

export async function deleteSubscribers(ids: string[]) {
  const valid = ids.filter((id) => isValidObjectId(id))
  if (valid.length === 0) return
  await connectToDatabase()
  await SubscriberModel.deleteMany({ _id: { $in: valid } })
}
