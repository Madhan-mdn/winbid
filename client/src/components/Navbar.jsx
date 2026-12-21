import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { Bookmark, Menu, Search, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import BrandLogo from './BrandLogo'
import AccountMenu from './AccountMenu'
import NotificationDropdown from './NotificationDropdown'
import { logout } from '../features/authSlice'

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/auctions', label: 'Auctions' },
  { to: '/categories', label: 'Categories' },
  { to: '/how-it-works', label: 'How It Works' },
]

function Navbar() {
  const [searchTerm, setSearchTerm] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)

  const user = useSelector((state) => state.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const trimmed = searchTerm.trim()
    setIsMobileMenuOpen(false)
    setIsSearchOpen(false)
    if (trimmed) {
      navigate(`/auctions?q=${encodeURIComponent(trimmed)}`)
    } else {
      navigate('/auctions')
    }
  }

  const closeMobileMenu = () => setIsMobileMenuOpen(false)

  const handleMobileLogout = () => {
    closeMobileMenu()
    dispatch(logout())
    navigate('/login')
  }

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-300 ${
        isScrolled
          ? 'bg-navy-deep/95 backdrop-blur-md border-white/15 shadow-(--shadow-elevated)'
          : 'bg-primary border-white/10 shadow-(--shadow-card)'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-[70px] flex items-center justify-between gap-4">
        <BrandLogo to="/" variant="dark" />

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => {
            const isActive = link.end
              ? pathname === link.to
              : pathname.startsWith(link.to)
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={`relative font-label text-sm py-1.5 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'font-semibold text-accent'
                    : 'font-medium text-white/85 hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-indicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute left-0 right-0 bottom-0 h-0.5 bg-accent rounded-full"
                  />
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen((prev) => !prev)}
            aria-label={isSearchOpen ? 'Close search' : 'Search auctions'}
            aria-expanded={isSearchOpen}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isSearchOpen
                ? 'bg-accent text-navy-deep'
                : 'text-white/85 hover:bg-white/10 hover:text-white'
            }`}
          >
            {isSearchOpen ? <X size={18} aria-hidden="true" /> : <Search size={18} aria-hidden="true" />}
          </button>

          {user ? (
            <>
              <Link
                to="/buyer/dashboard?tab=watchlist"
                aria-label="Watchlist"
                title="Watchlist"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white/85 hover:bg-white/10 hover:text-accent transition-colors"
              >
                <Bookmark size={18} aria-hidden="true" />
              </Link>

              <NotificationDropdown />

              <div className="h-5 w-px bg-white/20 mx-1" aria-hidden="true" />
              <AccountMenu variant="dark" />
            </>
          ) : (
            <>
              <div className="h-5 w-px bg-white/20 mx-1" aria-hidden="true" />
              <Link
                to="/login"
                className="font-label text-sm font-semibold text-white/90 hover:text-accent px-3 py-2 rounded-lg transition-colors whitespace-nowrap"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center bg-accent text-navy-deep px-4 py-2 rounded-lg font-label text-sm font-bold hover:bg-accent-hover transition-colors whitespace-nowrap shadow-sm"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="lg:hidden flex items-center gap-1.5">
          {user && <NotificationDropdown />}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMobileMenuOpen}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            {isMobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Expandable Desktop Search Bar */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="hidden lg:block overflow-hidden bg-navy-deep border-t border-white/10"
          >
            <div className="max-w-3xl mx-auto px-4 py-3">
              <form
                role="search"
                onSubmit={handleSearchSubmit}
                className="flex items-center bg-white rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-accent"
              >
                <Search size={18} className="text-on-surface-variant ml-3.5 shrink-0" aria-hidden="true" />
                <input
                  type="search"
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Search auctions"
                  placeholder="Search laptops, cameras, watches, collectibles..."
                  className="w-full bg-transparent border-0 py-2.5 pl-2.5 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-accent text-navy-deep text-xs font-bold hover:bg-accent-hover transition-colors cursor-pointer shrink-0"
                >
                  Search
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsible Mobile Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:hidden overflow-hidden border-t border-white/10 bg-navy-deep"
          >
            <div className="px-4 py-4 flex flex-col gap-3">
              <form
                role="search"
                onSubmit={handleSearchSubmit}
                className="flex items-center bg-white rounded-xl overflow-hidden"
              >
                <Search size={17} className="text-on-surface-variant ml-3 shrink-0" aria-hidden="true" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Search auctions"
                  placeholder="Search auctions..."
                  className="w-full bg-transparent border-0 py-2.5 pl-2 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
                />
              </form>

              <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                {NAV_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={closeMobileMenu}
                    className={({ isActive }) =>
                      isActive
                        ? 'px-3.5 py-2.5 rounded-lg font-label text-sm font-bold bg-accent text-navy-deep'
                        : 'px-3.5 py-2.5 rounded-lg font-label text-sm font-medium text-white/90 hover:bg-white/10'
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                {user && (
                  <>
                    <NavLink
                      to="/profile"
                      onClick={closeMobileMenu}
                      className="px-3.5 py-2.5 rounded-lg font-label text-sm font-medium text-white/90 hover:bg-white/10"
                    >
                      My Profile
                    </NavLink>
                    <NavLink
                      to={
                        user.role === 'admin'
                          ? '/admin/dashboard'
                          : user.role === 'seller'
                            ? '/seller/overview'
                            : '/buyer/dashboard'
                      }
                      onClick={closeMobileMenu}
                      className="px-3.5 py-2.5 rounded-lg font-label text-sm font-medium text-white/90 hover:bg-white/10"
                    >
                      Dashboard
                    </NavLink>
                    <NavLink
                      to="/buyer/dashboard?tab=history"
                      onClick={closeMobileMenu}
                      className="px-3.5 py-2.5 rounded-lg font-label text-sm font-medium text-white/90 hover:bg-white/10"
                    >
                      Bids
                    </NavLink>
                    <NavLink
                      to="/buyer/dashboard?tab=watchlist"
                      onClick={closeMobileMenu}
                      className="px-3.5 py-2.5 rounded-lg font-label text-sm font-medium text-white/90 hover:bg-white/10"
                    >
                      Watchlist
                    </NavLink>
                    {(user.role === 'seller' || user.role === 'admin') && (
                      <NavLink
                        to="/seller/overview"
                        onClick={closeMobileMenu}
                        className="px-3.5 py-2.5 rounded-lg font-label text-sm font-semibold text-accent hover:bg-white/10"
                      >
                        Switch to Seller View
                      </NavLink>
                    )}
                  </>
                )}
              </nav>

              <div className="pt-3 border-t border-white/10">
                {user ? (
                  <button
                    type="button"
                    onClick={handleMobileLogout}
                    className="w-full text-center bg-white/10 border border-red-400/50 text-red-200 py-2.5 rounded-lg font-label text-sm font-semibold hover:bg-red-500/20 cursor-pointer"
                  >
                    Logout
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      to="/login"
                      onClick={closeMobileMenu}
                      className="text-center bg-white/10 border border-white/20 text-white py-2.5 rounded-lg font-label text-sm font-semibold"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      onClick={closeMobileMenu}
                      className="text-center bg-accent text-navy-deep py-2.5 rounded-lg font-label text-sm font-bold"
                    >
                      Register
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

export default Navbar
