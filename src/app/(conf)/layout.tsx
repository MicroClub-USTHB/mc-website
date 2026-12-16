import { notFound } from "next/navigation"
import { connection } from "next/server"

import { SiteMenu } from "@/components/layout/site-menu"
import { isConfOpen } from "@/lib/conf/window"
import { FeedbackModalProvider } from "@/providers/feedback-modal-provider"

/**
 * MC Conf registrations route group, drawn like `(registrations)`: the menu and the feedback
 * modals, no footer, no chatbot. Outside `CONF_WINDOW` (`src/config/conf.ts`) the layout itself
 * returns the 404, rendered by the root `not-found.tsx` (no menu bar). The badge download route
 * lives here too: route handlers do not go through layouts, so badges stay downloadable.
 */
export default async function ConfLayout({ children }: { children: React.ReactNode }) {
  await connection()
  if (!isConfOpen()) notFound()

  return (
    <FeedbackModalProvider>
      <SiteMenu />
      <main className="flex-1">{children}</main>
    </FeedbackModalProvider>
  )
}
