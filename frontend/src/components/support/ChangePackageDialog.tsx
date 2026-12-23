import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, Button, Pill, cn } from "@solvfast/ui";
import { ArrowUpCircle, ArrowDownCircle, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Stepper } from "@/components/purchase/Stepper";
import { FLOW } from "@/components/purchase/flow";
import { useApp } from "@/contexts/AppContext";
import * as api from "@/services/api";
import { loc, fmtSar } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { packagePrice, PRIORITIES } from "@/lib/support";
import type { SupportPackage, SlaTier, Priority } from "@/data/types";

export function ChangePackageDialog({ open, onOpenChange, direction, current, options, tiers, tier, monthly }: {
  open: boolean; onOpenChange: (v: boolean) => void; direction: "upgrade" | "downgrade";
  current: SupportPackage; options: SupportPackage[]; tiers: SlaTier[]; tier: number; monthly: number;
}) {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string>("");
  const [done, setDone] = useState<string>();
  const color = (direction === "upgrade" ? FLOW.upgrade : FLOW.downgrade).color;
  const Icon = direction === "upgrade" ? ArrowUpCircle : ArrowDownCircle;

  const newPkg = options.find((p) => p.key === picked);
  const price = (p: SupportPackage) => packagePrice(p, tiers, tier);
  const pctOf = (p: SupportPackage) => { const ti = tiers.find((x) => x.key === p.tier_key); return ti ? Math.round(ti.pct * 100) : 0; };
  const newMonthly = newPkg ? monthly + price(newPkg) : monthly;
  const extra = newMonthly - monthly;

  async function confirm() {
    if (!newPkg) return;
    const { id } = await api.create_request({
      subject: { ar: `تغيير باقة الدعم إلى ${newPkg.name.ar}`, en: `Change support package to ${newPkg.name.en}` },
      category: "billing", type: "change_tier", priority: "medium",
      tier_choice: newPkg.key,
      what: { ar: `${direction === "upgrade" ? "ترقية" : "تخفيض"} باقة الدعم إلى ${newPkg.name.ar}.`, en: `${direction === "upgrade" ? "Upgrade" : "Downgrade"} the support package to ${newPkg.name.en}.` },
      attachments: [],
    });
    setDone(id);
  }

  const steps = [t("sla_select_package"), t("sub_review"), t("sla_confirm")].map((label, i) => ({ key: `s${i}`, label }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Icon className="h-5 w-5" style={{ color }} /> {t(direction === "upgrade" ? "sla_upgrade_title" : "sla_downgrade_title")}</DialogTitle></DialogHeader>

        {done ? (
          <div className="space-y-4 py-4 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
            <div className="font-semibold">{t("sla_change_done")}</div>
            <div className="flex justify-center gap-2">
              <Button variant="secondary" onClick={() => onOpenChange(false)}>{t("close")}</Button>
              <Button onClick={() => { onOpenChange(false); navigate(`/help/requests/${done}`); }}>{t("sla_view_request")}</Button>
            </div>
          </div>
        ) : (
          <>
            <Stepper steps={steps} current={step} color={color} />

            {step === 0 && (
              <div className="space-y-3">
                <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm">
                  <div className="mb-1 text-xs font-medium uppercase text-muted-foreground">{t("sel_current_package")}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2"><span className="font-semibold">{loc(current.name, language)}</span><Pill className="bg-muted text-muted-foreground">{fill(t("sla_channels_n"), { n: current.channels.length })}</Pill></span>
                    <span className="flex items-center gap-2"><span className="font-medium">{fmtSar(price(current), language)} {t("per_month")}</span><Pill className="bg-muted text-muted-foreground">{t("pur_current")}</Pill></span>
                  </div>
                </div>
                <div className="text-sm font-medium">{t("sel_choose_new")}</div>
                {options.map((p) => { const d = price(p) - price(current); return (
                  <button key={p.key} onClick={() => setPicked(p.key)}
                    className={cn("w-full rounded-xl border p-4 text-start", picked === p.key ? "ring-1" : "border-border hover:border-primary")}
                    style={picked === p.key ? { borderColor: color } : undefined}>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold">{loc(p.name, language)}</div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground"><Pill className="bg-muted text-muted-foreground">{fill(t("sla_channels_n"), { n: p.channels.length })}</Pill> {fill(t("sla_high_response"), { time: p.targets.high.first })}</div>
                      </div>
                      <div className="text-end"><div className="font-bold">{fmtSar(price(p), language)}<span className="text-xs font-normal text-muted-foreground">{t("per_month")}</span></div><div className={`text-xs ${d >= 0 ? "text-success" : "text-destructive"}`}>{d >= 0 ? "+" : "−"}{fmtSar(Math.abs(d), language)} {t("per_month")}</div></div>
                    </div>
                  </button>
                ); })}
                <div className="flex justify-between pt-1">
                  <Button variant="secondary" onClick={() => onOpenChange(false)}>{t("cancel")}</Button>
                  <Button disabled={!picked} onClick={() => setStep(1)} style={{ backgroundColor: color }}>{t("next")} <ArrowRight className="h-4 w-4" /></Button>
                </div>
              </div>
            )}

            {step === 1 && newPkg && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border p-3"><div className="text-xs text-muted-foreground">{t("sla_current_package_up")}</div><div className="font-semibold">{loc(current.name, language)}</div><div className="text-sm text-muted-foreground">{fmtSar(price(current), language)}{t("per_month")}</div></div>
                  <div className="rounded-xl border p-3" style={{ borderColor: color }}><div className="text-xs" style={{ color }}>{t("sla_new_package")}</div><div className="font-semibold">{loc(newPkg.name, language)}</div><div className="text-sm text-muted-foreground">{fmtSar(price(newPkg), language)}{t("per_month")}</div></div>
                </div>
                <div>
                  <div className="mb-1 text-xs font-medium uppercase text-muted-foreground">{t("sla_changes")}</div>
                  <div className="space-y-1">
                    {PRIORITIES.map((p: Priority) => (
                      <div key={p} className="flex items-center justify-between gap-2 border-t border-border py-1.5 text-sm first:border-0">
                        <span>{t(p)}</span>
                        <span className="text-muted-foreground">{current.targets[p].first} <ArrowRight className="inline h-3 w-3" /> <b style={{ color }}>{newPkg.targets[p].first}</b> / {current.targets[p].resolution} <ArrowRight className="inline h-3 w-3" /> <b style={{ color }}>{newPkg.targets[p].resolution}</b></span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-sm">{fill(t("sla_pay_pct"), { pct: pctOf(newPkg) })}</p>
                <div className="flex items-center justify-between border-t border-border pt-2 text-sm"><span className="text-muted-foreground">{t("plan_cycle_monthly")}</span><span className="font-medium">{fmtSar(monthly, language)} <ArrowRight className="inline h-3 w-3" /> {fmtSar(newMonthly, language)}</span></div>
                <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{t("sla_annual_impact")}</span><span className="font-medium" style={{ color }}>{extra >= 0 ? "+" : ""}{fmtSar(extra * 12, language)}{t("per_year")}</span></div>
                <div className="flex justify-between"><Button variant="secondary" onClick={() => setStep(0)}><ArrowLeft className="h-4 w-4" /> {t("back")}</Button><Button onClick={() => setStep(2)} style={{ backgroundColor: color }}>{t("next")} <ArrowRight className="h-4 w-4" /></Button></div>
              </div>
            )}

            {step === 2 && newPkg && (
              <div className="space-y-4">
                <div className="flex flex-col items-center gap-2 py-2 text-center">
                  <span className="grid h-16 w-16 place-items-center rounded-full" style={{ backgroundColor: `${color}22` }}><Icon className="h-7 w-7" style={{ color }} /></span>
                  <div className="text-lg font-semibold">{fill(t(direction === "upgrade" ? "sla_confirm_upgrade_to" : "sla_confirm_downgrade_to"), { pkg: loc(newPkg.name, language) })}</div>
                </div>
                <div className="space-y-1.5 rounded-xl bg-muted/50 p-4 text-sm">
                  <Line k={t("sla_new_package")} v={loc(newPkg.name, language)} />
                  <Line k={t("sla_new_subscription")} v={`${fmtSar(newMonthly, language)}${t("per_month")}`} />
                  <Line k={t("sla_extra_month")} v={`${extra >= 0 ? "+" : ""}${fmtSar(extra, language)}`} />
                  <Line k={t("sla_annual_impact")} v={`${extra >= 0 ? "+" : ""}${fmtSar(extra * 12, language)}${t("per_year")}`} />
                </div>
                <div className="flex justify-between"><Button variant="secondary" onClick={() => setStep(1)}><ArrowLeft className="h-4 w-4" /> {t("back")}</Button><Button onClick={confirm} style={{ backgroundColor: color }}><CheckCircle2 className="h-4 w-4" /> {t(direction === "upgrade" ? "sla_confirm_upgrade" : "sla_confirm_downgrade")}</Button></div>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-4"><span className="font-medium">{k}:</span><span>{v}</span></div>;
}
