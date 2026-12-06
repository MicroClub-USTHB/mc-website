import { z } from "zod"

import { confRegistrationSchema } from "@/lib/conf/schema"

/**
 * A VIP invitation, filled in by the team (shared with the browser): who they are, and optionally
 * their LinkedIn and GitHub, so the team can also send the badge directly. The guest completes the
 * rest from their invitation link.
 */
export const guestInviteSchema = confRegistrationSchema.pick({
  firstName: true,
  lastName: true,
  email: true,
  organization: true,
  role: true,
  linkedin: true,
  github: true,
})

export type GuestInviteValues = z.infer<typeof guestInviteSchema>
