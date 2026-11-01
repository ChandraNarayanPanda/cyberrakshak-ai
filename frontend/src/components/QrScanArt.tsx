const ROWS = ['11111110011010001101101111111','10000010011110011010101000001','10111010101000100010101011101','10111010110001110100001011101','10111010111011001011101011101','10000010100011111010001000001','11111110101010101010101111111','00000000110010000001100000000','10111110010010011101001111100','01011100001001001111001110001','00110111100111111000110110000','00100100101111011001011111010','01011111110000100101000001100','01101101011010000001101110001','01010110001010011010110001100','01010101010110111010011010010','10010110101110010100000001100','11101100000101101111111110101','10111011101001110000010110100','10101101101011001010000000010','10000111101010110101111110111','00000000100100001010100011111','11111110000100011001101011100','10000010101010110001100010011','10111010101100010110111110100','10111010111011101111100101111','10111010101101111100011111110','10000010001110100001111101010','11111110111001111101001010100']

function qrPath(ox: number, oy: number, size: number) {
  const s = size / ROWS.length
  let d = ''
  ROWS.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      if (row[x] === '1') {
        const x0 = x
        while (x < row.length && row[x] === '1') x++
        d += `M${(ox + x0 * s).toFixed(2)} ${(oy + y * s).toFixed(2)}h${((x - x0) * s).toFixed(2)}v${s.toFixed(2)}h-${((x - x0) * s).toFixed(2)}z`
      } else x++
    }
  })
  return d
}

const QR_BIG = qrPath(70, 130, 150)
const QR_SMALL = qrPath(454, 120, 84)

const PIXELS: [number, number, number, number][] = [
  [12, 60, 7, 0.2], [20, 150, 9, 0.25], [14, 250, 5, 0.2], [30, 340, 7, 0.3],
  [86, 66, 7, 0.3], [108, 36, 12, 0.35], [46, 20, 12, 0.2], [150, 70, 5, 0.3], [200, 30, 7, 0.2],
  [300, 40, 5, 0.25], [340, 70, 7, 0.2], [360, 24, 9, 0.3], [150, 365, 5, 0.3], [600, 260, 9, 0.2],
  [606, 174, 12, 0.4], [604, 189, 12, 0.3], [617, 159, 12, 0.3], [611, 44, 5, 0.2],
  [617, 70, 7, 0.15], [610, 310, 7, 0.2], [620, 350, 12, 0.3],
]

function Brackets({ x, y, w, h, l, sw }: { x: number; y: number; w: number; h: number; l: number; sw: number }) {
  const corners: [number, number, number, number][] = [
    [x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1],
  ]
  return (
    <>
      {corners.map(([px, py, dx, dy], i) => (
        <path key={i} d={`M${px} ${py + dy * l}V${py}H${px + dx * l}`} stroke="url(#qa-cyan)" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ))}
    </>
  )
}

export default function QrScanArt({ className = 'h-auto w-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 400" className={className} role="img" aria-label="Illustration: a phone scans a QR code, and a protective check shows what is inside before anything is opened" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="qa-cyan" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#22d3ee" /><stop offset="1" stopColor="#2f7bff" /></linearGradient>
        <linearGradient id="qa-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#10224a" /><stop offset="1" stopColor="#070f1f" /></linearGradient>
        <linearGradient id="qa-screen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1d3f" /><stop offset="1" stopColor="#050b1a" /></linearGradient>
        <linearGradient id="qa-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#22d3ee" stopOpacity="0" /><stop offset="0.35" stopColor="#22d3ee" stopOpacity="0.95" /><stop offset="1" stopColor="#2f7bff" stopOpacity="0.9" /></linearGradient>
        <linearGradient id="qa-sweep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#22d3ee" stopOpacity="0" /><stop offset="1" stopColor="#22d3ee" stopOpacity="0.55" /></linearGradient>
        <radialGradient id="qa-halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#2f7bff" stopOpacity="0.38" /><stop offset="1" stopColor="#2f7bff" stopOpacity="0" /></radialGradient>
        <filter id="qa-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <clipPath id="qa-cardclip"><rect x="62" y="122" width="166" height="166" rx="14" /></clipPath>
      </defs>

      <circle cx="320" cy="205" r="215" fill="url(#qa-halo)" />
      {PIXELS.map(([x, y, s, o], i) => (
        <rect key={i} x={x} y={y} width={s} height={s} rx="2" fill="#22d3ee" opacity={o} />
      ))}

      <g>
        <rect x="40" y="100" width="210" height="210" rx="30" fill="url(#qa-card)" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="1.5" />
        <rect x="56" y="116" width="178" height="178" rx="18" fill="#e8f4ff" />
        <path d={QR_BIG} fill="#071530" />
        <g clipPath="url(#qa-cardclip)"><rect className="qa-sweep" x="62" y="122" width="166" height="46" fill="url(#qa-sweep)" /></g>
        <Brackets x={48} y={108} w={194} h={194} l={26} sw={4} />
      </g>

      <g className="qa-beam" filter="url(#qa-glow)">
        <rect x="236" y="203" width="190" height="4" rx="2" fill="url(#qa-beam)" />
      </g>

      <g className="qa-float">
        <rect x="408" y="52" width="176" height="300" rx="38" fill="#050b1a" stroke="url(#qa-cyan)" strokeWidth="3" filter="url(#qa-glow)" />
        <rect x="420" y="64" width="152" height="276" rx="28" fill="url(#qa-screen)" />
        <rect x="470" y="72" width="52" height="9" rx="4.5" fill="#050b1a" />
        <rect x="446" y="112" width="100" height="100" rx="14" fill="#e8f4ff" />
        <path d={QR_SMALL} fill="#071530" />
        <Brackets x={438} y={104} w={116} h={116} l={18} sw={3.5} />
        <rect x="438" y="162" width="116" height="3" rx="1.5" fill="#22d3ee" opacity="0.9" />
        <text x="496" y="248" textAnchor="middle" fontSize="12" fill="#9fb4d6" fontFamily="Inter, system-ui, sans-serif">Reading the code…</text>
        <circle cx="496" cy="292" r="26" fill="none" stroke="url(#qa-cyan)" strokeWidth="3" />
        <circle cx="496" cy="292" r="19" fill="#0b1d3f" />
        <path d="M496 280 485 284.5v7.8c0 6.2 4.2 10.4 11 12.7 6.8-2.3 11-6.5 11-12.7v-7.8L496 280Z" fill="none" stroke="#22d3ee" strokeWidth="2" strokeLinejoin="round" />
        <path d="M491.5 292.5l3.6 3.6 6.4-7" fill="none" stroke="#7de1ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      <g className="qa-chip">
        <rect x="232" y="322" width="172" height="32" rx="16" fill="#0b1730" stroke="#22d3ee" strokeOpacity="0.55" />
        <path d="M256 331.5a5 5 0 0 1 10 0V335h1.5v8h-13v-8H256Zm2 3.5h6v-3.5a3 3 0 0 0-6 0Z" fill="#22d3ee" />
        <text x="274" y="342.5" fontSize="11.5" fill="#d8e8ff" fontFamily="Inter, system-ui, sans-serif">Link is never opened</text>
      </g>
    </svg>
  )
}
