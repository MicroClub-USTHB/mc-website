"use server"

import { revalidatePath } from "next/cache"

import { adminRoutes } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { deleteSubscriber } from "@/lib/newsletter/subscribers"

/** Removes an address from the list for good. */
export async function removeSubscriber(id: string) {
  await requireStaff({ permissions: { newsletter: ["manage"] } })
  await deleteSubscriber(id)
  revalidatePath(adminRoutes.subscribers)
}
