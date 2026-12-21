import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Bookmark, Clock, Flame, Gavel, Image as ImageIcon, User } from 'lucide-react'
import { motion } from 'motion/react'
import StatusBadge from './StatusBadge'
import RollingCountdown from './RollingCountdown'
import { formatINR } from '../utils/formatCurrency'
import { getSyncedNow } from '../utils/serverClock'
import { addToWatchlist, removeFromWatchlist } from '../services/dashboardService'
import { useToast } from '../context/ToastContext'

function getRemainingSeconds(endTime) {
  if (!endTime) return 0
  return Math.max(0, Math.floor((new Date(endTime).getTime() - getSyncedNow()) / 1000))
}

function getUrgencyTier(status, remainingSec) {
  if (status === 'completed' || status === 'cancelled' || status === 'upcoming') return 'none'
  if (remainingSec <= 0) return 'ended'
  if (remainingSec < 600) return 'critical' // Under 10 minutes
  if (remainingSec < 7200) return 'ending_soon' // Under 2 hours
  return 'normal'
}

function AuctionCard({
  auction,
  isPreview = false,
  variant = 'default',
  badgeOverride = null,
  isWatchedInitial = false,
  onWatchlistChange = null,
}) {
  const user = useSelector((state) => state.auth.user)
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [isWatched, setIsWatched] = useState(isWatchedInitial)
  const [prevInitial, setPrevInitial] = useState(isWatchedInitial)
  const [watchBusy, setWatchBusy] = useState(false)

  if (isWatchedInitial !== prevInitial) {
    setPrevInitial(isWatchedInitial)
    setIsWatched(isWatchedInitial)
  }

  const {
    id,
    title,
    description,
    category,
    itemCondition,
    imageUrl,
    status = 'active',
    displayStatus = null,
    badgeLabel = null,
    currentHighestBid,
    startingPrice = 0,
    minBidIncrement = 0,
    bidCount = 0,
    endTime,
    seller,
  } = auction

  const effectiveStatus = displayStatus || status
  const [remainingSec, setRemainingSec] = useState(() => getRemainingSeconds(endTime))

  useEffect(() => {
    if (isPreview || !endTime || effectiveStatus === 'completed' || effectiveStatus === 'cancelled') {
      return undefined
    }
    const idTimer = setInterval(() => {
      setRemainingSec(getRemainingSeconds(endTime))
    }, 15000)
    return () => clearInterval(idTimer)
  }, [endTime, isPreview, effectiveStatus])

  const tier = getUrgencyTier(effectiveStatus, remainingSec)
  const isCritical = tier === 'critical'
  const isEndingSoon = tier === 'ending_soon' || variant === 'ending_soon'
  const isEnded =
    effectiveStatus === 'completed' || effectiveStatus === 'cancelled' || tier === 'ended'
  const isUpcoming = effectiveStatus === 'upcoming'
  const hasBids = currentHighestBid !== null && currentHighestBid !== undefined
  const displayedPrice = hasBids ? currentHighestBid : startingPrice

  const finalBadgeStatus = isCritical
    ? 'outbid'
    : isEndingSoon && !isEnded
      ? 'ending_soon'
      : effectiveStatus

  const finalBadgeLabel =
    badgeOverride ||
    (isCritical
      ? 'Ending in Minutes'
      : isEndingSoon && !isEnded
        ? 'Ending Soon'
        : badgeLabel)

  const handleToggleWatch = async (e) => {
    e.preventDefault()
    e.stopPropagation()

    if (!user) {
      showToast('Sign in to save auctions to your watchlist.', 'info')
      navigate('/login')
      return
    }

    if (watchBusy || isPreview) return
    try {
      setWatchBusy(true)
      if (isWatched) {
        await removeFromWatchlist(id)
        setIsWatched(false)
        showToast('Removed from your watchlist.', 'watchlist')
        if (onWatchlistChange) onWatchlistChange(id, false)
      } else {
        await addToWatchlist(id)
        setIsWatched(true)
        showToast('Saved to your watchlist!', 'watchlist')
        if (onWatchlistChange) onWatchlistChange(id, true)
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update watchlist.', 'error')
    } finally {
      setWatchBusy(false)
    }
  }

  const cardBorderClass = isCritical
    ? 'border-2 border-error/70 ring-2 ring-error/15'
    : isEndingSoon && !isEnded
      ? 'border-2 border-accent/80 ring-1 ring-accent/25'
      : 'border border-outline-variant [@media(hover:hover)]:hover:border-primary/35'

  const ctaClass = isCritical
    ? 'bg-error text-white hover:bg-[#991b1b]'
    : isEndingSoon && !isEnded
      ? 'bg-accent text-navy-deep hover:bg-accent-hover'
      : isEnded
        ? 'bg-surface-container-low border border-outline-variant text-on-surface hover:bg-surface-container'
        : 'bg-primary text-white hover:bg-navy-deep'

  return (
    <article
      className={`group w-full max-w-full min-w-0 h-full bg-surface-container-lowest rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-(--shadow-card) [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:shadow-(--shadow-card-hover) ${cardBorderClass}`}
    >
      {/* Top Urgency Accent Strip */}
      {(isCritical || (isEndingSoon && !isEnded)) && (
        <div
          aria-hidden="true"
          className={`h-1 w-full ${
            isCritical
              ? 'bg-gradient-to-r from-error via-orange-500 to-error'
              : 'bg-gradient-to-r from-accent-hover via-accent to-amber-300'
          }`}
        />
      )}

      <div>
        {/* Clickable Image (compact 16:10 on mobile, 4:3 on tablet/desktop) */}
        <div className="relative aspect-[16/10] sm:aspect-[4/3] bg-surface-container-low border-b border-outline-variant overflow-hidden">
          {isPreview ? (
            imageUrl ? (
              <img
                src={imageUrl}
                alt={title || 'Auction item preview'}
                className="w-full h-full object-contain object-center p-2"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-on-surface-variant">
                <ImageIcon size={32} aria-hidden="true" />
                <span className="text-xs">No image uploaded</span>
              </div>
            )
          ) : (
            <Link to={`/auctions/${id}`} className="block w-full h-full">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={title || 'Auction item preview'}
                  loading="lazy"
                  className="w-full h-full object-contain object-center p-2 transition-transform duration-500 [@media(hover:hover)]:group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-on-surface-variant">
                  <ImageIcon size={32} aria-hidden="true" />
                  <span className="text-xs">No image uploaded</span>
                </div>
              )}
            </Link>
          )}

          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-navy-deep/35 to-transparent"
            aria-hidden="true"
          />

          <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3">
            <StatusBadge status={finalBadgeStatus} label={finalBadgeLabel} />
          </div>

          {!isPreview && (
            <motion.button
              type="button"
              disabled={watchBusy}
              whileTap={{ scale: 0.84 }}
              whileHover={{ scale: 1.06 }}
              onClick={handleToggleWatch}
              aria-label={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
              aria-pressed={isWatched}
              title={isWatched ? 'Saved' : 'Save to Watchlist'}
              className={`absolute top-2.5 right-2.5 sm:top-3 sm:right-3 w-7 h-7 sm:w-8 sm:h-8 rounded-full border shadow-sm flex items-center justify-center transition-colors cursor-pointer disabled:opacity-60 ${
                isWatched
                  ? 'bg-accent text-navy-deep border-accent-hover'
                  : 'bg-white/95 text-navy-deep border-outline-variant hover:bg-accent-soft hover:border-accent'
              }`}
            >
              <Bookmark
                size={14}
                fill={isWatched ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </motion.button>
          )}
        </div>

        {/* Item Meta */}
        <div className="p-3 sm:p-4 flex flex-col gap-1 sm:gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-[10px] sm:text-[11px] font-bold text-on-surface-variant uppercase tracking-wider truncate">
              {category || 'Category'}
            </span>
            <span className="text-[10px] sm:text-[11px] font-medium text-primary bg-secondary-container px-1.5 sm:px-2 py-0.5 rounded-full shrink-0">
              {itemCondition || 'Standard'}
            </span>
          </div>

          <h3 className="font-headline text-[13.5px] sm:text-[15px] font-bold text-navy-deep leading-snug line-clamp-2 min-h-[2.45em] sm:min-h-[2.6em]">
            {isPreview ? (
              title || 'Untitled Auction Item'
            ) : (
              <Link
                to={`/auctions/${id}`}
                className="hover:text-accent-hover transition-colors"
              >
                {title || 'Untitled Auction Item'}
              </Link>
            )}
          </h3>

          {!isPreview && seller?.fullName && (
            <p className="inline-flex items-center gap-1 text-[11px] sm:text-xs text-on-surface-variant truncate">
              <User size={12} aria-hidden="true" />
              <span className="truncate">{seller.fullName}</span>
            </p>
          )}

          {!isPreview && description && !isEndingSoon && !isCritical && (
            <p className="hidden sm:line-clamp-2 text-xs text-on-surface-variant leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>

      {/* Pricing, Rolling Countdown & CTA */}
      <div className="p-3 pt-0 sm:p-4 sm:pt-0 flex flex-col gap-2 sm:gap-3">
        {/* Rolling Countdown Bar for ALL Active Auctions */}
        {!isPreview && !isEnded && !isUpcoming && endTime && (
          <div
            className={`rounded-lg px-2 py-1 sm:px-2.5 sm:py-1.5 flex items-center justify-between gap-1.5 sm:gap-2 min-w-0 ${
              isCritical
                ? 'bg-error/10 border border-error/30'
                : isEndingSoon
                  ? 'bg-accent-soft border border-accent/50'
                  : 'bg-surface border border-outline-variant'
            }`}
          >
            <span
              className={`inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                isCritical
                  ? 'text-error'
                  : isEndingSoon
                    ? 'text-accent-hover'
                    : 'text-on-surface-variant'
              }`}
            >
              {isCritical || isEndingSoon ? (
                <Flame size={11} aria-hidden="true" />
              ) : (
                <Clock size={11} aria-hidden="true" />
              )}
              {isCritical ? 'Final' : isEndingSoon ? 'Closing' : 'Time Left'}
            </span>
            <RollingCountdown
              endTime={endTime}
              size="sm"
              variant={isCritical || isEndingSoon ? 'urgent' : 'default'}
            />
          </div>
        )}

        <div className="pt-2 sm:pt-3 border-t border-outline-variant flex items-end justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <span className="block font-label text-[10px] sm:text-[11px] text-on-surface-variant truncate">
              {hasBids
                ? `Current bid · ${bidCount} ${bidCount === 1 ? 'bid' : 'bids'}`
                : 'Starting bid'}
            </span>
            <motion.span
              key={displayedPrice}
              initial={{ scale: 1.08, color: '#D48D24' }}
              animate={{ scale: 1, color: '#142D4E' }}
              transition={{ duration: 0.4 }}
              className="inline-block font-numeric text-base sm:text-lg font-bold tabular-nums tracking-tight"
            >
              {formatINR(displayedPrice)}
            </motion.span>
          </div>

          <div className="text-right shrink-0">
            {isPreview ? (
              <>
                <span className="block font-label text-[10px] sm:text-[11px] text-on-surface-variant">
                  Increment
                </span>
                <span className="font-numeric text-[11px] sm:text-xs font-bold text-accent-hover tabular-nums">
                  +{formatINR(minBidIncrement)}
                </span>
              </>
            ) : isEnded ? (
              <span className="font-numeric text-[11px] sm:text-xs font-semibold text-on-surface-variant">
                {effectiveStatus === 'cancelled' ? 'Cancelled' : 'Ended'}
              </span>
            ) : isUpcoming ? (
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-primary bg-secondary-container px-2 py-0.5 rounded-full">
                <Clock size={11} aria-hidden="true" />
                Upcoming
              </span>
            ) : (
              <span className="font-numeric text-[10px] sm:text-[11px] font-semibold text-on-surface-variant">
                +{formatINR(minBidIncrement)} step
              </span>
            )}
          </div>
        </div>

        {!isPreview && (
          <Link
            to={`/auctions/${id}`}
            className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 sm:py-2.5 sm:px-4 rounded-lg font-label text-[11px] sm:text-xs font-bold transition-colors ${ctaClass}`}
          >
            <Gavel size={13} aria-hidden="true" />
            <span>
              {isEnded
                ? 'View Result'
                : isUpcoming
                  ? 'Preview Lot'
                  : 'Bid Now'}
            </span>
          </Link>
        )}
      </div>
    </article>
  )
}

export default AuctionCard
