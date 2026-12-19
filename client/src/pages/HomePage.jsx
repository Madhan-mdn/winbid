import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AuctionCard from '../components/AuctionCard'
import StatusBadge from '../components/StatusBadge'
import { fetchAuctions } from '../services/auctionService'
import { formatINR } from '../utils/formatCurrency'
import { CATEGORIES } from '../utils/sampleAuctions'

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Inspect the Lot',
    description:
      'Review clear photography, condition notes, seller details, and complete bid history before entering.',
  },
  {
    number: '02',
    title: 'Place Competitive Bids',
    description:
      'Submit bids at or above the minimum increment. Track leading or outbid status live in real time.',
  },
  {
    number: '03',
    title: 'Win & Track Results',
    description:
      'When the countdown hits zero, the highest bidder wins automatically and sees the lot in their Buyer Dashboard.',
  },
]

function HomePage() {
  const [liveAuctions, setLiveAuctions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isCurrent = true

    async function load() {
      try {
        const { auctions } = await fetchAuctions({ sort: 'ending_soon', limit: 6 })
        if (isCurrent) setLiveAuctions(auctions)
      } catch {
        // Leave empty state if backend is unreachable
      } finally {
        if (isCurrent) setLoading(false)
      }
    }

    load()
    return () => {
      isCurrent = false
    }
  }, [])

  const featuredLot = liveAuctions[0] || null

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-outline-variant bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section-sm lg:py-section-lg grid grid-cols-12 gap-gutter-xl items-center">
          <div className="col-span-12 lg:col-span-6 flex flex-col gap-gutter-lg">
            <div className="inline-flex items-center gap-2 self-start bg-surface-container-low border border-outline-variant px-3 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
              <span className="font-label text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                Live Real-Time Marketplace
              </span>
            </div>

            <h1 className="font-display text-4xl lg:text-[56px] lg:leading-[62px] font-semibold tracking-tight text-on-surface">
              Every bid brings opportunity.
            </h1>

            <p className="text-base text-on-surface-variant max-w-prose leading-relaxed">
              Discover inspected electronics, mechanical timepieces, and collectibles in transparent timed auctions—or list your own items for competitive bidding.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-1">
              <Link
                to="/auctions"
                className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-gutter-lg py-3 rounded font-label text-sm font-semibold hover:bg-primary-container transition-colors"
              >
                <span>Explore Auctions</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
              <Link
                to="/seller/create-auction"
                className="inline-flex items-center justify-center bg-surface-container-lowest text-on-surface border border-outline-variant px-gutter-lg py-3 rounded font-label text-sm font-semibold hover:bg-surface-container-low hover:border-outline transition-colors"
              >
                Start Selling
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-gutter-lg pt-gutter-lg mt-2 border-t border-outline-variant">
              <div>
                <span className="block font-mono text-sm font-medium text-on-surface tabular-nums">
                  ₹100+
                </span>
                <span className="text-xs text-on-surface-variant">Clear increments</span>
              </div>
              <div>
                <span className="block font-mono text-sm font-medium text-on-surface">
                  Real-Time
                </span>
                <span className="text-xs text-on-surface-variant">Live Socket.IO updates</span>
              </div>
              <div>
                <span className="block font-mono text-sm font-medium text-on-surface">
                  ACID Safe
                </span>
                <span className="text-xs text-on-surface-variant">Locked bid transactions</span>
              </div>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-6">
            {featuredLot ? (
              <Link to={`/auctions/${featuredLot.id}`} className="block">
                <article className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden hover:border-outline transition-colors">
                  <div className="relative aspect-[4/3] bg-surface-container-low border-b border-outline-variant flex items-center justify-center overflow-hidden">
                    {featuredLot.imageUrl ? (
                      <img
                        src={featuredLot.imageUrl}
                        alt={featuredLot.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="material-symbols-outlined text-on-surface-variant text-[40px]" aria-hidden="true">
                        image
                      </span>
                    )}
                    <div className="absolute top-4 left-4">
                      <StatusBadge status={featuredLot.displayStatus} label="Featured Lot" />
                    </div>
                  </div>
                  <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
                    <div className="min-w-0">
                      <span className="block font-label text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                        Lot #{featuredLot.id} · {featuredLot.category}
                      </span>
                      <h2 className="font-title text-lg font-semibold text-on-surface mt-0.5 truncate">
                        {featuredLot.title}
                      </h2>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block text-xs text-on-surface-variant">
                        {featuredLot.currentHighestBid !== null
                          ? `Current bid (${featuredLot.bidCount})`
                          : 'Starting bid'}
                      </span>
                      <span className="font-mono text-sm font-medium text-primary tabular-nums">
                        {formatINR(featuredLot.currentHighestBid ?? featuredLot.startingPrice)}
                      </span>
                    </div>
                  </div>
                </article>
              </Link>
            ) : (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-md aspect-[4/3] flex flex-col items-center justify-center gap-2 text-on-surface-variant p-gutter-lg text-center">
                <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
                  gavel
                </span>
                <p className="text-sm font-semibold text-on-surface">
                  {loading ? 'Loading featured auction...' : 'Ready for your first live listing'}
                </p>
                {!loading && (
                  <Link
                    to="/seller/create-auction"
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Create an auction →
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Featured Auctions Grid */}
      <section className="py-section-sm lg:py-section-lg border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
            <div>
              <span className="block font-label text-xs font-semibold text-primary uppercase tracking-wider mb-1">
                Active Bidding
              </span>
              <h2 className="font-headline text-2xl lg:text-3xl font-semibold tracking-tight text-on-surface">
                Live &amp; Upcoming Auctions
              </h2>
            </div>
            <Link
              to="/auctions"
              className="inline-flex items-center gap-1.5 font-label text-sm font-semibold text-primary hover:text-primary-container transition-colors"
            >
              <span>View all lots</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </div>

          {liveAuctions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {liveAuctions.map((auction) => (
                <AuctionCard
                  key={auction.id}
                  auction={{ ...auction, status: auction.displayStatus }}
                />
              ))}
            </div>
          ) : (
            <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center text-xs text-on-surface-variant">
              {loading
                ? 'Loading auctions...'
                : 'No auctions published yet. Sign in as a seller to publish your first lot.'}
            </div>
          )}
        </div>
      </section>

      {/* Browse by Categories */}
      <section className="py-section-sm lg:py-section-lg border-b border-outline-variant bg-surface">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg">
          <div className="mb-gutter-xl">
            <span className="block font-label text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-1">
              Marketplace Directory
            </span>
            <h2 className="font-headline text-2xl lg:text-3xl font-semibold tracking-tight text-on-surface">
              Browse by Categories
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {CATEGORIES.map((category) => (
              <Link
                key={category.name}
                to={`/auctions?category=${encodeURIComponent(category.name)}`}
                className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex items-center justify-between gap-gutter-md hover:bg-surface-container-low hover:border-outline transition-colors"
              >
                <div className="flex items-center gap-gutter-md">
                  <span className="material-symbols-outlined text-primary text-[24px]" aria-hidden="true">
                    {category.icon}
                  </span>
                  <div>
                    <h3 className="font-title text-sm font-semibold text-on-surface">
                      {category.name}
                    </h3>
                    <p className="text-xs text-on-surface-variant">{category.description}</p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How WinBid Works */}
      <section className="py-section-sm lg:py-section-lg bg-surface-container-low">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg grid grid-cols-12 gap-gutter-xl">
          <div className="col-span-12 lg:col-span-4 flex flex-col gap-gutter-sm">
            <span className="font-label text-xs font-semibold text-primary uppercase tracking-wider">
              Transparent Process
            </span>
            <h2 className="font-headline text-2xl lg:text-3xl font-semibold tracking-tight text-on-surface">
              How WinBid Auctions Work
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Every listing states its starting price, minimum bid increment, and exact closing timestamp up front.
            </p>
          </div>

          <div className="col-span-12 lg:col-span-8 divide-y divide-outline-variant border-t border-b border-outline-variant">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div
                key={step.number}
                className="py-gutter-lg grid grid-cols-12 gap-gutter-md items-baseline"
              >
                <span className="col-span-2 sm:col-span-1 font-mono text-sm font-medium text-primary tabular-nums">
                  {step.number}
                </span>
                <h3 className="col-span-10 sm:col-span-4 font-title text-base font-semibold text-on-surface">
                  {step.title}
                </h3>
                <p className="col-span-12 sm:col-span-7 text-sm text-on-surface-variant leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

export default HomePage