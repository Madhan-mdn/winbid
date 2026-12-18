import { useEffect, useState } from 'react'

function getRemainingSeconds(endTime) {
  if (!endTime) return 0
  const diffMs = new Date(endTime).getTime() - Date.now()
  return Math.max(0, Math.floor(diffMs / 1000))
}

function formatCountdown(totalSeconds) {
  if (totalSeconds <= 0) return 'Ended'

  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  const pad = (n) => String(n).padStart(2, '0')

  if (days > 0) {
    return `${days}d ${pad(hours)}h ${pad(minutes)}m`
  }

  return `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
}

function CountdownTimer({ endTime, className = 'text-primary' }) {
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    getRemainingSeconds(endTime)
  )

  useEffect(() => {
    const intervalId = setInterval(() => {
      setRemainingSeconds(getRemainingSeconds(endTime))
    }, 1000)

    return () => clearInterval(intervalId)
  }, [endTime])

  return (
    <span className={`font-mono text-xs font-medium tabular-nums ${className}`}>
      {formatCountdown(remainingSeconds)}
    </span>
  )
}

export default CountdownTimer