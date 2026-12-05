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
import { CONF_INVITE_DAYS } from "@/config/conf"
import { guestInviteSchema, type GuestInviteValues } from "@/lib/conf/guest-schema"
import { confErrors, type ConfErrors } from "@/lib/conf/schema"
import { useFeedbackModal } from "@/providers/feedback-modal-provider"

type Field = {
  field: keyof GuestInviteValues
  label: string
  placeholder: string
  type?: string
  description?: string
  wide?: boolean
}

/** Grouped by what they are for: reaching the guest, printing the badge, the vCard extras. */
const SECTIONS: { title: string; fields: Field[] }[] = [
  {
    title: "Guest",
    fields: [
      { field: "firstName", label: "First name", placeholder: "Leila" },
      { field: "lastName", label: "Last name", placeholder: "Amrani" },
      {
        field: "email",
        label: "Email",
        placeholder: "leila@company.com",
        type: "email",
        description: "The invitation link is sent here.",
        wide: true,
      },
    ],
  },
  {
    title: "On the badge",
    fields: [
      { field: "organization", label: "Company or school", placeholder: "Google" },
      {
        field: "role",
        label: "Role",
        placeholder: "Speaker, Staff engineer",
        description: "Printed as typed.",
      },
    ],
  },
  {
    title: "Profiles (optional)",
    fields: [
      { field: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/in/leila-amrani" },
      { field: "github", label: "GitHub", placeholder: "leila-amrani" },
    ],
  },
]

const FIELDS = SECTIONS.flatMap((section) => section.fields)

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
        <McDialogContent className="max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] overflow-y-auto p-8 sm:min-h-0">
          <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-7">
            <McDialogHeader>
              <McDialogTitle>Invite a VIP</McDialogTitle>
              <McDialogDescription>
                They get a private link, valid {CONF_INVITE_DAYS} days, to check their details and
                receive their VIP badge. You can also send the badge directly from the list.
              </McDialogDescription>
            </McDialogHeader>
            {SECTIONS.map((section) => (
              <fieldset key={section.title} className="flex flex-col gap-3">
                <legend className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {section.title}
                </legend>
                <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
                  {section.fields.map(({ field, label, placeholder, type, description, wide }) => (
                    <McInput
                      key={field}
                      name={field}
                      type={type ?? "text"}
                      label={label}
                      placeholder={placeholder}
                      description={description}
                      error={errors[field]}
                      className={wide ? "sm:col-span-2" : undefined}
                    />
                  ))}
                </div>
              </fieldset>
            ))}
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
