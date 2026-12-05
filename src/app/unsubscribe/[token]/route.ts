import { siteConfig } from "@/config/site"
import { EMAIL_COLOR } from "@/lib/email-colors"
import { unsubscribe } from "@/lib/newsletter/subscribe"

/** A bare confirmation, outside the site's pages: no layout, no scripts. */
function reply(message: string, form = "", status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Newsletter | ${siteConfig.name}</title></head><body style="margin:0;display:grid;place-items:center;min-height:100vh;font-family:Arial,sans-serif;background:${EMAIL_COLOR.background};color:${EMAIL_COLOR.foreground};text-align:center;padding:24px;box-sizing:border-box"><main><h1 style="font-size:24px">${siteConfig.name}</h1><p>${message}</p>${form}</main></body></html>`
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  })
}

/** Only asks: mail scanners follow links, so opening one must not unsubscribe anybody. */
export async function GET() {
  const button = `<form method="post"><button style="font:inherit;cursor:pointer;border:0;border-radius:8px;padding:10px 20px;background:${EMAIL_COLOR.primary};color:${EMAIL_COLOR.primaryForeground}">Unsubscribe</button></form>`
  return reply("Stop receiving our newsletter?", button)
}

/** The button above, and the one-click unsubscribe of mail apps (RFC 8058). */
export async function POST(_request: Request, { params }: RouteContext<"/unsubscribe/[token]">) {
  const { token } = await params
  try {
    return (await unsubscribe(token))
      ? reply("You are unsubscribed. You will not receive the newsletter any more.")
      : reply("This unsubscribe link is not valid.", "", 404)
  } catch (error) {
    console.error("Newsletter: unsubscribing failed", error)
    return reply("Something went wrong. Please try again later.", "", 500)
  }
}
