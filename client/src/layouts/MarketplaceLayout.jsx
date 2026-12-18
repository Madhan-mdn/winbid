import { Link, Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

function MarketplaceLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Slim Top Utility Strip */}
      <div className="bg-surface-container-low border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-2 flex items-center justify-between gap-gutter-md">
          <p className="text-xs text-on-surface-variant">
            WinBid marketplace preview — live WebSocket bidding will connect in Phase 8.
          </p>
          <div className="hidden sm:flex items-center gap-gutter-lg shrink-0">
            <Link
              to="/how-it-works"
              className="text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
            >
              How It Works
            </Link>
            <Link
              to="/seller/create-auction"
              className="text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Sell on WinBid
            </Link>
          </div>
        </div>
      </div>

      <Navbar />

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}

export default MarketplaceLayout