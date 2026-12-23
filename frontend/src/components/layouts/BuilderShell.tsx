import { Suspense, useMemo, useState } from "react";
import { Outlet, useLocation, useNavigate, Navigate } from "react-router-dom";
import { toast } from "sonner";
import {
  AppShell as DsAppShell, Button, Input, Avatar, AvatarFallback,
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  Tooltip, TooltipTrigger, TooltipContent, TooltipProvider,
} from "@solvfast/ui";
import { ArrowLeft, Plus, Search, Home as HomeIcon, FolderKanban, Rocket, ArrowDownAZ, Archive, LogOut, User as UserIcon, SlidersHorizontal, type LucideIcon } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import { initials } from "@/lib/utils";
import { ROLES } from "@/lib/rbac";
import { PageSkeleton } from "@/components/layouts/PageSkeleton";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import sewarLogo from "@/assets/sewar-logo.png";
import type { SewarApp } from "@/data/types";

const BASE = "/system/apps/sewar-app-builder";

/** Sewar App Builder shell (B6 §1) — the portal's AppShell (collapse, widths, glass, mobile) with a custom sidebar
 *  body: ← back · + New project · search · Home/Projects/Published · the PROJECTS list. */
export function BuilderShell() {
  const { t, language } = useApp();
  const { user, logout, setRole } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAr = language === "ar";
  void pathname;
  // A1 §4.2 — Sewar App Builder is for admins (+ anyone given access; portal==admin in the prototype).
  if (user && !user.portal) return <Navigate to="/no-access?area=build" replace />;

  const userMenu = user && (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center rounded-full p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={user.name}>
          <Avatar className="h-8 w-8"><AvatarFallback>{initials(user.name)}</AvatarFallback></Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="truncate text-sm font-medium text-foreground">{user.name}</div>
          <div className="truncate text-xs text-muted-foreground">{user.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate("/settings/profile")}><UserIcon className="h-4 w-4" /> {t("profile")}</DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate("/prototype-controls")}><SlidersHorizontal className="h-4 w-4" /> {t("pc_title")}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t("switch_role")}</DropdownMenuLabel>
        {ROLES.map((r) => <DropdownMenuItem key={r.key} onClick={() => setRole(r.key)}><span className={user.role === r.key ? "font-medium text-foreground" : ""}>{isAr ? r.label_ar : r.label_en}</span></DropdownMenuItem>)}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => { logout(); toast.success(t("auth_signedout_title")); navigate("/signin?bye=1"); }} className="text-destructive"><LogOut className="h-4 w-4" /> {t("logout")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <DsAppShell
      brand={{ name: { en: "Sewar App Builder", ar: "منشئ تطبيقات سِوار" }, logoSrc: sewarLogo, logoClassName: "w-11 h-11", href: BASE }}
      items={[]}
      currentPath={pathname}
      onNavigate={(href) => navigate(href)}
      collapsedStorageKey={null}
      showLanguageToggle
      showThemeToggle
      sidebarBody={<BuilderSidebar pathname={pathname} navigate={navigate} loc={(l) => loc(l, language)} t={t} />}
      actions={
        <div className="flex items-center gap-1">
          <TooltipProvider delayDuration={200}><Tooltip><TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="!rounded-lg" aria-label={isAr ? "الرئيسية" : "Home"} onClick={() => navigate("/system")}><HomeIcon className="h-5 w-5" /></Button>
          </TooltipTrigger><TooltipContent>{isAr ? "مساحة العمل" : "Workspace"}</TooltipContent></Tooltip></TooltipProvider>
          {userMenu}
        </div>
      }
    >
      <ErrorBoundary><Suspense fallback={<PageSkeleton />}><Outlet /></Suspense></ErrorBoundary>
    </DsAppShell>
  );
}

const NAV: { key: string; to: string; label_en: string; label_ar: string; icon: LucideIcon }[] = [
  { key: "home", to: BASE, label_en: "Home", label_ar: "الرئيسية", icon: HomeIcon },
  { key: "projects", to: `${BASE}/projects`, label_en: "Projects", label_ar: "المشاريع", icon: FolderKanban },
  { key: "published", to: `${BASE}/published`, label_en: "Published", label_ar: "المنشورة", icon: Rocket },
];

