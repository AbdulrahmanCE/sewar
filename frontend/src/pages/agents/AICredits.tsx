import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card, CardContent, Button, Input, Pill, Tooltip, TooltipTrigger, TooltipContent, TooltipProvider, cn } from "@solvfast/ui";
import { ChevronDown, ChevronRight, Search, Zap, Info, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { StatusChip } from "@/components/StatusChip";
import { AgentAvatar, CreditsBar, usePlanLabel } from "@/components/agents/parts";
import { CycleChart } from "@/components/agents/CycleChart";
import { BuyOvertimeDialog } from "@/components/agents/BuyOvertimeDialog";
import { CopilotOvertimeDialog } from "@/components/agents/CopilotOvertimeDialog";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtNum, fmtSar } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import type { Loc } from "@/data/types";

type Row = { id: string; name: Loc; core_name?: Loc; plan_key: string; works_in: string[]; status: string; used: number; allowance: number; overtime: number; daily: number[] };
type Tab = "agents" | "copilot";

export default function AICredits() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const data = useApi(["get_ai_credits"], api.get_ai_credits).data;
  const planLabel = usePlanLabel();
  const [tab, setTab] = useState<Tab>("agents");
  const [open, setOpen] = useState<string | null>(params.get("agent"));
  const [buyFor, setBuyFor] = useState<{ id: string; name: Loc } | null | "pick">(null);
  const [cpOvertime, setCpOvertime] = useState<string | null>(null);
  const [q, setQ] = useState("");

  if (!data) return null;
  const copilots = data.copilots ?? [];

  const rows = (data.agents as Row[]).filter((a) => loc(a.name, language).toLowerCase().includes(q.toLowerCase()));

  const TabBtn = ({ k, label }: { k: Tab; label: string }) => (
    <button onClick={() => { setTab(k); setOpen(null); }} className={cn("rounded-md px-4 py-1.5 text-sm", tab === k ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:text-foreground")}>{label}</button>
  );
  const Th = ({ label, tip, align }: { label: string; tip?: string; align?: "end" }) => (
    <th className={cn("px-3 py-2.5 font-medium", align === "end" ? "text-end" : "text-start")}>
      <span className="inline-flex items-center gap-1">{label}{tip && <TooltipProvider><Tooltip><TooltipTrigger asChild><button type="button" aria-label={tip}><Info className="h-3.5 w-3.5 text-muted-foreground" /></button></TooltipTrigger><TooltipContent className="max-w-56">{tip}</TooltipContent></Tooltip></TooltipProvider>}</span>
    </th>
  );

  const cpUsed = copilots.reduce((n, c) => n + c.used, 0);
  const cpAllow = copilots.reduce((n, c) => n + c.cycle_allowance, 0);
  const cpOt = copilots.reduce((n, c) => n + c.overtime, 0);
  const cpMonthly = copilots.reduce((n, c) => n + c.monthly_price, 0);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <PageHeader title={t("ag_credits_title")} />

      {/* Tabs */}
      <div className="inline-flex rounded-lg border border-border p-0.5">
        <TabBtn k="agents" label={t("ag_tab_agents")} />
        <TabBtn k="copilot" label={t("ag_tab_copilot")} />
      </div>

      {tab === "copilot" && copilots.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center gap-3 p-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary"><Sparkles className="h-7 w-7" /></div>
          <h2 className="text-lg font-semibold">{t("cp_no_copilot")}</h2>
          <Button onClick={() => navigate("/marketplace/ai?type=copilot")}>{t("cp_get")}</Button>
        </CardContent></Card>
      ) : (
        <>
          {/* Four tiles — for the open tab */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardContent className="space-y-2 p-5">
              <div className="text-sm text-muted-foreground">{t("ag_tile_used")}</div>
              <div className="text-2xl font-bold">{fmtNum(tab === "agents" ? data.used_total : cpUsed, language)} <span className="text-base font-normal text-muted-foreground">/ {fmtNum(tab === "agents" ? data.allowance_total : cpAllow, language)}</span></div>
              <CreditsBar used={tab === "agents" ? data.used_total : cpUsed} allowance={tab === "agents" ? data.allowance_total : cpAllow} />
            </CardContent></Card>
            <Card><CardContent className="space-y-1 p-5">
              <div className="text-sm text-muted-foreground">{t("ag_tile_overtime")}</div>
              <div className="text-2xl font-bold">{fmtNum(tab === "agents" ? data.overtime_total : cpOt, language)}</div>
              <div className="text-xs text-muted-foreground">{t("ag_tile_overtime_sub")}</div>
            </CardContent></Card>
            <Card><CardContent className="space-y-1 p-5">
              <div className="text-sm text-muted-foreground">{t("ag_tile_cycle")}</div>
              <div className="text-lg font-semibold">{fill(t("ag_renews_date"), { date: data.renews_on })}</div>
              <div className="text-xs text-muted-foreground">{fill(t("ag_days_left"), { days: data.days_left })}</div>
            </CardContent></Card>
            <button onClick={() => navigate("/billing/plan")} className="text-start">
              <Card className="h-full hover:border-primary"><CardContent className="space-y-1 p-5">
                <div className="text-sm text-muted-foreground">{t("ag_tile_monthly")}</div>
                <div className="text-2xl font-bold">{fmtSar(tab === "agents" ? data.monthly_amount : cpMonthly, language)}</div>
              </CardContent></Card>
            </button>
          </div>

          {/* Toolbar (agents) */}
          {tab === "agents" && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1"><Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ag_search_agent")} className="ps-9" /></div>
              <Button variant="secondary" size="sm" onClick={() => setBuyFor("pick")}><Zap className="h-4 w-4" /> {t("ag_buy_overtime")}</Button>
            </div>
          )}

          {/* Table */}
          <Card><CardContent className="p-0">
            <div className="overflow-x-auto">
              {tab === "agents" ? (
                <table className="w-full table-fixed text-sm">
                  <colgroup><col className="w-8" /><col className="w-[26%]" /><col className="w-[13%]" /><col className="w-[24%]" /><col className="w-[13%]" /><col className="w-[12%]" /><col className="w-[12%]" /></colgroup>
                  <thead><tr className="border-b border-border text-muted-foreground">
                    <th /><Th label={t("ag_c_agent")} /><Th label={t("ag_plan")} /><Th label={t("ag_c_used_cycle")} tip={t("ag_tt_used")} /><Th label={t("ag_c_overtime")} tip={t("ag_tt_overtime")} align="end" /><Th label={t("ag_c_status")} /><th />
                  </tr></thead>
                  <tbody>
                    {rows.map((a) => {
                      const expanded = open === a.id;
                      return (
                        <React.Fragment key={a.id}>
                          <tr className="border-b border-border/60">
                            <td className="ps-3"><button onClick={() => setOpen(expanded ? null : a.id)} aria-label="expand">{expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4 rtl:rotate-180" />}</button></td>
                            <td className="px-3 py-2.5"><span className="flex min-w-0 items-center gap-2"><AgentAvatar agentKey={a.id} name={a.name} size={32} /> <span className="min-w-0"><span className="block truncate font-medium">{loc(a.name, language)}</span>{a.core_name && <span className="block truncate text-xs text-muted-foreground">{loc(a.core_name, language)}</span>}</span></span></td>
                            <td className="px-3 py-2.5"><Pill className="bg-muted text-muted-foreground">{planLabel(a.plan_key)}</Pill></td>
                            <td className="px-3 py-2.5"><div className="text-xs">{fmtNum(a.used, language)} {t("ag_of")} {fmtNum(a.allowance, language)}</div><CreditsBar used={a.used} allowance={a.allowance} /></td>
                            <td className="px-3 py-2.5 text-end tabular-nums">{fmtNum(a.overtime, language)}</td>
                            <td className="px-3 py-2.5">{a.status && <StatusChip lifecycle="hired_agent" value={a.status} />}</td>
                            <td className="px-3 py-2.5 text-end"><Button variant="secondary" size="sm" onClick={() => setBuyFor({ id: a.id, name: a.name })}>{t("ag_buy_overtime")}</Button></td>
                          </tr>
                          {expanded && (
                            <tr className="border-b border-border/60 bg-muted/30"><td colSpan={7} className="p-4">
                              <div className="mb-2 text-sm font-medium">{t("ag_this_cycle")}</div>
                              <CycleChart daily={a.daily} used={a.used} allowance={a.allowance} agentName={loc(a.name, language)} cycleStart={data.cycle_start} cycleEnd={data.cycle_end} today={data.today} />
                            </td></tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <table className="w-full table-fixed text-sm">
                  <colgroup><col className="w-[30%]" /><col className="w-[18%]" /><col className="w-[24%]" /><col className="w-[14%]" /><col className="w-[14%]" /></colgroup>
                  <thead><tr className="border-b border-border text-muted-foreground">
                    <Th label={t("ag_tab_copilot")} /><Th label={t("cp_seats")} /><Th label={t("ag_c_used_cycle")} tip={t("ag_tt_used")} /><Th label={t("ag_c_overtime")} tip={t("ag_tt_overtime")} align="end" /><th />
                  </tr></thead>
                  <tbody>
                    {copilots.map((c) => (
                      <tr key={c.id} className="border-b border-border/60">
                        <td className="px-3 py-2.5"><span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /><span className="font-medium">{t("cp_senaiy")}</span></span></td>
                        <td className="px-3 py-2.5 text-muted-foreground">{fill(t("cp_bought_seats"), { std: c.bought.standard, prm: c.bought.premium })}</td>
                        <td className="px-3 py-2.5"><div className="text-xs">{fmtNum(c.used, language)} {t("ag_of")} {fmtNum(c.cycle_allowance, language)}</div><CreditsBar used={c.used} allowance={c.cycle_allowance} /></td>
                        <td className="px-3 py-2.5 text-end tabular-nums">{fmtNum(c.overtime, language)}</td>
                        <td className="px-3 py-2.5 text-end"><Button variant="secondary" size="sm" onClick={() => setCpOvertime(c.id)}>{t("ag_buy_overtime")}</Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </CardContent></Card>
        </>
      )}

      {buyFor && (
        <BuyOvertimeDialog open={!!buyFor} onOpenChange={(v) => !v && setBuyFor(null)}
          agentId={buyFor === "pick" ? undefined : buyFor.id} agentName={buyFor === "pick" ? undefined : buyFor.name}
          agents={(data.agents as Row[]).map((a) => ({ id: a.id, name: a.name }))} />
      )}
      {cpOvertime && <CopilotOvertimeDialog open={!!cpOvertime} onOpenChange={(v) => !v && setCpOvertime(null)} copilotId={cpOvertime} />}
    </div>
  );
}
