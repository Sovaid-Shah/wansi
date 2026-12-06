export default function StoreLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 md:px-8" aria-busy="true">
      <div className="mx-auto h-10 w-48 animate-pulse bg-sand" />
      <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-[3/4] animate-pulse bg-sand" />
            <div className="h-3 w-2/3 animate-pulse bg-sand" />
            <div className="h-3 w-1/3 animate-pulse bg-sand" />
          </div>
        ))}
      </div>
    </div>
  );
}
