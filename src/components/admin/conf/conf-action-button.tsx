"use client"

import { useTransition } from "react"

import type { ConfActionResult } from "@/actions/admin/conf"
import { McButton } from "@/components/ui/mc-button"
import { useFeedbackModal } from "@/providers/feedback-modal-provider"

/**
 * A row action of the MC Conf admin pages (resend a badge or an invitation, cancel, send now):
 * runs the Server Action, then shows its outcome. `confirm` asks first, for the ones that cannot
 * be undone.
 */
export function ConfActionButton({
  action,
  label,
  confirm,
  variant = "secondary",
}: {
  action: () => Promise<ConfActionResult>
  label: string
  confirm?: string
  variant?: "primary" | "secondary" | "tertiary"
}) {
  const [pending, startTransition] = useTransition()
  const { showSuccess, showError } = useFeedbackModal()

  return (
    <McButton
      size="sm"
      variant={variant}
      isLoading={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return
        startTransition(async () => {
          const result = await action()
          const show = result.status === "success" ? showSuccess : showError
          show({
            title: result.status === "success" ? "Done" : "It did not work",
            description: result.message,
            actionLabel: "Got it",
          })
        })
      }}
    >
      {label}
    </McButton>
  )
}
