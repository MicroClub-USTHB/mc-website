import Link from "next/link"

import { adminRoutes } from "@/config/admin"
import { CONF_EDITION } from "@/config/conf"
import { cn } from "@/lib/utils"

const TABS = [
  { href: adminRoutes.conf, label: "Participants" },
  { href: adminRoutes.confGuests, label: "VIP guests" },
] as const

/** Title, counters and tabs shared by the MC Conf admin pages. */
export function ConfHeader({
  current,
  overview,
}: {
  current: (typeof TABS)[number]["href"]
  overview: { registered: number; vips: number; pendingVips: number }
}) {
  const counters = [
    { label: "Registered", value: overview.registered },
    { label: "VIPs confirmed", value: overview.vips },
    { label: "VIPs invited, waiting", value: overview.pendingVips },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="header-md font-heading text-foreground">MC Conf {CONF_EDITION}</h1>
        <p className="paragraph-md text-muted-foreground">
          Everyone registered gets a badge by email. At the entrance, compare their details with the
          export.
        </p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        {counters.map((counter) => (
          <div key={counter.label} className="rounded-xl border border-border bg-card p-4">
            <dt className="paragraph-sm text-muted-foreground">{counter.label}</dt>
            <dd className="header-sm font-heading text-foreground tabular-nums">{counter.value}</dd>
          </div>
        ))}
      </dl>
      <nav aria-label="MC Conf" className="flex gap-1 border-b border-border">
        {TABS.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.href === current ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 paragraph-sm font-medium outline-none focus-visible:ring-4 focus-visible:ring-ring",
              tab.href === current
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
