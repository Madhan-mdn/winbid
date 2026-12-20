import { motion } from 'motion/react'
import {
  VIEWPORT_ONCE,
  WINBID_EASE,
  staggerItemVariants,
  staggerVariants,
} from './motionConfig'

export function Reveal({
  children,
  delay = 0,
  y = 18,
  duration = 0.48,
  className = '',
  as = 'div',
}) {
  const Component = motion[as] || motion.div

  return (
    <Component
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration, delay, ease: WINBID_EASE }}
      className={className}
    >
      {children}
    </Component>
  )
}

export function FadeIn({
  children,
  delay = 0,
  duration = 0.42,
  className = '',
  useViewport = true,
}) {
  const animationProps = useViewport
    ? { whileInView: { opacity: 1 }, viewport: VIEWPORT_ONCE }
    : { animate: { opacity: 1 } }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      {...animationProps}
      transition={{ duration, delay, ease: WINBID_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function StaggerContainer({
  children,
  stagger = 0.06,
  className = '',
  animateImmediately = false,
}) {
  const triggerProps = animateImmediately
    ? { animate: 'visible' }
    : { whileInView: 'visible', viewport: VIEWPORT_ONCE }

  return (
    <motion.div
      variants={staggerVariants}
      custom={stagger}
      initial="hidden"
      {...triggerProps}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({ children, className = '' }) {
  return (
    <motion.div variants={staggerItemVariants} className={className}>
      {children}
    </motion.div>
  )
}

export function ImageReveal({
  children,
  delay = 0,
  duration = 0.62,
  className = '',
  animateImmediately = false,
}) {
  const triggerProps = animateImmediately
    ? { animate: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1 } }
    : {
        whileInView: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1 },
        viewport: VIEWPORT_ONCE,
      }

  return (
    <motion.div
      initial={{ opacity: 0, clipPath: 'inset(6% 0% 0% 0%)', scale: 1.03 }}
      {...triggerProps}
      transition={{ duration, delay, ease: WINBID_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function PageTransition({ routeKey, children, className = '' }) {
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: WINBID_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
