import { z } from "zod"

import { button, layout, text } from "@/lib/newsletter/presets"

export const PROMPT_LIMIT = 1000

/** What the AI is asked to answer: words only, placed into our own layout. */
const draftSchema = z.object({
  title: z.string().trim().min(1).max(120),
  intro: z.string().trim().min(1).max(1000),
  sections: z
    .array(
      z.object({
        heading: z.string().trim().min(1).max(120),
        body: z.string().trim().min(1).max(2000),
      }),
    )
    .max(6),
  buttonLabel: z.string().trim().min(1).max(40),
})

export type Draft = z.infer<typeof draftSchema>

/** Reads the model's answer, which may wrap its JSON in a code fence or a sentence. */
export function parseDraft(answer: string): Draft | null {
  const start = answer.indexOf("{")
  const end = answer.lastIndexOf("}")
  if (start === -1 || end < start) return null
  try {
    const parsed = draftSchema.safeParse(JSON.parse(answer.slice(start, end + 1)))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/** The model's words are text, never markup. */
function escape(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("\n", "<br>")
}

export function buildDraft(draft: Draft) {
  return layout(escape(draft.title), [
    text(escape(draft.intro)),
    ...draft.sections.map((section) =>
      text(`<strong>${escape(section.heading)}</strong><br>${escape(section.body)}`),
    ),
    button(draft.buttonLabel),
  ])
}
