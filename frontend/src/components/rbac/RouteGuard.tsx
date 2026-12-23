import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

/** Protect a route: requires a signed-in user (else /signin?returnTo=…), and optionally access to `moduleKey`
 *  (else /no-access?area=… naming the area — A1 §4.2). */
export function RouteGuard({ moduleKey, children }: { moduleKey?: string; children: React.ReactNode }) {
  const { user, canAccessModule } = useAuth();
  const { pathname, search } = useLocation();
  if (!user) return <Navigate to={`/signin?returnTo=${encodeURIComponent(pathname + search)}`} replace />;
  if (moduleKey && !canAccessModule(moduleKey)) return <Navigate to={`/no-access?area=${encodeURIComponent(moduleKey)}`} replace />;
  return <>{children}</>;
}
