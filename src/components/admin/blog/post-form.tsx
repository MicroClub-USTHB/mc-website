"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useState, useTransition } from "react"

import { changePublication, generateSeo, removePost, updatePost } from "@/actions/admin/blog"
import { SeoPanel, splitList, type SeoValues } from "@/components/admin/blog/seo-panel"
import {
  McAlertDialog,
  McAlertDialogAction,
  McAlertDialogCancel,
  McAlertDialogContent,
  McAlertDialogDescription,
  McAlertDialogFooter,
  McAlertDialogHeader,
  McAlertDialogTitle,
} from "@/components/ui/mc-alert-dialog"
import { McButton } from "@/components/ui/mc-button"
import { McInput } from "@/components/ui/mc-input"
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
  const [dirty, setDirty] = useState(false)
  const [message, setMessage] = useState("")
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()

  useLeaveGuard(dirty)

  async function save() {
    const { error } = await updatePost(
      id,
      { ...details, ...seo, tags: splitList(details.tags), keywords: splitList(seo.keywords) },
      blocks,
    )
    setMessage(error ?? (published ? "Saved. Readers see it once published." : "Saved."))
    if (!error) setDirty(false)
    return !error
  }

  function changeSeo(patch: Partial<SeoValues>) {
    setSeo((current) => ({ ...current, ...patch }))
    setDirty(true)
    setMessage("")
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
      setDirty(true)
      setMessage("")
    },
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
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
            onClick={() => {
              if (!window.confirm("Throw away the changes readers have not seen?")) return
              startTransition(async () => {
                await changePublication(id, "discard")
                // The editor holds its own copy: start again from the published one.
                window.location.reload()
              })
            }}
          >
            Discard changes
          </McButton>
        )}
        <McButton variant="tertiary" disabled={pending} onClick={() => setConfirming(true)}>
          Delete
        </McButton>
        <Link href={`${blogPostRoute(id)}/preview`} prefetch={false} className={LINK}>
          Preview (saved version)
        </Link>
        {published && (
          <Link href={`${siteRoutes.blogs}/${slug}`} prefetch={false} className={LINK}>
            View on the website
          </Link>
        )}
        <p aria-live="polite" className="paragraph-sm text-muted-foreground">
          {pending ? "Working…" : [message, dirty && "Unsaved changes"].filter(Boolean).join(" · ")}
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <McInput label="Title" maxLength={POST_LIMITS.title} {...field("title")} />
        <McInput label="Author" maxLength={80} {...field("authorName")} />
        <McInput label="Summary (optional)" maxLength={POST_LIMITS.excerpt} {...field("excerpt")} />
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
                  setDirty(true)
                  setMessage("")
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

      <BlogEditor
        initial={initial.blocks}
        uploads={uploads}
        ai={ai}
        onChange={(next) => {
          setBlocks(next as Block[])
          setDirty(true)
        }}
      />

      <SeoPanel
        article={{ ...details, tags: splitList(details.tags), blocks }}
        values={seo}
        slugLocked={slugLocked}
        generating={generating}
        status={seoStatus}
        onChange={changeSeo}
        onGenerate={ai ? askSeo : undefined}
      />

      <McAlertDialog open={confirming} onOpenChange={setConfirming}>
        <McAlertDialogContent>
          <McAlertDialogHeader>
            <McAlertDialogTitle>Delete this article?</McAlertDialogTitle>
            <McAlertDialogDescription>This cannot be undone.</McAlertDialogDescription>
          </McAlertDialogHeader>
          <McAlertDialogFooter>
            <McAlertDialogCancel>Cancel</McAlertDialogCancel>
            <McAlertDialogAction
              onClick={() => {
                setConfirming(false)
                setDirty(false)
                startTransition(() => removePost(id))
              }}
            >
              Delete
            </McAlertDialogAction>
          </McAlertDialogFooter>
        </McAlertDialogContent>
      </McAlertDialog>
    </div>
  )
}
