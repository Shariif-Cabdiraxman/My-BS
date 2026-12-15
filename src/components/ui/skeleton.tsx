import * as React from "react";
import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("skeleton-shimmer rounded-full", className)}
      aria-hidden="true"
      {...props}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading workspace">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2.5">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-3 w-56" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-36 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-border/80 bg-card p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-7 rounded-lg" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-2.5 w-32" />
            </div>
          </div>
        ))}
      </div>

      {/* Cashflow Chart + Grade Progress */}
      <div className="grid gap-4 lg:grid-cols-7">
        <div className="rounded-xl border border-border/80 bg-card p-5 space-y-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-2.5 w-52" />
            </div>
            <Skeleton className="h-5 w-20 rounded-md" />
          </div>
          <Skeleton className="h-[220px] w-full rounded-xl" />
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-5 space-y-5 lg:col-span-3">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-2.5 w-44" />
          </div>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="flex justify-between">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-3 w-10" />
                </div>
                <Skeleton className="h-2 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Feed Cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, c) => (
          <div key={c} className="rounded-xl border border-border/80 bg-card p-5 space-y-3.5">
            <Skeleton className="h-4 w-36" />
            {Array.from({ length: 3 }).map((_, r) => (
              <div key={r} className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-2.5 w-24" />
                  </div>
                </div>
                <Skeleton className="h-3.5 w-16" />
              </div>
            ))}
          </div>
        ))}
      </div>
      <span className="sr-only">Loading dashboard content...</span>
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      className="rounded-xl border border-border/80 bg-card p-5 space-y-4"
      role="status"
      aria-label="Loading records"
    >
      <div className="flex items-center justify-between gap-2 pb-1">
        <Skeleton className="h-9 w-64 rounded-lg" />
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-t border-border/50 pt-3.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 flex-1 max-w-[200px]" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-5 w-16 rounded-md" />
          <Skeleton className="h-3 w-20 ml-auto" />
        </div>
      ))}
    </div>
  );
}

export { Skeleton };
