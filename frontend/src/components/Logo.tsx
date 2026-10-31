export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="crg" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22d3ee" />
          <stop offset="1" stopColor="#2f7bff" />
        </linearGradient>
      </defs>
      <path d="M16 2 4 6.5v8.6c0 7.2 4.8 12.4 12 14.9 7.2-2.5 12-7.7 12-14.9V6.5L16 2Z" stroke="url(#crg)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M10.5 15.5 14.5 19.5 21.5 11.5" stroke="url(#crg)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
