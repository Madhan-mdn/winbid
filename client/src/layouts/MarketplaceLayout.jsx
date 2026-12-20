import { Outlet, useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import BackToTop from '../components/BackToTop'
import { PageTransition } from '../components/motion/MotionPrimitives'

function MarketplaceLayout() {
  const { pathname } = useLocation()

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Slim Brand Announcement Strip */}
      <div className="bg-accent text-navy-deep border-b border-accent-hover/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 text-center">
          <p className="font-headline text-[11px] sm:text-xs font-bold tracking-wide">
            Discover something extraordinary. Make your winning bid.
          </p>
        </div>
      </div>

      <Navbar />

      <main className="flex-1">
        <PageTransition routeKey={pathname}>
          <Outlet />
        </PageTransition>
      </main>

      <Footer />
      <BackToTop />
    </div>
  )
}

export default MarketplaceLayout
