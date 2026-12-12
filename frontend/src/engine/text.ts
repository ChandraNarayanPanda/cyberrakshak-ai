import { bySeverity, categoriesOf, labelFor, runRules, uniqueAdvice } from './common'
import { INDIA_RULES } from './indiaRules'
import { mostlyNonLatin, normalizeForRules, UNSUPPORTED_STEP, UNSUPPORTED_SUMMARY } from './normalize'
import { TEXT_RULES } from './rules'
import type { EngineResult, Finding, Rule } from './types'
import { analyzeUrl } from './url'

export const RULESET_VERSION = 'rules-0.2.0'
export const ALL_TEXT_RULES: Rule[] = [...TEXT_RULES, ...INDIA_RULES]

const MIN_LENGTH = 15
const MAX_LINKS = 5

const LIMITATIONS =
  "This is a first-stage check based on fixed rules. It can miss scams and can flag honest messages. 'No significant indicators found' does NOT mean a message is safe. Always verify independently."

const NOT_VERIFIED = [
  "The sender's identity was not verified.",
  'Links were not checked against any threat-intelligence service.',
  'No machine-learning model was used (none has been trained yet).',
]

const LINK =
  /(?:https?:\/\/|www\.)[^\s<>"']+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|in|net|org|xyz|top|click|tk|ml|cf|gq|work|loan|icu|buzz|rest|co|io|me|info|biz|site|online|live)\b(?:\/[^\s<>"']*)?/gi

// Run each link found in the message through the link checker.
function linkFindings(text: string): Finding[] {
  const found: Finding[] = []
  const ids = new Set<string>()
  const links = new Set<string>()
  for (const match of text.matchAll(LINK)) {
    const link = match[0].replace(/[.,;:!?)]+$/, '')
    if (links.has(link.toLowerCase()) || links.size >= MAX_LINKS) continue
    links.add(link.toLowerCase())
    for (const f of analyzeUrl(link).findings) {
      const id = `link:${f.rule_id}`
      if (f.rule_id === 'no_https' || f.rule_id === 'unusual_port' || ids.has(id)) continue
      ids.add(id)
      const shown = link.slice(0, 120)
      found.push({
        ...f,
        rule_id: id,
        title: `Link in message: ${f.title}`,
        evidence: f.rule_id === 'brand_impersonation' ? [...f.evidence, shown] : [shown],
      })
    }
  }
  return found
}

export function analyzeText(text: string, rules: Rule[] = ALL_TEXT_RULES): EngineResult {
  const cleaned = normalizeForRules(text)
  const base = {
    analysis_type: 'text' as const,
    not_verified: NOT_VERIFIED,
    limitations: LIMITATIONS,
    engine_version: RULESET_VERSION,
    ml_model: 'not trained yet',
    analyzed_at: new Date().toISOString(),
  }

  if (cleaned.length < MIN_LENGTH) {
    return {
      ...base,
      risk_label: 'unable_to_determine',
      summary: 'The text is too short to analyze. Paste the full message.',
      categories: [],
      findings: [],
      next_steps: ['Paste the complete message, including any links or phone numbers.'],
    }
  }

  const findings = [...runRules(rules, cleaned, 'rule-engine'), ...linkFindings(cleaned)].sort(bySeverity)

  let label = labelFor(findings)
  let summary = {
    high_concern: 'Several significant warning signs were found. Treat this message as risky and verify independently before doing anything it asks.',
    caution: 'Some suspicious signs were found. They need verification before you act on this message.',
    no_significant_indicators: 'The current checks found no significant warning signs. This does not prove the message is safe.',
    unable_to_determine: '',
  }[label]

  const unsupported = mostlyNonLatin(cleaned)
  if (unsupported && label === 'no_significant_indicators') {
    label = 'unable_to_determine'
    summary = UNSUPPORTED_SUMMARY
  }

  const nextSteps = [
    ...(unsupported ? [UNSUPPORTED_STEP] : []),
    ...uniqueAdvice(findings),
    'Verify using a phone number or website you find yourself, not one given in the message.',
  ]
  if (label === 'high_concern') nextSteps.push('If you already paid or shared details, go to the Emergency page now. In India, call 1930.')

  return { ...base, risk_label: label, summary, categories: categoriesOf(findings), findings, next_steps: nextSteps }
}
