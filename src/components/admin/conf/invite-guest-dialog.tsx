"use client"

import { MailPlusIcon } from "lucide-react"
import { useState, useTransition, type FormEvent } from "react"

import { inviteGuest } from "@/actions/admin/conf"
import { McButton } from "@/components/ui/mc-button"
import {
  McDialog,
  McDialogContent,
  McDialogDescription,
  McDialogFooter,
  McDialogHeader,
  McDialogTitle,
} from "@/components/ui/mc-dialog"
import { McInput } from "@/components/ui/mc-input"
import { guestInviteSchema, type GuestInviteValues } from "@/lib/conf/guest-schema"
import { confErrors, type ConfErrors } from "@/lib/conf/schema"
import { useFeedbackModal } from "@/providers/feedback-modal-provider"

const FIELDS: { field: keyof GuestInviteValues; label: string; type?: string }[] = [
  { field: "firstName", label: "First name" },
  { field: "lastName", label: "Last name" },
  { field: "email", label: "Email", type: "email" },
  { field: "organization", label: "Company or school" },
  { field: "role", label: "Role (e.g. Speaker, CTO at Acme)" },
  { field: "linkedin", label: "LinkedIn (optional)" },
  { field: "github", label: "GitHub (optional)" },
]

/**
 * Invites a VIP (speaker or guest): they get a private link to confirm their details and receive
 * their VIP badge. The public form can never make a VIP.
 */
export function InviteGuestDialog() {
  const [open, setOpen] = useState(false)
  const [errors, setErrors] = useState<ConfErrors>({})
  const [pending, startTransition] = useTransition()
  const { showSuccess, showError } = useFeedbackModal()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const values = Object.fromEntries(
      FIELDS.map(({ field }) => [field, String(data.get(field) ?? "")]),
    )
    const parsed = guestInviteSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(confErrors(parsed.error.issues))
      return
    }
    setErrors({})
    startTransition(async () => {
      const result = await inviteGuest(parsed.data)
      if (result.status === "error") {
        showError({
          title: "Invitation not sent",
          description: result.message,
          actionLabel: "Got it",
        })
        return
      }
      setOpen(false)
      showSuccess({ title: "Invitation sent", description: result.message, actionLabel: "Got it" })
    })
  }

  return (
    <>
      <McButton
        size="sm"
        icon="leading"
        iconDefinition={<MailPlusIcon className="size-4" />}
        onClick={() => setOpen(true)}
      >
        Invite a VIP
      </McButton>
      <McDialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <McDialogContent className="sm:min-h-0">
          <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
            <McDialogHeader>
              <McDialogTitle>Invite a VIP</McDialogTitle>
              <McDialogDescription>
                They get a private link, valid 14 days, to check their details and receive their VIP
                badge. You can also send the badge directly from the list.
              </McDialogDescription>
            </McDialogHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              {FIELDS.map(({ field, label, type }) => (
                <McInput
                  key={field}
                  name={field}
                  type={type ?? "text"}
                  label={label}
                  error={errors[field]}
                  className={field === "role" ? "sm:col-span-2" : undefined}
                />
              ))}
            </div>
            <McDialogFooter className="pb-0">
              <McButton
                type="button"
                variant="secondary"
                onClick={() => setOpen(false)}
                disabled={pending}
              >
                Cancel
              </McButton>
              <McButton type="submit" isLoading={pending}>
                Send the invitation
              </McButton>
            </McDialogFooter>
          </form>
        </McDialogContent>
      </McDialog>
    </>
  )
}
