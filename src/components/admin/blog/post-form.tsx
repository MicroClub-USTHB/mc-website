"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useEffect, useState, useTransition } from "react"

import { generateSeo, publishPost, removePost, updatePost } from "@/actions/admin/blog"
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
import { blogPostRoute } from "@/config/admin"
import { siteRoutes } from "@/config/site"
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
  slugLocked: boolean
  ai: boolean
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

export function PostForm({ id, slug, published, slugLocked, ai, seo: stored, initial }: Props) {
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

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  async function save() {
    const { error } = await updatePost(
      id,
      { ...details, ...seo, tags: splitList(details.tags), keywords: splitList(seo.keywords) },
      blocks,
    )
    setMessage(error ?? "Saved.")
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
        <McButton
          variant="secondary"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              if (!published && !(await save())) return
              await publishPost(id, !published)
              setMessage(published ? "Back to draft." : "Published.")
            })
          }
        >
          {published ? "Unpublish" : "Save and publish"}
        </McButton>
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
        <McInput label="Cover image address (https)" {...field("coverUrl")} />
      </div>

      <BlogEditor
        initial={initial.blocks}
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
