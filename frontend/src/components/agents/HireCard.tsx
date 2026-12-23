import { useState } from "react";
import { Card, CardContent, Button, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Tooltip, TooltipTrigger, TooltipContent, TooltipProvider, cn } from "@solvfast/ui";
import { HelpCircle } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useConfig } from "@/hooks/useConfig";
import { usePlanLabel, type ApiAgent } from "@/components/agents/parts";
import { HireAgentDialog } from "@/components/agents/HireAgentDialog";
import { fmtSar, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { prorateAgent, prorateAgentCredits, AGENT_DAYS_LEFT } from "@/lib/billing";

/** "Hire this agent" card (R6 §3) — plan + reports-to + summary; Hire opens the purchase popup (no overtime). */
export function HireCard({ agent, initialReportsTo }: { agent: ApiAgent; initialReportsTo?: string }) {
  const { t, language } = useApp();
  const cfg = useConfig();
  const planLabel = usePlanLabel();
  const [planKey, setPlanKey] = useState<string>();
  const [reportsTo, setReportsTo] = useState<string | undefined>(initialReportsTo);
  const [paying, setPaying] = useState(false);
  if (!cfg) return null;

  const plans = agent.plans ?? [];
  const plan = plans.find((p) => p.key === planKey);
  const canHire = !!planKey && !!reportsTo;
  const todayCharge = plan ? prorateAgent(plan.price) : 0;
  const todayCredits = plan ? prorateAgentCredits(plan.allowance) : 0;

  return (
    <Card className="xl:sticky xl:top-4"><CardContent className="space-y-4 p-5">
      <h2 className="text-lg font-semibold">{t("ag_hire_this")}</h2>

      {/* 1 · Plan */}
      <div className="space-y-2">
        <div className="text-sm font-medium">{t("ag_plan")}</div>
        {plans.map((p) => (
          <button key={p.key} type="button" onClick={() => setPlanKey(p.key)} aria-pressed={planKey === p.key}
            className={cn("w-full rounded-xl border p-3 text-start", planKey === p.key ? "border-primary bg-primary/10" : "border-border hover:bg-muted/50")}>
            <div className="flex items-center justify-between"><span className="font-medium">{planLabel(p.key)}</span><span className="text-sm">{fmtSar(p.price, language)} {t("per_month")}</span></div>
            <div className="text-xs text-muted-foreground">{fmtNum(p.allowance, language)} {t("ag_credits")} {t("per_month")}</div>
          </button>
        ))}
      </div>

      {/* 2 · Reports to */}
      <div className="space-y-1.5">
        <span className="flex items-center gap-1 text-sm font-medium">{t("ag_reports_to")}
          <TooltipProvider><Tooltip><TooltipTrigger asChild><button type="button"><HelpCircle className="h-3.5 w-3.5 text-muted-foreground" /></button></TooltipTrigger><TooltipContent>{t("ag_reports_to_hint")}</TooltipContent></Tooltip></TooltipProvider>
        </span>
        <Select value={reportsTo} onValueChange={setReportsTo}>
          <SelectTrigger><SelectValue placeholder={t("ag_reports_to")} /></SelectTrigger>
          <SelectContent>{cfg.staff.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} — {s.title}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {/* 3 · Summary */}
      {plan && (
        <div className="rounded-lg bg-muted/50 p-3 text-sm">
          {fill(t("ag_hire_summary"), { plan: planLabel(plan.key), price: fmtSar(plan.price, language), today: fmtSar(todayCharge, language), days: AGENT_DAYS_LEFT, credits: fmtNum(todayCredits, language) })}
        </div>
      )}

      {/* 4 · Hire */}
      <Button className="w-full" disabled={!canHire} onClick={() => setPaying(true)}>{t("ag_hire_verb")}</Button>

      {paying && planKey && reportsTo && (
        <HireAgentDialog open={paying} onOpenChange={setPaying} agentId={agent.id} agentName={agent.name}
          planLabel={planLabel(planKey)} planKey={planKey} reportsTo={reportsTo} todayCharge={todayCharge} todayCredits={todayCredits} />
      )}
    </CardContent></Card>
  );
}
