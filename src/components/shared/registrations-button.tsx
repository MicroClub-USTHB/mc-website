"use client"

import Link from "next/link"

import { startConfTransition, warmConfTransition } from "@/components/conf/conf-transition"
import { McButton } from "@/components/ui/mc-button"
import { siteRoutes } from "@/config/site"
import { cn } from "@/lib/utils"
import type { RegistrationsPhase } from "@/lib/registrations/window"

/** `03D 12H 35M 28S`: the time left until `until`, from `now` (ms). */
function formatCountdown(until: number, now: number) {
  const seconds = Math.max(0, Math.floor((until - now) / 1000))
  const parts = [
    [Math.floor(seconds / 86400), "D"],
    [Math.floor(seconds / 3600) % 24, "H"],
    [Math.floor(seconds / 60) % 60, "M"],
    [seconds % 60, "S"],
  ] as const
  return parts.map(([value, unit]) => `${String(value).padStart(2, "0")}${unit}`).join(" ")
}

/** Figma arrow (11px box, its 12.3 × 12.67 glyph overflowing it), pointing right. */
function Arrow() {
  return (
    <span aria-hidden className="grid size-[19px] shrink-0 place-items-center">
      <svg
        width="12.298"
        height="12.67"
        viewBox="0 0 12.298 12.67"
        className="-rotate-90 overflow-visible"
      >
        <path
          fill="currentColor"
          d="M5.314.835V0h1.67v.835h-1.67m.835 0h.835v11h-1.67v-11zm.59 11.59a.835.835 0 0 1-1.18 0L.244 7.112a.835.835 0 0 1 1.18-1.181l4.724 4.723 4.723-4.723a.835.835 0 1 1 1.181 1.18z"
        />
      </svg>
    </span>
  )
}

/**
 * The two calls to action sharing this button, same style, own labels: the club registrations and
 * MC Conf ("Stay tuned" before it opens, which does not name the event yet).
 */
const TONES = {
  club: {
    href: siteRoutes.registrations,
    name: "Registrations",
    upcoming: "OPENING SOON",
    open: "REGISTER NOW",
  },
  conf: {
    href: siteRoutes.conf,
    name: "MC Conf registrations",
    upcoming: "STAY TUNED",
    open: "JOIN CONFERENCES",
  },
} as const

/**
 * Figma "Conf Reg Button" hover: the 15px blue squares spreading around the MC Conf button, top
 * left corners in a 300 × 193 box whose button sits centred on (156.5, 87.28).
 */
const CLOUD = [
  "30,15 15,30 30,45 30,60 45,75 45,60 30,75 45,103 30,90 15,68 45,90 30,118",
  "45,133 30,148 15,163 45,178 60,163 75,163 90,178 60,148 60,133 75,133 75,118 90,118",
  "90,103 105,103 120,103 135,103 150,103 165,103 180,103 195,103 210,103 225,103 105,118 120,118",
  "135,118 150,118 165,118 180,118 195,118 75,103 90,133 90,148 105,148 105,133 120,133 120,163",
  "135,148 135,133 150,133 165,148 180,163 195,178 210,163 210,148 195,148 195,133 180,133 165,133",
  "210,133 255,133 270,133 210,118 225,133 240,133 240,148 255,148 270,163 240,163 285,118 225,118",
  "240,118 255,118 255,60 255,103 255,88 270,60 135,178 255,30 240,15 255,0 210,0 240,30",
  "240,105 210,30 195,30 165,30 180,15 165,0 135,15 120,15 120,30 75,30 90,15 105,0",
  "60,15 60,45 60,60 60,75 60,90 60,105 60,120 45,30 270,103 270,88 255,73 270,45",
  "285,45 240,45 240,60 240,75 240,90 225,45 210,45 210,60 195,60 180,60 165,60 150,60",
  "135,60 120,60 105,60 90,60 75,60 225,60 225,75 225,88 210,88 195,88 180,88 180,75",
  "165,75 165,89 150,75 150,90 135,90 135,75 120,75 120,90 105,90 105,75 90,75 75,75",
  "75,90 90,90 210,73 195,73 195,45 180,45 165,45 150,45 150,30 120,45 135,45 105,45",
  "90,45 75,45 0,83",
]
  .join(" ")
  .split(" ")
  .map((pair) => pair.split(",").map(Number) as [number, number])

/**
 * Figma "Pixel spread · reduced motion": when each square appears (ms after the hover starts, in
 * `CLOUD` order). Each one cuts in (38ms), no scale, no movement.
 */
