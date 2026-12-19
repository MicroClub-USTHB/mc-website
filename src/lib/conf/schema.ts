import { parsePhoneNumberFromString } from "libphonenumber-js/max"
import { z } from "zod"

/**
 * MC Conf registration form, shared by the browser (messages next to the fields) and the Server
 * Actions (the source of truth). One step: who you are, where you work or study, and what your
 * badge's QR code shares. LinkedIn and GitHub are stored as handles: the links are built by
 * `toVCard`, so a badge can only ever point to those two sites.
 */

/** Hidden decoy field (see `REGISTRATION_HONEYPOT_FIELD`): bots fill it, people never see it. */
export const CONF_HONEYPOT_FIELD = "mc_trap"

const required = (label: string, max = 100) =>
  z
    .string()
    .trim()
    .min(1, `Please enter your ${label}.`)
    .max(max, `Your ${label} must be at most ${max} characters.`)

/** `in/jane-doe`, `linkedin.com/in/jane-doe/` or the full link: the profile handle. */
export function linkedinHandle(value: string) {
  return value
    .trim()
    .replace(/^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\//i, "")
    .replace(/^in\//i, "")
    .replace(/[/?#].*$/, "")
}

/** `@octocat`, `github.com/octocat` or the full link: the username. */
export function githubHandle(value: string) {
  return value
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "")
}

const LINKEDIN_HANDLE = /^[\p{L}\p{N}_-]{3,100}$/u
/** GitHub's own rule: letters, digits and single hyphens, not at the ends, 39 characters at most. */
const GITHUB_HANDLE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i

/**
 * A phone number as libphonenumber reads it (`max` metadata: each country's real lengths and
 * prefixes, not only a digit count), typed with its `+` and country code, with `00`, or the
 * Algerian way (0555 12 34 56). `undefined` when it is not a real number.
 */
function parseConfPhone(value: string) {
  const phone = parsePhoneNumberFromString(value, "DZ")
  return phone?.isValid() ? phone : undefined
}

/** A valid phone number in E.164 (`+213555123456`), or the trimmed input when it is not one. */
export function normalizeConfPhone(value: string) {
  return parseConfPhone(value)?.number ?? value.trim()
}

/**
 * A phone number with its `+` and country code, or typed the Algerian way. Required on the public
 * form (contact on the day, entrance check), optional for invited VIPs.
 */
function phoneNumber(required: boolean) {
  return z
    .string()
    .trim()
    .max(30, "This number is too long.")
    .refine((value) => !required || value !== "", "Please enter your phone number.")
    .refine(
      (value) => value === "" || /^[\d\s().+-]+$/.test(value),
      "Only digits, spaces and dashes are allowed.",
    )
    .refine(
      (value) => value === "" || parseConfPhone(value) !== undefined,
      "Please enter a valid phone number.",
    )
}

export const confRegistrationSchema = z.object({
  firstName: required("first name", 60),
  lastName: required("last name", 60),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email.")
    .max(254, "This email is too long.")
    .pipe(z.email("Please enter a valid email.")),
  organization: required("school or company"),
  role: required("role", 80),
  phone: phoneNumber(true),
  linkedin: z
    .string()
    .max(200, "This link is too long.")
    .refine(
      (value) => value.trim() === "" || LINKEDIN_HANDLE.test(linkedinHandle(value)),
      "Please enter your LinkedIn profile link or handle.",
    ),
  github: z
    .string()
    .max(200, "This link is too long.")
    .refine(
      (value) => value.trim() === "" || GITHUB_HANDLE.test(githubHandle(value)),
      "Please enter a valid GitHub username.",
    ),
  showEmail: z.boolean(),
  showPhone: z.boolean(),
})

/** The VIP invitation form: the same, the phone optional. */
export const confInviteSchema = confRegistrationSchema.extend({ phone: phoneNumber(false) })

export type ConfRegistrationValues = z.infer<typeof confRegistrationSchema>
export type ConfField = keyof ConfRegistrationValues
export type ConfErrors = Partial<Record<ConfField, string>>

export const EMPTY_CONF_VALUES: ConfRegistrationValues = {
  firstName: "",
  lastName: "",
  email: "",
  organization: "",
  role: "",
  phone: "",
  linkedin: "",
  github: "",
  showEmail: true,
  showPhone: false,
}

/** The details as stored, without the email: phone normalized, handles instead of links. */
export function normalizeConfDetails(values: ConfRegistrationValues) {
  return {
    firstName: values.firstName,
    lastName: values.lastName,
    organization: values.organization,
    role: values.role,
    phone: values.phone ? normalizeConfPhone(values.phone) : undefined,
    linkedin: values.linkedin.trim() ? linkedinHandle(values.linkedin) : undefined,
    github: values.github.trim() ? githubHandle(values.github) : undefined,
    showEmail: values.showEmail,
    showPhone: values.showPhone && Boolean(values.phone),
  }
}

/** Domains of consumer Gmail, the one provider whose aliases are well known and stable. */
const GMAIL_DOMAINS = new Set(["gmail.com", "googlemail.com"])

/**
 * The mailbox an email reaches, to refuse a second registration from the same inbox: Gmail ignores
 * dots and anything after a `+` in the name, and `googlemail.com` is `gmail.com`. Other providers
 * (Google Workspace domains included) are only lowercased: their alias rules differ. Used for the
 * duplicate check only, the email itself is stored and used as typed.
 */
export function confEmailKey(email: string) {
  const address = email.trim().toLowerCase()
  const at = address.lastIndexOf("@")
  const domain = address.slice(at + 1)
  if (at < 0 || !GMAIL_DOMAINS.has(domain)) return address
  const name = address.slice(0, at).split("+")[0].replaceAll(".", "")
  return `${name}@gmail.com`
}

/** The values as stored: `normalizeConfDetails` plus the lowercased email and its mailbox key. */
export function normalizeConfValues(values: ConfRegistrationValues) {
  const email = values.email.toLowerCase()
  return { ...normalizeConfDetails(values), email, emailKey: confEmailKey(email) }
}

/** Every field's first message, keyed by field. */
export function confErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: ConfErrors = {}
  for (const issue of issues) errors[issue.path[0] as ConfField] ??= issue.message
  return errors
}
