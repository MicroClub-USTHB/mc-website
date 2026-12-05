"use client"

import { useActionState } from "react"
import { SparklesIcon } from "lucide-react"

import { generateNewsletter } from "@/actions/admin/newsletter-templates"
import { McButton } from "@/components/ui/mc-button"
import { McTextarea } from "@/components/ui/mc-textarea"
import { PROMPT_LIMIT } from "@/lib/newsletter/design"

export function AiDraftForm({ mock }: { mock: boolean }) {
  const [state, formAction, pending] = useActionState(generateNewsletter, {})

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <McTextarea
        label={mock ? "Design with AI (mock until an AI key is set)" : "Design with AI"}
        name="prompt"
        placeholder="An invitation to our Git workshop for beginners..."
        maxLength={PROMPT_LIMIT}
        required
        defaultValue={state.prompt}
        error={state.error}
      />
      <McButton
        type="submit"
        icon="leading"
        iconDefinition={<SparklesIcon />}
        isLoading={pending}
        className="self-start border-0"
      >
        Design the email
      </McButton>
    </form>
  )
}
