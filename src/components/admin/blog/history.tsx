"use client"

import { useTransition } from "react"

import { restorePostVersion } from "@/actions/admin/blog"
import { McButton } from "@/components/ui/mc-button"

export function History({
  id,
  versions,
}: {
  id: string
  versions: { id: string; label: string }[]
}) {
  const [pending, startTransition] = useTransition()

  if (versions.length === 0) return null

  return (
    <details className="rounded-lg border border-border bg-card p-4 text-card-foreground">
      <summary className="cursor-pointer paragraph-md font-medium">
        History ({versions.length})
      </summary>
      <ul className="mt-3 divide-y divide-border">
        {versions.map((version) => (
          <li key={version.id} className="flex items-center justify-between gap-3 py-2">
            <span className="paragraph-sm">{version.label}</span>
            <McButton
              variant="tertiary"
              size="sm"
              disabled={pending}
              onClick={() => {
                if (!window.confirm("Replace the saved article with this version?")) return
                startTransition(async () => {
                  await restorePostVersion(id, version.id)
                  // The editor holds its own copy: start again from the restored one.
                  window.location.reload()
                })
              }}
            >
              Restore
            </McButton>
          </li>
        ))}
      </ul>
    </details>
  )
}
