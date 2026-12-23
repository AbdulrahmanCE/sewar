import { useState } from "react";
import { Button, Pill } from "@solvfast/ui";
import { CheckCircle2, Download, Check } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { fmtSar, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { prorate, prorateCredits } from "@/lib/billing";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import { usePayment } from "@/components/purchase/payment";
import type { CoinPackage } from "@/data/types";

const pkgLabel = (key: string, t: (k: string) => string) => (key === "advanced" ? t("co_advanced") : t("co_standard"));

export function ChangePackageDialog({ open, onOpenChange, currentKey }: { open: boolean; onOpenChange: (v: boolean) => void; currentKey: string }) {
  const { t, language } = useApp();
  const packages = (useApi(["get_bootstrap"], api.get_bootstrap).data?.config?.coin_packages ?? []) as CoinPackage[];
  const nextBilling = useApi(["get_subscription"], api.get_subscription).data?.subscription.next_billing ?? "";
  const pay = usePayment();
  const [pick, setPick] = useState<CoinPackage | null>(null);
  const [receipt, setReceipt] = useState<string>();

  const current = packages.find((p) => p.key === currentKey);
  const flow: "upgrade" | "downgrade" = currentKey === "standard" ? "upgrade" : "downgrade";
  const diff = pick && current ? pick.price - current.price : 0;
  const cycleCoins = pick && current ? prorateCredits(pick.coins - current.coins) : 0;

  async function apply() {
    if (!pick) return;
    const r = await api.change_sewar_package(pick.key, flow);
    setReceipt(r.receipt);
    toast.success(fill(t("cpkg_scheduled"), { pkg: pkgLabel(pick.key, t), date: flow === "upgrade" ? t("cpkg_starts_now") : nextBilling }));
  }

  const row = (k: string, v: React.ReactNode) => <div className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></div>;
  const col = (title: string, p?: CoinPackage, hl?: boolean) => (
    <div className={`space-y-0.5 rounded-xl border p-3 text-sm ${hl ? "border-primary" : "border-border"}`}>
      <div className="text-xs uppercase text-muted-foreground">{title}</div>
      <div className="font-semibold">{p ? pkgLabel(p.key, t) : "—"}</div>
      {p && <div className="text-muted-foreground">{fill(t("cpkg_coins_month"), { n: fmtNum(p.coins, language) })}</div>}
      {p && <div className="text-muted-foreground">{fmtSar(p.price, language)} {t("per_month")}</div>}
    </div>
  );

  const steps: StepDef[] = [
    { key: "select", label: t("bc_select"), canNext: !!pick, body: (
      <div className="space-y-3">
        {current && (
          <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <div className="mb-1 text-xs font-medium uppercase text-muted-foreground">{t("sel_current_package")}</div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span><span className="font-semibold">{pkgLabel(current.key, t)}</span> · <span className="text-muted-foreground">{fill(t("cpkg_coins_month"), { n: fmtNum(current.coins, language) })}</span></span>
              <span className="flex items-center gap-2"><span className="font-medium">{fmtSar(current.price, language)} {t("per_month")}</span><Pill className="bg-muted text-muted-foreground">{t("pur_current")}</Pill></span>
            </div>
          </div>
        )}
        <div className="text-sm font-medium">{t("sel_choose_new")}</div>
        {packages.filter((p) => p.key !== currentKey).map((p) => {
          const d = current ? p.price - current.price : 0;
          const sel = pick?.key === p.key;
          return (
            <button key={p.key} onClick={() => setPick(p)} className={`flex w-full items-center justify-between gap-2 rounded-lg border p-3 text-start text-sm ${sel ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:border-primary/40"}`}>
              <span className="flex items-center gap-2">{sel && <Check className="h-4 w-4 text-primary" />}<span><span className="font-semibold">{pkgLabel(p.key, t)}</span> · <span className="text-muted-foreground">{fill(t("cpkg_coins_month"), { n: fmtNum(p.coins, language) })}</span></span></span>
              <span className="text-end">
                <span className="block font-medium">{fmtSar(p.price, language)} {t("per_month")}</span>
                <span className={`block text-xs ${d >= 0 ? "text-success" : "text-destructive"}`}>{d >= 0 ? "+" : "−"}{fmtSar(Math.abs(d), language)} {t("per_month")}</span>
              </span>
            </button>
          );
        })}
      </div>
    ) },
    { key: "review", label: t("sub_review"), body: pick ? <div className="grid grid-cols-2 gap-3">{col(t("pur_now"), current)}{col(t("pur_after"), pick, true)}</div> : null },
  ];

  if (flow === "upgrade") {
    steps.push({ key: "confirm", label: t("cp_confirm_pay"), primaryLabel: pick ? `${t("pay_pay")} ${fmtSar(prorate(diff), language)}` : t("pay_pay"),
      onPrimary: pay.usingNew ? undefined : apply, canNext: pay.valid, body: pick ? (
        <div className="space-y-4">
          <div className="space-y-1.5 rounded-xl bg-muted/50 p-3 text-sm">
            {row(t("cp_new_plan"), pkgLabel(pick.key, t))}
            {row(t("cp_cycle_diff"), fmtSar(prorate(diff), language))}
            <p className="text-xs font-normal text-muted-foreground">{fill(t("cpkg_cycle_coins"), { n: fmtNum(cycleCoins, language) })}</p>
            <div className="flex justify-between border-t border-border pt-1 font-semibold"><span>{t("pur_due_today")}</span><span>{fmtSar(prorate(diff), language)}</span></div>
          </div>
          {pay.node}
        </div>
      ) : null });
    if (pay.usingNew) steps.push({ key: "verify", label: t("pay_verify_step"), primaryLabel: t("pay_verify_btn"), canNext: pay.codeValid, onPrimary: apply, body: pay.verifyNode });
    steps.push({ key: "done", label: t("sub_done"), terminal: true, body: (
      <div className="space-y-3 py-2 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-[#11BF9D]" /><div className="font-semibold">{t("pay_paid")} · {receipt}</div><Button variant="secondary" size="sm" onClick={() => toast.success(t("pay_receipt_downloaded"))}><Download className="h-4 w-4" /> {t("pay_download_receipt")}</Button></div>
    ) });
  } else {
    steps.push({ key: "confirm", label: t("cp_confirm"), primaryLabel: t("confirm"), onPrimary: apply, body: pick ? (
      <div className="rounded-xl bg-muted/50 p-3 text-sm">{row(t("cp_new_plan"), pkgLabel(pick.key, t))}{row(t("cp_from_date"), nextBilling)}</div>
    ) : null });
    steps.push({ key: "done", label: t("sub_done"), terminal: true, body: (
      <div className="space-y-2 py-2 text-center"><CheckCircle2 className="mx-auto h-10 w-10 text-destructive" /><div className="font-semibold">{fill(t("pur_scheduled_for"), { date: nextBilling })}</div></div>
    ) });
  }

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow={flow} title={t("cpkg_change_title")} steps={steps} />;
}
