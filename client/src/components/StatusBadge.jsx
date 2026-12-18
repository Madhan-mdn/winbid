const STATUS_CONFIG = {
  live: {
    label: 'Live',
    className: 'bg-success-container text-on-success-container border border-outline-variant',
    dot: true,
  },
  active: {
    label: 'Live',
    className: 'bg-success-container text-on-success-container border border-outline-variant',
    dot: true,
  },
  ending_soon: {
    label: 'Ending Soon',
    className: 'bg-warning-container text-on-warning-container',
    dot: false,
  },
  upcoming: {
    label: 'Upcoming',
    className: 'bg-surface-container-high text-on-surface-variant',
    dot: false,
  },
  completed: {
    label: 'Ended',
    className: 'bg-secondary-container text-on-secondary-container',
    dot: false,
  },
  leading: {
    label: 'Leading',
    className: 'bg-success-container text-on-success-container',
    dot: false,
  },
  outbid: {
    label: 'Outbid',
    className: 'bg-error-container text-on-error-container',
    dot: false,
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-surface-container-high text-on-surface-variant',
    dot: false,
  },
}

function StatusBadge({ status = 'live', label = null }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.live

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-xs font-semibold ${config.className}`}
    >
      {config.dot && (
        <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />
      )}
      <span>{label || config.label}</span>
    </span>
  )
}

export default StatusBadge