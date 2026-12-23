import { useState } from "react";
import { Button } from "@solvfast/ui";
import { CheckCircle2, Download } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { fmtSar } from "@/lib/format";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import { usePayment } from "@/components/purchase/payment";

/** Pay an invoice through the shared purchase popup (S1 §1.3): Review → Pay → Verify (new card) → Done. */
export function PayDialog({ open, onOpenChange, label, amount, onPay }: {
  open: boolean; onOpenChange: (v: boolean) => void; label: string; amount: number; onPay: () => Promise<{ receipt?: string } | void>;
}) {
  const { t, language } = useApp();
  const pay = usePayment();
  const [receipt, setReceipt] = useState<string>();

  async function apply() {
    const r = await onPay();
    setReceipt((r && "receipt" in r ? r.receipt : undefined) ?? "R-2026-0000");
  }

  const steps: StepDef[] = [
    { key: "review", label: t("sub_review"), body: (
      <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3 text-sm"><span className="text-muted-foreground">{label}</span><span className="text-lg font-bold">{fmtSar(amount, language)}</span></div>
    ) },
    { key: "pay", label: t("pay_pay"), primaryLabel: `${t("pay_pay")} ${fmtSar(amount, language)}`, canNext: pay.valid, onPrimary: pay.usingNew ? undefined : apply, body: (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3 text-sm"><span className="text-muted-foreground">{label}</span><span className="font-bold">{fmtSar(amount, language)}</span></div>
        {pay.node}
      </div>
    ) },
  ];
  if (pay.usingNew) steps.push({ key: "verify", label: t("pay_verify_step"), primaryLabel: t("pay_verify_btn"), canNext: pay.codeValid, onPrimary: apply, body: pay.verifyNode });
  steps.push({ key: "done", label: t("sub_done"), terminal: true, body: (
    <div className="space-y-3 py-2 text-center">
      <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
      <div className="font-semibold">{t("pay_paid")} · {receipt}</div>
      <Button variant="secondary" size="sm" onClick={() => toast.success(t("pay_receipt_downloaded"))}><Download className="h-4 w-4" /> {t("pay_download_receipt")}</Button>
    </div>
  ) });

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow="purchase" title={t("pay_title")} steps={steps} />;
}
