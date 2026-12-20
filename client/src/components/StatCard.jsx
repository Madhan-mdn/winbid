const TONE_CLASS = {
  default: 'text-navy-deep',
  primary: 'text-primary',
  accent: 'text-accent-hover',
  error: 'text-error',
  warning: 'text-warning',
}

function StatCard({ label, value, hint = null, tone = 'default' }) {
  const valueClass = TONE_CLASS[tone] || TONE_CLASS.default

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-(--shadow-card) flex flex-col gap-1 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-(--shadow-card-hover)">
      <span className="font-label text-xs font-semibold text-on-surface-variant">
        {label}
      </span>
      <span className={`font-numeric text-2xl lg:text-3xl font-bold tabular-nums tracking-tight ${valueClass}`}>
        {value}
      </span>
      {hint && <span className="text-xs text-on-surface-variant">{hint}</span>}
    </div>
  )
}

export default StatCard
