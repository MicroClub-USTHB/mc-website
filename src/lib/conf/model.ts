import "server-only"

import mongoose, { Schema, type InferSchemaType } from "mongoose"

/** `attendee`: the public form. `vip`: speakers and guests, invited from the admin area only. */
export const CONF_BADGES = ["attendee", "vip"] as const
export type ConfBadge = (typeof CONF_BADGES)[number]

/**
 * One MC Conf participant (`conf_registrations`), apart from the club registrations: no review,
 * no status. A VIP exists from the invitation on; `confirmedAt` is set once they fill in their
 * invitation (or the team sends their badge directly), and only confirmed participants get a badge.
 */
const confRegistrationDocument = new Schema(
  {
    edition: { type: String, required: true },
    badge: { type: String, enum: CONF_BADGES, required: true },
    source: { type: String, enum: ["public", "invited"], required: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    /** The mailbox the email reaches (`confEmailKey`): one registration per inbox and edition. */
    emailKey: { type: String },
    organization: { type: String, trim: true },
    role: { type: String, trim: true },
    phone: { type: String },
    linkedin: { type: String },
    github: { type: String },
    showEmail: { type: Boolean, default: false },
    showPhone: { type: Boolean, default: false },
    /** Random, unguessable: the private link the badge downloads from. */
    badgeToken: { type: String, required: true },
    confirmedAt: { type: Date },
    badgeEmail: {
      sentAt: { type: Date },
      failedAt: { type: Date },
    },
    /** VIPs only: the invitation link's token is stored hashed, so the database alone opens none. */
    invite: {
      tokenHash: { type: String },
      expiresAt: { type: Date },
      sentAt: { type: Date },
      usedAt: { type: Date },
      byId: { type: String },
      byName: { type: String },
    },
  },
  { timestamps: true, collection: "conf_registrations" },
)

confRegistrationDocument.index({ edition: 1, email: 1 }, { unique: true })
// Documents saved before `emailKey` existed have none: they stay out of this index.
confRegistrationDocument.index(
  { edition: 1, emailKey: 1 },
  { unique: true, partialFilterExpression: { emailKey: { $type: "string" } } },
)
confRegistrationDocument.index({ badgeToken: 1 }, { unique: true })
confRegistrationDocument.index({ "invite.tokenHash": 1 }, { unique: true, sparse: true })
confRegistrationDocument.index({ edition: 1, confirmedAt: 1 })

export type ConfRegistrationDocument = InferSchemaType<typeof confRegistrationDocument>

/** `models.ConfRegistration` is reused across hot reloads, a second `model()` call would throw. */
export const ConfRegistrationModel =
  (mongoose.models.ConfRegistration as mongoose.Model<ConfRegistrationDocument> | undefined) ??
  mongoose.model<ConfRegistrationDocument>("ConfRegistration", confRegistrationDocument)
