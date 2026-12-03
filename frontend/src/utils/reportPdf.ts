import type { AnalysisResult, DecodedItem, JobExtras, ScreenshotExtras, UrlExtras } from '../services/api'

export type ReportData = AnalysisResult & Partial<JobExtras> & Partial<UrlExtras> & Partial<ScreenshotExtras> & { decoded?: DecodedItem[] }

const LABEL_TEXT: Record<AnalysisResult['risk_label'], string> = {
  flagged_unsafe: 'Flagged by Google Safe Browsing',
  high_concern: 'High concern',
  caution: 'Caution',
  no_significant_indicators: 'No significant indicators found',
  unable_to_determine: 'Unable to determine',
}

const LABEL_COLOR: Record<AnalysisResult['risk_label'], [number, number, number]> = {
  flagged_unsafe: [185, 28, 28],
  high_concern: [220, 38, 38],
  caution: [217, 119, 6],
  no_significant_indicators: [8, 145, 178],
  unable_to_determine: [100, 116, 139],
}

const TYPE_TEXT: Record<string, string> = { text: 'Message', url: 'Link', job: 'Job offer', qr: 'QR code', screenshot: 'Screenshot' }

// The built-in PDF fonts only cover basic characters, so keep the text plain.
function clean(s: string): string {
  return s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u2022\u00B7]/g, '-')
    .replace(/[^\x20-\x7E\n]/g, '')
}

