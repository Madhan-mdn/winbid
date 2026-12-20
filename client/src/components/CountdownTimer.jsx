import { useEffect, useState } from 'react'
import { getSyncedNow } from '../utils/serverClock'
import { subscribeCountdownTick } from '../utils/countdownClock'

function getRemainingSeconds(endTime, nowMs) {
  if (!endTime) return 0
  return Math.max(0, Math.floor((new Date(endTime).getTime() - nowMs) / 1000))
}

function formatCountdown(totalSeconds) {
  if (totalSeconds <= 0) return 'Ended'

  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (n) => String(n).padStart(2, '0')

  if (days > 0) return `${days}d ${pad(hours)}h ${pad(minutes)}m`
  return `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
}

function CountdownTimer({ endTime, className = '' }) {
  const [nowMs, setNowMs] = useState(() => getSyncedNow())

  useEffect(() => {
    return subscribeCountdownTick((tickNow) => setNowMs(tickNow))
  }, [])

  const remainingSeconds = getRemainingSeconds(endTime, nowMs)

  const urgencyClass =
    remainingSeconds <= 0
      ? 'text-on-surface-variant'
      : remainingSeconds < 60
        ? 'text-error font-bold'
        : remainingSeconds < 600
          ? 'text-[#C2410C] font-bold'
          : remainingSeconds < 7200
            ? 'text-accent-hover font-bold'
            : 'text-primary font-semibold'

  return (
    <span className={`font-numeric text-xs tabular-nums ${className || urgencyClass}`}>
      {formatCountdown(remainingSeconds)}
    </span>
  )
}

export default CountdownTimer
