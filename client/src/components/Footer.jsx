import { Link } from 'react-router-dom'
import { Award, ShieldCheck, Zap } from 'lucide-react'
import BrandLogo from './BrandLogo'

function Footer() {
  return (
    <footer className="bg-navy-deep text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-12 gap-x-4 gap-y-8 sm:gap-8 lg:gap-12">
        <div className="col-span-12 md:col-span-4 flex flex-col gap-4">
          <BrandLogo to="/" size="sm" variant="dark" />
          <p className="text-sm text-white/70 max-w-xs leading-relaxed">
            Discover remarkable finds and compete in live timed auctions with clear pricing and instant updates.
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-xs text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <Zap size={13} className="text-accent" aria-hidden="true" />
              Live Bidding
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-accent" aria-hidden="true" />
              Fair &amp; Secure
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Award size={13} className="text-accent" aria-hidden="true" />
              Curated Finds
            </span>
          </div>
        </div>

        <div className="col-span-6 md:col-span-2 flex flex-col gap-2.5">
          <span className="font-headline text-xs font-bold text-accent uppercase tracking-wider mb-1">
            Marketplace
          </span>
          <Link to="/auctions" className="text-sm text-white/75 hover:text-white transition-colors">
            Auctions
          </Link>
          <Link to="/categories" className="text-sm text-white/75 hover:text-white transition-colors">
            Categories
          </Link>
          <Link to="/seller/create-auction" className="text-sm text-white/75 hover:text-white transition-colors">
            Sell on WinBid
          </Link>
        </div>

        <div className="col-span-6 md:col-span-3 flex flex-col gap-2.5">
          <span className="font-headline text-xs font-bold text-accent uppercase tracking-wider mb-1">
            Accounts
          </span>
          <Link to="/login" className="text-sm text-white/75 hover:text-white transition-colors">
            Login
          </Link>
          <Link to="/register" className="text-sm text-white/75 hover:text-white transition-colors">
            Register
          </Link>
          <Link to="/buyer/dashboard" className="text-sm text-white/75 hover:text-white transition-colors">
            Buyer Dashboard
          </Link>
          <Link to="/seller/overview" className="text-sm text-white/75 hover:text-white transition-colors">
            Seller Dashboard
          </Link>
        </div>

        <div className="col-span-12 md:col-span-3 flex flex-col gap-2.5">
          <span className="font-headline text-xs font-bold text-accent uppercase tracking-wider mb-1">
            Platform
          </span>
          <Link to="/how-it-works" className="text-sm text-white/75 hover:text-white transition-colors">
            How It Works
          </Link>
          <Link to="/buyer/dashboard?tab=watchlist" className="text-sm text-white/75 hover:text-white transition-colors">
            Watchlist
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-white/60">
            © 2026 WinBid. All rights reserved.
          </p>
          <p className="font-numeric text-xs text-white/60">
            INR (₹) · Live Auctions
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
