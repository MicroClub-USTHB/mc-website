import QRCode from "qrcode"

/** Share of the code's width kept empty in its centre for the logo. */
const HOLE_RATIO = 0.24

/**
 * A QR code as an SVG in the Micro Club look: round modules and rounded finder "eyes" in `color`
 * on white, with the 4-module quiet zone scanners need, and an empty square in its centre for the
 * logo. Error correction H (30% of the code can be lost) pays for the hole and for wear on a
 * printed badge. `hole` is that square's side as a share of the SVG's side, to size the logo.
 */
export function qrCode(text: string, color: string) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "H" })
  const size = modules.size
  const margin = 4
  const total = size + margin * 2
  // Same parity as `size`, so the square sits exactly on the grid's centre.
  let side = Math.round(size * HOLE_RATIO)
  if (side % 2 !== size % 2) side += 1
  const start = (size - side) / 2
  const inHole = (x: number, y: number) =>
    x >= start && x < start + side && y >= start && y < start + side
  const isEye = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7)

  const dots: string[] = []
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!modules.get(x, y) || isEye(x, y) || inHole(x, y)) continue
      dots.push(`<circle cx="${x + margin + 0.5}" cy="${y + margin + 0.5}" r="0.42"/>`)
    }
  }

  const eye = (x: number, y: number) => {
    const [ox, oy] = [x + margin, y + margin]
    return [
      `<rect x="${ox + 0.5}" y="${oy + 0.5}" width="6" height="6" rx="1.8" fill="none" stroke="${color}" stroke-width="1"/>`,
      `<rect x="${ox + 2}" y="${oy + 2}" width="3" height="3" rx="0.9"/>`,
    ].join("")
  }

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="geometricPrecision">`,
    `<rect width="${total}" height="${total}" fill="#ffffff"/>`,
    `<g fill="${color}">${dots.join("")}${eye(0, 0)}${eye(size - 7, 0)}${eye(0, size - 7)}</g>`,
    "</svg>",
  ].join("")
  return { svg, hole: side / total }
}
