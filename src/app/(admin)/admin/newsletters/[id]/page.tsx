import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { AiDesigner } from "@/components/admin/newsletter/ai-designer"
import { TemplateEditor } from "@/components/admin/newsletter/template-editor"
import { adminRoutes, newsletterRoute } from "@/config/admin"
import { imageUploadsEnabled } from "@/lib/media/cloudinary-images"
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
      <div className="flex items-center justify-between gap-4 px-4 sm:px-8">
        <Link
          href={adminRoutes.newsletters}
          className="paragraph-sm font-medium text-primary underline-offset-3 hover:underline"
        >
          Back to newsletters
        </Link>
        <Link
          href={`${newsletterRoute(id)}/send`}
          prefetch={false}
          className="paragraph-sm font-medium text-primary underline-offset-3 hover:underline"
        >
          Send to subscribers (save first)
        </Link>
      </div>
      {aiMode() !== "off" && <AiDesigner id={id} />}
      <TemplateEditor
        uploads={imageUploadsEnabled()}
        id={id}
        testRecipient={user.email}
        ai={aiMode() !== "off"}
      />
    </div>
  )
}
