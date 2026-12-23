import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Progress, Input } from "@solvfast/ui";
import { PageHeader } from "@/components/layouts/PageHeader";
import { StatusChip } from "@/components/StatusChip";
import { projectState } from "@/lib/project";
import {
  Sparkles, Clock, Ticket, Coins as CoinsIcon, Cpu, UserCog, Calendar, Download,
  Package, Boxes, Plug, Server as ServerIcon, Globe, HardDrive, Receipt, ChevronRight, LayoutGrid, ExternalLink, Users,
} from "lucide-react";
import { toast } from "sonner";
import { SYSTEM_BASE } from "@/lib/base";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtSar, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { appLogo, INTEGRATION_MARKS } from "@/lib/logos";
import { CustomDomain } from "@/components/site/CustomDomain";
import { ScheduleDialog } from "@/components/implementation/ScheduleDialog";
import { HelpRequestFlow } from "@/components/implementation/HelpRequestFlow";
import { IMPL_PLAN } from "@/lib/implementation/plan";
import { appProgress } from "@/pages/implementation/workspace/util";
import { setImplReturn } from "@/lib/implementation/returnTo";
import type { DeliveryItem, Loc } from "@/data/types";

/** Custom Domain card — an inline input + primary Connect button (brief §6 CNAME flow starts here). */

/** An app's logo (logo_key), an integration brand mark (by id), or a fallback Lucide glyph. */
function AppIcon({ logoKey, markId, fallback: Fallback }: { logoKey?: string; markId?: string; fallback: React.ComponentType<{ className?: string }> }) {
  const src = appLogo(logoKey);
  if (src) return <img src={src} alt="" className="h-5 w-5 shrink-0 rounded object-contain" />;
  const mark = markId ? INTEGRATION_MARKS[markId] : undefined;
  if (mark) return <span className="grid h-5 w-5 shrink-0 place-items-center rounded text-[11px] font-bold" style={{ background: mark.bg, color: mark.fg }}>{mark.initial}</span>;
  return <Fallback className="h-4 w-4 shrink-0 text-muted-foreground" />;
}

/** Phase/delivery progress 0..1 from a delivery item's six phases. */
const deliveryFrac = (d: DeliveryItem) => d.phases.filter((p) => p.status === "done").length / (d.phases.length || 1);

