/** Remembers in this browser that the popup was closed or the visitor subscribed. */
const KEY = "mc-newsletter-popup"

export function isPopupDone() {
  try {
    return localStorage.getItem(KEY) !== null
  } catch {
    return false
  }
}

export function markPopupDone() {
  try {
    localStorage.setItem(KEY, "done")
  } catch {}
}
