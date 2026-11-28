import { Skeleton } from "@/components/ui/skeleton";

const PageSkeleton = () => (
  <div className="min-h-screen bg-background animate-fade-in">
    {/* Header skeleton */}
    <div className="px-6 pt-12 pb-6 space-y-4">
      <Skeleton className="h-8 w-48 rounded-xl" />
      <Skeleton className="h-4 w-64 rounded-lg" />
    </div>

    {/* Content skeleton */}
    <div className="px-6 space-y-4">
      <Skeleton className="h-32 w-full rounded-2xl" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-20 w-full rounded-2xl" />
    </div>

    {/* Bottom nav skeleton */}
    <div className="fixed bottom-0 left-0 right-0 px-6 py-4">
      <div className="flex justify-around">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-10 rounded-full" />
        ))}
      </div>
    </div>
  </div>
);

export default PageSkeleton;
