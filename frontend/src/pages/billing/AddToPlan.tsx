import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, Button } from "@solvfast/ui";
import { PageHeader } from "@/components/layouts/PageHeader";
import { PayDialog } from "@/components/billing/PayDialog";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtSar } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { priceAtTier, itemImplementation } from "@/lib/billing";

/** Add [item] to your plan (R3 §1.5) — shows monthly + one-time before paying; Confirm and pay. */
export default function AddToPlan() {
  const { itemId = "" } = useParams();
  const { t, language } = useApp();
  const navigate = useNavigate();
  const groups = useApi(["list_marketplace", "all", "any"], () => api.list_marketplace()).data?.groups ?? {};
  const tier = useApi(["get_subscription"], api.get_subscription).data?.subscription.tier ?? 1;
  const item = Object.values(groups).flat().find((m) => m.id === itemId);
  const [payOpen, setPayOpen] = useState(false);
  if (!item) return <div className="p-4 md:p-6"><PageHeader title={t("atp_title")} onBack={() => navigate("/billing/plan")} /></div>;

  const monthly = priceAtTier(item.monthly_price, tier);
  const { hours, fee } = itemImplementation(itemId, tier);
  const name = loc(item.name, language);

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader title={fill(t("atp_title"), { name })} onBack={() => navigate("/billing/plan")} />
      <Card>
        <CardContent className="space-y-4 p-6">
          <Row k={t("atp_monthly")} v={<span className="font-semibold">{fmtSar(monthly, language)} {t("atp_from_next")}</span>} />
          <Row k={t("atp_onetime")} v={<span className="font-semibold">{hours} {t("implp_hours_word")} · {fmtSar(fee, language)}</span>} />
          <div className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">{t("atp_whats_next")}</div>
          <Button onClick={() => setPayOpen(true)}>{t("atp_confirm_pay")}</Button>
        </CardContent>
      </Card>

      {payOpen && (
        <PayDialog open={payOpen} onOpenChange={(v) => { setPayOpen(v); if (!v) navigate("/billing/plan"); }} label={fill(t("atp_impl_of"), { name })} amount={fee}
          onPay={async () => { await api.add_to_plan(itemId, monthly, item.name, fee); }} />
      )}
    </div>
  );
}
function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex items-center justify-between gap-4 border-b border-border pb-3 text-sm last:border-0"><span className="text-muted-foreground">{k}</span><span className="text-end">{v}</span></div>;
}
