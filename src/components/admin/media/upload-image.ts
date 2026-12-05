import { createImageUploadSignature } from "@/actions/admin/media"
import { imageProblem, sizedImageUrl } from "@/lib/media/rules"

/** Uploads a picture from the browser and returns its public address. */
export async function uploadImage(file: File) {
  const problem = imageProblem(file)
  if (problem) throw new Error(problem)
  const { signed, error } = await createImageUploadSignature()
  if (!signed) throw new Error(error)

  const { cloudName, apiKey, ...params } = signed
  const body = new FormData()
  body.set("file", file)
  body.set("api_key", apiKey)
  for (const [name, value] of Object.entries(params)) body.set(name, String(value))

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body,
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !result?.secure_url) {
    throw new Error(result?.error?.message ?? "The upload failed.")
  }
  return sizedImageUrl(result.secure_url as string)
}

/** Asks for a file. `null` when the picker is closed. */
export function pickImage(accept: string) {
  return new Promise<File | null>((resolve) => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = accept
    input.onchange = () => resolve(input.files?.[0] ?? null)
    input.oncancel = () => resolve(null)
    input.click()
  })
}
