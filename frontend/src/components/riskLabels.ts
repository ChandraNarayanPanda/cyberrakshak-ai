import type { InputType, RiskLabel } from '../engine/types'

export const RISK: Record<RiskLabel, { text: string; style: string; bar: string }> = {
  high_concern: { text: 'High concern', style: 'border-red-500 bg-red-500/10 text-red-300', bar: 'bg-red-500' },
  caution: { text: 'Caution', style: 'border-amber-500 bg-amber-500/10 text-amber-300', bar: 'bg-amber-500' },
  no_significant_indicators: { text: 'No significant indicators', style: 'border-cyan-500 bg-cyan-500/10 text-cyan-300', bar: 'bg-cyan-500' },
  unable_to_determine: { text: 'Unable to determine', style: 'border-slate-500 bg-slate-500/10 text-slate-300', bar: 'bg-slate-500' },
}

export const TYPE_NAME: Record<InputType, { one: string; many: string }> = {
  text: { one: 'Message', many: 'Messages' },
  url: { one: 'Link', many: 'Links' },
  job: { one: 'Job offer', many: 'Job offers' },
  qr: { one: 'QR code', many: 'QR codes' },
  screenshot: { one: 'Screenshot', many: 'Screenshots' },
}
