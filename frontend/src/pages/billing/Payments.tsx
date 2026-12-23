import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Switch, ListView, Pill } from "@solvfast/ui";
import { toast } from "sonner";
import { PageHeader } from "@/components/layouts/PageHeader";
import { StatusChip } from "@/components/StatusChip";
import { PayDialog } from "@/components/billing/PayDialog";
import { ChangeCycleDialog } from "@/components/billing/ChangeCycleDialog";
import { UpdateCardDialog } from "@/components/billing/UpdateCardDialog";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtSar } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { appLogo } from "@/lib/logos";
import type { Invoice } from "@/data/types";

/** Logo tile for a monthly pay-line — package/add-on/Sewar logos, the Senaiy mark for AI agents (U3 §3.3). */
const PAY_LOGO: Record<string, string> = { servefast: "servefast", quotation: "quotation", sada: "sada", sewar: "sewar", agents: "senaiy", copilot: "senaiy" };

/** Payments (U3 §3) — Due + Billing details, then Every month + One-time fees, then Invoices. */
export default function Payments() {
  const { t, language } = useApp();
  const navigate = useNavigate();
  const inv = useApi(["get_invoices"], api.get_invoices).data;
  const pay = useApi(["get_what_you_pay_for"], api.get_what_you_pay_for).data;
  const billing = useApi(["get_billing"], api.get_billing).data;
  const sub = useApi(["get_subscription"], api.get_subscription).data?.subscription;
  const [payTarget, setPayTarget] = useState<Invoice | "impl" | null>(null);
  const [cycleOpen, setCycleOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);

  if (!inv || !pay || !billing || !sub) return null;
  const implFee = sub.onetime_fees.find((f) => f.key === "implementation");
  const implRemaining = implFee ? implFee.total - implFee.paid : 0;
  const dueInvoices = inv.invoices.filter((i) => i.status === "due");
  const cancelDate = (billing as { cancel_date?: string }).cancel_date;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader title={t("pay_page_title")} actions={
        // Pay all due only when 2+ items are due — with one, the row's own Pay does the same (§3.1).
        dueInvoices.length >= 2 ? (
          <Button onClick={async () => { await api.pay_all_due(); toast.success(t("pay_all_done")); }}>{t("pay_all_due")}</Button>
        ) : undefined
      } />
      <PaidWithLine />

      {cancelDate && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <span>{fill(t("pay_cancel_strip"), { date: cancelDate })}</span>
          <Button variant="secondary" size="sm" onClick={async () => { await api.keep_subscription(); }}>{t("pay_keep")}</Button>
        </div>
      )}

      {/* Row 1 — Due (2/3) + Billing details (1/3) */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-3 p-5">
            <h2 className="text-[16px] font-bold">{t("pay_due")}</h2>
            {dueInvoices.length === 0 && implRemaining === 0 ? (
              <p className="text-sm text-muted-foreground">{fill(t("pay_nothing_due"), { date: billing.next_billing })}</p>
            ) : (
              <div className="space-y-2">
                {dueInvoices.map((i) => (
                  <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm">
                    <span>{i.id} · {loc(i.period, language)} · {t("pay_due_on")} {i.date}</span>
                    <span className="flex items-center gap-3"><span className="font-semibold">{fmtSar(i.amount, language)}</span><Button size="sm" onClick={() => setPayTarget(i)}>{t("pay_pay")}</Button></span>
                  </div>
                ))}
                {implRemaining > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm">
                    <span>{t("pay_impl_remaining")} · <span className="text-muted-foreground">{t("pay_due_golive")}</span></span>
                    <span className="flex items-center gap-3"><span className="font-semibold">{fmtSar(implRemaining, language)}</span>
                      <Button size="sm" variant="secondary" onClick={() => setPayTarget("impl")}>{t("pay_pay_now")}</Button>
                    </span>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-5 text-sm">
            <h2 className="text-[16px] font-bold">{t("pay_billing_details")}</h2>
            <div className="flex items-center justify-between gap-2"><span className="text-muted-foreground">{t("pay_cycle")}</span><span className="flex items-center gap-2 font-medium">{billing.cycle === "monthly" ? t("sub_monthly") : t("bill_annual")} <button className="text-primary hover:underline" onClick={() => setCycleOpen(true)}>{t("pay_change")}</button></span></div>
            <div className="flex items-center justify-between gap-2"><span className="text-muted-foreground">{t("sub_auto_renew")}</span><Switch checked={billing.auto_renew} onCheckedChange={() => api.toggle_auto_renew()} /></div>
            <div className="flex items-center justify-between gap-2"><span className="text-muted-foreground">{t("bill_payment_method")}</span><span className="flex items-center gap-2 font-mono">•••• {billing.card.last4} · {billing.card.exp} <button className="font-sans text-primary hover:underline" onClick={() => setCardOpen(true)}>{t("pay_update")}</button></span></div>
            <div className="flex items-center justify-between gap-2"><span className="text-muted-foreground">{t("sub_next_billing")}</span><span className="font-medium">{billing.next_billing}</span></div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2 — Every month (1/2) + One-time fees (1/2) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 p-5">
            <h2 className="text-[16px] font-bold">{t("bill_every_month")}</h2>
            <div className="space-y-2">
              {pay.monthly.map((l) => {
                const logo = appLogo(PAY_LOGO[l.key]);
                return (
                  <div key={l.key} className="flex items-center gap-3 border-t border-border pt-2 text-sm first:border-0 first:pt-0">
                    <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-muted">
                      {logo ? <img src={logo} alt="" className="h-full w-full object-contain p-0.5" /> : <span className="text-xs font-bold text-muted-foreground">{loc(l.what, language).trim()[0]}</span>}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{loc(l.what, language)}</div>
                      <div className="text-xs text-muted-foreground">{loc(l.explanation, language)}</div>
                    </div>
                    <span className="shrink-0 font-medium">{fmtSar(l.amount, language)}</span>
                  </div>
                );
              })}
            </div>
            <div className="border-t border-border pt-3">
              <div className="flex items-center justify-between font-bold"><span>{t("pay_total_month")}</span><span>{fmtSar(pay.monthly_total, language)}</span></div>
              <div className="mt-0.5 text-xs text-muted-foreground">{fill(t("pay_next_charge"), { date: billing.next_billing })}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-5">
            <h2 className="text-[16px] font-bold">{t("pay_onetime")}</h2>
            {sub.onetime_fees.map((f) => {
              const remaining = f.total - f.paid;
              return (
                <div key={f.key} className="space-y-1.5 border-t border-border pt-3 text-sm first:border-0 first:pt-0">
                  <div className="flex items-center justify-between gap-2"><span className="font-medium">{loc(f.label, language)}</span><StatusChip lifecycle="invoice_onetime" value={f.status} /></div>
                  <div className="text-xs text-muted-foreground">{loc(f.explanation, language)}</div>
                  <div className="flex gap-3 text-xs"><span>{t("pay_total")} {fmtSar(f.total, language)}</span><span>{t("pay_paid")} {fmtSar(f.paid, language)}</span>{remaining > 0 && <span>{t("pay_remaining")} {fmtSar(remaining, language)}</span>}</div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${(f.paid / f.total) * 100}%` }} /></div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Invoices — full width at the bottom */}
      <Card>
        <CardContent className="p-5">
          <h2 className="mb-3 text-[16px] font-bold">{t("inv_history")}</h2>
          <ListView
            rows={inv.invoices.map((i) => ({ id: i.id, for: loc(i.period, language), date: i.date, amount: fmtSar(i.amount, language), status: i.status }))}
            rowKey={(r) => r.id}
            storage={null}
            onRowClick={(r) => navigate(`/billing/payments/${r.id}`)}
            columns={[
              { key: "id", label: { ar: "الفاتورة", en: "Invoice" } },
              { key: "for", label: { ar: "عن", en: "For" } },
              { key: "date", label: { ar: "التاريخ", en: "Date" }, type: "date" },
              { key: "amount", label: { ar: "المبلغ", en: "Amount" } },
              { key: "status", label: { ar: "الحالة", en: "Status" }, type: "select",
                options: [{ value: "due", label: t("inv_due") }, { value: "paid", label: t("inv_paid") }],
                render: (r) => (
                  <Pill className={r.status === "due" ? "bg-warning/15 text-warning" : "bg-success/15 text-success"}>
                    {r.status === "due" ? t("inv_due") : t("inv_paid")}
                  </Pill>
                ) },
            ]}
          />
        </CardContent>
      </Card>

      {payTarget && (
        <PayDialog
          open={!!payTarget}
          onOpenChange={() => setPayTarget(null)}
          label={payTarget === "impl" ? t("pay_impl_remaining") : `${(payTarget as Invoice).id} · ${loc((payTarget as Invoice).period, language)}`}
          amount={payTarget === "impl" ? implRemaining : (payTarget as Invoice).amount}
          onPay={async () => (payTarget === "impl" ? undefined : api.pay_invoice((payTarget as Invoice).id))}
        />
      )}
      {cycleOpen && <ChangeCycleDialog open={cycleOpen} onOpenChange={setCycleOpen} />}
      {cardOpen && <UpdateCardDialog open={cardOpen} onOpenChange={setCardOpen} />}
    </div>
  );
}


/** "Paid with mada •••• 4242 · Change" → Settings → Payment methods (P1 §4). */
function PaidWithLine() {
  const { t } = useApp();
  const navigate = useNavigate();
  const card = useApi(["get_billing_settings"], api.get_billing_settings).data?.cards.find((c) => c.is_default);
  if (!card) return null;
  return (
    <div className="text-sm text-muted-foreground">
      {t("bset_paid_with")} <span className="font-medium text-foreground">{card.brand} •••• {card.last4}</span> · <button onClick={() => navigate("/settings/payment-methods")} className="text-primary underline-offset-2 hover:underline">{t("bset_change_card")}</button>
    </div>
  );
}
