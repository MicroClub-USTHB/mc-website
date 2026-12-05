"use client"

import { useActionState } from "react"

import { copyPictures } from "@/actions/admin/blog"
import { McButton } from "@/components/ui/mc-button"

export function CopyPictures() {
  const [state, formAction, pending] = useActionState(copyPictures, {})

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <McButton type="submit" variant="tertiary" isLoading={pending}>
        Copy Medium pictures to our storage
      </McButton>
      <p aria-live="polite" className="paragraph-sm text-muted-foreground">
        {state.error ?? state.message}
      </p>
    </form>
  )
}
