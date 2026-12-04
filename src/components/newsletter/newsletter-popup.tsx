"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { useLenis } from "lenis/react"

import { GoogleMockButton } from "@/components/newsletter/google-mock-button"
import { NewsletterForm } from "@/components/newsletter/newsletter-form"
import {
  McDialog,
  McDialogContent,
  McDialogDescription,
  McDialogHeader,
  McDialogTitle,
} from "@/components/ui/mc-dialog"
import { NEWSLETTER } from "@/const/newsletter"
import { isPopupDone, markPopupDone } from "@/lib/newsletter/popup-memory"

/** Time on the landing page before asking. */
const DELAY_MS = 8000

/**
 * Newsletter invitation on the landing page, once per browser: closing it or subscribing is
 * remembered. It waits while the splash or another dialog is on screen.
 */
export function NewsletterPopup({ googleMock }: { googleMock: boolean }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const lenis = useLenis()

  useEffect(() => {
    if (pathname !== "/" || isPopupDone()) return
    let timer = setTimeout(function show() {
      if (isPopupDone()) return
      if (document.querySelector("[data-splash], [role=dialog]")) timer = setTimeout(show, 2000)
      else setOpen(true)
    }, DELAY_MS)
    return () => clearTimeout(timer)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    lenis?.stop()
    return () => lenis?.start()
  }, [open, lenis])

  function handleOpenChange(next: boolean) {
    if (!next) markPopupDone()
    setOpen(next)
  }

  return (
    <McDialog open={open} onOpenChange={handleOpenChange}>
      <McDialogContent
        data-lenis-prevent
        className="max-h-[calc(100svh-2rem)] content-start overflow-y-auto sm:min-h-0"
      >
        <McDialogHeader>
          <McDialogTitle className="pr-8 header-xs text-primary">
            {NEWSLETTER.popup.title}
          </McDialogTitle>
          <McDialogDescription className="paragraph-md">{NEWSLETTER.intro}</McDialogDescription>
        </McDialogHeader>
        {googleMock && <GoogleMockButton />}
        <NewsletterForm source="popup" />
      </McDialogContent>
    </McDialog>
  )
}
