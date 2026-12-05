"use client"

import { useActionState } from "react"

import { importCsv } from "@/actions/admin/newsletter-subscribers"
import { McButton } from "@/components/ui/mc-button"

export function ImportForm() {
  const [state, formAction, pending] = useActionState(importCsv, {})

  return (
    <details className="rounded-lg border border-border bg-card p-4 text-card-foreground">
      <summary className="cursor-pointer paragraph-md font-medium">Import from CSV</summary>
      <form action={formAction} className="mt-3 flex flex-col items-start gap-3">
        <input
          type="file"
          name="file"
          aria-label="CSV file"
          accept=".csv,.txt,text/csv,text/plain"
          required
          className="paragraph-sm"
        />
        <label className="flex items-start gap-2 paragraph-sm">
          <input type="checkbox" name="consent" required className="mt-1 size-4 accent-primary" />
          These people agreed to receive the club&apos;s newsletter.
        </label>
        <McButton type="submit" variant="secondary" isLoading={pending}>
          Import
        </McButton>
        <p aria-live="polite" className="paragraph-sm text-muted-foreground">
          {state.error ?? state.message}
        </p>
      </form>
    </details>
  )
}
