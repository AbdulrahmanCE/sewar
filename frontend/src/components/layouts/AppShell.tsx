import { Suspense, useMemo } from "react";
import { Outlet, useLocation, useNavigate, Navigate } from "react-router-dom";
import { toast } from "sonner";
import { LogOut, User as UserIcon, Home, Bell, SlidersHorizontal } from "lucide-react";
import solvfastLogo from "@/assets/solvfast-logo.png";
import {
  AppShell as DsAppShell,
  defaultIsActive,
  type IsActive,
  type NavItem,
  Avatar,
  AvatarFallback,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@solvfast/ui";
import { MODULES } from "@/config/modules";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { ROLES } from "@/lib/rbac";
import { initials } from "@/lib/utils";
import { PageSkeleton } from "@/components/layouts/PageSkeleton";
import { ErrorBoundary } from "@/components/ErrorBoundary";

// Brand: the SolvFast logo + "SolvFast" wordmark on the design system's brand tile.
const BRAND = { name: { en: "SolvFast", ar: "سولففاست" }, logoSrc: solvfastLogo, logoClassName: "w-11 h-11", href: "/overview" };

// Overview is the workspace home ("/overview"); it is active only on an exact match (never as a prefix).
const isActive: IsActive = (item, path) => (item.href === "/overview" ? path === "/overview" : defaultIsActive(item, path));

// A sibling that lives under an item's href owns that sub-tree ("All Items" /items vs "My Items" /items/mine),
// so the item must not also read as active there.
function withSiblingExcludes(children: NavItem[]): NavItem[] {
  return children.map((c) => {
    const owned = children.filter((s) => s !== c && s.href && c.href && s.href.startsWith(`${c.href}/`)).map((s) => s.href!);
    return owned.length ? { ...c, exclude: owned } : c;
  });
}

/**
 * The authenticated app shell — the design system's AppShell (@solvfast/ui): sidebar with the RBAC-filtered
 * modules from `src/config/modules.ts` (desktop), glass top bar with search + language/theme toggles, one scrolling
 * <main>, mobile bottom nav with a "More" sheet. Don't rebuild the shell — change modules/brand/menu here.
 */
export function AppShell() {
  const { t, language } = useApp();
  const { user, logout, setRole, canAccessModule, can } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAr = language === "ar";

  const items: NavItem[] = useMemo(
    () => [
      // Sewar's nav is fully custom (Overview is the "/" home); no separate injected Home item.
      ...MODULES.filter((m) => canAccessModule(m.key)).map((m) => ({
        id: m.key,
        label: { en: m.label_en, ar: m.label_ar },
        icon: m.icon,
        href: m.route,
        children: withSiblingExcludes(
          m.nav
            .filter((item) => !item.permission || can(item.permission))
            .map((item) => ({ id: item.to, label: { en: item.label_en, ar: item.label_ar }, icon: item.icon, href: item.to }))
        ),
      })),
    ],
    [canAccessModule, can]
  );

  // A1 §4.2 — an employee (no portal access) who opens a portal URL directly → No access, naming the area.
  // Their own Settings (Profile / Notifications / Security) stay open to everyone.
  const memberAllowed = /^\/settings\/(profile|notifications|security)/.test(pathname);
  if (user && !user.portal && !memberAllowed) {
    const area = pathname.startsWith("/billing") ? "billing" : pathname.startsWith("/marketplace") ? "marketplace"
      : pathname.startsWith("/help") ? "support" : pathname.startsWith("/settings") ? "settings"
      : pathname.startsWith("/my-site") ? "my_site" : "overview";
    return <Navigate to={`/no-access?area=${area}`} replace />;
  }

  const headerExtras = (
    <div className="flex items-center gap-1">
      <button onClick={() => navigate("/overview")} aria-label={t("home")} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
        <Home className="h-[18px] w-[18px]" />
      </button>
      <button aria-label={t("notifications")} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
        <Bell className="h-[18px] w-[18px]" />
      </button>
    </div>
  );

  const userMenu = user && (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center rounded-full p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={user.name}
        >
          <Avatar className="h-8 w-8">
            <AvatarFallback>{initials(user.name)}</AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="truncate text-sm font-medium text-foreground">{user.name}</div>
          <div className="truncate text-xs text-muted-foreground">{user.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate("/settings/profile")}>
          <UserIcon className="h-4 w-4" /> {t("profile")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate("/prototype-controls")}>
          <SlidersHorizontal className="h-4 w-4" /> {t("pc_title")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {/* Frontend phase only (mock auth): switch roles to preview RBAC. The Backend phase removes this. */}
        <DropdownMenuLabel>{t("switch_role")}</DropdownMenuLabel>
        {ROLES.map((r) => (
          <DropdownMenuItem key={r.key} onClick={() => { setRole(r.key); if (r.key === "member") navigate("/system"); }}>
            <span className={user.role === r.key ? "font-medium text-foreground" : ""}>{isAr ? r.label_ar : r.label_en}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => { logout(); toast.success(t("auth_signedout_title")); navigate("/signin?bye=1"); }} className="text-destructive">
          <LogOut className="h-4 w-4" /> {t("logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <DsAppShell
      brand={BRAND}
      items={items}
      currentPath={pathname}
      onNavigate={(href) => navigate(href)}
      isActive={isActive}
      collapsedStorageKey={null}
      search={{}}
      showLanguageToggle
      showThemeToggle
      // Phone bar: the first module landings (a module opens its landing route); "More" lists everything.
      mobile={{ primary: items.slice(0, 4) }}
      actions={<div className="flex items-center gap-1">{headerExtras}{userMenu}</div>}
    >
      {/* Lazy pages (React.lazy) load behind this boundary: only the content area shows a skeleton and the shell stays
          mounted. Never wrap <Routes> in a Suspense outside the shell — that swaps the whole app out, like a reload. */}
      <ErrorBoundary>
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </ErrorBoundary>
    </DsAppShell>
  );
}
