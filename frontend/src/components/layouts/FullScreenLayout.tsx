import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { PageSkeleton } from "@/components/layouts/PageSkeleton";
import { ErrorBoundary } from "@/components/ErrorBoundary";

/**
 * Bare full-screen surface (brief §4.3): the build screen, the Add-app wizard and the Implementation screen take
 * the whole window with NO Sewar sidebar. Each page renders its own top bar + a "‹ My Apps" back link.
 */
export function FullScreenLayout() {
  return (
    <div className="sf-app flex h-dvh w-full flex-col overflow-hidden bg-background text-foreground">
      <ErrorBoundary>
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
