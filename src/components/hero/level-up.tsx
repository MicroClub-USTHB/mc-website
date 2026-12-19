"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Pixelify_Sans } from "next/font/google"
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react"

import { EASE_IN_OUT_QUART, EASE_OUT_QUART } from "@/lib/easing"
import { cn } from "@/lib/utils"
import arrow from "@/assets/hero/level-up/arrow.svg"
import mic from "@/assets/conf/mic-pixel.svg"

/** Figma "+1 LVL" font. */
// Only shown after a level up: not preloaded, so it never competes with the first paint.
const pixelify = Pixelify_Sans({ weight: "500", subsets: ["latin"], preload: false })

/** Seconds to hold for a level up, to drain back on release, and to show "+1 LVL". */
const HOLD = 1.6
const RELEASE = 0.45
const CELEBRATE = 1.2
const FADE_OUT = 0.6

/** Figma "STAR": a 9×9 pixel sparkle, [column, row, shade]. */
const STAR_PIXELS: [number, number, "base" | "light" | "dark"][] = [
  [4, 0, "base"],
  [3, 1, "base"],
  [4, 1, "light"],
  [5, 1, "base"],
  [3, 2, "base"],
  [4, 2, "base"],
  [5, 2, "base"],
  [1, 3, "base"],
  [2, 3, "base"],
  [3, 3, "base"],
  [4, 3, "base"],
  [5, 3, "light"],
  [6, 3, "base"],
  [7, 3, "base"],
  [0, 4, "base"],
  [1, 4, "dark"],
  [2, 4, "base"],
  [3, 4, "base"],
  [4, 4, "base"],
  [5, 4, "base"],
  [6, 4, "base"],
  [7, 4, "light"],
  [8, 4, "base"],
  [1, 5, "base"],
  [2, 5, "base"],
  [3, 5, "dark"],
  [4, 5, "base"],
  [5, 5, "base"],
  [6, 5, "base"],
  [7, 5, "base"],
  [3, 6, "base"],
  [4, 6, "base"],
  [5, 6, "base"],
  [3, 7, "base"],
  [4, 7, "dark"],
  [5, 7, "base"],
  [4, 8, "base"],
]

const SHADES = { base: "fill-level", light: "fill-level-light", dark: "fill-level-dark" }

/** Figma sparkles around "+1 LVL": top-left corner and size, in px. */
const SPARKLES = [
  { left: 170, top: 16, size: 28 },
  { left: 0, top: 59, size: 15 },
  { left: 168, top: 63, size: 11 },
  { left: 12, top: 3, size: 19 },
  { left: 25, top: 34, size: 10 },
  { left: 87, top: 69, size: 11.556 },
  { left: 136, top: 0, size: 11.556 },
  { left: 85, top: 11.78, size: 8 },
]

/**
 * Figma "+1 Conf" (MC Conf period): pixel microphones instead of the stars, each centred at
 * (x, y) in px, `width` × `height`, turned by `rotate` degrees.
 */
const MICS = [
  { x: 178.83, y: 29.98, width: 17.818, height: 28, rotate: -18.77 },
  { x: 6.72, y: 66.48, width: 9.545, height: 15, rotate: -16.64 },
  { x: 171.42, y: 68.49, width: 12.091, height: 19, rotate: 10.07 },
  { x: 17.97, y: 12.48, width: 12.091, height: 19, rotate: 39.15 },
  { x: 18.1, y: 38.99, width: 6.364, height: 10, rotate: 12.49 },
  { x: 90.73, y: 74.99, width: 7.636, height: 12, rotate: 54.59 },
  { x: 139.73, y: 5.96, width: 7.636, height: 12, rotate: -114.52 },
  { x: 87.46, y: 15.76, width: 8.909, height: 14, rotate: -41.67 },
]

/** Seconds of the reveal (Figma "Horizontal pixel spread · scattered"), and its 15px cells. */
const REVEAL = 1.5
const CELL = 15

