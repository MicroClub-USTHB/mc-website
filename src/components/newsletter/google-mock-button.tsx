"use client"

import { useState, useTransition } from "react"

import { subscribeWithGoogleMock } from "@/actions/public/subscribe-with-google"
import { McButton } from "@/components/ui/mc-button"
import { NEWSLETTER } from "@/const/newsletter"
import { markPopupDone } from "@/lib/newsletter/popup-memory"

/** "Continue with Google", mocked until the OAuth client is configured (development only). */
export function GoogleMockButton() {
  const [result, setResult] = useState<"success" | "error">()
  const [pending, startTransition] = useTransition()

  function handleClick() {
    startTransition(async () => {
      const { ok } = await subscribeWithGoogleMock()
      if (ok) markPopupDone()
      setResult(ok ? "success" : "error")
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <McButton
        variant="secondary"
        size="lg"
        isLoading={pending}
        onClick={handleClick}
        className="w-full"
      >
        {NEWSLETTER.popup.google} (mock)
      </McButton>
      <p role="status" className="paragraph-sm text-muted-foreground empty:hidden">
        {result && NEWSLETTER.popup[result]}
      </p>
      <p className="text-center paragraph-sm text-muted-foreground">{NEWSLETTER.popup.separator}</p>
    </div>
  )
}
