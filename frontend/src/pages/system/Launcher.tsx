import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@solvfast/ui";
import { LayoutGrid, ArrowRight, Plus } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { setImplReturn } from "@/lib/implementation/returnTo";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import { appLocation } from "@/lib/appLocation";
import { openDest } from "@/lib/deliverable";
import { SenaiyMark } from "@/components/ai/SenaiyMark";
import { Pill } from "@solvfast/ui";
import type { SystemApp, SewarApp } from "@/data/types";
import sewarLogo from "@/assets/sewar-logo.png";
import servefastLogo from "@/assets/system/servefast.png";
import sadaLogo from "@/assets/system/sada.png";
import saqrLogo from "@/assets/system/saqr.png";
import sayrLogo from "@/assets/system/sayr.png";
import senaiyLogo from "@/assets/system/senaiy.png";
import myWorkLogo from "@/assets/system/my-work.png";
import daleelLogo from "@/assets/system/daleel.png";

const LOGOS: Record<string, string> = { servefast: servefastLogo, sada: sadaLogo, saqr: saqrLogo, sayr: sayrLogo, senaiy: senaiyLogo };

/**
 * Workspace launcher — the Client SaaS layout: a greeting band (name · tenant · Daleel catalog link · My Work stats)
 * and a flat grid of app tiles. Links back to Sewar: Sewar App Builder → My Projects, Subscription → Overview.
 */
export default function Launcher() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const data = useApi(["get_launcher"], api.get_launcher).data;
  const launcher = data?.launcher;
  const apps = data?.apps ?? [];

  const byId = useMemo(() => { const m = new Map<string, SystemApp>(); apps.forEach((a) => m.set(a.id, a)); return m; }, [apps]);
  // B12 §3 — Live Business/Legacy apps the client built with Sewar (newest published first; drafts/archived excluded).
  const builtApps = (useApi(["list_apps"], api.list_apps).data?.apps ?? []) as SewarApp[];
  const settings = useApi(["get_bootstrap"], api.get_bootstrap).data?.seed?.project_settings ?? [];
  const built = builtApps
    .filter((a) => a.origin === "sewar" && !a.archived && a.status.startsWith("published") && (a.case_key === "business_app" || a.case_key === "legacy_app"))
    .sort((a, b) => (b.last_published_at ?? "").localeCompare(a.last_published_at ?? ""));
  if (!launcher) return null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 p-4 md:p-6">
      {/* Greeting band */}
      <Card className="overflow-hidden">
        <CardContent className="flex flex-col gap-5 p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-primary/10"><img src={daleelLogo} alt="" className="h-12 w-12 object-contain" /></span>
            <div>
              <h1 className="text-2xl font-bold">{loc(launcher.greeting, language)}</h1>
              <p className="text-sm text-muted-foreground">{loc(launcher.greeting_sub, language)}</p>
              <button className="mt-1 flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                {loc(launcher.catalog, language)} <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </button>
            </div>
          </div>

          {/* My Work */}
          <button onClick={() => navigate("/system/my-work")} className="flex items-center gap-5 rounded-2xl border border-border bg-background/60 p-4 text-start transition-colors hover:border-primary/40">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><img src={myWorkLogo} alt="" className="h-7 w-7 object-contain" /></span>
            <div>
              <div className="flex items-center gap-1 font-semibold">{loc(launcher.my_work.title, language)} <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" /></div>
              <div className="text-xs text-muted-foreground">{loc(launcher.my_work.subtitle, language)}</div>
            </div>
            <div className="text-center"><div className="text-2xl font-bold text-primary">{launcher.my_work.due_today}</div><div className="text-[11px] text-muted-foreground">{language === "ar" ? "اليوم" : "due today"}</div></div>
            <div className="text-center"><div className="text-2xl font-bold" style={{ color: "#FE4E18" }}>{launcher.my_work.at_risk}</div><div className="text-[11px] text-muted-foreground">{language === "ar" ? "متعثّرة" : "at risk"}</div></div>
          </button>
        </CardContent>
      </Card>

      {/* Section 1 — Your apps (the apps the client bought; illustrated icons only) */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("ws_your_apps")}</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {YOUR_APPS.map((id) => { const app = byId.get(id); return (
            <AppTile key={id} name={app?.name ?? { ar: id, en: id }} logo={app?.logo_key ? LOGOS[app.logo_key] : undefined} onClick={() => navigate(`/system/app/${id}`)} />
          ); })}
        </div>
      </section>

      {/* B12 §3 — Apps you built (Live Business/Legacy app projects) */}
      {built.length > 0 && (
        <section className="space-y-3" style={{ marginTop: 40 }}>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("ws_apps_built")}</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {built.map((a) => {
              const s = settings.find((p) => p.app_id === a.id);
              const dest = appLocation(a.case_key, a.id.replace(/^app-/, ""), s?.domain);
              return <BuiltTile key={a.id} name={a.name} logo={s?.identity?.logo} color={s?.identity?.colors?.[0]} chip={t("ws_built_with")} onClick={() => dest ? openDest(dest.openTarget, a.id) : navigate(`/projects/${a.id}`)} />;
            })}
          </div>
        </section>
      )}

      {/* Section 2 — Build and set up (what SolvFast provides) */}
      <section className="space-y-3" style={{ marginTop: 40 }}>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("ws_build_setup")}</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          <AppTile name={{ ar: "تنفيذ سيناي", en: "Senaiy Implementation" }} mark="senaiy" onClick={() => { setImplReturn("/system"); navigate("/system/apps/senaiy-implementation"); }} />
          <AppTile name={{ ar: "منشئ تطبيقات سِوار", en: "Sewar App Builder" }} logo={sewarLogo} onClick={() => navigate("/system/apps/sewar-app-builder")} />
          {/* Build a new app — the dashed tile */}
          <button onClick={() => navigate("/build/apps/add")} className="group flex flex-col items-center gap-2 text-center">
            <span className="grid h-20 w-20 place-items-center rounded-2xl border-2 border-dashed border-primary/40 text-primary transition-colors group-hover:border-solid group-hover:border-primary"><Plus className="h-8 w-8" /></span>
            <span className="text-sm font-medium leading-tight">{t("ws_build_new")}</span>
          </button>
        </div>
      </section>
    </div>
  );
}

