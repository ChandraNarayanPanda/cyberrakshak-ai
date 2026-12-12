// Copies the OCR engine (tesseract.js) and its English data into public/ocr, so the Screenshot
// Analyzer loads them from our own site and no third party. Runs before "npm run dev" and "npm run build".
import { copyFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const out = `${root}/public/ocr`
mkdirSync(out, { recursive: true })

const files = [
  'tesseract.js/dist/worker.min.js',
  // The browser picks the fastest of these three that it supports.
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  'tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js',
  '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
]
for (const file of files) copyFileSync(`${root}/node_modules/${file}`, `${out}/${file.split('/').pop()}`)
console.log(`Copied ${files.length} OCR files to public/ocr`)
