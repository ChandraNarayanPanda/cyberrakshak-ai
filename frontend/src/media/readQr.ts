import type { QRCode } from 'jsqr'
import { drawImage, type Size } from './image'

const MAX_CODES = 5

// Try the picture at several sizes: small codes read better enlarged, big noisy photos read better reduced.
const FITS: ((s: Size) => number)[] = [
  (s) => Math.min(1, 1400 / Math.max(s.width, s.height)),
  (s) => Math.min(3, 1800 / Math.max(s.width, s.height)),
  (s) => 700 / Math.max(s.width, s.height),
  (s) => 420 / Math.max(s.width, s.height),
]

function erase(ctx: CanvasRenderingContext2D, { location: l }: QRCode): void {
  const corners = [l.topLeftCorner, l.topRightCorner, l.bottomRightCorner, l.bottomLeftCorner]
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  corners.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
  ctx.fill()
}

/** The contents of every QR code in an image (up to 5). Runs in this browser; nothing is uploaded. */
export async function readQrCodes(file: Blob): Promise<string[]> {
  const { default: jsQR } = await import('jsqr')
  for (const fit of FITS) {
    const ctx = await drawImage(file, fit, 40)
    const { width, height } = ctx.canvas
    const found: string[] = []
    // jsQR reads one code at a time: blank out each one found and look again.
    for (let i = 0; i < MAX_CODES; i++) {
      const code = jsQR(ctx.getImageData(0, 0, width, height).data, width, height)
      if (!code) break
      if (code.data && !found.includes(code.data)) found.push(code.data)
      erase(ctx, code)
    }
    if (found.length) return found
  }
  return []
}
