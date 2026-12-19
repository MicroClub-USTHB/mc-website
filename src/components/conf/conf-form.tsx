"use client"

import { DownloadIcon, MailCheckIcon } from "lucide-react"
import Link from "next/link"
import { useRef, useState, useTransition } from "react"

import type { ConfResult } from "@/actions/public/register-conf"
import { INPUT_FIELD_CLASS } from "@/components/registrations/fields/field-styles"
import { McButton } from "@/components/ui/mc-button"
import { McCheckbox } from "@/components/ui/mc-checkbox"
import { McInput } from "@/components/ui/mc-input"
import { siteRoutes } from "@/config/site"
import {
  CONF_HONEYPOT_FIELD,
  confErrors,
  confInviteSchema,
  confRegistrationSchema,
  type ConfErrors,
  type ConfField,
  type ConfRegistrationValues,
} from "@/lib/conf/schema"
import { useFeedbackModal } from "@/providers/feedback-modal-provider"

type ConfFormProps = {
  initial: ConfRegistrationValues
  /** VIP invitation: the email is the invited one and cannot change. */
  lockedEmail?: string
  /** VIP invitation: the phone number is optional. */
  phoneOptional?: boolean
  action: (formData: FormData) => Promise<ConfResult>
  submitLabel: string
}

type TextField = Exclude<ConfField, "showEmail" | "showPhone">

const FIELDS: {
  field: TextField
  label: string
  placeholder: string
  type?: string
  autoComplete?: string
  optional?: boolean
}[] = [
  {
    field: "firstName",
    label: "First name",
    placeholder: "Your first name",
    autoComplete: "given-name",
  },
  {
    field: "lastName",
    label: "Last name",
    placeholder: "Your last name",
    autoComplete: "family-name",
  },
  {
    field: "email",
    label: "Email",
    placeholder: "you@example.com",
    type: "email",
    autoComplete: "email",
  },
  {
    field: "phone",
    label: "Phone number",
    placeholder: "+213 555 12 34 56",
    type: "tel",
    autoComplete: "tel",
  },
  {
    field: "organization",
    label: "School or company",
    placeholder: "Where you study or work",
    autoComplete: "organization",
  },
  {
    field: "role",
    label: "Role",
    placeholder: "e.g. Student, Developer",
    autoComplete: "organization-title",
  },
  {
    field: "linkedin",
    label: "LinkedIn",
    placeholder: "linkedin.com/in/your-name",
    optional: true,
  },
  { field: "github", label: "GitHub", placeholder: "your-username", optional: true },
]

/**
 * The one-step MC Conf form, for the public registration and the VIP invitation: who you are and
 * what your badge's QR code shares. Checked in the browser on submit (then field by field), and
 * again by the Server Action. Once saved, it gives way to the badge download.
 */
