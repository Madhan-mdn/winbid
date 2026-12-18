import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import BrandLogo from './BrandLogo'
import AccountMenu from './AccountMenu'

const SELLER_LINKS = [
  { to: '/seller/overview', label: 'Seller Overview', icon: 'dashboard' },
  { to: '/seller/create-auction', label: 'Create Auction', icon: 'add_circle' },
  { to: '/seller/auctions', label: 'My Auctions', icon: 'inventory_2' },
  { to: '/seller/earnings', label: 'Sales & Earnings', icon: 'payments' },
]

function SellerNavbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const closeMobileMenu = () => setIsMobileMenuOpen(false)

  const desktopLinkClass = ({ isActive }) =>
    isActive
      ? 'font-label text-sm font-semibold text-primary border-b-2 border-primary py-1 whitespace-nowrap'
      : 'font-label text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors py-1 whitespace-nowrap'

  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg h-16 lg:h-20 flex items-center justify-between gap-gutter-md">
        {/* Left: Brand Logo + Seller Tag */}
        <BrandLogo to="/seller/overview" badge="Seller" />

        {/* Center: Horizontal Seller Navigation (Desktop) */}
        <nav
          aria-label="Seller navigation"
          className="hidden lg:flex items-center gap-gutter-lg"
        >
          {SELLER_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} className={desktopLinkClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Seller Account Menu (Desktop) */}
        <div className="hidden lg:flex items-center gap-gutter-md shrink-0">
          <div className="h-5 w-px bg-outline-variant" aria-hidden="true" />
          <AccountMenu />
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          aria-label={isMobileMenuOpen ? 'Close seller menu' : 'Open seller menu'}
          aria-expanded={isMobileMenuOpen}
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest text-on-surface cursor-pointer"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            {isMobileMenuOpen ? 'close' : 'menu'}
          </span>
        </button>
      </div>

      {/* Collapsible Responsive Drawer (Mobile & Tablet) */}
      {isMobileMenuOpen && (
        <nav
          aria-label="Mobile seller navigation"
          className="lg:hidden border-t border-outline-variant bg-surface-container-low px-gutter-md py-gutter-md flex flex-col gap-1.5"
        >
          {SELLER_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={closeMobileMenu}
              className={({ isActive }) =>
                isActive
                  ? 'flex items-center gap-2.5 px-3 py-2 rounded font-label text-sm font-semibold bg-primary text-on-primary'
                  : 'flex items-center gap-2.5 px-3 py-2 rounded font-label text-sm font-semibold text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {link.icon}
              </span>
              <span>{link.label}</span>
            </NavLink>
          ))}

          <div className="mt-2 pt-2 border-t border-outline-variant flex flex-col gap-1">
            <Link
              to="/buyer/dashboard"
              onClick={closeMobileMenu}
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                swap_horiz
              </span>
              <span>Switch to Buyer View</span>
            </Link>
            <Link
              to="/"
              onClick={closeMobileMenu}
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                storefront
              </span>
              <span>Marketplace Home</span>
            </Link>
          </div>
        </nav>
      )}
    </header>
  )
}

export default SellerNavbar