import { Link, Outlet, useLocation } from 'react-router-dom'
import SellerNavbar from '../components/SellerNavbar'
import Footer from '../components/Footer'
import BackToTop from '../components/BackToTop'
import { PageTransition } from '../components/motion/MotionPrimitives'

const ROUTE_META = {
  '/seller/overview': { label: 'Seller Overview', status: null },
  '/seller/create-auction': { label: 'Create Auction', status: 'Terms lock after first bid' },
  '/seller/auctions': { label: 'Auctions', status: null },
  '/seller/earnings': { label: 'Sales & Earnings', status: null },
}

function SellerLayout() {
  const { pathname } = useLocation()
  const meta =
    ROUTE_META[pathname] ||
    (pathname.endsWith('/edit')
      ? { label: 'Edit Auction', status: 'Pricing locks after first bid' }
      : { label: 'Overview', status: null })

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <SellerNavbar />

      <div className="bg-surface-container-low border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            <Link to="/seller/overview" className="hover:text-primary font-medium transition-colors">
              Seller Dashboard
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-navy-deep">{meta.label}</span>
          </div>

          {meta.status && (
            <span className="font-numeric text-xs font-medium text-primary bg-surface-container-lowest border border-outline-variant px-2.5 py-0.5 rounded-full">
              {meta.status}
            </span>
          )}
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageTransition routeKey={pathname}>
          <Outlet />
        </PageTransition>
      </main>
      <Footer />
      <BackToTop />
    </div>
  )
}

export default SellerLayout