export function ConfForm({
  initial,
  lockedEmail,
  phoneOptional = false,
  action,
  submitLabel,
}: ConfFormProps) {
  const schema = phoneOptional ? confInviteSchema : confRegistrationSchema
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<ConfErrors>({})
  const [checked, setChecked] = useState(false)
  const [saved, setSaved] = useState<Extract<ConfResult, { status: "success" }> | null>(null)
  const [submitting, startSubmit] = useTransition()
  const honeypotRef = useRef<HTMLInputElement>(null)
  const { showError, showWarning } = useFeedbackModal()

  function validate(next: ConfRegistrationValues) {
    const result = schema.safeParse(next)
    const found = result.success ? {} : confErrors(result.error.issues)
    setErrors(found)
    return found
  }

  function update<Field extends ConfField>(field: Field, value: ConfRegistrationValues[Field]) {
    const next = { ...values, [field]: value }
    setValues(next)
    if (checked) validate(next)
  }

  function focusFirst(found: ConfErrors) {
    const first = FIELDS.find(({ field }) => found[field])
    if (first) document.getElementById(`conf-${first.field}`)?.focus()
  }

  function submit() {
    setChecked(true)
    const found = validate(values)
    if (Object.keys(found).length > 0) return focusFirst(found)

    startSubmit(async () => {
      const formData = new FormData()
      formData.set("values", JSON.stringify(values))
      formData.set(CONF_HONEYPOT_FIELD, honeypotRef.current?.value ?? "")
      try {
        const result = await action(formData)
        switch (result.status) {
          case "success":
            setSaved(result)
            window.scrollTo({ top: 0 })
            break
          case "invalid":
            setErrors(result.errors)
            focusFirst(result.errors)
            break
          case "duplicate":
            showWarning({
              title: "Already registered",
              description:
                "This email is already registered for MC Conf. Check your inbox for your badge email.",
              actionLabel: "Got it",
            })
            break
          case "expired":
            showWarning({
              title: "Invitation unavailable",
              description:
                "This invitation link has expired or was already used. Ask the Micro Club team for a new one.",
              actionLabel: "Got it",
            })
            break
          case "rate-limited":
            showWarning({
              title: "Too many attempts",
              description: "Please wait a little before trying again.",
              actionLabel: "Got it",
            })
            break
          case "error":
            showError({ actionLabel: "Try again" })
            break
        }
      } catch (error) {
        console.error("MC Conf: the request failed", error)
        showError({ actionLabel: "Try again" })
      }
    })
  }

  if (saved) return <ConfSaved result={saved} />

  return (
    <form
      noValidate
      aria-label="MC Conf registration"
      className="flex w-full flex-col gap-10"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      {/* Decoy for bots: invisible and unreachable for people, a filled one gets a fake success. */}
      <input
        ref={honeypotRef}
        type="text"
        name={CONF_HONEYPOT_FIELD}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="pointer-events-none absolute h-0 w-0 opacity-0"
      />

      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        {FIELDS.map(({ field, label, placeholder, type, autoComplete, optional }) => {
          const locked = field === "email" && lockedEmail !== undefined
          return (
            <McInput
              key={field}
              id={`conf-${field}`}
              type={type ?? "text"}
              label={
                optional || (field === "phone" && phoneOptional) ? `${label} (optional)` : label
              }
              placeholder={placeholder}
              autoComplete={autoComplete}
              value={locked ? lockedEmail : values[field]}
              readOnly={locked}
              description={locked ? "The email your invitation was sent to." : undefined}
              error={errors[field]}
              onChange={(event) => update(field, event.target.value)}
              className={INPUT_FIELD_CLASS}
            />
          )
        })}
      </div>

      <fieldset className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:p-6">
        <legend className="px-1 text-base leading-6 font-medium text-foreground">
          Your badge&apos;s QR code
        </legend>
        <p className="text-sm leading-5 text-muted-foreground">
          Anyone who scans your badge with a phone camera can save your name, role, organization,
          LinkedIn and GitHub as a contact, even offline. Choose what else it shares:
        </p>
        <McCheckbox
          size="md"
          text="Share my email"
          checked={values.showEmail}
          onCheckedChange={(next) => update("showEmail", next)}
        />
        <McCheckbox
          size="md"
          text="Share my phone number"
          supportText={values.phone ? undefined : "Add a phone number above to share it."}
          checked={values.showPhone && Boolean(values.phone)}
          disabled={!values.phone}
          onCheckedChange={(next) => update("showPhone", next)}
        />
      </fieldset>

      <div className="flex items-center justify-between gap-4">
        <McButton
          variant="secondary"
          size="xl"
          className="h-12"
          nativeButton={false}
          render={<Link href="/" />}
        >
          BACK
        </McButton>
        <McButton type="submit" size="xl" className="h-12" isLoading={submitting}>
          {submitLabel}
        </McButton>
      </div>
    </form>
  )
}

/** After saving: the badge to download, and where its email went. */
function ConfSaved({ result }: { result: Extract<ConfResult, { status: "success" }> }) {
  const badge = result.badgeToken ? `${siteRoutes.conf}/badge/${result.badgeToken}` : null

  return (
    <section
      role="status"
      className="flex w-full flex-col items-center gap-6 rounded-xl border border-border bg-card p-8 text-center sm:p-12"
    >
      <span className="grid size-14 place-items-center rounded-full bg-accent text-accent-foreground">
        <MailCheckIcon className="size-7" aria-hidden />
      </span>
      <h2 className="font-heading text-2xl leading-8 font-semibold text-foreground">
        You&apos;re in!
      </h2>
      <p className="max-w-md text-base leading-6 text-muted-foreground">
        {result.emailed
          ? "Your badge is on its way to your inbox. Save it on your phone or print it: you will show it at the entrance."
          : "You are registered, but your badge email could not be sent yet. Download your badge below: you will show it at the entrance."}
      </p>
      {badge && (
        <div className="flex flex-wrap justify-center gap-3">
          <McButton
            size="xl"
            className="h-12"
            icon="leading"
            iconDefinition={<DownloadIcon className="size-5" />}
            nativeButton={false}
            render={<a href={`${badge}?download`} />}
          >
            DOWNLOAD MY BADGE
          </McButton>
          <McButton
            variant="secondary"
            size="xl"
            className="h-12"
            nativeButton={false}
            render={<a href={badge} target="_blank" rel="noreferrer" />}
          >
            VIEW
          </McButton>
        </div>
      )}
    </section>
  )
}
