"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import mjml2html from "mjml"

import { adminRoutes, newsletterRoute } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { isPresetId, PRESETS } from "@/lib/newsletter/presets"
import {
  parseTemplateContent,
  parseTemplateName,
  TEMPLATE_LIMITS,
} from "@/lib/newsletter/template-schema"
import {
  createTemplate,
  findTemplate,
  findVersionContent,
  listVersions,
  updateTemplate,
} from "@/lib/newsletter/template-store"

/** MJML is several times longer than the template it comes from. */
const MJML_LIMIT = TEMPLATE_LIMITS.contentBytes * 4

async function requireNewsletter() {
  const { user } = await requireStaff({ permissions: { newsletter: ["manage"] } })
  return { id: user.id, name: user.name }
}

/** "New newsletter" form: copies a preset and opens it in the editor. */
export async function createNewsletter(formData: FormData) {
  const author = await requireNewsletter()
  const preset = formData.get("preset")
  if (!isPresetId(preset)) throw new Error("Unknown preset")
  const { label, build } = PRESETS[preset]
  const template = await createTemplate(label, build(), author)
  revalidatePath(adminRoutes.newsletters)
  redirect(newsletterRoute(template.id))
}

export async function loadNewsletter(id: string) {
  await requireNewsletter()
  const template = await findTemplate(id)
  if (!template) throw new Error("Template not found")
  return template
}

export async function saveNewsletter(id: string, patch: { name?: unknown; content?: unknown }) {
  const author = await requireNewsletter()
  const update: Parameters<typeof updateTemplate>[1] = {}
  if (patch.name !== undefined) {
    const name = parseTemplateName(patch.name)
    if (!name) throw new Error("Invalid name")
    update.name = name
  }
  if (patch.content !== undefined) {
    const content = parseTemplateContent(patch.content)
    if (!content) throw new Error("Invalid template")
    update.content = content
  }
  const template = await updateTemplate(id, update, author)
  if (!template) throw new Error("Template not found")
  revalidatePath(adminRoutes.newsletters)
  return template
}

export async function listNewsletterVersions(id: string) {
  await requireNewsletter()
  return { versions: await listVersions(id) }
}

export async function loadNewsletterVersion(id: string, versionId: string) {
  await requireNewsletter()
  const content = await findVersionContent(id, versionId)
  if (!content) throw new Error("Version not found")
  return content
}

/** Restoring saves the old content again, so history only grows. */
export async function restoreNewsletterVersion(id: string, versionId: string) {
  const content = await loadNewsletterVersion(id, versionId)
  return saveNewsletter(id, { content })
}

/** Compiles the editor's MJML to email HTML, on the server. */
export async function compileNewsletterMjml(mjml: string) {
  await requireNewsletter()
  if (typeof mjml !== "string" || mjml.length > MJML_LIMIT) throw new Error("Invalid MJML")
  const { html } = await mjml2html(mjml)
  return html
}
