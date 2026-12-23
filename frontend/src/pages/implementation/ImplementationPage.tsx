import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Pill, Progress, Collapsible, CollapsibleTrigger, CollapsibleContent, cn } from "@solvfast/ui";
import { AlertTriangle, ChevronDown, Check, Circle, Minus, Lock } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { appLogo } from "@/lib/logos";
import ConnectionsDataCard from "./ConnectionsDataCard";
import { IMPL_PLAN, planApp, planStep } from "@/lib/implementation/plan";
import { appProgress, appStatus, moduleStatus, type ModStatus } from "./workspace/util";

const WORK = "/system/apps/senaiy-implementation/work";

/** A progress bar whose fill matches the status legend (I6 §5): done = teal, in progress = flame, not started = grey. */
function StatusBar({ value, status }: { value: number; status: "done" | "in_progress" | "not_started" }) {
  const fill = status === "done" ? "bg-success" : status === "in_progress" ? "bg-primary" : "bg-muted-foreground/40";
  return (
    <div className="h-2 w-28 overflow-hidden rounded-full bg-muted">
      <div className={cn("h-full rounded-full", fill)} style={{ width: `${value}%` }} />
    </div>
  );
}

function Glyph({ status }: { status: ModStatus }) {
  if (status === "done") return <Check className="h-3.5 w-3.5 text-success" />;
  if (status === "current") return <span className="h-2 w-2 rounded-full bg-primary" />;
  if (status === "skipped") return <Minus className="h-3.5 w-3.5 text-muted-foreground" />;
  return <Circle className="h-3 w-3 text-muted-foreground/40" />;
}

