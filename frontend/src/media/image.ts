const MAX_BYTES = 5 * 1024 * 1024
const MAX_PIXELS = 25_000_000

// Looks at the real bytes, because a file name or type can say anything.
async function isSupportedImage(file: Blob): Promise<boolean> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const ascii = String.fromCharCode(...b)
  return ascii.startsWith('\x89PNG') || (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP')
}

export type Size = { width: number; height: number }

/** Opens an image and draws it on a white canvas, at the size that `fit` chooses and with a white border. */
export async function drawImage(file: Blob, fit: (size: Size) => number, border = 0): Promise<CanvasRenderingContext2D> {
  if (file.size === 0) throw new Error('The image is empty.')
  if (file.size > MAX_BYTES) throw new Error('The image is larger than 5 MB.')
  if (!(await isSupportedImage(file))) throw new Error('Only PNG, JPEG or WEBP images are supported.')
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('This image looks damaged and could not be read.')
  }
  try {
    if (bitmap.width * bitmap.height > MAX_PIXELS) throw new Error('The image has too many pixels. Please use a smaller photo or screenshot.')
    const scale = fit(bitmap)
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width + 2 * border
    canvas.height = height + 2 * border
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Your browser could not open this image.')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, border, border, width, height)
    return ctx
  } finally {
    bitmap.close()
  }
}

/** Grey levels 0-255, one per pixel. */
export function toGrey({ data }: ImageData): Uint8ClampedArray {
  const grey = new Uint8ClampedArray(data.length / 4)
  for (let i = 0; i < grey.length; i++) grey[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]
  return grey
}