/** B12 §3 — a built-app tile: project logo (or initials on its colour) + name + "Built with Sewar". */
function BuiltTile({ name, logo, color, chip, onClick }: { name: { ar: string; en: string }; logo?: string; color?: string; chip: string; onClick: () => void }) {
  const { language } = useApp();
  const label = loc(name, language);
  const initials = label.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <button onClick={onClick} className="group flex flex-col items-center gap-2 text-center">
      <span className="grid h-20 w-20 place-items-center overflow-hidden rounded-2xl border border-border/60 bg-card/60 transition-colors group-hover:border-primary/40 group-hover:bg-card" style={!logo ? { background: color || "#512195" } : undefined}>
        {logo ? <img src={logo} alt="" className="h-14 w-14 object-contain" /> : <span className="text-xl font-bold text-white">{initials}</span>}
      </span>
      <span className="max-w-[88px] truncate text-sm font-medium leading-tight">{label}</span>
      <Pill className="bg-muted text-[10px] text-muted-foreground">{chip}</Pill>
    </button>
  );
}

const YOUR_APPS = ["app-servefast", "app-sada", "app-saqr", "app-sayr", "app-senaiy"];
function AppTile({ name, logo, mark, onClick }: { name: { ar: string; en: string }; logo?: string; mark?: "senaiy"; onClick: () => void }) {
  const { language } = useApp();
  return (
    <button onClick={onClick} className="group flex flex-col items-center gap-2 text-center">
      <span className="grid h-20 w-20 place-items-center rounded-2xl border border-border/60 bg-card/60 transition-colors group-hover:border-primary/40 group-hover:bg-card">
        {mark === "senaiy" ? <SenaiyMark className="h-12 w-12" /> : logo ? <img src={logo} alt="" className="h-14 w-14 object-contain" /> : <LayoutGrid className="h-8 w-8 text-muted-foreground" />}
      </span>
      <span className="text-sm font-medium leading-tight">{loc(name, language)}</span>
    </button>
  );
}
