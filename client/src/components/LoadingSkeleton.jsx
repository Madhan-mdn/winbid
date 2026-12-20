export function AuctionCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-(--shadow-card)"
    >
      <div className="aspect-[4/3] skeleton-shimmer" />
      <div className="p-4 flex flex-col gap-3">
        <div className="h-3 w-1/3 rounded skeleton-shimmer" />
        <div className="h-5 w-4/5 rounded skeleton-shimmer" />
        <div className="h-3 w-full rounded skeleton-shimmer" />
        <div className="pt-3 border-t border-outline-variant flex items-end justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="h-3 w-16 rounded skeleton-shimmer" />
            <div className="h-5 w-24 rounded skeleton-shimmer" />
          </div>
          <div className="h-6 w-20 rounded skeleton-shimmer" />
        </div>
        <div className="h-9 w-full rounded-lg skeleton-shimmer" />
      </div>
    </div>
  )
}

export function AuctionGridSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <AuctionCardSkeleton key={idx} />
      ))}
    </div>
  )
}