const CLOUD_DELAYS = [
  499, 518, 422, 442, 349, 339, 438, 346, 419, 435, 342, 416, 435, 506, 525, 515, 422, 355, 429,
  336, 352, 342, 250, 269, 173, 192, 99, 90, 22, 96, 86, 186, 176, 250, 186, 173, 109, 99, 90, 189,
  179, 253, 269, 259, 250, 269, 173, 275, 266, 173, 189, 262, 253, 352, 342, 333, 269, 256, 192,
  182, 256, 438, 429, 253, 352, 342, 416, 435, 506, 442, 515, 256, 355, 429, 336, 352, 342, 416,
  352, 422, 358, 432, 339, 355, 346, 253, 269, 176, 250, 269, 173, 275, 182, 256, 272, 346, 336,
  352, 342, 250, 269, 339, 358, 432, 422, 438, 346, 419, 518, 342, 333, 352, 339, 275, 266, 173,
  189, 96, 86, 19, 93, 83, 186, 173, 275, 266, 256, 272, 179, 170, 102, 93, 0, 19, 6, 26, 16, 6,
  106, 96, 170, 102, 176, 250, 269, 173, 192, 182, 173, 189, 96, 86, 186, 176, 83, 186, 256, 275,
  515,
]

/** Centre of the Figma button in the cloud's box, and that button's width ("REGISTER NOW"). */
/** The last square to appear (ms). */
const CLOUD_LAST = Math.max(...CLOUD_DELAYS)

const CLOUD_CENTER = { x: 156.5, y: 87.28 }
const FIGMA_BUTTON_WIDTH = 183
/** Width of the MC Conf button ("JOIN CONFERENCES", measured). */
const CONF_BUTTON_WIDTH = 222

/**
 * The cloud stretched to the longer label, keeping Figma's margin around the button: each half
 * moves out by half the extra width, and the centre column is repeated across the gap.
 */
const STRETCHED_CLOUD = (() => {
  const shift = (CONF_BUTTON_WIDTH - FIGMA_BUTTON_WIDTH) / 2
  const centreColumn = Math.floor(CLOUD_CENTER.x / 15) * 15
  return CLOUD.flatMap(([x, y], i) => {
    const delay = CLOUD_DELAYS[i]
    if (x !== centreColumn) return [{ x: x + (x < centreColumn ? -shift : shift), y, delay }]
    // The centre column covers the whole gap, from -shift to +shift, in overlapping copies.
    const copies = Math.ceil((2 * shift) / 15) + 1
    return Array.from({ length: copies }, (_, k) => ({
      x: x - shift + Math.min(k * 15, 2 * shift),
      y,
      delay,
    }))
  })
})()

/**
 * Hover: the squares cut in one by one around the button, at Figma's times. They go away at once
 * when the pointer leaves.
 */
