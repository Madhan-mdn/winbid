import { Link } from 'react-router-dom'
import StatusBadge from './StatusBadge'
import CountdownTimer from './CountdownTimer'
import { formatINR } from '../utils/formatCurrency'

function AuctionCard({ auction, isPreview = false }) {
  const {
    id,
    title,
    description,
    category,
    itemCondition,
    imageUrl,
    status = 'active',
    badgeLabel = null,
    currentHighestBid,
    startingPrice = 0,
    minBidIncrement = 0,
    bidCount = 0,
    endTime,
  } = auction

  const hasBids = currentHighestBid !== null && currentHighestBid !== undefined
  const displayedPrice = hasBids ? currentHighestBid : startingPrice
  const priceLabel = hasBids
    ? `Current bid · ${bidCount} ${bidCount === 1 ? 'bid' : 'bids'}`
    : 'Starting bid'

  const isEndingSoon = status === 'ending_soon'

  return (
    <article className="h-full bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden flex flex-col justify-between transition-colors hover:border-outline">
      <div>
        {/* 4:3 Image Area */}
        <div className="relative aspect-[4/3] bg-surface-container-low border-b border-outline-variant overflow-hidden">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title || 'Auction item preview'}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-on-surface-variant">
              <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                image
              </span>
              <span className="text-xs">No image uploaded</span>
            </div>
          )}

          <div className="absolute top-3 left-3">
            <StatusBadge status={status} label={badgeLabel} />
          </div>
        </div>

        {/* Item Meta & Copy */}
        <div className="p-gutter-md flex flex-col gap-1.5">
          <span className="font-label text-xs font-semibold text-on-surface-variant uppercase tracking-wider truncate">
            {category || 'Category'} · {itemCondition || 'Condition'}
          </span>

          <h3 className="font-title text-base font-semibold text-on-surface leading-snug">
            {title || 'Untitled Auction Item'}
          </h3>

          {!isPreview && description && (
            <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-2">
              {description}
            </p>
          )}
        </div>
      </div>

      {/* Pricing & Footer Action */}
      <div className="p-gutter-md pt-0 flex flex-col gap-gutter-md">
        <div className="pt-gutter-sm border-t border-outline-variant flex items-end justify-between gap-gutter-sm">
          <div>
            <span className="block font-label text-xs text-on-surface-variant">
              {priceLabel}
            </span>
            <span className="font-mono text-sm font-medium text-on-surface tabular-nums">
              {formatINR(displayedPrice)}
            </span>
          </div>

          <div className="text-right">
            {isPreview ? (
              <>
                <span className="block font-label text-xs text-on-surface-variant">
                  Increment
                </span>
                <span className="font-mono text-xs font-medium text-primary tabular-nums">
                  +{formatINR(minBidIncrement)}
                </span>
              </>
            ) : endTime ? (
              <>
                <span className="block font-label text-xs text-on-surface-variant">
                  {status === 'upcoming' ? 'Opens soon' : 'Ends in'}
                </span>
                <CountdownTimer
                  endTime={endTime}
                  className={isEndingSoon ? 'text-warning' : 'text-primary'}
                />
              </>
            ) : null}
          </div>
        </div>

        {!isPreview && (
          <Link
            to={`/auctions/${id}`}
            className="w-full inline-flex items-center justify-center bg-surface-container-low border border-outline-variant text-on-surface py-2 px-gutter-md rounded font-label text-xs font-semibold hover:bg-primary hover:text-on-primary hover:border-primary transition-colors"
          >
            {status === 'upcoming' ? 'Preview Lot' : 'View Auction'}
          </Link>
        )}
      </div>
    </article>
  )
}

export default AuctionCard