import "server-only"

import { createHash, randomBytes } from "node:crypto"

import { CONF_EDITION, CONF_INVITE_DAYS } from "@/config/conf"
import { sendBadgeEmail, sendInviteEmail } from "@/lib/conf/email"
import { ConfRegistrationModel, type ConfRegistrationDocument } from "@/lib/conf/model"
import {
  confEmailKey,
  type normalizeConfDetails,
  type normalizeConfValues,
} from "@/lib/conf/schema"
import type { VCardPerson } from "@/lib/conf/vcard"
import { connectToDatabase } from "@/lib/mongodb"

type Participant = ConfRegistrationDocument & { _id: unknown }
type ConfValues = ReturnType<typeof normalizeConfValues>
type ConfDetails = ReturnType<typeof normalizeConfDetails>
type Actor = { id: string; name: string }

const DAY = 24 * 60 * 60 * 1000
export const MONGO_DUPLICATE_KEY = 11000

/** A random, URL-safe token (128 bits by default): badge links and invitation links. */
export function randomToken(bytes = 16) {
  return randomBytes(bytes).toString("base64url")
}

/** Invitation tokens are stored as their SHA-256: a database leak opens no invitation. */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

/** What a participant's QR code shares: email and phone only when they chose to. */
export function vcardPerson(participant: Participant): VCardPerson {
  return {
    firstName: participant.firstName,
    lastName: participant.lastName,
    organization: participant.organization ?? "",
    role: participant.role ?? "",
    vip: participant.badge === "vip",
    email: participant.showEmail ? participant.email : undefined,
    phone: participant.showPhone ? (participant.phone ?? undefined) : undefined,
    linkedin: participant.linkedin ?? undefined,
    github: participant.github ?? undefined,
    edition: participant.edition,
  }
}

/**
 * Sends a confirmed participant their badge email and records the outcome on them. A failure is
 * logged, not thrown: the registration stays, and the team can resend it from the admin area. A
 * fake address (never emailed) is not marked as sent.
 */
export async function deliverBadge(participant: Participant) {
  try {
    const sent = await sendBadgeEmail({
      ...vcardPerson(participant),
      to: participant.email,
      badgeToken: participant.badgeToken,
    })
    if (!sent) return true
    await ConfRegistrationModel.updateOne(
      { _id: participant._id },
      { $set: { "badgeEmail.sentAt": new Date() }, $unset: { "badgeEmail.failedAt": 1 } },
    )
    return true
  } catch (error) {
    console.error(`MC Conf: badge email to ${participant.email} failed`, error)
    await ConfRegistrationModel.updateOne(
      { _id: participant._id },
      { $set: { "badgeEmail.failedAt": new Date() } },
    )
    return false
  }
}

/** Saves a public registration (always an attendee badge) and sends its badge. */
export async function registerAttendee(values: ConfValues) {
  await connectToDatabase()
  const participant = await ConfRegistrationModel.create({
    ...values,
    edition: CONF_EDITION,
    badge: "attendee",
    source: "public",
    badgeToken: randomToken(),
    confirmedAt: new Date(),
  })
  const emailed = await deliverBadge(participant.toObject())
  return { badgeToken: participant.badgeToken, emailed }
}

/** Whether this email, or another address of the same inbox, is registered for this edition. */
export async function emailRegistered(email: string) {
  await connectToDatabase()
  return Boolean(
    await ConfRegistrationModel.exists({
      edition: CONF_EDITION,
      $or: [{ email }, { emailKey: confEmailKey(email) }],
    }),
  )
}

/** A confirmed participant by their badge link's token, any edition. */
export async function findBadge(token: string) {
  await connectToDatabase()
  return ConfRegistrationModel.findOne({ badgeToken: token, confirmedAt: { $exists: true } }).lean()
}

/** Resends a confirmed participant's badge email (admin). */
export async function resendBadge(id: string) {
  await connectToDatabase()
  const participant = await ConfRegistrationModel.findOne({
    _id: id,
    confirmedAt: { $exists: true },
  }).lean()
  if (!participant) return false
  return deliverBadge(participant)
}

export class ConfInviteError extends Error {}

