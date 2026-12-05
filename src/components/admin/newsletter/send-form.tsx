"use client"

import { useActionState } from "react"
import { SendIcon } from "lucide-react"

import { sendNewsletter } from "@/actions/admin/newsletter-templates"
import { McButton } from "@/components/ui/mc-button"
import { McInput } from "@/components/ui/mc-input"
import { SUBJECT_LIMIT } from "@/lib/newsletter/send-rules"

export function SendForm({
  id,
  name,
  count,
  blocked,
}: {
  id: string
  name: string
  count: number
  /** Something in the email still has to be filled in. */
  blocked: boolean
}) {
  const [state, formAction, pending] = useActionState(sendNewsletter.bind(null, id), {})

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <McInput
        label="Subject"
        name="subject"
        defaultValue={name}
        maxLength={SUBJECT_LIMIT}
        required
        error={state.error}
      />
      <label className="flex items-start gap-2 paragraph-sm text-foreground">
        <input type="checkbox" name="confirm" required className="mt-1 size-4 accent-primary" />
        Send this to {count} subscribers. Emails already sent cannot be taken back.
      </label>
      <McButton
        type="submit"
        icon="leading"
        iconDefinition={<SendIcon />}
        isLoading={pending}
        disabled={count === 0 || blocked}
        className="self-start border-0"
      >
        Send newsletter
      </McButton>
    </form>
  )
}
