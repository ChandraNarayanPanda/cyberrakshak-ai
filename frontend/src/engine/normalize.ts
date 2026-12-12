// Undo common tricks used to hide words from simple checks: look-alike letter forms
// (fullwidth "ＯＴＰ") and invisible characters placed inside words.
export function normalizeForRules(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/\p{Cf}/gu, '')
    .split(/\s+/)
    .filter(Boolean)
    .join(' ')
}

// The rules only understand English. If much of the text is in another script, finding nothing
// means nothing, so the result must be "unable to determine", never a calm label.
const LATIN_LIMIT = 0x024f
const MIN_LETTERS = 8
const NON_LATIN_SHARE = 0.3

export const UNSUPPORTED_SUMMARY =
  'This text seems to be written mostly in a language other than English. Our checks only understand English, so we cannot give a result. This does not mean it is safe.'
export const UNSUPPORTED_STEP =
  'Do not click links, pay, or share OTPs, PINs or documents until you verify the sender through a phone number or website you find yourself.'

export function mostlyNonLatin(text: string): boolean {
  const letters = [...text].filter((c) => /\p{L}/u.test(c))
  if (letters.length < MIN_LETTERS) return false
  const other = letters.filter((c) => (c.codePointAt(0) ?? 0) > LATIN_LIMIT).length
  return other / letters.length > NON_LATIN_SHARE
}
