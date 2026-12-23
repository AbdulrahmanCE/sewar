import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Pill } from "@solvfast/ui";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layouts/PageHeader";
import { StatusChip } from "@/components/StatusChip";
import { PayDialog } from "@/components/billing/PayDialog";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtSar } from "@/lib/format";
import type { Loc } from "@/data/types";

/** Invoice page (S1 §4.3) — a real invoice: letterhead, bill-to + VAT, line-items table, totals, payment. */
export default function InvoicePage() {
  const { id = "" } = useParams();
  const { t, language } = useApp();
  const navigate = useNavigate();
  const inv = useApi(["get_invoices"], api.get_invoices).data?.invoices.find((i) => i.id === id);
  const sub = useApi(["get_subscription"], api.get_subscription).data;
  const [payOpen, setPayOpen] = useState(false);
  if (!inv) return <div className="p-4 md:p-6"><PageHeader title={t("inv_history")} onBack={() => navigate("/billing/payments")} /></div>;

  // A recurring monthly subscription invoice itemises the five monthly lines; everything else is a single line.
  const lines: { desc: Loc; period: Loc; qty: number; unit: number; amount: number }[] =
    inv.installment && sub
      ? sub.pay_lines.map((l) => ({ desc: l.what, period: inv.period, qty: 1, unit: l.amount, amount: l.amount }))
      : [{ desc: inv.period, period: inv.period, qty: 1, unit: inv.amount, amount: inv.amount }];
  const subtotal = lines.reduce((n, l) => n + l.amount, 0);

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader title={inv.id} onBack={() => navigate("/billing/payments")}
        actions={
          <div className="flex items-center gap-2">
            {inv.status === "due"
              ? <Button size="sm" onClick={() => setPayOpen(true)}>{t("pay_pay")} {fmtSar(inv.amount, language)}</Button>
              : <Pill className="bg-success/15 text-success">{t("inv_paid_on")} {inv.paid_on ?? inv.date}</Pill>}
            <Button variant="secondary" size="sm" onClick={() => window.print()}><Download className="h-4 w-4" /> {t("inv_download_pdf")}</Button>
          </div>
        } />

      <Card><CardContent className="space-y-6 p-6">
        {/* Letterhead */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div className="space-y-0.5">
            <div className="text-lg font-bold">SolvFast</div>
            <div className="text-xs text-muted-foreground">Riyadh, Saudi Arabia</div>
            <div className="text-xs text-muted-foreground">{t("inv_vat_label")}: 300000000000003</div>
          </div>
          <div className="space-y-0.5 text-end text-sm">
            <div className="text-base font-bold">{inv.id}</div>
            <StatusChip lifecycle="invoice" value={inv.status} />
            <div className="pt-1 text-xs text-muted-foreground">{t("inv_issue_date")}: {inv.date}</div>
            {inv.status === "due" && <div className="text-xs text-muted-foreground">{t("inv_due_date")}: {inv.date}</div>}
            <div className="text-xs text-muted-foreground">{t("inv_period")}: {loc(inv.period, language)}</div>
          </div>
        </div>

        {/* Bill to */}
        <div className="text-sm">
          <div className="flex items-center gap-2 text-xs uppercase text-muted-foreground">{t("inv_bill_to")} <button onClick={() => navigate("/settings/company")} className="normal-case text-primary hover:underline">· {t("bset_edit_details")}</button></div>
          <div className="font-medium">{language === "ar" ? "شركة رحلات للسفر" : "Rihlat Travel Co."}</div>
          <div className="text-muted-foreground">{language === "ar" ? "طريق الملك فهد، الرياض، السعودية" : "King Fahd Road, Riyadh, Saudi Arabia"}</div>
          <div className="text-muted-foreground">{t("inv_vat_label")}: 310123456700003</div>
        </div>

        {/* Line items */}
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-start text-xs uppercase text-muted-foreground">
            <th className="py-2 pe-2 text-start font-medium">{t("inv_desc")}</th>
            <th className="py-2 px-2 text-start font-medium">{t("inv_period")}</th>
            <th className="py-2 px-2 text-end font-medium">{t("inv_qty")}</th>
            <th className="py-2 px-2 text-end font-medium">{t("inv_unit")}</th>
            <th className="py-2 ps-2 text-end font-medium">{t("inv_amount_col")}</th>
          </tr></thead>
          <tbody>{lines.map((l, i) => (
            <tr key={i} className="border-b border-border/60">
              <td className="py-2 pe-2">{loc(l.desc, language)}</td>
              <td className="py-2 px-2 text-muted-foreground">{loc(l.period, language)}</td>
              <td className="py-2 px-2 text-end">{l.qty}</td>
              <td className="py-2 px-2 text-end">{fmtSar(l.unit, language)}</td>
              <td className="py-2 ps-2 text-end">{fmtSar(l.amount, language)}</td>
            </tr>
          ))}</tbody>
        </table>

        {/* Totals */}
        <div className="ms-auto w-full max-w-xs space-y-1 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">{t("inv_subtotal")}</span><span>{fmtSar(subtotal, language)}</span></div>
          <div className="flex justify-between border-t border-border pt-1 text-base font-bold"><span>{t("pay_total")}</span><span>{fmtSar(inv.amount, language)}</span></div>
        </div>

        {/* Payment — a paid invoice shows how it was paid; the Pay action lives in the header (§4). */}
        {inv.status === "paid" && (
          <div className="border-t border-border pt-4 text-sm">
            <div className="grid gap-1 sm:grid-cols-3">
              <div><div className="text-xs text-muted-foreground">{t("inv_paid_on")}</div><div className="font-medium">{inv.paid_on ?? inv.date}</div></div>
              <div><div className="text-xs text-muted-foreground">{t("inv_method")}</div><div className="font-medium font-mono">{inv.method ?? "•••• 1234"}</div></div>
              {inv.receipt && <div><div className="text-xs text-muted-foreground">{t("inv_receipt")}</div><div className="font-medium">{inv.receipt}</div></div>}
            </div>
          </div>
        )}
      </CardContent></Card>

      {payOpen && <PayDialog open={payOpen} onOpenChange={setPayOpen} label={`${inv.id} · ${loc(inv.period, language)}`} amount={inv.amount} onPay={async () => api.pay_invoice(inv.id)} />}
    </div>
  );
}
