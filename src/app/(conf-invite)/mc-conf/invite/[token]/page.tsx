import type { Metadata } from "next"
import Link from "next/link"

import { confirmConfInvite } from "@/actions/public/register-conf"
import { ConfForm } from "@/components/conf/conf-form"
import { ConfPage } from "@/components/conf/conf-page"
import { McButton } from "@/components/ui/mc-button"
import { CONF_EDITION } from "@/config/conf"
import { EMPTY_CONF_VALUES } from "@/lib/conf/schema"
import { findInvite } from "@/lib/conf/store"

export const metadata: Metadata = {
  title: `MC Conf ${CONF_EDITION} invitation`,
  robots: { index: false, follow: false },
}

/**
 * A VIP's private invitation (link from their email): their details, prefilled with what the team
 * entered, to confirm. Phone and email are not shared on the badge unless they choose to.
 */
export default async function ConfInvitePage({ params }: PageProps<"/mc-conf/invite/[token]">) {
  const { token } = await params
  const guest = /^[\w-]{20,64}$/.test(token) ? await findInvite(token) : null

  if (!guest) {
    return (
      <ConfPage
        title="INVITATION UNAVAILABLE"
        intro="This invitation link has expired or was already used. If you already confirmed, your badge is in your inbox; otherwise, ask the Micro Club team for a new link."
      >
        <McButton size="xl" className="h-12" nativeButton={false} render={<Link href="/" />}>
          HOME PAGE
        </McButton>
      </ConfPage>
    )
  }

  return (
    <ConfPage
      title={`MC CONF ${CONF_EDITION}`}
      intro={`Welcome ${guest.firstName}, you are invited as a VIP guest. Check your details to get your badge: attendees will scan its QR code to save your contact.`}
    >
      <ConfForm
        initial={{
          ...EMPTY_CONF_VALUES,
          firstName: guest.firstName,
          lastName: guest.lastName,
          email: guest.email,
          organization: guest.organization ?? "",
          role: guest.role ?? "",
          linkedin: guest.linkedin ?? "",
          github: guest.github ?? "",
          showEmail: false,
        }}
        lockedEmail={guest.email}
        phoneOptional
        action={confirmConfInvite.bind(null, token)}
        submitLabel="CONFIRM"
      />
    </ConfPage>
  )
}
