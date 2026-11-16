import type { CommunityCategory, IndicatorType } from '../services/api'

export const CATEGORY_LABELS: Record<CommunityCategory, string> = {
  phishing_link: 'Suspicious link',
  fake_job: 'Fake job or internship',
  impersonation: 'Impersonation',
  scam_message: 'Scam message',
  scam_number: 'Suspicious phone number',
  payment_request: 'Suspicious payment request',
}

export const TYPE_LABELS: Record<IndicatorType, string> = {
  url: 'Link or website',
  phone: 'Phone number',
  upi: 'UPI ID',
  email: 'Email address',
}

export const STATUS_LABELS = {
  pending: { text: 'Waiting for review', style: 'border-amber-500 bg-amber-500/10 text-amber-300' },
  approved: { text: 'Approved', style: 'border-cyan-500 bg-cyan-500/10 text-cyan-300' },
  rejected: { text: 'Not published', style: 'border-slate-500 bg-slate-500/10 text-slate-300' },
  removed: { text: 'Removed', style: 'border-slate-500 bg-slate-500/10 text-slate-300' },
} as const
