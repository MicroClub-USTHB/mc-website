"use client"

import { useEffect, useState } from "react"
import { BlockNoteSchema, defaultBlockSpecs, type PartialBlock } from "@blocknote/core"
import { BlockNoteView } from "@blocknote/mantine"
import { useCreateBlockNote } from "@blocknote/react"
import "@blocknote/mantine/style.css"

import { rewriteBlogParagraph } from "@/actions/admin/blog"
import { uploadImage } from "@/components/admin/media/upload-image"
import { McButton } from "@/components/ui/mc-button"
import { BLOCK_TYPES, inlineText, type Block, type Inline } from "@/lib/blog/schema"

/** Only the blocks the website draws. */
const schema = BlockNoteSchema.create({
  blockSpecs: Object.fromEntries(
    BLOCK_TYPES.map((type) => [type, defaultBlockSpecs[type]]),
  ) as Pick<typeof defaultBlockSpecs, (typeof BLOCK_TYPES)[number]>,
})

function isAdminDark() {
  return Boolean(document.querySelector(".dark"))
}

/** BlockNote (Notion-like: drag handles and a `/` menu), in the mcoli-ui colors. */
export default function BlogEditor({
  initial,
  uploads,
  ai,
  onChange,
}: {
  initial: Block[]
  /** Whether pictures can be uploaded; otherwise they are given by address. */
  uploads: boolean
  ai: boolean
  onChange: (blocks: unknown) => void
}) {
  const editor = useCreateBlockNote({
    schema,
    uploadFile: uploads ? uploadImage : undefined,
    initialContent: initial.length
      ? (initial as PartialBlock<typeof schema.blockSchema>[])
      : undefined,
  })
  const [dark, setDark] = useState(isAdminDark)
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)

  /** Rewrites the block holding the cursor. Undo (Ctrl+Z) brings the old text back. */
  async function rewrite(task: "improve" | "shorten" | "simplify") {
    const { block } = editor.getTextCursorPosition()
    const content = Array.isArray(block.content) ? (block.content as Inline[]) : []
    const original = inlineText(content)
    setBusy(true)
    setStatus("Rewriting…")
    const result = await rewriteBlogParagraph(original, task)
    setBusy(false)
    if (result.text === undefined) return setStatus(result.error ?? "")
    const current = editor.getBlock(block.id)
    // Typed in meanwhile: never overwrite it.
    if (!current || inlineText(current.content as Inline[]) !== original) {
      return setStatus("The paragraph changed meanwhile: nothing was replaced.")
    }
    editor.updateBlock(current, { content: result.text })
    setStatus("Rewritten. Bold and links are not kept: Ctrl+Z undoes.")
  }

  useEffect(() => {
    const observer = new MutationObserver(() => setDark(isAdminDark()))
    observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])

  return (
    <div className="flex flex-col gap-2">
      {ai && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="paragraph-sm text-muted-foreground">AI, on this paragraph:</span>
          {(["improve", "shorten", "simplify"] as const).map((task) => (
            <McButton
              key={task}
              variant="tertiary"
              size="sm"
              disabled={busy}
              onClick={() => rewrite(task)}
            >
              {task[0].toUpperCase() + task.slice(1)}
            </McButton>
          ))}
          <p aria-live="polite" className="paragraph-sm text-muted-foreground">
            {status}
          </p>
        </div>
      )}
      <BlockNoteView
        editor={editor}
        theme={dark ? "dark" : "light"}
        onChange={() => onChange(editor.document)}
        className="min-h-100 rounded-lg border border-border bg-card py-4 font-sans [&_.bn-editor]:bg-card [&_.bn-editor]:text-card-foreground [&_h2]:font-heading [&_h3]:font-heading"
      />
    </div>
  )
}
