import { useEffect, useState } from 'react'
import { getSyncedNow } from '../utils/serverClock'

function getTimeParts(endTime) {
  if (!endTime) {
    return { totalSeconds: 0, days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  const diffMs = new Date(endTime).getTime() - getSyncedNow()
  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000))
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return { totalSeconds, days, hours, minutes, seconds }
}

function getUrgencyLevel(totalSeconds) {
  if (totalSeconds <= 0) return 'ended'
  if (totalSeconds < 60) return 'critical'
  if (totalSeconds < 600) return 'warning'
  if (totalSeconds < 3600) return 'amber'
  return 'normal'
}

const URGENCY_STYLES = {
  normal: {
    dark: 'bg-navy-deep text-white border-white/15',
    light: 'bg-primary text-white border-navy-deep/20',
    label: 'text-white/60',
    labelLight: 'text-on-surface-variant',
    divider: 'border-black/35',
  },
  amber: {
    dark: 'bg-navy-deep text-accent border-accent/60',
    light: 'bg-accent-soft text-accent-hover border-accent',
    label: 'text-accent/80',
    labelLight: 'text-accent-hover',
    divider: 'border-accent/25',
  },
  warning: {
    dark: 'bg-accent text-navy-deep border-accent-hover',
    light: 'bg-accent text-navy-deep border-accent-hover',
    label: 'text-accent/90',
    labelLight: 'text-navy-deep/80',
    divider: 'border-navy-deep/20',
  },
  critical: {
    dark: 'bg-error text-white border-red-300/70',
    light: 'bg-error text-white border-error',
    label: 'text-red-100',
    labelLight: 'text-error',
    divider: 'border-black/25',
  },
  ended: {
    dark: 'bg-white/10 text-white/60 border-white/15',
    light: 'bg-surface-container-high text-on-surface-variant border-outline-variant',
    label: 'text-white/50',
    labelLight: 'text-on-surface-variant',
    divider: 'border-black/15',
  },
}

const SIZE_STYLES = {
  sm: {
    box: 'min-w-[34px] sm:min-w-[38px] h-[34px] sm:h-[38px] text-sm sm:text-base rounded-md',
    label: 'text-[9px]',
    gap: 'gap-1',
    colon: 'text-xs pb-3',
  },
  md: {
    box: 'min-w-[46px] sm:min-w-[52px] h-[44px] sm:h-[50px] text-lg sm:text-xl rounded-lg',
    label: 'text-[10px]',
    gap: 'gap-1.5',
    colon: 'text-base pb-4',
  },
  lg: {
    box: 'min-w-[56px] sm:min-w-[66px] h-[54px] sm:h-[64px] text-2xl sm:text-[28px] rounded-xl',
    label: 'text-[10px] sm:text-[11px]',
    gap: 'gap-2',
    colon: 'text-xl pb-5',
  },
}