/** Invites a VIP: saves them unconfirmed with a fresh invitation link, then emails it. */
export async function inviteVip(
  guest: {
    firstName: string
    lastName: string
    email: string
    organization: string
    role: string
    linkedin?: string
    github?: string
  },
  actor: Actor,
) {
  await connectToDatabase()
  const token = randomToken(32)
  const expiresAt = new Date(Date.now() + CONF_INVITE_DAYS * DAY)
  try {
    await ConfRegistrationModel.create({
      ...guest,
      email: guest.email.toLowerCase(),
      emailKey: confEmailKey(guest.email),
      edition: CONF_EDITION,
      badge: "vip",
      source: "invited",
      badgeToken: randomToken(),
      invite: { tokenHash: hashToken(token), expiresAt, byId: actor.id, byName: actor.name },
    })
  } catch (error) {
    if ((error as { code?: number }).code === MONGO_DUPLICATE_KEY) {
      throw new ConfInviteError("This email is already registered for MC Conf.")
    }
    throw error
  }
  await sendInviteEmail({ to: guest.email, firstName: guest.firstName, token, expiresAt })
  await ConfRegistrationModel.updateOne(
    { edition: CONF_EDITION, email: guest.email.toLowerCase() },
    { $set: { "invite.sentAt": new Date() } },
  )
}

/** A new invitation link for an unconfirmed VIP (the old one stops working), emailed again. */
export async function resendInvite(id: string) {
  await connectToDatabase()
  const token = randomToken(32)
  const expiresAt = new Date(Date.now() + CONF_INVITE_DAYS * DAY)
  const guest = await ConfRegistrationModel.findOneAndUpdate(
    { _id: id, badge: "vip", confirmedAt: { $exists: false } },
    {
      $set: {
        "invite.tokenHash": hashToken(token),
        "invite.expiresAt": expiresAt,
        "invite.sentAt": new Date(),
      },
    },
    { new: true },
  ).lean()
  if (!guest) throw new ConfInviteError("This guest has already confirmed.")
  await sendInviteEmail({ to: guest.email, firstName: guest.firstName, token, expiresAt })
}

/** Removes an invitation nobody confirmed yet. */
export async function cancelInvite(id: string) {
  await connectToDatabase()
  const { deletedCount } = await ConfRegistrationModel.deleteOne({
    _id: id,
    badge: "vip",
    confirmedAt: { $exists: false },
  })
  if (deletedCount === 0) throw new ConfInviteError("This guest has already confirmed.")
}

/** The unconfirmed VIP an invitation link belongs to, while it is valid. */
export async function findInvite(token: string) {
  await connectToDatabase()
  return ConfRegistrationModel.findOne({
    "invite.tokenHash": hashToken(token),
    "invite.expiresAt": { $gt: new Date() },
    confirmedAt: { $exists: false },
  }).lean()
}

/**
 * Confirms a VIP with their details: the link is used once (marked atomically, so two tabs cannot
 * both confirm), then the badge goes out. The email stays the one invited.
 */
export async function confirmInvite(token: string, details: ConfDetails) {
  await connectToDatabase()
  const guest = await ConfRegistrationModel.findOneAndUpdate(
    {
      "invite.tokenHash": hashToken(token),
      "invite.expiresAt": { $gt: new Date() },
      confirmedAt: { $exists: false },
    },
    { $set: { ...details, confirmedAt: new Date(), "invite.usedAt": new Date() } },
    { new: true },
  ).lean()
  if (!guest) return null
  const emailed = await deliverBadge(guest)
  return { badgeToken: guest.badgeToken, emailed }
}

/**
 * Sends a VIP's badge directly, with the details the team entered at the invitation (no phone or
 * email shared on it), without waiting for the guest; their invitation link stops working.
 */
export async function confirmVipDirectly(id: string) {
  await connectToDatabase()
  const guest = await ConfRegistrationModel.findOneAndUpdate(
    { _id: id, badge: "vip", confirmedAt: { $exists: false } },
    { $set: { confirmedAt: new Date() }, $unset: { "invite.tokenHash": 1 } },
    { new: true },
  ).lean()
  if (!guest) throw new ConfInviteError("This guest has already confirmed.")
  return deliverBadge(guest)
}
