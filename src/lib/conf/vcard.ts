/** What a badge's QR code shares: the participant's own choices are already applied. */
export type VCardPerson = {
  firstName: string
  lastName: string
  organization: string
  role: string
  vip: boolean
  email?: string
  phone?: string
  linkedin?: string
  github?: string
  edition: string
}

/**
 * Escapes a vCard 3.0 text value (RFC 2426): backslashes, commas, semicolons and line breaks.
 * Without it, a name with a line break could add its own fields to the card.
 */
export function escapeVCard(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
}

/**
 * The contact card a badge's QR code holds (vCard 3.0, the version every phone reads): any camera
 * offers to save it, offline. Kept as short as phones allow (no types, labels or note): every
 * byte makes the QR code denser, and it carries the Micro Club logo over its centre. LinkedIn and
 * GitHub are plain `URL` fields, built from handles, never from links typed by the participant.
 */
export function toVCard(person: VCardPerson) {
  const e = escapeVCard
  const name = `${person.firstName} ${person.lastName}`.trim()
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${e(person.lastName)};${e(person.firstName)};;;`,
    `FN:${e(name)}`,
    `ORG:${e(person.organization)}`,
    `TITLE:${e(person.vip ? `VIP · ${person.role}` : person.role)}`,
  ]
  if (person.email) lines.push(`EMAIL:${e(person.email)}`)
  if (person.phone) lines.push(`TEL:${e(person.phone)}`)
  if (person.linkedin) {
    lines.push(`URL:https://linkedin.com/in/${encodeURIComponent(person.linkedin)}`)
  }
  if (person.github) lines.push(`URL:https://github.com/${encodeURIComponent(person.github)}`)
  lines.push("END:VCARD")
  return lines.join("\r\n")
}