const HUE = (id: string) => `hsl(${[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 360} 60% 45%)`;

function BuilderSidebar({ pathname, navigate, loc, t }: { pathname: string; navigate: (to: string) => void; loc: (l: { ar: string; en: string }) => string; t: (k: string) => string }) {
  const { language } = useApp();
  const apps = (useApi(["list_apps"], api.list_apps).data?.apps ?? []) as (SewarApp & { last_edited?: string })[];
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"newest" | "name" | "edited">("newest");
  const [showArchived, setShowArchived] = useState(false);
  const isAr = language === "ar";

  const projects = useMemo(() => {
    let list = apps.filter((a) => a.origin === "sewar" && (showArchived ? a.archived : !a.archived));
    if (q.trim()) list = list.filter((a) => loc(a.name).toLowerCase().includes(q.trim().toLowerCase()));
    const dateOf = (a: SewarApp & { last_edited?: string }) => a.last_edited ?? a.last_published_at ?? "";
    if (sort === "name") list = [...list].sort((a, b) => loc(a.name).localeCompare(loc(b.name)));
    else list = [...list].sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
    return list;
  }, [apps, q, sort, showArchived, loc]);

  const isActive = (to: string) => to === BASE ? pathname === BASE : pathname.startsWith(to);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-2 pb-2">
      {/* Back arrow (to the Workspace) + New project — no "Workspace" text line (B8 §1) */}
      <div className="flex items-center gap-2">
        <TooltipProvider delayDuration={200}><Tooltip><TooltipTrigger asChild>
          <button onClick={() => navigate("/system")} aria-label={isAr ? "العودة إلى مساحة العمل" : "Back to Workspace"} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ArrowLeft className="h-4 w-4 rtl:rotate-180" /></button>
        </TooltipTrigger><TooltipContent side="bottom">{isAr ? "العودة إلى مساحة العمل" : "Back to Workspace"}</TooltipContent></Tooltip></TooltipProvider>
        <Button className="flex-1" onClick={() => navigate("/build/apps/add")}><Plus className="h-4 w-4" /> {t("new_project")}</Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("bld_search_projects")} aria-label={t("bld_search_projects")} className="h-8 ps-8 text-sm" />
      </div>

      {/* Nav */}
      <nav className="space-y-0.5">
        {NAV.map((n) => (
          <button key={n.key} onClick={() => navigate(n.to)}
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm ${isActive(n.to) ? "bg-primary/10 font-medium text-primary" : "text-foreground/80 hover:bg-muted"}`}>
            <n.icon className="h-[18px] w-[18px]" /> {isAr ? n.label_ar : n.label_en}
          </button>
        ))}
      </nav>

      {/* PROJECTS list */}
      <div className="flex items-center justify-between px-1 pt-1">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t("my_projects")}</span>
        <div className="flex items-center gap-0.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild><button aria-label={t("bld_sort")} className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"><ArrowDownAZ className="h-3.5 w-3.5" /></button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setSort("newest")}>{t("bld_sort_newest")}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSort("name")}>{t("bld_sort_name")}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setSort("edited")}>{t("bld_sort_edited")}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button onClick={() => setShowArchived((v) => !v)} aria-label={t("proj_archived")} className={`grid h-6 w-6 place-items-center rounded hover:bg-muted ${showArchived ? "text-primary" : "text-muted-foreground"}`}><Archive className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {projects.length === 0 ? (
          <p className="px-2 py-1 text-xs text-muted-foreground">{t("no_projects_yet")}</p>
        ) : projects.map((p) => (
          <button key={p.id} onClick={() => navigate(`/build/${p.id}`)} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted ${p.archived ? "opacity-60" : ""}`}>
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: HUE(p.id) }}>{loc(p.name).trim()[0]?.toUpperCase() ?? "?"}</span>
            <span className="truncate text-start">{loc(p.name)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
