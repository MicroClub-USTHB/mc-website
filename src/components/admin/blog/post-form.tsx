"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useEffect, useEffectEvent, useState, useTransition } from "react"

import { changePublication, generateSeo, removePost, updatePost } from "@/actions/admin/blog"
import { SeoPanel, splitList, type SeoValues } from "@/components/admin/blog/seo-panel"
import { McButton } from "@/components/ui/mc-button"
import { McInput } from "@/components/ui/mc-input"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { pickImage, uploadImage } from "@/components/admin/media/upload-image"
import { useLeaveGuard } from "@/components/admin/use-leave-guard"
import { blogPostRoute } from "@/config/admin"
import { siteRoutes } from "@/config/site"
import { IMAGE_TYPES } from "@/lib/media/rules"
import { POST_LIMITS, type Block } from "@/lib/blog/schema"

const BlogEditor = dynamic(() => import("./blog-editor"), {
  ssr: false,
  loading: () => <p className="paragraph-sm text-muted-foreground">Loading the editor…</p>,
})

/** Quiet time after the last change before saving on its own. */
const AUTOSAVE_MS = 4000

const LINK = "paragraph-sm font-medium text-primary underline-offset-3 hover:underline"

type Props = {
  id: string
  slug: string
  published: boolean
  hasPending: boolean
  slugLocked: boolean
  ai: boolean
  uploads: boolean
  seo: SeoValues
  initial: {
    title: string
    excerpt: string
    authorName: string
    coverUrl: string
    tags: string[]
    blocks: Block[]
  }
}

