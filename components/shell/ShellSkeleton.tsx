import { Skeleton } from "@/components/ui/Feedback";

export function ShellSkeleton() {
  return (
    <div className="flex min-h-dvh" aria-busy="true" aria-label="Loading workspace">
      <div className="hidden w-64 shrink-0 bg-panel p-4 lg:block">
        <Skeleton className="h-9 w-36 bg-panel-foreground/10" />
        <div className="mt-8 space-y-2">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-full bg-panel-foreground/10" />
          ))}
        </div>
      </div>
      <div className="flex-1">
        <div className="h-16 border-b border-border" />
        <div className="mx-auto max-w-[1320px] px-4 py-8 md:px-9">
          <PageSkeleton />
        </div>
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-72" />
      <Skeleton className="mt-3 h-4 w-96 max-w-full" />
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[148px] rounded-card" />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-96 rounded-card" />
        <Skeleton className="h-96 rounded-card" />
      </div>
    </div>
  );
}
