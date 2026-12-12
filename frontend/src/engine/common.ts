import type { Finding, RiskLabel, Rule, Severity } from './types'

const SEVERITY_WEIGHT: Record<Severity, number> = { high: 3, medium: 2, low: 1 }
const SEVERITY_ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 }

export const bySeverity = (a: Finding, b: Finding) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]

/** One sign on its own never means "high concern": that needs at least two signs. */
export function labelFor(findings: Finding[]): RiskLabel {
  const score = findings.reduce((sum, f) => sum + SEVERITY_WEIGHT[f.severity], 0)
  if (findings.length >= 2 && score >= 5) return 'high_concern'
  if (score >= 2) return 'caution'
  return 'no_significant_indicators'
}

export const categoriesOf = (findings: Finding[]) =>
  [...new Set(findings.filter((f) => f.category !== 'other').map((f) => f.category))].sort()

export const uniqueAdvice = (findings: Finding[]) => [...new Set(findings.map((f) => f.advice))]

/** Long numbers (phones, cards, codes) are never shown in evidence or saved. */
const maskDigits = (s: string) => s.replace(/\d{4,}/g, '****')

// "do not", "never ask you to" and similar, just before a match.
const NEGATION = /\b(?:do not|don't|dont|never|not|won't|will not|wouldn't|cannot|can't)\b[^.,;\n]{0,20}$/i

const isNegated = (text: string, start: number) => NEGATION.test(text.slice(Math.max(0, start - 40), start))

export function runRules(rules: Rule[], text: string, source: string): Finding[] {
  const findings: Finding[] = []
  for (const rule of rules) {
    const snippets: string[] = []
    for (const pattern of rule.patterns) {
      for (const match of text.matchAll(pattern)) {
        if (rule.skipIfNegated && isNegated(text, match.index)) continue
        const snippet = maskDigits(match[0]).slice(0, 120)
        if (!snippets.includes(snippet)) snippets.push(snippet)
      }
    }
    if (snippets.length) {
      findings.push({
        rule_id: rule.id,
        title: rule.title,
        category: rule.category,
        severity: rule.severity,
        evidence: snippets.slice(0, 3),
        explanation: rule.explanation,
        advice: rule.advice,
        source,
      })
    }
  }
  return findings
}
