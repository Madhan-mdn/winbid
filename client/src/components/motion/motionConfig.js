// Shared WinBid Motion timing, easing & viewport configuration
export const WINBID_EASE = [0.22, 1, 0.36, 1]

// Using amount: 'some' guarantees tall sections on mobile always reveal reliably
export const VIEWPORT_ONCE = {
  once: true,
  amount: 'some',
}

export const staggerVariants = {
  hidden: {},
  visible: (stagger = 0.06) => ({
    transition: {
      staggerChildren: stagger,
      delayChildren: 0.04,
    },
  }),
}

export const staggerItemVariants = {
  hidden: {
    opacity: 0,
    y: 16,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.42,
      ease: WINBID_EASE,
    },
  },
}
