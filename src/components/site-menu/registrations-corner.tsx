"use client"

import { usePathname } from "next/navigation"

import { RegistrationsButton } from "@/components/shared/registrations-button"
import { useMenu } from "@/components/site-menu/menu-context"
import { isBarePage } from "@/config/site"
import { confPhase } from "@/lib/conf/window"
import { useClock } from "@/lib/use-clock"
import { registrationsPhase } from "@/lib/registrations/window"
import { cn } from "@/lib/utils"

/**
 * The call to action of the moment: the club registrations while they are upcoming or open, else
 * MC Conf's, else none.
 */
function currentCall(now: number) {
  const club = registrationsPhase(now)
  if (club.status !== "closed") return { tone: "club" as const, phase: club }
  const conf = confPhase(now)
  if (conf.status !== "closed") return { tone: "conf" as const, phase: conf }
  return null
}

/**
 * The registrations call to action, fixed at the right end of the menu bar and centred on it
 * (Figma "Other section"): the club registrations' "Opening soon" or "Register now" with its
 * countdown, else MC Conf's "Stay tuned" or "Join conferences", nothing once both are closed. Scaled with the bar (1 at its 85px design size), and to fit beside the wordmark on phones.
 * Hidden while the menu is open (it would sit over the menu's wordmark), and on the
 * registrations and MC Conf pages themselves. Server rendered at `renderedAt` (so it is in the first paint), then
 * kept on the visitor's clock.
 */
export function RegistrationsCorner({ renderedAt }: { renderedAt: number }) {
  const pathname = usePathname()
  const { open } = useMenu()
  const now = useClock(renderedAt)
  const call = now === null ? null : currentCall(now)
  if (!call || now === null || isBarePage(pathname)) return null

  return (
    // `data-registrations-corner`: other fixed controls make room for it (the canvas close button).
    <div
      data-registrations-corner
      className="pointer-events-none fixed inset-x-0 top-0 z-50 mx-auto max-w-site"
    >
      <div
        className={cn(
          // The bar's scale (never under 0.8, to stay readable on tablets), capped by the room left of the "MICRO CLUB" wordmark (toggle + 3
          // cells wide, plus a gap): never over it on phones. There, the countdown sits on the
          // button's right edge instead of past it (see below), so the pair is only as wide as
          // the button (188px at most, 222px for MC Conf), scaled to the room left (not to the smaller bar) to stay readable.
          "absolute right-(--menu-left)",
          "[--corner-scale:clamp(0.45,min(max(tan(atan2(var(--menu-size),85px)),0.8),tan(atan2(100vw-2*var(--menu-left)-4*var(--menu-size)-1rem,263px))),1)]",
          "max-sm:[--corner-scale:clamp(0.5,tan(atan2(100vw-2*var(--menu-left)-4*var(--menu-size)-0.5rem,var(--corner-button))),0.85)]",
          // The widest button of the call: "JOIN CONFERENCES" is longer than the club's labels.
          call.tone === "conf" ? "[--corner-button:222px]" : "[--corner-button:188px]",
          "top-[calc(var(--menu-top)+var(--menu-size)/2-32.1375px*var(--corner-scale))]",
        )}
      >
        <RegistrationsButton
          phase={call.phase}
          now={now}
          tone={call.tone}
          className={cn(
            "pointer-events-auto origin-top-right scale-(--corner-scale) transition-opacity duration-300",
            // Phones: the button in the flow (its width sizes the pair), the countdown on its
            // top right corner, clear of its label.
            "max-sm:h-auto max-sm:w-auto max-sm:pt-[19px] max-sm:[&>[data-slot=button]]:relative max-sm:[&>[data-slot=button]]:top-0",
            "max-sm:[&>[data-conf-hover]]:relative max-sm:[&>[data-conf-hover]]:top-0 max-sm:[&>[data-conf-hover]]:block",
            "max-sm:[&>[role=timer]]:right-0 max-sm:[&>[role=timer]]:left-auto",
            open && "pointer-events-none opacity-0",
          )}
        />
      </div>
    </div>
  )
}
