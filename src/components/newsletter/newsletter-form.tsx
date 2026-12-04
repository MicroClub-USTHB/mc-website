"use client"

import { useActionState, useEffect, useState, type FormEvent } from "react"
import { MailIcon } from "lucide-react"

import { subscribeNewsletter, type SubscribeState } from "@/actions/public/subscribe-newsletter"
import { McButton } from "@/components/ui/mc-button"
import { McInput } from "@/components/ui/mc-input"
import { NEWSLETTER } from "@/const/newsletter"
import { HONEYPOT_FIELD } from "@/lib/contact/schema"
import { markPopupDone } from "@/lib/newsletter/popup-memory"
import { EMAIL_LIMIT, normalizeEmail, validateEmail } from "@/lib/newsletter/schema"

const INITIAL_STATE: SubscribeState = { status: "idle" }

export function NewsletterForm({ source = "footer" }: { source?: "footer" | "popup" }) {
  const [state, formAction, pending] = useActionState(subscribeNewsletter, INITIAL_STATE)
  const [clientError, setClientError] = useState<string>()

  // Someone who subscribed is not asked again by the popup.
  useEffect(() => {
    if (state.status === "success") markPopupDone()
  }, [state])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const error = validateEmail(normalizeEmail(new FormData(event.currentTarget).get("email")))
    setClientError(error)
    if (error) event.preventDefault()
  }

  const error = clientError ?? (state.status === "error" ? state.message : undefined)

  return (
    <form
      // Remount on success so the field starts empty again.
      key={state.status === "success" ? "sent" : "editing"}
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="flex w-full flex-col gap-3"
    >
      <input type="hidden" name="source" value={source} />

      {/* Honeypot: hidden from people and screen readers, filled by bots. */}
      <div aria-hidden className="sr-only">
        <label>
          Leave this empty
          <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <McInput
          className="flex-1 [&_[data-slot=input]]:h-10.5 [&_[data-slot=input]]:paragraph-md"
          aria-label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder={NEWSLETTER.placeholder}
          maxLength={EMAIL_LIMIT}
          required
          defaultValue={state.email}
          error={error}
          addonStart={<MailIcon className="size-5" />}
        />
        <McButton type="submit" size="lg" isLoading={pending} className="border-0">
          {NEWSLETTER.button}
        </McButton>
      </div>

      <p role="status" className="paragraph-sm text-success empty:hidden">
        {state.status === "success" ? state.message : null}
      </p>
    </form>
  )
}
