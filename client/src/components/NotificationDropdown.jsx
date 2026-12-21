import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Clock,
  Gavel,
  Info,
  Trophy,
} from 'lucide-react'
import {
  fetchMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/dashboardService'
import { connectSocket } from '../services/socket'

const NOTIF_META = {
  outbid: { label: 'Outbid Alert', icon: AlertTriangle, iconClass: 'text-error bg-error-container' },
  auction_won: { label: 'Auction Won', icon: Trophy, iconClass: 'text-accent-hover bg-accent-soft' },
  auction_ended: { label: 'Auction Ended', icon: Clock, iconClass: 'text-primary bg-secondary-container' },
  ending_soon: { label: 'Ending Soon', icon: Clock, iconClass: 'text-accent-hover bg-accent-soft' },
  new_bid: { label: 'New Bid Received', icon: Gavel, iconClass: 'text-primary bg-secondary-container' },
  system: { label: 'Account Update', icon: Info, iconClass: 'text-primary bg-secondary-container' },
}

function formatTimeAgo(isoString) {
  if (!isoString) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000))
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return `${Math.floor(diffHr / 24)}d ago`
}

function NotificationDropdown() {
  const user = useSelector((state) => state.auth.user)
  const token = useSelector((state) => state.auth.token)
  const navigate = useNavigate()

  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [mobileTop, setMobileTop] = useState(72)
  const [isMobileViewport, setIsMobileViewport] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  )
  const wrapperRef = useRef(null)
  const bellButtonRef = useRef(null)

  useEffect(() => {
    if (!user || !token) return undefined
    let isCurrent = true

    fetchMyNotifications()
      .then((data) => {
        if (isCurrent) {
          setNotifications(data.notifications || [])
          setLoaded(true)
        }
      })
      .catch(() => {
        if (isCurrent) setLoaded(true)
      })

    const socket = connectSocket(token)
    const handleNew = (notif) => {
      setNotifications((prev) => {
        if (prev.some((item) => item.id === notif.id)) return prev
        return [notif, ...prev].slice(0, 50)
      })
    }
    socket.on('notification:new', handleNew)

    return () => {
      isCurrent = false
      socket.off('notification:new', handleNew)
    }
  }, [user, token])

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    const onEsc = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onEsc)
    }
  }, [])

  useEffect(() => {
    const syncLayout = () => {
      const mobile = window.innerWidth < 640
      setIsMobileViewport(mobile)
      if (mobile && isOpen && bellButtonRef.current) {
        const rect = bellButtonRef.current.getBoundingClientRect()
        setMobileTop(Math.round(rect.bottom + 8))
      }
    }

    syncLayout()
    window.addEventListener('resize', syncLayout)
    if (isOpen) {
      window.addEventListener('scroll', syncLayout, { passive: true })
    }
    return () => {
      window.removeEventListener('resize', syncLayout)
      window.removeEventListener('scroll', syncLayout)
    }
  }, [isOpen])

  if (!user) return null

  const unreadCount = notifications.filter((n) => !n.isRead).length
  const previewItems = notifications.slice(0, 6)

  const handleMarkOne = async (e, id) => {
    e.stopPropagation()
    try {
      await markNotificationRead(id)
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
    } catch {
      // ignore transient error
    }
  }

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    } catch {
      // ignore transient error
    }
  }

  const handleItemClick = async (n) => {
    if (!n.isRead) {
      markNotificationRead(n.id).catch(() => {})
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)))
    }
    setIsOpen(false)
    if (n.auctionId) {
      navigate(`/auctions/${n.auctionId}`)
    } else {
      navigate('/buyer/dashboard?tab=notifications')
    }
  }

  const viewAllHref =
    user.role === 'seller' ? '/seller/earnings' : '/buyer/dashboard?tab=notifications'

  const handleToggle = () => {
    if (!isOpen && bellButtonRef.current && window.innerWidth < 640) {
      const rect = bellButtonRef.current.getBoundingClientRect()
      setMobileTop(Math.round(rect.bottom + 8))
    }
    setIsOpen((prev) => !prev)
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={bellButtonRef}
        type="button"
        onClick={handleToggle}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        title="Notifications"
        className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
          isOpen
            ? 'bg-accent text-navy-deep'
            : 'text-white/85 hover:bg-white/10 hover:text-accent'
        }`}
      >
        <Bell size={18} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-accent text-navy-deep font-numeric text-[10px] font-extrabold flex items-center justify-center leading-none border border-primary">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            style={isMobileViewport ? { top: `${mobileTop}px` } : undefined}
            className="fixed left-3 right-3 sm:left-auto sm:right-0 sm:absolute sm:top-auto sm:mt-2.5 sm:w-[380px] bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-elevated) overflow-hidden z-50"
          >
            {/* Header */}
            <div className="bg-winbid-navy-gradient text-white px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Bell size={15} className="text-accent shrink-0" aria-hidden="true" />
                <span className="font-headline text-sm font-bold truncate">Notifications</span>
                {unreadCount > 0 && (
                  <span className="font-numeric text-[10px] font-extrabold bg-accent text-navy-deep px-2 py-0.5 rounded-full shrink-0">
                    {unreadCount} new
                  </span>
                )}
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAll}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:text-white transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <CheckCheck size={13} aria-hidden="true" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            {/* List */}
            <div className="max-h-[min(360px,calc(100dvh-10rem))] overflow-y-auto overscroll-contain divide-y divide-outline-variant">
              {!loaded ? (
                <div className="p-6 text-center text-xs text-on-surface-variant">
                  Loading notifications...
                </div>
              ) : previewItems.length > 0 ? (
                previewItems.map((n) => {
                  const meta = NOTIF_META[n.type] || NOTIF_META.system
                  const Icon = meta.icon
                  return (
                    <div
                      key={n.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleItemClick(n)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          handleItemClick(n)
                        }
                      }}
                      className={`px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer text-left hover:bg-surface ${
                        n.isRead ? 'bg-white' : 'bg-accent-soft/45'
                      }`}
                    >
                      {n.auction?.thumbnailUrl ? (
                        <img
                          src={n.auction.thumbnailUrl}
                          alt=""
                          className="w-10 h-10 rounded-lg object-cover border border-outline-variant shrink-0 mt-0.5"
                        />
                      ) : (
                        <span
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${meta.iconClass}`}
                        >
                          <Icon size={16} aria-hidden="true" />
                        </span>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-headline text-xs font-bold text-navy-deep flex items-center gap-1.5">
                            {!n.isRead && (
                              <span
                                className="w-2 h-2 rounded-full bg-accent shrink-0"
                                aria-label="Unread"
                              />
                            )}
                            {meta.label}
                          </span>
                          <span className="font-numeric text-[10px] text-on-surface-variant shrink-0">
                            {formatTimeAgo(n.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant leading-snug mt-0.5 line-clamp-2">
                          {n.message}
                        </p>
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={(e) => handleMarkOne(e, n.id)}
                            className="mt-1 text-[11px] font-semibold text-primary hover:text-accent-hover cursor-pointer"
                          >
                            Mark as read
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="px-6 py-10 text-center flex flex-col items-center gap-2">
                  <span className="w-11 h-11 rounded-full bg-surface flex items-center justify-center text-on-surface-variant">
                    <Bell size={20} aria-hidden="true" />
                  </span>
                  <p className="font-headline text-sm font-bold text-navy-deep">
                    All caught up
                  </p>
                  <p className="text-xs text-on-surface-variant max-w-[220px]">
                    Bid updates, outbid alerts, and auction results will appear here.
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2.5 bg-surface border-t border-outline-variant text-center">
              <Link
                to={viewAllHref}
                onClick={() => setIsOpen(false)}
                className="font-label text-xs font-bold text-primary hover:text-accent-hover transition-colors"
              >
                View All Notifications →
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default NotificationDropdown
