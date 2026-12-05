"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import mjml2html from "mjml"

import { adminRoutes, newsletterRoute } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { sendEmail } from "@/lib/email"
import { rewriteHtml, writeDesign } from "@/lib/newsletter/ai"
import { createCampaign, hasActiveCampaign, setCampaignStatus } from "@/lib/newsletter/campaigns"
import { buildDesign, emailText, PROMPT_LIMIT } from "@/lib/newsletter/design"
import { renderNewsletterHtml } from "@/lib/newsletter/render"
import { findPlaceholders, parseSubject, withUnsubscribe } from "@/lib/newsletter/send-rules"
import { isPresetId, PRESETS } from "@/lib/newsletter/presets"
import {
  parseTemplateContent,
  parseTemplateName,
  TEMPLATE_LIMITS,
} from "@/lib/newsletter/template-schema"
import {
  createTemplate,
  deleteTemplate,
  findTemplate,
  findVersionContent,
  listVersions,
  updateTemplate,
} from "@/lib/newsletter/template-store"
import { isRateLimited } from "@/lib/rate-limit"
import { fromDateTimeInput } from "@/lib/registrations/interview"

/** MJML is several times longer than the template it comes from. */
const MJML_LIMIT = TEMPLATE_LIMITS.contentBytes * 4

async function requireNewsletter() {
  const { user } = await requireStaff({ permissions: { newsletter: ["manage"] } })
  return { id: user.id, name: user.name, email: user.email }
}

/** AI calls and test emails cost money or quota: a limit per staff member. */
function tooMany(kind: "ai" | "test", userId: string) {
  return isRateLimited(`newsletter-${kind}:${userId}`, 20, 10 * 60 * 1000)
}

const SLOW_DOWN = "Too many requests. Try again in a few minutes."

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

export async function duplicateNewsletter(id: string) {
  const author = await requireNewsletter()
  const source = await findTemplate(id)
  if (!source) return
  const name = `${source.name} (copy)`.slice(0, TEMPLATE_LIMITS.name)
  await createTemplate(name, source.content, author)
  revalidatePath(adminRoutes.newsletters)
}

export async function deleteNewsletter(id: string) {
  await requireNewsletter()
  await deleteTemplate(id)
  revalidatePath(adminRoutes.newsletters)
}

/** "Write with AI" form: drafts a newsletter from a description and opens it. */
export async function generateNewsletter(
  _previous: { error?: string },
  formData: FormData,
): Promise<{ error?: string; prompt?: string }> {
  const author = await requireNewsletter()
  const value = formData.get("prompt")
  const prompt = typeof value === "string" ? value.trim() : ""
  if (!prompt || prompt.length > PROMPT_LIMIT) {
    return { error: `Describe the newsletter in 1 to ${PROMPT_LIMIT} characters.`, prompt }
  }
  if (await tooMany("ai", author.id)) return { error: SLOW_DOWN, prompt }

  let id: string
  try {
    const design = await writeDesign(prompt)
    id = (await createTemplate(design.title, buildDesign(design), author)).id
  } catch (error) {
    console.error("Newsletter: AI draft failed", error)
    return { error: "The AI could not write this draft. Try again.", prompt }
  }
  revalidatePath(adminRoutes.newsletters)
  redirect(newsletterRoute(id))
}

/** "Design with AI" in the editor: replaces the design; the history keeps the previous one. */
export async function redesignNewsletter(id: string, prompt: string) {
  const author = await requireNewsletter()
  const request = String(prompt).trim()
  if (!request || request.length > PROMPT_LIMIT) {
    return { ok: false as const, message: "Describe what you want first." }
  }
  if (await tooMany("ai", author.id)) return { ok: false as const, message: SLOW_DOWN }
  try {
    const template = await findTemplate(id)
    if (!template) return { ok: false as const, message: "This newsletter no longer exists." }
    const current = emailText(template.content.blocks)
    const design = await writeDesign(request, current)
    await updateTemplate(id, { content: buildDesign(design) }, author)
  } catch (error) {
    console.error("Newsletter: AI design failed", error)
    return { ok: false as const, message: "The AI could not design it. Try again." }
  }
  return { ok: true as const }
}

const REWRITE_TASKS: Record<string, string> = {
  shorten: "Make it shorter.",
  expand: "Make it a bit longer, without new facts.",
  friendlier: "Make it friendlier.",
  formal: "Make it more formal.",
  fixGrammar: "Fix grammar and spelling only.",
}

