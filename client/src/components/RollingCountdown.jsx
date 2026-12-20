import { useEffect, useState } from 'react'
import { getSyncedNow } from '../utils/serverClock'
import { subscribeCountdownTick } from '../utils/countdownClock'

function getTimeParts(endTime, nowMs) {
  if (!endTime) {
    return { totalSeconds: 0, days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  const diffMs = new Date(endTime).getTime() - nowMs
  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000))
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return { totalSeconds, days, hours, minutes, seconds }
}

function getUrgencyLevel(totalSeconds) {
  if (totalSeconds <= 0) return 'ended'
  if (totalSeconds < 60) return 'critical' // < 1 min
  if (totalSeconds < 600) return 'warning' // < 10 min
  if (totalSeconds < 7200) return 'soon' // < 2 hours
  return 'normal'
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

function RollingDigit({ digit, heightPx, widthClass, textClass }) {
  const numeric = Number(digit) || 0

  return (
    <span
      className={`relative inline-block overflow-hidden align-top ${widthClass}`}
      style={{ height: `${heightPx}px`, lineHeight: `${heightPx}px` }}
      aria-hidden="true"
    >
      <span
        className="flex flex-col transition-transform duration-300 ease-out will-change-transform rolling-digit-strip"
        style={{ transform: `translateY(-${numeric * heightPx}px)` }}
      >
        {DIGITS.map((d) => (
          <span
            key={d}
            className={`block text-center font-numeric font-bold tabular-nums ${textClass}`}
            style={{ height: `${heightPx}px`, lineHeight: `${heightPx}px` }}
          >
            {d}
          </span>
        ))}
      </span>
    </span>
  )
}

const SIZE_CONFIG = {
  sm: {
    height: 22,
    width: 'w-[10px]',
    text: 'text-[12px]',
    box: 'px-1.5 py-0.5 rounded-md',
    gap: 'gap-1',
    unitLabel: 'text-[9px] ml-[1px]',
    colon: 'text-[11px]',
  },
  md: {
    height: 30,
    width: 'w-[13px]',
    text: 'text-[16px]',
    box: 'px-2 py-1 rounded-lg',
    gap: 'gap-1.5',
    unitLabel: 'text-[9px] block text-center mt-0.5 uppercase tracking-wider',
    colon: 'text-sm pb-3',
  },
  lg: {
    height: 36,
    width: 'w-[15px] sm:w-[22px]',
    text: 'text-lg sm:text-[28px]',
    box: 'px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl',
    gap: 'gap-1 sm:gap-2',
    unitLabel: 'text-[9px] sm:text-[10px] block text-center mt-1 uppercase tracking-wider',
    colon: 'text-base sm:text-xl pb-4 sm:pb-5',
  },
}

function getPaletteClasses(variant, urgency) {
  if (urgency === 'critical') {
    return {
      container: 'bg-error text-white border border-red-300/70 shadow-sm',
      digit: 'text-white',
      label: 'text-red-100',
      colon: 'text-red-200',
    }
  }
  if (urgency === 'warning') {
    return {
      container: 'bg-[#C2410C] text-white border border-orange-300/70 shadow-sm',
      digit: 'text-white',
      label: 'text-orange-100',
      colon: 'text-orange-200',
    }
  }
  if (urgency === 'soon' || variant === 'urgent') {
    return {
      container: 'bg-navy-deep text-accent border border-accent/65 shadow-sm',
      digit: 'text-accent',
      label: 'text-accent/85',
      colon: 'text-accent/70',
    }
  }
  if (variant === 'featured') {
    return {
      container: 'bg-navy-deep/90 text-white border border-white/20 shadow-md',
      digit: 'text-accent',
      label: 'text-white/65',
      colon: 'text-white/45',
    }
  }
  // Default compact navy timer for standard cards
  return {
    container: 'bg-primary text-white border border-navy-deep/20',
    digit: 'text-white',
    label: 'text-accent',
    colon: 'text-white/50',
  }
}

function RollingCountdown({
  endTime,
  variant = 'default',
  size = 'sm',
  showSeconds = true,
  className = '',
}) {
  const [nowMs, setNowMs] = useState(() => getSyncedNow())

  useEffect(() => {
    return subscribeCountdownTick((tickNow) => setNowMs(tickNow))
  }, [])

  const parts = getTimeParts(endTime, nowMs)
  const urgency = getUrgencyLevel(parts.totalSeconds)
  const sizeCfg = SIZE_CONFIG[size] || SIZE_CONFIG.sm
  const palette = getPaletteClasses(variant, urgency)

  if (urgency === 'ended') {
    return (
      <span
        role="status"
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-numeric text-[11px] font-bold uppercase tracking-wider bg-surface-container-high text-on-surface-variant border border-outline-variant ${className}`}
      >
        Ended
      </span>
    )
  }

  const units = []
  if (parts.days > 0 || size === 'lg' || size === 'md') {
    units.push({ key: 'd', val: String(parts.days).padStart(2, '0'), short: 'd', long: 'Days' })
  }
  units.push({ key: 'h', val: String(parts.hours).padStart(2, '0'), short: 'h', long: 'Hrs' })
  units.push({ key: 'm', val: String(parts.minutes).padStart(2, '0'), short: 'm', long: 'Min' })
  if (showSeconds) {
    units.push({ key: 's', val: String(parts.seconds).padStart(2, '0'), short: 's', long: 'Sec' })
  }

  const srText = `${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes, ${parts.seconds} seconds remaining`

  // Compact inline pill style for `sm` cards
  if (size === 'sm') {
    return (
      <span
        aria-label={srText}
        className={`inline-flex items-center ${sizeCfg.gap} ${sizeCfg.box} ${palette.container} ${className}`}
      >
        {units.map((u) => (
          <span key={u.key} className="inline-flex items-center">
            {u.val.split('').map((ch, idx) => (
              <RollingDigit
                key={`${u.key}-${idx}`}
                digit={ch}
                heightPx={sizeCfg.height}
                widthClass={sizeCfg.width}
                textClass={`${sizeCfg.text} ${palette.digit}`}
              />
            ))}
            <span className={`font-numeric font-bold ${sizeCfg.unitLabel} ${palette.label}`}>
              {u.short}
            </span>
          </span>
        ))}
      </span>
    )
  }

  // Stacked labeled odometer boxes for `md` & `lg`
  return (
    <div
      aria-label={srText}
      className={`inline-flex items-center ${sizeCfg.gap} ${className}`}
    >
      {units.map((u, idx) => (
        <div key={u.key} className={`inline-flex items-center ${sizeCfg.gap}`}>
          <div className="flex flex-col items-center">
            <div className={`inline-flex items-center ${sizeCfg.box} ${palette.container}`}>
              {u.val.split('').map((ch, i) => (
                <RollingDigit
                  key={`${u.key}-${i}`}
                  digit={ch}
                  heightPx={sizeCfg.height}
                  widthClass={sizeCfg.width}
                  textClass={`${sizeCfg.text} ${palette.digit}`}
                />
              ))}
            </div>
            <span
              className={`font-label font-semibold ${sizeCfg.unitLabel} ${
                variant === 'featured' || urgency !== 'normal'
                  ? palette.label
                  : 'text-on-surface-variant'
              }`}
            >
              {u.long}
            </span>
          </div>
          {idx < units.length - 1 && (
            <span
              aria-hidden="true"
              className={`font-numeric font-bold select-none ${sizeCfg.colon} ${palette.colon}`}
            >
              :
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

export default RollingCountdown
