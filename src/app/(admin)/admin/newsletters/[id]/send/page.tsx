import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { SendForm } from "@/components/admin/newsletter/send-form"
import { newsletterRoute } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { renderNewsletterHtml } from "@/lib/newsletter/render"
import { findPlaceholders } from "@/lib/newsletter/send-rules"
import { countSubscribed } from "@/lib/newsletter/subscribers"
import { findTemplate } from "@/lib/newsletter/template-store"

export const metadata: Metadata = { title: "Send newsletter" }

export default async function SendPage({ params }: PageProps<"/admin/newsletters/[id]/send">) {
  await requireStaff({ permissions: { newsletter: ["manage"] } })
  const { id } = await params
  const template = await findTemplate(id)
  if (!template) notFound()
  const [html, count] = await Promise.all([
    renderNewsletterHtml(template.content),
    countSubscribed(),
  ])
  const placeholders = findPlaceholders(JSON.stringify(template.content.blocks))

  return (
    <div className="mx-auto grid w-full max-w-site gap-8 px-4 py-12 sm:px-8 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Link
          href={newsletterRoute(id)}
          className="self-start paragraph-sm font-medium text-primary underline-offset-3 hover:underline"
        >
          Back to the editor
        </Link>
        <h1 className="header-md font-heading text-foreground">Send {template.name}</h1>
        <p className="paragraph-md text-muted-foreground">
          The last saved version is sent. An unsubscribe link is added to every email.
        </p>
        {placeholders.length > 0 && (
          <p role="alert" className="paragraph-sm text-destructive">
            Still to fill in: {placeholders.join(", ")}
          </p>
        )}
        <SendForm
          id={id}
          name={template.name ?? ""}
          count={count}
          blocked={placeholders.length > 0}
        />
      </div>
      {/* Sandboxed: the email's HTML blocks are never run in the admin's origin. */}
      <iframe
        title="Preview of the email"
        sandbox=""
        srcDoc={html}
        className="h-180 w-full rounded-lg border border-border bg-white"
      />
    </div>
  )
}
