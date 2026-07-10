export function ProductSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3">
          <div className="skeleton aspect-[3/4] rounded-2xl" />
          <div className="skeleton h-3 w-1/3 rounded" />
          <div className="skeleton h-5 w-4/5 rounded" />
          <div className="skeleton h-4 w-1/4 rounded" />
        </div>
      ))}
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="text-center">
        <div className="font-display text-3xl tracking-[0.3em] mb-4 animate-pulse">LOOMIFY</div>
        <div className="h-0.5 w-24 mx-auto bg-gradient-to-r from-transparent via-gold to-transparent" />
      </div>
    </div>
  );
}
