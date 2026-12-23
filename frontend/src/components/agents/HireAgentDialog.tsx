import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@solvfast/ui";
import { CheckCircle2, Download } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import * as api from "@/services/api";
import { fmtSar, fmtNum, loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import { usePayment } from "@/components/purchase/payment";
import type { Loc } from "@/data/types";

/** Hire an agent through the shared purchase popup (R6 §6.2): Confirm & pay → Done. */
export function HireAgentDialog({ open, onOpenChange, agentId, agentName, planLabel, planKey, reportsTo, todayCharge, todayCredits }: {
  open: boolean; onOpenChange: (v: boolean) => void; agentId: string; agentName: Loc;
  planLabel: string; planKey: string; reportsTo: string; todayCharge: number; todayCredits: number;
}) {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const pay = usePayment();
  const [receipt, setReceipt] = useState<string>();

  async function apply() {
    const r = await api.hire_agent(agentId, planKey, reportsTo);
    setReceipt(r.receipt);
    toast.success(fill(t("ag_joined"), { name: loc(agentName, language) }));
  }
  const row = (k: string, v: React.ReactNode) => <div className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></div>;

  const steps: StepDef[] = [
    { key: "confirm", label: t("cp_confirm_pay"), primaryLabel: `${t("pay_pay")} ${fmtSar(todayCharge, language)}`, onPrimary: pay.usingNew ? undefined : apply, canNext: pay.valid, body: (
      <div className="space-y-4">
        <div className="space-y-1.5 rounded-xl bg-muted/50 p-3 text-sm">
          {row(planLabel, loc(agentName, language))}
          {row(t("ag_credits"), `${fmtNum(todayCredits, language)} ${t("ag_credits")}`)}
          <div className="flex justify-between border-t border-border pt-1 font-semibold"><span>{t("pur_due_today")}</span><span>{fmtSar(todayCharge, language)}</span></div>
        </div>
        {pay.node}
      </div>
    ) },
  ];
  if (pay.usingNew) steps.push({ key: "verify", label: t("pay_verify_step"), primaryLabel: t("pay_verify_btn"), canNext: pay.codeValid, onPrimary: apply, body: pay.verifyNode });
  steps.push({ key: "done", label: t("sub_done"), terminal: true, body: (
    <div className="space-y-3 py-2 text-center">
      <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
      <div className="font-semibold">{t("pay_paid")} · {receipt}</div>
      <div className="flex justify-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => toast.success(t("pay_receipt_downloaded"))}><Download className="h-4 w-4" /> {t("pay_download_receipt")}</Button>
        <Button size="sm" onClick={() => { onOpenChange(false); navigate("/agents"); }}>{t("ag_go_to_team")}</Button>
      </div>
    </div>
  ) });

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow="purchase" title={fill(t("ag_hire_confirm_title"), { name: loc(agentName, language) })} steps={steps} />;
}
