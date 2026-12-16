import { CONF_WINDOW } from "@/config/conf"
import { parseOpeningWindow, windowPhase, type WindowPhase } from "@/lib/window"

/** Where the MC Conf registrations window stands (see `WindowPhase`). */
export type ConfPhase = WindowPhase

const parsed = parseOpeningWindow("CONF_WINDOW", CONF_WINDOW)

export function confPhase(now: number): ConfPhase {
  return windowPhase(parsed, now)
}

/** Server checks: whether the public MC Conf form accepts registrations right now. */
export function isConfOpen() {
  return confPhase(Date.now()).status === "open"
}
