import { useState } from 'react'
import { Link } from 'react-router-dom'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import CountdownTimer from '../components/CountdownTimer'
import { formatINR } from '../utils/formatCurrency'
import { ALL_AUCTIONS } from '../utils/sampleAuctions'

const INITIAL_ACTIVE_BIDS = [
  {
    auction: ALL_AUCTIONS[1],
    yourBid: 138500,
    highestBid: 138500,
    status: 'leading',
  },
  {
    auction: ALL_AUCTIONS[4],
    yourBid: 94000,
    highestBid: 96500,
    status: 'outbid',
  },
  {
    auction: ALL_AUCTIONS[0],
    yourBid: 185000,
    highestBid: 185000,
    status: 'leading',
  },
]

const INITIAL_WATCHLIST = [ALL_AUCTIONS[2], ALL_AUCTIONS[5], ALL_AUCTIONS[8]]

const WON_AUCTIONS = [
  {
    id: 101,
    title: 'Blue Note Vinyl Pressings — Lot of 6',
    seller: 'Rohan Mehta',
    winningBid: 18500,
    endedLabel: '14 Dec 2026',
  },
  {
    id: 102,
    title: '1972 Manual-Wind Dress Watch — 36mm',
    seller: 'Vikram Sethi',
    winningBid: 89000,
    endedLabel: '02 Dec 2026',
  },
]

function BuyerDashboardPage() {
  const [activeTab, setActiveTab] = useState('active')
  const [watchlist, setWatchlist] = useState(INITIAL_WATCHLIST)

  const outbidCount = INITIAL_ACTIVE_BIDS.filter((b) => b.status === 'outbid').length
  const totalWonValue = WON_AUCTIONS.reduce((sum, item) => sum + item.winningBid, 0)

  const removeFromWatchlist = (auctionId) => {
    setWatchlist((prev) => prev.filter((item) => item.id !== auctionId))
  }

  const tabs = [
    { id: 'active', label: `Active Bids (${INITIAL_ACTIVE_BIDS.length})` },
    { id: 'watchlist', label: `Watchlist (${watchlist.length})` },
    { id: 'won', label: `Won Auctions (${WON_AUCTIONS.length})` },
  ]

  return (
    <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <span className="block font-label text-xs font-semibold text-primary uppercase tracking-wider mb-1">
            Buyer Workspace
          </span>
          <h1 className="font-headline text-3xl lg:text-[40px] lg:leading-[46px] font-semibold tracking-tight text-on-surface">
            Buyer Dashboard
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Track your active bids, watched auctions, and won lots in one place.
          </p>
        </div>

        <Link
          to="/auctions"
          className="inline-flex items-center justify-center bg-primary text-on-primary px-gutter-md py-2.5 rounded font-label text-sm font-semibold hover:bg-primary-container transition-colors"
        >
          Explore Auctions
        </Link>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <StatCard
          label="Active Bids"
          value={INITIAL_ACTIVE_BIDS.length}
          hint={`${INITIAL_ACTIVE_BIDS.length - outbidCount} leading · ${outbidCount} outbid`}
        />
        <StatCard
          label="Outbid Alerts"
          value={outbidCount}
          tone={outbidCount > 0 ? 'error' : 'primary'}
          hint={outbidCount > 0 ? 'Action needed' : 'All bids leading'}
        />
        <StatCard
          label="Watchlist"
          value={watchlist.length}
          hint="Saved lots"
        />
        <StatCard
          label="Won Auctions"
          value={WON_AUCTIONS.length}
          hint={`${formatINR(totalWonValue)} total`}
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-col gap-gutter-lg">
        <div
          role="tablist"
          aria-label="Buyer dashboard sections"
          className="border-b border-outline-variant flex items-center gap-gutter-lg overflow-x-auto"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 border-b-2 font-label text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-primary text-primary'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Active Bids Panel */}
        {activeTab === 'active' && (
          <div className="flex flex-col gap-gutter-md">
            {INITIAL_ACTIVE_BIDS.map(({ auction, yourBid, highestBid, status }) => (
              <article
                key={auction.id}
                className={`bg-surface-container-lowest border rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-lg ${
                  status === 'outbid' ? 'border-error/40' : 'border-outline-variant'
                }`}
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={status} />
                    <span className="text-xs text-on-surface-variant">
                      {auction.category}
                    </span>
                  </div>
                  <h2 className="font-title text-base font-semibold text-on-surface">
                    {auction.title}
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Ends in{' '}
                    <CountdownTimer
                      endTime={auction.endTime}
                      className={status === 'outbid' ? 'text-error' : 'text-primary'}
                    />
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-xl">
                  <div className="text-right">
                    <span className="block text-xs text-on-surface-variant">Your Bid</span>
                    <span className="font-mono text-sm font-medium text-on-surface tabular-nums">
                      {formatINR(yourBid)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-xs text-on-surface-variant">Highest Bid</span>
                    <span
                      className={`font-mono text-sm font-medium tabular-nums ${
                        status === 'outbid' ? 'text-error' : 'text-primary'
                      }`}
                    >
                      {formatINR(highestBid)}
                    </span>
                  </div>
                  <Link
                    to={`/auctions/${auction.id}`}
                    className={`inline-flex items-center justify-center px-gutter-md py-2 rounded font-label text-xs font-semibold transition-colors ${
                      status === 'outbid'
                        ? 'bg-primary text-on-primary hover:bg-primary-container'
                        : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    {status === 'outbid' ? 'Bid Again' : 'View Lot'}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Watchlist Panel */}
        {activeTab === 'watchlist' &&
          (watchlist.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
              {watchlist.map((auction) => (
                <article
                  key={auction.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-on-surface-variant">
                      {auction.category} · {auction.bidCount} bids
                    </span>
                    <h2 className="font-title text-sm font-semibold text-on-surface">
                      {auction.title}
                    </h2>
                    <span className="font-mono text-sm font-medium text-primary tabular-nums mt-1">
                      {formatINR(auction.currentHighestBid ?? auction.startingPrice)}
                    </span>
                  </div>
                  <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => removeFromWatchlist(auction.id)}
                      className="text-xs font-semibold text-on-surface-variant hover:text-error cursor-pointer"
                    >
                      Remove
                    </button>
                    <Link
                      to={`/auctions/${auction.id}`}
                      className="bg-primary text-on-primary px-3 py-1.5 rounded font-label text-xs font-semibold hover:bg-primary-container transition-colors"
                    >
                      Place Bid
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center text-xs text-on-surface-variant">
              Your watchlist is empty. Browse auctions to save items you want to track.
            </div>
          ))}

        {/* Won Auctions Panel */}
        {activeTab === 'won' && (
          <div className="flex flex-col gap-gutter-md">
            {WON_AUCTIONS.map((item) => (
              <article
                key={item.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-lg"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status="completed" label="Won" />
                    <span className="text-xs text-on-surface-variant">
                      Ended {item.endedLabel} · Seller: {item.seller}
                    </span>
                  </div>
                  <h2 className="font-title text-base font-semibold text-on-surface">
                    {item.title}
                  </h2>
                </div>
                <div className="text-right">
                  <span className="block text-xs text-on-surface-variant">Winning Bid</span>
                  <span className="font-mono text-sm font-medium text-primary tabular-nums">
                    {formatINR(item.winningBid)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default BuyerDashboardPage