import type { Metadata } from "next"
import Link from "next/link"

import { createNewsletter } from "@/actions/admin/newsletter-templates"
import { AiDraftForm } from "@/components/admin/newsletter/ai-draft-form"
import { TemplateActions } from "@/components/admin/newsletter/template-actions"
import { McButton } from "@/components/ui/mc-button"
import { newsletterRoute } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { formatClubTime } from "@/lib/dates"
import { aiMode } from "@/lib/newsletter/ai"
import { PRESETS } from "@/lib/newsletter/presets"
import { listTemplates } from "@/lib/newsletter/template-store"

export const metadata: Metadata = { title: "Newsletters" }

export default async function NewslettersPage() {
  await requireStaff({ permissions: { newsletter: ["manage"] } })
  const templates = await listTemplates()
  const ai = aiMode()

  return (
    <div className="mx-auto flex w-full max-w-site flex-col gap-8 px-4 py-12 sm:px-8">
      <div className="flex flex-col gap-2">
        <h1 className="header-md font-heading text-foreground">Newsletters</h1>
        <p className="paragraph-md text-muted-foreground">
          Start from a preset, then design the email by dragging blocks. Every save is kept in the
          history.
        </p>
      </div>

      <form action={createNewsletter} className="flex flex-wrap gap-3">
        {Object.entries(PRESETS).map(([id, preset]) => (
          <McButton key={id} type="submit" name="preset" value={id} variant="secondary">
            New: {preset.label}
          </McButton>
        ))}
      </form>

      {ai !== "off" && <AiDraftForm mock={ai === "mock"} />}

      {templates.length === 0 ? (
        <p className="paragraph-md text-muted-foreground">No newsletter yet.</p>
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
