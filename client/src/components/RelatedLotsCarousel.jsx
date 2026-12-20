import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import SlickSlider from 'react-slick'
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import { Reveal } from './motion/MotionPrimitives'
import AuctionCard from './AuctionCard'
import { useCarouselSlides } from '../hooks/useCarouselSlides'
import { fetchRelatedAuctions } from '../services/auctionService'
import { fetchMyWatchlist } from '../services/dashboardService'

// Vite 8 / Rolldown wraps react-slick's CommonJS __esModule export as { default: Slider }
const Slider = typeof SlickSlider === 'function' ? SlickSlider : SlickSlider?.default

function RelatedLotsCarousel({ auctionId }) {
  const user = useSelector((state) => state.auth.user)
  const sliderRef = useRef(null)
  const { maxSlides, isMobile } = useCarouselSlides()
  const [lots, setLots] = useState([])
  const [watchedIds, setWatchedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isCurrent = true

    fetchRelatedAuctions(auctionId, 8)
      .then((items) => {
        if (isCurrent) setLots(items)
      })
      .catch(() => {
        if (isCurrent) setLots([])
      })
      .finally(() => {
        if (isCurrent) setLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [auctionId])

  useEffect(() => {
    if (!user) return undefined
    let isCurrent = true
    fetchMyWatchlist()
      .then((items) => {
        if (isCurrent) setWatchedIds(new Set(items.map((w) => w.auctionId)))
      })
      .catch(() => {})
    return () => {
      isCurrent = false
    }
  }, [user])

  const handleWatchlistChange = useCallback((id, saved) => {
    setWatchedIds((prev) => {
      const next = new Set(prev)
      if (saved) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])

  if (loading || lots.length === 0) return null

  const slidesToShow = Math.min(maxSlides, lots.length)
  const hasMultiplePages = lots.length > slidesToShow

  const settings = {
    dots: hasMultiplePages,
    arrows: false,
    infinite: hasMultiplePages,
    speed: 420,
    slidesToShow,
    slidesToScroll: 1,
    centerMode: false,
    variableWidth: false,
    swipe: true,
    touchMove: true,
    swipeToSlide: !isMobile,
    touchThreshold: 8,
  }

  return (
    <Reveal as="section" className="mt-8 sm:mt-10 pt-8 sm:pt-10 border-t border-outline-variant w-full min-w-0 overflow-x-clip">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 font-label text-xs font-bold text-accent-hover uppercase tracking-wider mb-1">
            <Sparkles size={14} aria-hidden="true" />
            You May Also Like
          </span>
          <h2 className="font-headline text-2xl font-extrabold tracking-tight text-navy-deep">
            Related Lots
          </h2>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Similar active auctions picked from the same category and price range.
          </p>
        </div>

        {hasMultiplePages && (
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => sliderRef.current?.slickPrev()}
              aria-label="Previous related lots"
              className="w-9 h-9 rounded-full bg-surface-container-lowest border border-outline-variant text-navy-deep shadow-(--shadow-card) flex items-center justify-center hover:bg-primary hover:text-white hover:border-primary transition-colors cursor-pointer"
            >
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => sliderRef.current?.slickNext()}
              aria-label="Next related lots"
              className="w-9 h-9 rounded-full bg-surface-container-lowest border border-outline-variant text-navy-deep shadow-(--shadow-card) flex items-center justify-center hover:bg-primary hover:text-white hover:border-primary transition-colors cursor-pointer"
            >
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className={`winbid-carousel ${hasMultiplePages ? 'pb-8' : 'pb-2'}`}>
        <Slider
          key={`related-lots-${slidesToShow}-${lots.length}`}
          ref={sliderRef}
          {...settings}
        >
          {lots.map((lot) => (
            <div key={lot.id}>
              <AuctionCard
                auction={lot}
                isWatchedInitial={user ? watchedIds.has(lot.id) : false}
                onWatchlistChange={handleWatchlistChange}
              />
            </div>
          ))}
        </Slider>
      </div>
    </Reveal>
  )
}

export default memo(RelatedLotsCarousel)
