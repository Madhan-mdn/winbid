import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { connectSocket } from '../services/socket'

function LiveNotificationToast() {
  const token = useSelector((state) => state.auth.token)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    const socket = connectSocket(token)

    let hideTimeout = null
    const handleNotification = (notification) => {
      setToast(notification)
      if (hideTimeout) clearTimeout(hideTimeout)
      hideTimeout = setTimeout(() => setToast(null), 6000)
    }

    socket.on('notification:new', handleNotification)

    return () => {
      socket.off('notification:new', handleNotification)
      if (hideTimeout) clearTimeout(hideTimeout)
    }
  }, [token])

  if (!toast) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] bg-surface-container-lowest border border-primary rounded-md p-gutter-md flex flex-col gap-2"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-label text-xs font-semibold uppercase tracking-wider text-primary">
          Live Alert
        </span>
        <button
          type="button"
          onClick={() => setToast(null)}
          aria-label="Dismiss notification"
          className="text-on-surface-variant hover:text-on-surface cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            close
          </span>
        </button>
      </div>

      <p className="text-xs text-on-surface leading-relaxed">{toast.message}</p>

      {toast.auctionId && (
        <Link
          to={`/auctions/${toast.auctionId}`}
          onClick={() => setToast(null)}
          className="self-start font-label text-xs font-semibold text-primary hover:underline"
        >
          View Auction →
        </Link>
      )}
    </div>
  )
}

export default LiveNotificationToast