import { useMemo, useState } from "react";
import { Button, Pill } from "@solvfast/ui";
import { CheckCircle2, ArrowUpRight, Download } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { fmtSar, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { TIERS, packagesAppsMonthly, tierHours, prorate, IMPL_RATE_SAR } from "@/lib/billing";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import { usePayment } from "@/components/purchase/payment";
import { SYSTEM_BASE } from "@/lib/base";

export function ChangePlanDialog({ open, onOpenChange, direction, onApplied }: {
  open: boolean; onOpenChange: (v: boolean) => void; direction: "upgrade" | "downgrade"; onApplied: (msg: string) => void;
}) {
  const { t, language } = useApp();
  const sub = useApi(["get_subscription"], api.get_subscription).data;
  const pay = usePayment();
  const [tier, setTier] = useState<number | null>(null);
  const [receipt, setReceipt] = useState<string>();

  const cur = sub?.subscription.tier ?? 2;
  const users = sub?.subscription.client.users ?? 12;
  const total = sub?.monthly_total ?? 0;
  const nextBilling = sub?.subscription.next_billing ?? "";

  const options = useMemo(() => {
    const list = direction === "upgrade" ? TIERS.filter((x) => x.n > cur).sort((a, b) => a.n - b.n)
      : TIERS.filter((x) => x.n < cur).sort((a, b) => b.n - a.n);
    return list;
  }, [direction, cur]);

  if (!sub) return null;
  const curPkg = packagesAppsMonthly(cur);
  const chosen = tier;
  const pkg = chosen ? packagesAppsMonthly(chosen) : 0;
  const newTotal = chosen ? Math.round((total - curPkg + pkg) * 100) / 100 : 0;
  const extraHours = chosen ? Math.max(0, tierHours(chosen) - tierHours(cur)) : 0;
  const implFee = extraHours * IMPL_RATE_SAR;
  const proration = chosen ? prorate(pkg - curPkg) : 0;
  const dueToday = Math.round((implFee + proration) * 100) / 100;

  async function apply() {
    if (!chosen) return;
    const r = await api.change_tier(chosen, direction);
    setReceipt(r.receipt);
    onApplied(direction === "upgrade" ? fill(t("cp_upgraded"), { n: chosen }) : fill(t("cp_downgrade_scheduled"), { n: chosen }));
  }

  const tierCard = (x: typeof TIERS[number]) => {
    const isCur = x.n === cur;
    const p = packagesAppsMonthly(x.n);
    const pct = Math.round(((p - curPkg) / curPkg) * 100);
    return (
      <button key={x.n} disabled={isCur} onClick={() => setTier(x.n)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-start disabled:opacity-70 ${tier === x.n ? "border-primary bg-primary/5" : "border-border"}`}>
        <div>
          <div className="flex items-center gap-2 font-semibold">{fill(t("cp_tier_n"), { n: x.n })}{isCur && <Pill className="bg-muted text-muted-foreground">{t("pur_current")}</Pill>}</div>
          <div className="text-xs text-muted-foreground">{fill(t("cp_users_range"), { min: x.min, max: x.max })} · {fill(t("cp_hours_incl"), { h: tierHours(x.n) })}</div>
        </div>
        <div className="text-end">
          <div className="font-semibold">{fmtSar(p, language)}</div>
          {!isCur && <div className={`text-xs ${pct >= 0 ? "text-[#11BF9D]" : "text-destructive"}`}>{pct >= 0 ? "+" : ""}{pct}%</div>}
        </div>
      </button>
    );
  };

  const reviewCol = (title: string, tierN: number, highlight: boolean) => (
    <div className={`space-y-1 rounded-xl border p-3 text-sm ${highlight ? "border-primary" : "border-border"}`}>
      <div className="text-xs uppercase text-muted-foreground">{title}</div>
      <div className="font-semibold">{fill(t("cp_tier_n"), { n: tierN })} · {fill(t("cp_users_range"), { min: TIERS[tierN - 1].min, max: TIERS[tierN - 1].max })}</div>
      <div className="text-muted-foreground">{t("cp_packages_apps")}: {fmtSar(packagesAppsMonthly(tierN), language)}</div>
      <div className="text-muted-foreground">{t("sub_impl_hours")}: {fmtNum(tierHours(tierN), language)}</div>
    </div>
  );

  // The current plan, shown as its own highlighted card above the choices (matches the support package dialog).
  const currentCard = (
    <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm">
      <div className="mb-1 text-xs font-medium uppercase text-muted-foreground">{t("cp_your_current_plan")}</div>
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-semibold">{fill(t("cp_tier_n"), { n: cur })}</div>
          <div className="text-xs text-muted-foreground">{fill(t("cp_users_range"), { min: TIERS[cur - 1].min, max: TIERS[cur - 1].max })} · {fill(t("cp_hours_incl"), { h: tierHours(cur) })}</div>
        </div>
        <span className="flex items-center gap-2"><span className="font-medium">{fmtSar(curPkg, language)}</span><Pill className="bg-muted text-muted-foreground">{t("pur_current")}</Pill></span>
      </div>
    </div>
  );

  // Build the steps.
  const steps: StepDef[] = [];
  steps.push({ key: "select", label: t("cp_select_plan"), canNext: !!chosen, body: (
    <div className="space-y-3">
      {currentCard}
      <div className="text-sm font-medium">{t("sel_choose_new")}</div>
      <div className="space-y-2">{options.map(tierCard)}</div>
    </div>
  ) });
  steps.push({ key: "review", label: t("sub_review") , body: chosen ? (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">{reviewCol(t("pur_now"), cur, false)}{reviewCol(t("pur_after"), chosen, true)}</div>
      <div className="space-y-1 text-sm">
        <div className="flex justify-between"><span className="text-muted-foreground">{t("cp_monthly_total")}</span><span className="font-medium">{fmtSar(total, language)} → <span className={direction === "upgrade" ? "text-[#11BF9D]" : "text-destructive"}>{fmtSar(newTotal, language)}</span></span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">{t("sub_impl_hours")}</span><span>{fmtNum(tierHours(cur), language)} → {fmtNum(tierHours(chosen), language)}</span></div>
      </div>
    </div>
  ) : null });

  if (direction === "upgrade") {
    steps.push({
      key: "confirm", label: t("cp_confirm_pay"), primaryLabel: `${t("pay_pay")} ${fmtSar(dueToday, language)}`,
      onPrimary: pay.usingNew ? undefined : apply, canNext: pay.valid,
      body: chosen ? (
        <div className="space-y-4">
          <div className="space-y-1.5 rounded-xl bg-muted/50 p-3 text-sm">
            <Row k={t("cp_new_plan")} v={`${fill(t("cp_tier_n"), { n: chosen })} · ${fill(t("cp_users_range"), { min: TIERS[chosen - 1].min, max: TIERS[chosen - 1].max })}`} />
            <Row k={t("cp_new_monthly")} v={<>{fmtSar(newTotal, language)} <span className="text-muted-foreground">({t("cp_from")} {fmtSar(total, language)})</span></>} />
            {extraHours > 0 && <Row k={fill(t("cp_extra_hours"), { h: extraHours })} v={fmtSar(implFee, language)} />}
            <Row k={t("cp_cycle_diff")} v={fmtSar(proration, language)} />
            <div className="mt-1 flex justify-between border-t border-border pt-1 font-semibold"><span>{t("pur_due_today")}</span><span>{fmtSar(dueToday, language)}</span></div>
          </div>
          {pay.node}
        </div>
      ) : null,
    });
    if (pay.usingNew) steps.push({ key: "verify", label: t("pay_verify_step"), primaryLabel: t("pay_verify_btn"), canNext: pay.codeValid, onPrimary: apply, body: pay.verifyNode });
    steps.push({ key: "done", label: t("sub_done"), terminal: true, body: (
      <div className="space-y-3 py-2 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#11BF9D]" />
        <div className="font-semibold">{t("pay_paid")} · {receipt}</div>
        <Button variant="secondary" size="sm" onClick={() => toast.success(t("pay_receipt_downloaded"))}><Download className="h-4 w-4" /> {t("pay_download_receipt")}</Button>
      </div>
    ) });
  } else {
    steps.push({
      key: "confirm", label: t("cp_confirm"), primaryLabel: t("cp_confirm_downgrade_btn"), onPrimary: apply,
      body: chosen ? (
        <div className="space-y-3 text-sm">
          <div className="space-y-1.5 rounded-xl bg-muted/50 p-3">
            <Row k={t("cp_new_plan")} v={fill(t("cp_tier_n"), { n: chosen })} />
            <Row k={t("cp_new_monthly")} v={`${fmtSar(newTotal, language)} · ${fill(t("cp_from_date"), { date: nextBilling })}`} />
          </div>
          <p className="text-muted-foreground">{t("cp_hours_not_refunded")}</p>
          {users > TIERS[chosen - 1].max && (
            <div className="space-y-2 rounded-lg border border-warning/40 bg-warning/10 p-3">
              <div>{fill(t("cp_users_check"), { have: users, allow: TIERS[chosen - 1].max, extra: users - TIERS[chosen - 1].max, date: nextBilling })}</div>
              <Button variant="secondary" size="sm" onClick={() => window.open(`${SYSTEM_BASE}/system/members`, "_blank")}><ArrowUpRight className="h-4 w-4" /> {t("cp_manage_users")}</Button>
            </div>
          )}
        </div>
      ) : null,
    });
    steps.push({ key: "done", label: t("sub_done"), terminal: true, body: (
      <div className="space-y-2 py-2 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-destructive" />
        <div className="font-semibold">{fill(t("pur_scheduled_for"), { date: nextBilling })}</div>
      </div>
    ) });
  }

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow={direction} title={direction === "upgrade" ? t("cp_upgrade_title") : t("cp_downgrade_title")} steps={steps} />;
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{k}</span><span className="text-end font-medium">{v}</span></div>;
}
