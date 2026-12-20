const STATUS_CONFIG = {
  live: {
    label: 'Live',
    className: 'bg-navy-deep/90 text-white border border-white/15 backdrop-blur-xs',
    dotClass: 'bg-emerald-400 animate-pulse',
    dot: true,
  },
  active: {
    label: 'Live',
    className: 'bg-navy-deep/90 text-white border border-white/15 backdrop-blur-xs',
    dotClass: 'bg-emerald-400 animate-pulse',
    dot: true,
  },
  ending_soon: {
    label: 'Ending Soon',
    className: 'bg-accent text-navy-deep border border-accent-hover/40',
    dotClass: 'bg-navy-deep',
    dot: true,
  },
  upcoming: {
    label: 'Upcoming',
    className: 'bg-white/95 text-primary border border-outline-variant',
    dot: false,
  },
  completed: {
    label: 'Ended',
    className: 'bg-secondary-container text-primary border border-primary/15',
    dot: false,
  },
  leading: {
    label: 'Leading',
    className: 'bg-success-container text-on-success-container border border-success/20',
    dot: false,
  },
  outbid: {
    label: 'Outbid',
    className: 'bg-error-container text-on-error-container border border-error/20',
    dot: false,
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-surface-container-high text-on-surface-variant border border-outline-variant',
    dot: false,
  },
}

function StatusBadge({ status = 'live', label = null }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.live

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-[11px] font-bold tracking-wide ${config.className}`}
    >
      {config.dot && (
        <span className={`w-1.5 h-1.5 rounded-full ${config.dotClass}`} aria-hidden="true" />
      )}
      <span>{label || config.label}</span>
    </span>
  )
}

export default StatusBadge
