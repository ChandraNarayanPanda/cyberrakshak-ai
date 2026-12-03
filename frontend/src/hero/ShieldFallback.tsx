// Static shield picture. Shown before the 3D scene loads, and instead of it
// when WebGL is not available. Pure SVG: no download, sharp at any size.
export default function ShieldFallback() {
  const r = 150
  const hex = Array.from({ length: 6 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 3
    return `${200 + Math.cos(a) * r},${200 - Math.sin(a) * r}`
  }).join(' ')

  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="sf-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#00E5FF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sf-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#00E5FF" stopOpacity="0.05" />
        </linearGradient>
        <filter id="sf-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#sf-glow)" />
      <circle cx="200" cy="200" r={r * 1.16} fill="none" stroke="#FFB300" strokeWidth="1.5" opacity="0.9" />
      <polygon points={hex} fill="url(#sf-glass)" stroke="#00E5FF" strokeWidth="5" filter="url(#sf-blur)" opacity="0.8" />
      <polygon points={hex} fill="none" stroke="#7df3ff" strokeWidth="2.5" />
      <g stroke="#00E5FF" strokeOpacity="0.35" strokeWidth="1.5" fill="none">
        <path d="M120 170h50v-30M250 140v40h40M130 240h40v30M230 270v-30h50" />
      </g>
      <g transform="translate(200 205)">
        <path d="M-22 -18v-14a22 22 0 0 1 44 0v14" fill="none" stroke="#9ff7ff" strokeWidth="7" strokeLinecap="round" />
        <rect x="-32" y="-18" width="64" height="50" rx="8" fill="#00E5FF" fillOpacity="0.4" stroke="#9ff7ff" strokeWidth="3" />
        <circle cx="0" cy="2" r="6" fill="#050A18" />
        <rect x="-2.5" y="4" width="5" height="13" fill="#050A18" />
      </g>
    </svg>
  )
}
