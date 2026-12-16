import type { Metadata, ResolvingMetadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"

import { registerConf } from "@/actions/public/register-conf"
import { ConfForm } from "@/components/conf/conf-form"
import { ConfPage } from "@/components/conf/conf-page"
import { CONF_EDITION } from "@/config/conf"
import { siteRoutes } from "@/config/site"
import { EMPTY_CONF_VALUES } from "@/lib/conf/schema"
import { isConfOpen } from "@/lib/conf/window"

export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  await connection()
  if (!isConfOpen()) notFound()

  const { openGraph } = await parent
  const description = `Register for MC Conf ${CONF_EDITION}, Micro Club's tech networking conference: get your badge and meet the community.`
  return {
    title: `MC Conf ${CONF_EDITION}`,
    description,
    alternates: { canonical: siteRoutes.conf },
    openGraph: {
      ...openGraph,
      title: `MC Conf ${CONF_EDITION}`,
      description,
      url: siteRoutes.conf,
    },
  }
}

/**
 * MC Conf registration: one step, no review. Saving sends the badge by email (and offers its
 * download), whose QR code holds the participant's contact card for networking. A 404 outside
 * `CONF_WINDOW`, checked on each request.
 */
export default async function ConfRegistrationPage() {
  await connection()
  if (!isConfOpen()) notFound()

  return (
    <ConfPage
      title={`MC CONF ${CONF_EDITION}`}
      intro="Register to get your badge: show it at the entrance, and let people scan its QR code to save your contact."
    >
      <ConfForm initial={EMPTY_CONF_VALUES} action={registerConf} submitLabel="GET MY BADGE" />
    </ConfPage>
  )
}
