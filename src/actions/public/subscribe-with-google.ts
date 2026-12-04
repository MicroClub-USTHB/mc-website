"use server"

import { subscribe } from "@/lib/newsletter/subscribe"

/** The address the mock signs in with: `@seed.test`, so it is never a real person. */
const MOCK_EMAIL = "google.mock@seed.test"

/**
 * Mock of "Continue with Google", until the OAuth client is configured: subscribes a fake address,
 * in development only. The real one will take Google's ID token and verify it here: never trust an
 * address sent by the browser as verified by Google.
 */
export async function subscribeWithGoogleMock(): Promise<{ ok: boolean }> {
  if (process.env.NODE_ENV !== "development") return { ok: false }

  try {
    await subscribe(MOCK_EMAIL, "google")
    return { ok: true }
  } catch (error) {
    console.error("Newsletter: mock Google subscription failed", error)
    return { ok: false }
  }
}
