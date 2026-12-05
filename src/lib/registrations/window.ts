import { REGISTRATIONS_WINDOW } from "@/config/registrations"
import {
  parseOpeningDate,
  parseOpeningWindow,
  windowPhase,
  type OpeningWindow,
  type WindowPhase,
} from "@/lib/window"

/** Where the registrations window stands (see `WindowPhase`). */
export type RegistrationsPhase = WindowPhase

const LABEL = "REGISTRATIONS_WINDOW"

/** Reads one date of `REGISTRATIONS_WINDOW`, throwing on a value that would be misread. */
export function parseWindowDate(name: string, value: string | null) {
  return parseOpeningDate(LABEL, name, value)
}

/** Both dates of the window, checked: `opensAt` must come before `closesAt`. */
export function parseWindow(window: OpeningWindow) {
  return parseOpeningWindow(LABEL, window)
}

const parsed = parseWindow(REGISTRATIONS_WINDOW)

/** Whether the window has any date: otherwise registrations never show. */
export const hasRegistrationsWindow = parsed.opensAt !== null || parsed.closesAt !== null

export function registrationsPhase(now: number): RegistrationsPhase {
  return windowPhase(parsed, now)
}

/** Server checks: whether a registration can be made right now. */
export function areRegistrationsOpen() {
  return registrationsPhase(Date.now()).status === "open"
}

/**
 * The time a server render happens at, handed to the client so the countdown hydrates with the
 * server's HTML (the page is static, regenerated every minute).
 */
export function serverRenderTime() {
  return Date.now()
}
