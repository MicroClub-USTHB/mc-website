import { CircleAlertIcon } from "lucide-react"

import { FeedbackModalFrame } from "@/components/feedback-modal/feedback-modal-frame"
import type { FeedbackModalProps } from "@/components/feedback-modal/types"

/** Figma copy of the modal (the title shows in caps). */
const COPY = {
  title: "LEAVING WITHOUT SAVING ?",
  description: "Your changes are not saved. Are you sure you want to leave?",
  actionLabel: "Try Again",
  secondaryLabel: "Home Page",
}

/** Warning modal. Its own file, so it can be redesigned without the others. */
export function WarningModal(props: FeedbackModalProps) {
  return (
    <FeedbackModalFrame
      {...COPY}
      {...Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined))}
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={props.title ?? COPY.title}
      icon={CircleAlertIcon}
      tone="bg-warning-foreground text-warning"
    />
  )
}