export function PostForm({
  id,
  slug,
  published,
  hasPending,
  slugLocked,
  ai,
  uploads,
  seo: stored,
  initial,
}: Props) {
  const [details, setDetails] = useState({
    title: initial.title,
    excerpt: initial.excerpt,
    authorName: initial.authorName,
    coverUrl: initial.coverUrl,
    tags: initial.tags.join(", "),
  })
  const [seo, setSeo] = useState(stored)
  const [blocks, setBlocks] = useState(initial.blocks)
  const [generating, setGenerating] = useState(false)
  const [seoStatus, setSeoStatus] = useState("")
  const [message, setMessage] = useState("")
  const [confirmation, setConfirmation] = useState<Confirmation>(null)
  const [savedAt, setSavedAt] = useState("")
  const [revision, setRevision] = useState(0)
  const [savedRevision, setSavedRevision] = useState(0)
  const dirty = revision !== savedRevision
  const [pending, startTransition] = useTransition()

  useLeaveGuard(dirty)

  function changed() {
    setRevision((current) => current + 1)
    setMessage("")
  }

  async function save() {
    const saving = revision
    const { error } = await updatePost(
      id,
      { ...details, ...seo, tags: splitList(details.tags), keywords: splitList(seo.keywords) },
      blocks,
    )
    setMessage(error ?? "")
    if (error) return false
    setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))
    // Typed in while saving: that is a later revision, still unsaved.
    setSavedRevision(saving)
    return true
  }

  const autosave = useEffectEvent(() => {
    if (dirty && !pending && details.title.trim()) startTransition(async () => void (await save()))
  })

  useEffect(() => {
    if (revision === 0) return
    const timer = setTimeout(autosave, AUTOSAVE_MS)
    return () => clearTimeout(timer)
  }, [revision])

  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "s") return
    event.preventDefault()
    if (!pending) startTransition(async () => void (await save()))
  })

  useEffect(() => {
    window.addEventListener("keydown", shortcut)
    return () => window.removeEventListener("keydown", shortcut)
  }, [])

  function changeSeo(patch: Partial<SeoValues>) {
    setSeo((current) => ({ ...current, ...patch }))
    changed()
  }

  async function askSeo() {
    setGenerating(true)
    setSeoStatus("")
    const result = await generateSeo(details.title, blocks)
    setGenerating(false)
    if (!result.seo) return setSeoStatus(result.error)
    changeSeo({ ...result.seo, keywords: result.seo.keywords.join(", ") })
    setSeoStatus("Written by the AI: check it, then save.")
  }

  const field = (name: keyof typeof details) => ({
    name,
    value: details[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      setDetails((current) => ({ ...current, [name]: event.target.value }))
      changed()
    },
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b border-border bg-background py-3">
        <McButton
          className="border-0"
          disabled={pending}
          onClick={() => startTransition(async () => void (await save()))}
        >
          Save
        </McButton>
        {(!published || hasPending || dirty) && (
          <McButton
            variant="secondary"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                if ((dirty || !published) && !(await save())) return
                await changePublication(id, "publish")
                setMessage("Published.")
              })
            }
          >
            {published ? "Publish changes" : "Save and publish"}
          </McButton>
        )}
        {published && (
          <McButton
            variant="tertiary"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                if (dirty && !(await save())) return
                await changePublication(id, "unpublish")
                setMessage("Back to draft.")
              })
            }
          >
            Unpublish
          </McButton>
        )}
        {hasPending && !dirty && (
          <McButton
            variant="tertiary"
            disabled={pending}
            onClick={() =>
              setConfirmation({
                title: "Discard changes?",
                description: "The changes readers have not seen will be thrown away.",
                action: "Discard",
                run: () =>
                  startTransition(async () => {
                    await changePublication(id, "discard")
                    // The editor holds its own copy: start again from the published one.
                    window.location.reload()
                  }),
              })
            }
          >
            Discard changes
          </McButton>
        )}
        <McButton
          variant="tertiary"
          disabled={pending}
          onClick={() =>
            setConfirmation({
              title: "Delete this article?",
              description: "This cannot be undone.",
              action: "Delete",
              run: () => {
                setSavedRevision(revision)
                startTransition(() => removePost(id))
              },
            })
          }
        >
          Delete
        </McButton>
        <Link href={`${blogPostRoute(id)}/preview`} prefetch={false} className={LINK}>
          Preview
        </Link>
        {published && (
          <Link href={`${siteRoutes.blogs}/${slug}`} prefetch={false} className={LINK}>
            View on the website
          </Link>
        )}
        <p aria-live="polite" className="paragraph-sm text-muted-foreground">
          {pending
            ? "Saving…"
            : [message, dirty ? "Unsaved changes" : savedAt && `Saved at ${savedAt}`]
                .filter(Boolean)
                .join(" · ")}
          {published && (hasPending || dirty) && " · readers see the published version"}
        </p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <McInput label="Title" maxLength={POST_LIMITS.title} {...field("title")} />
          <BlogEditor
            initial={initial.blocks}
            uploads={uploads}
            ai={ai}
            onChange={(next) => {
              setBlocks(next as Block[])
              changed()
            }}
          />
        </div>
        <aside aria-label="Details" className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
            <McInput label="Author" maxLength={80} {...field("authorName")} />
            <McInput
              label="Summary (optional)"
              maxLength={POST_LIMITS.excerpt}
              {...field("excerpt")}
            />
            <McInput label="Tags, separated by commas" {...field("tags")} />
            <div className="flex flex-col gap-2">
              <McInput label="Cover image address (https)" {...field("coverUrl")} />
              {uploads && (
                <McButton
                  variant="tertiary"
                  size="sm"
                  className="self-start"
                  onClick={async () => {
                    const file = await pickImage(IMAGE_TYPES)
                    if (!file) return
                    setMessage("Uploading the picture…")
                    try {
                      const coverUrl = await uploadImage(file)
                      setDetails((current) => ({ ...current, coverUrl }))
                      changed()
                    } catch (error) {
                      setMessage((error as Error).message)
                    }
                  }}
                >
                  Upload a cover
                </McButton>
              )}
            </div>
          </div>

          <SeoPanel
            article={{ ...details, tags: splitList(details.tags), blocks }}
            values={seo}
            slugLocked={slugLocked}
            generating={generating}
            status={seoStatus}
            onChange={changeSeo}
            onGenerate={ai ? askSeo : undefined}
          />
        </aside>
      </div>

      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </div>
  )
}
