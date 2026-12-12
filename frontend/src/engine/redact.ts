const CARD = /(?<!\d)(?:\d[ -]?){13,19}(?!\d)/g
const AADHAAR_SPACED = /(?<!\d)\d{4}[ -]\d{4}[ -]\d{4}(?!\d)/g
const AADHAAR_PLAIN = /(?<!\d)\d{12}(?!\d)/g
const PAN = /\b[A-Z]{5}\d{4}[A-Z]\b/g
const SECRET_CODE = /\b(otp|one[- ]time password|passcode|pin|cvv|cvc|verification code|code)\b([^0-9\n]{0,20})(\d{3,8})(?!\d)/gi
const PHONE = /(?<!\d)((?:\+?91[ -]?)?)([6-9]\d{9})(?!\d)/g

/** Hide card, Aadhaar and PAN numbers, one-time codes and most of each phone number.
 *  Words, links and email addresses stay, because the check needs them. */
export function redact(text: string): string {
  return text
    .replace(CARD, '[card number hidden]')
    .replace(AADHAAR_SPACED, '[Aadhaar hidden]')
    .replace(AADHAAR_PLAIN, '[number hidden]')
    .replace(PAN, '[PAN hidden]')
    .replace(SECRET_CODE, (_m, word: string, gap: string, code: string) => word + gap + '*'.repeat(code.length))
    .replace(PHONE, (_m, prefix: string, digits: string) => prefix + digits.slice(0, 2) + '******' + digits.slice(-2))
}
