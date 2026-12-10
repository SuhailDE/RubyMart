export function ProductCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-zinc-200" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-24 bg-zinc-200 rounded" />
        <div className="h-4 w-full bg-zinc-200 rounded" />
        <div className="h-4 w-2/3 bg-zinc-200 rounded" />
        <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
          <div className="h-5 w-16 bg-zinc-200 rounded" />
          <div className="h-8 w-16 bg-zinc-200 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
