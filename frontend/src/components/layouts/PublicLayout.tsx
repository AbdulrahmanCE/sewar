import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { PageSkeleton } from "@/components/layouts/PageSkeleton";
import { ErrorBoundary } from "@/components/ErrorBoundary";

/**
 * Public, scrollable surface (O1): the landing page and the customer-onboarding entry take the whole window
 * with NO Sewar sidebar. Unlike FullScreenLayout it does NOT lock the height — these pages scroll normally.
 * Each page brings its own `.sf-app` background + header/footer.
 */
export function PublicLayout() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageSkeleton />}>
        <Outlet />
      </Suspense>
    </ErrorBoundary>
  );
}
