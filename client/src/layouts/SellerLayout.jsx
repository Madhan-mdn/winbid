import { Link, Outlet, useLocation } from 'react-router-dom'
import SellerNavbar from '../components/SellerNavbar'

const ROUTE_META = {
  '/seller/overview': {
    label: 'Seller Overview',
    status: null,
  },
  '/seller/create-auction': {
    label: 'Create Auction',
    status: 'Draft · Client-side validation active',
  },
  '/seller/auctions': {
    label: 'My Auctions',
    status: null,
  },
  '/seller/earnings': {
    label: 'Sales & Earnings',
    status: null,
  },
}

function SellerLayout() {
  const { pathname } = useLocation()
  const meta = ROUTE_META[pathname] || { label: 'Overview', status: null }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SellerNavbar />

      {/* Slim Utility / Breadcrumb Strip Below Main Horizontal Navbar */}
      <div className="bg-surface-container-low border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-2 flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            <Link
              to="/seller/overview"
              className="hover:text-on-surface transition-colors"
            >
              Seller Dashboard
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-on-surface">{meta.label}</span>
          </div>

          {meta.status && (
            <span className="font-mono text-xs text-on-surface-variant bg-surface-container-lowest border border-outline-variant px-2.5 py-0.5 rounded">
              {meta.status}
            </span>
          )}
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl">
        <Outlet />
      </main>
    </div>
  )
}

export default SellerLayout