let serverOffsetMs = 0

export function syncServerClock(serverTimeIso) {
  if (!serverTimeIso) return
  const serverMs = new Date(serverTimeIso).getTime()
  if (Number.isFinite(serverMs)) {
    serverOffsetMs = serverMs - Date.now()
  }
}

export function getSyncedNow() {
  return Date.now() + serverOffsetMs
}
