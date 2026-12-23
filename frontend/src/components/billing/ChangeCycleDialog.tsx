import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { fmtSar } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { packagesAppsMonthly, MONTHLY } from "@/lib/billing";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";

/** Change billing cycle (S1 §4.2) — Select → Review (what changes) → Confirm → Done. Works both ways. */
export function ChangeCycleDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t, language } = useApp();
  const billing = useApi(["get_billing"], api.get_billing).data;
  const tier = useApi(["get_subscription"], api.get_subscription).data?.subscription.tier ?? 1;
  const [pick, setPick] = useState<"monthly" | "annual" | null>(null);

  const cur = (billing?.cycle ?? "monthly") as "monthly" | "annual";
  const nextBilling = billing?.next_billing ?? "";
  const monthlyPkg = packagesAppsMonthly(tier);
  const annual = Math.round((monthlyPkg / MONTHLY) * 10 * 100) / 100;   // 10 months for 12, at the base rate
  const monthlyYear = Math.round(monthlyPkg * 12 * 100) / 100;

  async function apply() { if (pick) await api.change_billing_cycle(pick); }

  const option = (key: "monthly" | "annual") => {
    const isCur = key === cur;
    return (
      <button key={key} disabled={isCur} onClick={() => setPick(key)} className={`flex w-full items-center justify-between rounded-lg border p-3 text-start text-sm disabled:opacity-70 ${pick === key ? "border-primary bg-primary/5" : "border-border"}`}>
        <span className="font-semibold">{key === "monthly" ? t("sub_monthly") : t("bill_annual")}{isCur ? ` · ${t("pur_current")}` : ""}</span>
      </button>
    );
  };

  const steps: StepDef[] = [
    { key: "select", label: t("bc_select"), canNext: !!pick, body: <div className="space-y-2">{option("monthly")}{option("annual")}</div> },
    { key: "review", label: t("sub_review"), body: pick ? (
      <p className="rounded-xl bg-muted/50 p-3 text-sm">{pick === "annual"
        ? fill(t("bill_annual_review"), { a: fmtSar(annual, language), m: fmtSar(monthlyYear, language), date: nextBilling })
        : fill(t("bill_monthly_review"), { date: nextBilling })}</p>
    ) : null },
    { key: "confirm", label: t("cp_confirm"), primaryLabel: t("confirm"), onPrimary: apply, body: pick ? (
      <p className="py-2 text-center text-sm">{pick === "annual" ? t("bill_annual") : t("sub_monthly")} · {fill(t("cp_from_date"), { date: nextBilling })}</p>
    ) : null },
    { key: "done", label: t("sub_done"), terminal: true, body: (
      <div className="space-y-2 py-2 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-primary" /><div className="font-semibold">{fill(t("pur_scheduled_for"), { date: nextBilling })}</div></div>
    ) },
  ];

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow="purchase" title={t("bill_cycle_title")} steps={steps} />;
}
