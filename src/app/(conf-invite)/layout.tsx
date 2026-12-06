import { SiteMenu } from "@/components/layout/site-menu"
import { FeedbackModalProvider } from "@/providers/feedback-modal-provider"

/**
 * VIP invitation pages: drawn like the MC Conf form, but not behind its window, so an invited
 * guest can confirm before the public registrations open or after they close.
 */
export default function ConfInviteLayout({ children }: { children: React.ReactNode }) {
  return (
    <FeedbackModalProvider>
      <SiteMenu />
      <main className="flex-1">{children}</main>
    </FeedbackModalProvider>
  )
}
