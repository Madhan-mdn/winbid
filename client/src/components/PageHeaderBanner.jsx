import { motion } from 'motion/react'
import { WINBID_EASE } from './motion/motionConfig'

function PageHeaderBanner({
  eyebrow = null,
  title,
  description = null,
  action = null,
  children = null,
  compact = false,
}) {
  return (
    <section className="relative overflow-hidden bg-winbid-navy-gradient text-white border-b border-white/10">
      <div
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-accent/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className={`relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${
          compact ? 'py-8' : 'py-10 lg:py-12'
        }`}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            {eyebrow && (
              <motion.span
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: WINBID_EASE }}
                className="inline-flex items-center gap-1.5 font-label text-xs font-bold text-accent uppercase tracking-wider mb-1.5"
              >
                {eyebrow}
              </motion.span>
            )}
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.05, ease: WINBID_EASE }}
              className="font-headline text-3xl lg:text-[40px] lg:leading-[46px] font-extrabold tracking-tight text-white"
            >
              {title}
            </motion.h1>
            {description && (
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.12, ease: WINBID_EASE }}
                className="text-sm text-white/75 mt-1.5 leading-relaxed"
              >
                {description}
              </motion.p>
            )}
          </div>
          {action && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.16, ease: WINBID_EASE }}
              className="shrink-0"
            >
              {action}
            </motion.div>
          )}
        </div>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  )
}

export default PageHeaderBanner
