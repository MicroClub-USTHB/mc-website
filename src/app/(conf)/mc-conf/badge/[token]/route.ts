import { badgePng } from "@/lib/conf/badge"
import { findBadge, vcardPerson } from "@/lib/conf/store"

/**
 * A participant's badge (PNG), from the private link of their badge email: anyone with the link
 * gets the badge, which shows nothing its own QR code does not. `?download` saves it as a file.
 * Not behind the registrations window, so badges stay downloadable once they close.
 */
export async function GET(request: Request, { params }: RouteContext<"/mc-conf/badge/[token]">) {
  const { token } = await params
  if (!/^[\w-]{16,64}$/.test(token)) return new Response("Not found", { status: 404 })

  const participant = await findBadge(token)
  if (!participant) return new Response("Not found", { status: 404 })

  const png = await badgePng(vcardPerson(participant))
  const download = new URL(request.url).searchParams.has("download")
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="mc-conf-badge.png"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  })
}
