import { useNavigate } from "react-router-dom";
import { PageHeader as DsPageHeader } from "@solvfast/ui";

/**
 * Consistent page header used across the whole app — the design system's PageHeader (@solvfast/ui). Layout
 * (start → end): [ back ] [ title / subtitle / meta ] …………… [ actions ]. Inside the AppShell a text title becomes the
 * glass top bar's title (one title per page); a node title (e.g. an EditableTitle) stays in place.
 * Pass `backTo` (a route) or `onBack` (a handler) to show the back button (RTL-aware arrow).
 * `meta` renders a details row under the title — used to surface record details (health, dates, owner…).
 */
export function PageHeader({
  title,
  subtitle,
  meta,
  actions,
  backTo,
  onBack,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  backTo?: string;
  onBack?: () => void;
  className?: string;
}) {
  const navigate = useNavigate();
  const handleBack = onBack ?? (backTo !== undefined ? () => navigate(backTo) : undefined);
  // House rule (R1): no bar/container behind page-header rows — strip the design system's card background,
  // border and inset padding so the header sits flush on the page, with no navy rectangle.
  const flush = `!bg-transparent !border-0 !px-0 md:!px-0 !py-0 ${className ?? ""}`.trim();
  return <DsPageHeader title={title} subtitle={subtitle} meta={meta} actions={actions} onBack={handleBack} className={flush} />;
}
