import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import BrandLogo from './BrandLogo'
import AccountMenu from './AccountMenu'
import { logout } from '../features/authSlice'

function Navbar() {
  const [searchTerm, setSearchTerm] = useState('')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const user = useSelector((state) => state.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const trimmed = searchTerm.trim()
    setIsMobileMenuOpen(false)
    if (trimmed) {
      navigate(`/auctions?q=${encodeURIComponent(trimmed)}`)
    } else {
      navigate('/auctions')
    }
  }

  const navLinkClass = ({ isActive }) =>
    isActive
      ? 'font-label text-sm font-semibold text-primary border-b-2 border-primary py-1 whitespace-nowrap'
      : 'font-label text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors whitespace-nowrap'

  const closeMobileMenu = () => setIsMobileMenuOpen(false)

  const handleMobileLogout = () => {
    closeMobileMenu()
    dispatch(logout())
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg h-16 lg:h-20 flex items-center justify-between gap-gutter-md">
        <BrandLogo to="/" />

        {/* Desktop Search Bar */}
        <form
          role="search"
          onSubmit={handleSearchSubmit}
          className="hidden md:flex flex-1 max-w-md items-center bg-surface-container-lowest border border-outline-variant rounded focus-within:border-primary focus-within:ring-1 focus-within:ring-primary transition-colors"
        >
          <span
            className="material-symbols-outlined text-on-surface-variant text-[20px] pl-3 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search auctions"
            placeholder="Search laptops, cameras, watches..."
            className="w-full bg-transparent border-0 py-2 pl-2.5 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          <button
            type="submit"
            className="px-3.5 py-2 text-xs font-semibold text-on-surface-variant hover:text-primary border-l border-outline-variant transition-colors shrink-0 cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Desktop Navigation Links & Auth */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-gutter-lg shrink-0">
          <NavLink to="/auctions" className={navLinkClass}>
            Browse Auctions
          </NavLink>
          <NavLink to="/categories" className={navLinkClass}>
            Categories
          </NavLink>
          <div className="h-5 w-px bg-outline-variant" aria-hidden="true" />
          {user ? (
            <AccountMenu />
          ) : (
            <>
              <Link
                to="/login"
                className="font-label text-sm font-semibold text-on-surface hover:text-primary px-2.5 py-2 rounded transition-colors whitespace-nowrap"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center bg-primary text-on-primary px-gutter-md py-2 rounded font-label text-sm font-semibold hover:bg-primary-container transition-colors whitespace-nowrap"
              >
                Register
              </Link>
            </>
          )}
        </nav>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMobileMenuOpen}
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest text-on-surface cursor-pointer"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            {isMobileMenuOpen ? 'close' : 'menu'}
          </span>
        </button>
      </div>

      {/* Collapsible Mobile Menu Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-outline-variant bg-surface-container-low px-gutter-md py-gutter-md flex flex-col gap-3">
          <form
            role="search"
            onSubmit={handleSearchSubmit}
            className="md:hidden flex items-center bg-surface-container-lowest border border-outline-variant rounded focus-within:border-primary"
          >
            <span
              className="material-symbols-outlined text-on-surface-variant text-[20px] pl-3 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search auctions"
              placeholder="Search laptops, cameras, watches..."
              className="w-full bg-transparent border-0 py-2 pl-2 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            />
          </form>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <NavLink
              to="/auctions"
              onClick={closeMobileMenu}
              className={({ isActive }) =>
                isActive
                  ? 'px-3 py-2 rounded font-label text-sm font-semibold bg-primary text-on-primary'
                  : 'px-3 py-2 rounded font-label text-sm font-semibold text-on-surface hover:bg-surface-container'
              }
            >
              Browse Auctions
            </NavLink>
            <NavLink
              to="/categories"
              onClick={closeMobileMenu}
              className={({ isActive }) =>
                isActive
                  ? 'px-3 py-2 rounded font-label text-sm font-semibold bg-primary text-on-primary'
                  : 'px-3 py-2 rounded font-label text-sm font-semibold text-on-surface hover:bg-surface-container'
              }
            >
              Categories
            </NavLink>
            {user && (
              <NavLink
                to={user.role === 'seller' ? '/seller/overview' : '/buyer/dashboard'}
                onClick={closeMobileMenu}
                className="px-3 py-2 rounded font-label text-sm font-semibold text-on-surface hover:bg-surface-container"
              >
                Dashboard
              </NavLink>
            )}
          </nav>

          <div className="pt-2 border-t border-outline-variant">
            {user ? (
              <button
                type="button"
                onClick={handleMobileLogout}
                className="w-full text-center bg-surface-container-lowest border border-error/40 text-error py-2 rounded font-label text-sm font-semibold cursor-pointer"
              >
                Sign Out ({user.fullName})
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={closeMobileMenu}
                  className="text-center bg-surface-container-lowest border border-outline-variant text-on-surface py-2 rounded font-label text-sm font-semibold"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={closeMobileMenu}
                  className="text-center bg-primary text-on-primary py-2 rounded font-label text-sm font-semibold"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar