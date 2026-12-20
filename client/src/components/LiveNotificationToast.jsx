import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Bell, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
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

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, x: 40, y: 12 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          exit={{ opacity: 0, x: 40 }}
          transition={{ duration: 0.25 }}
          className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] bg-navy-deep text-white border border-accent/40 rounded-xl shadow-(--shadow-elevated) p-4 flex flex-col gap-2"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-label text-xs font-bold uppercase tracking-wider text-accent">
              <Bell size={14} aria-hidden="true" />
              <span>Live Alert</span>
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="text-white/60 hover:text-white cursor-pointer"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <p className="text-xs text-white/90 leading-relaxed">{toast.message}</p>

          {toast.auctionId && (
            <Link
              to={`/auctions/${toast.auctionId}`}
              onClick={() => setToast(null)}
              className="self-start font-label text-xs font-bold text-accent hover:underline"
            >
              View Auction →
            </Link>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default LiveNotificationToast
