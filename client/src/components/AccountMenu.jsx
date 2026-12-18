import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logout } from '../features/authSlice'

function getInitials(fullName = '') {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'WB'
}

function AccountMenu() {
  const user = useSelector((state) => state.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef(null)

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

  const isSellerOrAdmin = user.role === 'seller' || user.role === 'admin'

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="inline-flex items-center gap-2.5 rounded px-2 py-1.5 hover:bg-surface-container-low transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
      >
        <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label text-xs font-semibold shrink-0">
          {getInitials(user.fullName)}
        </div>
        <span className="hidden xl:block font-label text-sm font-semibold text-on-surface whitespace-nowrap">
          {user.fullName}
        </span>
        <span
          className="material-symbols-outlined text-on-surface-variant text-[18px]"
          aria-hidden="true"
        >
          {isOpen ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 bg-surface-container-lowest border border-outline-variant rounded-md py-1.5 z-40"
        >
          <div className="px-3.5 py-2.5 border-b border-outline-variant">
            <p className="font-label text-sm font-semibold text-on-surface truncate">
              {user.fullName}
            </p>
            <p className="text-xs text-on-surface-variant truncate">{user.email}</p>
            <span className="inline-block mt-1 text-[11px] font-semibold uppercase tracking-wider bg-surface-container-low border border-outline-variant text-on-surface-variant px-2 py-0.5 rounded">
              {user.role}
            </span>
          </div>

          <div className="py-1">
            <Link
              to="/buyer/dashboard"
              role="menuitem"
              onClick={closeMenu}
              className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-on-surface hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
                swap_horiz
              </span>
              <span>Switch to Buyer View</span>
            </Link>

            {isSellerOrAdmin && (
              <Link
                to="/seller/overview"
                role="menuitem"
                onClick={closeMenu}
                className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-on-surface hover:bg-surface-container-low transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
                  dashboard
                </span>
                <span>Seller Dashboard</span>
              </Link>
            )}

            {user.role === 'admin' && (
              <Link
                to="/admin/dashboard"
                role="menuitem"
                onClick={closeMenu}
                className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-on-surface hover:bg-surface-container-low transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
                  admin_panel_settings
                </span>
                <span>Admin Console</span>
              </Link>
            )}

            <Link
              to="/"
              role="menuitem"
              onClick={closeMenu}
              className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-on-surface hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
                storefront
              </span>
              <span>Marketplace Home</span>
            </Link>
          </div>

          <div className="border-t border-outline-variant pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-error hover:bg-error-container/50 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                logout
              </span>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default AccountMenu