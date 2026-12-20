/**
 * Single shared 1-second ticker for all visible RollingCountdown & CountdownTimer
 * instances. Even if 25 auction cards are on screen, only ONE setInterval runs.
 */
import { getSyncedNow } from './serverClock'

const listeners = new Set()
let intervalId = null

function notify() {
  const now = getSyncedNow()
  listeners.forEach((cb) => cb(now))
}

export function subscribeCountdownTick(callback) {
  listeners.add(callback)
  if (!intervalId) {
    intervalId = setInterval(notify, 1000)
  }
  return () => {
    listeners.delete(callback)
    if (listeners.size === 0 && intervalId) {
      clearInterval(intervalId)
      intervalId = null
    }
  }
}
