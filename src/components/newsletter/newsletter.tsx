import { NewsletterForm } from "@/components/newsletter/newsletter-form"
import { NEWSLETTER } from "@/const/newsletter"

/** Newsletter subscribe block, above the footer on the public site. */
export function Newsletter() {
  return (
    <section aria-labelledby="newsletter-title" className="bg-background text-foreground">
      <div className="mx-auto flex max-w-site flex-col gap-6 border-t border-border px-4 py-12 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10 lg:px-20">
        <div className="flex flex-col gap-1.5">
          <h2 id="newsletter-title" className="header-xs font-medium text-primary">
            {NEWSLETTER.title}
          </h2>
          <p className="paragraph-md text-muted-foreground">{NEWSLETTER.intro}</p>
        </div>
        <div className="w-full lg:w-147.25">
          <NewsletterForm />
        </div>
      </div>
    </section>
  )
}
