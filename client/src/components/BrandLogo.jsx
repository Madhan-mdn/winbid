import { Link } from 'react-router-dom'

function BrandLogo({ to = '/', badge = null, size = 'md', variant = 'light' }) {
  const iconSize = size === 'sm' ? 26 : 30
  const textClass = size === 'sm' ? 'text-lg' : 'text-xl'
  const isDarkBg = variant === 'dark'

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <Link
        to={to}
        aria-label="WinBid Home"
        className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent group"
      >
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 30 30"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="transition-transform duration-200 group-hover:scale-105"
        >
          <rect
            width="30"
            height="30"
            rx="7"
            fill={isDarkBg ? '#E9A23B' : '#142D4E'}
          />
          <path
            d="M7 10L10.5 20.5L15 12.2L19.5 20.5L23 10"
            stroke={isDarkBg ? '#0B1D33' : '#F4F1EA'}
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="23"
            cy="7"
            r="2"
            fill={isDarkBg ? '#FFFFFF' : '#E9A23B'}
          />
        </svg>
        <span
          className={`font-headline font-extrabold tracking-tight ${textClass} ${
            isDarkBg ? 'text-white' : 'text-navy-deep'
          }`}
        >
          Win<span className="text-accent">Bid</span>
        </span>
      </Link>

      {badge && (
        <span
          className={`font-label text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
            isDarkBg
              ? 'bg-white/12 text-accent border border-white/15'
              : 'bg-secondary-container text-primary'
          }`}
        >
          {badge}
        </span>
      )}
    </div>
  )
}

export default BrandLogo
