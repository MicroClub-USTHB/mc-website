"use client"

import { motion, MotionConfig } from "motion/react"

import { EASE_OUT_EXPO } from "@/lib/easing"

/** Rises into place when scrolled into view. Only fades for visitors who prefer less motion. */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ duration: 0.8, delay, ease: EASE_OUT_EXPO }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  )
}
