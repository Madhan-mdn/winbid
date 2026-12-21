import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeftRight,
  Bookmark,
  ChevronDown,
  Gavel,
  LayoutDashboard,
  LogOut,
  Store,
  UserCircle2,
} from 'lucide-react'
import { logout } from '../features/authSlice'

function getInitials(fullName = '') {
  return (
    fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'WB'
  )
}

function AccountMenu({ variant = 'dark' }) {
  const user = useSelector((state) => state.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef(null)
  const isDarkBg = variant === 'dark'

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  if (!user) return null

  const closeMenu = () => setIsOpen(false)

  const handleSignOut = () => {
    closeMenu()
    dispatch(logout())
    navigate('/login')
  }

  const isAdmin = user.role === 'admin'
  const isSeller = user.role === 'seller'
  const hasSellerAccess = isSeller || isAdmin
  const isInSellerView = pathname.startsWith('/seller')
  const primaryDashboard =
    isAdmin
      ? '/admin/dashboard'
      : isSeller
        ? '/seller/overview'
        : '/buyer/dashboard'

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Account menu for ${user.fullName}`}
        className={`inline-flex items-center gap-1 rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer ${
          isDarkBg ? 'hover:bg-white/10' : 'hover:bg-surface-container-low'
        }`}
      >
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center font-headline text-xs font-extrabold border-2 transition-colors ${
            isDarkBg
              ? isOpen
                ? 'bg-accent text-navy-deep border-white'
                : 'bg-accent text-navy-deep border-accent/40'
              : 'bg-primary text-white border-primary/20'
          }`}
        >
          {getInitials(user.fullName)}
        </div>
        <ChevronDown
          size={14}
          className={`mr-0.5 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          } ${isDarkBg ? 'text-white/80' : 'text-on-surface-variant'}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="absolute right-0 mt-2.5 w-60 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-(--shadow-elevated) py-1.5 z-50"
          >
            <div className="px-4 py-3 border-b border-outline-variant">
              <p className="font-headline text-sm font-bold text-navy-deep truncate">
                {user.fullName}
              </p>
              <p className="text-xs text-on-surface-variant truncate">{user.email}</p>
              <span className="inline-block mt-1.5 text-[10px] font-bold uppercase tracking-wider bg-accent-soft text-accent-hover border border-accent/30 px-2 py-0.5 rounded-full">
                {user.role}
              </span>
            </div>

            <div className="py-1.5">
              <Link
                to="/profile"
                role="menuitem"
                onClick={closeMenu}
                className="flex items-center gap-2.5 px-4 py-2 text-sm text-on-surface hover:bg-surface transition-colors"
              >
                <UserCircle2 size={15} className="text-primary" aria-hidden="true" />
                <span>My Profile</span>
              </Link>

              <Link
                to={primaryDashboard}
                role="menuitem"
                onClick={closeMenu}
                className="flex items-center gap-2.5 px-4 py-2 text-sm text-on-surface hover:bg-surface transition-colors"
              >
                <LayoutDashboard size={15} className="text-primary" aria-hidden="true" />
                <span>Dashboard</span>
              </Link>

              <Link
                to="/buyer/dashboard?tab=history"
                role="menuitem"
                onClick={closeMenu}
                className="flex items-center gap-2.5 px-4 py-2 text-sm text-on-surface hover:bg-surface transition-colors"
              >
                <Gavel size={15} className="text-primary" aria-hidden="true" />
                <span>Bids</span>
              </Link>

              <Link
                to="/buyer/dashboard?tab=watchlist"
                role="menuitem"
                onClick={closeMenu}
                className="flex items-center gap-2.5 px-4 py-2 text-sm text-on-surface hover:bg-surface transition-colors"
              >
                <Bookmark size={15} className="text-primary" aria-hidden="true" />
                <span>Watchlist</span>
              </Link>

              {hasSellerAccess && (
                <Link
                  to={isInSellerView ? '/' : '/seller/overview'}
                  role="menuitem"
                  onClick={closeMenu}
                  className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-on-surface hover:bg-surface transition-colors"
                >
                  {isInSellerView ? (
                    <>
                      <ArrowLeftRight size={15} className="text-accent-hover" aria-hidden="true" />
                      <span>Switch to Buyer View</span>
                    </>
                  ) : (
                    <>
                      <Store size={15} className="text-accent-hover" aria-hidden="true" />
                      <span>Switch to Seller View</span>
                    </>
                  )}
                </Link>
              )}
            </div>

            <div className="border-t border-outline-variant pt-1">
              <button
                type="button"
                role="menuitem"
                onClick={handleSignOut}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-error hover:bg-error-container/60 transition-colors cursor-pointer"
              >
                <LogOut size={15} aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default AccountMenu
