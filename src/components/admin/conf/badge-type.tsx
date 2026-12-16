import { McBadge } from "@/components/ui/mc-badge"

/** A participant's badge type. */
export function BadgeType({ badge }: { badge: "attendee" | "vip" }) {
  return badge === "vip" ? (
    <McBadge variant="leading">VIP</McBadge>
  ) : (
    <McBadge variant="outline">Attendee</McBadge>
  )
}
