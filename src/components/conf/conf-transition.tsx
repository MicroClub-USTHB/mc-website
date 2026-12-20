"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"

import confLogo from "@/assets/conf/conf-logo.png"
import texture from "@/assets/conf/transition-texture.jpg"
import mcLogo from "@/assets/conf/mc-logo-white.svg"
import mcWordmark from "@/assets/conf/mc-wordmark-white.svg"

/**
 * Figma "Page Transition" (MC Conf period), timings in seconds from the click: a first pixel pass
 * covers the page with the dark conference screen (rows of 64px growing from the left in 64px
 * steps, under a wave of pixels), the next page loads under it, then a second pass uncovers it.
 */
const ROW = 64
const PIXEL = 32
const COVER = { start: [0.18, 0.31], end: [1.13, 1.24], pixels: [0.045, 1.445], done: 1.46 }
/** Shortest time the dark screen stays, then the second pass (from its own start). */
const HOLD_UNTIL = 1.92
const UNCOVER = { start: [0.13, 0.2], end: [1.11, 1.19], pixels: [0, 1.4], done: 1.42 }
/** Gives up waiting for the next page after this long (s), and uncovers anyway. */
const ROUTE_TIMEOUT = 8
/** Figma pixel count on its 1440 × 960 frame, scaled to the screen's area. */
const PIXELS_PER_PX = 368 / (1440 * 960)
const FADE = 0.25

type Pass = typeof COVER

type Pixel = {
  x: number
  y: number
  t0: number
  life: number
  dx0: number
  s0: number
  dx2: number
  dy2: number
  s2: number
  color: number
}

type Plan = { rows: { start: number; end: number }[]; pixels: Pixel[] }

