import { useState } from "react";
import { Button } from "@solvfast/ui";
import { CheckCircle2, Download } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import * as api from "@/services/api";
import { fmtSar, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import { usePayment } from "@/components/purchase/payment";

type Which = "estimate" | "more_hours" | "impl";

/** Pay an expert estimate / more hours / implementation hours through the shared purchase popup (R4 §3.3). */
export function ApproveHoursDialog({ open, onOpenChange, requestId, which = "more_hours", hours, amount, rate, totalHours, totalAmount }: {
  open: boolean; onOpenChange: (v: boolean) => void; requestId: string; which?: Which;
  hours: number; amount: number; rate?: number; totalHours?: number; totalAmount?: number;
}) {
  const { t, language } = useApp();
  const pay = usePayment();
  const [onInvoice, setOnInvoice] = useState(false);
  const [receipt, setReceipt] = useState<string>();

  async function apply() {
    const r = which === "impl" ? await api.pay_impl_hours(requestId, onInvoice)
      : await api.pay_hours(requestId, which, onInvoice);
    setReceipt(r.receipt);
    toast.success(onInvoice ? t("sup_added_invoice") : t("sup_paid_toast"));
  }
  const row = (k: string, v: React.ReactNode) => <div className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></div>;

  const steps: StepDef[] = [
    { key: "review", label: t("sub_review"), body: (
      <div className="space-y-1.5 rounded-xl bg-muted/50 p-3 text-sm">
        {row(t("sup_hours_word_cap"), `${fmtNum(hours, language)} ${t("sup_hours_word")}`)}
        {rate !== undefined && row(t("sup_rate"), `${fmtSar(rate, language)} / ${t("sup_hour_one")}`)}
        {row(t("sup_total"), fmtSar(amount, language))}
        {totalHours !== undefined && totalAmount !== undefined && row(t("sup_new_total"), fill(t("sup_more_hours_total"), { hours: totalHours, amount: fmtSar(totalAmount, language) }))}
      </div>
    ) },
    { key: "confirm", label: t("cp_confirm_pay"),
      primaryLabel: onInvoice ? t("sup_add_invoice") : `${t("pay_pay")} ${fmtSar(amount, language)}`,
      onPrimary: (onInvoice || !pay.usingNew) ? apply : undefined, canNext: onInvoice || pay.valid,
      body: (
        <div className="space-y-4">
          <div className="space-y-1.5 rounded-xl bg-muted/50 p-3 text-sm">{row(`${fmtNum(hours, language)} ${t("sup_hours_word")}`, fmtSar(amount, language))}<div className="flex justify-between border-t border-border pt-1 font-semibold"><span>{t("pur_due_today")}</span><span>{onInvoice ? fmtSar(0, language) : fmtSar(amount, language)}</span></div></div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm"><input type="radio" checked={!onInvoice} onChange={() => setOnInvoice(false)} /> {t("sup_pay_card")}</label>
            <label className="flex items-center gap-2 text-sm"><input type="radio" checked={onInvoice} onChange={() => setOnInvoice(true)} /> {t("sup_add_invoice")}</label>
          </div>
          {!onInvoice && pay.node}
        </div>
      ) },
  ];
  if (!onInvoice && pay.usingNew) steps.push({ key: "verify", label: t("pay_verify_step"), primaryLabel: t("pay_verify_btn"), canNext: pay.codeValid, onPrimary: apply, body: pay.verifyNode });
  steps.push({ key: "done", label: t("sub_done"), terminal: true, body: (
    <div className="space-y-3 py-2 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-success" />
      <div className="font-semibold">{receipt ? `${t("pay_paid")} · ${receipt}` : t("sup_added_invoice")}</div>
      {receipt && <Button variant="secondary" size="sm" onClick={() => toast.success(t("pay_receipt_downloaded"))}><Download className="h-4 w-4" /> {t("pay_download_receipt")}</Button>}
    </div>
  ) });

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow="purchase" title={fill(t("sup_approve_hours"), { hours })} steps={steps} />;
}
