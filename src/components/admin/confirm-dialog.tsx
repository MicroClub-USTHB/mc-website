"use client"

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

/** What is about to happen, asked before doing it. `null` keeps it closed. */
export type Confirmation = {
  title: string
  description: string
  action: string
  run: () => void
} | null

export function ConfirmDialog({
  confirmation,
  onClose,
}: {
  confirmation: Confirmation
  onClose: () => void
}) {
  return (
    <McAlertDialog open={confirmation !== null} onOpenChange={(open) => !open && onClose()}>
      <McAlertDialogContent>
        <McAlertDialogHeader>
          <McAlertDialogTitle>{confirmation?.title}</McAlertDialogTitle>
          <McAlertDialogDescription>{confirmation?.description}</McAlertDialogDescription>
        </McAlertDialogHeader>
        <McAlertDialogFooter>
          <McAlertDialogCancel>Cancel</McAlertDialogCancel>
          <McAlertDialogAction
            onClick={() => {
              onClose()
              confirmation?.run()
            }}
          >
            {confirmation?.action}
          </McAlertDialogAction>
        </McAlertDialogFooter>
      </McAlertDialogContent>
    </McAlertDialog>
  )
}
