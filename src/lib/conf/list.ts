import "server-only"

import { CONF_EDITION } from "@/config/conf"
import { CONF_PER_PAGE, type ConfListParams } from "@/lib/conf/list-params"
import { ConfRegistrationModel } from "@/lib/conf/model"
import { connectToDatabase } from "@/lib/mongodb"

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/** Confirmed participants of this edition matching the URL's search and badge filter. */
function participantsFilter(params: ConfListParams) {
  const search = params.q && new RegExp(escapeRegExp(params.q), "i")
  return {
    edition: CONF_EDITION,
    confirmedAt: { $exists: true },
    ...(params.badge && { badge: params.badge }),
    ...(search && {
      $or: [
        { firstName: search },
        { lastName: search },
        { email: search },
        { organization: search },
      ],
    }),
  }
}

export type ConfParticipantRow = {
  id: string
  firstName: string
  lastName: string
  email: string
  organization: string
  role: string
  badge: "attendee" | "vip"
  emailed: boolean
  confirmedAt: Date
}

/** One page of the participants list, oldest first; past the end, the last page. */
export async function listParticipants(params: ConfListParams) {
  await connectToDatabase()
  const filter = participantsFilter(params)
  const total = await ConfRegistrationModel.countDocuments(filter)
  const pageCount = Math.max(1, Math.ceil(total / CONF_PER_PAGE))
  const page = Math.min(params.page, pageCount)
  const documents = await ConfRegistrationModel.find(filter)
    .sort({ confirmedAt: 1 })
    .skip((page - 1) * CONF_PER_PAGE)
    .limit(CONF_PER_PAGE)
    .lean()
  const rows: ConfParticipantRow[] = documents.map((document) => ({
    id: String(document._id),
    firstName: document.firstName,
    lastName: document.lastName,
    email: document.email,
    organization: document.organization ?? "",
    role: document.role ?? "",
    badge: document.badge,
    emailed: Boolean(document.badgeEmail?.sentAt),
    confirmedAt: document.confirmedAt!,
  }))
  return { rows, total, page, pageCount }
}

/** Every participant of the URL's search and filter, for the CSV export. */
export async function exportParticipants(params: ConfListParams) {
  await connectToDatabase()
  return ConfRegistrationModel.find(participantsFilter(params)).sort({ confirmedAt: 1 }).lean()
}

/** Counters of the participants page. */
export async function confOverview() {
  await connectToDatabase()
  const [registered, vips, pendingVips] = await Promise.all([
    ConfRegistrationModel.countDocuments({ edition: CONF_EDITION, confirmedAt: { $exists: true } }),
    ConfRegistrationModel.countDocuments({
      edition: CONF_EDITION,
      badge: "vip",
      confirmedAt: { $exists: true },
    }),
    ConfRegistrationModel.countDocuments({
      edition: CONF_EDITION,
      badge: "vip",
      confirmedAt: { $exists: false },
      "invite.expiresAt": { $gt: new Date() },
    }),
  ])
  return { registered, vips, pendingVips }
}

export type ConfGuestRow = {
  id: string
  firstName: string
  lastName: string
  email: string
  organization: string
  role: string
  status: "invited" | "expired" | "confirmed"
  invitedBy: string | null
  invitedAt: Date | null
  confirmedAt: Date | null
}

/** Every VIP of this edition, newest invitation first, with where their invitation stands. */
export async function listGuests(): Promise<ConfGuestRow[]> {
  await connectToDatabase()
  const now = Date.now()
  const documents = await ConfRegistrationModel.find({ edition: CONF_EDITION, badge: "vip" })
    .sort({ createdAt: -1 })
    .lean()
  return documents.map((document) => ({
    id: String(document._id),
    firstName: document.firstName,
    lastName: document.lastName,
    email: document.email,
    organization: document.organization ?? "",
    role: document.role ?? "",
    status: document.confirmedAt
      ? "confirmed"
      : document.invite?.expiresAt && document.invite.expiresAt.getTime() > now
        ? "invited"
        : "expired",
    invitedBy: document.invite?.byName ?? null,
    invitedAt: document.invite?.sentAt ?? null,
    confirmedAt: document.confirmedAt ?? null,
  }))
}
