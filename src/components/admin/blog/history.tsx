"use client"

import Link from "next/link"
import { useState, useTransition } from "react"

import { restorePostVersion } from "@/actions/admin/blog"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { McButton } from "@/components/ui/mc-button"
import { blogPostRoute } from "@/config/admin"

export function History({
  id,
  versions,
}: {
  id: string
  versions: { id: string; label: string }[]
}) {
  const [pending, startTransition] = useTransition()
  const [confirmation, setConfirmation] = useState<Confirmation>(null)

  if (versions.length === 0) return null

  return (
    <details className="rounded-lg border border-border bg-card p-4 text-card-foreground">
      <summary className="cursor-pointer paragraph-md font-medium">
        History ({versions.length})
      </summary>
      <ul className="mt-3 divide-y divide-border">
        {versions.map((version) => (
          <li key={version.id} className="flex items-center justify-between gap-3 py-2">
            <span className="flex-1 paragraph-sm">{version.label}</span>
            <Link
              href={`${blogPostRoute(id)}/preview?version=${version.id}`}
              prefetch={false}
              className="paragraph-sm font-medium text-primary underline-offset-3 hover:underline"
            >
              View
            </Link>
            <McButton
              variant="tertiary"
              size="sm"
              disabled={pending}
              onClick={() =>
                setConfirmation({
                  title: "Restore this version?",
                  description: "It replaces the saved article. Readers see it once published.",
                  action: "Restore",
                  run: () =>
                    startTransition(async () => {
                      await restorePostVersion(id, version.id)
                      // The editor holds its own copy: start again from the restored one.
                      window.location.reload()
                    }),
                })
              }
            >
              Restore
            </McButton>
          </li>
        ))}
      </ul>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </details>
  )
}
