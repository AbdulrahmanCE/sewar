import { useState } from "react";
import { Button, Pill } from "@solvfast/ui";
import { CheckCircle2, Download } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useConfig } from "@/hooks/useConfig";
import * as api from "@/services/api";
import { fmtSar, fmtNum } from "@/lib/format";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import { usePayment } from "@/components/purchase/payment";
import type { OvertimePackage } from "@/data/types";

/** Buy overtime for one Copilot (U4 §5.4) — shared by its seats; the copilot overtime packages. */
export function CopilotOvertimeDialog({ open, onOpenChange, copilotId }: { open: boolean; onOpenChange: (v: boolean) => void; copilotId: string }) {
  const { t, language } = useApp();
  const cfg = useConfig();
  const pay = usePayment();
  const [pick, setPick] = useState<OvertimePackage | null>(null);
  const [receipt, setReceipt] = useState<string>();
  if (!cfg) return null;

  async function apply() {
    if (!pick) return;
    const r = await api.buy_copilot_overtime(copilotId, pick.key);
    setReceipt(r.receipt);
    toast.success(t("saved_toast"));
  }
  const row = (k: React.ReactNode, v: React.ReactNode) => <div className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></div>;

  const steps: StepDef[] = [
    { key: "select", label: t("sla_select_package"), canNext: !!pick, body: (
      <div className="space-y-2">
        {cfg.copilot_overtime_packages.map((p) => (
          <button key={p.key} onClick={() => setPick(p)} className={`flex w-full items-center justify-between rounded-lg border p-3 text-start text-sm ${pick?.key === p.key ? "border-primary bg-primary/5" : "border-border"}`}>
            <span className="font-semibold">{fmtNum(p.credits, language)} {t("ag_credits")}</span>
            <span className="flex items-center gap-2">{p.discount > 0 && <Pill className="bg-success/15 text-success">-{Math.round(p.discount * 100)}%</Pill>}<span className="font-medium">{fmtSar(p.price, language)}</span></span>
          </button>
        ))}
      </div>
    ) },
    { key: "confirm", label: t("cp_confirm_pay"), primaryLabel: pick ? `${t("pay_pay")} ${fmtSar(pick.price, language)}` : t("pay_pay"), onPrimary: pay.usingNew ? undefined : apply, canNext: pay.valid, body: pick ? (
      <div className="space-y-4"><div className="space-y-1.5 rounded-xl bg-muted/50 p-3 text-sm">{row(`${fmtNum(pick.credits, language)} ${t("ag_credits")}`, fmtSar(pick.price, language))}<div className="flex justify-between border-t border-border pt-1 font-semibold"><span>{t("pur_due_today")}</span><span>{fmtSar(pick.price, language)}</span></div></div>{pay.node}</div>
    ) : null },
  ];
  if (pay.usingNew) steps.push({ key: "verify", label: t("pay_verify_step"), primaryLabel: t("pay_verify_btn"), canNext: pay.codeValid, onPrimary: apply, body: pay.verifyNode });
  steps.push({ key: "done", label: t("sub_done"), terminal: true, body: (
    <div className="space-y-3 py-2 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-success" /><div className="font-semibold">{t("pay_paid")} · {receipt}</div><Button variant="secondary" size="sm" onClick={() => toast.success(t("pay_receipt_downloaded"))}><Download className="h-4 w-4" /> {t("pay_download_receipt")}</Button></div>
  ) });

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow="purchase" title={t("cp_buy_overtime")} steps={steps} />;
}