/** A fixed pseudo-random number in [0, 1) for `seed`: the same scatter on every render. */
function scatter(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

function between(seed: number, min: number, max: number) {
  return min + scatter(seed) * (max - min)
}

/**
 * The reveal's pixels, one per cell of a 16 × 5 grid centred on the button, plus small fragments:
 * each pops in from the left, holds, then flies right. Columns start about 64ms apart, so the
 * wave runs left to right. Times in seconds, offsets in px.
 */
const REVEAL_PIXELS = [
  ...Array.from({ length: 80 }, (_, i) => {
    const column = i % 16
    const row = Math.floor(i / 16)
    return {
      left: column * CELL,
      top: row * CELL,
      size: CELL,
      t: 0.16 + column * 0.064 + between(i + 1, 0, 0.15),
      d: between(i + 101, 0.18, 0.38),
      x0: between(i + 201, -15, -3),
      y0: between(i + 301, -11, 11),
      s0: between(i + 401, 0.34, 0.74),
      x2: between(i + 501, 4, 21),
      y2: between(i + 601, -17, 17),
      s2: between(i + 701, 0.22, 0.41),
      light: scatter(i + 801) > 0.8,
    }
  }),
  ...Array.from({ length: 22 }, (_, i) => ({
    left: between(i + 901, 0, 16 * CELL),
    top: between(i + 1001, 0, 5 * CELL),
    size: 5,
    t: between(i + 1101, 0.24, 1.17),
    d: 0.25,
    x0: 0,
    y0: 0,
    s0: 1,
    x2: between(i + 1201, 9, 28),
    y2: between(i + 1301, -20, 20),
    s2: 0.38,
    light: true,
  })),
]

/** The three 15px rows of the revealed button, each growing from its own start (s). */
const REVEAL_ROWS = [0, 1, 2].map((row) => ({
  top: row * CELL,
  start: between(row + 1401, 0.28, 0.44),
}))

/** Where the MC Conf button stands: still hidden, revealing, then the conference one. */
type Stage = "hidden" | "revealing" | "revealed"

function Star({ size, className }: { size: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 9 9"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden
      className={className}
    >
      {STAR_PIXELS.map(([x, y, shade]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} className={SHADES[shade]} />
      ))}
    </svg>
  )
}

/** Figma "Hold to level up" label with its arrow. */
function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative flex items-center justify-center gap-2.5 px-7 text-[16.974px] leading-[24.248px] font-medium whitespace-nowrap text-muted uppercase">
      {children}
      <span className="grid size-[13.337px] place-items-center">
        <Image src={arrow} alt="" unoptimized draggable={false} className="max-w-none -rotate-90" />
      </span>
    </span>
  )
}

/**
 * The MC Conf reveal over the button: the blue button grows in from the left in 15px steps, row
 * by row, under a wave of pixels popping in and flying right. CSS animations only (`conf-pixel`,
 * `conf-row` in globals.css): one compositor pass, smooth on phones.
 */
function Reveal() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {REVEAL_ROWS.map(({ top, start }) => (
        <span
          key={top}
          className="absolute inset-0 flex items-center justify-center rounded-[2px] bg-conf-button"
          style={
            {
              "--row-top": `${top}px`,
              "--row-bottom": `${45 - top - CELL}px`,
              animation: `conf-row ${1.37 - start}s steps(16, end) ${start}s both`,
            } as React.CSSProperties
          }
        >
          <Label>Hold to level up</Label>
        </span>
      ))}
      <span className="absolute top-[-15px] left-[-4.33px] h-[75px] w-[240px]">
        {REVEAL_PIXELS.map(({ left, top, size, t, d, light, ...offsets }, i) => (
          <span
            key={i}
            className={cn("absolute opacity-0", light ? "bg-conf-light" : "bg-conf")}
            style={
              {
                left,
                top,
                width: size,
                height: size,
                "--x0": `${offsets.x0}px`,
                "--y0": `${offsets.y0}px`,
                "--s0": offsets.s0,
                "--x2": `${offsets.x2}px`,
                "--y2": `${offsets.y2}px`,
                "--s2": offsets.s2,
                animation: `conf-pixel ${d}s ${t}s both`,
              } as React.CSSProperties
            }
          />
        ))}
      </span>
    </span>
  )
}

