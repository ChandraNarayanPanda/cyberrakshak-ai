import { bySeverity, categoriesOf, labelFor, uniqueAdvice } from './common'
import type { EngineResult, Finding, Severity, UrlExtras } from './types'

const VERSION = 'url-rules-0.2.0'

const SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 'cutt.ly', 'rb.gy', 'is.gd', 'shorturl.at',
  't.ly', 'goo.gl', 'ow.ly', 'tiny.cc', 'rebrand.ly', 'buff.ly',
])

const SUSPICIOUS_TLDS = new Set([
  'zip', 'mov', 'xyz', 'top', 'click', 'tk', 'gq', 'ml', 'cf', 'work', 'loan', 'icu', 'buzz', 'rest', 'country',
])

const SECOND_LEVEL = new Set(['co', 'com', 'org', 'net', 'gov', 'ac', 'edu', 'nic', 'res'])

const SUSPICIOUS_WORDS = [
  'login', 'signin', 'verify', 'verification', 'secure', 'update', 'kyc', 'otp', 'refund',
  'wallet', 'account', 'claim', 'reward', 'bonus', 'gift', 'free', 'prize', 'offer',
]

// Well-known brands and their official domains. NOT complete: a missing brand never means a site is safe.
const BRANDS: Record<string, string[]> = {
  sbi: ['sbi.co.in', 'onlinesbi.sbi', 'onlinesbi.com', 'sbicard.com'],
  hdfc: ['hdfcbank.com', 'hdfc.com', 'hdfclife.com', 'hdfcergo.com'],
  hdfcbank: ['hdfcbank.com', 'hdfc.com', 'hdfclife.com', 'hdfcergo.com'],
  icici: ['icicibank.com', 'icicilombard.com', 'iciciprulife.com', 'icicidirect.com'],
  icicibank: ['icicibank.com', 'icicilombard.com', 'iciciprulife.com', 'icicidirect.com'],
  axisbank: ['axisbank.com'],
  paytm: ['paytm.com', 'paytmbank.com'],
  phonepe: ['phonepe.com'],
  paypal: ['paypal.com', 'paypal.me'],
  amazon: ['amazon.in', 'amazon.com', 'amazon.co.uk', 'amazonaws.com', 'amazon.jobs'],
  flipkart: ['flipkart.com'],
  google: ['google.com', 'google.co.in', 'googleapis.com', 'googleusercontent.com', 'gstatic.com', 'withgoogle.com'],
  microsoft: ['microsoft.com', 'microsoftonline.com', 'live.com', 'office.com', 'azure.com'],
  irctc: ['irctc.co.in'],
  npci: ['npci.org.in'],
  linkedin: ['linkedin.com'],
  naukri: ['naukri.com'],
  netflix: ['netflix.com'],
  instagram: ['instagram.com'],
  facebook: ['facebook.com', 'fb.com'],
  whatsapp: ['whatsapp.com', 'whatsapp.net'],
}

const LIMITATIONS =
  "This check only inspects the text of the address. The link was not opened and no threat database was consulted, so it can miss dangerous links and flag harmless ones. 'No significant indicators found' does NOT mean a website is safe."

const NOT_VERIFIED = [
  'The link was not opened, so the real destination page was not examined.',
  'The address was not checked against Google Safe Browsing, PhishTank, or any other threat-intelligence service.',
  'Domain age, ownership, and reputation were not checked.',
  'A padlock or https:// does not prove a site is trustworthy. Scam sites use HTTPS too.',
]

type Parts = { scheme: string; netloc: string; host: string; port: number | null; path: string }

