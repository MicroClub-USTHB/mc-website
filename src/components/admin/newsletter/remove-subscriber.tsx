"use client"

import { useState, useTransition } from "react"
import { Trash2Icon } from "lucide-react"

import { removeSubscriber } from "@/actions/admin/newsletter-subscribers"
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

export function RemoveSubscriber({ id, email }: { id: string; email: string }) {
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()

  return (
    <>
      <McButton
        variant="tertiary"
        size="sm"
        icon="only"
        iconDefinition={<Trash2Icon />}
        aria-label={`Remove ${email}`}
        disabled={pending}
        onClick={() => setConfirming(true)}
      />
      <McAlertDialog open={confirming} onOpenChange={setConfirming}>
        <McAlertDialogContent>
          <McAlertDialogHeader>
            <McAlertDialogTitle>Remove this subscriber?</McAlertDialogTitle>
            <McAlertDialogDescription>
              {email} will be deleted from the list. It can subscribe again later.
            </McAlertDialogDescription>
          </McAlertDialogHeader>
          <McAlertDialogFooter>
            <McAlertDialogCancel>Cancel</McAlertDialogCancel>
            <McAlertDialogAction
              onClick={() => {
                setConfirming(false)
                startTransition(() => removeSubscriber(id))
              }}
            >
              Remove
            </McAlertDialogAction>
          </McAlertDialogFooter>
        </McAlertDialogContent>
      </McAlertDialog>
    </>
  )
}
