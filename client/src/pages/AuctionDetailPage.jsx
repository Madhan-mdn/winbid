import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import CountdownTimer from '../components/CountdownTimer'
import { formatINR } from '../utils/formatCurrency'
import { ALL_AUCTIONS } from '../utils/sampleAuctions'

const GALLERY_SLOTS = [
  { id: 0, label: 'Primary View', icon: 'image' },
  { id: 1, label: 'Side Angle', icon: 'photo_camera' },
  { id: 2, label: 'Serial / Detail', icon: 'zoom_in' },
]

function buildInitialBids(auction) {
  const current = auction.currentHighestBid
  if (current === null || current === undefined) return []

  const step = auction.minBidIncrement || 1000
  const names = ['Rohan M.', 'Meera S.', 'Vikram K.', 'Ananya P.']

  return [
    { id: 1, bidder: names[0], amount: current, timeLabel: '2m ago' },
    { id: 2, bidder: names[1], amount: Math.max(auction.startingPrice, current - step), timeLabel: '18m ago' },
    { id: 3, bidder: names[2], amount: Math.max(auction.startingPrice, current - step * 2), timeLabel: '1h ago' },
  ].filter(
    (bid, idx, arr) => idx === arr.findIndex((other) => other.amount === bid.amount)
  )
}

