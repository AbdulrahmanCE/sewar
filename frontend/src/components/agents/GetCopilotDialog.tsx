import { useEffect, useState } from "react";
import { Button, Pill, cn } from "@solvfast/ui";
import { CheckCircle2, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { fmtSar, fmtNum, loc } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { prorateAgent, prorateAgentCredits, AGENT_DAYS_LEFT } from "@/lib/billing";
import { SenaiyMark } from "@/components/ai/SenaiyMark";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import { usePayment } from "@/components/purchase/payment";

/** Get Copilot / Change seats (U4 §5.3) via the shared purchase popup. */
export function GetCopilotDialog({ open, onOpenChange, copilotId, onDone }: { open: boolean; onOpenChange: (v: boolean) => void; copilotId: string; onDone?: () => void }) {
  const { t, language } = useApp();
  const data = useApi(["get_copilot", copilotId], () => api.get_copilot(copilotId)).data;
  const pay = usePayment();
  const c = data?.copilot;
  const [std, setStd] = useState(0);
  const [prm, setPrm] = useState(0);
  const [seeded, setSeeded] = useState(false);
  const [payMode, setPayMode] = useState<"now" | "next_invoice">("now");
  const [receipt, setReceipt] = useState<string>();
  // Seed the counters from current seats once the copilot loads (useApi resolves after first render).
  useEffect(() => { if (c && !seeded) { setStd(c.bought.standard); setPrm(c.bought.premium); setSeeded(true); } }, [c, seeded]);
  if (!c || !data) return null;

  const userCount = data.user_count;
  const stdLv = c.levels.find((l) => l.key === "standard")!;
  const prmLv = c.levels.find((l) => l.key === "premium")!;
  const oldPrice = c.bought.standard * stdLv.price + c.bought.premium * prmLv.price;
  const oldCredits = c.bought.standard * stdLv.credits + c.bought.premium * prmLv.credits;
  const newPrice = std * stdLv.price + prm * prmLv.price;
  const newCredits = std * stdLv.credits + prm * prmLv.credits;
  const diff = newPrice - oldPrice;
  const todayCharge = prorateAgent(diff);
  const cycleCredits = prorateAgentCredits(newCredits - oldCredits);
  const totalSeats = std + prm;
  const fewer = diff < 0;
  const changed = std !== c.bought.standard || prm !== c.bought.premium;
  const onNext = payMode === "next_invoice";

  async function apply() {
    const r = await api.buy_copilot_seats(copilotId, std, prm, payMode);
    setReceipt(r.receipt);
    toast.success(t("saved_toast"));
  }

  const Counter = ({ v, set, label }: { v: number; set: (n: number) => void; label: string }) => (
    <div className="flex h-9 items-center rounded-full border border-primary">
      <button type="button" aria-label={`−1 ${label}`} disabled={v <= 0} onClick={() => set(v - 1)} className="grid h-8 w-8 place-items-center rounded-full text-primary hover:bg-primary/10 disabled:text-muted-foreground disabled:hover:bg-transparent"><Minus className="h-4 w-4" /></button>
      <span className="w-8 text-center font-bold">{v}</span>
      <button type="button" aria-label={`+1 ${label}`} disabled={totalSeats >= userCount} onClick={() => set(v + 1)} className="grid h-8 w-8 place-items-center rounded-full text-primary hover:bg-primary/10 disabled:text-muted-foreground disabled:hover:bg-transparent"><Plus className="h-4 w-4" /></button>
    </div>
  );
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{k}</span><span className="text-end font-medium">{v}</span></div>;

  const steps: StepDef[] = [];

  steps.push({ key: "select", label: t("cp_seats"), canNext: totalSeats > 0 && changed, body: (
    <div className="space-y-3 text-sm">
      {(c.bought.standard + c.bought.premium) > 0 && (
        <div className="rounded-xl border border-border bg-muted/40 p-3">
          <div className="text-xs text-muted-foreground">{t("cp_current_seats")}</div>
          <div className="mt-0.5 font-medium">{fill(t("cp_current_line"), { std: c.bought.standard, prm: c.bought.premium, price: fmtSar(c.bought.standard * stdLv.price + c.bought.premium * prmLv.price, language) })}</div>
        </div>
      )}
      {([["standard", stdLv, std, setStd, std !== c.bought.standard], ["premium", prmLv, prm, setPrm, prm !== c.bought.premium]] as const).map(([key, lv, val, set, rowChanged]) => (
        <div key={key} className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${rowChanged ? "border-primary" : "border-border"}`}>
          <div className="min-w-0">
            <div className="font-medium">{t(`cp_level_${key}`)}</div>
            <div className="text-xs text-muted-foreground">{loc(lv.desc, language)}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">{fmtSar(lv.price, language)} {t("cp_per_person")} · {fmtNum(lv.credits, language)} {t("cp_credits_per_person")}</div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Counter v={val} set={set} label={t(`cp_level_${key}`)} />
            <span className="text-xs text-muted-foreground">{fmtSar(val * lv.price, language)} {t("per_month")}</span>
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">{fill(t("cp_seats_available"), { users: userCount, n: userCount - totalSeats })}</p>
      <div className="space-y-0.5 rounded-xl bg-muted/50 p-3">
        <div className="flex items-center justify-between gap-2"><span className="text-muted-foreground">{t("cp_new_total")}</span><span className="font-bold">{fmtSar(newPrice, language)} {t("per_month")}</span></div>
        <div className="text-xs text-muted-foreground">{fill(t("cp_total_breakdown"), { std, prm, credits: fmtNum(newCredits, language) })}</div>
        {diff !== 0 && <div className={`text-xs font-medium ${diff > 0 ? "text-success" : "text-destructive"}`}>{diff > 0 ? fill(t("cp_diff_up"), { amount: fmtSar(diff, language) }) : fill(t("cp_diff_down"), { amount: fmtSar(Math.abs(diff), language) })}</div>}
      </div>
    </div>
  ) });

  steps.push({ key: "review", label: t("sub_review"), ...(fewer || todayCharge <= 0 ? { primaryLabel: t("confirm"), onPrimary: apply } : {}), body: (
    <div className="space-y-3 text-sm">
      {/* The change, current → new per level (§2.3) */}
      <div className="space-y-1.5 rounded-xl border border-border p-3">
        {std !== c.bought.standard && <Row k={t("cp_level_standard")} v={<><span className="text-muted-foreground">{c.bought.standard}</span> → {std}</>} />}
        {prm !== c.bought.premium && <Row k={t("cp_level_premium")} v={<><span className="text-muted-foreground">{c.bought.premium}</span> → {prm}</>} />}
      </div>
      {fewer ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-destructive">{fill(t("ag_cp_smaller"), { date: data.cycle.renews })}</div>
      ) : (
        <p className="rounded-xl bg-muted/50 p-3">{fill(t("cp_review_line"), { amount: fmtSar(todayCharge, language), days: AGENT_DAYS_LEFT, credits: fmtNum(cycleCredits, language), date: data.cycle.renews, price: fmtSar(newPrice, language) })}</p>
      )}
      <p className="text-xs text-muted-foreground">{t("cp_credits_note")}</p>
    </div>
  ) });

  if (!fewer && todayCharge > 0) {
    steps.push({ key: "confirm", label: t("cp_confirm_pay"), primaryLabel: onNext ? t("confirm") : `${t("pay_pay")} ${fmtSar(todayCharge, language)}`,
      onPrimary: (pay.usingNew && !onNext) ? undefined : apply, canNext: onNext || pay.valid, body: (
        <div className="space-y-4">
          <div className="space-y-1.5 rounded-xl bg-muted/50 p-3 text-sm"><Row k={onNext ? t("ag_add_next") : t("pur_due_today")} v={fmtSar(todayCharge, language)} /></div>
          <div className="space-y-2">
            <label className={cn("flex items-center gap-2 rounded-lg border p-3 text-sm", !onNext ? "border-primary bg-primary/5" : "border-border")}><input type="radio" checked={!onNext} onChange={() => setPayMode("now")} /> {t("pay_pay_now")}</label>
            <label className={cn("flex items-center gap-2 rounded-lg border p-3 text-sm", onNext ? "border-primary bg-primary/5" : "border-border")}><input type="radio" checked={onNext} onChange={() => setPayMode("next_invoice")} /> {t("ag_add_next")}</label>
          </div>
          {!onNext && pay.node}
        </div>
      ) });
    if (pay.usingNew && !onNext) steps.push({ key: "verify", label: t("pay_verify_step"), primaryLabel: t("pay_verify_btn"), canNext: pay.codeValid, onPrimary: apply, body: pay.verifyNode });
  }

  steps.push({ key: "done", label: t("sub_done"), terminal: true, body: (
    <div className="space-y-3 py-2 text-center">
      <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
      <div className="font-semibold">{fewer ? fill(t("ag_cp_done_smaller"), { date: data.cycle.renews }) : `${t("pay_paid")}${receipt ? ` · ${receipt}` : ""}`}</div>
      {!fewer && <Button onClick={() => { onOpenChange(false); onDone?.(); }}>{t("cp_assign_seats")}</Button>}
    </div>
  ) });

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow={fewer ? "downgrade" : "purchase"}
    title={c.bought_total > 0 ? t("cp_change_title") : t("cp_get_title")}
    titleIcon={<SenaiyMark className="h-8 w-8" />}
    steps={steps} />;
}
