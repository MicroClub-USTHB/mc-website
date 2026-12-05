"use client"

import { useEffect, useState } from "react"
import { BlockNoteSchema, defaultBlockSpecs, type PartialBlock } from "@blocknote/core"
import { BlockNoteView } from "@blocknote/mantine"
import { useCreateBlockNote } from "@blocknote/react"
import "@blocknote/mantine/style.css"

import { uploadImage } from "@/components/admin/media/upload-image"
import { BLOCK_TYPES, type Block } from "@/lib/blog/schema"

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
  onChange,
}: {
  initial: Block[]
  /** Whether pictures can be uploaded; otherwise they are given by address. */
  uploads: boolean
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

  useEffect(() => {
    const observer = new MutationObserver(() => setDark(isAdminDark()))
    observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])

  return (
    <BlockNoteView
      editor={editor}
      theme={dark ? "dark" : "light"}
      onChange={() => onChange(editor.document)}
      className="min-h-100 rounded-lg border border-border bg-card py-4 font-sans [&_.bn-editor]:bg-card [&_.bn-editor]:text-card-foreground [&_h2]:font-heading [&_h3]:font-heading"
    />
  )
}