function between(min: number, max: number) {
  return min + Math.random() * (max - min)
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

/** Width a row has reached at `t`: linear, in 64px steps. */
function rowWidth(row: Plan["rows"][number], t: number, width: number) {
  const progress = clamp01((t - row.start) / (row.end - row.start))
  return Math.min(width, Math.ceil((progress * width) / ROW) * ROW)
}

/** One pass: its rows' timings and its pixels, scattered along the front of the wipe. */
function plan(pass: Pass, width: number, height: number, colors: number): Plan {
  const rows = Array.from({ length: Math.ceil(height / ROW) }, () => ({
    start: between(pass.start[0], pass.start[1]),
    end: between(pass.end[0], pass.end[1]),
  }))
  const count = Math.round(Math.min(420, Math.max(60, width * height * PIXELS_PER_PX)))
  const pixels = Array.from({ length: count }, () => {
    const r = Math.floor(Math.random() * rows.length)
    const row = rows[r]
    const t0 = between(Math.max(pass.pixels[0], row.start - 0.1), Math.min(pass.pixels[1], row.end))
    const front = rowWidth(row, t0 + 0.15, width)
    return {
      x: Math.round((front + between(-ROW, PIXEL)) / PIXEL) * PIXEL,
      y: r * ROW + (Math.random() < 0.5 ? 0 : PIXEL),
      t0,
      life: between(0.27, 0.33),
      dx0: between(-52.4, -10.8),
      s0: between(0.34, 0.736),
      dx2: between(8, 27),
      dy2: between(-14, 14),
      s2: between(0.219, 0.41),
      color: Math.floor(Math.random() * colors),
    }
  })
  return { rows, pixels }
}

const easeOut = (x: number) => 1 - (1 - x) * (1 - x)
const easeIn = (x: number) => x * x

/** Draws the pixels of a pass alive at `t`: in from the left, hold, out to the right. */
function drawPixels(
  context: CanvasRenderingContext2D,
  pixels: Pixel[],
  t: number,
  colors: string[],
) {
  let fill = -1
  for (const pixel of pixels) {
    const local = (t - pixel.t0) / pixel.life
    if (local <= 0 || local >= 1) continue
    let dx = 0
    let dy = 0
    let scale = 1
    let alpha = 1
    if (local < 0.4) {
      const k = easeOut(local / 0.4)
      dx = pixel.dx0 * (1 - k)
      scale = pixel.s0 + (1 - pixel.s0) * k
      alpha = k
    } else if (local > 0.65) {
      const k = easeIn((local - 0.65) / 0.35)
      dx = pixel.dx2 * k
      dy = pixel.dy2 * k
      scale = 1 + (pixel.s2 - 1) * k
      alpha = 1 - k
    }
    const size = PIXEL * scale
    // Canvas state changes cost more than draws: set them only when they differ.
    if (context.globalAlpha !== alpha) context.globalAlpha = alpha
    if (fill !== pixel.color) {
      fill = pixel.color
      context.fillStyle = colors[fill]
    }
    context.fillRect(
      pixel.x + dx + (PIXEL - size) / 2,
      pixel.y + dy + (PIXEL - size) / 2,
      size,
      size,
    )
  }
  context.globalAlpha = 1
}

/** The staircase of the rows: covered from the left (`from: "left"`) or still covered on the right. */
function staircase(plan: Plan, t: number, width: number, height: number, from: "left" | "right") {
  const edge = from === "left" ? 0 : width
  const points = [`${edge}px 0px`]
  plan.rows.forEach((row, i) => {
    const x = rowWidth(row, t, width)
    points.push(`${x}px ${i * ROW}px`, `${x}px ${Math.min(height, (i + 1) * ROW)}px`)
  })
  points.push(`${edge}px ${height}px`)
  return `polygon(${points.join(",")})`
}

let begin: ((href: string) => void) | null = null
let warm: ((href: string) => void) | null = null

/**
 * Readies the transition to `href` before the click (hover, focus, touch): mounts the hidden
 * screen so its images load, and prefetches the page. Nothing visible changes.
 */
export function warmConfTransition(href: string) {
  warm?.(href)
}

/**
 * Plays the MC Conf page transition to `href`: false when it cannot (not mounted), so the link
 * navigates on its own.
 */
export function startConfTransition(href: string) {
  if (!begin) return false
  begin(href)
  return true
}

/**
 * Figma "Transition View": the dark conference screen, the Micro Club logo on top and the
 * "Micro Club Conferences" logo in the middle.
 */
function Screen() {
  return (
    // Figma: a solid night blue (its gradient's two stops share position 0), lit by the blue
    // texture twice: 30% in overlay (image 95), and 5% plain (image 96), both turned a quarter.
    // Own compositor layer: the clip above it changes while the screen does not, so the blended
    // texture is rastered once instead of on each step of the wipe.
    <div className="absolute inset-0 overflow-hidden bg-conf-night will-change-transform">
      <Image
        src={texture}
        alt=""
        priority
        sizes="100vw"
        className="absolute top-0 left-[calc(50%-0.387%)] h-[108.69%] w-[99.24%] max-w-none -translate-x-1/2 object-cover opacity-30 mix-blend-overlay"
      />
      <Image
        src={texture}
        alt=""
        priority
        sizes="100vw"
        className="absolute top-[-4.76%] left-1/2 h-[109.49%] w-[99.96%] max-w-none -translate-x-1/2 object-cover opacity-5"
      />
      <div className="absolute top-[max(1.5rem,calc(50%-410px))] left-1/2 flex -translate-x-1/2 flex-col items-center gap-[8.2px]">
        <Image src={mcLogo} alt="" unoptimized priority className="h-[67px] w-[130.389px]" />
        <Image src={mcWordmark} alt="" unoptimized priority className="h-[10.63px] w-[123.113px]" />
      </div>
      <Image
        src={confLogo}
        alt="Micro Club Conferences"
        priority
        sizes="(max-width: 640px) 72vw, 433px"
        className="absolute top-1/2 left-1/2 h-auto w-[min(432.738px,72vw)] -translate-1/2"
      />
    </div>
  )
}

/**
 * Mounted once in the root layout, so it survives the change of layout between the site and the
 * MC Conf page. Started by the MC Conf button (`startConfTransition`): covers the screen, moves
 * to the page under the cover, waits for it, then uncovers it. A canvas draws the pixels; the
 * dark screen is clipped by the rows' staircase. Reduced motion: a short fade instead.
 */
export function ConfTransition() {
  const router = useRouter()
  const pathname = usePathname()
  const [href, setHref] = useState<string | null>(null)
  const [warmed, setWarmed] = useState(false)
  const screen = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const arrived = useRef(false)

  useEffect(() => {
    begin = (next) => setHref((current) => current ?? next)
    warm = (next) => {
      setWarmed(true)
      router.prefetch(next)
    }
    return () => {
      begin = null
      warm = null
    }
  }, [router])

  useEffect(() => {
    if (href !== null && pathname === href) arrived.current = true
  }, [pathname, href])

  useEffect(() => {
    if (href === null) return
    const target = href
    const layer = screen.current
    const board = canvas.current
    const context = board?.getContext("2d")
    if (!layer || !board || !context) return
    arrived.current = false
    router.prefetch(target)

    const width = window.innerWidth
    const height = window.innerHeight
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
    board.width = Math.round(width * ratio)
    board.height = Math.round(height * ratio)
    context.setTransform(ratio, 0, 0, ratio, 0, 0)

    const style = getComputedStyle(document.documentElement)
    const colors = ["--color-primary", "--color-conf", "--color-conf-light"].map((name) =>
      style.getPropertyValue(name).trim(),
    )
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const cover = plan(COVER, width, height, colors.length)
    const uncover = plan(UNCOVER, width, height, colors.length)

    let frame = 0
    // Rows grow in 64px steps: most frames leave the clip as it is, and rewriting it would repaint.
    let clip = layer.style.clipPath
    const setClip = (next: string) => {
      if (next === clip) return
      clip = next
      layer.style.clipPath = next
    }
    let pushed = false
    let uncoverAt: number | null = null
    const startedAt = performance.now()

    const navigate = () => {
      if (pushed) return
      pushed = true
      router.push(target)
    }

    const tick = (now: number) => {
      const t = (now - startedAt) / 1000
      const ready = arrived.current || t > ROUTE_TIMEOUT

      if (reduce) {
        // Fade the screen in, move, fade it out once the page is there.
        if (t >= FADE) navigate()
        if (uncoverAt === null && pushed && ready && t >= FADE * 2) uncoverAt = t
        const out = uncoverAt === null ? 0 : (t - uncoverAt) / FADE
        setClip("none")
        layer.style.opacity = String(uncoverAt === null ? clamp01(t / FADE) : 1 - clamp01(out))
        if (out >= 1) return setHref(null)
        frame = requestAnimationFrame(tick)
        return
      }

      context.clearRect(0, 0, width, height)
      if (uncoverAt === null) {
        setClip(t >= COVER.done ? "none" : staircase(cover, t, width, height, "left"))
        drawPixels(context, cover.pixels, t, colors)
        if (t >= COVER.done) navigate()
        if (pushed && ready && t >= HOLD_UNTIL) uncoverAt = t
      } else {
        const u = t - uncoverAt
        setClip(staircase(uncover, u, width, height, "right"))
        drawPixels(context, uncover.pixels, u, colors)
        if (u >= UNCOVER.done) return setHref(null)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [href, router])

  return (
    <div
      aria-hidden={href === null}
      className={href === null ? "hidden" : "fixed inset-0 z-100 cursor-wait"}
    >
      <div ref={screen} className="absolute inset-0" style={{ clipPath: "inset(0 100% 0 0)" }}>
        {(warmed || href !== null) && <Screen />}
      </div>
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 size-full" />
      {href !== null && (
        <p role="status" className="sr-only">
          Opening Micro Club Conferences
        </p>
      )}
    </div>
  )
}
