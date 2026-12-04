import {
  createButtonBlock,
  createDefaultTemplateContent,
  createParagraphBlock,
  createTitleBlock,
  type Block,
  type TemplateContent,
} from "@templatical/types"

import { siteConfig } from "@/config/site"
import { EMAIL_COLOR } from "@/lib/email-colors"

export const EMAIL_FONTS = { body: "DM Sans", heading: "Plus Jakarta Sans" } as const

function styles(top: number, bottom: number, backgroundColor?: string) {
  return { padding: { top, right: 32, bottom, left: 32 }, backgroundColor }
}

function heading(text: string, color: string, backgroundColor?: string) {
  return createTitleBlock({
    content: `<p>${text}</p>`,
    level: 2,
    color,
    textAlign: "center",
    fontFamily: EMAIL_FONTS.heading,
    styles: styles(24, 24, backgroundColor),
  })
}

function text(content: string, color: string = EMAIL_COLOR.foreground) {
  return createParagraphBlock({
    content: `<p style="color: ${color}">${content}</p>`,
    styles: styles(8, 8),
  })
}

function content(blocks: Block[]): TemplateContent {
  const template = createDefaultTemplateContent(EMAIL_FONTS.body, {
    backgroundColor: EMAIL_COLOR.card,
    textColor: EMAIL_COLOR.foreground,
    linkColor: EMAIL_COLOR.primary,
  })
  return { ...template, blocks }
}

/** Ready-made starting points, in Micro Club colors and fonts. */
export const PRESETS = {
  blank: { label: "Blank", build: () => content([]) },
  monthly: {
    label: "Monthly newsletter",
    build: () =>
      content([
        heading(siteConfig.name, EMAIL_COLOR.primaryForeground, EMAIL_COLOR.primary),
        heading("This month at Micro Club", EMAIL_COLOR.foreground),
        text("Hello! Here is what happened this month and what is coming next."),
        text("Write your first story here."),
        createButtonBlock({
          text: "Visit our website",
          url: siteConfig.url,
          backgroundColor: EMAIL_COLOR.primary,
          textColor: EMAIL_COLOR.primaryForeground,
          borderRadius: 8,
          styles: styles(16, 24),
        }),
        text(`${siteConfig.name} · ${siteConfig.url}`, EMAIL_COLOR.muted),
      ]),
  },
} as const

export type PresetId = keyof typeof PRESETS

export function isPresetId(value: unknown): value is PresetId {
  return typeof value === "string" && Object.hasOwn(PRESETS, value)
}
