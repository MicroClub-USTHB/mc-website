import {
  createButtonBlock,
  createDefaultTemplateContent,
  createParagraphBlock,
  createTitleBlock,
  type Block,
  type TemplateContent,
} from "@templatical/types"

import { siteConfig, siteRoutes } from "@/config/site"
import { EMAIL_COLOR } from "@/lib/email-colors"

export const EMAIL_FONTS = { body: "DM Sans", heading: "Plus Jakarta Sans" } as const

function styles(top: number, bottom: number, backgroundColor?: string) {
  return { padding: { top, right: 32, bottom, left: 32 }, backgroundColor }
}

export function heading(text: string, color: string, backgroundColor?: string) {
  return createTitleBlock({
    content: `<p>${text}</p>`,
    level: 2,
    color,
    textAlign: "center",
    fontFamily: EMAIL_FONTS.heading,
    styles: styles(24, 24, backgroundColor),
  })
}

export function text(content: string, color: string = EMAIL_COLOR.foreground) {
  return createParagraphBlock({
    content: `<p style="color: ${color}">${content}</p>`,
    styles: styles(8, 8),
  })
}

export function content(blocks: Block[]): TemplateContent {
  const template = createDefaultTemplateContent(EMAIL_FONTS.body, {
    backgroundColor: EMAIL_COLOR.card,
    textColor: EMAIL_COLOR.foreground,
    linkColor: EMAIL_COLOR.primary,
  })
  return { ...template, blocks }
}

export function button(label: string, url: string = siteConfig.url) {
  return createButtonBlock({
    text: label,
    url,
    backgroundColor: EMAIL_COLOR.primary,
    textColor: EMAIL_COLOR.primaryForeground,
    borderRadius: 8,
    styles: styles(16, 24),
  })
}

/** The shared frame of every newsletter: the club header, the title, the body and the footer. */
export function layout(title: string, body: Block[]) {
  return content([
    heading(siteConfig.name, EMAIL_COLOR.primaryForeground, EMAIL_COLOR.primary),
    heading(title, EMAIL_COLOR.foreground),
    ...body,
    text(`${siteConfig.name} · ${siteConfig.url}`, EMAIL_COLOR.muted),
  ])
}

/** Ready-made starting points, in Micro Club colors and fonts. */
export const PRESETS = {
  blank: { label: "Blank", build: () => content([]) },
  monthly: {
    label: "Monthly newsletter",
    build: () =>
      layout("This month at Micro Club", [
        text("Hello! Here is what happened this month and what is coming next."),
        text("Write your first story here."),
        button("Visit our website"),
      ]),
  },
  event: {
    label: "Event announcement",
    build: () =>
      layout("You are invited: [event name]", [
        text("Join us for [one sentence about the event]."),
        text("<strong>Date:</strong> [day and time]"),
        text("<strong>Place:</strong> [room], USTHB"),
        button("Save your place"),
      ]),
  },
  workshop: {
    label: "Workshop or hackathon",
    build: () =>
      layout("[Workshop name]", [
        text("What you will learn: [skills and tools]."),
        text("Who it is for: [level]. Bring your laptop."),
        text("<strong>When:</strong> [day and time] · <strong>Where:</strong> [room]"),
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
