import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Pill, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@solvfast/ui";
import { Wrench, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layouts/PageHeader";
import { AgentHeaderCard, AgentSections, CreditsBar, usePlanLabel, type ApiAgent } from "@/components/agents/parts";
import { BuyOvertimeDialog } from "@/components/agents/BuyOvertimeDialog";
import { ChangeAgentPlanDialog } from "@/components/agents/ChangeAgentPlanDialog";
import { CycleChart } from "@/components/agents/CycleChart";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { useConfig } from "@/hooks/useConfig";
import { fmtSar, fmtNum, loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import * as api from "@/services/api";

export default function AgentPage() {
  const { id = "" } = useParams();
  const { t, language } = useApp();
  const navigate = useNavigate();
  const cfg = useConfig();
  const planLabel = usePlanLabel();
  const agent = useApi(["get_agent", id], () => api.get_agent(id)).data?.agent as ApiAgent | null | undefined;

  const [changePlan, setChangePlan] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [buyOt, setBuyOt] = useState(false);
  const [editApprover, setEditApprover] = useState(false);
  const [approver, setApprover] = useState<string>();

  if (!agent || !cfg) return <div className="p-4 md:p-6"><PageHeader title={t("ag_team_title")} backTo="/agents" /></div>;

  const cyc = cfg.agent_cycle;
  const allowance = agent.credits_allowance ?? agent.ft_allowance;
  const price = agent.plan_price ?? (agent.plans ?? []).find((p) => p.key === agent.hired_plan_key)?.price ?? 0;
  const overtime = agent.overtime_credits ?? 0;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader title={t("ag_team_title")} backTo="/agents" />
      <AgentHeaderCard agent={agent} showPlan showStatus avatarSize={96}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => navigate(`/ai/logs?agent=${id}`)}><ScrollText className="h-4 w-4" /> {t("ag_logs")}</Button>
            <Button variant="secondary" onClick={() => navigate(`/help/requests/new?type=change_agent&agent=${id}`)}><Wrench className="h-4 w-4" /> {t("ag_request_modification")}</Button>
          </div>
        } />

      <div className="grid gap-6 xl:grid-cols-3">
        {/* End column: plan, overtime, usage */}
        <div className="space-y-6 xl:order-2 xl:col-span-1 xl:sticky xl:top-4 xl:self-start">
          <Card><CardContent className="space-y-4 p-5">
            <h2 className="text-lg font-semibold">{t("ag_your_plan")}</h2>
            <div className="flex items-center justify-between"><Pill className="bg-muted text-muted-foreground">{planLabel(agent.hired_plan_key)}</Pill><span className="font-semibold">{fmtSar(price, language)} {t("per_month")}</span></div>
            <div className="space-y-1.5">
              <div className="text-sm text-muted-foreground">{fmtNum(agent.credits_used, language)} {t("ag_used_of")} {fmtNum(allowance, language)} {t("ag_credits")}</div>
              <CreditsBar used={agent.credits_used} allowance={allowance} />
            </div>
            {agent.renews_on && <p className="text-sm text-muted-foreground">{t("ag_renews_on")} {agent.renews_on}</p>}
            {agent.plan_from_renewal && <p className="text-xs text-info">{fill(t("ag_plan_scheduled"), { plan: planLabel(agent.plan_from_renewal), date: agent.renews_on ?? "" })}</p>}

            {/* Change plan — the shared purchase popup (§2) */}
            <Button variant="secondary" className="w-full" onClick={() => setChangePlan(true)}>{t("ag_change_plan")}</Button>

            {/* Release / Keep */}
            {agent.status === "leaving" ? (
              <div className="space-y-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
                <span>{fill(t("ag_leaving_strip"), { name: loc(agent.name, language), date: agent.leaving_on ?? "" })}</span>
                <Button size="sm" variant="secondary" onClick={async () => { await api.keep_agent(id); toast.success(t("ag_kept")); }}>{t("ag_keep")}</Button>
              </div>
            ) : !releasing ? (
              <Button variant="destructive" className="w-full" onClick={() => setReleasing(true)}>{t("ag_release")}</Button>
            ) : (
              <div className="space-y-3 rounded-lg border border-destructive/40 p-3">
                <p className="text-sm">{fill(t("ag_release_confirm"), { name: loc(agent.name, language), date: agent.renews_on ?? "" })}</p>
                <div className="flex gap-2"><Button size="sm" variant="destructive" onClick={async () => { await api.release_agent(id); setReleasing(false); }}>{t("confirm")}</Button><Button size="sm" variant="ghost" onClick={() => setReleasing(false)}>{t("back")}</Button></div>
              </div>
            )}
          </CardContent></Card>

          <Card><CardContent className="space-y-3 p-5">
            <h2 className="text-lg font-semibold">{t("ag_overtime")}</h2>
            <div className="text-2xl font-bold">{fmtNum(overtime, language)} <span className="text-sm font-normal text-muted-foreground">{t("ag_overtime_credits")}</span></div>
            <Button variant="secondary" size="sm" onClick={() => setBuyOt(true)}>{t("ag_buy_overtime")}</Button>
          </CardContent></Card>

          <Card><CardContent className="space-y-3 p-5">
            <h2 className="text-lg font-semibold">{t("ag_this_cycle")}</h2>
            <CycleChart daily={agent.usage_daily} used={agent.credits_used} allowance={agent.credits_allowance ?? agent.ft_allowance} agentName={loc(agent.name, language)} cycleStart={cyc.start} cycleEnd={cyc.end} today={cfg.today} />
          </CardContent></Card>
        </div>

        {/* Start column: config + human-in-loop */}
        <div className="space-y-6 xl:order-1 xl:col-span-2">
          <AgentSections agent={agent} />
          <Card><CardContent className="space-y-3 p-5">
            <h2 className="text-lg font-semibold">{t("ag_human_in_loop")}</h2>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm"><span className="text-muted-foreground">{t("ag_reports_to")}: </span>{cfg.staff.find((s) => s.id === agent.reports_to)?.name ?? "—"}</span>
              {!editApprover ? <Button variant="secondary" size="sm" onClick={() => { setEditApprover(true); setApprover(agent.reports_to); }}>{t("ag_change")}</Button> : (
                <div className="flex items-center gap-2">
                  <Select value={approver} onValueChange={setApprover}><SelectTrigger className="h-9 w-48"><SelectValue /></SelectTrigger><SelectContent>{cfg.staff.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select>
                  <Button size="sm" disabled={!approver || approver === agent.reports_to} onClick={async () => { await api.set_agent_reports_to(id, approver!); setEditApprover(false); toast.success(t("saved_toast")); }}>{t("save")}</Button>
                </div>
              )}
            </div>
          </CardContent></Card>
        </div>
      </div>

      {buyOt && <BuyOvertimeDialog open={buyOt} onOpenChange={setBuyOt} agentId={id} agentName={agent.name} />}
      {changePlan && <ChangeAgentPlanDialog open={changePlan} onOpenChange={setChangePlan} agent={agent} />}
    </div>
  );
}
