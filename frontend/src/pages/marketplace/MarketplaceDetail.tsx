import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, Button } from "@solvfast/ui";
import { Plus, Store as StoreIcon, Repeat, Check } from "lucide-react";
import { PageHeader } from "@/components/layouts/PageHeader";
import { AddToPlanDialog } from "@/components/billing/AddToPlanDialog";
import { SwitchPackageDialog } from "@/components/billing/SwitchPackageDialog";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import { appLogo } from "@/lib/logos";
import { priceAtTier, itemImplementation } from "@/lib/billing";
import * as api from "@/services/api";
import { loc, fmtSar, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import type { Loc } from "@/data/types";

const GROUP_KEY: Record<string, string> = { industry: "mk_group_industry", complementary: "mk_group_complementary", addon: "mk_group_addon" };

export default function MarketplaceDetail() {
  const { itemId = "" } = useParams();
  const { t, language } = useApp();
  const navigate = useNavigate();
  const groups = useApi(["list_marketplace", "all"], () => api.list_marketplace()).data?.groups ?? {};
  const tier = useApi(["get_subscription"], api.get_subscription).data?.subscription.tier ?? 1;
  const catalogApps = useApi(["list_catalog_apps"], api.list_catalog_apps).data?.apps ?? [];
  const appsData = useApi(["list_apps"], api.list_apps).data?.apps ?? [];
  const [addOpen, setAddOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);

  const item = Object.values(groups).flat().find((m) => m.id === itemId);
  if (!item) return <div className="p-4 md:p-6"><PageHeader title={t("mk_title")} backTo="/marketplace" /></div>;

  const monthly = priceAtTier(item.monthly_price, tier);
  const { hours, fee } = itemImplementation(itemId, tier);
  const isIndustry = item.group === "industry";
  const appsIn = item.app_ids
    .map((aid) => catalogApps.find((c) => c.id === aid) ?? appsData.find((a) => a.id === aid))
    .filter(Boolean) as { id: string; name: Loc; logo_key?: string; desc?: Loc }[];

  const action = isIndustry
    ? <Button className="w-full" onClick={() => setSwitchOpen(true)}><Repeat className="h-4 w-4" /> {t("mk_switch")}</Button>
    : <Button className="w-full" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> {t("plan_add_to_plan")}</Button>;

  return (
    <div className="p-4 md:p-6 space-y-5">
      <PageHeader title={loc(item.name, language)} backTo="/marketplace" />

      {/* 1 · Header card — two columns: identity + "What you'll pay" box (§5.3) */}
      <Card><CardContent className="grid gap-5 p-5 md:grid-cols-[1fr_300px]">
        <div className="flex gap-4">
          {appLogo(item.logo_key) ? <img src={appLogo(item.logo_key)} alt="" className="h-16 w-16 shrink-0 object-contain" />
            : <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-muted"><StoreIcon className="h-7 w-7 text-muted-foreground/60" /></span>}
          <div className="min-w-0">
            <h1 className="text-xl font-bold">{loc(item.name, language)}</h1>
            <span className="mt-1 inline-block w-fit rounded-full border border-primary/40 px-2 py-0.5 text-[12px] font-medium text-primary">{t(GROUP_KEY[item.group])}</span>
            <p className="mt-2 text-sm text-muted-foreground">{loc(item.desc, language)}</p>
          </div>
        </div>
        <div className="space-y-3 rounded-xl border border-border p-4">
          <div className="text-sm font-semibold">{t("mk_what_you_pay")}</div>
          <div>
            <div className="text-xs text-muted-foreground">{t("mk_every_month")}</div>
            <div className="text-lg font-bold">{fmtSar(monthly, language)}</div>
            <div className="text-xs text-muted-foreground">{t("mk_billed_with_sub")}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">{t("mk_onetime_setup")}</div>
            <div className="text-lg font-bold">{fmtSar(fee, language)}</div>
            <div className="text-xs text-muted-foreground">{fill(t("mk_setup_hours"), { hours: fmtNum(hours, language) })}</div>
          </div>
          {action}
        </div>
      </CardContent></Card>

      {/* 2 · What's included (§5.3) */}
      {appsIn.length > 0 && (
        <Card><CardContent className="space-y-3 p-5">
          <h2 className="text-lg font-semibold">{t("mk_whats_included")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {appsIn.map((a) => (
              <div key={a.id} className="flex items-start gap-3 rounded-xl border border-border p-3">
                {appLogo(a.logo_key) ? <img src={appLogo(a.logo_key)} alt="" className="h-10 w-10 shrink-0 object-contain" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-muted text-sm font-bold text-muted-foreground">{loc(a.name, language).trim()[0]}</span>}
                <div><div className="font-medium">{loc(a.name, language)}</div>{a.desc && <div className="text-xs text-muted-foreground">{loc(a.desc, language)}</div>}</div>
              </div>
            ))}
          </div>
        </CardContent></Card>
      )}

      {/* 3 · Who it's for (§5.3) */}
      {item.who_for && item.who_for.length > 0 && (
        <Card><CardContent className="space-y-3 p-5">
          <h2 className="text-lg font-semibold">{t("mk_who_for")}</h2>
          <ul className="space-y-2">
            {item.who_for.map((b, i) => (
              <li key={i} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {loc(b, language)}</li>
            ))}
          </ul>
        </CardContent></Card>
      )}

      {addOpen && <AddToPlanDialog open={addOpen} onOpenChange={setAddOpen} itemId={itemId} />}
      {switchOpen && <SwitchPackageDialog open={switchOpen} onOpenChange={setSwitchOpen} itemId={itemId} />}
    </div>
  );
}
