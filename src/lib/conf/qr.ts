import QRCode from "qrcode"

/**
 * A QR code as an SVG in the Micro Club look: round modules and rounded finder "eyes" in `color`
 * on white, with the 4-module quiet zone scanners need. Error correction Q makes up for the styling
 * and for wear on a printed badge.
 */
export function qrSvg(text: string, color: string) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "Q" })
  const size = modules.size
  const margin = 4
  const total = size + margin * 2
  const isEye = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7)

  const dots: string[] = []
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!modules.get(x, y) || isEye(x, y)) continue
      dots.push(`<circle cx="${x + margin + 0.5}" cy="${y + margin + 0.5}" r="0.46"/>`)
    }
  }

  const eye = (x: number, y: number) => {
    const [ox, oy] = [x + margin, y + margin]
    return [
      `<rect x="${ox + 0.5}" y="${oy + 0.5}" width="6" height="6" rx="1.6" fill="none" stroke="${color}" stroke-width="1"/>`,
      `<rect x="${ox + 2}" y="${oy + 2}" width="3" height="3" rx="0.8"/>`,
    ].join("")
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="geometricPrecision">`,
    `<rect width="${total}" height="${total}" fill="#ffffff"/>`,
    `<g fill="${color}">${dots.join("")}${eye(0, 0)}${eye(size - 7, 0)}${eye(0, size - 7)}</g>`,
    "</svg>",
  ].join("")
}
