import { useRef } from 'react'
import SlickSlider from 'react-slick'
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react'
import { Reveal } from '../motion/MotionPrimitives'
import AuctionCard from '../AuctionCard'
import { useCarouselSlides } from '../../hooks/useCarouselSlides'

// Vite 8 / Rolldown wraps react-slick's CommonJS __esModule export as { default: Slider }
const Slider = typeof SlickSlider === 'function' ? SlickSlider : SlickSlider?.default

function TopAuctionsCarousel({
  auctions = [],
  watchedIds = new Set(),
  onWatchlistChange = null,
}) {
  const sliderRef = useRef(null)
  const { maxSlides, isMobile } = useCarouselSlides()

  if (auctions.length === 0) return null

  const slidesToShow = Math.min(maxSlides, auctions.length)
  const hasMultiplePages = auctions.length > slidesToShow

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
    autoplay: hasMultiplePages,
    autoplaySpeed: 4200,
    pauseOnHover: true,
    pauseOnFocus: true,
  }

  return (
    <section className="py-12 sm:py-14 lg:py-16 border-b border-outline-variant bg-surface overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header + Custom Arrows */}
        <Reveal className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 font-label text-xs font-bold text-accent-hover uppercase tracking-wider mb-1">
              <Flame size={14} aria-hidden="true" />
              Top Auctions
            </span>
            <h2 className="font-headline text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-deep">
              Most Active Lots Right Now
            </h2>
            <p className="text-sm text-on-surface-variant mt-1">
              Discover the items buyers are competing for most fiercely today.
            </p>
          </div>

          {hasMultiplePages && (
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => sliderRef.current?.slickPrev()}
                aria-label="Previous top auctions slide"
                className="w-10 h-10 rounded-full bg-surface-container-lowest border border-outline-variant text-navy-deep shadow-(--shadow-card) flex items-center justify-center hover:bg-primary hover:text-white hover:border-primary transition-colors cursor-pointer"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => sliderRef.current?.slickNext()}
                aria-label="Next top auctions slide"
                className="w-10 h-10 rounded-full bg-surface-container-lowest border border-outline-variant text-navy-deep shadow-(--shadow-card) flex items-center justify-center hover:bg-primary hover:text-white hover:border-primary transition-colors cursor-pointer"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </Reveal>

        <div className={`winbid-carousel ${hasMultiplePages ? 'pb-8' : 'pb-2'}`}>
          <Slider
            key={`top-auctions-${slidesToShow}-${auctions.length}`}
            ref={sliderRef}
            {...settings}
          >
            {auctions.map((auction) => (
              <div key={auction.id}>
                <AuctionCard
                  auction={auction}
                  isWatchedInitial={watchedIds.has(auction.id)}
                  onWatchlistChange={onWatchlistChange}
                />
              </div>
            ))}
          </Slider>
        </div>
      </div>
    </section>
  )
}

export default TopAuctionsCarousel
