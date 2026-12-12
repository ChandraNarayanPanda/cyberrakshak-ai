import { redact } from './redact'
import { analyzeText } from './text'
import type { EngineResult, ScreenshotExtras } from './types'

const SCREENSHOT_VERSION = 'screenshot-0.2.0'
const OCR_ENGINE = 'Tesseract, English'
const MIN_TEXT = 15
const LOW_CONFIDENCE = 0.6

const LIMITATIONS =
  "The text was read from your image by OCR software, which can misread words, miss small or blurry text, and cannot read some fonts or languages. Only English is supported. The scam check then uses a small set of fixed rules, so it can miss scams and flag honest messages. 'No significant indicators found' does NOT mean the message is safe."

const OCR_NOT_VERIFIED = [
  'The text came from OCR and may contain reading mistakes. Compare it with your image.',
  'Anything that is only in the picture (logos, profile photos, who sent it) was not analyzed.',
]

export type OcrLine = { text: string; confidence: number }

/** Judge the text that OCR read from a screenshot. Sensitive numbers are hidden first. */
export function analyzeOcrLines(lines: OcrLine[]): EngineResult & ScreenshotExtras {
  const text = redact(lines.map((l) => l.text).join('\n')).slice(0, 5000)
  const confidence = lines.length ? lines.reduce((s, l) => s + l.confidence, 0) / lines.length : 0
  const extras = { extracted_text: text, ocr: { lines: lines.length, confidence: Math.round(confidence * 100) / 100, engine: OCR_ENGINE } }

  if (text.trim().length < MIN_TEXT) {
    return {
      analysis_type: 'screenshot',
      risk_label: 'unable_to_determine',
      summary: 'We could not read enough text in this image. That tells us nothing about whether the message is safe.',
      categories: [],
      findings: [],
      ...extras,
      not_verified: OCR_NOT_VERIFIED,
      next_steps: [
        'Use a sharper screenshot of the whole message, not a photo of a screen.',
        'Or type or paste the message into the Message checker.',
        'If you cannot check it, do not act on it. Verify with the real organization using a number you find yourself.',
      ],
      limitations: LIMITATIONS,
      engine_version: SCREENSHOT_VERSION,
      ml_model: 'not trained yet',
      analyzed_at: new Date().toISOString(),
    }
  }

  const base = analyzeText(text)
  const notes = [...OCR_NOT_VERIFIED]
  let { risk_label, summary } = base
  if (confidence < LOW_CONFIDENCE) {
    notes.unshift(`The image was hard to read (average OCR confidence ${Math.round(confidence * 100)}%), so some text may be wrong or missing.`)
    if (risk_label === 'no_significant_indicators') {
      risk_label = 'unable_to_determine'
      summary = 'The text in this image was hard to read, so the check may have missed warning signs. Try a clearer screenshot.'
    }
  }
  return {
    ...base,
    analysis_type: 'screenshot',
    risk_label,
    summary,
    ...extras,
    not_verified: [...new Set([...notes, ...base.not_verified])],
    limitations: LIMITATIONS,
    engine_version: `${SCREENSHOT_VERSION} + ${base.engine_version}`,
  }
}
