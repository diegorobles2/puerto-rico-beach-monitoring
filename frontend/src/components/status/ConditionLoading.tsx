import { Skeleton } from '../ui/skeleton';

export function ConditionLoading() {
  return <div aria-hidden="true" className="condition-loading">
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-4 w-1/2" />
    <div className="grid grid-cols-2 gap-4">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  </div>;
}