/** Overview (brief §5.2 + Patch v1.2 §3.5, Phase-1 §3) — eight blocks, top to bottom. */
export default function Overview() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const data = useApi(["get_overview"], api.get_overview).data;
  const implState = useApi(["get_impl_state"], api.get_impl_state).data;
  const [schedule, setSchedule] = useState(false);
  const [teamHelp, setTeamHelp] = useState(false);
  if (!data) return null;

  const c = data.counters;
  const impl = data.implementation;
  // Module progress from the same source as the Implementation dashboard, so the numbers agree (I5 §0).
  const implTotals = implState ? IMPL_PLAN.reduce((acc, a) => { const p = appProgress(implState, a); return { done: acc.done + p.done, total: acc.total + p.total }; }, { done: 0, total: 0 }) : { done: impl?.done_count ?? 0, total: impl?.total ?? 1 };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader title={t("ov_title")} />

      {/* 1 · Implementation — first while unfinished */}
      {impl && !impl.finished && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col gap-3 p-5 min-[1100px]:flex-row min-[1100px]:items-center min-[1100px]:justify-between">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[16px] font-bold">
                <Sparkles className="h-4 w-4 text-primary" /> {t("ov_impl_title")}
                <span className="text-sm font-normal text-muted-foreground">
                  {fill(t("ov_impl_progress"), { n: implTotals.done, total: implTotals.total })}
                </span>
              </div>
              <Progress value={(implTotals.done / implTotals.total) * 100} className="max-w-md" />
            </div>
            <div className="flex items-center gap-3">
              <Button variant="secondary" onClick={() => setTeamHelp(true)}><Users className="h-4 w-4" /> {t("ov_want_team")}</Button>
              {impl.all_answered
                ? <Button variant="secondary" onClick={() => { setImplReturn("/overview"); navigate("/implementation"); }}>{t("ob_view_impl")}</Button>
                : <Button onClick={() => { setImplReturn("/overview"); navigate("/system/apps/senaiy-implementation/work"); }}>{t("continue_implementation")}</Button>}
            </div>
          </CardContent>
        </Card>
      )}


      {/* 2 · Client Information */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            {data.client.logo && <img src={data.client.logo} alt="" className="h-10 w-10 rounded-lg border border-border object-contain" />}
            <h2 className="text-[16px] font-bold">{t("ov_client_information")}</h2>
            <button onClick={() => navigate("/settings/company")} className="ms-auto text-sm text-primary hover:underline">{t("bset_edit")}</button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Tile label={t("ov_name")} value={loc(data.client.name, language)} />
            <Tile label={t("country")} value={loc(data.client.country, language)} />
            <Tile label={t("ov_industry")} value={loc(data.client.industry, language)} />
            <Tile label={t("ov_users")} value={fmtNum(data.client.users, language)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <PersonTile label={t("ov_implementation_engineer")} name={data.engineer} />
            <PersonTile label={t("ov_account_manager")} name={data.account_manager} />
          </div>
        </CardContent>
      </Card>

      {/* 3 · KPI row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi icon={Cpu} label={t("ov_ai_credits")} value={fmtNum(c.ai_credits_used, language)} sub={t("ov_used_this_cycle")} onClick={() => navigate("/agents/credits")} />
        <Kpi icon={Clock} label={t("ov_impl_hours")} value={`${fmtNum(c.impl_hours_used, language)}h`} sub={`/ ${fmtNum(c.impl_hours_total, language)}h`} pct={(c.impl_hours_used / c.impl_hours_total) * 100} onClick={() => navigate("/help/sessions")} />
        <Kpi icon={Ticket} label={t("ov_open_requests")} value={fmtNum(data.open_requests, language)} onClick={() => navigate("/help/requests?status=open")} />
        <Kpi icon={CoinsIcon} label={t("coins")} value={fmtNum(data.coins_available, language)} sub={t("available")} pct={(data.coins_available / 3000) * 100} onClick={() => navigate("/billing/coins")} />
      </div>

      {/* 4 · Upcoming Implementation Session */}
      {data.next_session && (
        <Section title={t("ov_upcoming_session")} action={<Button variant="secondary" size="sm" onClick={() => navigate("/help/sessions")}>{t("view")}</Button>}>
          <button onClick={() => navigate("/help/sessions")} className="grid w-full grid-cols-2 gap-3 text-start lg:grid-cols-4">
            <Tile icon={Calendar} label={t("ov_date")} value={data.next_session.date.slice(0, 10)} />
            <Tile icon={Clock} label={t("ov_time")} value="10:00 → 12:00" />
            <Tile label={t("ov_with")} value={(data.next_session.with_people ?? []).join("، ")} />
            <Tile label={t("ov_description")} value={loc(data.next_session.title, language)} />
          </button>
        </Section>
      )}

      {/* 5 · Packages — core apps + add-ons, Omnichannel inside ServeFast */}
      <Section title={t("ov_packages")}>
        <div className="grid gap-4 lg:grid-cols-2">
          {data.packages.map((p) => (
            <div key={p.id} className="rounded-xl border border-border p-4">
              <div className="mb-3 flex items-center gap-2">
                {appLogo(p.logo_key)
                  ? <img src={appLogo(p.logo_key)} alt="" className="h-11 w-11 shrink-0 object-contain" />
                  : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted"><Package className="h-4 w-4 text-muted-foreground" /></span>}
                <span className="text-[16px] font-bold">{loc(p.name, language)}</span>
                <span className="rounded-full border border-primary/40 px-2 py-0.5 text-[12px] font-medium text-primary">{loc(p.category, language)}</span>
              </div>
              <AppGroup title={t("ov_core_apps")} items={p.core as DeliveryItem[]} language={language} />
              {p.addons.length > 0 && <AppGroup title={t("ov_addons")} items={p.addons as DeliveryItem[]} language={language} />}
            </div>
          ))}
        </div>
      </Section>

      {/* 6 · Sewar Builds + Integrations */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={t("ov_sewar_builds")} footer={{ text: `${t("ov_showing").replace("{n}", "4").replace("{total}", "4")}`, action: t("view_all"), onAction: () => navigate("/projects") }}>
          <div className="space-y-2">
            {data.sewar_builds.map((a) => {
              return (
                <button key={a.id} onClick={() => navigate(`/projects/${a.id}`)} className="w-full space-y-1.5 rounded-lg border border-border/60 p-2.5 text-start transition-colors hover:border-primary/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2 text-sm font-medium"><LayoutGrid className="h-4 w-4 shrink-0 text-muted-foreground" /> <span className="truncate">{loc(a.name, language)}</span></span>
                    <span className="flex shrink-0 items-center gap-2">
                      <StatusChip lifecycle="project_state" value={projectState(a)} />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </Section>

        <Section title={t("ov_integrations")} footer={{ text: `${t("ov_showing").replace("{n}", "2").replace("{total}", "3")}`, action: t("view_all"), onAction: () => { setImplReturn("/overview"); navigate("/implementation"); } }}>
          <div className="space-y-2">
            {data.delivery.filter((d) => d.kind === "integration").map((d) => (
              <div key={d.id} className="space-y-1.5 rounded-lg border border-border/60 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-medium"><AppIcon logoKey={d.logo_key} markId={d.id} fallback={Plug} /> {loc(d.name, language)}</span>
                  <StatusChip lifecycle="delivery" value={d.status} />
                </div>
                <Progress value={deliveryFrac(d) * 100} />
              </div>
            ))}
          </div>
        </Section>
      </div>

      {/* 7 · Server + Custom Domain */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={t("ov_server")} action={<Button variant="secondary" size="sm" onClick={() => window.open(`${SYSTEM_BASE}/system`, "_blank")}><ExternalLink className="h-4 w-4" /> {t("open_my_system")}</Button>}>
          <div className="space-y-2 text-sm">
            <Row k={t("name")} v={<span className="font-mono">{data.server.name}</span>} />
            <Row k={t("specs")} v={data.server.specs} />
            <Row k={t("country")} v={loc(data.server.country, language)} />
            <div>
              <div className="mb-1 flex justify-between"><span className="text-muted-foreground">{t("storage")}</span><span>{data.server.storage_used} / {data.server.storage_total} GB</span></div>
              <Progress value={(data.server.storage_used / data.server.storage_total) * 100} />
            </div>
          </div>
        </Section>

        <Section title={t("ov_custom_domain")}>
          <CustomDomain />
        </Section>
      </div>

      {/* 8 · Backup Status + Recent Invoices */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={t("ov_backup_status")} onTitle={() => navigate("/server-backups")}>
          <div className="space-y-2">
            {data.backups.map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-lg border border-border/60 p-2.5 text-sm">
                <span className="flex items-center gap-2"><HardDrive className="h-4 w-4 text-muted-foreground" /> {b.datetime}</span>
                <span className="flex items-center gap-3 text-muted-foreground"><span>{b.size}</span><Download className="h-4 w-4 cursor-pointer hover:text-foreground" /></span>
              </div>
            ))}
          </div>
        </Section>

        <Section title={t("ov_recent_invoices")} footer={{ text: "", action: t("ov_view_all_invoices"), onAction: () => navigate("/billing/payments") }}>
          <div className="space-y-2">
            {data.recent_invoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between rounded-lg border border-border/60 p-2.5 text-sm">
                <span className="flex items-center gap-2"><Receipt className="h-4 w-4 text-muted-foreground" /> {inv.id}</span>
                <span className="flex items-center gap-3"><span>{fmtSar(inv.amount, language)}</span><StatusChip lifecycle="invoice" value={inv.status} /></span>
              </div>
            ))}
          </div>
        </Section>
      </div>

      {schedule && <ScheduleDialog open={schedule} onOpenChange={setSchedule} />}
      {teamHelp && <HelpRequestFlow open onOpenChange={(v) => !v && setTeamHelp(false)} prefill={{ type: "connect_system" }} />}
    </div>
  );
}

// ── helpers ───────────────────────────────────────────────────────────────
function Tile({ icon: Icon, label, value }: { icon?: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border/60 p-3">
      <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">{Icon && <Icon className="h-3.5 w-3.5" />} {label}</div>
      <div className="mt-1 truncate text-sm font-semibold" title={value}>{value}</div>
    </div>
  );
}

function PersonTile({ label, name }: { label: string; name: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border/60 p-3">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/15 text-primary"><UserCog className="h-4 w-4" /></span>
      <div className="min-w-0">
        <div className="text-[12px] font-medium text-muted-foreground">{label}</div>
        <div className="truncate text-sm font-semibold">{name}</div>
      </div>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub, pct, onClick }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; sub?: string; pct?: number; onClick?: () => void }) {
  return (
    <Card
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}
      className={onClick ? "cursor-pointer text-start outline-none transition-shadow hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring" : "text-start"}
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground"><Icon className="h-4 w-4" /> {label}</div>
        <div className="mt-1 flex items-baseline gap-1">
          <span className="text-[20px] font-bold leading-none">{value}</span>
          {sub && <span className="text-[12px] text-muted-foreground">{sub}</span>}
        </div>
        {pct !== undefined && <Progress value={Math.min(100, pct)} className="mt-2" />}
      </CardContent>
    </Card>
  );
}

function AppGroup({ title, items, language }: { title: string; items: DeliveryItem[]; language: "ar" | "en" }) {
  return (
    <div className="mb-3 last:mb-0">
      <div className="mb-1.5 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">{title}</div>
      <div className="space-y-2">
        {items.map((d) => (
          <div key={d.id} className="space-y-1.5 rounded-lg bg-muted/40 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2 text-sm font-medium"><AppIcon logoKey={d.logo_key} fallback={Boxes} /> <span className="truncate">{loc(d.name, language)}</span></span>
              <StatusChip lifecycle="delivery" value={d.status} />
            </div>
            <Progress value={deliveryFrac(d) * 100} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Section({ title, action, onTitle, footer, children }: {
  title: string; action?: React.ReactNode; onTitle?: () => void;
  footer?: { text: string; action: string; onAction: () => void }; children: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-2">
          {onTitle ? (
            <button onClick={onTitle} className="text-[16px] font-bold hover:text-primary">{title}</button>
          ) : (
            <h2 className="text-[16px] font-bold">{title}</h2>
          )}
          {action}
        </div>
        {children}
        {footer && (
          <div className="flex items-center justify-between border-t border-border pt-2 text-sm text-muted-foreground">
            <span>{footer.text}</span>
            <button onClick={footer.onAction} className="flex items-center gap-1 font-medium text-primary hover:underline">{footer.action} <ChevronRight className="h-4 w-4 rtl:rotate-180" /></button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{k}</span>
      <span className="text-end font-medium">{v}</span>
    </div>
  );
}
