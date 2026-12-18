import { Link } from 'react-router-dom'
import BrandLogo from './BrandLogo'

function Footer() {
  return (
    <footer className="bg-surface border-t border-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section-sm grid grid-cols-12 gap-gutter-xl">
        <div className="col-span-12 md:col-span-4 flex flex-col gap-gutter-sm">
          <BrandLogo to="/" size="sm" />
          <p className="text-xs text-on-surface-variant max-w-xs leading-relaxed">
            Real-time online auctions with transparent increments, synchronized countdowns, and clear bidding history.
          </p>
        </div>

        <div className="col-span-6 md:col-span-2 flex flex-col gap-2">
          <span className="text-xs font-semibold text-on-surface uppercase tracking-wider">
            Marketplace
          </span>
          <Link to="/auctions" className="text-xs text-on-surface-variant hover:text-on-surface">
            Browse Auctions
          </Link>
          <Link to="/categories" className="text-xs text-on-surface-variant hover:text-on-surface">
            Categories
          </Link>
          <Link to="/seller/create-auction" className="text-xs text-on-surface-variant hover:text-on-surface">
            Sell on WinBid
          </Link>
        </div>

        <div className="col-span-6 md:col-span-3 flex flex-col gap-2">
          <span className="text-xs font-semibold text-on-surface uppercase tracking-wider">
            Accounts
          </span>
          <Link to="/login" className="text-xs text-on-surface-variant hover:text-on-surface">
            Login
          </Link>
          <Link to="/register" className="text-xs text-on-surface-variant hover:text-on-surface">
            Register
          </Link>
          <Link to="/buyer/dashboard" className="text-xs text-on-surface-variant hover:text-on-surface">
            Buyer Dashboard
          </Link>
          <Link to="/seller/overview" className="text-xs text-on-surface-variant hover:text-on-surface">
            Seller Dashboard
          </Link>
        </div>

        <div className="col-span-12 md:col-span-3 flex flex-col gap-2">
          <span className="text-xs font-semibold text-on-surface uppercase tracking-wider">
            Platform
          </span>
          <Link to="/how-it-works" className="text-xs text-on-surface-variant hover:text-on-surface">
            How It Works
          </Link>
          <Link to="/admin/dashboard" className="text-xs text-on-surface-variant hover:text-on-surface">
            Admin Console
          </Link>
        </div>
      </div>

      <div className="border-t border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
          <p className="text-xs text-on-surface-variant">
            © 2026 WinBid. Full-stack real-time auction platform.
          </p>
          <p className="font-mono text-xs text-on-surface-variant">
            INR (₹) · Real-Time Bidding
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer