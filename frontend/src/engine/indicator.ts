import { analyzeUrl } from './url'

// Quick checks for one link, phone number, UPI ID or email address.
export type IndicatorType = 'url' | 'phone' | 'upi' | 'email'

const UPI = /^[a-z0-9._-]{2,256}@[a-z][a-z0-9]{1,63}$/
const EMAIL = /^[a-z0-9._%+-]{1,64}@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/

/** One standard form per thing, so "+91 98765-43210" and "9876543210" match. Null = not valid. */
export function normalizeIndicator(type: IndicatorType, raw: string): string | null {
  const text = raw.trim()
  if (type === 'url') {
    if (analyzeUrl(text).host === null) return null
    const withoutScheme = text.replace(/^https?:\/\//i, '')
    // Query strings and fragments can hold tokens or personal data, so they are dropped.
    const [address] = withoutScheme.split(/[?#]/)
    const slash = address.indexOf('/')
    const host = (slash === -1 ? address : address.slice(0, slash)).toLowerCase().replace(/^.*@/, '').replace(/^www\./, '').replace(/\.$/, '')
    const path = slash === -1 ? '' : address.slice(slash).replace(/\/+$/, '').slice(0, 200)
    return host.includes('.') ? host + path : null
  }
  if (type === 'phone') {
    const digits = text.replace(/[\s().-]/g, '')
    if (!/^\+?\d{3,15}$/.test(digits)) return null
    const plain = digits.replace(/^\+/, '')
    if (plain.length === 12 && plain.startsWith('91')) return plain.slice(2)
    if (plain.length === 11 && plain.startsWith('0')) return plain.slice(1)
    return digits
  }
  const lower = text.toLowerCase()
  return (type === 'upi' ? UPI : EMAIL).test(lower) ? lower : null
}

/** For links, a watched website also matches every page on it. */
export function sameIndicator(type: IndicatorType, saved: string, typed: string): boolean {
  const value = normalizeIndicator(type, typed)
  if (!value) return false
  return value === saved || (type === 'url' && !saved.includes('/') && value.split('/')[0] === saved)
}

/** Written so that nobody can click it by accident: example[.]com */
export const defang = (type: IndicatorType, value: string) => {
  if (type !== 'url') return value
  const [host, ...path] = value.split('/')
  return [host.replaceAll('.', '[.]'), ...path].join('/')
}

const BAIT = /(refund|cashback|kyc|lottery|lucky|prize|winner|reward|support|helpdesk|helpline|customercare|care|claim|bonus|loan|verify|officer|police|rbi|govt)/
const FREE_MAIL = /^(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|rediffmail|proton|protonmail|icloud|aol|zoho|mail)\./
const OFFICIAL_NAME = /(bank|sbi|hdfc|icici|axis|rbi|police|govt|gov|customs|incometax|uidai|trai|support|helpdesk|hr|careers?|jobs?|recruit)/

export type IndicatorNote = { level: 'warning' | 'info'; text: string }

/** Facts that can be read from the text alone. An empty warning list never means "safe". */
export function describeIndicator(type: IndicatorType, raw: string): IndicatorNote[] | null {
  const value = normalizeIndicator(type, raw)
  if (!value) return null
  const warn = (text: string): IndicatorNote => ({ level: 'warning', text })
  const info = (text: string): IndicatorNote => ({ level: 'info', text })

  if (type === 'url') return analyzeUrl(raw).findings.filter((f) => f.rule_id !== 'no_https').map((f) => warn(`${f.title}.`))

  if (type === 'phone') {
    if (value.startsWith('+') || (value.length > 10 && !value.startsWith('1800'))) {
      return [warn('This number is from outside India. "Job offers" and "police" calls on WhatsApp often come from foreign numbers.')]
    }
    if (value === '1930') return [info('1930 is India\'s national cyber crime helpline. You call it; it does not call you to ask for money or OTPs.')]
    if (/^140\d{7}$/.test(value)) return [info('Numbers starting with 140 are used for telemarketing calls.')]
    if (/^1600\d+$/.test(value)) return [info('The 1600 series is meant for service calls from banks and other regulated companies. Callers can fake the number shown, so still never share an OTP.')]
    if (/^[6-9]\d{9}$/.test(value)) return [info('This is an ordinary mobile number. Banks, police and government offices do not use one to ask for OTPs, PINs or payments.')]
    return [info('This is not a standard Indian mobile number. Compare it with the number on the official website.')]
  }

  if (type === 'upi') {
    const name = value.split('@')[0]
    const notes = [info('A UPI ID does not prove who owns it. Your payment app shows the registered name before you pay: check it.')]
    if (BAIT.test(name)) notes.unshift(warn('The name uses a word that scammers like, such as "refund", "support" or "KYC". Real companies do not collect money to give a refund.'))
    return notes
  }

  const [, domain = ''] = EMAIL.exec(value) ?? []
  const notes = analyzeUrl(domain)
    .findings.filter((f) => ['brand_impersonation', 'lookalike_characters', 'unusual_ending', 'many_hyphens'].includes(f.rule_id))
    .map((f) => warn(`The part after @: ${f.title}.`))
  if (FREE_MAIL.test(domain) && OFFICIAL_NAME.test(value.split('@')[0])) {
    notes.push(warn('It claims to be official but uses a free email service that anyone can sign up for.'))
  }
  return notes.length ? notes : [info(`The sender name can be faked. Compare "${domain}" with the organization's official website.`)]
}
