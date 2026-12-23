import { Suspense } from "react";
import { Outlet, useNavigate, useLocation, NavLink, Navigate } from "react-router-dom";
import { Avatar, AvatarFallback, Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@solvfast/ui";
import { ChevronLeft, ArrowLeft, Languages, Sun, Moon, FolderKanban, Archive, Plus, type LucideIcon } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { initials } from "@/lib/utils";
import { PageSkeleton } from "@/components/layouts/PageSkeleton";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SenaiyMark } from "@/components/ai/SenaiyMark";
import { getImplReturn, implReturnLabelKey } from "@/lib/implementation/returnTo";
import sewarLogo from "@/assets/sewar-logo.png";

export interface AppNavItem { label: { ar: string; en: string }; to: string; icon: LucideIcon; end?: boolean }

/**
 * An app's own shell inside the client's system (I2 §3) — a header with the app's logo + name, a "‹ Workspace"
 * link back to /system, and the client's theme/language/avatar. An optional left sidebar carries the app's nav.
 * No SolvFast (Sewar) sidebar here.
 */
function WorkspaceAppShell({ brand, nav, backArrow }: { brand: { logo?: string; mark?: boolean; name: { ar: string; en: string } }; nav?: AppNavItem[]; backArrow?: boolean }) {
  const { language, t, theme, toggleLanguage, toggleTheme } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAr = language === "ar";
  const loc = (l: { ar: string; en: string }) => (isAr ? l.ar : l.en);
  return (
    <div className="sf-app flex min-h-dvh w-full flex-col bg-background text-foreground" dir={isAr ? "rtl" : "ltr"}>
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-card/70 px-4 backdrop-blur-xl sf-glass">
        {backArrow && (
          <TooltipProvider><Tooltip><TooltipTrigger asChild>
            <button onClick={() => navigate(getImplReturn())} aria-label={t(implReturnLabelKey())} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ArrowLeft className="h-5 w-5 rtl:rotate-180" /></button>
          </TooltipTrigger><TooltipContent>{t(implReturnLabelKey())}</TooltipContent></Tooltip></TooltipProvider>
        )}
        <span className="flex items-center gap-2 font-semibold text-foreground">
          {brand.mark ? <SenaiyMark className="h-7 w-7" /> : brand.logo ? <img src={brand.logo} alt="" className="h-7 w-7 object-contain" /> : null}
          {loc(brand.name)}
        </span>
        {!backArrow && <button onClick={() => navigate("/system")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {isAr ? "مساحة العمل" : "Workspace"}</button>}
        <div className="ms-auto flex items-center gap-1">
          <button onClick={toggleLanguage} aria-label="Language" className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><Languages className="h-[18px] w-[18px]" /></button>
          <button onClick={toggleTheme} aria-label="Theme" className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">{theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</button>
          <Avatar className="h-8 w-8"><AvatarFallback>{initials(user?.name)}</AvatarFallback></Avatar>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        {nav && (
          <aside className="hidden w-56 shrink-0 border-e border-border bg-card/40 p-3 md:block">
            <nav className="space-y-1">
              {nav.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                  <item.icon className="h-4 w-4" /> {loc(item.label)}
                </NavLink>
              ))}
              <button onClick={() => navigate("/build/apps/add")} className="mt-2 flex w-full items-center gap-2 rounded-lg border border-dashed border-primary/40 px-3 py-2 text-sm text-primary hover:bg-primary/5"><Plus className="h-4 w-4" /> {isAr ? "مشروع جديد" : "New project"}</button>
            </nav>
          </aside>
        )}
        <main className="min-h-0 flex-1 overflow-y-auto">
          <ErrorBoundary><Suspense fallback={<PageSkeleton />}><Outlet /></Suspense></ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

export function AppBuilderShell() {
  return <WorkspaceAppShell brand={{ logo: sewarLogo, name: { ar: "منشئ تطبيقات سِوار", en: "Sewar App Builder" } }} nav={[
    { label: { ar: "المشاريع", en: "Projects" }, to: "/system/apps/sewar-app-builder", icon: FolderKanban, end: true },
    { label: { ar: "المؤرشفة", en: "Archived" }, to: "/system/apps/sewar-app-builder?view=archived", icon: Archive },
  ]} />;
}
export function ImplShell() {
  const { user } = useAuth();
  // A1 §4.2 — Senaiy Implementation is for admins (+ anyone given access; portal==admin in the prototype).
  if (user && !user.portal) return <Navigate to="/no-access?area=implementation" replace />;
  return <WorkspaceAppShell brand={{ mark: true, name: { ar: "تنفيذ سيناي", en: "Senaiy Implementation" } }} backArrow />;
}
