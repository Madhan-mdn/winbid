import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import StatusBadge from '../components/StatusBadge'
import CountdownTimer from '../components/CountdownTimer'
import { fetchAuctionById } from '../services/auctionService'
import { placeBid } from '../services/bidService'
import { formatINR } from '../utils/formatCurrency'
import { connectSocket } from '../services/socket'
import {
  addToWatchlist,
  fetchMyWatchlist,
  removeFromWatchlist,
} from '../services/dashboardService'


function formatBidTime(isoString) {
  if (!isoString) return ''
  return new Date(isoString).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function AuctionDetailContent({ initialAuction }) {
  const user = useSelector((state) => state.auth.user)
  const token = useSelector((state) => state.auth.token)
  const [auction, setAuction] = useState(initialAuction)
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [bidHistory, setBidHistory] = useState(() =>
    (initialAuction.bids || []).map((b) => ({
      ...b,
      amount: Number(b.amount),
    }))
  )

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
      } else {
        await addToWatchlist(auction.id)
        setIsWatched(true)
      }
    } catch (err) {
      setBidError(err.response?.data?.message || 'Unable to update watchlist.')
    } finally {
      setWatchBusy(false)
    }
  }

  const [isExpired, setIsExpired] = useState(
    () => new Date(initialAuction.endTime).getTime() <= Date.now()
  )

  useEffect(() => {
    if (isExpired) return undefined
    const timerId = setInterval(() => {
      if (new Date(auction.endTime).getTime() <= Date.now()) {
        setIsExpired(true)
      }
    }, 1000)
    return () => clearInterval(timerId)
  }, [auction.endTime, isExpired])

  useEffect(() => {
    const socket = connectSocket(token)

    const handleNewBid = ({ auction: updatedAuction, bid }) => {
      setAuction((prev) => ({
        ...prev,
        status: updatedAuction.status,
        currentHighestBid: updatedAuction.currentHighestBid,
        bidCount: updatedAuction.bidCount,
      }))

      setBidHistory((prev) => {
        if (prev.some((item) => item.id === bid.id)) return prev
        return [bid, ...prev]
      })

      setBidInput(
        String(updatedAuction.currentHighestBid + updatedAuction.minBidIncrement)
      )
    }

    const handleAuctionEnded = (payload) => {
      setAuction((prev) => ({
        ...prev,
        status: 'completed',
        winner: payload.winner,
      }))
      setIsExpired(true)
    }

    socket.emit('join:auction', auction.id)
    socket.on('bid:new', handleNewBid)
    socket.on('auction:ended', handleAuctionEnded)

    return () => {
      socket.emit('leave:auction', auction.id)
      socket.off('bid:new', handleNewBid)
      socket.off('auction:ended', handleAuctionEnded)
    }
  }, [auction.id, token])

  const images = Array.isArray(auction.images) ? auction.images : []
  const activeImage = images[activeImageIndex]?.imageUrl || null

  const isOwner = user && user.id === auction.sellerId
  const isEnded =
    auction.status === 'completed' ||
    auction.status === 'cancelled' ||
    isExpired
  const isUpcoming = auction.status === 'upcoming'
  const canBid = !isEnded && !isUpcoming && Boolean(user) && !isOwner

  const handlePlaceBid = async (e) => {
    e.preventDefault()
    setBidError('')
    setBidSuccess('')

    const numericBid = Number(bidInput)
    if (!Number.isFinite(numericBid) || numericBid < minNextBid) {
      setBidError(`Your bid must be at least ${formatINR(minNextBid)}.`)
      return
    }

    try {
      setSubmitting(true)
      const data = await placeBid({
        auctionId: auction.id,
        amount: numericBid,
      })

      setAuction((prev) => ({
        ...prev,
        status: data.auction.status,
        currentHighestBid: data.auction.currentHighestBid,
        bidCount: data.auction.bidCount,
      }))

      setBidHistory((prev) =>
        prev.some((item) => item.id === data.bid.id) ? prev : [data.bid, ...prev]
      )
      setBidInput(String(data.auction.currentHighestBid + data.auction.minBidIncrement))
      setBidSuccess(`Bid of ${formatINR(data.bid.amount)} placed successfully!`)
    } catch (error) {
      setBidError(
        error.response?.data?.message || 'Unable to place bid. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const presetAmounts = [minNextBid, minNextBid + increment, minNextBid + increment * 2]

  return (
    <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
        <Link to="/" className="hover:text-on-surface">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to="/auctions" className="hover:text-on-surface">Browse Auctions</Link>
        <span aria-hidden="true">/</span>
        <span className="text-on-surface font-semibold truncate">{auction.title}</span>
      </nav>

      <div className="grid grid-cols-12 gap-gutter-xl items-start">
        {/* Left 7 Columns: Gallery, Description & Bid History */}
        <div className="col-span-12 lg:col-span-7 flex flex-col gap-gutter-lg">
          <section className="flex flex-col gap-gutter-md">
            <div className="relative aspect-4/3 bg-surface-container-low border border-outline-variant rounded-md flex items-center justify-center overflow-hidden">
              {activeImage ? (
                <img
                  src={activeImage}
                  alt={auction.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-on-surface-variant">
                  <span className="material-symbols-outlined text-[48px]" aria-hidden="true">
                    image
                  </span>
                  <span className="text-xs">No product photos uploaded</span>
                </div>
              )}
              <div className="absolute top-4 left-4">
                <StatusBadge status={auction.displayStatus || auction.status} />
              </div>
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-gutter-sm">
                {images.map((img, index) => (
                  <button
                    key={img.id || index}
                    type="button"
                    onClick={() => setActiveImageIndex(index)}
                    className={`aspect-4/3 rounded border overflow-hidden cursor-pointer transition-colors ${
                      activeImageIndex === index
                        ? 'border-primary ring-1 ring-primary'
                        : 'border-outline-variant hover:border-outline'
                    }`}
                  >
                    <img
                      src={img.imageUrl}
                      alt={`${auction.title} thumbnail ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Description */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-lg font-semibold text-on-surface border-b border-outline-variant pb-gutter-sm">
              Item Description
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-line">
              {auction.description}
            </p>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md pt-gutter-md border-t border-outline-variant">
              <div>
                <dt className="text-xs text-on-surface-variant">Category</dt>
                <dd className="text-xs font-semibold text-on-surface mt-0.5">{auction.category}</dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Condition</dt>
                <dd className="text-xs font-semibold text-on-surface mt-0.5">{auction.itemCondition}</dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Starting Price</dt>
                <dd className="font-mono text-xs font-medium text-on-surface tabular-nums mt-0.5">
                  {formatINR(auction.startingPrice)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-on-surface-variant">Min Increment</dt>
                <dd className="font-mono text-xs font-medium text-primary tabular-nums mt-0.5">
                  +{formatINR(increment)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Bid History */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
            <div className="p-gutter-lg border-b border-outline-variant flex items-center justify-between">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Bid History
              </h2>
              <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                {auction.bidCount} total {auction.bidCount === 1 ? 'bid' : 'bids'}
              </span>
            </div>

            {bidHistory.length > 0 ? (
              <ul className="divide-y divide-outline-variant">
                {bidHistory.map((bid, index) => (
                  <li
                    key={bid.id}
                    className={`px-gutter-lg py-3 flex items-center justify-between gap-gutter-md ${
                      index === 0 ? 'bg-success-container/30' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-label text-sm font-semibold text-on-surface truncate">
                        {bid.bidder?.fullName || `Bidder #${bid.bidderId}`}
                      </span>
                      {index === 0 && (
                        <span className="text-[11px] font-semibold bg-success-container text-on-success-container px-2 py-0.5 rounded-full">
                          Highest
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-gutter-lg shrink-0">
                      <span className="text-xs text-on-surface-variant">
                        {formatBidTime(bid.createdAt)}
                      </span>
                      <span className="font-mono text-sm font-medium text-on-surface tabular-nums">
                        {formatINR(bid.amount)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-gutter-lg text-center text-xs text-on-surface-variant">
                No bids yet. Be the first to place a bid!
              </div>
            )}
          </section>
        </div>

        {/* Right 5 Columns: Sticky Bidding Panel */}
        <aside className="col-span-12 lg:col-span-5 lg:sticky lg:top-28">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-start justify-between gap-gutter-sm">
                <div>
                  <span className="font-label text-xs font-semibold text-primary uppercase tracking-wider">
                    Lot #{auction.id} · {auction.category}
                  </span>
                  <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface mt-1">
                    {auction.title}
                  </h1>
                </div>

                {user && (
                  <button
                    type="button"
                    disabled={watchBusy}
                    onClick={handleToggleWatch}
                    aria-pressed={isWatched}
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-2 rounded border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                      isWatched
                        ? 'bg-secondary-container border-primary text-primary'
                        : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:border-outline'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {isWatched ? 'bookmark_added' : 'bookmark_add'}
                    </span>
                    <span>{isWatched ? 'Saved' : 'Watch'}</span>
                  </button>
                )}
              </div>

            <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-md flex items-end justify-between gap-gutter-md">
              <div>
                <span className="block text-xs text-on-surface-variant">
                  {auction.currentHighestBid !== null
                    ? `Current highest bid (${auction.bidCount})`
                    : 'Starting price (0 bids)'}
                </span>
                <span className="font-mono text-2xl font-medium text-primary tabular-nums">
                  {formatINR(auction.currentHighestBid ?? auction.startingPrice)}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-xs text-on-surface-variant">
                  {isEnded ? 'Status' : isUpcoming ? 'Opens soon' : 'Time remaining'}
                </span>
                {isEnded ? (
                  <span className="font-mono text-xs font-medium text-on-surface-variant">
                    Ended
                  </span>
                ) : (
                  <CountdownTimer
                    endTime={auction.endTime}
                    className={
                      auction.displayStatus === 'ending_soon'
                        ? 'text-warning text-sm'
                        : 'text-primary text-sm'
                    }
                  />
                )}
              </div>
            </div>

            {isEnded && (
              <div className="bg-secondary-container/40 border border-outline-variant rounded p-3 text-xs text-on-surface">
                {auction.winner
                  ? `Auction ended — Winner: ${auction.winner.fullName}`
                  : auction.status === 'cancelled'
                    ? 'This auction was cancelled.'
                    : 'Auction ended with no winning bids.'}
              </div>
            )}

            {bidSuccess && (
              <div
                role="status"
                className="bg-success-container border border-primary/30 text-on-success-container rounded p-3 text-xs flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <span>{bidSuccess}</span>
              </div>
            )}

            {bidError && (
              <div
                role="alert"
                className="bg-error-container border border-error/30 text-on-error-container rounded p-3 text-xs flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                  error
                </span>
                <span>{bidError}</span>
              </div>
            )}

            {!user && !isEnded && (
              <Link
                to="/login"
                state={{ from: `/auctions/${auction.id}` }}
                className="w-full inline-flex items-center justify-center bg-primary text-on-primary py-3 rounded font-label text-sm font-semibold hover:bg-primary-container transition-colors"
              >
                Sign in to Place a Bid
              </Link>
            )}

            {isOwner && !isEnded && (
              <div className="bg-surface-container-low border border-outline-variant rounded p-3 text-xs text-on-surface-variant">
                This is your listing. Sellers cannot bid on their own auctions.
              </div>
            )}

            {canBid && (
              <form onSubmit={handlePlaceBid} className="flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap gap-2">
                  {presetAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setBidInput(String(amt))
                        setBidError('')
                      }}
                      className="font-mono text-xs font-medium tabular-nums px-2.5 py-1.5 rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary hover:text-primary transition-colors cursor-pointer"
                    >
                      {formatINR(amt)}
                    </button>
                  ))}
                </div>

                <label className="flex flex-col gap-1.5 mt-1">
                  <span className="font-label text-xs font-semibold text-on-surface">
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
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded px-3 py-2.5 font-mono text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary py-3 rounded font-label text-sm font-semibold hover:bg-primary-container disabled:opacity-60 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    gavel
                  </span>
                  <span>{submitting ? 'Placing Bid...' : 'Place Bid'}</span>
                </button>
              </form>
            )}

            <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between text-xs">
              <span className="text-on-surface-variant">Listed by</span>
              <span className="font-semibold text-on-surface">
                {auction.seller?.fullName || 'WinBid Seller'}
              </span>
            </div>
          </div>
        </aside>
      </div>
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
    return (
      <div className="max-w-7xl mx-auto px-gutter-md py-section-sm text-center font-mono text-xs text-on-surface-variant">
        Loading auction details...
      </div>
    )
  }

  if (error || !auction) {
    return (
      <div className="max-w-3xl mx-auto px-gutter-md py-section-sm">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-on-surface-variant text-[36px]" aria-hidden="true">
            help_outline
          </span>
          <h1 className="font-headline text-2xl font-semibold text-on-surface">
            Auction not found
          </h1>
          <p className="text-sm text-on-surface-variant">{error}</p>
          <Link
            to="/auctions"
            className="bg-primary text-on-primary px-gutter-md py-2 rounded font-label text-sm font-semibold hover:bg-primary-container transition-colors"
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