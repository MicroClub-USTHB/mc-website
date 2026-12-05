import "server-only"

import { renderToMjml } from "@templatical/renderer"
import type { TemplateContent } from "@templatical/types"
import mjml2html from "mjml"

/** The email-ready HTML of a template. */
export async function renderNewsletterHtml(content: TemplateContent) {
  const { html } = await mjml2html(await renderToMjml(content))
  return html
}
