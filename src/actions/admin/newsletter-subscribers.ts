"use server"

import { revalidatePath } from "next/cache"

import { adminRoutes } from "@/config/admin"
import { requireStaff } from "@/lib/auth/session"
import { IMPORT_LIMIT, parseEmailList } from "@/lib/newsletter/schema"
import {
  deleteSubscriber,
  deleteSubscribers,
  importSubscribers,
} from "@/lib/newsletter/subscribers"

/** Removes an address from the list for good. */
export async function removeSubscriber(id: string) {
  await requireStaff({ permissions: { newsletter: ["manage"] } })
  await deleteSubscriber(id)
  revalidatePath(adminRoutes.subscribers)
}

export async function importCsv(
  _previous: { message?: string; error?: string },
  formData: FormData,
): Promise<{ message?: string; error?: string }> {
  await requireStaff({ permissions: { newsletter: ["manage"] } })
  const file = formData.get("file")
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file." }
  if (file.size > 900_000) return { error: "The file is too large: split it." }
  if (formData.get("consent") !== "on") return { error: "Tick the box to confirm." }
  const emails = parseEmailList(await file.text())
  if (emails.length === 0) return { error: "No email address found in this file." }
  if (emails.length > IMPORT_LIMIT) return { error: `${IMPORT_LIMIT} addresses at most at once.` }
  const added = await importSubscribers(emails)
  revalidatePath(adminRoutes.subscribers)
  return { message: `${added} added, ${emails.length - added} already in the list.` }
}

export async function removeSubscribers(ids: string[]) {
  await requireStaff({ permissions: { newsletter: ["manage"] } })
  if (!Array.isArray(ids)) return
  await deleteSubscribers(ids.slice(0, 100).map(String))
  revalidatePath(adminRoutes.subscribers)
}
