import { bySeverity, categoriesOf, labelFor, runRules, uniqueAdvice } from './common'
import { mostlyNonLatin, normalizeForRules, UNSUPPORTED_STEP, UNSUPPORTED_SUMMARY } from './normalize'
import { JOB_RULES } from './rules'
import { ALL_TEXT_RULES, analyzeText } from './text'
import type { EngineResult, Finding, JobCheck, JobClaim, JobExtras, JobInput, Rule } from './types'
import { analyzeUrl } from './url'

const VERSION = 'job-rules-0.2.0'

const FREE_EMAIL = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.in', 'yahoo.co.in', 'ymail.com', 'outlook.com', 'hotmail.com',
  'live.com', 'rediffmail.com', 'proton.me', 'protonmail.com', 'icloud.com', 'aol.com', 'zoho.com', 'mail.com',
])

const JOB_PLATFORMS = [
  'linkedin.com', 'naukri.com', 'indeed.com', 'internshala.com', 'glassdoor.com',
  'foundit.in', 'monster.com', 'shine.com', 'unstop.com', 'wellfound.com',
]

// Words that say nothing about which company it is.
const COMPANY_WORDS = new Set([
  'inc', 'ltd', 'pvt', 'private', 'limited', 'llp', 'corp', 'corporation', 'company', 'technologies', 'technology',
  'tech', 'solutions', 'services', 'systems', 'india', 'group', 'global', 'consulting', 'software', 'infotech',
  'industries', 'enterprises', 'the', 'and',
])

const DOMAIN_WARNINGS = new Set(['brand_impersonation', 'lookalike_characters', 'unusual_ending', 'many_hyphens'])

