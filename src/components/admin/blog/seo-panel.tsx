"use client"

import { CheckIcon, CircleAlertIcon, SparklesIcon } from "lucide-react"

import { McButton } from "@/components/ui/mc-button"
import { McInput } from "@/components/ui/mc-input"
import { McTextarea } from "@/components/ui/mc-textarea"
import { siteConfig, siteRoutes } from "@/config/site"
import { POST_LIMITS, slugify, type Block } from "@/lib/blog/schema"
import { SEO_RANGE, seoChecks, seoOf } from "@/lib/blog/seo"

export type SeoValues = {
  slug: string
  seoTitle: string
  seoDescription: string
  keywords: string
  canonicalUrl: string
  noindex: boolean
}

export function splitList(value: string) {
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
}

/** Search preview, SEO fields and checklist. Empty fields show what is generated for them. */
export function SeoPanel({
  article,
  values,
  slugLocked,
  generating,
  status,
  onChange,
  onGenerate,
}: {
  article: {
    title: string
    excerpt: string
    coverUrl: string
    tags: string[]
    blocks: Block[]
  }
  values: SeoValues
  slugLocked: boolean
  generating: boolean
  status: string
  onChange: (patch: Partial<SeoValues>) => void
  onGenerate?: () => void
}) {
  const full = { ...article, ...values, keywords: splitList(values.keywords) }
  const seo = seoOf(full)
  const generated = seoOf({ ...article, blocks: article.blocks })
  const checks = seoChecks(full)
  const passed = checks.filter((check) => check.ok).length
  const slug = slugify(values.slug || article.title)
  const count = (text: string, [, max]: readonly [number, number]) => `${text.length}/${max}`

  return (
    <section
      aria-labelledby="seo-title"
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="seo-title" className="font-heading paragraph-lg font-semibold">
          SEO · {passed}/{checks.length}
        </h2>
        {onGenerate && (
          <McButton
            variant="secondary"
            size="sm"
            icon="leading"
            iconDefinition={<SparklesIcon />}
            isLoading={generating}
            onClick={onGenerate}
          >
            Generate with AI
          </McButton>
        )}
      </div>

      <p aria-live="polite" className="paragraph-sm text-muted-foreground empty:hidden">
        {status}
      </p>

      <div className="rounded-lg border border-border bg-background p-3">
        <p className="paragraph-sm text-muted-foreground">
          {new URL(siteConfig.url).host} › blogs › {slug}
        </p>
        <p className="paragraph-lg text-primary">
          {seo.title} | {siteConfig.name}
        </p>
        <p className="paragraph-sm text-muted-foreground">{seo.description}</p>
      </div>

      <McInput
        label={`Search title (${count(seo.title, SEO_RANGE.title)})`}
        placeholder={generated.title}
        maxLength={POST_LIMITS.seoTitle}
        value={values.seoTitle}
        onChange={(event) => onChange({ seoTitle: event.target.value })}
      />
      <McTextarea
        label={`Search description (${count(seo.description, SEO_RANGE.description)})`}
        placeholder={generated.description}
        maxLength={POST_LIMITS.seoDescription}
        value={values.seoDescription}
        onChange={(event) => onChange({ seoDescription: event.target.value })}
      />
      <McInput
        label="Keywords, separated by commas, the most important first"
        placeholder={article.tags.join(", ")}
        value={values.keywords}
        onChange={(event) => onChange({ keywords: event.target.value })}
      />
      <McInput
        label={slugLocked ? "Address (fixed once published)" : `Address: ${siteRoutes.blogs}/…`}
        placeholder={slugify(article.title)}
        maxLength={POST_LIMITS.slug}
        readOnly={slugLocked}
        value={values.slug}
        onChange={(event) => onChange({ slug: event.target.value })}
      />
      <McInput
        label="First published elsewhere? Its address (leave empty if this is the original)"
        value={values.canonicalUrl}
        onChange={(event) => onChange({ canonicalUrl: event.target.value })}
      />
      <label className="flex items-center gap-2 paragraph-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={values.noindex}
          onChange={(event) => onChange({ noindex: event.target.checked })}
        />
        Hide from search engines
      </label>

      <ul className="flex flex-col gap-1">
        {checks.map((check) => (
          <li key={check.label} className="flex items-center gap-2 paragraph-sm">
            {check.ok ? (
              <CheckIcon aria-label="Done" className="size-4 shrink-0 text-primary" />
            ) : (
              <CircleAlertIcon
                aria-label="To improve"
                className="size-4 shrink-0 text-destructive"
              />
            )}
            {check.label}
          </li>
        ))}
      </ul>
    </section>
  )
}
