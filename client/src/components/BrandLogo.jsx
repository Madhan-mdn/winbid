import { Link } from 'react-router-dom'

function BrandLogo({ to = '/', badge = null, size = 'md' }) {
  const iconSize = size === 'sm' ? 24 : 28
  const textClass = size === 'sm' ? 'text-lg' : 'text-xl'

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <Link
        to={to}
        aria-label="WinBid Home"
        className="inline-flex items-center gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect width="28" height="28" rx="4" fill="#012D1D" />
          <path
            d="M6.5 9.5L9.8 19.5L14 11.5L18.2 19.5L21.5 9.5"
            stroke="#FEF9F1"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="21.5" cy="6.5" r="1.75" fill="#D5E7DB" />
        </svg>
        <span className={`font-headline font-semibold tracking-tight text-on-surface ${textClass}`}>
          WinBid
        </span>
      </Link>

      {badge && (
        <span className="font-label text-xs font-semibold bg-surface-container-high text-on-surface-variant px-2 py-0.5 rounded">
          {badge}
        </span>
      )}
    </div>
  )
}

export default BrandLogo