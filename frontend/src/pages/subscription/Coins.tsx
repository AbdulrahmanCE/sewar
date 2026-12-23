import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, Button, Progress, Pill, ListView } from "@solvfast/ui";
import { PageHeader } from "@/components/layouts/PageHeader";
import { BuyCoinsDialog } from "@/components/billing/BuyCoinsDialog";
import { ChangePackageDialog } from "@/components/billing/ChangePackageDialog";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import { loc, fmtSar, fmtNum } from "@/lib/format";
import { fill } from "@/lib/interpolate";
import type { CoinPackage } from "@/data/types";

export default function Coins() {
  const { t, language } = useApp();
  const navigate = useNavigate();

  const wallet = useApi(["get_coin_wallet"], api.get_coin_wallet).data;
  const ledger = useApi(["list_coin_ledger"], api.list_coin_ledger).data;
  const config = useApi(["get_bootstrap"], api.get_bootstrap).data?.config;
  const builds = useApi(["get_sewar_builds"], api.get_sewar_builds).data?.apps ?? [];

  const [buyOpen, setBuyOpen] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);

  if (!wallet || !config) return null;

  const pkg = (config.coin_packages as CoinPackage[]).find((p) => p.key === wallet.package_key);
  const pkgLabel = (key: string) => (key === "advanced" ? t("co_advanced") : t("co_standard"));
  const nextPkg = wallet.package_key_next;

  const appName = (id: string) => {
    const a = builds.find((x) => x.id === id);
    return a ? loc(a.name, language) : id;
  };
  const ledgerRows = (ledger?.rows ?? []).map((r) => ({
    id: r.id, app_id: r.app_id, date: r.date, app: appName(r.app_id),
    request: loc(r.request_label, language), coins: r.coins,
  }));

  return (
    <div className="p-4 md:p-6 space-y-6">
      <PageHeader title={t("co_title")} actions={<Button onClick={() => setBuyOpen(true)}>{t("co_buy_coins")}</Button>} />

      {/* Balance + used this month (§2.2) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-5 space-y-2">
            <div className="text-sm text-muted-foreground">{t("co_available")}</div>
            <div className="text-3xl font-bold">{fmtNum(wallet.available, language)} <span className="text-lg font-normal text-muted-foreground">/ {fmtNum(wallet.monthly_grant, language)} {t("coins")}</span></div>
            <Progress value={(wallet.available / wallet.monthly_grant) * 100} />
            <div className="text-sm text-muted-foreground">{fill(t("co_more_on"), { n: fmtNum(wallet.monthly_grant, language), date: wallet.next_grant_date, pkg: pkgLabel(wallet.package_key) })}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 space-y-2">
            <div className="text-sm text-muted-foreground">{t("co_used_this_month")}</div>
            <div className="text-3xl font-bold">{fmtNum(wallet.used_this_month, language)} <span className="text-lg font-normal text-muted-foreground">{t("coins")}</span></div>
          </CardContent>
        </Card>
      </div>

      {/* Your Sewar package — one card (§2.3) */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <h2 className="text-lg font-semibold">{t("co_your_package")}</h2>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <span className="font-semibold">{pkgLabel(wallet.package_key)}</span>
              {pkg && <span className="text-muted-foreground"> · {fill(t("co_coins_month"), { n: fmtNum(pkg.coins, language) })} · {fmtSar(pkg.price, language)} {t("per_month")}</span>}
            </div>
            <Button variant="secondary" size="sm" onClick={() => setChangeOpen(true)}>{t("co_change_package")}</Button>
          </div>
          {nextPkg && wallet.package_from_date && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm">
              <span>{fill(t("cpkg_scheduled"), { pkg: pkgLabel(nextPkg), date: wallet.package_from_date })}</span>
              <Button variant="ghost" size="sm" onClick={async () => { await api.undo_package_change(); toast.success(t("cpkg_undone")); }}>{t("undo")}</Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Where your coins went (§2.5) — short monthly history, no filter/columns/pagination */}
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">{t("co_where_coins_went")}</h2>
        <ListView
          rows={ledgerRows}
          rowKey={(r) => r.id}
          storage={null}
          pageSize={100}
          controls={{ search: false, filter: false, columns: false }}
          onRowClick={(r) => navigate(`/projects/${r.app_id}`)}
          columns={[
            { key: "date", label: { ar: "التاريخ", en: "Date" } },
            { key: "app", label: { ar: "المشروع", en: "Project" } },
            { key: "request", label: { ar: "الطلب", en: "Request" } },
            { key: "coins", label: { ar: "الكوينات", en: "Coins" }, align: "end", render: (r) => fmtNum(r.coins, language) },
          ]}
        />
        <p className="text-sm text-muted-foreground">{t("co_coins_note")}</p>
      </div>

      {buyOpen && <BuyCoinsDialog open={buyOpen} onOpenChange={setBuyOpen} />}
      {changeOpen && <ChangePackageDialog open={changeOpen} onOpenChange={setChangeOpen} currentKey={wallet.package_key} />}
    </div>
  );
}
