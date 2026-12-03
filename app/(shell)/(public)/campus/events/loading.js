import { Skeleton, SkeletonList } from '@/components/ui';

export default function EventsLoading() {
  return <div role="status" aria-label="Loading events" className="flex flex-col gap-4"><Skeleton className="h-8 w-32" /><Skeleton className="h-10 w-28" /><SkeletonList rows={3} /></div>;
}
