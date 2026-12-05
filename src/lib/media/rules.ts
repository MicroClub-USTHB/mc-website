export const IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp", "gif"] as const
export const IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/gif"
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024

export function imageProblem(file: { type: string; size: number }) {
  if (!IMAGE_TYPES.split(",").includes(file.type)) return "Use a JPG, PNG, WebP or GIF picture."
  if (file.size > IMAGE_MAX_BYTES) return "The picture must be under 5 MB."
  return null
}

/** The delivery address of an upload, no wider than articles and emails need. */
export function sizedImageUrl(url: string) {
  return url.replace("/image/upload/", "/image/upload/c_limit,w_1600,q_auto/")
}

/** Pictures still served by Medium. */
export function isMediumImage(url: string) {
  try {
    const { protocol, hostname } = new URL(url)
    return protocol === "https:" && /^(cdn-images-\d+|miro)\.medium\.com$/.test(hostname)
  } catch {
    return false
  }
}
