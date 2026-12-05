"use client"

import { useActionState, useRef, useState, useTransition } from "react"
import { SendIcon } from "lucide-react"

import { sendNewsletter, sendSavedTest } from "@/actions/admin/newsletter-templates"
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
import { McInput } from "@/components/ui/mc-input"
import { SUBJECT_LIMIT } from "@/lib/newsletter/send-rules"

export function SendForm({
  id,
  name,
  count,
  blocked,
  duration,
}: {
  id: string
  name: string
  count: number
  /** Something in the email still has to be filled in. */
  blocked: boolean
  duration: string
}) {
  const [state, formAction, pending] = useActionState(sendNewsletter.bind(null, id), {})
  const [subject, setSubject] = useState(name)
  const [later, setLater] = useState("")
  const [testStatus, setTestStatus] = useState("")
  const [testing, startTest] = useTransition()
  const [reviewing, setReviewing] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const confirmed = useRef(false)

  return (
    <form
      ref={form}
      action={formAction}
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        if (confirmed.current) return
        event.preventDefault()
        setReviewing(true)
      }}
    >
      <McInput
        label="Subject"
        name="subject"
        value={subject}
        onChange={(event) => setSubject(event.target.value)}
        maxLength={SUBJECT_LIMIT}
        required
        error={state.error}
      />
      <div className="flex flex-wrap items-center gap-3">
        <McButton
          variant="secondary"
          isLoading={testing}
          onClick={() =>
            startTest(async () => {
              const result = await sendSavedTest(id, subject)
              setTestStatus(result.ok ? "Test sent to your address." : result.message)
            })
          }
        >
          Send me a test
        </McButton>
        <p aria-live="polite" className="paragraph-sm text-muted-foreground">
          {testStatus}
        </p>
      </div>
      <McInput
        type="datetime-local"
        label="Send later, Algiers time (empty: now)"
        name="scheduledAt"
        value={later}
        onChange={(event) => setLater(event.target.value)}
      />
      <label className="flex items-start gap-2 paragraph-sm text-foreground">
        <input type="checkbox" name="confirm" required className="mt-1 size-4 accent-primary" />
        Send this to {count} subscribers. Emails already sent cannot be taken back.
      </label>
      <McAlertDialog open={reviewing} onOpenChange={setReviewing}>
        <McAlertDialogContent>
          <McAlertDialogHeader>
            <McAlertDialogTitle>{later ? "Schedule" : "Send"} this newsletter?</McAlertDialogTitle>
            <McAlertDialogDescription>
              Subject: {subject}. To {count} subscribers. Starts{" "}
              {later ? `on ${later.replace("T", " at ")} (Algiers)` : "now"}, {duration} to send.
            </McAlertDialogDescription>
          </McAlertDialogHeader>
          <McAlertDialogFooter>
            <McAlertDialogCancel>Cancel</McAlertDialogCancel>
            <McAlertDialogAction
              onClick={() => {
                setReviewing(false)
                confirmed.current = true
                form.current?.requestSubmit()
                confirmed.current = false
              }}
            >
              Confirm
            </McAlertDialogAction>
          </McAlertDialogFooter>
        </McAlertDialogContent>
      </McAlertDialog>
      <McButton
        type="submit"
        icon="leading"
        iconDefinition={<SendIcon />}
        isLoading={pending}
        disabled={count === 0 || blocked}
        className="self-start border-0"
      >
        {later ? "Schedule newsletter" : "Send newsletter"}
      </McButton>
    </form>
  )
}
