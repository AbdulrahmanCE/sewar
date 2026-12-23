/**
 * AI Marketplace (O15) — one page for Senaiy Copilot and the AI agents. The toolbar chips (All · Copilot · Agents ·
 * one per app) pick what shows; the Copilot featured card is first (full width), the agent grid follows under its
 * heading. Buying flows are the EXISTING ones (GetCopilotDialog for Copilot; the agent hire page for agents).
 * The level/cancel of Copilot and per-agent plan/remove live in Billing ▸ Plan — not here.
 */
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Input, Pill, cn, useListState, SavedFilters, FilterBuilder, type ColumnDef } from "@solvfast/ui";
import { Search, Eye, Sparkles, Check } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { AgentAvatar, WorksInChips, type ApiAgent } from "@/components/agents/parts";
import { GetCopilotDialog } from "@/components/agents/GetCopilotDialog";
import { HireWizardDialog } from "@/components/agents/HireWizardDialog";
import { SenaiyMark } from "@/components/ai/SenaiyMark";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { useConfig } from "@/hooks/useConfig";
import { useAppNames } from "@/hooks/useAppNames";
import { agentPlanPrice } from "@/lib/derive";
import { loc, fmtSar, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import * as api from "@/services/api";

type AgentRow = ApiAgent & { _name: string };

export default function MarketplaceAI() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const cfg = useConfig();
  const appName = useAppNames();

  const agents = (useApi(["list_catalogue_agents", "all"], () => api.list_catalogue_agents("all")).data?.agents ?? []) as ApiAgent[];
  const cpData = useApi(["list_copilots"], api.list_copilots).data;
  const copilot = cpData?.copilots[0];

  // Apps that have catalogue agents → the per-app chips + the Works-in chips scope (from the client's packages).
  const appIds = useMemo(() => {
    const set = new Set<string>();
    agents.forEach((a) => a.works_in.forEach((w) => set.add(w)));
    return [...set];
  }, [agents]);

  const rows = useMemo<AgentRow[]>(() => agents.map((a) => ({ ...a, _name: loc(a.name, language) })), [agents, language]);
  const columns = useMemo<ColumnDef<AgentRow>[]>(() => [
    { key: "_name", label: { en: "Name", ar: "الاسم" }, type: "text" },
    { key: "works_in", label: { en: "Works in", ar: "يعمل في" }, type: "select", options: appIds.map((id) => ({ value: id, label: appName(id) })) },
  ], [appIds, appName]);
  const list = useListState<AgentRow>({ rows, columns, rowKey: (r) => r.id, searchFields: ["_name"], viewKey: "MarketplaceAI" });

  const [hireFor, setHireFor] = useState<AgentRow | null>(null);
  // One page: the Copilot is always shown, and the AI agents grid lists only the agents not yet on the team.
  const gridRows = list.rows.filter((a) => !a.is_hired);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader title={t("aim_title")} subtitle={t("aim_helper")} />

      {/* Toolbar — search + chips (start) · Saved · Filter · Request a custom agent (end) */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={list.search} onChange={(e) => list.setSearch(e.target.value)} placeholder={t("aim_search")} aria-label={t("aim_search")} className="ps-9" />
        </div>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <SavedFilters saved={list.saved} activeCount={list.activeCount} onApply={list.applySaved} onSave={list.saveCurrent} onDelete={list.removeSaved} />
          <FilterBuilder fields={list.filterFields} query={list.query} onChange={list.setQuery} activeCount={list.activeCount} />
          <Button onClick={() => navigate("/help/requests/new?type=new_custom_agent")}><Sparkles className="h-4 w-4" /> {t("ag_request_custom")}</Button>
        </div>
      </div>

      {/* 2.2 Copilot — full-width featured card, always first */}
      {copilot && <CopilotFeature copilot={copilot} />}

      {/* 2.3 AI agents — the grid (agents not yet on the team) */}
      {(
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-lg font-semibold">{t("aim_agents_heading")}</h2>
            <span className="text-sm text-muted-foreground">{t("aim_agents_sub")}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {gridRows.map((a) => {
              const skills = a.skills.slice(0, 3);
              const extra = a.skills.length - skills.length;
              const fromPrice = cfg ? agentPlanPrice(a, cfg, "on_call") : 0;
              const worksIn = a.works_in.filter((w) => appIds.includes(w));
              return (
                <Card key={a.id} role="button" tabIndex={0}
                  onClick={() => navigate(`/agents/hire/${a.id}`)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(`/agents/hire/${a.id}`); } }}
                  className="flex cursor-pointer flex-col outline-none transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring">
                  <CardContent className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-start gap-3">
                      <AgentAvatar agentKey={a.id} name={a.name} size={56} bare />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">{loc(a.name, language)}</div>
                        {a.core_name && <div className="truncate text-xs text-muted-foreground">{loc(a.core_name, language)}</div>}
                        <div className="mt-1 flex flex-wrap gap-1">
                          {a.is_hired && <Pill className="bg-[#11BF9D]/15 text-[#11BF9D]">{t("ag_on_your_team")}</Pill>}
                          {a.is_custom && <Pill className="bg-primary/15 text-primary">{t("ag_built_for_you")}</Pill>}
                        </div>
                      </div>
                    </div>
                    <p className="line-clamp-3 text-sm text-muted-foreground">{loc(a.desc, language)}</p>
                    <div>
                      <div className="mb-1 text-xs font-medium text-muted-foreground">{t("ag_works_in")}</div>
                      <WorksInChips ids={worksIn} />
                    </div>
                    <div>
                      <div className="mb-1 text-xs font-medium text-muted-foreground">{t("ag_skills")}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {skills.map((s, i) => <Pill key={i} className="bg-muted text-muted-foreground">{loc(s, language)}</Pill>)}
                        {extra > 0 && <Pill className="bg-muted text-muted-foreground">+{extra}</Pill>}
                      </div>
                    </div>
                    <div className="mt-auto space-y-2 border-t border-border pt-3">
                      <div className="text-sm">
                        <span className="text-muted-foreground">{t("ag_from")} </span>
                        <span className="font-semibold">{fmtSar(fromPrice, language)}</span>
                        <span className="text-muted-foreground"> {t("per_month")} · {t("ag_up_to")} {fmtNum(a.ft_allowance, language)} {t("ag_credits")}</span>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/agents/hire/${a.id}`); }}><Eye className="h-4 w-4" /> {t("view")}</Button>
                        <Button size="sm" disabled={a.is_hired} onClick={(e) => { e.stopPropagation(); setHireFor(a); }}>{a.is_hired ? t("ag_on_your_team") : t("ag_hire_verb")}</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {hireFor && <HireWizardDialog open={!!hireFor} onOpenChange={(v) => !v && setHireFor(null)} agent={hireFor} />}
    </div>
  );
}

type ApiCopilot = Awaited<ReturnType<typeof api.list_copilots>>["copilots"][number];

/** The Copilot featured card — header + the two levels side by side; buy / manage via the existing flows. */
function CopilotFeature({ copilot }: { copilot: ApiCopilot }) {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const [get, setGet] = useState(false);
  const bought = copilot.bought_total > 0;
  const ownedLevel = copilot.bought.premium > 0 ? "premium" : copilot.bought.standard > 0 ? "standard" : null;

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <div className="flex flex-wrap items-start gap-3">
          <SenaiyMark className="h-10 w-10 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{t("cp_senaiy")}</span>
              <Pill className="bg-muted text-muted-foreground">{t("cp_for_whole_team")}</Pill>
              {bought && <Pill className="bg-[#11BF9D]/15 text-[#11BF9D]">{fill(t("cp_active_line"), { level: t(`cp_level_${ownedLevel}`), n: copilot.bought_total })}</Pill>}
            </div>
            <div className="mt-0.5 text-sm text-muted-foreground">{t("cp_blurb")}</div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {copilot.levels.map((lv) => {
            const owned = bought && lv.key === ownedLevel;
            return (
              <div key={lv.key} className={cn("rounded-xl border p-4", owned ? "border-primary bg-primary/5" : "border-border")}>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">{t(`cp_level_${lv.key}`)}</div>
                  {owned && <Pill className="bg-primary/15 text-primary"><Check className="h-3 w-3" /> {t("cp_your_level")}</Pill>}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">{loc(lv.desc, language)}</div>
                <div className="mt-2 text-sm font-semibold">{fmtSar(lv.price, language)} <span className="text-xs font-normal text-muted-foreground">{t("cp_per_person")}</span></div>
                <div className="text-xs text-muted-foreground">{fmtNum(lv.credits, language)} {t("cp_credits_per_person")}</div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {bought ? (
            <>
              <Button variant="text" onClick={() => navigate("/billing/plan#copilot")}>{t("cp_view_in_billing")}</Button>
              <Button variant="secondary" onClick={() => setGet(true)}>{t("cp_manage_seats")}</Button>
            </>
          ) : (
            <Button onClick={() => setGet(true)}>{t("cp_get")}</Button>
          )}
        </div>
      </CardContent>
      {get && <GetCopilotDialog open={get} onOpenChange={setGet} copilotId={copilot.id} />}
    </Card>
  );
}