const EMAIL = /^[^@\s]{1,64}@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)$/
const EMAIL_IN_TEXT = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g
const LINK_IN_TEXT = /(?:https?:\/\/|www\.)[^\s<>"']+/gi

type Review = { findings: Finding[]; check: JobCheck }

const notChecked = (name: string, detail: string): Review => ({ findings: [], check: { name, status: 'not_checked', detail } })
const concerns = (findings: Finding[]) => 'Concerns found: ' + findings.map((f) => f.title).join('; ') + '.'

function companyCore(company: string | null): string[] {
  return ((company ?? '').toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !COMPANY_WORDS.has(w) && w.length >= 3)
}

function reviewEmail(email: string | null, company: string | null): Review {
  const name = 'Recruiter email'
  if (!email) return notChecked(name, 'No recruiter email was provided.')
  const domain = EMAIL.exec(email)?.[1].toLowerCase()
  if (!domain) return notChecked(name, 'The address is not in a valid email format, so it could not be checked.')

  const findings: Finding[] = []
  const notes: string[] = []
  const evidence = [`email domain: ${domain}`]

  if (FREE_EMAIL.has(domain)) {
    findings.push({
      rule_id: 'free_email_recruiter',
      title: 'Recruiter uses a free personal email address',
      category: 'job_scam',
      severity: 'medium',
      evidence,
      explanation:
        'Established companies usually email from their own domain. Free addresses are easy to create and are common in fake offers, but some small recruiters and freelancers do use them.',
      advice:
        "Ask for the offer to come from an email on the company's own website domain, and confirm it with the company's official HR contact.",
      source: 'job-rules',
    })
  } else {
    const core = companyCore(company)
    const compact = domain.replace(/[^a-z0-9]/g, '')
    if (!core.length) {
      notes.push('No company name was entered, so the domain could not be compared with one.')
    } else if (compact.includes(core.join('')) || core.some((w) => w.length >= 4 && compact.includes(w))) {
      notes.push('The domain contains the company name you entered.')
    } else {
      findings.push({
        rule_id: 'email_company_mismatch',
        title: 'Recruiter email domain does not match the company name',
        category: 'job_scam',
        severity: 'medium',
        evidence,
        explanation: `The domain '${domain}' does not contain the company name you entered ('${(company ?? '').slice(0, 60)}'). This can be innocent, for example a hiring agency or a parent company, but impersonators often use unrelated domains.`,
        advice: "Ask the recruiter which company they work for, then confirm through that company's official website.",
        source: 'job-rules',
      })
    }
    for (const f of analyzeUrl(domain).findings) {
      if (DOMAIN_WARNINGS.has(f.rule_id)) {
        findings.push({ ...f, rule_id: `email_domain:${f.rule_id}`, title: 'Recruiter email domain: ' + f.title, evidence })
      }
    }
  }

  if (findings.length) return { findings, check: { name, status: 'concern', detail: concerns(findings) } }
  const detail = `No concerns found with the domain ${domain}. ${notes.join(' ')} This does not prove the recruiter is real, because anyone can register a similar-looking domain.`
  return { findings, check: { name, status: 'no_issue_found', detail } }
}

function reviewLink(url: string | null): Review {
  const name = 'Job link'
  if (!url) return notChecked(name, 'No job link was provided.')
  const result = analyzeUrl(url)
  if (result.risk_label === 'unable_to_determine') return notChecked(name, result.summary)

  const findings = result.findings.map((f) => ({ ...f, rule_id: `job_url:${f.rule_id}`, title: 'Job link: ' + f.title }))
  if (findings.length) return { findings, check: { name, status: 'concern', detail: concerns(result.findings) } }

  const host = result.host ?? ''
  let detail = 'The address was inspected as text only. It was not opened and not checked against threat databases.'
  if (JOB_PLATFORMS.some((p) => host === p || host.endsWith('.' + p))) {
    detail += ` The link is on a job-listing site (${host}). Anyone can post there, so the employer still needs checking.`
  }
  return { findings, check: { name, status: 'no_issue_found', detail } }
}

const clean = (v: string | null | undefined) => v?.trim() || null

export function analyzeJob(input: JobInput, rules: Rule[] = ALL_TEXT_RULES): EngineResult & JobExtras {
  const description = normalizeForRules(input.description)
  const company = clean(input.company_name)
  const title = clean(input.job_title)
  const email = clean(input.recruiter_email)
  const url = clean(input.job_url)
  const combined = title ? `${title}. ${description}` : description

  const wording = [...analyzeText(combined, rules).findings, ...runRules(JOB_RULES, combined, 'job-rules')]
  const emailReview = reviewEmail(email, company)
  const linkReview = reviewLink(url)

  const findings: Finding[] = []
  for (const f of [...wording, ...emailReview.findings, ...linkReview.findings]) {
    if (!findings.some((g) => g.rule_id === f.rule_id)) findings.push(f)
  }
  findings.sort(bySeverity)

  const checks: JobCheck[] = [
    emailReview.check,
    linkReview.check,
    wording.length
      ? { name: 'Offer wording', status: 'concern', detail: 'Found: ' + wording.slice(0, 4).map((f) => f.title).join('; ') + '.' }
      : { name: 'Offer wording', status: 'no_issue_found', detail: 'No known warning phrases were found. This is a small rule set, so it can miss things.' },
    { name: 'Company registration and existence', status: 'not_checked', detail: 'Not looked up. Use the official sources in the checklist below.' },
    { name: 'Recruiter identity', status: 'not_checked', detail: "Not verified. Only you can confirm it through the company's official contacts." },
  ]

  const claims: JobClaim[] = []
  if (company) claims.push({ label: 'Company', value: company, source: 'you_entered' })
  if (title) claims.push({ label: 'Job title', value: title, source: 'you_entered' })
  if (email) claims.push({ label: 'Recruiter email', value: email, source: 'you_entered' })
  if (url) claims.push({ label: 'Job link', value: url.slice(0, 200), source: 'you_entered' })
  for (const found of [...new Set(description.match(EMAIL_IN_TEXT) ?? [])].slice(0, 3)) {
    if (found.toLowerCase() !== email?.toLowerCase()) claims.push({ label: 'Email in the offer text', value: found, source: 'found_in_text' })
  }
  for (const found of [...new Set(description.match(LINK_IN_TEXT) ?? [])].slice(0, 3)) {
    claims.push({ label: 'Link in the offer text', value: found.slice(0, 200).replace(/[.,;:!?)]+$/, ''), source: 'found_in_text' })
  }

  const missing: string[] = []
  if (!company) missing.push("No company name was given, so the recruiter's email domain could not be compared with it.")
  if (!email) missing.push('No recruiter email was given.')
  if (!url) missing.push('No job link was given.')
  missing.push('Nothing here independently confirms that the company exists, that this role is real, or who the recruiter is.')

  const has = (id: string) => findings.some((f) => f.rule_id === id)
  const checklist = [
    "Type the company's official website address yourself (do not use links from the offer) and open its Careers page. Check that this exact role is listed.",
    ...(has('free_email_recruiter') || has('email_company_mismatch')
      ? ["Ask the recruiter to send the offer from an email on the company's own domain, then confirm that address on the company's official website."]
      : []),
    "Find the company's HR email or phone number on its official website, and ask them to confirm the offer and the recruiter's name.",
    'For an Indian company, look up its registration on the Ministry of Corporate Affairs website (mca.gov.in) and compare the name and address.',
    'Search for the recruiter on LinkedIn. Check that the profile shows this company and has real history. A profile alone is not proof.',
    'Ask your college placement cell, or a senior who works at the company, whether they know about this offer.',
    "Do not send Aadhaar, PAN, bank details or a selfie until the offer is verified through the company's official channels.",
    'Real employers do not charge you to apply, interview, train or join. Do not pay anything.',
    ...(has('messaging_app_interview')
      ? ["Ask for an interview on the company's official video platform or in person, not only on a chat app."]
      : []),
  ]

  let label = labelFor(findings)
  let summary = {
    high_concern: "Several significant warning signs were found in this offer. Do not pay, share documents, or reply until you have verified it through the company's official contacts.",
    caution: 'Some warning signs were found that need verification. This does not prove the offer is fake. Work through the checklist before you act.',
    no_significant_indicators: 'The checks found no significant warning signs. This does not prove the offer is real. Company and recruiter were not verified, so use the checklist.',
    unable_to_determine: '',
  }[label]
  const unsupported = mostlyNonLatin(combined)
  if (unsupported && label === 'no_significant_indicators') {
    label = 'unable_to_determine'
    summary = UNSUPPORTED_SUMMARY
  }

  const nextSteps = [...(unsupported ? [UNSUPPORTED_STEP] : []), ...uniqueAdvice(findings)].slice(0, 6)
  nextSteps.push('Work through the verification checklist below before you reply with any personal details.')
  if (label === 'high_concern') nextSteps.push('If you already paid or shared documents, open the Emergency page now. In India, call 1930.')

  return {
    analysis_type: 'job',
    risk_label: label,
    summary,
    categories: categoriesOf(findings),
    findings,
    claims,
    checks,
    missing_evidence: missing,
    checklist,
    not_verified: [
      'Whether the company exists or is registered was not checked.',
      "The recruiter's identity was not verified.",
      'Whether this role is really listed by the employer was not checked.',
      'Links were not opened or checked against any threat database.',
    ],
    next_steps: nextSteps,
    limitations:
      'This check uses a small set of fixed rules plus basic email and link inspection. It cannot confirm that a company or recruiter is genuine, and it can flag honest offers or miss fake ones. A missing warning sign is not proof of a real job. High pay, an unfamiliar company or poor grammar alone do not make an offer fraudulent.',
    engine_version: VERSION,
    ml_model: 'not trained yet',
    analyzed_at: new Date().toISOString(),
  }
}
