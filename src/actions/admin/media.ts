"use server"

import { requireStaff } from "@/lib/auth/session"
import { signImageUpload } from "@/lib/media/cloudinary-images"
import { isRateLimited } from "@/lib/rate-limit"

/** For the blog and newsletter editors. */
export async function createImageUploadSignature() {
  const { user } = await requireStaff({ permissions: { blog: ["manage"] } })
  if (await isRateLimited(`image-upload:${user.id}`, 100, 60 * 60 * 1000)) {
    return { error: "Too many uploads. Try again later." }
  }
  try {
    return { signed: signImageUpload() }
  } catch (error) {
    console.error("Media: signing an upload failed", error)
    return { error: "Picture uploads are not available." }
  }
}
