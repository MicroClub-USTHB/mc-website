import { MicroBot } from "@/components/layout/microbot"
import { SiteFooter } from "@/components/layout/site-footer"
import { SiteMenu } from "@/components/layout/site-menu"
import { Newsletter } from "@/components/newsletter/newsletter"
import { NewsletterPopup } from "@/components/newsletter/newsletter-popup"
import { FeedbackModalProvider } from "@/providers/feedback-modal-provider"

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <FeedbackModalProvider>
      <SiteMenu />
      <main className="flex-1">{children}</main>
      <Newsletter />
      <SiteFooter />
      <MicroBot />
      {/* Google sign-in is only a mock for now: never offered in production. */}
      <NewsletterPopup googleMock={process.env.NODE_ENV === "development"} />
    </FeedbackModalProvider>
  )
}
