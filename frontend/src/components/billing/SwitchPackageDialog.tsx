import { useState } from "react";
import { Button } from "@solvfast/ui";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtSar, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import { priceAtTier, itemImplementation } from "@/lib/billing";
import { PurchaseDialog, type StepDef } from "@/components/purchase/PurchaseDialog";
import type { Loc } from "@/data/types";

/** Switch industry package (U3 §5.5) — review the swap, confirm → a Billing request, nothing charged. */
export function SwitchPackageDialog({ open, onOpenChange, itemId }: { open: boolean; onOpenChange: (v: boolean) => void; itemId: string }) {
  const { t, language } = useApp();
  const groups = useApi(["list_marketplace", "all"], () => api.list_marketplace()).data?.groups ?? {};
  const tier = useApi(["get_subscription"], api.get_subscription).data?.subscription.tier ?? 1;
  const catalogApps = useApi(["list_catalog_apps"], api.list_catalog_apps).data?.apps ?? [];
  const appsData = useApi(["list_apps"], api.list_apps).data?.apps ?? [];

  const industry = (groups.industry ?? []);
  const item = industry.find((m) => m.id === itemId);
  const current = industry.find((m) => m.subscribed);
  if (!item || !current) return null;

  const nameOf = (id: string): Loc | null => {
    const c = catalogApps.find((x) => x.id === id); if (c) return c.name;
    const a = appsData.find((x) => x.id === id); return a ? a.name : null;
  };
  const currentApps = current.app_ids.map(nameOf).filter(Boolean) as Loc[];
  const newApps = item.app_ids.map(nameOf).filter(Boolean) as Loc[];
  const key = (l: Loc) => loc(l, "en").toLowerCase();
  const curKeys = new Set(currentApps.map(key));
  const newKeys = new Set(newApps.map(key));
  const keep = newApps.filter((a) => curKeys.has(key(a)));
  const added = newApps.filter((a) => !curKeys.has(key(a)));
  const removed = currentApps.filter((a) => !newKeys.has(key(a)));

  const oldMonthly = priceAtTier(current.monthly_price, tier);
  const newMonthly = priceAtTier(item.monthly_price, tier);
  const { hours, fee } = itemImplementation(item.id, tier);
  const name = loc(item.name, language);

  async function confirm() {
    await api.create_request({
      subject: { ar: `تغيير الباقة القطاعية إلى ${loc(item!.name, "ar")}`, en: `Change industry package to ${loc(item!.name, "en")}` },
      category: "billing", type: "change_industry_package",
    });
    toast.success(t("mk_switch_requested"));
  }

  const AppList = ({ items, muted }: { items: Loc[]; muted?: boolean }) =>
    items.length ? <div className={`flex flex-wrap gap-1.5 ${muted ? "opacity-70" : ""}`}>{items.map((a, i) => <span key={i} className="rounded-full bg-muted px-2 py-0.5 text-xs">{loc(a, language)}</span>)}</div> : <span className="text-xs text-muted-foreground">—</span>;
  const Block = ({ label, children }: { label: string; children: React.ReactNode }) =>
    <div className="space-y-1"><div className="text-xs font-medium text-muted-foreground">{label}</div>{children}</div>;

  const steps: StepDef[] = [
    { key: "review", label: t("sub_review"), body: (
      <div className="space-y-3 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 rounded-xl border border-border p-3">
            <div className="text-xs font-medium text-muted-foreground">{t("mk_switch_current")}</div>
            <div className="font-semibold text-muted-foreground">{loc(current.name, language)}</div>
            <AppList items={currentApps} muted />
          </div>
          <div className="space-y-1.5 rounded-xl border border-primary/40 p-3">
            <div className="text-xs font-medium text-primary">{t("mk_switch_new")}</div>
            <div className="font-semibold">{name}</div>
            <AppList items={newApps} />
          </div>
        </div>
        <Block label={t("mk_apps_keep")}><AppList items={keep} /></Block>
        <Block label={t("mk_apps_added")}><AppList items={added} /></Block>
        <Block label={t("mk_apps_removed")}><AppList items={removed} /></Block>
        <div className="space-y-1.5 rounded-xl bg-muted/50 p-3">
          <div className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{t("mk_switch_price")}</span><span className="font-medium"><span className="text-muted-foreground line-through">{fmtSar(oldMonthly, language)}</span> → {fmtSar(newMonthly, language)} {t("per_month")}</span></div>
          <div className="flex items-center justify-between gap-4"><span className="text-muted-foreground">{t("mk_switch_setup")}</span><span className="font-medium">{fmtNum(hours, language)} {t("implp_hours_word")} · {fmtSar(fee, language)}</span></div>
        </div>
      </div>
    ) },
    { key: "confirm", label: t("confirm"), primaryLabel: t("confirm"), onPrimary: confirm, body: (
      <div className="space-y-3 text-sm">
        <div className="text-base font-semibold">{fill(t("mk_switch_title"), { name })}</div>
        <p className="rounded-xl bg-muted/50 p-3 text-muted-foreground">{t("mk_switch_confirm_note")}</p>
      </div>
    ) },
    { key: "done", label: t("sub_done"), terminal: true, body: (
      <div className="space-y-3 py-2 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
        <p className="text-sm text-muted-foreground">{t("mk_switch_done")}</p>
      </div>
    ) },
  ];

  return <PurchaseDialog open={open} onOpenChange={onOpenChange} flow="request" title={fill(t("mk_switch_title"), { name })} steps={steps} />;
}
