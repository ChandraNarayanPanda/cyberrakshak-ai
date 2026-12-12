import { bySeverity, categoriesOf, labelFor, uniqueAdvice } from './common'
import { ALL_TEXT_RULES, analyzeText } from './text'
import type { DecodedItem, EngineResult, Finding, QrExtras, RiskLabel, Rule, Severity } from './types'
import { analyzeUrl } from './url'

export const QR_RULESET_VERSION = 'qr-rules-0.2.0'

const UPI_ID = /^[A-Za-z0-9._-]{2,256}@[A-Za-z][A-Za-z0-9]{1,63}$/
const BARE_URL = /^(?:www\.)?[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+(?:[/?#]\S*)?$/

const LIMITATIONS =
  "This check reads the QR code in your image and inspects what it contains. It does not open links, does not contact any bank, and cannot tell who owns a payment address. It can miss dangerous codes and flag harmless ones. 'No significant indicators found' does NOT mean a QR code is safe."

const NOT_VERIFIED = [
  'Links inside the QR code were not opened and were not checked against any threat-intelligence service.',
  'The owner of any payment address (UPI ID) was not verified.',
  'Whether the QR sticker or poster was tampered with (for example a fake sticker placed over a real one) cannot be seen from a photo.',
]

type Classified = { kind: string; details: Record<string, string>; findings: Finding[] }

const finding = (
  rule_id: string, title: string, category: string, severity: Severity, evidence: string[], explanation: string, advice: string,
): Finding => ({ rule_id, title, category, severity, evidence, explanation, advice, source: 'qr-rules' })

function maskUpi(id: string): string {
  const at = id.indexOf('@')
  return at === -1 ? id.slice(0, 2) + '****' : id.slice(0, Math.min(2, at)) + '****' + id.slice(at)
}

function classifyUpi(payload: string, toldToReceive: boolean): Classified {
  const [, action = '', query = ''] = /^upi:\/\/([^/?#]*)[^?#]*(?:\?([^#]*))?/i.exec(payload) ?? []
  const params = new Map<string, string>()
  // The first non-empty value of each field wins, whatever the case of its name.
  for (const [k, v] of new URLSearchParams(query)) if (v && !params.has(k.toLowerCase())) params.set(k.toLowerCase(), v)

  const payee = params.get('pa') ?? ''
  const amount = params.get('am') ?? ''
  const currency = (params.get('cu') ?? 'INR').toUpperCase()
  const details: Record<string, string> = { 'Payee address': payee || '(missing)' }
  const name = params.get('pn')
  const note = params.get('tn')
  if (name) details['Payee name'] = name.slice(0, 80)
  if (amount) details.Amount = `${currency} ${amount.slice(0, 20)}`
  if (note) details.Note = note.slice(0, 80)

  const findings: Finding[] = []
  const masked = payee ? maskUpi(payee) : '(no payee)'
  if (action.toLowerCase() === 'mandate') {
    findings.push(finding(
      'upi_mandate', 'Sets up a recurring automatic payment', 'payment_scam', 'medium', ['UPI mandate request'],
      'A mandate lets someone take money from your account repeatedly. Most scans you do should be one-time payments.',
      'Do not approve a mandate unless you knowingly set up a subscription yourself.',
    ))
  }
  if (payee && !UPI_ID.test(payee)) {
    findings.push(finding(
      'upi_bad_payee', 'The payment address looks malformed', 'payment_scam', 'medium', [masked],
      'A real UPI address looks like name@bank. This one does not.',
      'Do not pay. Ask for a fresh QR from the person or shop in person.',
    ))
  }
  if (currency !== 'INR') {
    findings.push(finding(
      'upi_currency', 'The payment is not in Indian rupees', 'payment_scam', 'medium', [`currency ${currency}`],
      'UPI payments within India use INR.', 'Do not approve it.',
    ))
  }
  if (toldToReceive) {
    findings.push(finding(
      'upi_pay_qr_as_receive', "A payment QR is being used to 'receive' money", 'payment_scam', 'high', ['UPI payment QR', masked],
      'This QR code is a request to PAY money. Scanning it and approving it always sends money out of your account. You never need to scan anything or enter a PIN to receive money.',
      'Do not scan or approve. If someone says you will receive money, ask them to send it to your UPI ID instead.',
    ))
  } else {
    findings.push(finding(
      'upi_payment_qr', 'This QR asks you to PAY money', 'payment_scam', 'low',
      ['UPI payment QR', masked, ...(amount ? [`amount pre-filled: ${currency} ${amount.slice(0, 12)}`] : [])],
      "Scanning and approving a UPI QR sends money out of your account. That is normal when you are paying a shop or person you chose, but never when someone says you will 'receive' money.",
      'Check the payee name and amount on your payment app before you approve. Only pay people you know and trust.',
    ))
  }
  return { kind: 'upi', details, findings }
}

function classify(payload: string, toldToReceive: boolean, rules: Rule[]): Classified {
  const text = payload.trim()
  const scheme = /^([a-z][a-z0-9+.-]*:)/i.exec(text)?.[1].toLowerCase() ?? ''

  if (/^upi:\/\//i.test(text)) return classifyUpi(text, toldToReceive)
  if (/^https?:\/\//i.test(text) || BARE_URL.test(text)) {
    const result = analyzeUrl(text)
    return {
      kind: 'url',
      details: result.host ? { Website: result.host } : {},
      findings: result.findings.map((f) => ({ ...f, rule_id: `qr_link:${f.rule_id}`, title: 'QR link: ' + f.title })),
    }
  }
  if (['javascript:', 'data:', 'file:', 'vbscript:', 'intent:', 'blob:'].includes(scheme)) {
    return {
      kind: 'command',
      details: {},
      findings: [finding(
        'qr_dangerous_scheme', `Contains a '${scheme}' command, not a normal web link`, 'phishing', 'high', [scheme],
        'Normal QR codes hold web links or payment details. Codes with script or file commands are unusual and can be used to attack your device.',
        'Do not open it.',
      )],
    }
  }
  if (['tel:', 'sms:', 'smsto:', 'mailto:'].includes(scheme)) {
    return {
      kind: 'action',
      details: {},
      findings: [finding(
        'qr_action_scheme', `Starts a ${scheme.slice(0, -1)} action on your phone`, 'phishing', 'medium', [scheme],
        'This QR can start a call, text or email with details chosen by whoever made it.',
        'Read the details your phone shows and cancel if you do not know the recipient.',
      )],
    }
  }
  if (['bitcoin:', 'ethereum:', 'litecoin:', 'monero:'].includes(scheme)) {
    return {
      kind: 'crypto',
      details: {},
      findings: [finding(
        'qr_crypto', 'Contains a cryptocurrency payment request', 'investment_scam', 'medium', [scheme],
        'Cryptocurrency payments cannot be reversed. Scammers often ask for them.',
        "Do not send crypto to a QR code from a message, a stranger or a 'guaranteed returns' offer.",
      )],
    }
  }
  if (scheme === 'wifi:') {
    return {
      kind: 'wifi',
      details: {},
      findings: [finding(
        'qr_wifi', 'Joins a Wi-Fi network', 'other', 'low', ['Wi-Fi details'],
        'Joining an unknown Wi-Fi network can expose what you do online.',
        'Only join networks from places you trust.',
      )],
    }
  }
  const findings = text.length < 15
    ? []
    : analyzeText(text, rules).findings.map((f) => ({ ...f, rule_id: `qr_text:${f.rule_id}`, title: 'QR text: ' + f.title }))
  return { kind: 'text', details: {}, findings }
}

/** Judge what one or more decoded QR codes contain. Nothing is ever opened or paid. */
export function analyzeQrPayloads(payloads: string[], toldToReceive: boolean, rules: Rule[] = ALL_TEXT_RULES): EngineResult & QrExtras {
  const result = (risk_label: RiskLabel, summary: string, findings: Finding[], decoded: DecodedItem[], next_steps: string[]) => ({
    analysis_type: 'qr' as const,
    risk_label,
    summary,
    categories: categoriesOf(findings),
    findings,
    decoded,
    not_verified: NOT_VERIFIED,
    next_steps,
    limitations: LIMITATIONS,
    engine_version: QR_RULESET_VERSION,
    ml_model: 'not used',
    analyzed_at: new Date().toISOString(),
  })

  if (!payloads.length) {
    return result(
      'unable_to_determine',
      'No QR code could be read in this image. That does not tell us anything about whether it is safe.',
      [],
      [],
      [
        'Take the photo again closer, in good light, with the whole QR code and a white border visible and the camera straight on.',
        'Or crop the screenshot so the QR code fills most of the picture.',
        'If you cannot scan it, do not trust it. Ask the person or shop for another way to pay or reach them.',
      ],
    )
  }

  const findings: Finding[] = []
  const decoded: DecodedItem[] = []
  for (const payload of payloads) {
    const c = classify(payload, toldToReceive, rules)
    decoded.push({ kind: c.kind, raw: payload.slice(0, 2000), details: c.details })
    for (const f of c.findings) if (!findings.some((g) => g.rule_id === f.rule_id)) findings.push(f)
  }
  if (toldToReceive) {
    findings.push(finding(
      'receive_story', 'You were told to scan this to receive something', 'payment_scam', 'medium',
      ['you reported: told to scan to receive money, a refund or a prize'],
      "'Scan this QR to receive money, a refund, a prize or a job payment' is a very common scam story, whatever the QR contains.",
      'Do not scan anything to receive money. Real refunds and prizes arrive without you scanning or entering a PIN.',
    ))
  }
  if (payloads.length > 1) {
    findings.push(finding(
      'multiple_codes', 'More than one QR code was found in the image', 'other', 'low', [`${payloads.length} codes`],
      'Scammers sometimes place a fake QR next to or over a real one.',
      'Make sure you scan the code you meant to.',
    ))
  }
  findings.sort(bySeverity)

  const label = labelFor(findings)
  const summary = {
    high_concern: 'Several significant warning signs were found. Do not scan, pay or open anything from this QR code.',
    caution: 'Some suspicious signs were found. Verify before you pay or open anything from this QR code.',
    no_significant_indicators: decoded.some((d) => d.kind === 'upi')
      ? 'This QR code is a payment request. It looks like an ordinary one, but this does not prove it is safe. Pay only people you know and trust.'
      : 'The checks found no significant warning signs in this QR code. This does not prove it is safe.',
    unable_to_determine: '',
  }[label]

  const steps = [
    ...uniqueAdvice(findings),
    'Never enter a UPI PIN to receive money. A PIN is only for paying.',
    'Be careful with QR stickers in public places. Check that no sticker has been placed over the original.',
  ]
  if (label === 'high_concern') steps.push('If you already paid or shared details, open the Emergency page now. In India, call 1930.')
  return result(label, summary, findings, decoded, steps)
}
