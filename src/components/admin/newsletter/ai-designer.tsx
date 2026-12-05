"use client"

import { useState, useTransition } from "react"
import { SparklesIcon } from "lucide-react"

import { redesignNewsletter } from "@/actions/admin/newsletter-templates"
import {
  McAlertDialog,
  McAlertDialogAction,
  McAlertDialogCancel,
  McAlertDialogContent,
  McAlertDialogDescription,
  McAlertDialogFooter,
  McAlertDialogHeader,
  McAlertDialogTitle,
} from "@/components/ui/mc-alert-dialog"
import { McButton } from "@/components/ui/mc-button"
import { McInput } from "@/components/ui/mc-input"
import { PROMPT_LIMIT } from "@/lib/newsletter/design"

const IDEAS = [
  "Make it more visual, with a banner and columns",
  "Shorter and easier to scan",
  "Turn it into an event invitation",
]

export function AiDesigner({ id }: { id: string }) {
  const [prompt, setPrompt] = useState("")
  const [confirming, setConfirming] = useState(false)
  const [status, setStatus] = useState("")
  const [pending, startTransition] = useTransition()

  function design() {
    setConfirming(false)
    setStatus("Designing… this takes a few seconds.")
    startTransition(async () => {
      const result = await redesignNewsletter(id, prompt)
      // The editor holds its own copy: open the new design.
      if (result.ok) window.location.reload()
      else setStatus(result.message)
    })
  }

  return (
    <div className="flex flex-col gap-2 px-4 sm:px-8">
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setConfirming(true)
        }}
      >
        <McInput
          className="min-w-60 flex-1"
          aria-label="Design with AI"
          placeholder="Design with AI: describe the email or the change you want"
          maxLength={PROMPT_LIMIT}
          required
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
        />
        <McButton
          type="submit"
          icon="leading"
          iconDefinition={<SparklesIcon />}
          isLoading={pending}
          className="border-0"
        >
          Design
        </McButton>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        {IDEAS.map((idea) => (
          <McButton key={idea} variant="tertiary" size="sm" onClick={() => setPrompt(idea)}>
            {idea}
          </McButton>
        ))}
        <p aria-live="polite" className="paragraph-sm text-muted-foreground">
          {status}
        </p>
      </div>
      <McAlertDialog open={confirming} onOpenChange={setConfirming}>
        <McAlertDialogContent>
          <McAlertDialogHeader>
            <McAlertDialogTitle>Replace the design?</McAlertDialogTitle>
            <McAlertDialogDescription>
              The AI starts from the last saved version: unsaved changes and added pictures are not
              kept. You can restore the previous version from the history.
            </McAlertDialogDescription>
          </McAlertDialogHeader>
          <McAlertDialogFooter>
            <McAlertDialogCancel>Cancel</McAlertDialogCancel>
            <McAlertDialogAction onClick={design}>Design</McAlertDialogAction>
          </McAlertDialogFooter>
        </McAlertDialogContent>
      </McAlertDialog>
    </div>
  )
}
