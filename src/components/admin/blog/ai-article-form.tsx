"use client"

import { useActionState } from "react"
import { SparklesIcon } from "lucide-react"

import { generateArticle } from "@/actions/admin/blog"
import { McButton } from "@/components/ui/mc-button"
import { McTextarea } from "@/components/ui/mc-textarea"

export function AiArticleForm({ mock }: { mock: boolean }) {
  const [state, formAction, pending] = useActionState(generateArticle, {})

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <McTextarea
        label={mock ? "Draft with AI (mock until an AI key is set)" : "Draft with AI"}
        name="prompt"
        placeholder="A beginner's guide to Git branches, from our last workshop..."
        maxLength={1000}
        required
        defaultValue={state.prompt}
        error={state.error}
      />
      <McButton
        type="submit"
        variant="secondary"
        icon="leading"
        iconDefinition={<SparklesIcon />}
        isLoading={pending}
        className="self-start"
      >
        Write a draft
      </McButton>
    </form>
  )
}