/**
 * Figma "LEVEL UP BUTTON": press and hold the button and a teal bar fills it (releasing early
 * drains it back). Once full, "+1 LVL" pops above it with pixel sparkles, then fades out and the
 * button empties for another go. Works with a mouse, a finger, or Space / Enter.
 *
 * During the MC Conf period (`conf`), the button starts hidden ("Hold to reveal", score ???): the
 * first hold reveals the blue conference button with a pixel wave, then each hold scores "+1 Conf"
 * with pixel microphones. The score starts over on each visit.
 */
export function LevelUp({ conf = false }: { conf?: boolean }) {
  const fill = useMotionValue(0)
  // While filling, the bar sits 1px inside the button (Figma "while holding"); once full it covers
  // the whole button (Figma completed frame), hiding the dark edge.
  const width = useTransform(fill, (value) => (value >= 1 ? "100.29%" : `${value * 99.86}%`))
  const inset = useTransform(fill, (value) => (value >= 1 ? "0%" : "2.22%"))
  const left = useTransform(fill, (value) => (value >= 1 ? "0%" : "0.43%"))
  const animation = useRef<ReturnType<typeof animate> | null>(null)
  const reduceMotion = useReducedMotion()
  const [holding, setHolding] = useState(false)
  const [leveledUp, setLeveledUp] = useState(false)
  const [stage, setStage] = useState<Stage>(conf ? "hidden" : "revealed")
  const [score, setScore] = useState(0)
  const blue = conf && stage === "revealed"

  // After the celebration, "+1 LVL" fades out and the button drains back to its default state.
  useEffect(() => {
    if (!leveledUp) return
    const timer = setTimeout(() => {
      setLeveledUp(false)
      animation.current = animate(fill, 0, { duration: FADE_OUT, ease: EASE_IN_OUT_QUART })
    }, CELEBRATE * 1000)
    return () => clearTimeout(timer)
  }, [leveledUp, fill])

  // Once the pixel wave has passed, the conference button is in place, empty.
  useEffect(() => {
    if (stage !== "revealing") return
    const timer = setTimeout(() => {
      fill.set(0)
      setStage("revealed")
    }, REVEAL * 1000)
    return () => clearTimeout(timer)
  }, [stage, fill])

  function complete() {
    setHolding(false)
    if (stage === "hidden") {
      if (reduceMotion) {
        fill.set(0)
        setStage("revealed")
      } else {
        setStage("revealing")
      }
      return
    }
    if (conf) setScore((value) => value + 1)
    setLeveledUp(true)
  }

  function start() {
    if (leveledUp || holding || stage === "revealing") return
    setHolding(true)
    animation.current?.stop()
    animation.current = animate(fill, 1, {
      duration: HOLD * (1 - fill.get()),
      ease: "linear",
      onComplete: complete,
    })
  }

  function release() {
    if (!holding) return
    setHolding(false)
    animation.current?.stop()
    animation.current = animate(fill, 0, { duration: RELEASE, ease: EASE_OUT_QUART })
  }

  const label = stage === "revealed" ? "Hold to level up" : "Hold to reveal"

  return (
    <div className="relative flex w-[233.337px] flex-col items-center gap-[5px] select-none">
      <div aria-live="polite" className="relative h-[80.556px] w-[198px]">
        <AnimatePresence>
          {leveledUp && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: FADE_OUT, ease: EASE_OUT_QUART }}
              className="absolute inset-0"
            >
              {conf ? (
                <>
                  <p
                    className={cn(
                      pixelify.className,
                      "absolute top-[20.96px] left-[24.22px] flex gap-2 text-[40.263px] leading-[51px] font-medium whitespace-nowrap text-conf",
                    )}
                  >
                    <span>+1</span>
                    <span>Conf</span>
                    <span className="sr-only">: score {score}</span>
                  </p>
                  {MICS.map(({ x, y, width, height, rotate }, i) => (
                    <motion.span
                      key={`${x}-${y}`}
                      className="absolute"
                      style={{ left: x - width / 2, top: y - height / 2, width, height }}
                      initial={{ scale: 0, rotate: rotate - 30 }}
                      animate={{ scale: [0, 1.25, 1], rotate }}
                      transition={{ duration: 0.5, delay: 0.05 * i, ease: EASE_OUT_QUART }}
                    >
                      <Image
                        src={mic}
                        alt=""
                        unoptimized
                        draggable={false}
                        className="size-full max-w-none"
                      />
                    </motion.span>
                  ))}
                </>
              ) : (
                <>
                  <p
                    className={cn(
                      pixelify.className,
                      "absolute top-[21px] left-[35px] flex gap-[10.737px] text-[40.263px] leading-[51px] font-medium whitespace-nowrap text-level drop-shadow-[0_4px_1.8px_rgb(0_193_198/0.28)]",
                    )}
                  >
                    <span>+1</span>
                    <span>LVL</span>
                    <span className="sr-only">: level up!</span>
                  </p>
                  {SPARKLES.map(({ left, top, size }, i) => (
                    <motion.span
                      key={`${left}-${top}`}
                      className="absolute"
                      style={{ left, top }}
                      initial={{ scale: 0 }}
                      animate={{ scale: [0, 1.25, 1], rotate: [0, 90, 90] }}
                      transition={{ duration: 0.5, delay: 0.05 * i, ease: EASE_OUT_QUART }}
                    >
                      <Star size={size} />
                    </motion.span>
                  ))}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <motion.button
        type="button"
        aria-label={label}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          start()
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(event) => {
          if ((event.key === " " || event.key === "Enter") && !event.repeat) {
            event.preventDefault()
            start()
          }
        }}
        onKeyUp={(event) => {
          if (event.key === " " || event.key === "Enter") release()
        }}
        onBlur={release}
        onContextMenu={(event) => event.preventDefault()}
        animate={{ scale: holding ? 0.97 : 1 }}
        transition={{ duration: 0.2, ease: EASE_OUT_QUART }}
        className={cn(
          "relative h-[45px] w-[231.337px] cursor-pointer touch-none shadow-[0_1.212px_2.425px_0_rgb(10_13_18/0.05)] outline-none [-webkit-touch-callout:none] focus-visible:ring-4 focus-visible:ring-secondary",
          blue ? "rounded-[2px] bg-conf-button" : "rounded-lg bg-level-button",
        )}
      >
        {/* Inner glow. */}
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 shadow-[inset_0_0_4.6px_0_var(--color-level-glow)]",
            blue ? "rounded-[2px]" : "rounded-lg",
          )}
        />
        {/* Fill: Figma highlight and fill layers (rendered there as a solid teal, measured). */}
        <motion.span
          aria-hidden
          style={{ width, top: inset, bottom: inset, left }}
          className={cn(
            "pointer-events-none absolute overflow-hidden",
            blue ? "rounded-[2px]" : "rounded-[7px]",
          )}
        >
          <span
            className={cn(
              "absolute inset-0 shadow-[inset_0_0_10px_0_white]",
              blue ? "bg-conf" : "bg-level",
            )}
          />
          <span
            className={cn(
              "absolute inset-0 shadow-[inset_0_0_10px_0_rgb(255_255_255/0.25)]",
              blue ? "bg-conf" : "bg-level",
            )}
          />
        </motion.span>
        <Label>{label}</Label>
        {stage === "revealing" && <Reveal />}
      </motion.button>

      {conf && (
        // The score turns blue with the reveal's wave, and each new value rolls in from below.
        <p
          className={cn(
            "flex w-full justify-center gap-[0.3em] text-center text-sm leading-[24.248px] font-medium uppercase transition-colors duration-1000 ease-in-out-quart",
            stage === "hidden" ? "text-level" : "text-conf",
          )}
        >
          Score:
          <span className="relative inline-grid overflow-hidden">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={stage === "revealed" ? score : "hidden"}
                initial={{ y: reduceMotion ? 0 : "100%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: reduceMotion ? 0 : "-100%", opacity: 0 }}
                transition={{ duration: 0.35, ease: EASE_OUT_QUART }}
                className="col-1 row-1"
              >
                {stage === "revealed" ? score : "???"}
              </motion.span>
            </AnimatePresence>
          </span>
        </p>
      )}
    </div>
  )
}
