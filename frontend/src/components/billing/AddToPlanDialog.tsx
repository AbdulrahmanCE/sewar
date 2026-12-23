import { useState } from "react";
import { Button } from "@solvfast/ui";
import { CheckCircle2, Download } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtSar } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { priceAtTier, itemImplementation } from "@/lib/billing";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import { usePayment } from "@/components/purchase/payment";

export function AddToPlanDialog({ open, onOpenChange, itemId }: { open: boolean; onOpenChange: (v: boolean) => void; itemId: string }) {
  const { t, language } = useApp();
  const groups = useApi(["list_marketplace", "all"], () => api.list_marketplace()).data?.groups ?? {};
  const subData = useApi(["get_subscription"], api.get_subscription).data;
  const catalogApps = useApi(["list_catalog_apps"], api.list_catalog_apps).data?.apps ?? [];
  const tier = subData?.subscription.tier ?? 1;
  const monthlyTotal = subData?.monthly_total ?? 0;
  const pay = usePayment();
  const [receipt, setReceipt] = useState<string>();
  const [payMode, setPayMode] = useState<"now" | "next_invoice">("now");

  const item = Object.values(groups).flat().find((m) => m.id === itemId);
  if (!item) return null;

  const monthly = priceAtTier(item.monthly_price, tier);
  const { hours, fee } = itemImplementation(itemId, tier);
  const name = loc(item.name, language);
  const appNames = item.app_ids.map((id) => { const a = catalogApps.find((c) => c.id === id); return a ? loc(a.name, language) : null; }).filter(Boolean) as string[];
  const onNext = payMode === "next_invoice";

  async function apply() {
    const r = await api.add_to_plan(itemId, monthly, item!.name, fee, payMode);
    setReceipt(r.receipt);
    toast.success(fill(t("atp_added_toast"), { name }));
  }

  function PayModeChoice() {
    return (
      <div className="space-y-2">
        <label className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${!onNext ? "border-primary bg-primary/5" : "border-border"}`}>
          <input type="radio" checked={!onNext} onChange={() => setPayMode("now")} /> {t("pay_pay_now")}
        </label>
        <label className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${onNext ? "border-primary bg-primary/5" : "border-border"}`}>
          <input type="radio" checked={onNext} onChange={() => setPayMode("next_invoice")} /> {t("atp_add_next")}
        </label>
      </div>
    );
  }

  function Row({ k, v }: { k: string; v: React.ReactNode }) {
    return <div className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{k}</span><span className="text-end font-medium">{v}</span></div>;
  }

  const steps: StepDef[] = [
    { key: "review", label: t("sub_review"), body: (
      <div className="space-y-3 text-sm">
        <div>
          <div className="text-base font-semibold">{name}</div>
          {appNames.length > 0 && <p className="text-xs text-muted-foreground">{appNames.join(" · ")}</p>}
        </div>
        <div className="space-y-1.5 rounded-xl bg-muted/50 p-3">
          <Row k={t("atp_monthly")} v={<><span className="text-muted-foreground line-through">{fmtSar(monthlyTotal, language)}</span> → {fmtSar(monthlyTotal + monthly, language)} {t("per_month")}</>} />
          <Row k={t("atp_onetime")} v={`${hours} ${t("implp_hours_word")} · ${fmtSar(fee, language)}`} />
        </div>
        <p className="text-xs text-muted-foreground">{t("atp_golive_note")}</p>
      </div>
    ) },
    { key: "confirm", label: t("cp_confirm_pay"), primaryLabel: onNext ? t("confirm") : `${t("pay_pay")} ${fmtSar(fee, language)}`,
      onPrimary: (pay.usingNew && !onNext) ? undefined : apply, canNext: onNext || pay.valid, body: (
        <div className="space-y-4">
          <div className="space-y-1.5 rounded-xl bg-muted/50 p-3 text-sm">
            <Row k={t("atp_onetime")} v={fmtSar(fee, language)} />
            <div className="flex justify-between border-t border-border pt-1 font-semibold"><span>{onNext ? t("atp_add_next") : t("pur_due_today")}</span><span>{fmtSar(fee, language)}</span></div>
            <p className="pt-1 text-xs font-normal text-muted-foreground">{onNext ? t("atp_monthly_starts") : t("atp_golive_note")}</p>
          </div>
          <PayModeChoice />
          {!onNext && pay.node}
        </div>
      ) },
  ];
  if (pay.usingNew && !onNext) steps.push({ key: "verify", label: t("pay_verify_step"), primaryLabel: t("pay_verify_btn"), canNext: pay.codeValid, onPrimary: apply, body: pay.verifyNode });
  steps.push({ key: "done", label: t("sub_done"), terminal: true, body: (
    <div className="space-y-3 py-2 text-center">
      <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
      <div className="font-semibold">{onNext ? fill(t("atp_added_toast"), { name }) : `${t("pay_paid")} · ${receipt}`}</div>
      {!onNext && <Button variant="secondary" size="sm" onClick={() => toast.success(t("pay_receipt_downloaded"))}><Download className="h-4 w-4" /> {t("pay_download_receipt")}</Button>}
    </div>
  ) });

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow="purchase" title={fill(t("atp_title"), { name })} steps={steps} />;
}
