import { Card, Skeleton, useLocale } from "@solvfast/ui";

/**
 * Placeholder for a page whose code is still loading. Inside the AppShell it fills only the content area — the
 * sidebar and top bar stay put — so moving between pages never looks like a reload. `fullScreen` is for the
 * moments before the shell exists (first load: session check, auth pages).
 */
export function PageSkeleton({ fullScreen = false }: { fullScreen?: boolean }) {
  const { t } = useLocale();
  const content = (
    <div className="space-y-4 p-4 md:p-6" role="status" aria-busy="true">
      <span className="sr-only">{t("loading")}</span>
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>
      <Card className="space-y-3 p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="hidden h-5 w-24 md:block" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="ms-auto h-5 w-28" />
          </div>
        ))}
      </Card>
    </div>
  );
  return fullScreen ? <div className="sf-app min-h-screen">{content}</div> : content;
}