export async function downloadReportPdf(result: ReportData, includeDetails: boolean): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210
  const H = 297
  const M = 16
  const CW = W - 2 * M
  let y = 0

  const ensure = (h: number) => {
    if (y + h > H - 18) {
      doc.addPage()
      y = M
    }
  }

  const write = (s: string, size = 10, bold = false, color: [number, number, number] = [30, 41, 59], indent = 0, gap = 1.6) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(color[0], color[1], color[2])
    const lines = doc.splitTextToSize(clean(s), CW - indent) as string[]
    const lh = size * 0.3528 * 1.3
    for (const line of lines) {
      ensure(lh)
      doc.text(line, M + indent, y + lh * 0.8)
      y += lh
    }
    y += gap
  }

  const heading = (s: string) => {
    ensure(14)
    y += 3
    write(s, 12.5, true, [7, 15, 31], 0, 1)
    doc.setDrawColor(34, 211, 238)
    doc.setLineWidth(0.4)
    doc.line(M, y - 0.5, M + 24, y - 0.5)
    y += 2
  }

  const bullets = (items: string[], numbered = false) => {
    items.forEach((it, i) => write(`${numbered ? `${i + 1}.` : '-'} ${it}`, 10, false, [30, 41, 59], 4, 1.2))
    y += 1
  }

  // Title bar
  doc.setFillColor(7, 15, 31)
  doc.rect(0, 0, W, 30, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text('CyberRakshak AI', M, 14)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  doc.setTextColor(125, 225, 255)
  doc.text('Scam check report', M, 21.5)
  y = 38

  write('This is a first-stage automated check. It is not proof that something is safe or fraudulent, and it can miss scams or flag honest content. Always verify through official sources you find yourself.', 9, false, [100, 116, 139], 0, 3)

  const type = TYPE_TEXT[result.analysis_type ?? ''] ?? 'Check'
  const when = new Date(result.analyzed_at).toLocaleString()
  write(`Report ID: ${result.id ?? 'not saved'}`, 9.5, false, [71, 85, 105], 0, 0.6)
  write(`Type: ${type}`, 9.5, false, [71, 85, 105], 0, 0.6)
  write(`Checked: ${when}`, 9.5, false, [71, 85, 105], 0, 0.6)
  write(`Rules: ${result.engine_version}   ML model: ${result.ml_model}`, 9.5, false, [71, 85, 105], 0, 4)

  // Overall assessment
  const c = LABEL_COLOR[result.risk_label]
  ensure(22)
  doc.setFillColor(c[0], c[1], c[2])
  doc.roundedRect(M, y, CW, 13, 2, 2, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text(clean(LABEL_TEXT[result.risk_label]), M + 4, y + 8.5)
  y += 17
  write(result.summary, 10.5, false, [30, 41, 59], 0, 1.5)
  if (result.risk_label === 'no_significant_indicators') {
    write('This does not mean it is safe or genuine. Always verify independently.', 10, true, [30, 41, 59], 0, 1.5)
  }
  if (result.categories.length > 0) {
    write(`Possible categories: ${result.categories.join(', ').replace(/_/g, ' ')}`, 9.5, false, [71, 85, 105], 0, 2)
  }

  const rep = result.reputation
  if (rep && rep.status !== 'not_requested') {
    heading('Reputation check')
    write(`${rep.provider}: ${rep.status === 'match' ? 'Listed' : rep.status === 'no_match' ? 'Not listed' : 'Not checked'}`, 10, true, [30, 41, 59], 0, 0.8)
    write(rep.detail, 10, false, [30, 41, 59], 0, 0.8)
    if (rep.checked_at) write(`Checked: ${new Date(rep.checked_at).toLocaleString()}. Reputation can change quickly.`, 9, false, [100, 116, 139], 0, 1)
    if (rep.status === 'match') write('Advisory provided by Google. https://developers.google.com/safe-browsing/v4/advisory', 9, false, [100, 116, 139], 0, 1)
    write("Google's protection is not perfect: some unsafe sites are not listed, and some safe sites may be listed by mistake.", 9, false, [100, 116, 139], 0, 2)
  }

  if (result.checks && result.checks.length > 0) {
    heading('Checks performed')
    result.checks.forEach((ch) => {
      const status = ch.status === 'concern' ? 'Concern' : ch.status === 'no_issue_found' ? 'No issue found' : 'Not checked'
      write(`${ch.name} - ${status}`, 10, true, [30, 41, 59], 0, 0.5)
      write(ch.detail, 9.5, false, [71, 85, 105], 4, 1.5)
    })
  }

  if (result.findings.length > 0) {
    heading('Warning signs and evidence')
    result.findings.forEach((f) => {
      write(`[${f.severity.toUpperCase()}] ${f.title}`, 10.5, true, [30, 41, 59], 0, 0.8)
      write(`Why it matters: ${f.explanation}`, 9.5, false, [51, 65, 85], 4, 0.8)
      f.evidence.forEach((e) => write(`Evidence: "${e}"`, 9, false, [8, 100, 130], 4, 0.4))
      write(`Source: ${f.source}`, 8.5, false, [100, 116, 139], 4, 2.2)
    })
  }

  if (includeDetails) {
    if (result.claims && result.claims.length > 0) {
      heading('What the offer claims (not verified)')
      bullets(result.claims.map((cl) => `${cl.label}: ${cl.value}`))
    }
    if (result.extracted_text && result.extracted_text.trim()) {
      heading('Text read from the image (sensitive numbers hidden)')
      write(result.extracted_text, 9, false, [51, 65, 85], 0, 2)
    }
    if (result.decoded && result.decoded.length > 0) {
      heading('What the QR code contained')
      result.decoded.forEach((d) => {
        write(d.raw, 9, false, [51, 65, 85], 0, 0.8)
        Object.entries(d.details).forEach(([k, v]) => write(`${k}: ${v}`, 9, false, [71, 85, 105], 4, 0.4))
        y += 1.5
      })
    }
  }

  heading('Recommended next steps')
  bullets(result.next_steps)

  if (result.checklist && result.checklist.length > 0) {
    heading('Verify it yourself (checklist)')
    bullets(result.checklist, true)
  }
  if (result.missing_evidence && result.missing_evidence.length > 0) {
    heading('Missing verification evidence')
    bullets(result.missing_evidence)
  }

  heading('What could not be verified')
  bullets(result.not_verified)

  heading('Limitations and privacy')
  write(result.limitations, 9.5, false, [51, 65, 85], 0, 1.5)
  write('Privacy: this PDF was created in your browser. The full original message or image is not stored by CyberRakshak AI. Only a short result summary (with the matched phrases) is kept, and it is deleted automatically after your retention period.', 9.5, false, [51, 65, 85], 0, 1)
  if (!includeDetails) {
    write('Details you entered or that were read from your image (such as job details, image text or QR contents) were left out of this report.', 9.5, false, [51, 65, 85], 0, 1)
  }

  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(120, 130, 150)
    doc.text(`CyberRakshak AI  |  Generated ${new Date().toLocaleString()}  |  Not a guarantee of safety`, M, H - 9)
    doc.text(`Page ${p} of ${pages}`, W - M, H - 9, { align: 'right' })
  }

  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')
  doc.save(`CyberRakshak-report-${stamp}.pdf`)
}
