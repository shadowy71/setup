import { Skeleton, SkeletonList } from '@/components/ui';

export default function ExploreLoading() {
  return <div role="status" aria-label="Loading Explore" className="flex flex-col gap-4"><Skeleton className="h-8 w-36" /><Skeleton className="h-12 w-full" /><SkeletonList rows={3} /></div>;
}
