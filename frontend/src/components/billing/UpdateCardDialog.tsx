import { CheckCircle2 } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import * as api from "@/services/api";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import { usePayment } from "@/components/purchase/payment";

/** Update payment method (S1 §1.4) — Card details → Verify → Done, in the shared popup. No charge. */
export function UpdateCardDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t } = useApp();
  const pay = usePayment(true); // card-only

  async function apply() { await api.update_payment_method("1234", "12/28"); }

  const steps: StepDef[] = [
    { key: "card", label: t("pay_card_details"), canNext: pay.valid, body: pay.node },
    { key: "verify", label: t("pay_verify_step"), primaryLabel: t("pay_verify_btn"), canNext: pay.codeValid, onPrimary: apply, body: pay.verifyNode },
    { key: "done", label: t("sub_done"), terminal: true, body: (
      <div className="space-y-2 py-2 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-primary" /><div className="font-semibold">{t("bill_card_done")}</div></div>
    ) },
  ];

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow="purchase" title={t("bill_update_title")} steps={steps} />;
}