/** "Rewrite with AI" on a paragraph. */
export async function rewriteNewsletterText(input: {
  html: string
  preset: string | null
  language: string | null
  instruction: string | null
}) {
  const author = await requireNewsletter()
  const { html, preset, language, instruction } = input
  const task = [
    preset === "translate" ? `Translate it to ${language}.` : REWRITE_TASKS[preset ?? ""],
    instruction?.slice(0, 500),
  ]
    .filter(Boolean)
    .join(" ")
  if (typeof html !== "string" || !html || html.length > 20_000 || !task) {
    return { ok: false as const, message: "Nothing to rewrite." }
  }
  if (await tooMany("ai", author.id)) return { ok: false as const, message: SLOW_DOWN }
  try {
    return { ok: true as const, html: await rewriteHtml(html, task) }
  } catch (error) {
    console.error("Newsletter: AI rewrite failed", error)
    return { ok: false as const, message: "The AI could not rewrite this. Try again." }
  }
}

/** Sends the template to the signed-in staff member only. */
export async function sendNewsletterTest(id: string, content: unknown, subject?: string) {
  const author = await requireNewsletter()
  const parsed = parseTemplateContent(content)
  const template = await findTemplate(id)
  if (!parsed || !template) return { ok: false as const, message: "This template is not valid." }
  if (await tooMany("test", author.id)) return { ok: false as const, message: SLOW_DOWN }

  const from = process.env.NEWSLETTER_FROM_EMAIL || process.env.AUTH_FROM_EMAIL
  if (!from) return { ok: false as const, message: "NEWSLETTER_FROM_EMAIL is missing." }
  try {
    await sendEmail({
      from,
      to: author.email,
      subject: `[Test] ${parseSubject(subject) ?? template.name}`,
      html: withUnsubscribe(await renderNewsletterHtml(parsed), "#"),
      text: `Test of the newsletter "${template.name}". Open it in an HTML email app.`,
    })
  } catch (error) {
    console.error("Newsletter: test email failed", error)
    return { ok: false as const, message: "The test email could not be sent." }
  }
  return { ok: true as const }
}

/** "Send me a test" on the send screen: the saved newsletter, with the subject typed there. */
export async function sendSavedTest(id: string, subject: string) {
  await requireNewsletter()
  const template = await findTemplate(id)
  if (!template) return { ok: false as const, message: "This newsletter no longer exists." }
  return sendNewsletterTest(id, template.content, parseSubject(subject) ?? undefined)
}

/** "Send" form: queues the saved newsletter for every subscriber. */
export async function sendNewsletter(
  id: string,
  _previous: { error?: string },
  formData: FormData,
): Promise<{ error?: string }> {
  const author = await requireNewsletter()
  const subject = parseSubject(formData.get("subject"))
  if (!subject) return { error: "Write a subject." }
  if (formData.get("confirm") !== "on") return { error: "Tick the box to confirm." }
  try {
    const template = await findTemplate(id)
    if (!template) return { error: "This newsletter no longer exists." }
    const left = findPlaceholders(`${subject} ${JSON.stringify(template.content.blocks)}`)
    if (left.length > 0) return { error: `Fill in before sending: ${left.join(", ")}` }
    if (await hasActiveCampaign(id)) return { error: "This newsletter is already being sent." }
    const later = String(formData.get("scheduledAt") ?? "")
    const scheduledAt = fromDateTimeInput(later)
    if (later && (!scheduledAt || scheduledAt.getTime() <= Date.now())) {
      return { error: "Choose a time in the future." }
    }
    const html = await renderNewsletterHtml(template.content)
    await createCampaign({ templateId: id, subject, html, author, scheduledAt })
  } catch (error) {
    console.error("Newsletter: queueing failed", error)
    return { error: "The newsletter could not be queued. Check the history before trying again." }
  }
  revalidatePath(adminRoutes.campaigns)
  redirect(adminRoutes.campaigns)
}

export async function changeCampaign(id: string, status: "paused" | "sending" | "cancelled") {
  await requireNewsletter()
  if (!["paused", "sending", "cancelled"].includes(status)) return
  await setCampaignStatus(id, status)
  revalidatePath(adminRoutes.campaigns)
}