export default function ImplementationPage() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const impl = useApi(["get_impl_state"], api.get_impl_state).data;
  const wallet = useApi(["get_coin_wallet"], api.get_coin_wallet).data;
  const [openApp, setOpenApp] = useState<string | null>(null);

  // I12 §3.1 — a brand-new client (phase 1 not done) is sent straight into the workspace, which runs phase 1.
  useEffect(() => {
    if (impl && !impl.phase1_done) navigate(`${WORK}/${impl.current_app}/${impl.current_module}`, { replace: true });
  }, [impl, navigate]);

  if (!impl || !wallet) return null;

  const totals = IMPL_PLAN.reduce((acc, a) => { const p = appProgress(impl, a); return { done: acc.done + p.done, total: acc.total + p.total }; }, { done: 0, total: 0 });
  // "Next" = the first module in plan order that is still open (not done, not skipped) — the Continue button + header agree.
  const firstOpen = IMPL_PLAN.flatMap((a) => a.steps.map((s) => ({ a, s }))).find(({ a, s }) => { const st = moduleStatus(impl, a.key, s.key); return st !== "done" && st !== "skipped"; });
  const nextLabel = firstOpen ? `${loc(firstOpen.a.name, language)} · ${loc(firstOpen.s.label, language)}` : "—";
  const continueTo = (app = firstOpen?.a.key ?? impl.current_app, module = firstOpen?.s.key ?? impl.current_module) => navigate(`${WORK}/${app}/${module}`);

  const creditTotal = wallet.available + wallet.used_this_month;
  const creditPct = creditTotal ? Math.round((wallet.available / creditTotal) * 100) : 0;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader title={t("impl_title")}
        subtitle={<div className="max-w-md space-y-1.5">
          <div className="text-sm text-muted-foreground">{fill(t("impl_done_next"), { n: totals.done, total: totals.total, next: nextLabel })}</div>
          <Progress value={totals.total ? (totals.done / totals.total) * 100 : 0} className="h-2" />
        </div>}
        actions={<Button onClick={() => continueTo()}>{t("continue_implementation")}</Button>} />

      {/* Low customization-credit warning */}
      {creditPct <= 20 && (
        <div className={`flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm ${creditPct === 0 ? "border-destructive/40 bg-destructive/5" : "border-warning/40 bg-warning/10"}`}>
          <AlertTriangle className={`h-4 w-4 shrink-0 ${creditPct === 0 ? "text-destructive" : "text-warning"}`} />
          <span className="flex-1">{creditPct === 0 ? t("impl_credit_out") : fill(t("impl_credit_low"), { pct: creditPct })}</span>
          <Button variant={creditPct === 0 ? "default" : "secondary"} size="sm" onClick={() => navigate("/billing/coins")}>{t("impl_topup")}</Button>
        </div>
      )}

      {/* Your implementation — one row per app → modules */}
      <Card><CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold">{t("impl_your_impl")}</h2>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-success" /> {t("phase_done")}</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-primary" /> {t("phase_in_progress")}</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" /> {t("phase_not_started")}</span>
          </div>
        </div>
        {/* The numbered app path (I10 §1.2) — a vertical list: number circle · icon · name · progress · N of M done. */}
        <div className="space-y-2">
          {IMPL_PLAN.map((a, i) => {
            const { done, total } = appProgress(impl, a);
            const st = appStatus(impl, a);
            const reviewing = impl.review.status === "in_review" && st === "done";
            const locked = i > 0 && appStatus(impl, IMPL_PLAN[i - 1]) !== "done";
            const prevName = i > 0 ? loc(IMPL_PLAN[i - 1].name, language) : "";
            const open = openApp === a.key;
            // The step number circle: done → teal check · current → primary number · locked → grey number + lock.
            const circle = (
              <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                st === "done" ? "bg-success text-white" : st === "in_progress" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                {st === "done" ? <Check className="h-4 w-4" /> : locked ? <Lock className="h-3.5 w-3.5" /> : i + 1}
              </span>
            );
            const headRow = (
              <>
                {circle}
                {appLogo(a.logo_key) && <img src={appLogo(a.logo_key)} alt="" className="h-7 w-7 rounded object-contain" />}
                <div className="min-w-[9rem] flex-1">
                  <div className="text-sm font-medium">{loc(a.name, language)}</div>
                  {locked
                    ? <div className="text-xs text-muted-foreground">{fill(t("tp_starts_after"), { app: prevName })}</div>
                    : <div className="text-xs text-muted-foreground">{fill(t("impl_app_modules"), { done, total })}</div>}
                </div>
                <StatusBar value={total ? (done / total) * 100 : 0} status={st} />
                {reviewing
                  ? <Pill className="bg-info/15 text-info">{t("iw_in_review")}</Pill>
                  : <Pill className={st === "done" ? "bg-success/15 text-success" : st === "in_progress" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}>{st === "done" ? t("phase_done") : st === "in_progress" ? t("phase_in_progress") : t("phase_not_started")}</Pill>}
              </>
            );
            if (locked) return <div key={a.key} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3 opacity-80">{headRow}</div>;
            return (
              <Collapsible key={a.key} open={open} onOpenChange={(o) => setOpenApp(o ? a.key : null)}>
                <div className="rounded-lg border border-border">
                  <CollapsibleTrigger className="flex w-full flex-wrap items-center gap-3 p-3 text-start hover:bg-muted/40">
                    {headRow}
                    <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
                  </CollapsibleTrigger>
                  <CollapsibleContent className="border-t border-border p-2">
                    {a.steps.map((s) => {
                      const ms = moduleStatus(impl, a.key, s.key);
                      return (
                        <button key={s.key} onClick={() => continueTo(a.key, s.key)} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-muted">
                          <Glyph status={ms} />
                          <span className="flex-1 truncate text-start">{loc(s.label, language)}</span>
                        </button>
                      );
                    })}
                  </CollapsibleContent>
                </div>
              </Collapsible>
            );
          })}
        </div>
      </CardContent></Card>

      {/* Connections and data (I7 §4) */}
      <ConnectionsDataCard />
    </div>
  );
}
