import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { TemplateEditor } from "@/components/admin/newsletter/template-editor"
import { adminRoutes } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { aiMode } from "@/lib/newsletter/ai"
import { findTemplate } from "@/lib/newsletter/template-store"

export const metadata: Metadata = { title: "Newsletter editor" }

export default async function NewsletterEditorPage({
  params,
}: PageProps<"/admin/newsletters/[id]">) {
  const { user } = await requireStaff({ permissions: { newsletter: ["manage"] } })
  const { id } = await params
  if (!(await findTemplate(id))) notFound()

  return (
    <div className="flex w-full flex-col gap-2 py-3">
      <Link
        href={adminRoutes.newsletters}
        className="self-start px-4 paragraph-sm font-medium text-primary underline-offset-3 hover:underline sm:px-8"
      >
        Back to newsletters
      </Link>
      <TemplateEditor id={id} testRecipient={user.email} ai={aiMode() !== "off"} />
    </div>
  )
}
