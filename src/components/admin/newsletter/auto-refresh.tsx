"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

/** Reloads the page's data every few seconds while something is moving. */
export function AutoRefresh({ seconds = 5 }: { seconds?: number }) {
  const router = useRouter()

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh()
    }, seconds * 1000)
    return () => clearInterval(timer)
  }, [router, seconds])

  return null
}
