import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Gavel,
  HelpCircle,
  Sparkles,
  User,
  WifiOff,
} from 'lucide-react'
import StatusBadge from '../components/StatusBadge'
import RollingCountdown from '../components/RollingCountdown'
import ProductImageMagnifier from '../components/ProductImageMagnifier'
import WinnerCelebration from '../components/WinnerCelebration'
import RelatedLotsCarousel from '../components/RelatedLotsCarousel'
import { fetchAuctionById } from '../services/auctionService'
import { placeBid } from '../services/bidService'
import { formatINR } from '../utils/formatCurrency'
import { getSyncedNow } from '../utils/serverClock'
import { connectSocket } from '../services/socket'
import {
  addToWatchlist,
  fetchMyWatchlist,
  removeFromWatchlist,
} from '../services/dashboardService'
import { useToast } from '../context/ToastContext'

function formatBidTime(isoString) {
  if (!isoString) return ''
  return new Date(isoString).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function AuctionDetailSkeleton() {
  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-5 sm:gap-6 w-full min-w-0 overflow-x-clip"
      aria-busy="true"
      aria-label="Loading auction details"
    >
      <div className="h-4 w-48 max-w-full rounded skeleton-shimmer" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start w-full min-w-0">
        <div className="lg:col-span-7 flex flex-col gap-5 sm:gap-6 w-full min-w-0">
          <div className="aspect-[4/3] w-full rounded-2xl border border-outline-variant skeleton-shimmer" />
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 sm:p-6 flex flex-col gap-3">
            <div className="h-5 w-40 rounded skeleton-shimmer" />
            <div className="h-4 w-full rounded skeleton-shimmer" />
            <div className="h-4 w-4/5 rounded skeleton-shimmer" />
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 sm:p-6 flex flex-col gap-3">
            <div className="h-5 w-32 rounded skeleton-shimmer" />
            <div className="h-10 w-full rounded skeleton-shimmer" />
            <div className="h-10 w-full rounded skeleton-shimmer" />
          </div>
        </div>
        <div className="lg:col-span-5 w-full min-w-0">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 sm:p-6 flex flex-col gap-4">
            <div className="h-3 w-36 rounded skeleton-shimmer" />
            <div className="h-7 w-4/5 rounded skeleton-shimmer" />
            <div className="h-28 w-full rounded-xl skeleton-shimmer" />
            <div className="h-12 w-full rounded-xl skeleton-shimmer" />
          </div>
        </div>
      </div>
    </div>
  )
}

