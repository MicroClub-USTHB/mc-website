"use client"

import { useActionState } from "react"
import { DownloadIcon } from "lucide-react"

import { importFromMedium } from "@/actions/admin/blog"
import { McButton } from "@/components/ui/mc-button"

export function MediumImport() {
  const [state, formAction, pending] = useActionState(importFromMedium, {})

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <McButton
        type="submit"
        variant="secondary"
        icon="leading"
        iconDefinition={<DownloadIcon />}
        isLoading={pending}
      >
        Import from Medium
      </McButton>
      <p aria-live="polite" className="paragraph-sm text-muted-foreground">
        {state.error ?? state.message}
      </p>
    </form>
  )
}
