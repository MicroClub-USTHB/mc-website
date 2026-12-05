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
    .replace(/;/g, "\;")
}

/**
 * The contact card a badge's QR code holds (vCard 3.0, the version every phone reads): any camera
 * offers to save it, offline. LinkedIn and GitHub are two `URL` fields, labelled the Apple way
 * (`itemN.X-ABLabel`), which other phones import as plain websites. Built from handles, never from
 * links typed by the participant.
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
  if (person.email) lines.push(`EMAIL;TYPE=INTERNET:${e(person.email)}`)
  if (person.phone) lines.push(`TEL;TYPE=CELL:${e(person.phone)}`)
  let item = 0
  for (const [label, url] of [
    [
      "LinkedIn",
      person.linkedin && `https://www.linkedin.com/in/${encodeURIComponent(person.linkedin)}`,
    ],
    ["GitHub", person.github && `https://github.com/${encodeURIComponent(person.github)}`],
  ] as const) {
    if (!url) continue
    item += 1
    lines.push(`item${item}.URL:${url}`, `item${item}.X-ABLabel:${label}`)
  }
  lines.push(`NOTE:${e(`Met at MC Conf ${person.edition} · Micro Club`)}`, "END:VCARD")
  return lines.join("\r\n")
}
