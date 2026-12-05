import type { Metadata } from "next"
import Link from "next/link"

import { createNewsletter } from "@/actions/admin/newsletter-templates"
import { AiDraftForm } from "@/components/admin/newsletter/ai-draft-form"
import { TemplateActions } from "@/components/admin/newsletter/template-actions"
import { newsletterRoute } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { formatClubTime } from "@/lib/dates"
import { aiMode } from "@/lib/newsletter/ai"
import { PRESETS } from "@/lib/newsletter/presets"
import { renderNewsletterHtml } from "@/lib/newsletter/render"
import { listTemplates } from "@/lib/newsletter/template-store"

export const metadata: Metadata = { title: "Newsletters" }

export default async function NewslettersPage() {
  await requireStaff({ permissions: { newsletter: ["manage"] } })
  const templates = await listTemplates()
  const ai = aiMode()
  const previews = await Promise.all(
    Object.entries(PRESETS).map(async ([id, preset]) => ({
      id,
      label: preset.label,
      html: await renderNewsletterHtml(preset.build()),
    })),
  )

  return (
    <div className="mx-auto flex w-full max-w-site flex-col gap-8 px-4 py-12 sm:px-8">
      <div className="flex flex-col gap-2">
        <h1 className="header-md font-heading text-foreground">Newsletters</h1>
        <p className="paragraph-md text-muted-foreground">
          Start from a preset, then design the email by dragging blocks. Every save is kept in the
          history.
        </p>
      </div>

      <form
        action={createNewsletter}
        aria-label="Start from a preset"
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6"
      >
        {previews.map((preset) => (
          <button
            key={preset.id}
            type="submit"
            name="preset"
            value={preset.id}
            className="group flex cursor-pointer flex-col gap-2 rounded-lg border border-border bg-card p-2 text-left outline-none hover:border-primary focus-visible:ring-4 focus-visible:ring-ring"
          >
            {/* The email at a third of its size. */}
            <span className="relative block h-48 overflow-hidden rounded-md bg-white">
              <iframe
                title=""
                aria-hidden
                tabIndex={-1}
                sandbox=""
                loading="lazy"
                srcDoc={preset.html}
                className="pointer-events-none absolute top-0 left-0 h-[300%] w-[300%] origin-top-left scale-[0.3334]"
              />
            </span>
            <span className="paragraph-sm font-medium text-card-foreground">{preset.label}</span>
          </button>
        ))}
      </form>

      {ai !== "off" && <AiDraftForm mock={ai === "mock"} />}

      {templates.length === 0 ? (
        <p className="paragraph-md text-muted-foreground">
          No newsletter yet: pick a preset above or let the AI design one.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {templates.map((template) => (
            <li key={template.id} className="flex items-center gap-2 pr-3">
              <Link
                href={newsletterRoute(template.id)}
                className="flex flex-1 flex-wrap items-center justify-between gap-2 px-4 py-3 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring"
              >
                <span className="paragraph-md font-medium text-card-foreground">
                  {template.name}
                </span>
                <span className="paragraph-sm text-muted-foreground">
                  {formatClubTime(template.changedAt, "d MMM yyyy, HH:mm")}
                </span>
              </Link>
              <TemplateActions id={template.id} name={template.name} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
