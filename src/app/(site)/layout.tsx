import { MicroBot } from "@/components/layout/microbot"
import { SiteFooter } from "@/components/layout/site-footer"
import { SiteMenu } from "@/components/layout/site-menu"
import { Newsletter } from "@/components/newsletter/newsletter"
import { FeedbackModalProvider } from "@/providers/feedback-modal-provider"

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <FeedbackModalProvider>
      <SiteMenu />
      <main className="flex-1">{children}</main>
      <Newsletter />
      <SiteFooter />
      <MicroBot />
    </FeedbackModalProvider>
  )
}
