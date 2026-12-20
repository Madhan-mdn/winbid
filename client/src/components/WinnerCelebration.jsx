import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Confetti from 'react-confetti'
import { motion } from 'motion/react'
import { ArrowRight, PartyPopper, Trophy } from 'lucide-react'
import { formatINR } from '../utils/formatCurrency'

const CONFETTI_COLORS = ['#142D4E', '#0B1D33', '#E9A23B', '#F4F1EA', '#FFFFFF', '#D48D24']

function WinnerCelebration({ auction, currentUser }) {
  const [viewport, setViewport] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  })
  const [showConfetti, setShowConfetti] = useState(true)

  useEffect(() => {
    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', handleResize)
    const timer = setTimeout(() => setShowConfetti(false), 6500)
    return () => {
      window.removeEventListener('resize', handleResize)
      clearTimeout(timer)
    }
  }, [])

  // Only celebrate when backend has officially completed the auction with a winner
  if (!auction || auction.status !== 'completed' || !auction.winner) {
    return null
  }

  const isWinner = Boolean(currentUser && currentUser.id === auction.winner.id)
  const isSellerOrAdmin = Boolean(
    currentUser && (currentUser.id === auction.sellerId || currentUser.role === 'admin')
  )
  const shouldLaunchConfetti = showConfetti && (isWinner || isSellerOrAdmin)

  const finalPrice = auction.currentHighestBid ?? auction.startingPrice

  return (
    <>
      {shouldLaunchConfetti && (
        <div className="pointer-events-none fixed inset-0 z-50">
          <Confetti
            width={viewport.width}
            height={viewport.height}
            recycle={false}
            numberOfPieces={240}
            gravity={0.22}
            colors={CONFETTI_COLORS}
          />
        </div>
      )}

      <motion.section
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="rounded-2xl overflow-hidden bg-gradient-to-br from-navy-deep via-primary to-navy-soft text-white border border-accent/40 shadow-(--shadow-elevated) p-6 flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-accent text-navy-deep flex items-center justify-center shrink-0">
              {isWinner ? (
                <PartyPopper size={22} aria-hidden="true" />
              ) : (
                <Trophy size={22} aria-hidden="true" />
              )}
            </span>
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-accent">
                {isWinner ? 'Congratulations — You Won!' : 'Official Auction Result'}
              </span>
              <h2 className="font-headline text-lg sm:text-xl font-extrabold text-white">
                {isWinner
                  ? 'Winning Bid Confirmed'
                  : isSellerOrAdmin
                    ? `Sold to ${auction.winner.fullName}`
                    : 'Auction Completed'}
              </h2>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-white/10 border border-white/15 rounded-xl p-3.5">
          {auction.images?.[0]?.imageUrl && (
            <img
              src={auction.images[0].imageUrl}
              alt={auction.title}
              className="w-16 h-16 rounded-lg object-cover border border-white/20 shrink-0"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-headline text-sm font-bold text-white truncate">
              {auction.title}
            </p>
            <p className="text-xs text-white/75 mt-0.5">
              {isWinner
                ? 'This lot is now recorded under your Won Auctions.'
                : isSellerOrAdmin
                  ? `Final winner: ${auction.winner.fullName}`
                  : 'This auction has officially ended.'}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="block text-[10px] uppercase tracking-wider text-white/60">
              Winning Bid
            </span>
            <span className="font-numeric text-lg font-bold text-accent tabular-nums">
              {formatINR(finalPrice)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isWinner && (
            <Link
              to="/buyer/dashboard"
              className="inline-flex items-center gap-1.5 bg-accent text-navy-deep px-4 py-2 rounded-lg font-label text-xs font-bold hover:bg-accent-hover transition-colors"
            >
              <span>View Won Auctions</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
          {isSellerOrAdmin && (
            <Link
              to="/seller/earnings"
              className="inline-flex items-center gap-1.5 bg-accent text-navy-deep px-4 py-2 rounded-lg font-label text-xs font-bold hover:bg-accent-hover transition-colors"
            >
              <span>Open Sales &amp; Earnings</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
          <Link
            to="/auctions"
            className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 text-white px-4 py-2 rounded-lg font-label text-xs font-semibold hover:bg-white/20 transition-colors"
          >
            <span>Explore More Auctions</span>
          </Link>
        </div>
      </motion.section>
    </>
  )
}

export default WinnerCelebration
