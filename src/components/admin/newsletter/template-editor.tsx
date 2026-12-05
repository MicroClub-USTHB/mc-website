"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import type { TemplaticalEditor } from "@templatical/editor"
import type { AiProvider } from "@templatical/types"
import "@templatical/editor/style.css"

import {
  compileNewsletterMjml,
  listNewsletterVersions,
  loadNewsletter,
  loadNewsletterVersion,
  restoreNewsletterVersion,
  rewriteNewsletterText,
  saveNewsletter,
  sendNewsletterTest,
} from "@/actions/admin/newsletter-templates"
import { pickImage, uploadImage } from "@/components/admin/media/upload-image"
import { IMAGE_TYPES } from "@/lib/media/rules"
import { EMAIL_COLOR } from "@/lib/email-colors"
import { EMAIL_FONTS } from "@/lib/newsletter/presets"

/** The editor's colors, pointed at the mcoli-ui tokens, so it follows the admin theme. */
const TOKENS = {
  bg: "var(--card)",
  "bg-elevated": "var(--popover)",
  "bg-hover": "var(--muted)",
  "bg-active": "var(--secondary)",
  border: "var(--border)",
  "border-light": "var(--border)",
  text: "var(--foreground)",
  "text-muted": "var(--muted-foreground)",
  "text-dim": "var(--muted-foreground)",
  primary: "var(--primary)",
  "primary-hover": "color-mix(in srgb, var(--primary) 85%, var(--foreground))",
  "primary-light": "var(--secondary)",
  secondary: "var(--accent-foreground)",
  "secondary-hover": "var(--accent-foreground)",
  "secondary-light": "var(--accent)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--error)",
  "canvas-bg": "var(--muted)",
  ring: "var(--ring)",
}

const THEME = {
  ...Object.fromEntries(
    Object.entries(TOKENS).map(([name, value]) => [`--tpl-user-${name}`, value]),
  ),
  "--tpl-user-on-primary": "var(--primary-foreground)",
  "--tpl-user-radius": "var(--radius)",
  "--tpl-user-font-family": "var(--font-dm-sans), sans-serif",
} as CSSProperties

const FONTS = {
  defaultFont: EMAIL_FONTS.body,
  defaultFallback: "Arial, sans-serif",
  customFonts: Object.values(EMAIL_FONTS).map((name) => ({
    name,
    url: `https://fonts.googleapis.com/css2?family=${name.replaceAll(" ", "+")}:wght@400;500;700&display=swap`,
    fallback: "Arial, sans-serif",
  })),
}

/** "Rewrite with AI" in the paragraph toolbar. Chat and the other AI features are off. */
const AI: AiProvider = {
  chat: false,
  fixFinding: false,
  altText: false,
  chatAttachments: false,
  async rewrite({ html, preset, language, instruction }, on) {
    const result = await rewriteNewsletterText({ html, preset, language, instruction })
    if (!result.ok) throw new Error(result.message)
    on.onText(result.html)
    return { html: result.html }
  },
}

/**
 * Drag and drop editor of one newsletter template, with its save button, history, test email and
 * AI rewrite.
 */
export function TemplateEditor({
  id,
  testRecipient,
  ai,
  uploads,
}: {
  id: string
  testRecipient: string
  ai: boolean
  uploads: boolean
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string>()

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let cancelled = false
    let editor: TemplaticalEditor | undefined
    const report = () => {
      if (!cancelled) setError("Something went wrong. Check your connection and try again.")
    }

    async function start(target: HTMLDivElement) {
      // Imported here: the editor runs only in the browser.
      const { init } = await import("@templatical/editor")
      if (cancelled) return
      const instance = await init({
        container: target,
        templates: { load: loadNewsletter, create: false, save: saveNewsletter },
        versionHistory: {
          list: listNewsletterVersions,
          get: loadNewsletterVersion,
          create: false,
          restore: restoreNewsletterVersion,
        },
        render: { compileMjml: compileNewsletterMjml },
        fonts: FONTS,
        ai: ai ? AI : undefined,
        // Without it, picture fields take an address only.
        onRequestMedia: uploads
          ? async (context) => {
              const file = context?.files?.[0] ?? (await pickImage(IMAGE_TYPES))
              if (!file) return null
              try {
                return { url: await uploadImage(file) }
              } catch (uploadError) {
                setError((uploadError as Error).message)
                return null
              }
            }
          : undefined,
        // Tests go to the signed-in member only (the server decides, whatever is sent here).
        testEmail: {
          allowedRecipients: [testRecipient],
          send: async ({ content }) => {
            const result = await sendNewsletterTest(id, content)
            if (!result.ok) throw new Error(result.message)
          },
        },
        blockDefaults: {
          title: { color: EMAIL_COLOR.foreground, fontFamily: EMAIL_FONTS.heading },
          button: {
            backgroundColor: EMAIL_COLOR.primary,
            textColor: EMAIL_COLOR.primaryForeground,
            borderRadius: 8,
          },
          divider: { color: EMAIL_COLOR.border },
        },
        onError: report,
      })
      if (cancelled) return instance.unmount()
      editor = instance
      await instance.load(id)
    }

    start(container).catch(report)

    return () => {
      cancelled = true
      editor?.unmount()
    }
  }, [id, testRecipient, ai, uploads])

  return (
    <>
      <p role="alert" className="px-4 paragraph-sm text-destructive empty:hidden sm:px-8">
        {error}
      </p>
      <div ref={containerRef} style={THEME} className="h-[calc(100svh-11rem)] min-h-130 w-full" />
    </>
  )
}