function PixelCloud() {
  const shift = (CONF_BUTTON_WIDTH - FIGMA_BUTTON_WIDTH) / 2
  return (
    <svg
      aria-hidden
      width={300 + 2 * shift}
      height={193}
      viewBox={`${-shift} 0 ${300 + 2 * shift} 193`}
      shapeRendering="crispEdges"
      className="pointer-events-none absolute top-1/2 left-1/2 -z-10 overflow-visible"
      style={{ translate: `-${CLOUD_CENTER.x + shift}px -${CLOUD_CENTER.y}px` }}
    >
      {STRETCHED_CLOUD.map(({ x, y, delay }) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={15}
          height={15}
          className="fill-primary opacity-0 transition-opacity delay-(--out) duration-[90ms] ease-[ease-in-out] group-hover/conf:opacity-100 group-hover/conf:delay-(--delay) group-hover/conf:duration-[38ms] group-hover/conf:ease-linear group-has-focus-visible/conf:opacity-100"
          style={
            {
              "--delay": `${delay}ms`,
              // Leaving: the squares go in the reverse order, faster (0.6×).
              "--out": `${Math.round((CLOUD_LAST - delay) * 0.6)}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </svg>
  )
}

export type RegistrationsTone = keyof typeof TONES

type RegistrationsButtonProps = {
  /** An `upcoming` or `open` phase (nothing is drawn once closed). */
  phase: Exclude<RegistrationsPhase, { status: "closed" }>
  now: number
  tone?: RegistrationsTone
  className?: string
}

/**
 * Figma "Button" (REGISTER BUTTON / OPENING SOON BUTTON): the registrations call to action with
 * its countdown pinned on its top right corner, a white label outlined in primary. Open, "Register
 * now" links to the registrations page and counts down to the close (none when it has no end);
 * before the opening, a disabled "Opening soon" counts down to it.
 */
export function RegistrationsButton({
  phase,
  now,
  tone = "club",
  className,
}: RegistrationsButtonProps) {
  const t = TONES[tone]
  const upcoming = phase.status === "upcoming"
  const countdown = phase.until === null ? null : formatCountdown(phase.until, now)
  const button =
    "absolute top-[16.28px] left-0 gap-2 px-5 py-3 leading-6 shadow-[0_1px_2px_0_rgb(10_13_18/0.05)]"

  return (
    <div
      className={cn(
        "relative",
        // MC Conf hover: the countdown moves below the button (see above).
        "[@media(hover:hover)]:has-[[data-conf-hover]:hover]:[&>[role=timer]]:opacity-0 [@media(hover:hover)]:has-[[data-conf-hover]:hover]:[&>[role=timer]]:delay-0",
        upcoming ? "h-[65px] w-[263px]" : "h-[64.275px] w-[259.176px]",
        className,
      )}
    >
      {upcoming ? (
        <McButton
          disabled
          size="xl"
          className={cn(
            button,
            "border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100",
          )}
        >
          {t.upcoming}
          <Arrow />
        </McButton>
      ) : tone === "conf" ? (
        // MC Conf: on hover the button turns to frosted glass in a cloud of blue squares, its
        // countdown below it; a click plays the pixel page transition (`ConfTransition`).
        <span data-conf-hover className="group/conf absolute top-[16.28px] left-0">
          <PixelCloud />
          <McButton
            nativeButton={false}
            render={
              <Link
                href={t.href}
                // Loads the transition's images before the click (no visible change).
                onPointerEnter={() => warmConfTransition(t.href)}
                onTouchStart={() => warmConfTransition(t.href)}
                onFocus={() => warmConfTransition(t.href)}
                onClick={(event) => {
                  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
                  if (event.altKey) return
                  if (startConfTransition(t.href)) event.preventDefault()
                }}
              />
            }
            size="xl"
            className={cn(
              button,
              // Figma: the glass skin fades in 106ms after the hover starts, over 327ms (ease-out).
              "relative top-0 border-primary transition-[background-color,border-color,box-shadow,backdrop-filter] delay-[80ms] duration-[327ms] ease-[ease-in-out]",
              "group-hover/conf:border-transparent! group-hover/conf:bg-conf-glass! group-hover/conf:shadow-[0_8.857px_21.257px_0_var(--color-conf-glass-shadow)]! group-hover/conf:backdrop-blur-[7.086px] group-hover/conf:delay-[106ms] group-hover/conf:duration-[327ms] group-hover/conf:ease-[ease-out]",
            )}
          >
            {/*
              Glass edge (Figma: 1px inside stroke): white at 70% to light indigo at 15%, from
              7.07% to 77.8% of the top left to bottom right diagonal. A ring cut out of its own
              box by a mask (content box excluded), so the glass inside stays clear.
            */}
            <span
              aria-hidden
              className="pointer-events-none absolute -inset-px rounded-[inherit] bg-linear-to-br/srgb from-primary-foreground/70 from-[7.07%] to-conf-glass-edge/15 to-[77.8%] p-px opacity-0 transition-opacity delay-[80ms] duration-[327ms] ease-[ease-in-out] [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)] group-hover/conf:opacity-100 group-hover/conf:delay-[106ms] group-hover/conf:duration-[327ms] group-hover/conf:ease-[ease-out]"
            />
            {/* Figma: the label and arrow lift 1px with the skin. */}
            <span className="flex items-center gap-2 transition-transform delay-[80ms] duration-[333ms] ease-[ease-in-out] group-hover/conf:-translate-y-px group-hover/conf:delay-[115ms] group-hover/conf:duration-[333ms]">
              {t.open}
              <Arrow />
            </span>
          </McButton>
          {countdown && (
            <span
              aria-hidden
              className="pointer-events-none absolute top-[calc(100%+4.72px)] left-1/2 -translate-x-1/2 text-base leading-6 font-medium whitespace-nowrap text-primary-foreground opacity-0 transition-opacity duration-200 ease-[ease-in-out] group-hover/conf:opacity-100 group-hover/conf:delay-[269ms] group-hover/conf:duration-[275ms] group-hover/conf:ease-[ease-out] group-has-focus-visible/conf:opacity-100"
            >
              {countdown}
            </span>
          )}
        </span>
      ) : (
        <McButton
          nativeButton={false}
          render={<Link href={t.href} />}
          size="xl"
          className={cn(button, "border-primary")}
        >
          {t.open}
          <Arrow />
        </McButton>
      )}
      {countdown && (
        <p
          role="timer"
          aria-label={`${t.name} ${upcoming ? "open" : "close"} in ${countdown}`}
          className={cn(
            "pointer-events-none absolute top-0 left-[91.18px] text-[20.479px] leading-[31.855px] font-medium whitespace-nowrap text-primary-foreground transition-opacity delay-[250ms] duration-[192ms] ease-[ease-in-out]",
          )}
        >
          {/*
            The outline (Figma "Text": the glyphs stroked 13.65px, round joins). A text stroke
            in CSS has mitred joins, which spike out of sharp corners (4, M), so it is SVG text
            behind the label, on the label's baseline (half-leading + ascent: 2.93 + 20px).
          */}
          <svg aria-hidden className="absolute top-0 left-0 h-full w-full overflow-visible">
            <text
              y="22.93"
              className="fill-primary stroke-primary"
              strokeWidth="13.65"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              {countdown}
            </text>
          </svg>
          <span className="relative">{countdown}</span>
        </p>
      )}
    </div>
  )
}