const BidHistorySection = memo(function BidHistorySection({ bidHistory, bidCount }) {
  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b border-outline-variant flex items-center justify-between">
        <h2 className="font-headline text-lg font-bold text-navy-deep">
          Bid History
        </h2>
        <motion.span
          key={bidCount}
          initial={{ scale: 1.15 }}
          animate={{ scale: 1 }}
          className="font-numeric text-xs font-bold bg-secondary-container text-primary px-2.5 py-1 rounded-full tabular-nums"
        >
          {bidCount} total {bidCount === 1 ? 'bid' : 'bids'}
        </motion.span>
      </div>

      {bidHistory.length > 0 ? (
        <ul className="divide-y divide-outline-variant">
          <AnimatePresence initial={false}>
            {bidHistory.map((bid, index) => (
              <motion.li
                key={bid.id}
                initial={{ opacity: 0, y: -8, backgroundColor: 'rgba(233, 162, 59, 0.25)' }}
                animate={{
                  opacity: 1,
                  y: 0,
                  backgroundColor:
                    index === 0 ? 'rgba(253, 243, 226, 0.55)' : 'rgba(255, 255, 255, 0)',
                }}
                transition={{ duration: 0.35 }}
                className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-label text-sm font-semibold text-navy-deep truncate">
                    {bid.bidder?.fullName || `Bidder #${bid.bidderId}`}
                  </span>
                  {index === 0 && (
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-accent text-navy-deep px-2 py-0.5 rounded-full shrink-0">
                      Highest
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 sm:gap-5 shrink-0">
                  <span className="text-xs text-on-surface-variant hidden sm:inline">
                    {formatBidTime(bid.createdAt)}
                  </span>
                  <span className="font-numeric text-sm font-bold text-primary tabular-nums">
                    {formatINR(bid.amount)}
                  </span>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <div className="p-8 text-center text-xs text-on-surface-variant">
          No bids yet. Be the first to place a bid!
        </div>
      )}
    </section>
  )
})

function AuctionDetailContent({ initialAuction }) {
  const user = useSelector((state) => state.auth.user)
  const token = useSelector((state) => state.auth.token)
  const { showToast } = useToast()

  const [auction, setAuction] = useState(initialAuction)
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [bidHistory, setBidHistory] = useState(() =>
    (initialAuction.bids || []).map((b) => ({
      ...b,
      amount: Number(b.amount),
    }))
  )

  const [liveBidPulseKey, setLiveBidPulseKey] = useState(0)
  const [showNewBidBadge, setShowNewBidBadge] = useState(false)
  const [socketReconnecting, setSocketReconnecting] = useState(false)
  const submittingRef = useRef(false)
  const hasConnectedOnceRef = useRef(false)

  const increment = auction.minBidIncrement
  const minNextBid =
    auction.currentHighestBid !== null
      ? auction.currentHighestBid + increment
      : auction.startingPrice

  const [bidInput, setBidInput] = useState(String(minNextBid))
  const [submitting, setSubmitting] = useState(false)
  const [bidError, setBidError] = useState('')
  const [bidSuccess, setBidSuccess] = useState('')

  const [isWatched, setIsWatched] = useState(false)
  const [watchBusy, setWatchBusy] = useState(false)

  useEffect(() => {
    if (!user) return undefined
    let isCurrent = true
    fetchMyWatchlist()
      .then((items) => {
        if (isCurrent) {
          setIsWatched(items.some((entry) => entry.auctionId === auction.id))
        }
      })
      .catch(() => {})
    return () => {
      isCurrent = false
    }
  }, [user, auction.id])

  const handleToggleWatch = async () => {
    if (!user || watchBusy) return
    try {
      setWatchBusy(true)
      if (isWatched) {
        await removeFromWatchlist(auction.id)
        setIsWatched(false)
        showToast('Removed from your watchlist.', 'watchlist')
      } else {
        await addToWatchlist(auction.id)
        setIsWatched(true)
        showToast('Saved to your watchlist!', 'watchlist')
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to update watchlist.'
      setBidError(msg)
      showToast(msg, 'error')
    } finally {
      setWatchBusy(false)
    }
  }

  const [isExpired, setIsExpired] = useState(
    () => new Date(initialAuction.endTime).getTime() <= getSyncedNow()
  )

  useEffect(() => {
    if (isExpired) return undefined
    const timerId = setInterval(() => {
      if (new Date(auction.endTime).getTime() <= getSyncedNow()) {
        setIsExpired(true)
      }
    }, 1000)
    return () => clearInterval(timerId)
  }, [auction.endTime, isExpired])

  // Real-time Socket.IO subscription with clean reconnect & silent background resync
  useEffect(() => {
    const socket = connectSocket(token)
    let isMounted = true
    let badgeTimer = null

    const triggerBidAnimation = () => {
      setLiveBidPulseKey((k) => k + 1)
      setShowNewBidBadge(true)
      if (badgeTimer) clearTimeout(badgeTimer)
      badgeTimer = setTimeout(() => setShowNewBidBadge(false), 3000)
    }

    const syncAuctionInBackground = async () => {
      try {
        const fresh = await fetchAuctionById(auction.id)
        if (!isMounted || !fresh) return
        setAuction((prev) => ({
          ...prev,
          status: fresh.status,
          displayStatus: fresh.displayStatus,
          endTime: fresh.endTime,
          currentHighestBid: fresh.currentHighestBid,
          bidCount: Number(fresh.bidCount),
          winner: fresh.winner || null,
        }))
        if (Array.isArray(fresh.bids)) {
          setBidHistory(fresh.bids.map((b) => ({ ...b, amount: Number(b.amount) })))
        }
        if (fresh.endTime && new Date(fresh.endTime).getTime() > getSyncedNow()) {
          setIsExpired(false)
        }
      } catch {
        // Keep current visible auction data if background resync fails
      }
    }

    const handleConnect = () => {
      socket.emit('join:auction', auction.id)
      setSocketReconnecting(false)
      if (hasConnectedOnceRef.current) {
        syncAuctionInBackground()
      }
      hasConnectedOnceRef.current = true
    }

    const handleDisconnect = () => {
      if (hasConnectedOnceRef.current) {
        setSocketReconnecting(true)
      }
    }

    const handleNewBid = ({ auction: updatedAuction, bid }) => {
      const nextHighest = Number(updatedAuction.currentHighestBid)
      const nextIncrement = Number(updatedAuction.minBidIncrement)
      const nextMin = nextHighest + nextIncrement

      setAuction((prev) => ({
        ...prev,
        status: updatedAuction.status,
        endTime: updatedAuction.endTime || prev.endTime,
        currentHighestBid: nextHighest,
        bidCount: Number(updatedAuction.bidCount),
      }))

      if (
        updatedAuction.endTime &&
        new Date(updatedAuction.endTime).getTime() > getSyncedNow()
      ) {
        setIsExpired(false)
      }

      setBidHistory((prev) => {
        if (prev.some((item) => item.id === bid.id)) return prev
        return [{ ...bid, amount: Number(bid.amount) }, ...prev]
      })

      setBidInput((prev) => {
        const numericPrev = Number(prev)
        return !Number.isFinite(numericPrev) || numericPrev < nextMin
          ? String(nextMin)
          : prev
      })
      triggerBidAnimation()
    }

    const handleAuctionEnded = (payload) => {
      setAuction((prev) => ({
        ...prev,
        status: payload.status || 'completed',
        winner: payload.winner || null,
        currentHighestBid:
          payload.finalBid !== null && payload.finalBid !== undefined
            ? Number(payload.finalBid)
            : prev.currentHighestBid,
      }))
      setIsExpired(true)
    }

    if (socket.connected) {
      handleConnect()
    }
    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('bid:new', handleNewBid)
    socket.on('auction:ended', handleAuctionEnded)

    return () => {
      isMounted = false
      if (badgeTimer) clearTimeout(badgeTimer)
      socket.emit('leave:auction', auction.id)
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('bid:new', handleNewBid)
      socket.off('auction:ended', handleAuctionEnded)
    }
  }, [auction.id, token])

  const badgeStatus = auction.displayStatus || auction.status
  const statusBadge = useMemo(() => <StatusBadge status={badgeStatus} />, [badgeStatus])

  const images = Array.isArray(auction.images) ? auction.images : []
  const activeImage = images[activeImageIndex]?.imageUrl || null

  const handleGalleryKeyDown = (e) => {
    if (images.length <= 1) return
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      setActiveImageIndex((prev) => (prev + 1) % images.length)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length)
    }
  }

  const isOwner = user && user.id === auction.sellerId
  const isOfficiallyCompleted = auction.status === 'completed'
  const isEnded = isOfficiallyCompleted || auction.status === 'cancelled' || isExpired
  const isUpcoming = auction.status === 'upcoming'
  const canBid = !isEnded && !isUpcoming && Boolean(user) && !isOwner

  const handlePlaceBid = async (e) => {
    e.preventDefault()
    if (submittingRef.current) return
    setBidError('')
    setBidSuccess('')

    const numericBid = Number(bidInput)
    if (!Number.isFinite(numericBid) || numericBid < minNextBid) {
      setBidError(`Your bid must be at least ${formatINR(minNextBid)}.`)
      return
    }

    try {
      submittingRef.current = true
      setSubmitting(true)
      const data = await placeBid({
        auctionId: auction.id,
        amount: numericBid,
      })

      const nextHighest = Number(data.auction.currentHighestBid)
      const nextMin = nextHighest + Number(data.auction.minBidIncrement)

      setAuction((prev) => ({
        ...prev,
        status: data.auction.status,
        endTime: data.auction.endTime || prev.endTime,
        currentHighestBid: nextHighest,
        bidCount: Number(data.auction.bidCount),
      }))

      setBidHistory((prev) =>
        prev.some((item) => item.id === data.bid.id)
          ? prev
          : [{ ...data.bid, amount: Number(data.bid.amount) }, ...prev]
      )
      setBidInput(String(nextMin))
      setLiveBidPulseKey((k) => k + 1)
      const successMsg = `Bid of ${formatINR(data.bid.amount)} placed successfully!`
      setBidSuccess(successMsg)
      showToast(successMsg, 'success')
    } catch (error) {
      const msg = error.response?.data?.message || 'Unable to place bid. Please try again.'
      setBidError(msg)
      showToast(msg, 'error')
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const presetAmounts = [minNextBid, minNextBid + increment, minNextBid + increment * 2]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-5 sm:gap-6 w-full min-w-0 overflow-x-clip">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant min-w-0">
        <Link to="/" className="hover:text-primary font-medium">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to="/auctions" className="hover:text-primary font-medium">Auctions</Link>
        <span aria-hidden="true">/</span>
        <span className="text-navy-deep font-semibold truncate">{auction.title}</span>
      </nav>

      {/* Winner Celebration (strictly shown only after official backend completion) */}
      {isOfficiallyCompleted && auction.winner && (
        <WinnerCelebration auction={auction} currentUser={user} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start w-full min-w-0">
        {/* Left 7 Columns: Magnifier Gallery, Description & Bid History */}
        <div className="lg:col-span-7 flex flex-col gap-5 sm:gap-6 w-full min-w-0">
          <section
            aria-label="Product gallery"
            onKeyDown={handleGalleryKeyDown}
            className="flex flex-col gap-3 w-full min-w-0"
          >
            <ProductImageMagnifier
              imageUrl={activeImage}
              alt={auction.title}
              badge={statusBadge}
            />

            {images.length > 1 && (
              <div
                className="grid grid-cols-4 sm:grid-cols-5 gap-3"
                role="tablist"
                aria-label="Auction thumbnails"
              >
                {images.map((img, index) => {
                  const isActive = activeImageIndex === index
                  return (
                    <button
                      key={img.id || index}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`View image ${index + 1}`}
                      onClick={() => setActiveImageIndex(index)}
                      className={`aspect-[4/3] rounded-xl border-2 bg-surface-container-low overflow-hidden cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        isActive
                          ? 'border-accent ring-2 ring-accent/30 shadow-sm scale-[1.02]'
                          : 'border-outline-variant opacity-80 hover:opacity-100 hover:border-primary/50'
                      }`}
                    >
                      <img
                        src={img.imageUrl}
                        alt={`${auction.title} thumbnail ${index + 1}`}
                        className="w-full h-full object-contain object-center p-1"
                      />
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          {/* Description */}
          <section className="w-full min-w-0 bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) p-4 sm:p-6 flex flex-col gap-4">
            <h2 className="font-headline text-lg font-bold text-navy-deep border-b border-outline-variant pb-3">
              Item Description
            </h2>
            <p className="text-sm text-on-surface leading-relaxed whitespace-pre-line">
              {auction.description}
            </p>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-outline-variant">
              <div>
                <dt className="text-xs text-on-surface-variant">Category</dt>
                <dd className="text-xs font-bold text-navy-deep mt-0.5">{auction.category}</dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Condition</dt>
                <dd className="text-xs font-bold text-navy-deep mt-0.5">{auction.itemCondition}</dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Starting Price</dt>
                <dd className="font-numeric text-xs font-bold text-navy-deep tabular-nums mt-0.5">
                  {formatINR(auction.startingPrice)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Min Increment</dt>
                <dd className="font-numeric text-xs font-bold text-accent-hover tabular-nums mt-0.5">
                  +{formatINR(increment)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Bid History (memoized so unrelated UI updates stay smooth) */}
          <BidHistorySection bidHistory={bidHistory} bidCount={auction.bidCount} />
        </div>

        {/* Right 5 Columns: Sticky Bidding Panel */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 w-full min-w-0">
          <div className="w-full min-w-0 bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-elevated) p-4 sm:p-6 flex flex-col gap-4 sm:gap-5">
            <div className="flex items-start justify-between gap-3 min-w-0">
              <div className="min-w-0">
                <span className="font-label text-[11px] font-bold text-accent-hover uppercase tracking-wider">
                  Lot #{auction.id} · {auction.category}
                </span>
                <h1 className="font-headline text-2xl font-extrabold tracking-tight text-navy-deep mt-1 leading-snug">
                  {auction.title}
                </h1>
              </div>

              {user && (
                <button
                  type="button"
                  disabled={watchBusy}
                  onClick={handleToggleWatch}
                  aria-pressed={isWatched}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                    isWatched
                      ? 'bg-accent text-navy-deep border-accent-hover'
                      : 'bg-surface border-outline-variant text-on-surface hover:border-accent'
                  }`}
                >
                  {isWatched ? (
                    <BookmarkCheck size={16} aria-hidden="true" />
                  ) : (
                    <Bookmark size={16} aria-hidden="true" />
                  )}
                  <span>{isWatched ? 'Saved' : 'Watch'}</span>
                </button>
              )}
            </div>

            {/* Live Price Highlight Card (stable mount so RollingCountdown never resets) */}
            <div className="relative overflow-hidden rounded-xl p-4 border border-outline-variant bg-surface flex flex-col gap-3">
              {liveBidPulseKey > 0 && (
                <div
                  key={`flash-${liveBidPulseKey}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 animate-bid-flash"
                />
              )}
              <div className="relative flex items-start justify-between gap-2">
                <div>
                  <span className="block text-xs font-medium text-on-surface-variant">
                    {auction.currentHighestBid !== null
                      ? `Current highest bid (${auction.bidCount})`
                      : 'Starting price (0 bids)'}
                  </span>
                  <motion.span
                    key={auction.currentHighestBid ?? auction.startingPrice}
                    initial={{ scale: 1.12, y: -2 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                    className="inline-block font-numeric text-3xl font-bold text-primary tabular-nums tracking-tight mt-0.5"
                  >
                    {formatINR(auction.currentHighestBid ?? auction.startingPrice)}
                  </motion.span>
                </div>

                <AnimatePresence>
                  {showNewBidBadge && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.75 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.75 }}
                      className="inline-flex items-center gap-1 bg-accent text-navy-deep text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shrink-0"
                    >
                      <Sparkles size={11} aria-hidden="true" />
                      New Bid!
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              {!isEnded && auction.endTime && (
                <div className="relative pt-3 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-on-surface-variant">
                    {isUpcoming ? 'Opens soon' : 'Time remaining'}
                  </span>
                  <RollingCountdown endTime={auction.endTime} size="sm" variant="urgent" />
                </div>
              )}
            </div>

            {socketReconnecting && !isEnded && (
              <div
                role="status"
                className="inline-flex items-center gap-1.5 self-start text-[11px] font-medium text-warning bg-warning-container border border-accent/40 px-2.5 py-1 rounded-full"
              >
                <WifiOff size={12} aria-hidden="true" />
                <span>Reconnecting live updates…</span>
              </div>
            )}

            {isEnded && !auction.winner && (
              <div className="bg-secondary-container/60 border border-outline-variant rounded-xl p-3.5 text-xs text-navy-deep font-medium">
                {auction.status === 'cancelled'
                  ? 'This auction was cancelled.'
                  : 'Auction ended with no winning bids.'}
              </div>
            )}

            {bidSuccess && (
              <div
                role="status"
                className="bg-success-container border border-success/30 text-on-success-container rounded-xl p-3.5 text-xs flex items-start gap-2"
              >
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>{bidSuccess}</span>
              </div>
            )}

            {bidError && (
              <div
                role="alert"
                className="bg-error-container border border-error/30 text-on-error-container rounded-xl p-3.5 text-xs flex items-start gap-2"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>{bidError}</span>
              </div>
            )}

            {!user && !isEnded && (
              <Link
                to="/login"
                state={{ from: `/auctions/${auction.id}` }}
                className="w-full inline-flex items-center justify-center gap-2 bg-accent text-navy-deep py-3 rounded-xl font-label text-sm font-bold hover:bg-accent-hover transition-colors"
              >
                <Gavel size={17} aria-hidden="true" />
                <span>Sign in to Place a Bid</span>
              </Link>
            )}

            {isOwner && !isEnded && (
              <div className="bg-surface border border-outline-variant rounded-xl p-3.5 text-xs text-on-surface-variant">
                This is your listing. Sellers cannot bid on their own auctions.
              </div>
            )}

            {canBid && (
              <form onSubmit={handlePlaceBid} className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">
                  {presetAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setBidInput(String(amt))
                        setBidError('')
                      }}
                      className="font-numeric text-xs font-bold tabular-nums px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-primary hover:border-accent hover:bg-accent-soft transition-colors cursor-pointer"
                    >
                      {formatINR(amt)}
                    </button>
                  ))}
                </div>

                <label className="flex flex-col gap-1.5 mt-1">
                  <span className="font-label text-xs font-bold text-navy-deep">
                    Your bid amount (min {formatINR(minNextBid)})
                  </span>
                  <input
                    type="number"
                    min={minNextBid}
                    step="100"
                    value={bidInput}
                    onChange={(e) => {
                      setBidInput(e.target.value)
                      setBidError('')
                    }}
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl px-3.5 py-2.5 font-numeric text-base font-bold text-navy-deep tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-accent/40"
                  />
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 bg-accent text-navy-deep py-3.5 rounded-xl font-label text-sm font-bold hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer disabled:cursor-not-allowed shadow-sm"
                >
                  <Gavel size={17} aria-hidden="true" />
                  <span>{submitting ? 'Placing Bid...' : 'Place Bid Now'}</span>
                </button>
              </form>
            )}

            <div className="pt-3 border-t border-outline-variant flex items-center justify-between text-xs">
              <span className="text-on-surface-variant inline-flex items-center gap-1.5">
                <User size={14} aria-hidden="true" />
                Listed by
              </span>
              <span className="font-bold text-navy-deep">
                {auction.seller?.fullName || 'WinBid Seller'}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Related Active Lots Strip */}
      <RelatedLotsCarousel auctionId={auction.id} />
    </div>
  )
}

function AuctionDetailPage() {
  const { id } = useParams()
  const [auction, setAuction] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isCurrent = true

    async function load() {
      try {
        setLoading(true)
        setError('')
        const data = await fetchAuctionById(id)
        if (isCurrent) setAuction(data)
      } catch (err) {
        if (isCurrent) {
          setError(err.response?.data?.message || 'Auction not found.')
        }
      } finally {
        if (isCurrent) setLoading(false)
      }
    }

    load()
    return () => {
      isCurrent = false
    }
  }, [id])

  if (loading) {
    return <AuctionDetailSkeleton />
  }

  if (error || !auction) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-(--shadow-card) p-10 text-center flex flex-col items-center gap-3">
          <HelpCircle size={38} className="text-on-surface-variant" aria-hidden="true" />
          <h1 className="font-headline text-2xl font-bold text-navy-deep">
            Auction not found
          </h1>
          <p className="text-sm text-on-surface-variant">{error}</p>
          <Link
            to="/auctions"
            className="mt-1 bg-primary text-white px-5 py-2.5 rounded-xl font-label text-sm font-bold hover:bg-navy-deep transition-colors"
          >
            Back to Browse Auctions
          </Link>
        </div>
      </div>
    )
  }

  return <AuctionDetailContent key={auction.id} initialAuction={auction} />
}

export default AuctionDetailPage
