import { useEffect } from "react"

/**
 * While `dirty`, asks before unsaved work is lost: reload, closing the tab, or a click on a link
 * to another page. The browser's back button is not covered.
 */
export function useLeaveGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return

    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()

    function onClick(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
      const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>("a[href]")
      // Links inside the editor's text do not navigate.
      if (!anchor || anchor.target === "_blank" || anchor.closest("[contenteditable]")) return
      const url = new URL(anchor.href, window.location.href)
      if (url.pathname === window.location.pathname) return
      if (window.confirm("Leave without saving your changes?")) return
      // Capture phase on the document: runs before Next sees the click.
      event.preventDefault()
      event.stopPropagation()
    }

    window.addEventListener("beforeunload", onBeforeUnload)
    document.addEventListener("click", onClick, true)
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      document.removeEventListener("click", onClick, true)
    }
  }, [dirty])
}
