import { createContext, useCallback, useContext, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertCircle, Bookmark, CheckCircle2, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

const VARIANT_CONFIG = {
  success: {
    icon: CheckCircle2,
    border: 'border-emerald-400/50',
    iconClass: 'text-emerald-400',
    label: 'Success',
  },
  error: {
    icon: AlertCircle,
    border: 'border-red-400/60',
    iconClass: 'text-red-400',
    label: 'Notice',
  },
  info: {
    icon: Info,
    border: 'border-accent/50',
    iconClass: 'text-accent',
    label: 'Update',
  },
  watchlist: {
    icon: Bookmark,
    border: 'border-accent/60',
    iconClass: 'text-accent',
    label: 'Watchlist',
  },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    (message, variant = 'info', duration = 3500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev.slice(-2), { id, message, variant }])
      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }, duration)
      }
    },
    []
  )

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100%-2.5rem)] pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const cfg = VARIANT_CONFIG[toast.variant] || VARIANT_CONFIG.info
            const Icon = cfg.icon
            return (
              <motion.div
                key={toast.id}
                role="status"
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                className={`pointer-events-auto bg-navy-deep text-white border ${cfg.border} rounded-xl shadow-(--shadow-elevated) px-4 py-3 flex items-start gap-3`}
              >
                <Icon
                  size={18}
                  className={`${cfg.iconClass} shrink-0 mt-0.5`}
                  aria-hidden="true"
                />
                <div className="flex-1 min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-white/60">
                    {cfg.label}
                  </span>
                  <p className="text-xs text-white/95 leading-snug mt-0.5">
                    {toast.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss toast"
                  className="text-white/50 hover:text-white cursor-pointer shrink-0"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    return {
      showToast: () => {},
      dismissToast: () => {},
    }
  }
  return ctx
}
