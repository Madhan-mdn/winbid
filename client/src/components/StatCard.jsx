const TONE_CLASS = {
  default: 'text-on-surface',
  primary: 'text-primary',
  error: 'text-error',
  warning: 'text-warning',
}

function StatCard({ label, value, hint = null, tone = 'default' }) {
  const valueClass = TONE_CLASS[tone] || TONE_CLASS.default

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-1">
      <span className="font-label text-xs font-semibold text-on-surface-variant">
        {label}
      </span>
      <span className={`font-headline text-2xl lg:text-3xl font-semibold tabular-nums ${valueClass}`}>
        {value}
      </span>
      {hint && <span className="text-xs text-on-surface-variant">{hint}</span>}
    </div>
  )
}

export default StatCard