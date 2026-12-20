import { useEffect, useState } from 'react'

const MOBILE_MAX_QUERY = '(max-width: 639px)'
const DESKTOP_MIN_QUERY = '(min-width: 1024px)'

function getVisibleSlideCount() {
  if (typeof window === 'undefined') return 3
  if (window.matchMedia(MOBILE_MAX_QUERY).matches) return 1
  if (window.matchMedia(DESKTOP_MIN_QUERY).matches) return 3
  return 2
}

/**
 * Returns the exact number of cards to display per carousel view:
 * - Mobile (< 640px): 1 complete card
 * - Tablet (640px–1023px): 2 cards
 * - Desktop (>= 1024px): 3 cards
 *
 * Uses window.matchMedia directly instead of react-slick's `responsive`
 * prop, which can mis-initialize with desktop slidesToShow on fresh mobile loads.
 */
export function useCarouselSlides() {
  const [maxSlides, setMaxSlides] = useState(() => getVisibleSlideCount())

  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    const mobileQuery = window.matchMedia(MOBILE_MAX_QUERY)
    const desktopQuery = window.matchMedia(DESKTOP_MIN_QUERY)

    const updateSlides = () => {
      setMaxSlides(getVisibleSlideCount())
    }

    updateSlides()
    mobileQuery.addEventListener('change', updateSlides)
    desktopQuery.addEventListener('change', updateSlides)

    return () => {
      mobileQuery.removeEventListener('change', updateSlides)
      desktopQuery.removeEventListener('change', updateSlides)
    }
  }, [])

  return {
    maxSlides,
    isMobile: maxSlides === 1,
  }
}
