import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  ArrowLeftRight,
  LayoutDashboard,
  Menu,
  Package,
  PlusCircle,
  Store,
  TrendingUp,
  UserCircle2,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import BrandLogo from './BrandLogo'
import AccountMenu from './AccountMenu'
import NotificationDropdown from './NotificationDropdown'

const SELLER_LINKS = [
  { to: '/seller/overview', label: 'Seller Overview', icon: LayoutDashboard },
  { to: '/seller/create-auction', label: 'Create Auction', icon: PlusCircle },
  { to: '/seller/auctions', label: 'Auctions', icon: Package },
  { to: '/seller/earnings', label: 'Sales & Earnings', icon: TrendingUp },
]

function SellerNavbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const closeMobileMenu = () => setIsMobileMenuOpen(false)

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-300 ${
        isScrolled
          ? 'bg-navy-deep/95 backdrop-blur-md border-white/15 shadow-(--shadow-elevated)'
          : 'bg-primary border-white/10 shadow-(--shadow-card)'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-[70px] flex items-center justify-between gap-4">
        <BrandLogo to="/seller/overview" badge="Seller" variant="dark" />

        <nav aria-label="Seller navigation" className="hidden lg:flex items-center gap-6">
          {SELLER_LINKS.map((link) => {
            const isActive = pathname === link.to
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={`relative font-label text-sm py-1.5 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'font-semibold text-accent'
                    : 'font-medium text-white/85 hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="seller-navbar-active-indicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute left-0 right-0 bottom-0 h-0.5 bg-accent rounded-full"
                  />
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <NotificationDropdown />
          <div className="h-5 w-px bg-white/20 mx-1" aria-hidden="true" />
          <AccountMenu variant="dark" />
        </div>

        <div className="lg:hidden flex items-center gap-1.5">
          <NotificationDropdown />
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? 'Close seller menu' : 'Open seller menu'}
            aria-expanded={isMobileMenuOpen}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-white/20 bg-white/10 text-white cursor-pointer"
          >
            {isMobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.nav
            aria-label="Mobile seller navigation"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:hidden overflow-hidden border-t border-white/10 bg-navy-deep"
          >
            <div className="px-4 py-4 flex flex-col gap-1.5">
              {SELLER_LINKS.map((link) => {
                const Icon = link.icon
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    onClick={closeMobileMenu}
                    className={({ isActive }) =>
                      isActive
                        ? 'flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg font-label text-sm font-bold bg-accent text-navy-deep'
                        : 'flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg font-label text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white'
                    }
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{link.label}</span>
                  </NavLink>
                )
              })}

              <div className="mt-2 pt-2 border-t border-white/10 flex flex-col gap-1">
                <Link
                  to="/profile"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-white/80 hover:text-white"
                >
                  <UserCircle2 size={16} aria-hidden="true" />
                  <span>My Profile</span>
                </Link>
                <Link
                  to="/buyer/dashboard"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-white/80 hover:text-white"
                >
                  <ArrowLeftRight size={16} aria-hidden="true" />
                  <span>Switch to Buyer View</span>
                </Link>
                <Link
                  to="/"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-white/80 hover:text-white"
                >
                  <Store size={16} aria-hidden="true" />
                  <span>Marketplace Home</span>
                </Link>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

export default SellerNavbar
