/**
 * Fills the LOCAL database with fake MC Conf participants, to test the admin MC Conf pages.
 * Refuses any database that is not on localhost. Running it again replaces the previous fake
 * participants (their emails end with `@seed.test`); real ones are never touched.
 *
 *   pnpm db:seed-conf [--count 30]
 *
 * Seeds attendees, confirmed VIPs, VIPs still invited and one VIP whose link expired. The fake
 * invitation links open nothing: "Resend invitation" makes a working one (printed to the console).
 */
import { createHash, randomBytes } from "node:crypto"
import { parseArgs } from "node:util"

import { CONF_EDITION } from "@/config/conf"
import { ConfRegistrationModel } from "@/lib/conf/model"
import { connectToDatabase } from "@/lib/mongodb"

import { assertLocalDatabase } from "./local-database"
import { run } from "./run"

const SEED_EMAIL = /@seed\.test$/
const DAY = 24 * 60 * 60 * 1000

const FIRST_NAMES = [
  "Sara",
  "Yacine",
  "Amina",
  "Mohamed",
  "Lina",
  "Rayan",
  "Nour",
  "Walid",
  "Ines",
  "Karim",
]
const LAST_NAMES = [
  "Benali",
  "Haddad",
  "Mansouri",
  "Boudiaf",
  "Cherif",
  "Kaci",
  "Belkacem",
  "Zerrouki",
]
const ATTENDEES = [
  { organization: "USTHB", role: "Computer science student" },
  { organization: "ESI Alger", role: "Software engineering student" },
  { organization: "Yassir", role: "Backend developer" },
  { organization: "Ooredoo", role: "Data analyst" },
  { organization: "Freelance", role: "Product designer" },
]
const VIPS = [
  {
    firstName: "Leila",
    lastName: "Amrani",
    organization: "Google",
    role: "Speaker, Staff engineer",
  },
  {
    firstName: "Omar",
    lastName: "Saidi",
    organization: "Algeria Venture",
    role: "Guest, Program director",
  },
  {
    firstName: "Nadia",
    lastName: "Ferhat",
    organization: "Huawei",
    role: "Speaker, AI researcher",
  },
  { firstName: "Riad", lastName: "Toumi", organization: "Sonatrach", role: "Guest, CTO" },
  {
    firstName: "Kenza",
    lastName: "Mebarki",
    organization: "Microsoft",
    role: "Speaker, Cloud advocate",
  },
]
const INVITER = { byId: "seed-hr-1", byName: "Meriem Haddad" }

const token = () => randomBytes(16).toString("base64url")
const slug = (text: string) => text.toLowerCase().replace(/[^a-z]+/g, "-")

run(async () => {
  assertLocalDatabase()
  const { values } = parseArgs({ options: { count: { type: "string", default: "30" } } })
  const count = Math.min(Math.max(Number.parseInt(values.count, 10) || 30, 1), 500)

  await connectToDatabase()
  const collection = ConfRegistrationModel.collection
  const removed = await collection.deleteMany({ email: SEED_EMAIL })
  const now = Date.now()

  const attendees = Array.from({ length: count }, (_, index) => {
    const firstName = FIRST_NAMES[index % FIRST_NAMES.length]
    const lastName = LAST_NAMES[(index * 3) % LAST_NAMES.length]
    const confirmedAt = new Date(now - ((index * 7) % 10) * DAY - index * 60 * 60 * 1000)
    const hasPhone = index % 3 !== 0
    return {
      edition: CONF_EDITION,
      badge: "attendee",
      source: "public",
      firstName,
      lastName,
      email: `${slug(firstName)}.${slug(lastName)}.${index + 1}@seed.test`,
      ...ATTENDEES[index % ATTENDEES.length],
      ...(hasPhone && { phone: `+21355${String(1000000 + index * 7919).slice(-7)}` }),
      ...(index % 2 === 0 && { linkedin: `${slug(firstName)}-${slug(lastName)}` }),
      ...(index % 4 === 0 && { github: `${slug(firstName)}${index}` }),
      showEmail: index % 5 !== 0,
      showPhone: hasPhone && index % 2 === 0,
      badgeToken: token(),
      confirmedAt,
      badgeEmail: { sentAt: confirmedAt },
      createdAt: confirmedAt,
      updatedAt: confirmedAt,
    }
  })

  // Two confirmed, two invited, one expired.
  const vips = VIPS.map((vip, index) => {
    const invitedAt = new Date(now - (index + 2) * DAY)
    const confirmed = index < 2
    const expired = index === 4
    const usedAt = new Date(invitedAt.getTime() + DAY)
    const invite = {
      ...INVITER,
      sentAt: expired ? new Date(now - 20 * DAY) : invitedAt,
      expiresAt: new Date((expired ? now - 20 * DAY : invitedAt.getTime()) + 14 * DAY),
      ...(confirmed
        ? { usedAt }
        : { tokenHash: createHash("sha256").update(token()).digest("hex") }),
    }
    return {
      edition: CONF_EDITION,
      badge: "vip",
      source: "invited",
      ...vip,
      email: `${slug(vip.firstName)}.${slug(vip.lastName)}@seed.test`,
      linkedin: `${slug(vip.firstName)}-${slug(vip.lastName)}`,
      showEmail: confirmed,
      showPhone: false,
      badgeToken: token(),
      invite,
      ...(confirmed && {
        confirmedAt: usedAt,
        badgeEmail: { sentAt: usedAt },
      }),
      createdAt: invite.sentAt,
      updatedAt: invite.sentAt,
    }
  })

  await collection.insertMany([...attendees, ...vips])
  console.log(
    `Removed ${removed.deletedCount} fake participants, added ${attendees.length} attendees and ${vips.length} VIPs (2 confirmed, 2 invited, 1 expired).`,
  )
})
