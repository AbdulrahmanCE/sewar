import { useNavigate } from "react-router-dom";
import { Button, Avatar, AvatarFallback, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, Popover, PopoverTrigger, PopoverContent, Tooltip, TooltipTrigger, TooltipContent, TooltipProvider, cn } from "@solvfast/ui";
import { ChevronDown, Check, Languages, Sun, Moon, Headphones, ArrowLeft, Lock } from "lucide-react";
import { SenaiyMark } from "@/components/ai/SenaiyMark";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { loc as fmtLoc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { initials } from "@/lib/utils";
import { appLogo } from "@/lib/logos";
import type { ImplState, Loc } from "@/data/types";
import { IMPL_PLAN, type AppDef, type AppPackage } from "@/lib/implementation/plan";
import { getImplReturn, implReturnLabelKey } from "@/lib/implementation/returnTo";
import { appProgress, appStatus } from "./util";

const PKG_ORDER: AppPackage[] = ["foundation", "servefast", "sada", "saqr"];
const PKG_LABEL: Record<AppPackage, string> = { foundation: "iw_pkg_foundation", servefast: "iw_pkg_servefast", sada: "iw_pkg_sada", saqr: "iw_pkg_saqr" };

export default function ImplTopBar({ app, impl, onPickApp, onAskExpert, onRestartPhase1, phase1Progress }: {
  app: AppDef; impl: ImplState; onPickApp: (appKey: string) => void; onAskExpert: () => void;
  onRestartPhase1?: () => void;  // I12 §3.1 — prototype control
  phase1Progress?: React.ReactNode;  // I12 §3.2 — phase 1 shows this (the progress bar) instead of the app path
}) {
  const { t, language, theme, toggleLanguage, toggleTheme } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const loc = (l: Loc) => fmtLoc(l, language);

  // ── classify every app once (I12 §2.2 / I13 §6) ──
  const rows = IMPL_PLAN.map((a, i) => ({ a, i, st: appStatus(impl, a), prog: appProgress(impl, a) }));
  const cur = rows.find((r) => r.st === "in_progress") ?? rows.find((r) => r.a.key === app.key);

  // Called (not a nested component) so the <img>/<Popover> keep stable tree positions and don't remount on refetch.
  const logoEl = (a: AppDef, cls?: string) => {
    const l = appLogo(a.logo_key);
    return l ? <img src={l} alt="" className={cn("shrink-0 object-contain", cls)} /> : null;
  };

  /** The one popover (I12 §2.2) — every app grouped by package, with its state. Done apps are clickable. */
  const appsPopover = (trigger: React.ReactNode) => (
    <Popover>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="center" className="w-[360px] p-2 sf-glass">
        <div className="px-1 pb-1.5 text-sm font-semibold">{t("iw_apps_title")}</div>
        {PKG_ORDER.map((pkg) => {
          const group = rows.filter((r) => r.a.pkg === pkg);
          if (group.length === 0) return null;
          return (
            <div key={pkg} className="mb-1.5">
              <div className="px-1 pb-1 text-[11px] font-semibold uppercase text-muted-foreground">{t(PKG_LABEL[pkg])}</div>
              {group.map(({ a, i, st, prog }) => {
                const clickable = st === "done" || st === "in_progress";
                const prevName = i > 0 ? loc(IMPL_PLAN[i - 1].name) : "";
                const meta = st === "done" ? t("iw_done_label") : st === "in_progress" ? `${prog.done}/${prog.total}` : fill(t("iw_starts_after"), { app: prevName });
                return (
                  <button key={a.key} disabled={!clickable} onClick={() => clickable && onPickApp(a.key)}
                    className={cn("flex w-full items-center gap-2.5 rounded-lg p-2 text-start", clickable ? "hover:bg-muted" : "opacity-55", a.key === app.key && "bg-primary/5")}>
                    {logoEl(a, cn("h-5 w-5", st === "not_started" && "opacity-50 grayscale"))}
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{loc(a.name)}</span>
                    <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
                      {st === "done" && <Check className="h-3 w-3 text-success" />}
                      {st === "not_started" && <Lock className="h-3 w-3" />}
                      {meta}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </PopoverContent>
    </Popover>
  );

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card/70 px-4 backdrop-blur-xl sf-glass">
      {/* Start — back arrow (to the origin) + logo + one-line name (link to the dashboard) */}
      <TooltipProvider>
        <Tooltip><TooltipTrigger asChild>
          <button onClick={() => navigate(getImplReturn())} aria-label={t(implReturnLabelKey())} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ArrowLeft className="h-5 w-5 rtl:rotate-180" /></button>
        </TooltipTrigger><TooltipContent>{t(implReturnLabelKey())}</TooltipContent></Tooltip>
        <Tooltip><TooltipTrigger asChild>
          <button onClick={() => navigate("/system/apps/senaiy-implementation")} className="-ms-1.5 flex shrink-0 items-center gap-2 py-1.5 group">
            <SenaiyMark className="h-7 w-7 shrink-0" />
            <span className="hidden whitespace-nowrap text-[15px] font-semibold group-hover:underline lg:inline">{t("iw_brand")}</span>
          </button>
        </TooltipTrigger><TooltipContent>{t("iw_impl_overview")}</TooltipContent></Tooltip>
      </TooltipProvider>

      {/* Centre — phase 1: the topic bar; phase 2: the segmented app bar (I13 §6) */}
      {phase1Progress ? (
        <div className="mx-auto hidden sm:block">{phase1Progress}</div>
      ) : (
        <div className="mx-auto hidden min-w-0 items-center gap-3 md:flex">
          {cur && (
            <span className="flex shrink-0 items-center gap-1.5">
              {logoEl(cur.a, "h-5 w-5 rounded")}
              <span className="max-w-[160px] truncate text-sm font-semibold">{loc(cur.a.name)}</span>
              <span className="whitespace-nowrap text-[13px] text-muted-foreground">· {fill(t("iw_n_of_m"), { n: cur.prog.done, m: cur.prog.total })}</span>
            </span>
          )}
          {/* journey track — a node per app (its logo), proportional lines (√ module count) */}
          <span className="flex w-[300px] items-center">
            {rows.map((r, idx) => {
              const fillPct = r.st === "done" ? 100 : r.st === "in_progress" ? (r.prog.total ? (r.prog.done / r.prog.total) * 100 : 0) : 0;
              const clickable = r.st === "done" || r.st === "in_progress";
              const tip = r.st === "done" ? `${loc(r.a.name)} · ${t("iw_done_label")}` : r.st === "in_progress" ? `${loc(r.a.name)} · ${fill(t("iw_n_of_m"), { n: r.prog.done, m: r.prog.total })}` : `${loc(r.a.name)} · ${r.i > 0 ? fill(t("iw_starts_after"), { app: loc(IMPL_PLAN[r.i - 1].name) }) : ""}`;
              return (
                <span key={r.a.key} className="relative flex min-w-[30px] items-center" style={{ flexGrow: Math.sqrt(r.prog.total || 1) }}>
                  <Tooltip><TooltipTrigger asChild>
                    <button disabled={!clickable} onClick={() => clickable && onPickApp(r.a.key)}
                      className={cn("relative z-[2] grid shrink-0 place-items-center rounded-full border transition hover:scale-110",
                        r.st === "in_progress" ? "h-7 w-7 border-2 border-primary bg-primary/15 shadow-[0_0_0_4px_rgba(254,78,24,.15)]"
                          : r.st === "done" ? "h-[22px] w-[22px] border-success bg-success/15"
                            : "h-[22px] w-[22px] border-foreground/20 bg-muted/40 opacity-50")}>
                      {logoEl(r.a, cn("rounded", r.st === "in_progress" ? "h-4 w-4" : "h-3 w-3"))}
                      {r.st === "done" && <span className="absolute -bottom-1 -end-1 grid h-3 w-3 place-items-center rounded-full border border-background bg-success"><Check className="h-2 w-2 text-white" /></span>}
                    </button>
                  </TooltipTrigger><TooltipContent>{tip}</TooltipContent></Tooltip>
                  <span className="mx-[3px] h-1 flex-1 overflow-hidden rounded-full bg-foreground/10"><span className={cn("block h-full rounded-full", r.st === "done" ? "bg-success" : "bg-gradient-to-r from-[#512195] to-[#FE4E18]")} style={{ width: `${fillPct}%` }} /></span>
                </span>
              );
            })}
          </span>
          {appsPopover(
            <button className="flex shrink-0 items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground">
              {fill(t("iw_app_n_of_m"), { n: (cur?.i ?? 0) + 1, m: IMPL_PLAN.length })} <ChevronDown className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Compact (<md): logo + "App ▾" → the same apps popover */}
      {!phase1Progress && (
        <div className="mx-auto md:hidden">
          {appsPopover(
            <button className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted">
              {logoEl(app, "h-5 w-5 rounded")}
              <span className="text-sm font-semibold">{loc(app.name)}</span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>
      )}

      {/* End — Ask an expert + language + theme toggles + avatar menu */}
      <div className="flex items-center gap-1.5">
        <Button variant="secondary" size="sm" className="hidden md:inline-flex" onClick={onAskExpert}><Headphones className="h-4 w-4" /> {t("iw_ask_expert")}</Button>
        <button onClick={toggleLanguage} aria-label={t("set_language")} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><Languages className="h-[18px] w-[18px]" /></button>
        <button onClick={toggleTheme} aria-label={t("set_theme")} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">{theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full" aria-label={t("iw_more")}><Avatar className="h-8 w-8"><AvatarFallback>{initials(user?.name)}</AvatarFallback></Avatar></button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onAskExpert} className="md:hidden"><Headphones className="h-4 w-4" /> {t("iw_ask_expert")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/system/apps/senaiy-implementation")}>{t("iw_impl_overview")}</DropdownMenuItem>
            {onRestartPhase1 && <DropdownMenuItem onSelect={onRestartPhase1}>{t("p1_restart")}</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
