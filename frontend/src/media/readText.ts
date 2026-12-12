import type { OcrLine } from '../engine/screenshot'
import { drawImage, toGrey } from './image'

// The OCR engine and its English data are served from this site (public/ocr, see scripts/copy-ocr.mjs).
const ASSETS = '/ocr'

// Text reads best as dark letters on white, at a size where letters are about 30 pixels high.
async function prepare(file: Blob): Promise<HTMLCanvasElement> {
  const ctx = await drawImage(file, ({ width, height }) => {
    const longest = Math.max(width, height)
    if (longest > 2600) return 2600 / longest
    return width < 1400 ? Math.min(2.5, 1400 / width, 2600 / longest) : 1
  })
  const { width, height } = ctx.canvas
  const image = ctx.getImageData(0, 0, width, height)
  const grey = toGrey(image)
  const average = grey.reduce((sum, v) => sum + v, 0) / grey.length
  const dark = average < 110 // dark mode screenshot: turn it into dark text on a light background
  for (let i = 0; i < grey.length; i++) {
    const v = dark ? 255 - grey[i] : grey[i]
    image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = v
  }
  ctx.putImageData(image, 0, 0)
  return ctx.canvas
}

/** Reads the text in an image, line by line. Runs in this browser; the image is not uploaded. */
export async function readTextLines(file: Blob, onProgress: (percent: number) => void): Promise<OcrLine[]> {
  const canvas = await prepare(file)
  const { createWorker, OEM } = await import('tesseract.js')
  let worker: Awaited<ReturnType<typeof createWorker>>
  try {
    worker = await createWorker('eng', OEM.LSTM_ONLY, {
      workerPath: `${ASSETS}/worker.min.js`,
      corePath: ASSETS,
      langPath: ASSETS,
      workerBlobURL: false,
      logger: (m) => m.status === 'recognizing text' && onProgress(Math.round(m.progress * 100)),
    })
  } catch {
    throw new Error('The text reader could not be loaded. Check your internet connection and try again.')
  }
  try {
    const { data } = await worker.recognize(canvas, {}, { blocks: true })
    return (data.blocks ?? [])
      .flatMap((b) => b.paragraphs.flatMap((p) => p.lines))
      .map((l) => ({ text: l.text.trim(), confidence: l.confidence / 100 }))
      // Icons and avatars come out as lone symbols with a low score.
      .filter((l) => /[\p{L}\p{N}]{2}/u.test(l.text) && l.confidence > 0.3)
  } finally {
    await worker.terminate()
  }
}