// Split an address by hand instead of using new URL(), which silently rewrites the very tricks
// we look for (it turns look-alike letters into xn-- and drops default ports). Null = not valid.
function splitAddress(address: string): Parts | null {
  const m = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)([^?#]*)/i.exec(address)
  if (!m) return null
  const [, scheme, netloc, path] = m
  const hostInfo = netloc.slice(netloc.lastIndexOf('@') + 1)

  let host: string
  let portText: string
  if (/[[\]]/.test(netloc)) {
    const ipv6 = /^\[([0-9a-f:.]*:[0-9a-f:.]*)\](?::(.*))?$/i.exec(hostInfo)
    if (!ipv6) return null
    host = ipv6[1]
    portText = ipv6[2] ?? ''
  } else {
    const colon = hostInfo.indexOf(':')
    host = colon === -1 ? hostInfo : hostInfo.slice(0, colon)
    portText = colon === -1 ? '' : hostInfo.slice(colon + 1)
  }
  if (portText && (!/^\d+$/.test(portText) || Number(portText) > 65535)) return null
  return { scheme: scheme.toLowerCase(), netloc, host: host.toLowerCase(), port: portText ? Number(portText) : null, path }
}

function isIpAddress(host: string): boolean {
  if (host.includes(':')) return true
  const octets = host.split('.')
  return octets.length === 4 && octets.every((o) => /^(0|[1-9]\d{0,2})$/.test(o) && Number(o) <= 255)
}

/** The part someone actually registers: "login.sbi.co.in" -> "sbi.co.in". */
function registrableDomain(labels: string[]): string {
  const n = labels.length
  if (n >= 3 && labels[n - 1].length === 2 && SECOND_LEVEL.has(labels[n - 2])) return labels.slice(-3).join('.')
  return labels.slice(-2).join('.')
}

// "paypa1" -> "paypal", "arnazon" -> "amazon"
const LOOKALIKE_DIGITS: Record<string, string> = { '0': 'o', '1': 'l', '3': 'e', '5': 's' }
const undoLookalikes = (s: string) =>
  s.replaceAll('rn', 'm').replaceAll('vv', 'w').replace(/[0135]/g, (d) => LOOKALIKE_DIGITS[d])

function impersonatedBrand(host: string, registrable: string): string | null {
  const tokens = undoLookalikes(host).split(/[.-]/).filter(Boolean)
  for (const [brand, official] of Object.entries(BRANDS)) {
    if (official.some((d) => registrable === d || host === d || host.endsWith('.' + d))) continue
    if (tokens.some((t) => t === brand || (brand.length >= 5 && (t.startsWith(brand) || t.endsWith(brand))))) return brand
  }
  return null
}

function unable(summary: string): EngineResult & UrlExtras {
  return {
    analysis_type: 'url',
    host: null,
    risk_label: 'unable_to_determine',
    summary,
    categories: [],
    findings: [],
    not_verified: NOT_VERIFIED,
    next_steps: ['Paste the complete web address, for example https://example.com/page'],
    limitations: LIMITATIONS,
    engine_version: VERSION,
    ml_model: 'not used',
    analyzed_at: new Date().toISOString(),
  }
}

export function analyzeUrl(raw: string): EngineResult & UrlExtras {
  const candidate = raw.trim()
  if (!candidate || /\s/.test(candidate)) return unable('This does not look like a single web address.')
  if (/^(javascript|data|file|vbscript):/i.test(candidate)) {
    return unable('This is not a normal web link, so it cannot be analyzed here. Do not open it.')
  }

  const hadScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)
  const parts = splitAddress(hadScheme ? candidate : 'http://' + candidate)
  const host = parts?.host.replace(/\.+$/, '') ?? ''
  if (!parts || !['http', 'https'].includes(parts.scheme) || !host) return unable('This is not a valid web address.')

  const findings: Finding[] = []
  const add = (rule_id: string, title: string, severity: Severity, evidence: string[], explanation: string, advice: string, category = 'phishing') =>
    findings.push({ rule_id, title, category, severity, evidence, explanation, advice, source: 'url-rules' })

  if (parts.netloc.includes('@')) {
    add(
      'userinfo_trick', "Contains an '@' before the real website name", 'high',
      ["the text before '@' is ignored by browsers; the real site is " + host],
      "Scammers put a trusted name before '@' so the link looks safe, but the browser goes to the site after '@'.",
      'Do not open it. Type the official website address yourself.',
    )
  }

  if (isIpAddress(host)) {
    add(
      'ip_host', 'Uses a raw IP address instead of a website name', 'medium', [host],
      'Real companies almost always use a proper domain name. IP-address links are often used for throwaway scam pages.',
      "Do not open it. Find the organization's official website yourself.",
    )
  } else {
    const labels = host.split('.')
    const registrable = registrableDomain(labels)
    const ending = labels[labels.length - 1]

    if (SHORTENERS.has(registrable) || SHORTENERS.has(host)) {
      add(
        'url_shortener', 'Link-shortening service hides the real destination', 'medium', [host],
        'A shortened link hides where it leads. This tool did not follow it, so the destination is unknown.',
        'Do not open it. Ask the sender for the full link, or go to the official site directly.',
      )
    }
    if (/[\u0080-￿]/.test(host) || labels.some((l) => l.startsWith('xn--'))) {
      add(
        'lookalike_characters', 'Uses special characters that can imitate real letters', 'medium', [host],
        'Some scam domains use foreign-alphabet letters that look like English ones.',
        'Do not click it. Type the official address yourself.',
      )
    }
    const brand = impersonatedBrand(host, registrable)
    if (brand) {
      add(
        'brand_impersonation', 'Uses a well-known brand name on an unofficial domain', 'high',
        [`'${brand}' appears in the address, but the main domain is '${registrable}'`],
        'Scammers add trusted brand names to their own domains. The name in the address does not prove who runs the site.',
        "Do not log in or pay. Go to the brand's official app or website by typing the address yourself.",
      )
    }
    if (labels.length >= 5) {
      add(
        'many_subdomains', 'Has an unusually long chain of sub-domains', 'medium', [host],
        'Long chains can push the real domain out of sight on small screens.',
        "Check the last two parts of the address before the first '/'. That is the real owner.",
      )
    }
    if (SUSPICIOUS_TLDS.has(ending)) {
      add(
        'unusual_ending', `Ends in '.${ending}', often used for throwaway sites`, 'low', ['.' + ending],
        'Cheap endings like this are used often in scams, but many honest sites use them too. It counts for little alone.',
        'Look for other signs before judging.',
      )
    }
    if (host.split('-').length > 3) {
      add(
        'many_hyphens', 'Has many hyphens in the domain name', 'low', [host],
        'Long hyphenated names are common in scam domains, but not proof by themselves.',
        "Compare with the organization's official website.",
      )
    }
  }

  const words = `${host} ${parts.path}`.toLowerCase().split(/[^a-z0-9]+/)
  const wordHits = SUSPICIOUS_WORDS.filter((w) => words.includes(w))
  if (wordHits.length) {
    add(
      'suspicious_words', 'Contains words often used in phishing links', 'low', wordHits.slice(0, 5),
      "Words like 'login' or 'verify' are common in scam links, but also in honest sites. They count for little alone.",
      'Judge it together with the other signs.',
    )
  }
  if (parts.port !== null && parts.port !== 80 && parts.port !== 443) {
    add(
      'unusual_port', 'Uses an unusual network port', 'low', [`port ${parts.port}`],
      'Normal public websites rarely use unusual ports.',
      'Be cautious and verify the site another way.',
    )
  }
  if (hadScheme && parts.scheme === 'http') {
    add(
      'no_https', 'Not encrypted (http://)', 'low', ['http://'],
      'Information you type can be seen in transit. Note that https:// alone does NOT make a site safe either.',
      'Never enter passwords or card details on an http:// page.',
      'other',
    )
  }

  findings.sort(bySeverity)
  const label = labelFor(findings)
  const summary = {
    high_concern: 'Several significant warning signs were found in this address. Do not open it or enter any details.',
    caution: 'Some suspicious signs were found in this address. Verify before opening it.',
    no_significant_indicators: 'The address check found no significant warning signs. This does not prove the website is safe.',
    unable_to_determine: '',
  }[label]

  const nextSteps = [
    ...uniqueAdvice(findings),
    'Instead of using the link, open the official app or type the official website address yourself.',
    'Never enter passwords, OTPs, or card details on a page you reached through a link in a message.',
  ]
  if (label === 'high_concern') nextSteps.push('If you already entered details or paid, go to the Emergency page now. In India, call 1930.')

  return {
    analysis_type: 'url',
    host,
    risk_label: label,
    summary,
    categories: categoriesOf(findings),
    findings,
    not_verified: NOT_VERIFIED,
    next_steps: nextSteps,
    limitations: LIMITATIONS,
    engine_version: VERSION,
    ml_model: 'not used',
    analyzed_at: new Date().toISOString(),
  }
}
