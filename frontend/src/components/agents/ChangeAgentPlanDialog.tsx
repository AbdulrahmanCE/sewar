import { useState } from "react";
import { Button, Pill, cn } from "@solvfast/ui";
import { CheckCircle2, Download } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useConfig } from "@/hooks/useConfig";
import * as api from "@/services/api";
import { fmtSar, fmtNum, loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { prorateAgent, prorateAgentCredits, AGENT_DAYS_LEFT } from "@/lib/billing";
import { usePlanLabel, type ApiAgent, type AgentPlan } from "@/components/agents/parts";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import { usePayment } from "@/components/purchase/payment";

const RANK: Record<string, number> = { on_call: 1, part_time: 2, full_time: 3 };

/** Change an agent's plan via the shared purchase popup (U4 §2). Larger = pay the prorated difference
 *  now (or next invoice); smaller = takes effect at the next renewal, nothing to pay. */
export function ChangeAgentPlanDialog({ open, onOpenChange, agent }: { open: boolean; onOpenChange: (v: boolean) => void; agent: ApiAgent }) {
  const { t, language } = useApp();
  const cfg = useConfig();
  const planLabel = usePlanLabel();
  const pay = usePayment();
  const [newPlan, setNewPlan] = useState<string | undefined>(agent.hired_plan_key);
  const [payMode, setPayMode] = useState<"now" | "next_invoice">("now");
  const [receipt, setReceipt] = useState<string>();
  if (!cfg) return null;

  const plans = agent.plans ?? [];
  const current = agent.hired_plan_key ?? "on_call";
  const currentPlan = plans.find((p) => p.key === current);
  const chosen = plans.find((p) => p.key === newPlan);
  const larger = newPlan ? RANK[newPlan] > RANK[current] : false;
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const curPrice = r2(currentPlan?.price ?? agent.plan_price ?? 0);
  const diff = chosen ? r2(chosen.price) - curPrice : 0; // round each plan price before diffing (spec: 90.72)
  const todayCharge = prorateAgent(diff);
  const fromAllow = agent.credits_allowance ?? currentPlan?.allowance ?? 0;
  const addCredits = chosen && currentPlan ? prorateAgentCredits(chosen.allowance - currentPlan.allowance) : 0;
  const toAllow = fromAllow + addCredits;
  const onNext = payMode === "next_invoice";

  async function apply() {
    if (!newPlan) return;
    const r = await api.change_agent_plan(agent.id, newPlan, payMode);
    setReceipt(r.receipt);
    toast.success(t("ag_plan_changed"));
  }

  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{k}</span><span className="text-end font-medium">{v}</span></div>;

  const steps: StepDef[] = [];

  // 1 · Select — current plan muted at the top, then the others with price/credits/difference.
  steps.push({ key: "select", label: t("cp_select_plan"), canNext: !!newPlan && newPlan !== current, body: (
    <div className="space-y-3">
      {currentPlan && (
        <div className="rounded-xl border border-border bg-muted/40 p-3">
          <div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{t("sel_current_package")}</span><Pill className="bg-muted text-muted-foreground">{t("ag_your_plan")}</Pill></div>
          <div className="mt-1 font-medium">{planLabel(current)}</div>
          <div className="text-sm text-muted-foreground">{fmtSar(curPrice, language)} {t("per_month")} · {fmtNum(currentPlan.allowance, language)} {t("ag_credits")}</div>
        </div>
      )}
      <div className="text-sm font-medium">{t("ag_choose_plan")}</div>
      <div className="space-y-2">
        {plans.filter((p) => p.key !== current).map((p: AgentPlan) => {
          const d = p.price - curPrice;
          const active = newPlan === p.key;
          return (
            <button key={p.key} type="button" onClick={() => setNewPlan(p.key)} aria-pressed={active}
              className={cn("w-full rounded-xl border p-3 text-start transition-colors", active ? "border-primary bg-primary/10" : "border-border hover:bg-muted/50")}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{planLabel(p.key)}</span>
                <span className={`text-xs font-medium ${d >= 0 ? "text-success" : "text-destructive"}`}>{d >= 0 ? "+" : "−"}{fmtSar(Math.abs(d), language)}</span>
              </div>
              <div className="mt-0.5 text-sm text-muted-foreground">{fmtSar(p.price, language)} {t("per_month")} · {fmtNum(p.allowance, language)} {t("ag_credits")}</div>
            </button>
          );
        })}
      </div>
    </div>
  ) });

  // 2 · Review
  steps.push({ key: "review", label: t("sub_review"), ...(larger ? {} : { primaryLabel: t("confirm"), onPrimary: apply }), body: chosen ? (
    <div className="space-y-3 text-sm">
      <Row k={`${planLabel(current)} → ${planLabel(chosen.key)}`} v={`${fmtSar(curPrice, language)} → ${fmtSar(chosen.price, language)}`} />
      {larger ? (
        <div className="space-y-1.5 rounded-xl bg-muted/50 p-3">
          <div className="text-xs font-medium text-muted-foreground">{fill(t("ag_cp_this_cycle_until"), { date: cfg.agent_cycle.end })}</div>
          <p>{fill(t("ag_cp_pay_diff"), { days: AGENT_DAYS_LEFT, amount: fmtSar(todayCharge, language), from: fmtNum(fromAllow, language), to: fmtNum(toAllow, language) })}</p>
        </div>
      ) : (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-destructive">{fill(t("ag_cp_smaller"), { date: agent.renews_on ?? cfg.agent_cycle.renews })}</div>
      )}
      <div className="space-y-1.5 rounded-xl bg-muted/50 p-3">
        <div className="text-xs font-medium text-muted-foreground">{fill(t("ag_cp_from_date"), { date: cfg.agent_cycle.renews })}</div>
        <p>{fill(t("ag_cp_from_val"), { price: fmtSar(chosen.price, language), credits: fmtNum(chosen.allowance, language) })}</p>
      </div>
    </div>
  ) : null });

  // 3 · Pay (larger only)
  if (larger) {
    steps.push({ key: "confirm", label: t("cp_confirm_pay"), primaryLabel: onNext ? t("confirm") : `${t("pay_pay")} ${fmtSar(todayCharge, language)}`,
      onPrimary: (pay.usingNew && !onNext) ? undefined : apply, canNext: onNext || pay.valid, body: (
        <div className="space-y-4">
          <div className="space-y-1.5 rounded-xl bg-muted/50 p-3 text-sm">
            <Row k={onNext ? t("ag_add_next") : t("pur_due_today")} v={fmtSar(todayCharge, language)} />
          </div>
          <div className="space-y-2">
            <label className={cn("flex items-center gap-2 rounded-lg border p-3 text-sm", !onNext ? "border-primary bg-primary/5" : "border-border")}><input type="radio" checked={!onNext} onChange={() => setPayMode("now")} /> {t("pay_pay_now")}</label>
            <label className={cn("flex items-center gap-2 rounded-lg border p-3 text-sm", onNext ? "border-primary bg-primary/5" : "border-border")}><input type="radio" checked={onNext} onChange={() => setPayMode("next_invoice")} /> {t("ag_add_next")}</label>
          </div>
          {!onNext && pay.node}
        </div>
      ) });
    if (pay.usingNew && !onNext) steps.push({ key: "verify", label: t("pay_verify_step"), primaryLabel: t("pay_verify_btn"), canNext: pay.codeValid, onPrimary: apply, body: pay.verifyNode });
  }

  // 4 · Done
  steps.push({ key: "done", label: t("sub_done"), terminal: true, body: (
    <div className="space-y-3 py-2 text-center">
      <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
      {larger && !onNext
        ? <><div className="font-semibold">{t("pay_paid")} · {receipt}</div><Button variant="secondary" size="sm" onClick={() => toast.success(t("pay_receipt_downloaded"))}><Download className="h-4 w-4" /> {t("pay_download_receipt")}</Button></>
        : <div className="font-semibold">{larger ? t("ag_plan_changed") : fill(t("ag_cp_done_smaller"), { date: agent.renews_on ?? cfg.agent_cycle.renews })}</div>}
    </div>
  ) });

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow={larger ? "purchase" : "downgrade"} title={t("ag_change_plan")} steps={steps} />;
}
