import { memo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Image as ImageIcon, X, ZoomIn } from 'lucide-react'

const ZOOM_LEVEL = 2.1

function ProductImageMagnifier({ imageUrl, alt, badge = null }) {
  const containerRef = useRef(null)
  const [isHovering, setIsHovering] = useState(false)
  const [cursorPos, setCursorPos] = useState({ x: 50, y: 50 })
  const [mobileZoomOpen, setMobileZoomOpen] = useState(false)

  const handleMouseMove = (e) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return

    const rawX = ((e.clientX - rect.left) / rect.width) * 100
    const rawY = ((e.clientY - rect.top) / rect.height) * 100
    setCursorPos({
      x: Math.max(0, Math.min(100, rawX)),
      y: Math.max(0, Math.min(100, rawY)),
    })
  }

  // Flip the inset zoom window to bottom-left if the cursor moves near bottom-right
  const placeInsetLeft = cursorPos.x > 62 && cursorPos.y > 52

  return (
    <div className="relative">
      <div
        ref={containerRef}
        onMouseEnter={() => imageUrl && setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        onMouseMove={handleMouseMove}
        className="relative aspect-[4/3] bg-surface-container-low border border-outline-variant rounded-2xl overflow-hidden shadow-(--shadow-card) lg:cursor-crosshair"
      >
        {imageUrl ? (
          <AnimatePresence mode="wait">
            <motion.img
              key={imageUrl}
              src={imageUrl}
              alt={alt}
              initial={{ opacity: 0.25 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.25 }}
              transition={{ duration: 0.22 }}
              className="w-full h-full object-contain object-center p-2 select-none"
              draggable={false}
            />
          </AnimatePresence>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-on-surface-variant">
            <ImageIcon size={48} aria-hidden="true" />
            <span className="text-xs">No product photos uploaded</span>
          </div>
        )}

        {/* Compact cursor-tracking target lens (desktop hover only) */}
        {imageUrl && isHovering && (
          <div
            aria-hidden="true"
            style={{
              left: `${Math.max(10, Math.min(90, cursorPos.x))}%`,
              top: `${Math.max(10, Math.min(90, cursorPos.y))}%`,
            }}
            className="hidden lg:block pointer-events-none absolute w-[20%] h-[20%] -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-accent bg-white/20 backdrop-blur-[1px] shadow-sm"
          />
        )}

        {/* Compact, non-overlapping magnified inset INSIDE image bounds (never covers bidding panel) */}
        <AnimatePresence>
          {imageUrl && isHovering && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.14 }}
              aria-hidden="true"
              className={`hidden lg:block absolute bottom-3 z-20 w-[200px] h-[200px] rounded-xl border-2 border-accent bg-white shadow-(--shadow-elevated) overflow-hidden pointer-events-none ${
                placeInsetLeft ? 'left-3' : 'right-3'
              }`}
              style={{
                backgroundImage: `url("${imageUrl}")`,
                backgroundRepeat: 'no-repeat',
                backgroundSize: `${ZOOM_LEVEL * 100}%`,
                backgroundPosition: `${cursorPos.x}% ${cursorPos.y}%`,
              }}
            >
              <span className="absolute bottom-2 left-2 bg-navy-deep/85 text-accent text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                {ZOOM_LEVEL}× Zoom
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {badge && <div className="absolute top-4 left-4 z-10">{badge}</div>}

        {/* Desktop hover hint */}
        {imageUrl && !isHovering && (
          <div className="hidden lg:inline-flex items-center gap-1.5 absolute bottom-3 right-3 bg-navy-deep/80 text-white text-[11px] font-medium px-2.5 py-1 rounded-full backdrop-blur-xs pointer-events-none">
            <ZoomIn size={13} className="text-accent" aria-hidden="true" />
            <span>Hover to zoom</span>
          </div>
        )}

        {/* Mobile / tablet tap-to-zoom button */}
        {imageUrl && (
          <button
            type="button"
            onClick={() => setMobileZoomOpen(true)}
            aria-label="Zoom product image"
            className="lg:hidden inline-flex items-center gap-1.5 absolute bottom-3 right-3 bg-navy-deep/85 text-white text-[11px] font-medium px-2.5 py-1.5 rounded-full backdrop-blur-xs cursor-pointer hover:bg-navy-deep"
          >
            <ZoomIn size={13} className="text-accent" aria-hidden="true" />
            <span>Zoom</span>
          </button>
        )}
      </div>

      {/* Mobile / tablet tap-to-zoom lightbox */}
      <AnimatePresence>
        {mobileZoomOpen && imageUrl && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Zoomed product view"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileZoomOpen(false)}
              className="absolute inset-0 bg-navy-deep/85 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative max-w-2xl w-full rounded-2xl overflow-hidden bg-navy-deep border border-white/15 shadow-(--shadow-elevated)"
            >
              <button
                type="button"
                onClick={() => setMobileZoomOpen(false)}
                aria-label="Close zoom preview"
                className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 text-navy-deep flex items-center justify-center cursor-pointer"
              >
                <X size={18} aria-hidden="true" />
              </button>
              <img
                src={imageUrl}
                alt={alt}
                className="w-full max-h-[80vh] object-contain bg-navy-deep"
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default memo(ProductImageMagnifier)
