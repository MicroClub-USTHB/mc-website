import "server-only"

import { v2 as cloudinary } from "cloudinary"

import { IMAGE_FORMATS, sizedImageUrl } from "@/lib/media/rules"

/** Public pictures of the blog and the newsletter, apart from the private student IDs. */
const FOLDER = "microclub/media"

function settings() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null
}

export function imageUploadsEnabled() {
  return settings() !== null
}

function configure() {
  const config = settings()
  if (!config) throw new Error("Cloudinary is not configured")
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  })
  return config
}

/** Permission for the browser to upload one picture straight to Cloudinary. */
export function signImageUpload() {
  const { cloudName, apiKey, apiSecret } = configure()
  const params = {
    allowed_formats: IMAGE_FORMATS.join(","),
    folder: FOLDER,
    timestamp: Math.round(Date.now() / 1000),
  }
  return {
    cloudName,
    apiKey,
    ...params,
    signature: cloudinary.utils.api_sign_request(params, apiSecret),
  }
}

/** Has Cloudinary copy a picture from the web, and returns our address of it. */
export async function copyImage(url: string) {
  configure()
  const result = await cloudinary.uploader.upload(url, { folder: FOLDER })
  return sizedImageUrl(result.secure_url)
}
