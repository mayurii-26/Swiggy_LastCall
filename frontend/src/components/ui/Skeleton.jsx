export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} />;
}

export function RestaurantCardSkeleton() {
  return (
    <div className="rounded-2xl overflow-hidden bg-[#1C1C1E]">
      <div className="skeleton card-photo w-full" />
      <div className="p-3 space-y-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
  );
}

export function DishRowSkeleton() {
  return (
    <div className="flex gap-3 py-3 border-b border-[#2C2C2E]">
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-2/3" />
      </div>
      <Skeleton className="w-24 h-24 rounded-2xl shrink-0" />
    </div>
  );
}
