import {
  createDividerBlock,
  createParagraphBlock,
  createSectionBlock,
  createTitleBlock,
  type Block,
} from "@templatical/types"
import { z } from "zod"

import { EMAIL_COLOR } from "@/lib/email-colors"
import { button, card, EMAIL_FONTS, heading, layout, text } from "@/lib/newsletter/presets"

export const PROMPT_LIMIT = 1000

const line = z.string().trim().min(1).max(140)
const prose = z.string().trim().min(1).max(2000)

/** The pieces the AI can compose an email from. It chooses them and writes; we draw them. */
const pieceSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), text: line }),
  z.object({ type: z.literal("text"), text: prose }),
  z.object({ type: z.literal("banner"), title: line, text: prose.optional() }),
  z.object({ type: z.literal("card"), lines: z.array(line).min(1).max(8) }),
  z.object({ type: z.literal("list"), items: z.array(line).min(1).max(10) }),
  z.object({
    type: z.literal("columns"),
    columns: z
      .array(z.object({ title: line, text: prose }))
      .min(2)
      .max(3),
  }),
  z.object({ type: z.literal("quote"), text: prose, by: line.optional() }),
  z.object({ type: z.literal("button"), label: z.string().trim().min(1).max(40) }),
  z.object({ type: z.literal("divider") }),
])

type Piece = z.infer<typeof pieceSchema>

const designSchema = z.object({
  title: z.string().trim().min(1).max(120),
  pieces: z.array(pieceSchema).min(1).max(24),
})

export type Design = z.infer<typeof designSchema>

export const DESIGN_FORMAT = `{"title": string, "pieces": [piece]} where each piece is one of:
{"type":"banner","title":string,"text"?:string} a colored band for the main announcement;
{"type":"heading","text":string};
{"type":"text","text":string};
{"type":"card","lines":string[]} a highlighted box for dates, places, facts;
{"type":"list","items":string[]};
{"type":"columns","columns":[{"title":string,"text":string}]} 2 or 3 short items side by side;
{"type":"quote","text":string,"by"?:string};
{"type":"button","label":string};
{"type":"divider"}`

/** Reads the model's answer, which may wrap its JSON in a code fence or a sentence. */
export function parseDesign(answer: string): Design | null {
  const start = answer.indexOf("{")
  const end = answer.lastIndexOf("}")
  if (start === -1 || end < start) return null
  try {
    return designSchema.safeParse(JSON.parse(answer.slice(start, end + 1))).data ?? null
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

function spaced(top: number, bottom: number, backgroundColor?: string) {
  return { padding: { top, right: 32, bottom, left: 32 }, backgroundColor }
}

function banner(title: string, body?: string): Block[] {
  const band = { color: EMAIL_COLOR.primaryForeground }
  return [
    createTitleBlock({
      content: `<p>${escape(title)}</p>`,
      level: 2,
      textAlign: "center",
      fontFamily: EMAIL_FONTS.heading,
      ...band,
      styles: spaced(32, body ? 4 : 32, EMAIL_COLOR.primary),
    }),
    ...(body
      ? [
          createParagraphBlock({
            content: `<p style="text-align: center; color: ${band.color}">${escape(body)}</p>`,
            styles: spaced(4, 32, EMAIL_COLOR.primary),
          }),
        ]
      : []),
  ]
}

function draw(piece: Piece): Block[] {
  switch (piece.type) {
    case "heading":
      return [heading(escape(piece.text))]
    case "text":
      return [text(escape(piece.text))]
    case "banner":
      return banner(piece.title, piece.text)
    case "card":
      return [card(piece.lines.map(escape).join("<br>"))]
    case "list":
      return [text(piece.items.map((item) => `• ${escape(item)}`).join("<br>"))]
    case "columns":
      return [
        createSectionBlock({
          columns: piece.columns.length === 3 ? "3" : "2",
          children: piece.columns.map((column) => [
            createParagraphBlock({
              content: `<p style="color: ${EMAIL_COLOR.foreground}; line-height: 1.6"><strong>${escape(column.title)}</strong><br>${escape(column.text)}</p>`,
              styles: {
                padding: { top: 12, right: 12, bottom: 12, left: 12 },
                backgroundColor: EMAIL_COLOR.background,
              },
            }),
          ]),
        }),
      ]
    case "quote":
      return [
        text(
          `<em>“${escape(piece.text)}”</em>${piece.by ? `<br>${escape(piece.by)}` : ""}`,
          EMAIL_COLOR.muted,
        ),
      ]
    case "button":
      return [button(escape(piece.label))]
    case "divider":
      return [createDividerBlock({ color: EMAIL_COLOR.border, styles: spaced(8, 8) })]
  }
}

/** The design in the club's frame (logo header, footer) and colors. */
export function buildDesign({ title, pieces }: Design) {
  return layout(escape(title), pieces.flatMap(draw))
}

/** The words of an email, for the AI to redesign. */
export function emailText(blocks: unknown): string {
  const found: string[] = []
  const visit = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(visit)
    if (!value || typeof value !== "object") return
    for (const [key, entry] of Object.entries(value)) {
      if ((key === "content" || key === "text") && typeof entry === "string") {
        found.push(entry.replace(/<br\s*\/?>|<\/p>/g, "\n").replace(/<[^>]*>/g, ""))
      } else visit(entry)
    }
  }
  visit(blocks)
  return found
    .join("\n")
    .replace(/\n{2,}/g, "\n")
    .trim()
}
