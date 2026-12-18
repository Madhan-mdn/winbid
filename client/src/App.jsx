function App() {
  return (
    <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-gutter-lg">
      <div className="max-w-md w-full bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <span className="font-headline text-2xl font-semibold tracking-tight text-on-surface">
            WinBid
          </span>
          <span className="bg-success-container text-on-success-container px-2.5 py-0.5 rounded-full text-xs font-semibold">
            Setup Verified
          </span>
        </div>

        <p className="text-sm text-on-surface-variant">
          React, Vite, and Tailwind design tokens are configured and ready.
        </p>

        <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between">
          <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
            Sample Bid Format
          </span>
          <span className="font-mono text-sm font-medium text-primary tabular-nums">
            ₹1,38,500
          </span>
        </div>
      </div>
    </div>
  )
}

export default App
