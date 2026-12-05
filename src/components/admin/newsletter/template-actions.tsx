"use client"

import { useState, useTransition } from "react"
import { CopyIcon, Trash2Icon } from "lucide-react"

import { deleteNewsletter, duplicateNewsletter } from "@/actions/admin/newsletter-templates"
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

/** Duplicate and delete buttons of one newsletter in the list. */
export function TemplateActions({ id, name }: { id: string; name: string }) {
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()

  return (
    <div className="flex gap-1">
      <McButton
        variant="tertiary"
        size="sm"
        icon="only"
        iconDefinition={<CopyIcon />}
        aria-label={`Duplicate ${name}`}
        disabled={pending}
        onClick={() => startTransition(() => duplicateNewsletter(id))}
      />
      <McButton
        variant="tertiary"
        size="sm"
        icon="only"
        iconDefinition={<Trash2Icon />}
        aria-label={`Delete ${name}`}
        disabled={pending}
        onClick={() => setConfirming(true)}
      />
      <McAlertDialog open={confirming} onOpenChange={setConfirming}>
        <McAlertDialogContent>
          <McAlertDialogHeader>
            <McAlertDialogTitle>Delete this newsletter?</McAlertDialogTitle>
            <McAlertDialogDescription>
              {name} and its history will be deleted. This cannot be undone.
            </McAlertDialogDescription>
          </McAlertDialogHeader>
          <McAlertDialogFooter>
            <McAlertDialogCancel>Cancel</McAlertDialogCancel>
            <McAlertDialogAction
              onClick={() => {
                setConfirming(false)
                startTransition(() => deleteNewsletter(id))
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
