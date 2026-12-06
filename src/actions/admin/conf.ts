"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { adminRoutes } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { guestInviteSchema, type GuestInviteValues } from "@/lib/conf/guest-schema"
import { githubHandle, linkedinHandle } from "@/lib/conf/schema"
import {
  ConfInviteError,
  cancelInvite,
  confirmVipDirectly,
  inviteVip,
  resendBadge,
  resendInvite,
} from "@/lib/conf/store"

export type ConfActionResult =
  { status: "success"; message: string } | { status: "error"; message: string }

const idSchema = z.string().regex(/^[a-f\d]{24}$/i)

async function staff() {
  const { user } = await requireStaff({ permissions: { conf: ["manage"] } })
  return { id: user.id, name: user.name }
}

/** Runs an MC Conf admin action: its own errors are shown, others logged as a generic failure. */
async function run(task: () => Promise<string>): Promise<ConfActionResult> {
  try {
    const message = await task()
    revalidatePath(adminRoutes.conf, "layout")
    return { status: "success", message }
  } catch (error) {
    if (error instanceof ConfInviteError) return { status: "error", message: error.message }
    console.error("MC Conf admin action failed", error)
    return { status: "error", message: "It did not work. Try again." }
  }
}

export async function inviteGuest(input: GuestInviteValues): Promise<ConfActionResult> {
  const actor = await staff()
  const parsed = guestInviteSchema.safeParse(input)
  if (!parsed.success) return { status: "error", message: "Check the form and try again." }
  const values = parsed.data
  return run(async () => {
    await inviteVip(
      {
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        organization: values.organization,
        role: values.role,
        linkedin: values.linkedin.trim() ? linkedinHandle(values.linkedin) : undefined,
        github: values.github.trim() ? githubHandle(values.github) : undefined,
      },
      actor,
    )
    return `Invitation sent to ${values.email}.`
  })
}

export async function resendGuestInvite(id: string): Promise<ConfActionResult> {
  await staff()
  if (!idSchema.safeParse(id).success) return { status: "error", message: "Unknown guest." }
  return run(async () => {
    await resendInvite(id)
    return "A new invitation link was sent. The previous one no longer works."
  })
}

export async function cancelGuestInvite(id: string): Promise<ConfActionResult> {
  await staff()
  if (!idSchema.safeParse(id).success) return { status: "error", message: "Unknown guest." }
  return run(async () => {
    await cancelInvite(id)
    return "Invitation cancelled."
  })
}

export async function sendGuestBadgeNow(id: string): Promise<ConfActionResult> {
  await staff()
  if (!idSchema.safeParse(id).success) return { status: "error", message: "Unknown guest." }
  return run(async () => {
    const emailed = await confirmVipDirectly(id)
    if (!emailed)
      throw new ConfInviteError(
        "Confirmed, but the badge email failed: resend it from the participants list.",
      )
    return "Badge sent."
  })
}

export async function resendParticipantBadge(id: string): Promise<ConfActionResult> {
  await staff()
  if (!idSchema.safeParse(id).success) return { status: "error", message: "Unknown participant." }
  return run(async () => {
    if (!(await resendBadge(id))) throw new ConfInviteError("The badge email could not be sent.")
    return "Badge sent again."
  })
}
