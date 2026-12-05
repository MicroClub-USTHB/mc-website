import {
  createButtonBlock,
  createDefaultTemplateContent,
  createDividerBlock,
  createImageBlock,
  createParagraphBlock,
  createSocialIconsBlock,
  createTitleBlock,
  type Block,
  type TemplateContent,
} from "@templatical/types"

import { siteConfig, siteRoutes } from "@/config/site"
import { EMAIL_COLOR } from "@/lib/email-colors"

export const EMAIL_FONTS = { body: "DM Sans", heading: "Plus Jakarta Sans" } as const

const SOCIAL = [
  { platform: "instagram", url: "https://www.instagram.com/microclub_usthb/" },
  { platform: "facebook", url: "https://www.facebook.com/Micro.Club.USTHB/" },
  { platform: "linkedin", url: "https://www.linkedin.com/company/micro-club-usthb-85/" },
  { platform: "github", url: "https://github.com/MicroClub-USTHB" },
] as const

function styles(top: number, bottom: number, backgroundColor?: string) {
  return { padding: { top, right: 32, bottom, left: 32 }, backgroundColor }
}

/** The logo on the club's blue band. Served by the website, so it needs the public address. */
function header() {
  const site = process.env.BETTER_AUTH_URL || siteConfig.url
  return createImageBlock({
    src: `${site}/brand/mc-logo-email.png`,
    alt: siteConfig.name,
    width: 110,
    linkUrl: siteConfig.url,
    styles: styles(28, 28, EMAIL_COLOR.primary),
  })
}

export function heading(text: string, size: 1 | 2 = 2) {
  return createTitleBlock({
    content: `<p>${text}</p>`,
    level: size,
    color: EMAIL_COLOR.foreground,
    textAlign: "left",
    fontFamily: EMAIL_FONTS.heading,
    styles: styles(size === 1 ? 32 : 16, 8),
  })
}

export function text(content: string, color: string = EMAIL_COLOR.foreground) {
  return createParagraphBlock({
    content: `<p style="color: ${color}; line-height: 1.6">${content}</p>`,
    styles: styles(8, 8),
  })
}

/** A highlighted box, for dates, places and other facts. */
export function card(content: string) {
  return createParagraphBlock({
    content: `<p style="color: ${EMAIL_COLOR.foreground}; line-height: 1.8">${content}</p>`,
    styles: {
      padding: { top: 16, right: 32, bottom: 16, left: 32 },
      backgroundColor: EMAIL_COLOR.background,
    },
  })
}

export function button(label: string, url: string = siteConfig.url) {
  return createButtonBlock({
    text: label,
    url,
    backgroundColor: EMAIL_COLOR.primary,
    textColor: EMAIL_COLOR.primaryForeground,
    borderRadius: 8,
    fontSize: 16,
    styles: styles(20, 28),
  })
}

function footer(): Block[] {
  const note = (value: string) =>
    createParagraphBlock({
      content: `<p style="text-align: center; font-size: 12px; color: ${EMAIL_COLOR.muted}">${value}</p>`,
      styles: styles(4, 4),
    })
  return [
    createDividerBlock({ color: EMAIL_COLOR.border, styles: styles(8, 8) }),
    createSocialIconsBlock({
      icons: SOCIAL.map((icon) => ({ id: icon.platform, ...icon })),
      iconSize: "small",
      styles: styles(12, 8),
    }),
    note(`${siteConfig.name} · Algeria's first student scientific club, since 1985`),
    note(
      `CS Faculty, USTHB, Bab Ezzouar, Algiers · <a href="${siteConfig.url}">microclub.info</a>`,
    ),
  ]
}

export function content(blocks: Block[]): TemplateContent {
  const template = createDefaultTemplateContent(EMAIL_FONTS.body, {
    backgroundColor: EMAIL_COLOR.card,
    textColor: EMAIL_COLOR.foreground,
    linkColor: EMAIL_COLOR.primary,
  })
  return { ...template, blocks }
}

/** The shared frame of every newsletter: the club header, the title, the body and the footer. */
export function layout(title: string, body: Block[]) {
  return content([header(), heading(title, 1), ...body, ...footer()])
}

/** Ready-made starting points, in Micro Club colors and fonts. */
export const PRESETS = {
  blank: { label: "Blank", build: () => content([]) },
  monthly: {
    label: "Monthly newsletter",
    build: () =>
      layout("This month at Micro Club", [
        text("Hello! Here is what happened this month and what is coming next."),
        heading("[Story title]"),
        text("Write your first story here."),
        heading("Coming next"),
        card("<strong>[Event]</strong> · [date]<br><strong>[Event]</strong> · [date]"),
        button("Visit our website"),
      ]),
  },
  event: {
    label: "Event announcement",
    build: () =>
      layout("You are invited: [event name]", [
        text("Join us for [one sentence about the event]."),
        card("<strong>Date:</strong> [day and time]<br><strong>Place:</strong> [room], USTHB"),
        button("Save your place"),
      ]),
  },
  workshop: {
    label: "Workshop or hackathon",
    build: () =>
      layout("[Workshop name]", [
        text("What you will learn: [skills and tools]."),
        text("Who it is for: [level]. Bring your laptop."),
        card("<strong>When:</strong> [day and time]<br><strong>Where:</strong> [room]"),
        button("Register"),
      ]),
  },
  recruitment: {
    label: "Recruitment opening",
    build: () =>
      layout("Join Micro Club", [
        text("Registrations are open until [closing date]."),
        text("Work on real projects, learn with others and help run our events."),
        button("Register now", `${siteConfig.url}${siteRoutes.registrations}`),
      ]),
  },
  announcement: {
    label: "Short announcement",
    build: () => layout("[Announcement]", [text("Write the news here.")]),
  },
} as const

export type PresetId = keyof typeof PRESETS

export function isPresetId(value: unknown): value is PresetId {
  return typeof value === "string" && Object.hasOwn(PRESETS, value)
}
