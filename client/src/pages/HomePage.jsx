import { Link } from 'react-router-dom'
import AuctionCard from '../components/AuctionCard'
import StatusBadge from '../components/StatusBadge'
import CountdownTimer from '../components/CountdownTimer'
import { formatINR } from '../utils/formatCurrency'
import {
  CATEGORIES,
  ENDING_SOON_AUCTIONS,
  FEATURED_AUCTIONS,
  FEATURED_LOT,
} from '../utils/sampleAuctions'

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

            {/* Key Facts Strip */}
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

          {/* Featured Lot Card */}
          <div className="col-span-12 lg:col-span-6">
            <article className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden">
              <div className="relative aspect-[4/3] bg-surface-container-low border-b border-outline-variant flex flex-col items-center justify-center gap-2 text-on-surface-variant">
                <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
                  watch
                </span>
                <span className="text-xs">Featured auction image placeholder</span>
                <div className="absolute top-4 left-4">
                  <StatusBadge status="live" label={FEATURED_LOT.badgeLabel} />
                </div>
              </div>
              <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
                <div className="min-w-0">
                  <span className="block font-label text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                    Lot #000{FEATURED_LOT.id} · {FEATURED_LOT.category}
                  </span>
                  <h2 className="font-title text-lg font-semibold text-on-surface mt-0.5 truncate">
                    {FEATURED_LOT.title}
                  </h2>
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-xs text-on-surface-variant">
                    Current bid ({FEATURED_LOT.bidCount} bids)
                  </span>
                  <span className="font-mono text-sm font-medium text-primary tabular-nums">
                    {formatINR(FEATURED_LOT.currentHighestBid)}
                  </span>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Featured Live Auctions */}
      <section className="py-section-sm lg:py-section-lg border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
            <div>
              <span className="block font-label text-xs font-semibold text-primary uppercase tracking-wider mb-1">
                Active Bidding
              </span>
              <h2 className="font-headline text-2xl lg:text-3xl font-semibold tracking-tight text-on-surface">
                Featured Live Auctions
              </h2>
            </div>
            <Link
              to="/auctions"
              className="inline-flex items-center gap-1.5 font-label text-sm font-semibold text-primary hover:text-primary-container transition-colors"
            >
              <span>View all live lots</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {FEATURED_AUCTIONS.map((auction) => (
              <AuctionCard key={auction.id} auction={auction} />
            ))}
          </div>
        </div>
      </section>

      {/* Ending Soon Rows */}
      <section className="py-section-sm lg:py-section-lg bg-surface-container-low border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg">
          <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
            <div>
              <span className="block font-label text-xs font-semibold text-warning uppercase tracking-wider mb-1">
                Final Hours
              </span>
              <h2 className="font-headline text-2xl lg:text-3xl font-semibold tracking-tight text-on-surface">
                Ending Soon
              </h2>
            </div>
            <Link
              to="/auctions?sort=ending_soon"
              className="inline-flex items-center gap-1.5 font-label text-sm font-semibold text-primary hover:text-primary-container transition-colors"
            >
              <span>See closing schedule</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-md divide-y divide-outline-variant">
            {ENDING_SOON_AUCTIONS.map((item) => (
              <div
                key={item.id}
                className="p-gutter-md lg:p-gutter-lg grid grid-cols-12 gap-gutter-md items-center"
              >
                <div className="col-span-3 sm:col-span-2 aspect-[4/3] bg-surface-container-low border border-outline-variant rounded flex items-center justify-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                    image
                  </span>
                </div>

                <div className="col-span-9 sm:col-span-5 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status="ending_soon" />
                    <span className="text-xs font-semibold text-on-surface-variant">
                      {item.itemCondition}
                    </span>
                  </div>
                  <h3 className="font-title text-base font-semibold text-on-surface">
                    {item.title}
                  </h3>
                  <span className="text-xs text-on-surface-variant">
                    Starting price {formatINR(item.startingPrice)} · {item.bidCount} bids
                  </span>
                </div>

                <div className="col-span-6 sm:col-span-2">
                  <span className="block text-xs text-on-surface-variant">Current bid</span>
                  <span className="font-mono text-sm font-medium text-on-surface tabular-nums">
                    {formatINR(item.currentHighestBid)}
                  </span>
                </div>

                <div className="col-span-6 sm:col-span-3 flex items-center justify-end gap-gutter-md">
                  <div className="text-right">
                    <span className="block text-xs text-on-surface-variant">Remaining</span>
                    <CountdownTimer endTime={item.endTime} className="text-warning" />
                  </div>
                  <Link
                    to={`/auctions/${item.id}`}
                    className="inline-flex items-center justify-center bg-primary text-on-primary px-gutter-md py-2 rounded font-label text-xs font-semibold hover:bg-primary-container transition-colors shrink-0"
                  >
                    View Auction
                  </Link>
                </div>
              </div>
            ))}
          </div>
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
                  <span
                    className="material-symbols-outlined text-primary text-[24px]"
                    aria-hidden="true"
                  >
                    {category.icon}
                  </span>
                  <div>
                    <h3 className="font-title text-sm font-semibold text-on-surface">
                      {category.name}
                    </h3>
                    <p className="text-xs text-on-surface-variant">{category.description}</p>
                  </div>
                </div>
                <span
                  className="material-symbols-outlined text-on-surface-variant text-[18px]"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How WinBid Works */}
      <section className="py-section-sm lg:py-section-lg border-b border-outline-variant bg-surface">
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

      {/* Seller Onboarding CTA */}
      <section className="py-section-sm lg:py-section-lg bg-surface-container-low">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl lg:p-section-sm grid grid-cols-12 gap-gutter-xl items-center">
            <div className="col-span-12 lg:col-span-7 flex flex-col gap-gutter-md">
              <span className="font-label text-xs font-semibold text-primary uppercase tracking-wider">
                For Sellers
              </span>
              <h2 className="font-headline text-2xl lg:text-3xl font-semibold tracking-tight text-on-surface">
                List your item for competitive bidding.
              </h2>
              <p className="text-sm text-on-surface-variant max-w-prose leading-relaxed">
                Create an auction in minutes, upload multiple product photos, configure starting price and increments, and monitor incoming bids live from your Seller Dashboard.
              </p>
              <div className="flex flex-wrap items-center gap-gutter-md pt-1">
                <Link
                  to="/seller/create-auction"
                  className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-gutter-lg py-3 rounded font-label text-sm font-semibold hover:bg-primary-container transition-colors"
                >
                  <span>Start Selling</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </Link>
                <Link
                  to="/seller/overview"
                  className="inline-flex items-center justify-center bg-surface-container-low border border-outline-variant text-on-surface px-gutter-lg py-3 rounded font-label text-sm font-semibold hover:border-outline transition-colors"
                >
                  Seller Dashboard
                </Link>
              </div>
            </div>

            <div className="col-span-12 lg:col-span-5 border-t lg:border-t-0 lg:border-l border-outline-variant pt-gutter-lg lg:pt-0 lg:pl-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-primary text-[20px] mt-0.5" aria-hidden="true">
                  schedule
                </span>
                <div>
                  <h3 className="font-title text-sm font-semibold text-on-surface">
                    Custom Schedule &amp; Increments
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Define start/end timestamps, starting price, and minimum bid steps.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-primary text-[20px] mt-0.5" aria-hidden="true">
                  lock
                </span>
                <div>
                  <h3 className="font-title text-sm font-semibold text-on-surface">
                    Protected Auction Terms
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Core pricing and end-time terms lock automatically once bidding opens.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-primary text-[20px] mt-0.5" aria-hidden="true">
                  receipt_long
                </span>
                <div>
                  <h3 className="font-title text-sm font-semibold text-on-surface">
                    Clear Earnings Tracking
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Monitor completed lots, winning bids, and buyer details in one place.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default HomePage