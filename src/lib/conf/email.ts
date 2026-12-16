import "server-only"

import { CONF_EDITION, CONF_EVENT } from "@/config/conf"
import { siteConfig } from "@/config/site"
import { badgePng } from "@/lib/conf/badge"
import type { VCardPerson } from "@/lib/conf/vcard"
import { formatClubTime } from "@/lib/dates"
import {
  emailField,
  emailLink,
  emailParagraph,
  escapeHtml,
  renderEmail,
  sendHrEmail,
} from "@/lib/email"

const BADGE_CID = "mc-conf-badge"

/** Fake addresses of the seed data and of local tests (`@seed.test`): never emailed. */
const FAKE_EMAIL = /\.test$/i

/**
 * Sends through the HR Gmail account, except to fake addresses, only logged (with the text, so
 * its links can be opened, outside production). Resolves to whether the email went out.
 */
async function send(message: Parameters<typeof sendHrEmail>[0]) {
  if (FAKE_EMAIL.test(message.to)) {
    console.info(`MC Conf: "${message.subject}" not sent to the fake address ${message.to}`)
    if (process.env.NODE_ENV !== "production") console.info(message.text)
    return false
  }
  await sendHrEmail(message)
  return true
}

/** Public links of MC Conf pages, sent by email. */
export const confLinks = {
  badge: (token: string) => `${siteConfig.url}/mc-conf/badge/${token}`,
  invite: (token: string) => `${siteConfig.url}/mc-conf/invite/${token}`,
}

/** The "When" and "Where" rows of the emails. */
const eventRows = [
  emailField("When", escapeHtml(CONF_EVENT.dates)),
  emailField("Where", emailLink(escapeHtml(CONF_EVENT.place), CONF_EVENT.mapUrl)),
].join("")

const eventText = [`When: ${CONF_EVENT.dates}`, `Where: ${CONF_EVENT.place}, ${CONF_EVENT.mapUrl}`]

/** What the QR code shares, in words: the participant chose phone and email. */
function sharedFields(person: VCardPerson) {
  return [
    "your name",
    "role and organization",
    person.email && "email",
    person.phone && "phone",
    person.linkedin && "LinkedIn",
    person.github && "GitHub",
  ]
    .filter(Boolean)
    .join(", ")
}

/**
 * The badge email, sent from the Internal Relations address: the badge inline and attached (PNG),
 * and its download link. The QR code holds the contact card itself, so the saved image works
 * offline. Resolves to whether it went out (never to fake addresses).
 */
export async function sendBadgeEmail(person: VCardPerson & { to: string; badgeToken: string }) {
  const png = await badgePng(person)
  const name = `${person.firstName} ${person.lastName}`.trim()
  const download = confLinks.badge(person.badgeToken)
  const shared = sharedFields(person)

  return send({
    to: person.to,
    subject: `Your MC Conf ${CONF_EDITION} badge`,
    html: renderEmail({
      preheader: "Your badge and its QR code, for the entrance and for networking.",
      title: "Here is your MC Conf badge",
      intro: `Hi ${person.firstName}, you are registered for MC Conf ${CONF_EDITION}${person.vip ? " as a VIP guest" : ""}. Save this badge on your phone or print it: you will show it at the entrance.`,
      rows: [
        `
        <tr><td align="center" style="padding:0 32px 24px">
          <img src="cid:${BADGE_CID}" width="320" alt="${escapeHtml(`MC Conf badge of ${name}`)}" style="display:block;border:0;width:320px;max-width:100%;height:auto;border-radius:12px">
        </td></tr>`,
        emailField("Name", escapeHtml(name)),
        eventRows,
        emailParagraph(
          `Its QR code is your contact card and works offline: anyone who scans it with a phone camera can save ${escapeHtml(shared)}.`,
        ),
      ].join(""),
      action: { label: "Download my badge", href: download },
    }),
    text: [
      `Hi ${person.firstName},`,
      "",
      `You are registered for MC Conf ${CONF_EDITION}${person.vip ? " as a VIP guest" : ""}. Your badge is attached: save it on your phone or print it, you will show it at the entrance.`,
      "",
      ...eventText,
      "",
      `Its QR code is your contact card and works offline: anyone who scans it with a phone camera can save ${shared}.`,
      "",
      `Download your badge: ${download}`,
    ].join("\n"),
    attachments: [
      { filename: "mc-conf-badge.png", content: png, contentType: "image/png", cid: BADGE_CID },
    ],
  })
}

/** The VIP invitation: a private link to confirm their details, valid until `expiresAt`. */
export async function sendInviteEmail(invite: {
  to: string
  firstName: string
  token: string
  expiresAt: Date
}) {
  const link = confLinks.invite(invite.token)
  const until = formatClubTime(invite.expiresAt, "EEEE d MMMM yyyy")

  await send({
    to: invite.to,
    subject: `Your invitation to MC Conf ${CONF_EDITION}`,
    html: renderEmail({
      preheader: "Confirm your details to get your VIP badge.",
      title: `You are invited to MC Conf ${CONF_EDITION}`,
      intro: `Hi ${invite.firstName}, ${siteConfig.name} is delighted to welcome you to MC Conf ${CONF_EDITION} as a VIP guest. Confirm your details to receive your badge: its QR code lets attendees save your contact.`,
      rows:
        eventRows +
        emailParagraph(
          `This link is personal: please do not share it. It works until ${escapeHtml(until)}.`,
        ),
      action: { label: "Confirm my invitation", href: link },
    }),
    text: [
      `Hi ${invite.firstName},`,
      "",
      `${siteConfig.name} is delighted to welcome you to MC Conf ${CONF_EDITION} as a VIP guest. Confirm your details to receive your badge: its QR code lets attendees save your contact.`,
      "",
      ...eventText,
      "",
      `Confirm your invitation: ${link}`,
      "",
      `This link is personal: please do not share it. It works until ${until}.`,
    ].join("\n"),
  })
}
