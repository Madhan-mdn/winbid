import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

const DEFAULT_USER = {
  initials: 'AK',
  fullName: 'Aarav Kulkarni',
  email: 'aarav.k@example.com',
}

function AccountMenu({ user = DEFAULT_USER }) {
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

  const closeMenu = () => setIsOpen(false)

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
          {user.initials}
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
            <p className="text-xs text-on-surface-variant truncate">
              {user.email}
            </p>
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
            <Link
              to="/login"
              role="menuitem"
              onClick={closeMenu}
              className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-error hover:bg-error-container/50 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                logout
              </span>
              <span>Sign Out</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

export default AccountMenu