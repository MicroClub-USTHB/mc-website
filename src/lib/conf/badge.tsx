import "server-only"

import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { ImageResponse } from "next/og"

import { siteConfig } from "@/config/site"
import { qrCode } from "@/lib/conf/qr"
import { toVCard, type VCardPerson } from "@/lib/conf/vcard"

/** mcoli-ui light tokens (src/app/globals.css) as hex: the image renderer has no CSS variables. */
const COLOR = {
  background: "#f9faff",
  card: "#ffffff",
  border: "#e6e9ff",
  primary: "#0006b1",
  primaryForeground: "#ffffff",
  foreground: "#000350",
  muted: "#54588b",
} as const

export const BADGE_SIZE = { width: 1080, height: 1350 } as const

/** Fonts and logo, read once per server instance from `public/` (copied into the Docker image). */
type BadgeFonts = NonNullable<NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"]>
let assets: Promise<{ fonts: BadgeFonts; logo: string; confLogo: string }> | undefined

function loadAssets() {
  // Literal paths: a computed one makes the bundler trace the whole project.
  assets ??= Promise.all([
    readFile(join(process.cwd(), "public/fonts/dm-sans-400.ttf")),
    readFile(join(process.cwd(), "public/fonts/dm-sans-500.ttf")),
    readFile(join(process.cwd(), "public/fonts/plus-jakarta-sans-700.ttf")),
    readFile(join(process.cwd(), "public/brand/mc-logo.svg")),
    readFile(join(process.cwd(), "public/brand/mc-conf-logo.svg")),
  ])
    .then(([regular, medium, heading, logo, confLogo]) => ({
      fonts: [
        { name: "DM Sans", data: regular, weight: 400 as const, style: "normal" as const },
        { name: "DM Sans", data: medium, weight: 500 as const, style: "normal" as const },
        {
          name: "Plus Jakarta Sans",
          data: heading,
          weight: 700 as const,
          style: "normal" as const,
        },
      ],
      logo: `data:image/svg+xml;base64,${logo.toString("base64")}`,
      confLogo: `data:image/svg+xml;base64,${confLogo.toString("base64")}`,
    }))
    .catch((error) => {
      assets = undefined
      throw error
    })
  return assets
}

/** Side of the QR code on the badge, in pixels. */
const QR_SIZE = 520

/**
 * A participant's MC Conf badge (PNG, 1080 × 1350): the Micro Club logo and the MC Conf logo, their name, role and
 * organization, a VIP band for VIPs, and the QR code holding their contact card (`toVCard`), which
 * any phone camera saves offline. Rendered by `ImageResponse` (Satori: flexbox only).
 */
export async function badgeImage(person: VCardPerson) {
  const { fonts, logo, confLogo } = await loadAssets()
  const code = qrCode(toVCard(person), COLOR.primary)
  const qr = `data:image/svg+xml;base64,${Buffer.from(code.svg).toString("base64")}`
  // The logo tile fills the code's empty centre, a little white left around it.
  const tile = Math.round(QR_SIZE * code.hole * 0.86)
  const name = `${person.firstName} ${person.lastName}`.trim()

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: COLOR.background,
        fontFamily: "DM Sans",
        color: COLOR.foreground,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: COLOR.primary,
          color: COLOR.primaryForeground,
          padding: "44px 72px",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG, not a page */}
        <img src={logo} width={110} height={77} alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG, not a page */}
        <img src={confLogo} width={114} height={77} alt="" />
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          flex: 1,
          padding: "56px 72px 48px",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 26,
            fontWeight: 500,
            letterSpacing: 4,
            padding: "10px 28px",
            borderRadius: 999,
            ...(person.vip
              ? { background: COLOR.foreground, color: COLOR.primaryForeground }
              : { border: `2px solid ${COLOR.border}`, color: COLOR.muted }),
          }}
        >
          {person.vip ? "VIP" : "ATTENDEE"}
        </div>
        <div
          style={{
            fontFamily: "Plus Jakarta Sans",
            fontSize: name.length > 22 ? 64 : 80,
            lineHeight: 1.1,
            letterSpacing: -2,
            textAlign: "center",
            marginTop: 28,
          }}
        >
          {name}
        </div>
        <div style={{ fontSize: 34, color: COLOR.muted, marginTop: 16, textAlign: "center" }}>
          {person.role}
        </div>
        <div style={{ fontSize: 34, fontWeight: 500, marginTop: 4, textAlign: "center" }}>
          {person.organization}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            marginTop: "auto",
            background: COLOR.card,
            border: `2px solid ${COLOR.border}`,
            borderRadius: 32,
            padding: "28px 28px 20px",
          }}
        >
          <div style={{ display: "flex", position: "relative", width: QR_SIZE, height: QR_SIZE }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG, not a page */}
            <img src={qr} width={QR_SIZE} height={QR_SIZE} alt="" />
            <div
              style={{
                position: "absolute",
                top: (QR_SIZE - tile) / 2,
                left: (QR_SIZE - tile) / 2,
                width: tile,
                height: tile,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: COLOR.primary,
                borderRadius: tile * 0.24,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG, not a page */}
              <img src={logo} width={tile * 0.66} height={tile * 0.66 * (38.617 / 55)} alt="" />
            </div>
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 500,
              letterSpacing: 6,
              color: COLOR.primary,
              marginTop: 12,
            }}
          >
            SCAN TO CONNECT
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          fontSize: 24,
          color: COLOR.muted,
          paddingBottom: 36,
        }}
      >
        {`${siteConfig.name} · ${siteConfig.url.replace("https://", "")}`}
      </div>
    </div>,
    { ...BADGE_SIZE, fonts },
  )
}

/** The badge as PNG bytes, to attach to an email. */
export async function badgePng(person: VCardPerson) {
  return Buffer.from(await (await badgeImage(person)).arrayBuffer())
}
