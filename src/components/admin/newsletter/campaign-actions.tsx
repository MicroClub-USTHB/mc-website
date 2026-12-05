"use client"

import { useTransition } from "react"

import { changeCampaign } from "@/actions/admin/newsletter-templates"
import { McButton } from "@/components/ui/mc-button"

export function CampaignActions({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition()
  const change = (next: "paused" | "sending" | "cancelled") =>
    startTransition(() => changeCampaign(id, next))

  if (status === "done" || status === "cancelled") return null

  return (
    <div className="flex gap-2">
      {status === "sending" && (
        <McButton variant="secondary" size="sm" disabled={pending} onClick={() => change("paused")}>
          Pause
        </McButton>
      )}
      {status === "paused" && (
        <McButton
          variant="secondary"
          size="sm"
          disabled={pending}
          onClick={() => change("sending")}
        >
          Resume
        </McButton>
      )}
      <McButton variant="tertiary" size="sm" disabled={pending} onClick={() => change("cancelled")}>
        Cancel sending
      </McButton>
    </div>
  )
}
