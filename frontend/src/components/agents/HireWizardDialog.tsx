import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@solvfast/ui";
import { CheckCircle2, Download, HelpCircle } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useConfig } from "@/hooks/useConfig";
import { PlanOptionCards, usePlanLabel, type ApiAgent } from "@/components/agents/parts";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import { usePayment } from "@/components/purchase/payment";
import { agentPlanPrice, agentAllowance } from "@/lib/derive";
import { prorateAgent, prorateAgentCredits } from "@/lib/billing";
import { fmtSar, fmtNum, loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import * as api from "@/services/api";

/**
 * Hire an agent in one popup (R6 §6.2): step 1 the plan, step 2 who it reports to, step 3 confirm & pay (then
 * verify if paying with a new card, then Done). Self-contained — manages plan + reports-to internally.
 */
export function HireWizardDialog({ open, onOpenChange, agent, initialReportsTo }: {
  open: boolean; onOpenChange: (v: boolean) => void; agent: ApiAgent; initialReportsTo?: string;
}) {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const cfg = useConfig();
  const planLabel = usePlanLabel();
  const pay = usePayment();
  const [planKey, setPlanKey] = useState<string>();
  const [reportsTo, setReportsTo] = useState<string | undefined>(initialReportsTo);
  const [receipt, setReceipt] = useState<string>();

  // Grid cards pass a catalogue agent without `plans` (only get_agent adds them) — derive them from config.
  const plans = (agent.plans && agent.plans.length ? agent.plans
    : cfg ? ["on_call", "part_time", "full_time"].map((k) => ({ key: k, price: agentPlanPrice(agent, cfg, k), allowance: agentAllowance(agent, cfg, k) })) : []);
  const plan = plans.find((p) => p.key === planKey);
  const todayCharge = plan ? prorateAgent(plan.price) : 0;
  const todayCredits = plan ? prorateAgentCredits(plan.allowance) : 0;

  async function apply() {
    if (!planKey || !reportsTo) return;
    const r = await api.hire_agent(agent.id, planKey, reportsTo);
    setReceipt(r.receipt);
    toast.success(fill(t("ag_joined"), { name: loc(agent.name, language) }));
  }
  const row = (k: string, v: React.ReactNode) => <div className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></div>;

  const steps: StepDef[] = useMemo(() => {
    const s: StepDef[] = [
      // 1 · Plan
      { key: "plan", label: t("ag_plan"), canNext: !!planKey, body: (
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">{t("ag_pick_plan")}</div>
          <PlanOptionCards plans={plans} selected={planKey} onSelect={setPlanKey} />
        </div>
      ) },
      // 2 · Reports to
      { key: "reports_to", label: t("ag_reports_to"), canNext: !!reportsTo, body: (
        <div className="space-y-1.5">
          <span className="flex items-center gap-1 text-sm font-medium">{t("ag_reports_to")}
            <TooltipProvider><Tooltip><TooltipTrigger asChild><button type="button"><HelpCircle className="h-3.5 w-3.5 text-muted-foreground" /></button></TooltipTrigger><TooltipContent>{t("ag_reports_to_hint")}</TooltipContent></Tooltip></TooltipProvider>
          </span>
          <Select value={reportsTo} onValueChange={setReportsTo}>
            <SelectTrigger><SelectValue placeholder={t("ag_reports_to")} /></SelectTrigger>
            <SelectContent>{cfg?.staff.map((m) => <SelectItem key={m.id} value={m.id}>{m.name} — {m.title}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      ) },
      // 3 · Confirm & pay
      { key: "confirm", label: t("cp_confirm_pay"), primaryLabel: `${t("pay_pay")} ${fmtSar(todayCharge, language)}`, onPrimary: pay.usingNew ? undefined : apply, canNext: pay.valid, body: (
        <div className="space-y-4">
          <div className="space-y-1.5 rounded-xl bg-muted/50 p-3 text-sm">
            {row(planLabel(planKey), loc(agent.name, language))}
            {row(t("ag_credits"), `${fmtNum(todayCredits, language)} ${t("ag_credits")}`)}
            <div className="flex justify-between border-t border-border pt-1 font-semibold"><span>{t("pur_due_today")}</span><span>{fmtSar(todayCharge, language)}</span></div>
          </div>
          {pay.node}
        </div>
      ) },
    ];
    if (pay.usingNew) s.push({ key: "verify", label: t("pay_verify_step"), primaryLabel: t("pay_verify_btn"), canNext: pay.codeValid, onPrimary: apply, body: pay.verifyNode });
    s.push({ key: "done", label: t("sub_done"), terminal: true, body: (
      <div className="space-y-3 py-2 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
        <div className="font-semibold">{t("pay_paid")} · {receipt}</div>
        <div className="flex justify-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => toast.success(t("pay_receipt_downloaded"))}><Download className="h-4 w-4" /> {t("pay_download_receipt")}</Button>
          <Button size="sm" onClick={() => { onOpenChange(false); navigate("/agents"); }}>{t("ag_go_to_team")}</Button>
        </div>
      </div>
    ) });
    return s;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey, reportsTo, pay.node, pay.valid, pay.usingNew, pay.codeValid, pay.verifyNode, todayCharge, todayCredits, receipt, language]);

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow="purchase" title={fill(t("ag_hire_confirm_title"), { name: loc(agent.name, language) })} steps={steps} />;
}