function FlipUnit({ value, label, size, urgency, variant }) {
  const formatted = String(value).padStart(2, '0')
  const [flipState, setFlipState] = useState({
    current: formatted,
    previous: formatted,
    tick: 0,
  })

  // Update flip animation state whenever the formatted value changes
  if (formatted !== flipState.current) {
    setFlipState((prev) => ({
      current: formatted,
      previous: prev.current,
      tick: prev.tick + 1,
    }))
  }

  const sizeCfg = SIZE_STYLES[size] || SIZE_STYLES.md
  const urgencyCfg = URGENCY_STYLES[urgency] || URGENCY_STYLES.normal
  const cardColors = variant === 'dark' ? urgencyCfg.dark : urgencyCfg.light
  const labelColor = variant === 'dark' ? urgencyCfg.label : urgencyCfg.labelLight
  const isFlipping = flipState.tick > 0

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`relative flip-card-perspective border font-numeric font-bold tabular-nums shadow-sm select-none overflow-hidden ${sizeCfg.box} ${cardColors}`}
      >
        {/* Static top half (shows new digit) */}
        <div className="absolute inset-x-0 top-0 h-1/2 flex items-end justify-center overflow-hidden">
          <span className="leading-none translate-y-1/2">{flipState.current}</span>
        </div>

        {/* Static bottom half (shows previous during first half of flip, then new) */}
        <div
          className={`absolute inset-x-0 bottom-0 h-1/2 flex items-start justify-center overflow-hidden border-t ${urgencyCfg.divider}`}
        >
          <span className="leading-none -translate-y-1/2">{flipState.current}</span>
        </div>

        {/* Animated top flap (previous digit folding down) */}
        {isFlipping && (
          <div
            key={`top-${flipState.tick}`}
            aria-hidden="true"
            className={`flip-half animate-flip-top absolute inset-x-0 top-0 h-1/2 flex items-end justify-center ${cardColors}`}
          >
            <span className="leading-none translate-y-1/2">{flipState.previous}</span>
          </div>
        )}

        {/* Animated bottom flap (new digit unfolding up) */}
        {isFlipping && (
          <div
            key={`bot-${flipState.tick}`}
            aria-hidden="true"
            className={`flip-half animate-flip-bottom absolute inset-x-0 bottom-0 h-1/2 flex items-start justify-center border-t ${urgencyCfg.divider} ${cardColors}`}
          >
            <span className="leading-none -translate-y-1/2">{flipState.current}</span>
          </div>
        )}
      </div>

      <span className={`font-label font-semibold uppercase tracking-wider ${sizeCfg.label} ${labelColor}`}>
        {label}
      </span>
    </div>
  )
}

function FlipClockTimer({
  endTime,
  size = 'md',
  variant = 'light',
  showSeconds = true,
  className = '',
}) {
  const [parts, setParts] = useState(() => getTimeParts(endTime))

  useEffect(() => {
    const intervalId = setInterval(() => {
      setParts(getTimeParts(endTime))
    }, 1000)

    return () => clearInterval(intervalId)
  }, [endTime])

  const urgency = getUrgencyLevel(parts.totalSeconds)
  const sizeCfg = SIZE_STYLES[size] || SIZE_STYLES.md

  if (urgency === 'ended') {
    return (
      <span
        role="status"
        className={`inline-flex items-center px-3 py-1 rounded-full font-numeric text-xs font-bold uppercase tracking-wider ${
          variant === 'dark'
            ? 'bg-white/10 text-white/75 border border-white/15'
            : 'bg-surface-container-high text-on-surface-variant border border-outline-variant'
        } ${className}`}
      >
        Auction Ended
      </span>
    )
  }

  const colonClass = `font-numeric font-bold select-none ${sizeCfg.colon} ${
    variant === 'dark'
      ? urgency === 'critical'
        ? 'text-red-300'
        : urgency === 'amber' || urgency === 'warning'
          ? 'text-accent'
          : 'text-white/45'
      : urgency === 'critical'
        ? 'text-error'
        : urgency === 'amber' || urgency === 'warning'
          ? 'text-accent-hover'
          : 'text-on-surface-variant'
  }`

  const units = [
    { key: 'days', value: parts.days, label: 'Days' },
    { key: 'hours', value: parts.hours, label: 'Hrs' },
    { key: 'minutes', value: parts.minutes, label: 'Min' },
  ]
  if (showSeconds) {
    units.push({ key: 'seconds', value: parts.seconds, label: 'Sec' })
  }

  return (
    <div
      className={`inline-flex items-center ${sizeCfg.gap} ${className}`}
      aria-label={`Time remaining: ${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes, ${parts.seconds} seconds`}
    >
      {units.map((unit, index) => (
        <div key={unit.key} className={`inline-flex items-center ${sizeCfg.gap}`}>
          <FlipUnit
            value={unit.value}
            label={unit.label}
            size={size}
            urgency={urgency}
            variant={variant}
          />
          {index < units.length - 1 && (
            <span className={colonClass} aria-hidden="true">
              :
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

export default FlipClockTimer