function AuctionDetailContent({ auction }) {
  const [activeSlot, setActiveSlot] = useState(0)
  const [isWatched, setIsWatched] = useState(false)
  const [currentBid, setCurrentBid] = useState(auction.currentHighestBid)
  const [bidCount, setBidCount] = useState(auction.bidCount || 0)
  const [bidHistory, setBidHistory] = useState(() => buildInitialBids(auction))

  const increment = auction.minBidIncrement || 1000
  const minNextBid =
    currentBid === null || currentBid === undefined
      ? auction.startingPrice
      : currentBid + increment

  const [bidInput, setBidInput] = useState(String(minNextBid))
  const [bidError, setBidError] = useState('')
  const [bidSuccess, setBidSuccess] = useState('')

  const canBid = auction.status === 'live' || auction.status === 'ending_soon'

  const handlePlaceBid = (e) => {
    e.preventDefault()
    setBidError('')
    setBidSuccess('')

    if (!canBid) {
      setBidError('Bidding is not open for this auction.')
      return
    }

    const numericBid = Number(bidInput)
    if (!Number.isFinite(numericBid) || numericBid < minNextBid) {
      setBidError(`Your bid must be at least ${formatINR(minNextBid)}.`)
      return
    }

    setCurrentBid(numericBid)
    setBidCount((prev) => prev + 1)
    setBidHistory((prev) => [
      { id: Date.now(), bidder: 'You (Preview)', amount: numericBid, timeLabel: 'Just now' },
      ...prev,
    ])

    const nextMinimum = numericBid + increment
    setBidInput(String(nextMinimum))
    setBidSuccess(
      `Bid of ${formatINR(numericBid)} simulated! Phase 7 will save this safely inside a MySQL transaction.`
    )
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

      {/* Main 12-Column Detail Layout */}
      <div className="grid grid-cols-12 gap-gutter-xl items-start">
        {/* Left 7 Columns: Gallery & Specifications */}
        <div className="col-span-12 lg:col-span-7 flex flex-col gap-gutter-lg">
          {/* Gallery */}
          <section className="flex flex-col gap-gutter-md">
            <div className="relative aspect-[4/3] bg-surface-container-low border border-outline-variant rounded-md flex flex-col items-center justify-center gap-2 text-on-surface-variant overflow-hidden">
              <span className="material-symbols-outlined text-[48px]" aria-hidden="true">
                {GALLERY_SLOTS[activeSlot].icon}
              </span>
              <span className="text-xs font-medium">
                {GALLERY_SLOTS[activeSlot].label} placeholder (Cloudinary photo in Phase 6)
              </span>
              <div className="absolute top-4 left-4">
                <StatusBadge status={auction.status} label={auction.badgeLabel} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-gutter-md">
              {GALLERY_SLOTS.map((slot) => {
                const isSelected = activeSlot === slot.id
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setActiveSlot(slot.id)}
                    className={`aspect-[4/3] rounded border bg-surface-container-low flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-primary ring-1 ring-primary text-primary'
                        : 'border-outline-variant text-on-surface-variant hover:border-outline'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      {slot.icon}
                    </span>
                    <span className="text-[11px] font-semibold">{slot.label}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Description & Terms */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-lg font-semibold text-on-surface border-b border-outline-variant pb-gutter-sm">
              Item Description
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {auction.description || 'Detailed condition report and accessories listed by the seller.'}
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
                {bidCount} total {bidCount === 1 ? 'bid' : 'bids'}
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
                        {bid.bidder}
                      </span>
                      {index === 0 && (
                        <span className="text-[11px] font-semibold bg-success-container text-on-success-container px-2 py-0.5 rounded-full">
                          Highest
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-gutter-lg shrink-0">
                      <span className="text-xs text-on-surface-variant">{bid.timeLabel}</span>
                      <span className="font-mono text-sm font-medium text-on-surface tabular-nums">
                        {formatINR(bid.amount)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-gutter-lg text-center text-xs text-on-surface-variant">
                No bids yet. Be the first to bid when this auction opens!
              </div>
            )}
          </section>
        </div>

        {/* Right 5 Columns: Sticky Bidding Panel */}
        <aside className="col-span-12 lg:col-span-5 lg:sticky lg:top-28 flex flex-col gap-gutter-md">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div>
                <span className="font-label text-xs font-semibold text-primary uppercase tracking-wider">
                  Lot #000{auction.id} · {auction.category}
                </span>
                <h1 className="font-headline text-2xl font-semibold tracking-tight text-on-surface mt-1">
                  {auction.title}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setIsWatched((prev) => !prev)}
                aria-pressed={isWatched}
                aria-label={isWatched ? 'Remove from watchlist' : 'Add to watchlist'}
                className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-2 rounded border text-xs font-semibold transition-colors cursor-pointer ${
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
            </div>

            {/* Price & Countdown Summary */}
            <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-md flex items-end justify-between gap-gutter-md">
              <div>
                <span className="block text-xs text-on-surface-variant">
                  {currentBid !== null && currentBid !== undefined
                    ? `Current highest bid (${bidCount} bids)`
                    : 'Starting price (0 bids)'}
                </span>
                <span className="font-mono text-2xl font-medium text-primary tabular-nums">
                  {formatINR(currentBid ?? auction.startingPrice)}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-xs text-on-surface-variant">
                  {auction.status === 'upcoming' ? 'Opens soon' : 'Time remaining'}
                </span>
                <CountdownTimer
                  endTime={auction.endTime}
                  className={auction.status === 'ending_soon' ? 'text-warning text-sm' : 'text-primary text-sm'}
                />
              </div>
            </div>

            {/* Bid Feedback Alerts */}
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

            {/* Bid Placement Form */}
            <form onSubmit={handlePlaceBid} className="flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap gap-2">
                {presetAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    disabled={!canBid}
                    onClick={() => {
                      setBidInput(String(amt))
                      setBidError('')
                    }}
                    className="font-mono text-xs font-medium tabular-nums px-2.5 py-1.5 rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary hover:text-primary disabled:opacity-50 transition-colors cursor-pointer disabled:cursor-not-allowed"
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
                  disabled={!canBid}
                  value={bidInput}
                  onChange={(e) => {
                    setBidInput(e.target.value)
                    setBidError('')
                  }}
                  className="w-full bg-surface-container-lowest border border-outline-variant rounded px-3 py-2.5 font-mono text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:bg-surface-container"
                />
              </label>

              <button
                type="submit"
                disabled={!canBid}
                className="w-full inline-flex items-center justify-center gap-2 bg-primary text-on-primary py-3 rounded font-label text-sm font-semibold hover:bg-primary-container disabled:bg-surface-container-high disabled:text-on-surface-variant transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  gavel
                </span>
                <span>{canBid ? `Place Bid` : 'Auction Not Open Yet'}</span>
              </button>
            </form>

            {/* Seller Strip */}
            <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between text-xs">
              <span className="text-on-surface-variant">Listed by</span>
              <span className="font-semibold text-on-surface">Aarav Kulkarni</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function AuctionDetailPage() {
  const { id } = useParams()
  const auction = ALL_AUCTIONS.find((item) => String(item.id) === String(id))

  if (!auction) {
    return (
      <div className="max-w-3xl mx-auto px-gutter-md lg:px-gutter-lg py-section-sm">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-on-surface-variant text-[36px]" aria-hidden="true">
            help_outline
          </span>
          <h1 className="font-headline text-2xl font-semibold text-on-surface">
            Auction not found
          </h1>
          <p className="text-sm text-on-surface-variant">
            This listing may have been removed or the URL is incorrect.
          </p>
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

  return <AuctionDetailContent key={auction.id} auction={auction} />
}

export default AuctionDetailPage