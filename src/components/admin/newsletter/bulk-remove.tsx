"use client"

import { useState, useTransition } from "react"

import { removeSubscribers } from "@/actions/admin/newsletter-subscribers"
import { ConfirmDialog, type Confirmation } from "@/components/admin/confirm-dialog"
import { McButton } from "@/components/ui/mc-button"

/** The rows are Server Components: their checkboxes (`name="subscriber"`) are read on click. */
export function BulkRemove({ children }: { children: React.ReactNode }) {
  const [selected, setSelected] = useState<string[]>([])
  const [confirmation, setConfirmation] = useState<Confirmation>(null)
  const [pending, startTransition] = useTransition()

  function boxes(root: Element) {
    return [...root.querySelectorAll<HTMLInputElement>('input[name="subscriber"]')]
  }

  return (
    <form
      className="flex flex-col gap-3"
      onChange={(event) => {
        const form = event.currentTarget
        const target = event.target as unknown as HTMLInputElement
        if (target.name === "all") for (const box of boxes(form)) box.checked = target.checked
        setSelected(boxes(form).flatMap((box) => (box.checked ? [box.value] : [])))
      }}
    >
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 paragraph-sm">
          <input type="checkbox" name="all" className="size-4 accent-primary" />
          Select this page
        </label>
        {selected.length > 0 && (
          <McButton
            variant="secondary"
            size="sm"
            isLoading={pending}
            onClick={() =>
              setConfirmation({
                title: `Remove ${selected.length} subscribers?`,
                description: "They will be deleted from the list.",
                action: "Remove",
                run: () =>
                  startTransition(async () => {
                    await removeSubscribers(selected)
                    setSelected([])
                  }),
              })
            }
          >
            Remove {selected.length} selected
          </McButton>
        )}
      </div>
      {children}
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </form>
  )
}
