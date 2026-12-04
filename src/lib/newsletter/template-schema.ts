import { isRenderableTemplateContent, type TemplateContent } from "@templatical/types"

export const TEMPLATE_LIMITS = { name: 120, contentBytes: 500_000 } as const

/** Versions kept per template, the oldest dropped first. */
export const VERSIONS_KEPT = 50

export function parseTemplateName(value: unknown) {
  if (typeof value !== "string") return null
  const name = value.trim()
  return name && name.length <= TEMPLATE_LIMITS.name ? name : null
}

/** The editor's JSON as sent by the browser: shaped like a template and of a bounded size. */
export function parseTemplateContent(value: unknown): TemplateContent | null {
  if (!isRenderableTemplateContent(value)) return null
  const size = new TextEncoder().encode(JSON.stringify(value)).length
  return size <= TEMPLATE_LIMITS.contentBytes ? (value as TemplateContent) : null
}
